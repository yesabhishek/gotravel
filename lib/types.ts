export type City = {
  name: string;
  region?: string;
  country: string;
  iso2: string;
  lat: number;
  lon: number;
};

export type Airport = {
  iata: string;
  city: string;
  iso2: string;
  lat: number;
  lon: number;
  /** How many foreign countries it flies to nonstop. */
  reach: number;
  /** Which of our destination airports it flies to nonstop. */
  direct: string[];
  /** Distance from the traveller. */
  km: number;
};

/** Everything that changes from day to day. A source that failed comes back as null. */
export type Live = {
  home: { currency: string; usd: number };
  /** Currency code to: units per 1 unit of home money, and % change over a year. */
  fx: Record<string, { rate: number; change: number | null }>;
  fxDate: string;
  /** ISO2 to visa rule for a passport from the home country. */
  visa: Record<string, string> | null;
  /** ISO3 to US State Department advisory. */
  advisories: Record<string, { level: number; link: string; updated: string }> | null;
  /** Airports the traveller could leave from, nearest first. */
  airports: Airport[];
};
