"use client";

import { motion } from "motion/react";
import { useRef } from "react";
import { monthName } from "@/lib/score";

/** Twelve radio buttons you can also drag across to watch the list reshuffle. */
export function MonthStrip({ month, onChange }: { month: number; onChange: (month: number) => void }) {
  const strip = useRef<HTMLFieldSetElement>(null);
  const scrubbing = useRef(false);

  function scrub(e: React.PointerEvent) {
    if (!scrubbing.current) return;
    const { left, width } = strip.current!.getBoundingClientRect();
    const next = Math.min(12, Math.max(1, Math.floor(((e.clientX - left) / width) * 12) + 1));
    if (next !== month) onChange(next);
  }
  const stop = () => { scrubbing.current = false; };

  return (
    <fieldset
      ref={strip}
      className="months"
      onPointerDown={(e) => { scrubbing.current = true; scrub(e); }}
      onPointerMove={(e) => {
        if (scrubbing.current && !strip.current!.hasPointerCapture(e.pointerId)) strip.current!.setPointerCapture(e.pointerId);
        scrub(e);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
    >
      <legend className="sr">Month of travel</legend>
      {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
        <label key={m} data-on={m === month || undefined}>
          <input type="radio" name="month" value={m} checked={m === month} onChange={() => onChange(m)} aria-label={monthName(m)} />
          {m === month && <motion.i layoutId="month" transition={{ type: "spring", stiffness: 520, damping: 34 }} />}
          <span aria-hidden="true">{monthName(m)[0]}<span className="rest">{monthName(m).slice(1, 3)}</span></span>
        </label>
      ))}
    </fieldset>
  );
}
