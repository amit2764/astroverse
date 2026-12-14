import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { drawTarotCards } from "@/lib/tarot/deck";

const DrawSchema = z.object({
  spreadType: z.enum(["daily", "one_card", "three_card"]).default("daily"),
  question: z.string().max(300).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const { spreadType, question } = DrawSchema.parse(await req.json());
    const cards = drawTarotCards(spreadType);
    return NextResponse.json({
      spreadType,
      question: question ?? null,
      cards,
      drawnAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid tarot request" },
      { status: 400 }
    );
  }
}
