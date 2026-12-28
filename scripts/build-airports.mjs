// Rebuilds lib/airports.json from current airline schedules. Run with: npm run airports
// Keeps airports with at least one international route, and which of our gateways each reaches nonstop.
import { writeFile } from "node:fs/promises";
import { DESTINATIONS } from "../lib/destinations.ts";
import { GATEWAYS } from "../lib/gateways.ts";

const res = await fetch("https://raw.githubusercontent.com/Jonty/airline-route-data/main/airline_routes.json");
if (!res.ok) throw new Error(`HTTP ${res.status}`);
const data = await res.json();

for (const { id } of DESTINATIONS) {
  if (!GATEWAYS[id]?.length) throw new Error(`${id} has no gateway airport`);
  if (!data[GATEWAYS[id][0]]?.routes.length) console.warn(`Check ${id}: ${GATEWAYS[id][0]} has no routes`);
}

const wanted = new Set(Object.values(GATEWAYS).flat());
const airports = [];
for (const a of Object.values(data)) {
  const abroad = new Set(a.routes.map((r) => data[r.iata]?.country_code).filter((cc) => cc && cc !== a.country_code));
  if (!abroad.size) continue;
  airports.push({
    iata: a.iata, city: a.city_name, iso2: a.country_code,
    lat: Number(Number(a.latitude).toFixed(2)), lon: Number(Number(a.longitude).toFixed(2)),
    reach: abroad.size,
    direct: a.routes.map((r) => r.iata).filter((code) => wanted.has(code)).sort(),
  });
}
airports.sort((a, b) => a.iata.localeCompare(b.iata));
await writeFile(new URL("../lib/airports.json", import.meta.url), `[\n${airports.map((a) => JSON.stringify(a)).join(",\n")}\n]\n`);
console.log(`Wrote ${airports.length} airports`);
