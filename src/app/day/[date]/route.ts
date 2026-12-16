import { NextResponse } from "next/server";
import { panchangFor } from "@/lib/astrology/panchang";

/** The day's panchang depends only on the date and a place, so it is built as a
 *  plain file for the days ahead and served from the edge. A cold open then
 *  fetches a static JSON instead of waking a function. */

const PLACE = { latitude: 25.44478, longitude: 81.84322, offsetMinutes: 330 };

function daysAhead(count: number): { date: string }[] {
  const out: { date: string }[] = [];
  const now = new Date();
  for (let i = 0; i < count; i += 1) {
    const d = new Date(now.getTime() + i * 86400000);
    out.push({ date: d.toISOString().slice(0, 10) });
  }
  return out;
}

export function generateStaticParams() {
  return daysAhead(5);
}

export async function GET(_req: Request, ctx: { params: Promise<{ date: string }> }) {
  const { date } = await ctx.params;
  const at = new Date(`${date}T12:00:00+05:30`);
  if (Number.isNaN(at.getTime())) {
    return NextResponse.json({ error: "Unknown date." }, { status: 404 });
  }
  const panchang = panchangFor(at, PLACE.latitude, PLACE.longitude, PLACE.offsetMinutes);
  return NextResponse.json(
    { date, panchang },
    { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" } }
  );
}
