import { NextRequest, NextResponse } from "next/server";
import { FREE_METHODS, PRODUCT } from "@/lib/pay/config";
import { PRO_COOKIE, botToken, verifyPro } from "@/lib/pay/server";

/** What this device has, and what there is to buy. No secrets, no payment data. */
export async function GET(req: NextRequest) {
  const grant = verifyPro(req.cookies.get(PRO_COOKIE)?.value);
  return NextResponse.json(
    {
      paid: Boolean(grant),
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
