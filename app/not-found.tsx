import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found | gotravel" };

/* Next's own 404 turns black when the system is dark, so this replaces it. */
export default function NotFound() {
  return (
    <main className="lost">
      <h1>This page isn’t on the map</h1>
      <p>The link may be wrong, or the page may have moved.</p>
      <Link className="button" href="/">Back to gotravel</Link>
    </main>
  );
}
