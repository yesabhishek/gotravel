import "server-only";
import { cacheLife } from "next/cache";
import { countries, type TCountryCode } from "countries-list";
import { DESTINATIONS } from "./destinations";
import airports from "./airports.json";
import { airportsNear } from "./flights";
import type { City, Live } from "./types";

async function get(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(12_000) });
  if (!res.ok) throw new Error(`${res.status} from ${new URL(url).host}`);
  return res;
}

/** All rates are units per 1 USD, so one cached table serves every home currency. */
async function usdRates(date: string): Promise<{ date: string; usd: Record<string, number> }> {
  "use cache";
  if (date === "latest") cacheLife("hours");
  else cacheLife("max");
  const json = await (await get(`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${date}/v1/currencies/usd.min.json`)).json();
  return { date: json.date, usd: json.usd };
}

/** Passport Index data: "Passport,Destination,Requirement" rows with ISO2 codes. */
async function visaRules(passport: string): Promise<Record<string, string>> {
  "use cache";
  cacheLife("days");
  const csv = await (await get("https://raw.githubusercontent.com/ilyankou/passport-index-dataset/master/passport-index-tidy-iso2.csv")).text();
  const rules: Record<string, string> = {};
  for (const line of csv.split("\n")) {
    const [from, to, rule] = line.trim().split(",");
    if (from === passport && rule) rules[to] = rule;
  }
  if (!Object.keys(rules).length) throw new Error(`No visa rules for ${passport}`);
  return rules;
}

type Advisory = { Title: string; Link: string; Updated: string };

async function advisories(): Promise<NonNullable<Live["advisories"]>> {
  "use cache";
  cacheLife("hours");
  const rows: Advisory[] = await (await get("https://cadataapi.state.gov/api/TravelAdvisories")).json();
  const out: NonNullable<Live["advisories"]> = {};
  for (const { Title, Link, Updated } of rows) {
    // The feed's own country codes are not ISO, but its links end in destination.<iso3>.html
    const iso3 = Link.match(/destination\.([a-z]{3})\.html/)?.[1]?.toUpperCase();
    const level = Number(Title.match(/Level (\d)/)?.[1]);
    if (iso3 && level) out[iso3] = { level, link: Link, updated: Updated.slice(0, 10) };
  }
  if (!Object.keys(out).length) throw new Error("Advisory feed was empty");
  return out;
}

const orNull = <T,>(promise: Promise<T>, what: string) =>
  promise.catch((err: Error) => {
    console.error(`[live] ${what} unavailable: ${err.message}`);
    return null;
  });

export const isCountry = (code: string): code is TCountryCode => Object.hasOwn(countries, code);

export async function getLive(country: TCountryCode, at: { lat: number; lon: number }): Promise<Live> {
  const lastYear = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 10);
  const [now, before, visa, advice] = await Promise.all([
    usdRates("latest"),
    orNull(usdRates(lastYear), "last year's exchange rates"),
    orNull(visaRules(country), "visa rules"),
    orNull(advisories(), "travel advisories"),
  ]);

  // Some countries list several currencies; use the first one we have a rate for.
  const currency = countries[country].currency.find((c) => now.usd[c.toLowerCase()]) ?? "USD";
  const home = currency.toLowerCase();
  const fx: Live["fx"] = {};
  for (const code of new Set(DESTINATIONS.map((x) => x.currency))) {
    const key = code.toLowerCase();
    if (!now.usd[key]) continue;
    const rate = now.usd[key] / now.usd[home];
    const old = before?.usd[key] && before.usd[home] ? before.usd[key] / before.usd[home] : null;
    fx[code] = { rate, change: old ? (rate / old - 1) * 100 : null };
  }
  return { home: { currency, usd: 1 / now.usd[home] }, fx, fxDate: now.date, visa, advisories: advice, airports: airportsNear({ iso2: country, ...at }, airports) };
}

type GeoResult = { name: string; admin1?: string; country?: string; country_code?: string; latitude: number; longitude: number };

export async function searchCities(query: string): Promise<City[]> {
  "use cache";
  cacheLife("weeks");
  const url = `https://geocoding-api.open-meteo.com/v1/search?count=6&language=en&name=${encodeURIComponent(query)}`;
  const { results = [] }: { results?: GeoResult[] } = await (await get(url)).json();
  return results
    .filter((r) => r.country && r.country_code && isCountry(r.country_code))
    .map((r) => ({ name: r.name, region: r.admin1, country: r.country!, iso2: r.country_code!, lat: r.latitude, lon: r.longitude }));
}
