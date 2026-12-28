import type { NextRequest } from "next/server";
import { getLive, isCountry } from "@/lib/live";

export async function GET(request: NextRequest) {
  const country = (request.nextUrl.searchParams.get("country") ?? "").toUpperCase();
  if (!isCountry(country)) return Response.json({ error: "Unknown country" }, { status: 400 });
  const [lat, lon] = (request.nextUrl.searchParams.get("at") ?? "").split(",").map(Number);
  if (!(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) return Response.json({ error: "Unknown place" }, { status: 400 });
  try {
    const live = await getLive(country, { lat, lon });
    const complete = live.visa && live.advisories;
    return Response.json(live, {
      // Keep a partial answer only briefly, so a source that recovers shows up soon.
      headers: { "Cache-Control": `public, s-maxage=${complete ? 3600 : 60}, stale-while-revalidate=86400` },
    });
  } catch (err) {
    console.error("[live]", err);
    return Response.json({ error: "Exchange rates are unavailable" }, { status: 502 });
  }
}
