import { describe, expect, it } from "vitest";
import climate from "./climate.json";
import { DESTINATIONS } from "./destinations";
import { tripFromUrl, tripToUrl } from "./format";
import airportData from "./airports.json";
import { airportsNear, bestRoute, faresUrl, tripDates } from "./flights";
import { GATEWAYS } from "./gateways";
import { distanceKm } from "./geo";
import { flightUsd, rank, weatherScore, type FactorId } from "./score";
import type { City, Live } from "./types";

const surat: City = { name: "Surat", country: "India", iso2: "IN", lat: 21.196, lon: 72.83 };
const none = new Set<FactorId>();
const live = (over: Partial<Live> = {}): Live => ({
  home: { currency: "INR", usd: 0.0108 },
  fx: Object.fromEntries(DESTINATIONS.map((d) => [d.currency, { rate: 1, change: 0 }])),
  fxDate: "2026-12-28", visa: {}, advisories: {}, airports: airportsNear(surat, airportData), ...over,
});
const place = (picks: ReturnType<typeof rank>, iso2: string) => picks.findIndex((p) => p.dest.iso2 === iso2);

describe("destination data", () => {
  it("has unique ids and twelve months of sane climate each", () => {
    expect(new Set(DESTINATIONS.map((d) => d.id)).size).toBe(DESTINATIONS.length);
    for (const d of DESTINATIONS) {
      const c = (climate as Record<string, number[][]>)[d.id];
      expect(c, d.id).toHaveLength(12);
      for (const [hi, lo, rain] of c) {
        expect(hi).toBeGreaterThanOrEqual(lo);
        expect(hi).toBeLessThan(48);
        expect(rain).toBeLessThanOrEqual(31);
      }
      expect(d.fests.every(([, m]) => m.length > 0 && m.every((x) => x >= 1 && x <= 12))).toBe(true);
    }
  });
});

describe("rank", () => {
  it("returns 20 different countries, none of them home, best first", () => {
    const picks = rank(surat, live(), 2, 7, none);
    expect(picks).toHaveLength(20);
    expect(new Set(picks.map((p) => p.dest.iso2)).size).toBe(20);
    expect(place(picks, "IN")).toBe(-1);
    expect(picks.map((p) => p.score)).toEqual(picks.map((p) => p.score).sort((a, b) => b - a));
  });

  it("never suggests a do-not-travel country or one that bars the passport", () => {
    const picks = rank(surat, live({ advisories: { THA: { level: 4, link: "", updated: "" } }, visa: { VN: "no admission" } }), 2, 7, none, 200);
    expect(place(picks, "TH")).toBe(-1);
    expect(place(picks, "VN")).toBe(-1);
  });

  it("marks reconsider-travel countries and pushes them down", () => {
    const calm = rank(surat, live(), 2, 7, none, 200);
    const tense = rank(surat, live({ advisories: { ARE: { level: 3, link: "", updated: "" } } }), 2, 7, none, 200);
    expect(place(tense, "AE")).toBeGreaterThan(place(calm, "AE") + 10);
    expect(tense[place(tense, "AE")].warning).toBeTruthy();
  });

  it("rewards easy visas and a stronger home currency", () => {
    const base = rank(surat, live(), 2, 7, none, 200);
    const score = (p: typeof base) => p[place(p, "JP")].score;
    expect(score(rank(surat, live({ visa: { JP: "90" } }), 2, 7, none, 200))).toBeGreaterThan(score(base));
    const fx = { ...live().fx, JPY: { rate: 1, change: 12 } };
    expect(score(rank(surat, live({ fx }), 2, 7, none, 200))).toBeGreaterThan(score(base));
  });

  it("does not reward a currency crash that inflation has eaten", () => {
    const fx = { ...live().fx, TRY: { rate: 1, change: 40 }, JPY: { rate: 1, change: 40 } };
    const picks = rank(surat, live({ fx }), 2, 7, none, 200);
    expect(picks[place(picks, "TR")].facts.currency.score).toBe(60);
    expect(picks[place(picks, "JP")].facts.currency.score).toBe(100);
  });

  it("gives more weight to what the traveller picks", () => {
    const top10 = (b: Set<FactorId>, id: FactorId) =>
      rank(surat, live(), 2, 7, b).slice(0, 10).reduce((sum, p) => sum + p.facts[id].score, 0);
    for (const id of ["flight", "food", "festival"] as const) {
      expect(top10(new Set<FactorId>([id]), id), id).toBeGreaterThan(top10(none, id));
    }
  });

  it("adds up the cost in home money", () => {
    const p = rank(surat, live(), 2, 7, none)[0];
    expect(p.total).toBeCloseTo(p.flightCost + p.dailyCost * 7, 4);
  });

  it("does not repeat a reason most of the list shares", () => {
    const visa = Object.fromEntries(DESTINATIONS.map((d) => [d.iso2, "visa free"]));
    const picks = rank(surat, live({ visa }), 2, 7, none);
    expect(picks.every((p) => p.why.endsWith(".") && !/visa/i.test(p.why))).toBe(true);
  });

  it("still works when visa and advisory sources are down", () => {
    expect(rank(surat, live({ visa: null, advisories: null }), 2, 7, none)).toHaveLength(20);
  });
});

it("measures distance and weather sensibly", () => {
  expect(distanceKm(surat, { lat: 13.75, lon: 100.5 })).toBeGreaterThan(2900);
  expect(distanceKm(surat, { lat: 13.75, lon: 100.5 })).toBeLessThan(3150);
  expect(weatherScore([26, 18, 2])).toBeGreaterThan(weatherScore([39, 28, 2]));
  expect(weatherScore([26, 18, 2])).toBeGreaterThan(weatherScore([26, 18, 20]));
});

describe("shared links", () => {
  const url = (over = {}) => `?${new URLSearchParams({ from: "Surat", cc: "IN", at: "21.2,72.83", month: "6", days: "9", ...over })}`;
  it("round-trips a trip", () => {
    const trip = tripFromUrl(tripToUrl(surat, 6, 9))!;
    expect(trip).toMatchObject({ month: 6, days: 9, city: { name: "Surat", iso2: "IN", country: "India" } });
  });
  it("ignores broken values", () => {
    expect(tripFromUrl("")).toBeNull();
    expect(tripFromUrl(url({ at: "x,y" }))).toBeNull();
    expect(tripFromUrl(url({ cc: "india" }))).toBeNull();
    expect(tripFromUrl(url({ month: "13", days: "900" }))).toMatchObject({ month: null, days: null });
  });
});

describe("flight search", () => {
  const from = (iso2: string, lat: number, lon: number, dest: string) => bestRoute(dest, airportsNear({ iso2, lat, lon }, airportData))!;

  it("knows an airport for every destination", () => {
    for (const d of DESTINATIONS) expect(GATEWAYS[d.id]?.length, d.id).toBeGreaterThan(0);
  });
  it("sends small cities to an airport with real connections", () => {
    expect(from("IN", 22.8, 86.2, "penang-my").from.iata).toBe("CCU"); // Jamshedpur
    expect(from("IN", 21.2, 72.8, "tokyo-jp").from.iata).toBe("BOM"); // Surat
  });
  it("uses the local airport when it flies there nonstop", () => {
    expect(from("IN", 21.2, 72.8, "dubai-ae")).toMatchObject({ from: { iata: "STV" }, direct: true });
    expect(from("GB", 51.5, -0.1, "new-york-us").from.iata).toBe("LHR");
  });
  it("always finds somewhere to leave from", () => {
    expect(from("AD", 42.5, 1.5, "tokyo-jp")).toBeTruthy(); // Andorra has no airport
  });
  it("estimates fares close to real ones", () => {
    // [km, nonstop, cheapest return fare in USD on Google Flights, 28 December 2026]
    const real: [number, boolean, number][] = [[2310, false, 317], [1150, false, 339], [1630, true, 269], [3490, true, 292], [6750, true, 640], [5400, true, 651]];
    for (const [km, nonstop, usd] of real) expect(Math.abs(flightUsd(km, nonstop) / usd - 1), `${km} km`).toBeLessThan(0.35);
  });
  it("searches the real trip length on future dates", () => {
    const today = new Date(2026, 11, 28);
    const may = tripDates(5, 7, today);
    expect(may.depart.toISOString().slice(0, 10)).toBe("2027-05-11");
    expect(may.back.toISOString().slice(0, 10)).toBe("2027-05-18");
    expect(may.onSale).toBe(true);
    expect(tripDates(12, 7, today)).toMatchObject({ onSale: false });
    for (let m = 1; m <= 12; m++) expect(tripDates(m, 7, today).depart.getTime()).toBeGreaterThan(today.getTime());
    expect(decodeURIComponent(faresUrl(from("IN", 22.8, 86.2, "penang-my"), may.depart, may.back))).toContain("from CCU to PEN on 2027-05-11 through 2027-05-18");
  });
});
