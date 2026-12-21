import { NextRequest, NextResponse } from "next/server";
import { bump } from "@/lib/counters";
import { clientKey, rateLimit } from "@/lib/rate-limit";

/** The few client-side moments worth counting. Anything else is refused, so this cannot
 *  become a free counter for whoever finds it. */
const ALLOWED = new Set(["paywall"]);

export async function POST(req: NextRequest) {
  const limit = rateLimit(clientKey(req, "counter"), 60, 60_000);
  if (!limit.ok) return new NextResponse(null, { status: 429 });

  let name = "";
  try {
    const body = (await req.json()) as { name?: unknown };
    name = typeof body.name === "string" ? body.name : "";
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  if (!ALLOWED.has(name)) return new NextResponse(null, { status: 400 });

  void bump(name);
  return new NextResponse(null, { status: 204 });
}
