import { GATEWAYS } from "./gateways";
import { distanceKm } from "./geo";
import type { Airport, City } from "./types";

type Spot = Pick<City, "iso2" | "lat" | "lon">;

/** Airports someone at `origin` could sensibly leave from, nearest first. */
export function airportsNear(origin: Spot, all: Omit<Airport, "km">[]): Airport[] {
  const ranked = all.map((a) => ({ ...a, km: Math.round(distanceKm(origin, a)) })).sort((a, b) => a.km - b.km);
  const home = ranked.filter((a) => a.iso2 === origin.iso2);
  for (const reach of [400, 1000]) {
    const near = home.filter((a) => a.km <= reach);
    if (near.length) return near.slice(0, 40);
  }
  // No international airport at home, as in Andorra or Monaco: look across the border.
  return (home.length ? home : ranked).slice(0, 5);
}

export type Route = { from: Airport; to: string; direct: boolean };

/**
 * Small airports often have no fares abroad, so a search from the user's own
 * city can come back empty. Prefer a nonstop from close by, then trade off
 * distance against how well connected the airport is.
 */
export function bestRoute(destId: string, airports: Airport[]): Route | null {
  const gateways = GATEWAYS[destId];
  const nonstop = (a: Airport) => gateways.find((code) => a.direct.includes(code));
  const local = airports.filter((a) => a.km <= 120 && nonstop(a)).sort((a, b) => b.reach - a.reach)[0];
  const value = (a: Airport) => Math.log2(a.reach + 1) - a.km / 150 + (nonstop(a) ? 1 : 0);
  const from = local ?? [...airports].sort((a, b) => value(b) - value(a))[0];
  if (!from) return null;
  return { from, to: nonstop(from) ?? gateways[0], direct: Boolean(nonstop(from)) };
}

const DAY = 864e5;

/** The second Tuesday of the month, usually a cheap day to leave, at least a week from now. */
export function tripDates(month: number, days: number, today: Date) {
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const inYear = (year: number) => {
    const first = new Date(Date.UTC(year, month - 1, 1));
    const secondTuesday = first.getTime() + (((2 - first.getUTCDay() + 7) % 7) + 7) * DAY;
    const depart = Math.max(secondTuesday, now + 7 * DAY);
    return new Date(depart).getUTCMonth() === month - 1 && new Date(depart).getUTCFullYear() === year ? depart : null;
  };
  const depart = inYear(today.getFullYear()) ?? inYear(today.getFullYear() + 1)!;
  // Airlines open bookings about 330 days ahead.
  return { depart: new Date(depart), back: new Date(depart + days * DAY), onSale: depart + days * DAY - now <= 325 * DAY };
}

export function faresUrl(route: Route, depart: Date, back: Date) {
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const q = `Flights from ${route.from.iata} to ${route.to} on ${iso(depart)} through ${iso(back)}`;
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(q)}`;
}
