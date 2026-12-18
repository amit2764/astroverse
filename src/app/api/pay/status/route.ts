import { NextRequest, NextResponse } from "next/server";
import { FREE_METHODS, PRODUCT } from "@/lib/pay/config";
import { botToken, isProRequest } from "@/lib/pay/server";

/**
 * What this account has, and what there is to buy. No secrets, no payment data.
 *
 * Paid means the grant belongs to the account this session proves, not merely that a
 * signed cookie is present: switching accounts in one browser must not carry Pro across.
 */
export async function GET(req: NextRequest) {
  return NextResponse.json(
    {
      paid: isProRequest(req),
      price: PRODUCT.stars,
      currency: PRODUCT.currency,
      title: PRODUCT.title,
      description: PRODUCT.description,
      freeMethods: FREE_METHODS,
      configured: Boolean(botToken()),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
