import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { isValidTimeZone, resolveBirthMoment } from "@/lib/astrology/geo";

const ChartRequestSchema = z.object({
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  birthTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM").nullable().optional(),
  birthTimeUnknown: z.boolean().default(false),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timeZone: z.string().min(1).max(64).optional(),
  timezoneOffsetMinutes: z.number().min(-720).max(840).optional(),
  system: z.enum(["western", "vedic"]).default("western"),
  placeLabel: z.string().max(160).optional(),
});

function isRealDate(value: string): boolean {
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export async function POST(req: NextRequest) {
  try {
    const parsed = ChartRequestSchema.parse(await req.json());
    if (!isRealDate(parsed.birthDate)) {
      return NextResponse.json({ error: "That birth date does not exist." }, { status: 400 });
    }

    const birthTime = parsed.birthTimeUnknown ? null : parsed.birthTime ?? null;
    let offsetMinutes = parsed.timezoneOffsetMinutes ?? 0;
    let utcTimestamp: string;

    if (parsed.timeZone) {
      if (!isValidTimeZone(parsed.timeZone)) {
        return NextResponse.json({ error: `Unknown timezone: ${parsed.timeZone}` }, { status: 400 });
      }
      const resolved = resolveBirthMoment(parsed.birthDate, birthTime ?? "12:00", parsed.timeZone);
      offsetMinutes = resolved.offsetMinutes;
      utcTimestamp = resolved.utc.toISOString();
    } else {
      const [y, m, d] = parsed.birthDate.split("-").map(Number);
      const [hh, mm] = (birthTime ?? "12:00").split(":").map(Number);
      utcTimestamp = new Date(Date.UTC(y, m - 1, d, hh, mm) - offsetMinutes * 60000).toISOString();
    }

    const chart = calculateBirthChart(
      {
        birthDate: parsed.birthDate,
        birthTime,
        birthTimeUnknown: parsed.birthTimeUnknown,
        latitude: parsed.latitude,
        longitude: parsed.longitude,
        timezoneOffsetMinutes: offsetMinutes,
      },
      parsed.system
    );

    return NextResponse.json({
      chart,
      resolved: {
        utcTimestamp,
        offsetMinutes,
        timeZone: parsed.timeZone ?? null,
        placeLabel: parsed.placeLabel ?? null,
        birthTimeKnown: !parsed.birthTimeUnknown,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid chart input";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
