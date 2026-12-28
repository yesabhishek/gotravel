// Rebuilds lib/climate.json: ten years of NASA POWER daily weather, averaged by month.
// Run with: npm run climate
//
// NASA's cells are about 50 km wide, which skews two kinds of place:
//  - coastal cities whose cell is mostly sea (tiny day/night range): we
//    average in the neighbouring cell with the most land-like range.
//  - valleys and mountain towns: we shift temperature by 6.5 C per km between
//    the cell's average elevation and the town's real elevation.
import { writeFile } from "node:fs/promises";
import { DESTINATIONS } from "../lib/destinations.ts";

const FROM = 2016, TO = 2025, RAINY_MM = 3, SEA_RANGE = 5.5, LAPSE = 6.5 / 1000;

async function getJson(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (attempt === 4) throw new Error(`${url}: ${err.message}`);
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
}

async function cell(lat, lon) {
  const json = await getJson(`https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M_MAX,T2M_MIN,PRECTOTCORR&community=RE&longitude=${lon}&latitude=${lat}&start=${FROM}0101&end=${TO}1231&format=JSON`);
  const p = json.properties.parameter;
  const months = Array.from({ length: 12 }, () => ({ hi: 0, lo: 0, rain: 0, n: 0 }));
  for (const day of Object.keys(p.T2M_MAX)) {
    if (p.T2M_MAX[day] < -90) continue;
    const m = months[Number(day.slice(4, 6)) - 1];
    m.hi += p.T2M_MAX[day]; m.lo += p.T2M_MIN[day]; m.n++;
    if (p.PRECTOTCORR[day] >= RAINY_MM) m.rain++;
  }
  for (const m of months) { m.hi /= m.n; m.lo /= m.n; m.rain /= TO - FROM + 1; }
  const range = months.reduce((sum, m) => sum + m.hi - m.lo, 0) / 12;
  return { months, range, elevation: json.geometry.coordinates[2] };
}

async function normals({ lat, lon }, elevation) {
  const home = await cell(lat, lon);
  let temp = home;
  if (home.range < SEA_RANGE) {
    for (const [dy, dx] of [[0.5, 0], [-0.5, 0], [0, 0.6], [0, -0.6]]) {
      const near = await cell(lat + dy, lon + dx);
      if (near.range > temp.range) temp = near;
    }
  }
  // Averages the city's cell with the inland one (they are the same cell unless it was mostly sea).
  const blend = (i, key) => [home, temp].reduce(
    (sum, c) => sum + (c.months[i][key] + (c.elevation - elevation) * LAPSE) / 2, 0);
  // [average high C, average low C, rainy days in the month]
  return home.months.map((m, i) => [
    Math.round(blend(i, "hi")), Math.round(blend(i, "lo")), Math.round(m.rain),
  ]);
}

const elevations = [];
for (let i = 0; i < DESTINATIONS.length; i += 100) {
  const part = DESTINATIONS.slice(i, i + 100);
  const json = await getJson(`https://api.open-meteo.com/v1/elevation?latitude=${part.map((x) => x.lat)}&longitude=${part.map((x) => x.lon)}`);
  elevations.push(...json.elevation);
}

const out = {};
const queue = DESTINATIONS.map((dest, i) => [dest, elevations[i]]);
await Promise.all(Array.from({ length: 5 }, async () => {
  while (queue.length) {
    const [dest, elevation] = queue.shift();
    out[dest.id] = await normals(dest, elevation);
  }
}));

const lines = DESTINATIONS.map(({ id }) => `  ${JSON.stringify(id)}: ${JSON.stringify(out[id])}`);
await writeFile(new URL("../lib/climate.json", import.meta.url), `{\n${lines.join(",\n")}\n}\n`);
console.log(`Wrote ${lines.length} places`);
