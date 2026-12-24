import { panchangFor } from "@/lib/astrology/panchang";
import { getSql } from "@/lib/db/neon";
import { bot } from "@/lib/pay/bot-api";
import { skyCard } from "@/lib/sky-card";
import { APP_URL } from "@/lib/pay/server";

/**
 * The morning card, and the same card the moment someone taps Start.
 *
 * One place draws it, one place words it, one place decides whether it has already gone out
 * today. The bot's scheduled message and the reply to a new reader therefore cannot drift
 * apart, and a reader who arrives at nine in the evening sees the same card the morning
 * brings rather than an empty chat.
 */

/** The sky is read for the app's own place and offset, the same ones /day/[date] uses, so
 *  the message and the app's first screen say the same thing. */
const PLACE = { latitude: 25.44478, longitude: 81.84322, offsetMinutes: 330 };

/**
 * The button is the plain app address, with no query of our own.
 *
 * It carried `?cast=1` for a few hours so a new reader would land on the birth form, and that
 * broke opening the app in the real client: the address Telegram composes from a button with a
 * query in it arrives with the data block encoded twice, the app cannot parse it, and the
 * webview shows a browser error page instead of the app. A query string is not worth that. The
 * app decides where to open from its own state, and Today offers Cast My Chart on the screen
 * every reader sees first.
 */
export const SKY_BUTTON = {
  inline_keyboard: [[{ text: "Open today's reading", web_app: { url: APP_URL } }]],
};

/** Today's sky in words: the same sentence for everyone, true for everyone. */
export function skyCaption(at: Date = new Date()): string {
  const panchang = panchangFor(at, PLACE.latitude, PLACE.longitude, PLACE.offsetMinutes);
  const phase = panchang.tithi.paksha === "Shukla" ? "waxing" : "waning";
  const rahu = panchang.rahuKaal;
  return [
    `The sky for today: Moon in ${panchang.nakshatra.name}, a ${phase} ${panchang.tithi.name}.`,
    rahu ? `Rahu kaal ${rahu.start} to ${rahu.end}.` : null,
    "Open the app: if your chart is cast, today's reading is waiting. If it isn't, it takes a minute.",
  ]
    .filter(Boolean)
    .join("\n\n");
}

/**
 * Claims today's card for one account, and says whether this caller won the claim.
 *
 * Claim-first, so a retry, a second scheduler, or a reader tapping Start after the morning
 * message cannot send the same person two cards in one day. One row per account per day.
 */
export async function claimToday(telegramId: number): Promise<boolean> {
  const sql = getSql();
  if (!sql) return true;
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS daily_sends (
        telegram_id BIGINT PRIMARY KEY,
        sent_on DATE NOT NULL
      )
    `;
    const claimed = (await sql`
      INSERT INTO daily_sends (telegram_id, sent_on) VALUES (${telegramId}, (now() AT TIME ZONE 'Asia/Kolkata')::date)
      ON CONFLICT (telegram_id) DO UPDATE SET sent_on = EXCLUDED.sent_on
      WHERE daily_sends.sent_on < EXCLUDED.sent_on
      RETURNING telegram_id
    `) as { telegram_id: number }[];
    return Boolean(claimed[0]);
  } catch {
    // A database that cannot answer must not silence the card; the caller still sends once.
    return true;
  }
}

/** Today's card as PNG bytes. The picture is the same for everyone, so a caller sending to
 *  many people renders it once and passes it in. */
export async function skyPhoto(at: Date = new Date()): Promise<ArrayBuffer | null> {
  try {
    const rendered = await skyCard(
      panchangFor(at, PLACE.latitude, PLACE.longitude, PLACE.offsetMinutes),
      at
    );
    return await rendered.arrayBuffer();
  } catch {
    return null;
  }
}

/**
 * Sends today's card as a photo with the caption and the button under it. Returns false when
 * it could not be sent at all, so a caller can fall back to plain text rather than leave a
 * morning empty.
 */
export async function sendSkyCard(token: string, chatId: number, prebuilt?: ArrayBuffer | null): Promise<boolean> {
  const at = new Date();
  const caption = skyCaption(at);
  const photo = prebuilt ?? (await skyPhoto(at));
  if (photo) {
    try {
      const form = new FormData();
      form.append("chat_id", String(chatId));
      form.append("photo", new Blob([photo], { type: "image/png" }), "today.png");
      form.append("caption", caption);
      form.append("reply_markup", JSON.stringify(SKY_BUTTON));
      const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
        method: "POST",
        body: form,
      });
      const body = (await res.json().catch(() => ({ ok: false }))) as { ok?: boolean };
      if (body.ok) return true;
    } catch {
      // Fall through to the text below.
    }
  }
  const res = await bot<unknown>(token, "sendMessage", {
    chat_id: chatId,
    text: caption,
    reply_markup: SKY_BUTTON,
  });
  return res.ok;
}
