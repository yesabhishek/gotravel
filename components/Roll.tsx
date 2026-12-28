"use client";

import { AnimatePresence, motion } from "motion/react";

/** Text that rolls to its next value instead of snapping. */
export function Roll({ children }: { children: string | number }) {
  return (
    <span className="roll">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={children}
          initial={{ y: "70%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-70%", opacity: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 32 }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
