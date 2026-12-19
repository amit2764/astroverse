import { bot } from "./bot-api";
import { findCharge } from "./ledger";

/**
 * Giving the Stars back.
 *
 * The bot platform's own terms make this the developer's job and nobody else's: a buyer who
 * paid and did not get what was promised has no route through Telegram support, so the
 * refund is an action this deployment performs, by hand, the same day. The Bot API method is
 * refundStarPayment, and it needs the payer and the payment's id.
 *
 * Nothing here revokes an unlock that was already issued: a grant is a signed cookie that
 * lives on the buyer's device until it expires, and this deployment keeps no list to strike
 * it from. What a refund does do is stop the restore: the ledger now reads that payment as
 * refunded, so clearing the cookie cannot bring the unlock back.
 */
export interface RefundResult {
  ok: boolean;
  message: string;
}

export async function refundCharge(token: string, charge: string): Promise<RefundResult> {
  const found = await findCharge(token, charge);
  if (found.error) {
    return { ok: false, message: `Could not read the star ledger: ${found.error}` };
  }
  if (!found.payment) {
    return { ok: false, message: "No payment with that id is in this bot's ledger." };
  }
  if (found.refunded) {
    return { ok: false, message: "That payment was already refunded." };
  }
  const payer = found.payment.source?.user?.id;
  if (!payer) {
    return { ok: false, message: "That payment has no payer on it, so it cannot be refunded here." };
  }

  const res = await bot<boolean>(token, "refundStarPayment", {
    user_id: payer,
    telegram_payment_charge_id: charge,
  });
  if (!res.ok) {
    return { ok: false, message: `Telegram refused the refund: ${res.description}` };
  }
  return {
    ok: true,
    message:
      `Refunded ${found.payment.amount} Stars to ${payer}.\n\n` +
      "Their unlock stays on their device until that cookie expires; reopening the app will not restore it.",
  };
}
