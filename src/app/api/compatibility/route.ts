import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { computeCompatibility } from "@/lib/compatibility/synastry";
import type { BirthChartResult } from "@/lib/astrology/types";

const ChartSchema = z.custom<BirthChartResult>(
  (value) => typeof value === "object" && value !== null && "planets" in value && "sunSign" in value
);

const Body = z.object({ chartA: ChartSchema, chartB: ChartSchema });

export async function POST(req: NextRequest) {
  try {
    const { chartA, chartB } = Body.parse(await req.json());
    const report = computeCompatibility(chartA, chartB);
    return NextResponse.json({ report });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not compare those charts" },
      { status: 400 }
    );
  }
}
