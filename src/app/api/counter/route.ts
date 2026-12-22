import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { bump, dailyCounters } from "@/lib/counters";
import { clientKey, rateLimit } from "@/lib/rate-limit";

/** The few client-side moments worth counting. Anything else is refused, so this cannot
 *  become a free counter for whoever finds it. */
const ALLOWED = new Set(["paywall", "app:open", "chart:cast", "card:drawn", "share:tapped"]);

export async function POST(req: NextRequest) {
  const limit = rateLimit(clientKey(req, "counter"), 60, 60_000);
  if (!limit.ok) return new NextResponse(null, { status: 429 });

  let name = "";
  try {
    const body = (await req.json()) as { name?: unknown };
    name = typeof body.name === "string" ? body.name : "";
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  if (!ALLOWED.has(name)) return new NextResponse(null, { status: 400 });

  void bump(name);
  return new NextResponse(null, { status: 204 });
}

/**
 * The same numbers, read back.
 *
 * Guarded by the same bearer secret the daily route uses, because these are the owner's
 * numbers and nobody else's business. What it returns is counts per day and per name: it
 * cannot answer a question about a person, because it holds nothing about one.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "not configured" }, { status: 503 });
  const given = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 401 });
  }
  const days = await dailyCounters(30);
  if (!days) return NextResponse.json({ error: "unreadable" }, { status: 503 });
  return NextResponse.json({ days }, { headers: { "Cache-Control": "no-store" } });
}
