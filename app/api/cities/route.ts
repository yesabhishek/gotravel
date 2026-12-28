import type { NextRequest } from "next/server";
import { searchCities } from "@/lib/live";

export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 60);
  if (query.length < 2) return Response.json([]);
  try {
    return Response.json(await searchCities(query), {
      headers: { "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=2592000" },
    });
  } catch (err) {
    console.error("[cities]", err);
    return Response.json({ error: "City search is unavailable" }, { status: 502 });
  }
}
