import type { City } from "./types";

export const flag = (iso2: string) =>
  String.fromCodePoint(...[...iso2].map((c) => 0x1f1a5 + c.charCodeAt(0)));

/** Rounds to three significant digits: these are estimates and should look like it. */
export function money(amount: number, currency: string, iso2: string) {
  const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, amount))) - 2);
  return new Intl.NumberFormat(`en-${iso2}`, { style: "currency", currency, maximumFractionDigits: 0 })
    .format(Math.round(amount / step) * step);
}

export const countryName = (iso2: string) =>
  new Intl.DisplayNames(["en"], { type: "region" }).of(iso2) ?? iso2;

/** A trip lives in the URL so it can be shared or refreshed. */
export function tripToUrl(city: City, month: number, days: number) {
  return `?${new URLSearchParams({
    from: city.name, cc: city.iso2, at: `${city.lat.toFixed(2)},${city.lon.toFixed(2)}`, month: String(month), days: String(days),
  })}`;
}

export function tripFromUrl(search: string) {
  const q = new URLSearchParams(search);
  const name = q.get("from")?.slice(0, 80);
  const iso2 = q.get("cc") ?? "";
  const [lat, lon] = (q.get("at") ?? "").split(",").map(Number);
  if (!name || !/^[A-Z]{2}$/.test(iso2) || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) return null;
  const within = (key: string, lo: number, hi: number) => {
    const n = Number(q.get(key));
    return Number.isInteger(n) && n >= lo && n <= hi ? n : null;
  };
  const city: City = { name, iso2, country: countryName(iso2), lat, lon };
  return { city, month: within("month", 1, 12), days: within("days", 2, 30) };
}
