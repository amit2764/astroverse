import { getSql } from "@/lib/db/neon";
import { PRODUCT } from "@/lib/pay/config";
import { scanLedger } from "@/lib/pay/ledger";
import { botToken } from "@/lib/pay/server";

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
}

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

export async function adminStats(): Promise<AdminStats> {
  const [accounts, stars] = await Promise.all([accountStats(), starStats()]);
  return { accounts, stars, grants: { tracked: false, note: GRANTS_NOTE } };
}
