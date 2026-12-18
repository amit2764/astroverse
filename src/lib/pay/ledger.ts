import { bot, type StarTransaction } from "./bot-api";
import { invoicePayer, invoiceSource } from "./server";

/**
 * The payment record, read from Telegram.
 *
 * There is no database: the bot's own star ledger is the record of what was paid. One
 * function reads it so the confirm route and the invoice route cannot disagree about
 * whether someone has already bought this.
 */

export interface Purchase {
  /** Telegram's id for the payment, which is also the refund handle. */
  charge: string;
  /** The link the buyer arrived from, when the invoice carried one. */
  source: string | null;
}

export interface PurchaseLookup {
  purchase: Purchase | null;
  /** Telegram's own words when the ledger could not be read at all. */
  error: string | null;
  /** How many transactions were searched, so a miss can be told from a blind spot. */
  scanned: number;
  /** A payment was found and then refunded: the buyer does not hold this any more. */
  refunded: boolean;
}

/** How far back a purchase is looked for. Ten pages of a hundred is the whole bot's
 *  history at this size; beyond it a very old payment would not be found. */
const MAX_PAGES = 10;

export async function findPurchase(
  token: string,
  telegramId: number,
  stars: number
): Promise<PurchaseLookup> {
  const seen: StarTransaction[] = [];
  let offset = 0;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const res = await bot<{ transactions?: StarTransaction[] }>(token, "getStarTransactions", {
      offset,
      limit: 100,
    });
    if (!res.ok) {
      return { purchase: null, error: res.description, scanned: seen.length, refunded: false };
    }
    const batch = res.result?.transactions ?? [];
    seen.push(...batch);
    if (batch.length < 100) break;
    offset += 100;
  }

  // Chronological order, oldest first: the newest matching payment is the last one found.
  const found = [...seen]
    .reverse()
    .find(
      (tx) =>
        tx.amount === stars &&
        tx.source?.type === "user" &&
        tx.source.user?.id === telegramId &&
        invoicePayer(tx.source.invoice_payload) === telegramId
    );

  if (!found) return { purchase: null, error: null, scanned: seen.length, refunded: false };

  // A refund is a second transaction carrying the same id as the payment it reverses
  // (Bot API: StarTransaction.id "coincides with the identifier of the original transaction
  // for refund transactions"), and it is an outgoing one, which is what `receiver` marks:
  // the field exists only on outgoing transactions. The amount sign is not something the
  // docs pin down for refunds, so either marker counts. A refunded payment is not a
  // purchase: restoring from it would hand back what was returned.
  const refunded = seen.some(
    (tx) => tx.id === found.id && (tx.receiver !== undefined || tx.amount < 0)
  );

  return {
    purchase: refunded
      ? null
      : {
          charge: found.id,
          source: invoiceSource(found.source?.invoice_payload),
        },
    error: null,
    scanned: seen.length,
    refunded,
  };
}
