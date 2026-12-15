import { NextRequest, NextResponse } from "next/server";
import { searchPlaces } from "@/lib/astrology/geo";
import { clientKey, rateLimit } from "@/lib/rate-limit";


export async function GET(req: NextRequest) {
  const limit = rateLimit(clientKey(req, "geo"), 30, 60_000);
  if (!limit.ok) {
    return NextResponse.json({ error: "Too many lookups. Try again in a moment." }, { status: 429 });
  }
  const query = req.nextUrl.searchParams.get("q") ?? "";
  if (query.trim().length < 2) {
    return NextResponse.json({ places: [] });
  }
  try {
    const places = await searchPlaces(query);
    return NextResponse.json({ places });
  } catch (err) {
    return NextResponse.json(
      { places: [], error: err instanceof Error ? err.message : "Place lookup failed" },
      { status: 200 }
    );
  }
}
