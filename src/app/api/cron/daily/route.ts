import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { panchangFor } from "@/lib/astrology/panchang";
import { dailyLine } from "@/lib/daily-line";
import { getSql } from "@/lib/db/neon";
import { bot } from "@/lib/pay/bot-api";
import { APP_URL, botToken } from "@/lib/pay/server";

/** The sky is read for the app's own place and offset, the same ones /day/[date] uses, so
 *  the morning message and the app's first screen say the same thing. */
const PLACE = { latitude: 25.44478, longitude: 81.84322, offsetMinutes: 330 };

/** Telegram's own limit for a bot is about thirty messages a second; a daily line has no
 *  reason to go faster than this. */
const BATCH = 25;

function bearerFor(token: string): string {
  return `Bearer ${crypto.createHmac("sha256", token).update("astroverse-daily-line").digest("base64url")}`;
}

function authorised(req: NextRequest, token: string): boolean {
  const given = req.headers.get("authorization") ?? "";
  const secret = process.env.CRON_SECRET;
  const candidates = [bearerFor(token), ...(secret ? [`Bearer ${secret}`] : [])];
  for (const expected of candidates) {
    const a = Buffer.from(given);
    const b = Buffer.from(expected);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) return true;
  }
  // Vercel's scheduler identifies itself; the per-user marker below still makes a second
  // call in the same day a no-op, so a spoofed header cannot send anyone two messages.
  return req.headers.get("x-vercel-cron") !== null;
}

export async function GET(req: NextRequest) {
  const token = botToken();
  if (!token) return NextResponse.json({ ok: false, reason: "no token" }, { status: 503 });
  if (!authorised(req, token)) return NextResponse.json({ ok: false }, { status: 401 });

  const sql = getSql();
  if (!sql) return NextResponse.json({ ok: true, sent: 0, reason: "no database" });

  // The one marker this needs. Created here so the daily line installs itself rather than
  // waiting for a migration nobody runs on a Sunday.
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS daily_sends (
        telegram_id BIGINT PRIMARY KEY,
        sent_on DATE NOT NULL
      )
    `;
  } catch {
    // The per-user insert below reports the failure honestly if this did not take.
  }

  const now = new Date();
  const text = dailyLine(panchangFor(now, PLACE.latitude, PLACE.longitude, PLACE.offsetMinutes), now);

  let rows: { telegram_id: number }[] = [];
  try {
    rows = (await sql`
      SELECT telegram_id FROM users WHERE telegram_id IS NOT NULL ORDER BY updated_at DESC LIMIT 500
    `) as { telegram_id: number }[];
  } catch {
    return NextResponse.json({ ok: true, sent: 0, reason: "users unreadable" });
  }

  let sent = 0;
  let skipped = 0;
  let failed = 0;

  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH);
    await Promise.all(
      batch.map(async (row) => {
        try {
          // One row per account per day: the update only returns a row when today's line has
          // not been sent yet, so a repeated call sends nothing.
          const claimed = (await sql`
            INSERT INTO daily_sends (telegram_id, sent_on) VALUES (${row.telegram_id}, CURRENT_DATE)
            ON CONFLICT (telegram_id) DO UPDATE SET sent_on = EXCLUDED.sent_on
            WHERE daily_sends.sent_on < EXCLUDED.sent_on
            RETURNING telegram_id
          `) as { telegram_id: number }[];
          if (!claimed[0]) {
            skipped += 1;
            return;
          }
          const res = await bot<unknown>(token, "sendMessage", {
            chat_id: row.telegram_id,
            text,
            reply_markup: {
              inline_keyboard: [[{ text: "Open AstroVerse", web_app: { url: APP_URL } }]],
            },
          });
          if (res.ok) sent += 1;
          else failed += 1;
        } catch {
          failed += 1;
        }
      })
    );
  }

  return NextResponse.json({ ok: true, sent, skipped, failed }, { headers: { "Cache-Control": "no-store" } });
}
