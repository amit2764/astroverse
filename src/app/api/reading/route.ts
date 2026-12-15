import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateDailyReading } from "@/lib/ai/reading";
import type { BirthChartResult } from "@/lib/astrology/types";
import { clientKey, rateLimit } from "@/lib/rate-limit";

const Body = z.object({
  chart: z.custom<BirthChartResult>((value) => typeof value === "object" && value !== null && "planets" in value),
  date: z.string().datetime().optional(),
});

export async function POST(req: NextRequest) {
  const limit = rateLimit(clientKey(req, "reading"), 40, 60_000);
  if (!limit.ok) {
    return NextResponse.json({ error: "Too many readings in a minute. Give it a moment." }, { status: 429 });
  }
  try {
    const { chart, date } = Body.parse(await req.json());
    const when = date ? new Date(date) : new Date();
    const reading = await generateDailyReading(chart, when);
    return NextResponse.json({ reading, generatedFor: when.toISOString() });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Could not build a reading" }, { status: 400 });
  }
}
