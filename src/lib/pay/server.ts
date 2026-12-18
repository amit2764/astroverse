import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { SOURCE_TAG_PATTERN, cleanSource } from "@/lib/attribution";

export const PRO_COOKIE = "av_pro";

/** Where the bot lives. The webhook is registered against this and nothing else, so a
 *  spoofed Host header cannot point the bot's updates at someone else's server. */
export const APP_URL = process.env.APP_URL || "https://astroverse-lac.vercel.app";

export function botToken(): string | null {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  return token && token.length > 20 ? token : null;
}

/** Same rule as the session cookie: the deployment's secret, and never the dev fallback
 *  in production. Returns null rather than throwing, so a misconfigured deployment answers
 *  a request instead of 500ing it. */
function secret(): string | null {
  const value = process.env.SESSION_SECRET;
  if (value && value.length >= 16) return value;
  if (process.env.NODE_ENV === "production") return null;
  return "dev-only-insecure-session-secret-change-me";
}

/**
 * The header Telegram echoes on every webhook call. Derived from the bot token, so the
 * deployment needs no extra environment variable to be safe: anything posting to the
 * webhook without the token cannot produce it.
 */
export function webhookSecret(token: string): string {
  return crypto.createHash("sha256").update(`astroverse-webhook:${token}`).digest("hex").slice(0, 48);
}

/**
 * The invoice payload. It names the payer, so a payment can only ever unlock the account
 * that made it, and it carries the source tag, so Telegram's own star ledger is the record
 * of which link a sale came from. Short enough for the 128-byte limit.
 */
export function newInvoicePayload(telegramId: number, source?: string | null): string {
  const tag = cleanSource(source) ?? "-";
  return `avpro2:${telegramId}:${tag}:${crypto.randomBytes(6).toString("hex")}`;
}

const PAYLOAD_V2 = new RegExp(`^avpro2:(\\d{1,20}):(${SOURCE_TAG_PATTERN}):[0-9a-f]{12}$`);
const PAYLOAD_V1 = /^avpro1:(\d{1,20}):[0-9a-f]{12}$/;

/** The Telegram id an invoice payload belongs to, or null if it is not one of ours. */
export function invoicePayer(payload: string | undefined | null): number | null {
  const current = PAYLOAD_V2.exec(payload ?? "");
  if (current) return Number(current[1]);
  // Invoices made before the tag was carried are still ours, and still have to unlock.
  const earlier = PAYLOAD_V1.exec(payload ?? "");
  return earlier ? Number(earlier[1]) : null;
}

/** The source a purchase came from, read back off the ledger. Null when the link had no tag. */
export function invoiceSource(payload: string | undefined | null): string | null {
  const match = PAYLOAD_V2.exec(payload ?? "");
  if (!match || match[2] === "-") return null;
  return match[2];
}

export interface ProGrant {
  telegramId: number;
  /** The Telegram payment id, so the grant names the payment it was bought with. */
  charge: string;
  /** The link the buyer arrived from, when the link carried one. */
  source?: string;
}

export function signPro(grant: ProGrant, ttlSeconds = 60 * 60 * 24 * 365): string | null {
  const key = secret();
  if (!key) return null;
  const body = Buffer.from(
    JSON.stringify({ ...grant, exp: Math.floor(Date.now() / 1000) + ttlSeconds })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", key).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyPro(token: string | undefined | null): ProGrant | null {
  if (!token) return null;
  const key = secret();
  if (!key) return null;
  try {
    const [body, sig] = token.split(".");
    if (!body || !sig) return null;
    const expected = crypto.createHmac("sha256", key).update(body).digest("base64url");
    const given = Buffer.from(sig);
    const want = Buffer.from(expected);
    if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) return null;
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as {
      telegramId?: number;
      charge?: string;
      source?: string;
      exp?: number;
    };
    if (!parsed?.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (typeof parsed.telegramId !== "number" || !parsed.charge) return null;
    return {
      telegramId: parsed.telegramId,
      charge: parsed.charge,
      ...(typeof parsed.source === "string" ? { source: parsed.source } : {}),
    };
  } catch {
    return null;
  }
}

export function isProRequest(req: NextRequest): boolean {
  return verifyPro(req.cookies.get(PRO_COOKIE)?.value) !== null;
}

export function proCookie(value: string) {
  return {
    name: PRO_COOKIE,
    value,
    options: {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    },
  };
}
