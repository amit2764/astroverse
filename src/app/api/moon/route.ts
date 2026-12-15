import { NextRequest, NextResponse } from "next/server";
import { getMoonPhase } from "@/lib/astrology/moon";


export async function GET(req: NextRequest) {
  const at = req.nextUrl.searchParams.get("at");
  const date = at ? new Date(at) : new Date();
  if (Number.isNaN(date.getTime())) {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  }
  return NextResponse.json({ phase: getMoonPhase(date), at: date.toISOString() });
}
