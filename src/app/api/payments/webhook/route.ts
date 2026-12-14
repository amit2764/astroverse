import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db/neon";

export async function POST(req: NextRequest) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const headerSecret = req.headers.get("x-telegram-bot-api-secret-token");
  if (!secret || headerSecret !== secret) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const update = await req.json();
  const botToken = process.env.TELEGRAM_BOT_TOKEN;

  // 1. Answer pre_checkout_query within 10s
  if (update.pre_checkout_query && botToken) {
    await fetch(`https://api.telegram.org/bot${botToken}/answerPreCheckoutQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pre_checkout_query_id: update.pre_checkout_query.id,
        ok: true,
      }),
    });
    return NextResponse.json({ ok: true });
  }

  // 2. Handle successful_payment idempotently
  const payment = update.message?.successful_payment;
  if (payment) {
    const sql = getSql();
    if (sql) {
      await sql`
        INSERT INTO payment_events (event_type, external_event_id, payload)
        VALUES (
          'successful_payment',
          ${payment.telegram_payment_charge_id},
          ${JSON.stringify(payment)}::jsonb
        )
        ON CONFLICT (external_event_id) DO NOTHING
      `;
    }
  }

  return NextResponse.json({ ok: true });
}
