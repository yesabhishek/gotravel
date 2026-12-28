# gotravel

Type your city and get the 20 best countries to visit next, ranked for *you*: trip cost, exchange rate, flight time, weather, festivals, food, visas and political stability.

If it helps you pick a trip, [star the repo](https://github.com/yesabhishek/gotravel) so more people find it.

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # scoring and data checks
npm run build
```

No API keys or environment variables. It deploys to Vercel as is.

## How a place is ranked

`lib/score.ts` gives every destination eight scores from 0 to 100 and takes a weighted average. Weights are in `FACTORS`; each "What matters most" chip triples its factor. One city is kept per country.

- **Level 4** (do not travel) countries and ones that refuse your passport are removed.
- **Level 3** (reconsider travel) countries lose 30% of their score and carry a warning.

| Factor | Source | Refreshed |
| --- | --- | --- |
| Currency, now vs a year ago | [Currency API](https://github.com/fawazahmed0/exchange-api) | hourly |
| Stability | [US State Department advisories](https://travel.state.gov/) | hourly |
| Visa | [Passport Index dataset](https://github.com/ilyankou/passport-index-dataset) | daily |
| Departure airport, nonstop or not | [airline-route-data](https://github.com/Jonty/airline-route-data) (no licence stated) | `npm run airports` |
| City search | [Open-Meteo](https://open-meteo.com/) (free tier is non-commercial) | on demand |
| Weather | [NASA POWER](https://power.larc.nasa.gov/), 2016 to 2025 average | `npm run climate` |
| Trip cost, flight, food, festivals | `lib/destinations.ts`, `flightUsd()` | by hand |

## Known limits

- **Flight prices are estimates from distance**, not live fares, and can be a third off either way. To use real ones, replace `flightUsd()` with a fares API (Amadeus, Duffel, Travelpayouts), which needs a key.
- Daily costs and food ratings are editorial estimates.
- Festivals marked as moving use 2027 months. Update them each year.
- Visa rules assume the traveller holds a passport from the country they start in.

## Where things are

- `components/Globe.tsx`: the globe that peels open into a map centred on you
- `components/App.tsx`: page state and controls
- `lib/live.ts`: live data and caching
- `scripts/build-climate.mjs`: rebuilds `lib/climate.json`, needed after adding a destination
- `lib/flights.ts`: picks the departure airport and dates for the Google Flights link

## Contributing

Issues and pull requests are welcome. Good places to start are `lib/destinations.ts` (daily costs, food ratings, festivals) and `lib/gateways.ts` (airports for each destination). Run `npm test` and `npm run lint` before you open a pull request.

## License

The code is [MIT](LICENSE). The data comes from the sources listed above and stays under their own terms.
