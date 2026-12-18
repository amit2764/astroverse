import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { validateTelegramInitData } from "@/lib/telegram/initData";
import { PRODUCT } from "@/lib/pay/config";
import { botToken, proCookie, signPro } from "@/lib/pay/server";
import { findPurchase } from "@/lib/pay/ledger";
import { clientKey, rateLimit } from "@/lib/rate-limit";

const Body = z.object({ initData: z.string().min(1) });

/**
 * Turns a finished payment into an unlocked account.
 *
 * Nothing the client says is trusted: the server asks Telegram for the bot's own star
 * ledger and looks for a transaction from this user, for exactly the catalogue price. That
 * ledger is the payment record, so the entitlement can be issued without a database and
 * cannot be talked into existence by a browser.
 */
export async function POST(req: NextRequest) {
  const limit = rateLimit(clientKey(req, "pay-confirm"), 20, 60_000);
  if (!limit.ok) {
    return NextResponse.json({ error: "Give it a minute, then try again." }, { status: 429 });
  }

  const token = botToken();
  if (!token) {
    return NextResponse.json({ error: "Payments are not set up on this deployment." }, { status: 503 });
  }

  let initData: string;
  try {
    initData = Body.parse(await req.json()).initData;
  } catch {
    return NextResponse.json({ error: "Malformed request." }, { status: 400 });
  }

  let telegramId: number;
  try {
    telegramId = validateTelegramInitData(initData, token).user.id;
  } catch {
    return NextResponse.json({ error: "Open AstroVerse inside Telegram to unlock." }, { status: 401 });
  }

  const lookup = await findPurchase(token, telegramId, PRODUCT.stars);
  if (lookup.error) {
    return NextResponse.json({ paid: false, error: "Could not read the payment yet." }, { status: 502 });
  }
  if (lookup.refunded) {
    return NextResponse.json({
      paid: false,
      error: "That payment was refunded, so it does not unlock anything.",
    });
  }
  if (!lookup.purchase) {
    return NextResponse.json({ paid: false, error: "That payment has not reached the bot yet." });
  }

  const { charge, source } = lookup.purchase;
  const value = signPro({ telegramId, charge, ...(source ? { source } : {}) });
  if (!value) {
    return NextResponse.json({ error: "Unlocking is not configured on this deployment." }, { status: 503 });
  }

  const cookie = proCookie(value);
  const res = NextResponse.json({ paid: true, charge, source });
  res.cookies.set(cookie.name, cookie.value, cookie.options);
  return res;
}
