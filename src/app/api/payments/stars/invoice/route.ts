import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifySession } from "@/lib/auth/session";

const InvoiceSchema = z.object({
  productCode: z.enum(["detailed_birth_report", "compatibility_report", "premium_tarot", "astroverse_plus"]),
});

// Server-side catalogue (overridden by DB products table when Supabase is connected)
const DEFAULT_CATALOGUE: Record<string, { title: string; description: string; stars: number }> = {
  detailed_birth_report: { title: "Detailed Birth Report", description: "Full natal chart synthesis & aspects.", stars: 250 },
  compatibility_report: { title: "Compatibility Report", description: "In-depth synastry & relationship themes.", stars: 200 },
  premium_tarot: { title: "Premium Tarot Reading", description: "Three-card spread with personalised guidance.", stars: 100 },
  astroverse_plus: { title: "AstroVerse Plus (Monthly)", description: "Unlimited AI readings, compatibility & forecasts.", stars: 400 },
};

export async function POST(req: NextRequest) {
  const token = req.cookies.get("av_session")?.value;
  const session = token ? verifySession(token) : null;
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    return NextResponse.json(
      { error: "TELEGRAM_BOT_TOKEN is not configured" },
      { status: 503 }
    );
  }

  const { productCode } = InvoiceSchema.parse(await req.json());
  const product = DEFAULT_CATALOGUE[productCode];
  const idempotencyKey = crypto.randomUUID();

  const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/createInvoiceLink`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: product.title,
      description: product.description,
      payload: JSON.stringify({ userId: session.userId, productCode, idempotencyKey }),
      currency: "XTR",
      prices: [{ label: product.title, amount: product.stars }],
    }),
  });

  const tgData = await tgRes.json();
  if (!tgData.ok) {
    return NextResponse.json({ error: tgData.description || "Failed to create Stars invoice" }, { status: 502 });
  }

  return NextResponse.json({ invoiceUrl: tgData.result, idempotencyKey });
}
