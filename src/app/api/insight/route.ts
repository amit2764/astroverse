import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { isValidTimeZone, resolveBirthMoment } from "@/lib/astrology/geo";
import { ahead, daySnapshot, moonSignDays, planetDays } from "@/lib/astrology/daily";
import { decisionsFor } from "@/lib/astrology/decisions";
import { moonVoidOfCourse } from "@/lib/astrology/moonvoc";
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
  kind: z.enum(["today", "kundli", "match", "panchang", "muhurta", "moon"]),
});

/** The day's reading for one profile does not change between two opens, so a
 *  repeat request inside the window is answered from memory instead of
 *  recomputing the sky. */
const dayCache = new Map<string, { at: number; body: unknown }>();
const DAY_TTL = 10 * 60 * 1000;

function cacheKey(kind: string, birth: unknown): string {
  return `${kind}|${new Date().toISOString().slice(0, 10)}|${JSON.stringify(birth)}`;
}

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

    if (kind === "moon") {
      // The Match screen labels your own chart with its Moon sign before a
      // partner is entered, so this answers with that alone instead of building
      // both full charts.
      const natalMoon = sidereal.planets.find((p) => p.planet === "Moon");
      const degInSign = natalMoon ? ((natalMoon.longitude % 30) + 30) % 30 : 0;
      return NextResponse.json({
        moon: {
          sign: sidereal.moonSign,
          // Without a birth time the chart is cast for noon, so the sign is only
          // reported when the Moon sits far enough from a boundary that the rest
          // of the day cannot carry it into the next sign.
          certain: !birth.birthTimeUnknown || (degInSign > 8 && degInSign < 22),
        },
      });
    }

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
      const key = cacheKey("today", parsed.birth);
      const hit = dayCache.get(key);
      if (hit && Date.now() - hit.at < DAY_TTL) {
        return NextResponse.json(hit.body, { headers: { "x-cache": "hit" } });
      }
      const ayanamsa = sidereal.ayanamsaDegrees ?? 0;
      const snapshot = daySnapshot(sidereal, now, sidereal.houses.length === 12, ayanamsa);
      const panchangToday = panchangFor(now, birth.latitude, birth.longitude, offsetMinutes);
      const localNow = new Date(now.getTime() + offsetMinutes * 60000);
      const voc = moonVoidOfCourse(localNow);
      const body = {
        today: snapshot,
        // The Moon's void stretch, which is the Western caution the brief asks
        // for on travel and money. Null when it is not void.
        voidOfCourse: voc.void && voc.ingressMs !== null
          ? {
              moonSign: voc.moonSign,
              until: new Date(voc.ingressMs + offsetMinutes * 60000).toISOString().slice(11, 16),
              hours: Number(((voc.ingressMs - localNow.getTime()) / 3600000).toFixed(1)),
            }
          : null,
        moonSigns: moonSignDays(now, ayanamsa),
        week: ahead(sidereal, now, 7, ayanamsa),
        month: ahead(sidereal, now, 30, ayanamsa),
        // The four periods on the Today screen are four windows counted from today, not one
        // window with a longer tail: the day itself, the seven days after it, the thirty days
        // after it, and the twelve months after it. Each is summarised as planet -> the days it
        // lands on, so the screen can say what actually changes as the window opens.
        scopes: {
          week: planetDays(ahead(sidereal, now, 8, ayanamsa).slice(1)),
          month: planetDays(ahead(sidereal, now, 31, ayanamsa).slice(1)),
          year: planetDays(ahead(sidereal, now, 366, ayanamsa).slice(1)),
        },
        decisions: decisionsFor(sidereal, snapshot, panchangToday, new Date(now.getTime() + offsetMinutes * 60000)),
        // The year lord comes from the solar return chart, which is the honest
        // source for a yearly reading; the thirty-day list cannot stretch to it.
        varshaphal: {
          yearLord: varshaphalFor(sidereal, birthUtc, now, offsetMinutes, "your birth place").yearLord,
        },
        resolved: { birthTimeKnown: !birth.birthTimeUnknown, birthUtc: birthUtc.toISOString() },
      };
      dayCache.set(key, { at: Date.now(), body });
      if (dayCache.size > 200) dayCache.delete(dayCache.keys().next().value as string);
      return NextResponse.json(body);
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
