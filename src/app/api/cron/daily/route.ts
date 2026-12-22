import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db/neon";
import { bot } from "@/lib/pay/bot-api";
import { claimToday, sendSkyCard, skyPhoto } from "@/lib/morning";
import { botToken } from "@/lib/pay/server";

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
  // Nothing else gets in. Vercel's scheduler sends `Authorization: Bearer $CRON_SECRET` once
  // that variable exists on the project, and a header that merely says "I am the scheduler"
  // is not a credential: anyone who finds this path could otherwise make the bot send cards
  // outside the scheduled hour and spend its send quota. The per-user marker below stays as
  // the second line of defence, so even a caller holding the secret cannot send twice a day.
  return false;
}

export async function GET(req: NextRequest) {
  const token = botToken();
  if (!token) return NextResponse.json({ ok: false, reason: "no token" }, { status: 503 });
  if (!authorised(req, token)) return NextResponse.json({ ok: false }, { status: 401 });

  const sql = getSql();
  if (!sql) return NextResponse.json({ ok: true, sent: 0, reason: "no database" });

  // The marker, the caption and the picture all live in lib/morning, because the reply to a
  // new reader sends the same card and the two must not drift apart.

  const botKey: string = token;
  // The picture is the same for everyone, so it is drawn once per run and reused. If it
  // cannot be drawn, the caption still goes as text: a morning with a plain line is better
  // than a morning with nothing.
  const photo = await skyPhoto();

  async function send(chatId: number): Promise<boolean> {
    return sendSkyCard(botKey, chatId, photo);
  }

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
          // Claim-first: the update only returns a row when today's card has not gone out
          // yet, so a retry or a second scheduler sends nothing.
          const claimed = await claimToday(row.telegram_id);
          if (!claimed) {
            skipped += 1;
            return;
          }
          if (await send(row.telegram_id)) sent += 1;
          else failed += 1;
        } catch {
          failed += 1;
        }
      })
    );
  }

  return NextResponse.json({ ok: true, sent, skipped, failed }, { headers: { "Cache-Control": "no-store" } });
}
