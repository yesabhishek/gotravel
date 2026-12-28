"use client";

import { gabarito } from "./font";
import "./globals.css";

/* Next's own error page turns black when the system is dark, so this replaces it. It stands in for the root layout too. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" className={gabarito.variable}>
      <body>
        <title>Something went wrong | gotravel</title>
        <main className="lost">
          <h1>Something went wrong</h1>
          <p>The page couldn’t load. Trying again often fixes it.</p>
          <button type="button" className="button" onClick={() => retry()}>Try again</button>
        </main>
      </body>
    </html>
  );
}
