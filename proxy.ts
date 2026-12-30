import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

/**
 * Tells Kepler (components/KeplerScript.tsx) about crawlers such as GPTBot, which read a page
 * without running its scripts. Kepler decides what counts as one. The matcher below keeps this
 * from running for anyone else, so people still get cached pages with no function in front.
 */
const KEPLER = "https://kepler-analytics.vercel.app/api/crawl";
const KEY = "kp_a74289a975adcd5ce1012960";

// Kepler counts a page once an hour for each crawler, so repeats aren't worth sending.
const HOUR = 3_600_000;
const MOST = 200;
const told = new Set<string>();
let sent = { count: 0, until: 0 };

function worthTelling(ua: string, path: string) {
  const now = Date.now();
  if (sent.until < now) {
    sent = { count: 0, until: now + HOUR };
    told.clear();
  }
  const what = `${ua} ${path}`;
  if (told.has(what) || sent.count >= MOST) return false;
  told.add(what);
  sent.count++;
  return true;
}

async function tell(request: NextRequest, ua: string, path: string) {
  const place = (name: string) => {
    const value = request.headers.get(`x-vercel-ip-${name}`);
    try {
      return value && decodeURIComponent(value);
    } catch {
      return value;
    }
  };
  try {
    await fetch(KEPLER, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: KEY, host: request.headers.get("host"), ua, path, country: place("country"), region: place("country-region"), city: place("city") }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(5_000),
    });
  } catch {
    // A missed crawler isn't worth an error report.
  }
}

export function proxy(request: NextRequest, event: NextFetchEvent) {
  const ua = (request.headers.get("user-agent") ?? "").slice(0, 500);
  const path = request.nextUrl.pathname.slice(0, 500);
  if (process.env.VERCEL_ENV === "production" && request.method === "GET" && worthTelling(ua, path)) {
    event.waitUntil(tell(request, ua, path));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    {
      // Pages only: nothing under these folders, and no files, which have a dot in their name.
      source: "/((?!_next|api/|.*\\.).*)",
      has: [
        {
          type: "header",
          key: "user-agent",
          value:
            ".*([Bb]ot|[Ss]pider|[Cc]rawl|[Cc]laude|ChatGPT-|-User|Agent|anthropic|cohere|Google-|GoogleOther|Gemini-|meta-|NovaAct|AmazonBuyForMe|MistralAI|xAI-|ExaUser|Devin/).*",
        },
      ],
    },
  ],
};
