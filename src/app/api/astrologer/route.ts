import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { answerQuestion } from "@/lib/ai/reading";
import type { BirthChartResult } from "@/lib/astrology/types";
import { clientKey, rateLimit } from "@/lib/rate-limit";

const Body = z.object({
  chart: z.custom<BirthChartResult>((value) => typeof value === "object" && value !== null && "planets" in value),
  question: z.string().min(2).max(400),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(2000) }))
    .max(20)
    .optional(),
});

export async function POST(req: NextRequest) {
  const limit = rateLimit(clientKey(req, "astrologer"), 20, 60_000);
  if (!limit.ok) {
    return NextResponse.json({ error: "That is a lot of questions at once. Try again shortly." }, { status: 429 });
  }
  try {
    const { chart, question, history } = Body.parse(await req.json());
    const { answer, source } = await answerQuestion(chart, question, new Date(), history ?? []);
    return NextResponse.json({ answer, source });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Could not answer that" }, { status: 400 });
  }
}
