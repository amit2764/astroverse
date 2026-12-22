import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { panchangFor } from "@/lib/astrology/panchang";
import { getSql } from "@/lib/db/neon";
import { bot } from "@/lib/pay/bot-api";
import { skyCard } from "@/lib/sky-card";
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
  const panchang = panchangFor(now, PLACE.latitude, PLACE.longitude, PLACE.offsetMinutes);

  /**
   * The picture is the same for everyone, so it is drawn once per run and sent with the
   * caption and the button. If it cannot be drawn, the message still goes as text: a morning
   * with a plain line is better than a morning with nothing.
   */
  let photo: ArrayBuffer | null = null;
  try {
    const rendered = await skyCard(panchang, now);
    photo = await rendered.arrayBuffer();
  } catch {
    photo = null;
  }
  /**
   * One caption for everyone, true for everyone.
   *
   * The app knows whether this reader has a chart; the server deliberately does not, because
   * the chart never leaves the phone. So the message says what the sky is, which is the same
   * for all of us, and then says both halves out loud: a reader with a chart finds their
   * reading waiting, a reader without one is told what it takes. The button below opens
   * `?cast=1`, and the app resolves it on the device: Today for a charted reader, the birth
   * form for a new one, so nobody lands on a screen that was not meant for them.
   */
  const phase = panchang.tithi.paksha === "Shukla" ? "waxing" : "waning";
  const rahu = panchang.rahuKaal;
  const caption = [
    `The sky for today: Moon in ${panchang.nakshatra.name}, a ${phase} ${panchang.tithi.name}.`,
    rahu ? `Rahu kaal ${rahu.start} to ${rahu.end}.` : null,
    "Open the app: if your chart is cast, today's reading is waiting. If it isn't, it takes a minute.",
  ]
    .filter(Boolean)
    .join("\n\n");

  const button = {
    inline_keyboard: [[{ text: "Open today's reading", web_app: { url: `${APP_URL}?cast=1` } }]],
  };

  const botKey: string = token;

  async function send(chatId: number): Promise<boolean> {
    if (photo) {
      const form = new FormData();
      form.append("chat_id", String(chatId));
      form.append("photo", new Blob([photo], { type: "image/png" }), "today.png");
      form.append("caption", caption);
      form.append("reply_markup", JSON.stringify(button));
      const res = await fetch(`https://api.telegram.org/bot${botKey}/sendPhoto`, {
        method: "POST",
        body: form,
      });
      const body = (await res.json().catch(() => ({ ok: false }))) as { ok?: boolean };
      if (body.ok) return true;
    }
    const res = await bot<unknown>(botKey, "sendMessage", {
      chat_id: chatId,
      text: caption,
      reply_markup: button,
    });
    return res.ok;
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
