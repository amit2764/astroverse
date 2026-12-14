import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { calculateBirthChart } from "@/lib/astrology/engine";

const ChartRequestSchema = z.object({
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  birthTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  birthTimeUnknown: z.boolean().default(false),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timezoneOffsetMinutes: z.number().min(-720).max(840).optional(),
  system: z.enum(["western", "vedic"]).default("western"),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = ChartRequestSchema.parse(await req.json());
    const chart = calculateBirthChart(parsed, parsed.system);
    return NextResponse.json({ chart });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid chart input" },
      { status: 400 }
    );
  }
}
