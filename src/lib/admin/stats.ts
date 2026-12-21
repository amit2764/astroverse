import { readCounters } from "@/lib/counters";
import { getSql } from "@/lib/db/neon";
import { bot, type WebhookInfo } from "@/lib/pay/bot-api";
import { PRODUCT } from "@/lib/pay/config";
import { scanLedger } from "@/lib/pay/ledger";
import { APP_URL, botToken } from "@/lib/pay/server";

/**
 * The owner's own numbers, computed on the server.
 *
 * Two sources, and no third: the app's database for who has signed in, and the bot's own
 * Stars ledger for what has been paid. Neither carries anything about an individual user
 * out of here - every field below is a count, a total or a date.
 */
export interface AdminStats {
  accounts: {
    /** True when the database answered. False means the count does not exist yet. */
    counted: boolean;
    total: number | null;
    lastSignIn: string | null;
    error: string | null;
  };
  stars: {
    read: boolean;
    purchases: number | null;
    totalStars: number | null;
    payers: number | null;
    refunds: number | null;
    error: string | null;
  };
  grants: {
    tracked: boolean;
    note: string;
  };
  webhook: WebhookHealth;
  /** The usage counters: readings by method, paywall hits, purchase attempts, payments. */
  usage: {
    readable: boolean;
    rows: { name: string; today: number; week: number }[];
    returning: number | null;
    activeToday: number | null;
  };
}

/**
 * Whether Telegram is still pointed at this deployment.
 *
 * This is the one thing that decides if a payment reaches the app at all: Telegram posts
 * every update to the registered address, and an unregistered or moved webhook means the
 * Stars leave a buyer's wallet with nothing arriving here. Read on every request, never
 * cached, because it is only useful as of now. No token is read out or returned.
 */
export interface WebhookHealth {
  checked: boolean;
  /** A webhook address is registered with Telegram. */
  set: boolean;
  url: string | null;
  /** That address is this deployment's own webhook route. */
  matches: boolean;
  pending: number | null;
  lastErrorDate: string | null;
  lastErrorMessage: string | null;
  error: string | null;
}

const WEBHOOK_URL = `${APP_URL}/api/telegram/webhook`;

/**
 * A Pro unlock is a signed cookie on the buyer's device. The server keeps no list of them,
 * which is deliberate: there is nothing to leak and nothing to revoke. So "how many people
 * hold Pro right now" cannot be counted here, and this says so instead of guessing.
 */
export const GRANTS_NOTE =
  "Pro is a signed cookie on the buyer's device and the server keeps no list of them, so " +
  "holders cannot be counted. Distinct payers in the Stars ledger is the closest true number.";

async function accountStats(): Promise<AdminStats["accounts"]> {
  const sql = getSql();
  if (!sql) {
    return { counted: false, total: null, lastSignIn: null, error: "DATABASE_URL is not set." };
  }
  try {
    const rows = await sql`
      SELECT COUNT(*)::int AS count, MAX(updated_at) AS last_seen FROM users
    `;
    const count = Number(rows[0]?.count ?? 0);
    const last = rows[0]?.last_seen ? new Date(String(rows[0].last_seen)) : null;
    return {
      counted: true,
      total: Number.isFinite(count) ? count : 0,
      lastSignIn: last && !Number.isNaN(last.getTime()) ? last.toISOString() : null,
      error: null,
    };
  } catch (err) {
    return {
      counted: false,
      total: null,
      lastSignIn: null,
      error: err instanceof Error ? err.message : "The user count failed.",
    };
  }
}

async function starStats(): Promise<AdminStats["stars"]> {
  const token = botToken();
  if (!token) {
    return { read: false, purchases: null, totalStars: null, payers: null, refunds: null, error: "TELEGRAM_BOT_TOKEN is not set." };
  }
  const { transactions, error } = await scanLedger(token);
  if (error) {
    return { read: false, purchases: null, totalStars: null, payers: null, refunds: null, error };
  }
  // An incoming payment is one where Telegram names the payer; a refund is the outgoing
  // entry that carries the same id. Only this product's price counts as a purchase.
  const incoming = transactions.filter(
    (tx) => tx.amount > 0 && tx.source?.type === "user" && tx.source?.user?.id !== undefined
  );
  const ours = incoming.filter((tx) => tx.amount === PRODUCT.stars);
  const payers = new Set(incoming.map((tx) => tx.source?.user?.id));
  const refunds = transactions.filter((tx) => tx.receiver !== undefined).length;
  return {
    read: true,
    purchases: ours.length,
    totalStars: ours.reduce((sum, tx) => sum + tx.amount, 0),
    payers: payers.size,
    refunds,
    error: null,
  };
}

async function webhookHealth(): Promise<WebhookHealth> {
  const empty: WebhookHealth = {
    checked: false,
    set: false,
    url: null,
    matches: false,
    pending: null,
    lastErrorDate: null,
    lastErrorMessage: null,
    error: null,
  };
  const token = botToken();
  if (!token) return { ...empty, error: "TELEGRAM_BOT_TOKEN is not set." };
  const res = await bot<WebhookInfo>(token, "getWebhookInfo");
  if (!res.ok) return { ...empty, error: res.description };
  const info = res.result ?? {};
  const url = info.url ?? "";
  return {
    checked: true,
    set: Boolean(url),
    url: url || null,
    matches: url === WEBHOOK_URL,
    pending: info.pending_update_count ?? 0,
    lastErrorDate: info.last_error_date
      ? new Date(info.last_error_date * 1000).toISOString()
      : null,
    lastErrorMessage: info.last_error_message ?? null,
    error: null,
  };
}

export async function adminStats(): Promise<AdminStats> {
  const [accounts, stars, webhook, usage] = await Promise.all([
    accountStats(),
    starStats(),
    webhookHealth(),
    readCounters(),
  ]);
  return { accounts, stars, grants: { tracked: false, note: GRANTS_NOTE }, webhook, usage };
}
