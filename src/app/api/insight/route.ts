import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { isValidTimeZone, resolveBirthMoment } from "@/lib/astrology/geo";
import { ahead, daySnapshot, moonSignDays } from "@/lib/astrology/daily";
import { decisionsFor } from "@/lib/astrology/decisions";
import { fullKundli } from "@/lib/astrology/kundli";
import { gunMilan } from "@/lib/astrology/match";
import { panchangFor } from "@/lib/astrology/panchang";
import { muhurtaScan } from "@/lib/astrology/muhurta";
import { varshaphalFor } from "@/lib/astrology/varshaphal";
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
  partner: BirthSchema.optional(),
  kind: z.enum(["today", "kundli", "match", "panchang", "muhurta"]),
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

  const { birth, partner, kind } = parsed;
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

    if (kind === "panchang") {
      const panchang = panchangFor(now, birth.latitude, birth.longitude, offsetMinutes);
      return NextResponse.json({ panchang });
    }

    if (kind === "muhurta") {
      const moon = sidereal.planets.find((p) => p.planet === "Moon");
      const muhurta = muhurtaScan({
        latitude: birth.latitude,
        longitude: birth.longitude,
        offsetMinutes,
        natalMoonLongitude: moon ? moon.longitude : null,
        from: now,
        days: 180,
      });
      return NextResponse.json({ muhurta });
    }

    if (kind === "today") {
      const ayanamsa = sidereal.ayanamsaDegrees ?? 0;
      const snapshot = daySnapshot(sidereal, now, sidereal.houses.length === 12, ayanamsa);
      const panchangToday = panchangFor(now, birth.latitude, birth.longitude, offsetMinutes);
      return NextResponse.json({
        today: snapshot,
        moonSigns: moonSignDays(now, ayanamsa),
        week: ahead(sidereal, now, 7, ayanamsa),
        month: ahead(sidereal, now, 30, ayanamsa),
        decisions: decisionsFor(sidereal, snapshot, panchangToday, new Date(now.getTime() + offsetMinutes * 60000)),
        // The year lord comes from the solar return chart, which is the honest
        // source for a yearly reading; the thirty-day list cannot stretch to it.
        varshaphal: {
          yearLord: varshaphalFor(sidereal, birthUtc, now, offsetMinutes, "your birth place").yearLord,
        },
        resolved: { birthTimeKnown: !birth.birthTimeUnknown, birthUtc: birthUtc.toISOString() },
      });
    }

    if (kind === "match") {
      if (!partner) {
        return NextResponse.json({ error: "Two birth charts are needed for a match." }, { status: 400 });
      }
      if (!isValidTimeZone(partner.timeZone)) {
        return NextResponse.json({ error: `Unknown timezone: ${partner.timeZone}` }, { status: 400 });
      }
      const partnerResolved = resolveBirthMoment(
        partner.birthDate,
        partner.birthTimeUnknown ? "12:00" : partner.birthTime ?? "12:00",
        partner.timeZone
      );
      const partnerChart = calculateBirthChart(
        {
          birthDate: partner.birthDate,
          birthTime: partner.birthTimeUnknown ? null : partner.birthTime ?? null,
          birthTimeUnknown: partner.birthTimeUnknown,
          latitude: partner.latitude,
          longitude: partner.longitude,
          timezoneOffsetMinutes: partnerResolved.offsetMinutes,
        },
        "vedic"
      );
      return NextResponse.json({
        match: gunMilan(sidereal, partnerChart),
        resolved: {
          birthTimeKnown: !birth.birthTimeUnknown,
          partnerTimeKnown: !partner.birthTimeUnknown,
        },
      });
    }

    return NextResponse.json({
      kundli: {
        ...fullKundli(sidereal, birthUtc, now),
        varshaphal: varshaphalFor(sidereal, birthUtc, now, offsetMinutes, "your birth place"),
      },
      resolved: { birthTimeKnown: !birth.birthTimeUnknown, birthUtc: birthUtc.toISOString() },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not build that view." },
      { status: 500 }
    );
  }
}
