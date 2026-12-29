"use client";

import { AnimatePresence, LayoutGroup, MotionConfig, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { countryName, money, tripFromUrl, tripToUrl } from "@/lib/format";
import { tripDates } from "@/lib/flights";
import { FACTORS, monthName, rank, type FactorId } from "@/lib/score";
import type { City, Live } from "@/lib/types";
import { CityInput } from "./CityInput";
import { Glow } from "./Glow";
import { Globe } from "./Globe";
import { MonthStrip } from "./MonthStrip";
import { Roll } from "./Roll";
import { Row } from "./Row";

const EXAMPLES: City[] = [
  { name: "Surat", region: "Gujarat", country: "India", iso2: "IN", lat: 21.196, lon: 72.83 },
  { name: "Nairobi", country: "Kenya", iso2: "KE", lat: -1.283, lon: 36.817 },
  { name: "São Paulo", country: "Brazil", iso2: "BR", lat: -23.548, lon: -46.636 },
];

const REPO = "https://github.com/yesabhishek/gotravel";

const nextMonth = () => ((new Date().getMonth() + 1) % 12) + 1;
const tap = { whileTap: { scale: 0.93 }, transition: { type: "spring", stiffness: 600, damping: 22 } } as const;

export function App() {
  const [city, setCity] = useState<City | null>(null);
  const [month, setMonth] = useState(1);
  const [days, setDays] = useState(7);
  const [boosts, setBoosts] = useState<ReadonlySet<FactorId>>(new Set());
  const [live, setLive] = useState<Live | null>(null);
  const [today, setToday] = useState<Date | null>(null);
  const [failed, setFailed] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [spinId, setSpinId] = useState<string | null>(null);
  const request = useRef<AbortController>(null);
  const spinTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const start = useCallback(async (next: City) => {
    request.current?.abort();
    clearTimeout(spinTimer.current);
    const abort = (request.current = new AbortController());
    setCity(next);
    setToday(new Date());
    setLive(null);
    setFailed(false);
    setOpenId(null);
    setHoverId(null);
    setSpinId(null);
    try {
      const res = await fetch(`/api/live?country=${next.iso2}&at=${next.lat.toFixed(1)},${next.lon.toFixed(1)}`, { signal: abort.signal });
      if (!res.ok) throw new Error();
      setLive(await res.json());
      window.kepler?.("trips ranked");
    } catch {
      if (!abort.signal.aborted) setFailed(true);
    }
  }, []);

  const reset = useCallback(() => {
    request.current?.abort();
    clearTimeout(spinTimer.current);
    setCity(null);
    setLive(null);
    setFailed(false);
    setOpenId(null);
    setHoverId(null);
    setSpinId(null);
    setBoosts(new Set());
    setDays(7);
  }, []);

  function goHome() {
    window.history.pushState(null, "", window.location.pathname);
    window.scrollTo({ top: 0, behavior: "smooth" });
    reset();
    // Ready to type, except on touch screens, where this would pop the keyboard up.
    if (window.matchMedia("(hover: hover)").matches) document.querySelector<HTMLInputElement>(".city input")?.focus();
  }

  function choose(next: City) {
    if (!city) {
      setMonth(nextMonth());
      // A new history entry, so the browser's Back button returns to the start.
      window.history.pushState(null, "", tripToUrl(next, nextMonth(), days));
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    start(next);
  }

  // Open a shared link straight into its results, and follow the browser's Back and Forward.
  useEffect(() => {
    const follow = () => {
      const trip = tripFromUrl(window.location.search);
      if (!trip) return reset();
      setMonth(trip.month ?? nextMonth());
      if (trip.days) setDays(trip.days);
      start(trip.city);
    };
    const timer = setTimeout(follow);
    window.addEventListener("popstate", follow);
    return () => { clearTimeout(timer); window.removeEventListener("popstate", follow); };
  }, [start, reset]);

  useEffect(() => {
    if (city) window.history.replaceState(null, "", tripToUrl(city, month, days));
  }, [city, month, days]);

  const picks = useMemo(
    () => (city && live ? rank(city, live, month, days, boosts) : []),
    [city, live, month, days, boosts],
  );

  const dates = useMemo(() => (today ? tripDates(month, days, today) : null), [month, days, today]);

  function reveal(id: string) {
    setOpenId(id);
    // Wait for the previous row to start folding before measuring.
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
  }

  function pickForMe() {
    window.kepler?.("random pick asked");
    clearTimeout(spinTimer.current);
    setOpenId(null);
    setHoverId(null);
    const winner = picks[Math.floor(Math.random() * picks.length)].dest.id;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return reveal(winner);
    const hops = 17;
    let last = "";
    const hop = (n: number) => {
      if (n === hops) {
        setSpinId(null);
        return reveal(winner);
      }
      const others = picks.filter((p) => p.dest.id !== last);
      last = n === hops - 1 ? winner : others[Math.floor(Math.random() * others.length)].dest.id;
      setSpinId(last);
      spinTimer.current = setTimeout(() => hop(n + 1), 55 + 330 * (n / hops) ** 3);
    };
    hop(0);
  }
  useEffect(() => () => clearTimeout(spinTimer.current), []);

  function toggleBoost(id: FactorId) {
    if (!boosts.has(id)) window.kepler?.("priority picked", { priority: id });
    setBoosts((old) => {
      const next = new Set(old);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  const spinning = spinId !== null;
  const activeId = spinId ?? hoverId ?? (picks.some((p) => p.dest.id === openId) ? openId : null);
  const cheapest = picks.length ? Math.min(...picks.map((p) => p.total)) : 0;

  return (
    <MotionConfig reducedMotion="user">
      <main className="app" data-stage={city ? "results" : "start"}>
        <header className="ask" data-section="Your city">
          <div className="top">
            <p className="brand">
              {city ? (
                <button type="button" className="home" onClick={goHome} aria-label="Back to the start">
                  <motion.i initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 26 }}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" /></svg>
                  </motion.i>
                  gotravel
                </button>
              ) : "gotravel"}
            </p>
            <button type="button" className="github" popoverTarget="star" aria-label="gotravel on GitHub">
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" /></svg>
            </button>
            <div id="star" className="star" popover="auto" role="dialog" aria-labelledby="star-title">
              <strong id="star-title">gotravel is open source</strong>
              <p>If it helps you pick a trip, give it a star so more people find it.</p>
              <a className="button" href={REPO} target="_blank" rel="noopener">Star on GitHub</a>
            </div>
          </div>
          <h1><span>Where should I go next from</span> <CityInput city={city} onChoose={choose} /></h1>
          <AnimatePresence initial={false}>
            {!city && (
              <motion.div className="intro" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3 }}>
                <p>We compare trip cost, exchange rates, weather, visas, festivals and politics, then rank the 20 best countries to visit from where you are.</p>
                <p className="try">
                  Try
                  {EXAMPLES.map((c) => (
                    <motion.button key={c.name} type="button" className="chip" onClick={() => choose(c)} {...tap}>{c.name}</motion.button>
                  ))}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </header>

        <div className="map" data-section="Globe">
          <Globe origin={city} picks={picks} activeId={activeId} spinning={spinning} onHover={spinning ? () => {} : setHoverId} onSelect={reveal} />
        </div>

        {city && (
          <section className="results" aria-label="Results">
            {failed && (
              <div className="notice" role="alert">
                <p>We couldn&apos;t load today&apos;s exchange rates, so we can&apos;t price trips yet.</p>
                <button type="button" className="button" onClick={() => start(city)}>Try again</button>
              </div>
            )}
            {!failed && !live && <p className="notice loading" role="status">Checking exchange rates, visas and travel advice</p>}
            {live && picks.length > 0 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                <fieldset className="care">
                  <legend>What matters most to you?</legend>
                  {FACTORS.map(({ id, chip }) => (
                    <motion.button key={id} type="button" className="chip" aria-pressed={boosts.has(id)} onClick={() => toggleBoost(id)} {...tap}>
                      {chip}
                    </motion.button>
                  ))}
                </fieldset>

                <div className="when" data-section="Month and days">
                  <MonthStrip month={month} onChange={setMonth} />
                  <div className="days" role="group" aria-label="Trip length">
                    <motion.button type="button" aria-label="One day less" disabled={days <= 2} onClick={() => setDays(days - 1)} {...tap}>−</motion.button>
                    <output aria-live="polite"><Roll>{days}</Roll> days</output>
                    <motion.button type="button" aria-label="One day more" disabled={days >= 30} onClick={() => setDays(days + 1)} {...tap}>+</motion.button>
                  </div>
                </div>

                <div className="heading">
                  <h2>
                    {picks.length} countries for <Roll>{monthName(month)}</Roll>
                    <small>From {money(cheapest, live.home.currency, city.iso2)} per person, flights included</small>
                  </h2>
                  <motion.button type="button" className="button" onClick={pickForMe} disabled={spinning} {...tap}>Pick one for me</motion.button>
                </div>

                {(!live.visa || !live.advisories) && (
                  <p className="notice">
                    {[!live.visa && "Visa rules", !live.advisories && "Travel advisories"].filter(Boolean).join(" and ")} didn&apos;t load, so check them yourself before booking.
                  </p>
                )}

                <LayoutGroup>
                  <div className="list" data-section="Ranked countries">
                    <Glow activeId={activeId} />
                    <ol>
                    <AnimatePresence mode="popLayout">
                      {picks.map((pick, i) => (
                        <Row
                          key={pick.dest.id}
                          pick={pick}
                          place={i + 1}
                          origin={city}
                          currency={live.home.currency}
                          dates={dates!}
                          days={days}
                          open={openId === pick.dest.id}
                          active={activeId === pick.dest.id}
                          onToggle={() => setOpenId(openId === pick.dest.id ? null : pick.dest.id)}
                          onHover={spinning ? () => {} : setHoverId}
                        />
                      ))}
                    </AnimatePresence>
                    </ol>
                  </div>
                </LayoutGroup>

                <footer data-section="Before you book">
                  <h2>Before you book</h2>
                  <p>
                    Prices are estimates. Flight cost comes from distance, not live fares, and can be a third off either way. Daily costs assume a shared simple room, local food and public transport. Visa rules assume a passport from {countryName(city.iso2)}.
                  </p>
                  <p>
                    Exchange rates from{" "}
                    <a href="https://github.com/fawazahmed0/exchange-api">Currency API</a>, {live.fxDate}. Visa rules from{" "}
                    <a href="https://github.com/ilyankou/passport-index-dataset">Passport Index</a>. Stability from{" "}
                    <a href="https://travel.state.gov/">US State Department</a> advisories. Weather is a ten-year average from{" "}
                    <a href="https://power.larc.nasa.gov/">NASA POWER</a>. Airline routes from{" "}
                    <a href="https://github.com/Jonty/airline-route-data">airline-route-data</a>. City search by{" "}
                    <a href="https://open-meteo.com/">Open-Meteo</a>.
                  </p>
                </footer>
              </motion.div>
            )}
          </section>
        )}

        <p className="credit">
          Made with love by <a href="https://www.abhishekchoudhury.com" target="_blank" rel="noopener">Abhishek Choudhury</a>
        </p>
      </main>
    </MotionConfig>
  );
}
