"use client";

import { AnimatePresence, motion, useSpring, useTransform } from "motion/react";
import { useEffect } from "react";
import { flag, money } from "@/lib/format";
import { faresUrl, type tripDates } from "@/lib/flights";
import { FACTORS, type Pick } from "@/lib/score";
import type { City } from "@/lib/types";
import { Roll } from "./Roll";

const spring = { type: "spring", stiffness: 420, damping: 38 } as const;

/** A price that counts to its new value when the trip changes. */
function Price({ value, currency, iso2 }: { value: number; currency: string; iso2: string }) {
  const smooth = useSpring(value, { stiffness: 180, damping: 28 });
  useEffect(() => smooth.set(value), [smooth, value]);
  return <motion.span>{useTransform(smooth, (v) => money(v, currency, iso2))}</motion.span>;
}

type Props = {
  pick: Pick;
  place: number;
  origin: City;
  currency: string;
  dates: ReturnType<typeof tripDates>;
  days: number;
  open: boolean;
  active: boolean;
  onToggle: () => void;
  onHover: (id: string | null) => void;
};

export function Row({ pick, place, origin, currency, dates, days, open, active, onToggle, onHover }: Props) {
  const { dest, facts } = pick;
  const cash = (n: number) => money(n, currency, origin.iso2);
  const { route } = pick;
  const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  const when = `${day(dates.depart)} to ${day(dates.back)}`;

  return (
    <motion.li
      layout="position"
      id={dest.id}
      className="row"
      data-active={active || undefined}
      data-open={open || undefined}
      initial={{ opacity: 0, x: -28 }}
      animate={{ opacity: 1, x: 0, transition: { ...spring, delay: Math.min(place, 10) * 0.035 } }}
      exit={{ opacity: 0, x: 28, transition: { duration: 0.16 } }}
      transition={spring}
      onPointerEnter={(e) => e.pointerType === "mouse" && onHover(dest.id)}
      onPointerLeave={() => onHover(null)}
    >
      <button type="button" className="summary" aria-expanded={open} onClick={onToggle}>
        <span className="place"><Roll>{place}</Roll></span>
        <span className="name">
          <strong>{dest.city}</strong> <span>{dest.country} <span aria-hidden="true">{flag(dest.iso2)}</span></span>
        </span>
        <span className="price"><Price value={pick.total} currency={currency} iso2={origin.iso2} /></span>
        <span className="why">
          {pick.why}
          {pick.warning && <em>{pick.warning}.</em>}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            className="more"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 34 }}
          >
            <div className="more-inner">
              <p className="draw">{dest.draw}.</p>
              <dl>
                {FACTORS.map(({ id, label }, i) => (
                  <div key={id}>
                    <dt>{label}</dt>
                    <dd className="bar" aria-label={`${Math.round(facts[id].score)} out of 100`}>
                      <motion.i
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: Math.max(0.04, facts[id].score / 100) }}
                        transition={{ type: "spring", stiffness: 140, damping: 20, delay: 0.08 + i * 0.04 }}
                      />
                    </dd>
                    <dd>
                      {id === "cost"
                        ? `About ${cash(pick.flightCost)} return flight, plus ${days} days at ${cash(pick.dailyCost)}.`
                        : facts[id].text}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="links">
                {route && dates.onSale && (
                  <a className="button" href={faresUrl(route, dates.depart, dates.back)} target="_blank" rel="noreferrer" onClick={() => window.kepler?.("fares checked", { country: dest.iso2 })}>
                    Check fares, {when}
                  </a>
                )}
                {!dates.onSale && <span>Airlines haven&apos;t opened bookings for {when} yet.</span>}
                {pick.advisoryLink && <a href={pick.advisoryLink} target="_blank" rel="noreferrer">Read the travel advice</a>}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}
