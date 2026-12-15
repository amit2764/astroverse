import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { isValidTimeZone, resolveBirthMoment } from "@/lib/astrology/geo";
import { ahead, daySnapshot } from "@/lib/astrology/daily";
import { fullKundli } from "@/lib/astrology/kundli";
import { clientKey, rateLimit } from "@/lib/rate-limit";

const BirthSchema = z.object({
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  birthTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  birthTimeUnknown: z.boolean().default(false),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timeZone: z.string().min(1).max(64),
});

const Body = z.object({
  birth: BirthSchema,
  kind: z.enum(["today", "kundli"]),
});

export async function POST(req: NextRequest) {
  const limit = rateLimit(clientKey(req, "insight"), 40, 60_000);
  if (!limit.ok) {
    return NextResponse.json({ error: "Too many requests. Give it a moment." }, { status: 429 });
  }

  let parsed: z.infer<typeof Body>;
  try {
    parsed = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "That request was incomplete." }, { status: 400 });
  }

  const { birth, kind } = parsed;
  if (!isValidTimeZone(birth.timeZone)) {
    return NextResponse.json({ error: `Unknown timezone: ${birth.timeZone}` }, { status: 400 });
  }

  const birthTime = birth.birthTimeUnknown ? null : birth.birthTime ?? null;

  let offsetMinutes = 0;
  let birthUtc: Date;
  try {
    const resolved = resolveBirthMoment(birth.birthDate, birthTime ?? "12:00", birth.timeZone);
    offsetMinutes = resolved.offsetMinutes;
    birthUtc = resolved.utc;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not resolve that birth time." },
      { status: 400 }
    );
  }

  const input = {
    birthDate: birth.birthDate,
    birthTime,
    birthTimeUnknown: birth.birthTimeUnknown,
    latitude: birth.latitude,
    longitude: birth.longitude,
    timezoneOffsetMinutes: offsetMinutes,
  };

  const now = new Date();
  try {
    const sidereal = calculateBirthChart(input, "vedic");
    const tropical = calculateBirthChart(input, "western");
    const hasHouses = tropical.houses.length === 12;

    if (kind === "today") {
      const ayanamsa = sidereal.ayanamsaDegrees ?? 0;
      const snapshot = daySnapshot(sidereal, now, sidereal.houses.length === 12, ayanamsa);
      return NextResponse.json({
        today: snapshot,
        week: ahead(sidereal, now, 7, ayanamsa),
        month: ahead(sidereal, now, 30, ayanamsa),
        resolved: { birthTimeKnown: !birth.birthTimeUnknown, birthUtc: birthUtc.toISOString() },
      });
    }

    return NextResponse.json({
      kundli: fullKundli(sidereal, birthUtc, now),
      resolved: { birthTimeKnown: !birth.birthTimeUnknown, birthUtc: birthUtc.toISOString() },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not build that view." },
      { status: 500 }
    );
  }
}
