"use client";

import { useEffect } from "react";

export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { (window.keplerErrors ??= [] as unknown[]).push(error); }, [error]);
  return (
    <main className="lost">
      <h1>Something went wrong</h1>
      <p>The page stopped working. Trying again often fixes it.</p>
      <button type="button" className="button" onClick={() => retry()}>Try again</button>
    </main>
  );
}
