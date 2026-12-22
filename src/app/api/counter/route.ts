import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { bump, clearToday, dailyCounters } from "@/lib/counters";
import { provenIdentity, botToken } from "@/lib/pay/server";
import { clientKey, rateLimit } from "@/lib/rate-limit";

/**
 * The four things worth counting, and nothing else.
 *
 * A counter is a bare increment: a day, a name and one. It carries no account, no device and
 * no birth detail, so two people doing the same thing on the same day are indistinguishable
 * from one person doing it twice.
 *
 * It is gated on Telegram's own signature. Every real count comes from inside the webview,
 * where Telegram signs the initData with the bot token, and checking that signature needs
 * nothing stored about the reader: one HMAC and an id that is used for nothing but the check
 * and then dropped. Without it these four numbers would be inflatable by anyone who found the
 * path, and they are the numbers that decide whether the app is working.
 */
const ALLOWED = new Set(["paywall", "app:open", "chart:cast", "card:drawn", "share:tapped"]);

export async function POST(req: NextRequest) {
  const limit = rateLimit(clientKey(req, "counter"), 60, 60_000);
  if (!limit.ok) return new NextResponse(null, { status: 429 });

  let name = "";
  let initData: string | null = null;
  try {
    const body = (await req.json()) as { name?: unknown; initData?: unknown };
    name = typeof body.name === "string" ? body.name : "";
    initData = typeof body.initData === "string" ? body.initData : null;
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  if (!ALLOWED.has(name)) return new NextResponse(null, { status: 400 });

  // Telegram signed this, or it does not count. The id is not stored, not returned and not
  // needed: the only question is whether the signature holds.
  if (provenIdentity(initData, botToken()) === null) {
    return new NextResponse(null, { status: 401 });
  }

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
  if (!authorised(req)) return NextResponse.json({ error: "Forbidden" }, { status: 401 });
  const days = await dailyCounters(30);
  if (!days) return NextResponse.json({ error: "unreadable" }, { status: 503 });
  return NextResponse.json({ days }, { headers: { "Cache-Control": "no-store" } });
}

/**
 * Clears the four counters for today, so a day of test traffic does not become the first
 * reading of how the app is doing. The older reading counters are left alone: those are real
 * usage and were not written by a test.
 */
export async function DELETE(req: NextRequest) {
  if (!authorised(req)) return NextResponse.json({ error: "Forbidden" }, { status: 401 });
  const cleared = await clearToday([...ALLOWED]);
  if (cleared === null) return NextResponse.json({ error: "unreadable" }, { status: 503 });
  return NextResponse.json({ cleared }, { headers: { "Cache-Control": "no-store" } });
}

function authorised(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
