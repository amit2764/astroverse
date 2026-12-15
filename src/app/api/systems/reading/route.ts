import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { isValidTimeZone, resolveBirthMoment } from "@/lib/astrology/geo";
import {
  getTopic,
  numerologyReading,
  tarotReading,
  vedicReading,
  westernReading,
} from "@/lib/systems/readings";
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
  topic: z.string().min(2).max(40),
  system: z.enum(["western", "vedic", "tarot", "numerology"]),
});

export async function POST(req: NextRequest) {
  const limit = rateLimit(clientKey(req, "systems"), 40, 60_000);
  if (!limit.ok) {
    return NextResponse.json({ error: "Too many readings at once. Give it a moment." }, { status: 429 });
  }

  let parsed: z.infer<typeof Body>;
  try {
    parsed = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "That request was incomplete." }, { status: 400 });
  }

  const { birth, topic: topicId, system } = parsed;
  if (!isValidTimeZone(birth.timeZone)) {
    return NextResponse.json({ error: `Unknown timezone: ${birth.timeZone}` }, { status: 400 });
  }

  const topic = getTopic(topicId);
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
    let reading;
    if (system === "western") {
      const chart = calculateBirthChart(input, "western");
      reading = westernReading(chart, topic, now);
    } else if (system === "vedic") {
      const chart = calculateBirthChart(input, "vedic");
      reading = vedicReading(chart, birthUtc, topic, now);
    } else if (system === "tarot") {
      const chart = calculateBirthChart(input, "western");
      reading = tarotReading(chart, topic);
    } else {
      reading = numerologyReading(birth.birthDate, topic, now);
    }

    return NextResponse.json({
      reading,
      resolved: { offsetMinutes, birthUtc: birthUtc.toISOString(), birthTimeKnown: !birth.birthTimeUnknown },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not build that reading." },
      { status: 500 }
    );
  }
}
