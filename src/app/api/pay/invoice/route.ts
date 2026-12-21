import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { validateTelegramInitData } from "@/lib/telegram/initData";
import { PRODUCT } from "@/lib/pay/config";
import { botToken, isProRequest, newInvoicePayload, proCookie, signPro } from "@/lib/pay/server";
import { bot } from "@/lib/pay/bot-api";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { SOURCE_COOKIE, parseSourceRecord } from "@/lib/attribution";
import { findPurchase } from "@/lib/pay/ledger";
import { bump } from "@/lib/counters";

/**
 * `terms` is the buyer's agreement, captured by the tick in the sheet. Telegram requires it
 * before a digital purchase, so an invoice is not made without it: a client that skips the
 * step gets no link at all.
 */
const Body = z.object({ initData: z.string().min(1), terms: z.literal(true) });

/**
 * One invoice, for the account that asked for it.
 *
 * The payload carries the payer's Telegram id, so the payment can only unlock the account
 * that made it, and the price comes from the catalogue on the server, never from the client.
 */
export async function POST(req: NextRequest) {
  const limit = rateLimit(clientKey(req, "pay-invoice"), 10, 60_000);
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
    return NextResponse.json(
      { error: "The terms have to be agreed before a payment can start." },
      { status: 400 }
    );
  }

  let telegramId: number;
  try {
    telegramId = validateTelegramInitData(initData, token).user.id;
  } catch {
    return NextResponse.json({ error: "Open AstroVerse inside Telegram to unlock." }, { status: 401 });
  }

  // Someone who already holds it is never sold it twice.
  if (isProRequest(req, telegramId)) {
    return NextResponse.json({ paid: true, alreadyPaid: true, link: null });
  }

  // A buyer whose cookie was cleared, or who is on another device, is restored from the
  // ledger instead of being charged again. The ledger is the record, so this is a read.
  const lookup = await findPurchase(token, telegramId, PRODUCT.stars);
  if (lookup.error) {
    // Fail closed. If it cannot be established whether this account has already paid, no
    // invoice is made: a buyer who cannot be checked must not be given a second charge.
    return NextResponse.json(
      {
        error:
          "We could not check whether this account has already paid, so no payment was started. Try again in a minute.",
      },
      { status: 503 }
    );
  }
  if (lookup.purchase) {
    const value = signPro({
      telegramId,
      charge: lookup.purchase.charge,
      ...(lookup.purchase.source ? { source: lookup.purchase.source } : {}),
    });
    if (!value) {
      return NextResponse.json(
        { error: "Unlocking is not configured on this deployment." },
        { status: 503 }
      );
    }
    const cookie = proCookie(value);
    const restored = NextResponse.json({
      paid: true,
      alreadyPaid: true,
      link: null,
      source: lookup.purchase.source,
    });
    restored.cookies.set(cookie.name, cookie.value, cookie.options);
    return restored;
  }

  // Where this buyer arrived from, off the cookie the sign-in wrote. It goes into the
  // payload, so the star ledger itself becomes the record of which link sold what: no
  // table, and a count by source is a read of that ledger.
  const source = parseSourceRecord(req.cookies.get(SOURCE_COOKIE)?.value);

  const link = await bot<string>(token, "createInvoiceLink", {
    title: PRODUCT.title,
    description: PRODUCT.description,
    payload: newInvoicePayload(telegramId, source),
    provider_token: "",
    currency: PRODUCT.currency,
    prices: [{ label: PRODUCT.title, amount: PRODUCT.stars }],
  });

  if (!link.ok) {
    return NextResponse.json(
      { error: `Telegram refused the invoice: ${link.description}` },
      { status: 502 }
    );
  }

  // A purchase attempt that reached Telegram's payment step: the invoice exists and the
  // buyer can now be charged. Counted here, once, with nothing about who it was.
  void bump("pay:invoice");

  return NextResponse.json({ link: link.result, price: PRODUCT.stars, currency: PRODUCT.currency });
}
