import climate from "./climate.json";
import { DESTINATIONS, type Destination } from "./destinations";
import { bestRoute, type Route } from "./flights";
import { distanceKm } from "./geo";
import type { City, Live } from "./types";

export const FACTORS = [
  { id: "cost", label: "Trip cost", chip: "Low cost", weight: 30 },
  { id: "currency", label: "Currency", chip: "Strong currency", weight: 9 },
  { id: "flight", label: "Flight", chip: "Short flight", weight: 13 },
  { id: "weather", label: "Weather", chip: "Good weather", weight: 18 },
  { id: "festival", label: "Festivals", chip: "Festivals", weight: 8 },
  { id: "food", label: "Food", chip: "Food", weight: 7 },
  { id: "visa", label: "Visa", chip: "Easy visa", weight: 12 },
  { id: "safety", label: "Stability", chip: "Calm politics", weight: 10 },
] as const;

export type FactorId = (typeof FACTORS)[number]["id"];
export type Fact = { score: number; text: string };

export type Pick = {
  dest: Destination;
  score: number;
  /** Home money, per person. */
  total: number;
  flightCost: number;
  dailyCost: number;
  hours: number;
  km: number;
  facts: Record<FactorId, Fact>;
  why: string;
  warning: string | null;
  advisoryLink: string | null;
  route: Route | null;
};

const BOOST = 3;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** Prices here have been rising fast enough to eat most of an exchange-rate gain. */
const HIGH_INFLATION = new Set(["TRY", "ARS", "EGP", "BOB"]);

const clamp = (n: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n));
export const monthName = (m: number) => MONTHS[m - 1];

/** Time in the air: cruise at 850 km/h plus climb and descent. Ignores layovers. */
export const flightHours = (km: number) => 0.6 + km / 850;
/**
 * Rough return economy fare in USD. A distance model, not a quote: fitted to
 * eight Google Flights fares in December 2026, each within about 35%.
 */
export const flightUsd = (km: number, nonstop: boolean) => 110 + km * 0.075 + (nonstop ? 0 : 90);

export function weatherScore([hi, , rain]: number[]) {
  const temp = hi < 20 ? 100 - (20 - hi) * 5 : hi > 30 ? 100 - (hi - 30) * 8 : 100;
  const dry = 100 - Math.max(0, rain - 3) * 6;
  return clamp(0.5 * clamp(temp) + 0.5 * clamp(dry));
}

function weatherFact(normals: number[], month: number): Fact {
  const [hi, , rain] = normals;
  const feel = hi >= 35 ? "Very hot" : hi >= 30 ? "Hot" : hi >= 20 ? "Warm" : hi >= 12 ? "Cool" : hi >= 3 ? "Cold" : "Freezing";
  const wet = rain <= 3 ? "dry" : rain <= 8 ? "some rain" : "wet";
  return {
    score: weatherScore(normals),
    text: `${feel}, ${wet}. Highs near ${hi}°C, about ${rain} rainy day${rain === 1 ? "" : "s"} in ${monthName(month)}.`,
  };
}

function festivalFact(dest: Destination, month: number): Fact & { name: string | null } {
  const now = dest.fests.find(([, months]) => months.includes(month));
  if (now) {
    const [name, , moves] = now;
    return { score: 100, name, text: `${name}.${moves ? " The date moves each year, so check before booking." : ""}` };
  }
  const next = dest.fests
    .map(([name, months]) => ({ name, gap: Math.min(...months.map((m) => (m - month + 12) % 12)) }))
    .sort((a, b) => a.gap - b.gap)[0];
  if (!next) return { score: 15, name: null, text: "Nothing big on our calendar." };
  const when = monthName(((month + next.gap - 1) % 12) + 1);
  return { score: next.gap === 1 ? 40 : 15, name: null, text: `Nothing big in ${monthName(month)}. ${next.name} is in ${when}.` };
}

const VISA: Record<string, Fact> = {
  "visa free": { score: 100, text: "No visa needed." },
  eta: { score: 88, text: "Quick online travel authorisation." },
  "visa on arrival": { score: 85, text: "Visa on arrival." },
  "e-visa": { score: 65, text: "Apply for an e-visa online." },
  "visa required": { score: 15, text: "Visa needed in advance, so start early." },
};

function visaFact(rule: string | undefined): Fact {
  if (!rule) return { score: 50, text: "We couldn't check visa rules. Ask the embassy." };
  if (VISA[rule]) return VISA[rule];
  const days = Number(rule);
  if (days > 0) return { score: days >= 14 ? 100 : 90, text: `No visa needed for up to ${days} days.` };
  return { score: 50, text: "We couldn't check visa rules. Ask the embassy." };
}

const SAFETY: Record<number, Fact> = {
  1: { score: 100, text: "Calm. Normal precautions advised." },
  2: { score: 75, text: "Mostly calm. Extra caution advised." },
  3: { score: 10, text: "Tense. Official advice is to reconsider travel." },
};

function currencyFact(dest: Destination, live: Live): Fact & { change: number | null } {
  const home = live.home.currency;
  if (dest.currency === home) return { score: 70, change: null, text: "Same money as home, so no exchange fees." };
  const fx = live.fx[dest.currency];
  if (!fx) return { score: 50, change: null, text: "No exchange rate available today." };
  const rate = `1 ${home} buys ${fx.rate.toLocaleString("en", { maximumSignificantDigits: 3 })} ${dest.currency}`;
  if (fx.change === null) return { score: 50, change: null, text: `${rate}.` };
  const pct = Math.round(fx.change);
  const inflated = HIGH_INFLATION.has(dest.currency) && pct > 0;
  const score = clamp(50 + fx.change * 4, 5, inflated ? 60 : 100);
  const trend = pct === 0 ? "about the same as a year ago" : `${Math.abs(pct)}% ${pct > 0 ? "more" : "less"} than a year ago`;
  return {
    score,
    change: inflated ? null : fx.change,
    text: `${rate}, ${trend}.${inflated ? " Local prices have climbed too." : ""}`,
  };
}

function flightFact(hours: number, route: Route | null): Fact {
  const h = hours < 10 ? Math.round(hours * 2) / 2 : Math.round(hours);
  const time = `bout ${h} hour${h === 1 ? "" : "s"} in the air`;
  const base = 108 - hours * 7;
  if (!route) return { score: clamp(base - 12, 5), text: `A${time}, before any layovers.` };
  const { from, direct } = route;
  const away = from.km > 60 ? `, ${from.km} km away` : "";
  return {
    score: clamp(direct ? base : base - 12, 5),
    text: `${direct ? "Nonstop" : "One stop or more"} from ${from.city} (${from.iata})${away}. A${time}.`,
  };
}

type Reason = { kind: string; text: string };

export function rank(origin: City, live: Live, month: number, days: number, boosts: ReadonlySet<FactorId>, limit = 20): Pick[] {
  const toHome = 1 / live.home.usd;
  const pool = DESTINATIONS.filter((dest) => {
    if (dest.iso2 === origin.iso2) return false;
    if (live.visa?.[dest.iso2] === "no admission") return false;
    return (live.advisories?.[dest.iso3]?.level ?? 0) < 4;
  }).map((dest) => {
    const km = distanceKm(origin, dest);
    const route = bestRoute(dest.id, live.airports);
    // Price and time the flight from the airport they would really use.
    const flown = route ? distanceKm(route.from, dest) : km;
    const flight = flightUsd(flown, route?.direct ?? false);
    return { dest, km, flown, route, flight, usd: flight + dest.day * days };
  });
  if (!pool.length) return [];

  const costs = pool.map((p) => Math.log(p.usd));
  const min = Math.min(...costs);
  const spread = Math.max(...costs) - min || 1;

  const picks = pool.map(({ dest, km, flown, route, flight, usd }): Pick & { reasons: Reason[] } => {
    const hours = flightHours(flown);
    const normals = (climate as Record<string, number[][]>)[dest.id][month - 1];
    const advisory = live.advisories?.[dest.iso3];
    const festival = festivalFact(dest, month);
    const currency = currencyFact(dest, live);
    const facts: Record<FactorId, Fact> = {
      cost: { score: clamp(100 * (1 - (Math.log(usd) - min) / spread)), text: "" },
      currency,
      flight: flightFact(hours, route),
      weather: weatherFact(normals, month),
      festival,
      food: { score: dest.food * 20, text: `Come hungry for ${dest.dish}.` },
      visa: visaFact(live.visa?.[dest.iso2]),
      safety: (advisory && SAFETY[advisory.level]) || { score: 60, text: "No current advisory found." },
    };

    let sum = 0;
    let weights = 0;
    for (const f of FACTORS) {
      const w = f.weight * (boosts.has(f.id) ? BOOST : 1);
      sum += facts[f.id].score * w;
      weights += w;
    }
    const tense = advisory?.level === 3;

    const reasons: Reason[] = [];
    const add = (kind: string, text: string) => reasons.push({ kind, text });
    if (festival.name) add("festival", `you'd catch ${festival.name}`);
    if (currency.change !== null && currency.change >= 4) add("currency", `your money goes ${Math.round(currency.change)}% further than last year`);
    if (facts.visa.score >= 90) add("visa", "no visa needed");
    if (facts.weather.score >= 90) add("weather", `it's ${normals[0]}°C and dry`);
    if (hours <= 4.5 && route?.direct) add("flight", "it's a short nonstop flight");
    if (facts.cost.score >= 75) add("cost", "it's one of the cheapest trips from you");

    return {
      dest, km, hours, facts, route,
      // Tense places drop well down the list but stay visible, clearly marked.
      score: (sum / weights) * (tense ? 0.7 : 1),
      total: usd * toHome,
      flightCost: flight * toHome,
      dailyCost: dest.day * toHome,
      why: "",
      reasons,
      warning: tense ? "Official advice is to reconsider travel right now" : null,
      advisoryLink: advisory?.link ?? null,
    };
  });

  // Keep the best city per country, so 20 picks means 20 countries.
  const seen = new Set<string>();
  const top = picks
    .sort((a, b) => b.score - a.score)
    .filter(({ dest }) => !seen.has(dest.iso2) && seen.add(dest.iso2))
    .slice(0, limit);

  // Lead with what sets a place apart: a reason most of the list shares says little.
  const shared: Record<string, number> = {};
  for (const { reasons } of top) for (const { kind } of reasons) shared[kind] = (shared[kind] ?? 0) + 1;
  return top.map(({ reasons, ...pick }) => {
    const telling = reasons
      .filter(({ kind }) => kind === "festival" || shared[kind] <= top.length * 0.6)
      .sort((a, b) => shared[a.kind] - shared[b.kind])
      .slice(0, 2)
      .map(({ text }) => text);
    const why = telling.length ? `${telling.join(", and ")}.` : `${pick.dest.draw}.`;
    return { ...pick, why: why[0].toUpperCase() + why.slice(1) };
  });
}
