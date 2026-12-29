"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { flag } from "@/lib/format";
import type { City } from "@/lib/types";

type Props = { city: City | null; onChoose: (city: City) => void };

export function CityInput({ city, onChoose }: Props) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  // null means "not editing": show the chosen city.
  const [draft, setDraft] = useState<string | null>(null);
  const [found, setFound] = useState<{ query: string; cities: City[]; failed?: boolean } | null>(null);
  const [index, setIndex] = useState(0);
  const enterPressed = useRef(false);

  const query = draft?.trim() ?? "";
  const ready = found?.query === query ? found : null;
  const cities = ready?.cities ?? [];
  const open = query.length >= 2 && ready !== null;

  function choose(next: City) {
    setDraft(null);
    setFound(null);
    enterPressed.current = false;
    input.current?.blur();
    onChoose(next);
  }
  const chooseRef = useRef(choose);
  useEffect(() => { chooseRef.current = choose; });

  useEffect(() => {
    if (query.length < 2) return;
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/cities?q=${encodeURIComponent(query)}`, { signal: abort.signal });
        if (!res.ok) throw new Error();
        const list: City[] = await res.json();
        // Enter was pressed before results arrived: take the best match.
        if (enterPressed.current && list[0]) return chooseRef.current(list[0]);
        setFound({ query, cities: list });
      } catch {
        if (!abort.signal.aborted) setFound({ query, cities: [], failed: true });
      }
      enterPressed.current = false;
      setIndex(0);
    }, 160);
    return () => { clearTimeout(timer); abort.abort(); };
  }, [query]);

  // Tapping elsewhere closes the list. A scroll ends in pointercancel, so it doesn't.
  useEffect(() => {
    let outside = false;
    const down = (e: PointerEvent) => { outside = !box.current?.contains(e.target as Node); };
    const up = () => { if (outside) setDraft(null); };
    document.addEventListener("pointerdown", down);
    document.addEventListener("pointerup", up);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("pointerup", up);
    };
  }, []);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (cities.length) setIndex((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + cities.length) % cities.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (cities[index]) choose(cities[index]);
      else enterPressed.current = true;
    } else if (e.key === "Escape") {
      setDraft(null);
      input.current?.blur();
    }
  }

  return (
    <div className="city" ref={box}>
      <input
        ref={input}
        value={draft ?? city?.name ?? ""}
        placeholder="your city"
        aria-label="Your city"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open && cities.length ? `${id}-${index}` : undefined}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="go"
        onFocus={(e) => e.target.select()}
        onChange={(e) => { setDraft(e.target.value); enterPressed.current = false; }}
        // Phones can drop focus by themselves, as when the keyboard closes. Only
        // focus moving to something else means the search was abandoned.
        onBlur={(e) => { if (e.relatedTarget) setDraft(null); }}
        onKeyDown={onKeyDown}
      />
      <AnimatePresence>
        {open && (
          <motion.ul
            id={`${id}-list`}
            role="listbox"
            data-kepler-ignore
            aria-label="Matching cities"
            className="matches"
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.12 } }}
            transition={{ type: "spring", stiffness: 500, damping: 34 }}
          >
            {cities.map((c, i) => (
              <li
                key={`${c.lat},${c.lon}`}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === index}
                onPointerMove={() => setIndex(i)}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => choose(c)}
              >
                {i === index && <motion.i layoutId={`${id}-hl`} transition={{ type: "spring", stiffness: 600, damping: 40 }} />}
                <span aria-hidden="true">{flag(c.iso2)}</span>
                <strong>{c.name}</strong>
                <small>{[c.region, c.country].filter(Boolean).join(", ")}</small>
              </li>
            ))}
            {!cities.length && (
              <li className="none" role="option" aria-selected={false}>
                {ready?.failed ? "City search isn't responding. Try again in a moment." : "No city by that name. Check the spelling, or try a bigger city nearby."}
              </li>
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
