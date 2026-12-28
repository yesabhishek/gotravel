"use client";

import { useEffect, useRef } from "react";

/** The one highlight in the list. It slides to whichever row is active. */
export function Glow({ activeId }: { activeId: string | null }) {
  const glow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = glow.current!;
    const list = el.parentElement!;
    const place = () => {
      const row = activeId ? document.getElementById(activeId) : null;
      const summary = row?.querySelector<HTMLElement>(".summary");
      if (!row || !summary) {
        el.style.opacity = "0";
        return;
      }
      // Appear in place, then slide from there on.
      const appearing = el.style.opacity !== "1";
      if (appearing) el.style.transition = "opacity 0.2s";
      el.style.transform = `translateY(${row.offsetTop + row.clientTop}px)`;
      el.style.height = `${summary.offsetHeight}px`;
      el.style.opacity = "1";
      if (appearing) {
        void el.offsetHeight;
        el.style.transition = "";
      }
    };
    place();
    // Rows move as others open, close and reorder.
    const resize = new ResizeObserver(place);
    resize.observe(list);
    const reorder = new MutationObserver(place);
    reorder.observe(list, { childList: true });
    return () => { resize.disconnect(); reorder.disconnect(); };
  }, [activeId]);

  return <div className="glow" ref={glow} aria-hidden="true" />;
}
