import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { PRODUCT } from "@/lib/pay/config";
import { APP_URL, botToken, invoicePayer, isAdminTelegramId, webhookSecret } from "@/lib/pay/server";
import { refundCharge } from "@/lib/pay/refund";
import { bot, type TelegramUpdate } from "@/lib/pay/bot-api";
import { bump } from "@/lib/counters";
import { claimToday, sendSkyCard } from "@/lib/morning";

/** The support and terms text Telegram requires of a bot that sells Stars, kept in one
 *  place so the paywall, the bot replies and the invoice all say the same thing. */
const SUPPORT =
  "AstroVerse Pro is one payment of 199 Stars. There is no renewal and nothing is charged again.\n\n" +
  "For a refund or any problem with a payment, write here or to @Ak2764 and it is looked at.\n\n" +
  "Telegram support cannot help with purchases made in this bot.";

const TERMS =
  "AstroVerse Pro: one payment of 199 Stars, one time. No subscription, no renewal.\n\n" +
  "It opens the thirteen methods beyond Western, Vedic and Tarot, the ruling that compares " +
  "every method, Match, and the weekly, monthly and yearly readings in Today.\n\n" +
  "The readings are for guidance. They are not medical, legal or financial advice.\n\n" +
  "Refunds and payment questions: /paysupport.";

function openKeyboard() {
  return { inline_keyboard: [[{ text: "Open AstroVerse", web_app: { url: APP_URL } }]] };
}

export async function POST(req: NextRequest) {
  const token = botToken();
  if (!token) {
    return NextResponse.json({ ok: false }, { status: 503 });
  }

  // Telegram signs every call with the secret we registered. Anything else is not Telegram.
  const expected = webhookSecret(token);
  const given = req.headers.get("x-telegram-bot-api-secret-token") ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  // The route's own record that Telegram delivered something, and nothing about what: one
  // increment, no id, no text. It is the only way to tell a live webhook from an app that
  // merely answers when called by hand.
  void bump("webhook:update");

  let update: TelegramUpdate;
  try {
    update = (await req.json()) as TelegramUpdate;
  } catch {
    return NextResponse.json({ ok: true });
  }

  // The checkout has to be answered within ten seconds or the payment fails, so it is
  // answered first and with the fewest steps in front of it.
  const query = update.pre_checkout_query;
  if (query?.id) {
    const payer = invoicePayer(query.invoice_payload);
    const ok =
      query.currency === PRODUCT.currency &&
      query.total_amount === PRODUCT.stars &&
      payer !== null &&
      payer === query.from?.id;
    await bot(token, "answerPreCheckoutQuery", {
      pre_checkout_query_id: query.id,
      ok,
      ...(ok ? {} : { error_message: "This invoice is not for this account." }),
    });
    return NextResponse.json({ ok: true });
  }

  const message = update.message;
  const payment = message?.successful_payment;
  if (payment && message?.chat?.id) {
    const payer = invoicePayer(payment.invoice_payload);
    const ours =
      payer !== null &&
      payer === message.from?.id &&
      payment.currency === PRODUCT.currency &&
      payment.total_amount === PRODUCT.stars;
    if (ours) {
      // The only number that cannot be wrong: Telegram itself told us this payment landed.
      void bump("pay:paid");
      // The payment is the record; this message is how the person learns it landed, and
      // the app itself confirms against the same ledger when it opens.
      await bot(token, "sendMessage", {
        chat_id: message.chat.id,
        text: "Pro is on. Every method, the ruling that compares them, Match and the year ahead are open.",
        reply_markup: openKeyboard(),
      });
    }
    return NextResponse.json({ ok: true });
  }

  const text = (message?.text ?? "").trim().toLowerCase();
  if (message?.chat?.id && text.startsWith("/")) {
    const command = text.split(/[\s@]/)[0];
    // Giving Stars back is the owner's job, by hand, from his own account: the bot platform
    // puts refunds and disputes on the developer and nobody else. Anyone else asking gets
    // nothing at all, so the command does not advertise itself.
    if (command === "/refund") {
      if (!isAdminTelegramId(message.from?.id)) return NextResponse.json({ ok: true });
      const charge = (message.text ?? "").trim().split(/\s+/)[1] ?? "";
      const result = charge
        ? await refundCharge(token, charge)
        : { ok: false, message: "Send the payment id: /refund <id from Settings, Your Stars>." };
      await bot(token, "sendMessage", { chat_id: message.chat.id, text: result.message });
      return NextResponse.json({ ok: true });
    }

    // Today's card on request: the same picture the morning brings, sent because someone
    // asked for it rather than on a schedule. It does not claim the day, so the morning run
    // still treats that person as unsent.
    if (command === "/today") {
      await sendSkyCard(token, message.chat.id);
      return NextResponse.json({ ok: true });
    }

    // The chart lives on the phone, so this is only ever a way in: the button opens the app
    // straight onto the birth form.
    if (command === "/chart") {
      await bot(token, "sendMessage", {
        chat_id: message.chat.id,
        text: "Your birth date, time and place. The chart is calculated and kept on your phone.",
        reply_markup: {
          inline_keyboard: [[{ text: "Cast my chart", web_app: { url: `${APP_URL}?cast=1` } }]],
        },
      });
      return NextResponse.json({ ok: true });
    }

    // A new reader should not have to wait for the morning. Start sends today's card at
    // once, from the same place the scheduled message uses, so the chat is never empty. The
    // claim means the morning run will not repeat it later the same day, and a second tap of
    // Start gets the welcome text rather than a second card.
    if (command === "/start" && (await claimToday(message.chat.id)) && (await sendSkyCard(token, message.chat.id))) {
      return NextResponse.json({ ok: true });
    }

    const reply =
      command === "/paysupport" || command === "/support"
        ? SUPPORT
        : command === "/terms"
          ? TERMS
          : command === "/start"
            ? "AstroVerse: one birth chart, and the question you are carrying.\n\nToday's reading and your own chart are free. Pro opens the other thirteen methods, the ruling that compares them, Match, and the year ahead."
            : null;
    if (reply) {
      await bot(token, "sendMessage", {
        chat_id: message.chat.id,
        text: reply,
        ...(command === "/start" ? { reply_markup: openKeyboard() } : {}),
      });
    }
  }

  return NextResponse.json({ ok: true });
}
