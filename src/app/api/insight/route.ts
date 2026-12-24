import { NextRequest, NextResponse } from "next/server";
import { appDayIso } from "@/lib/app-day";
import { z } from "zod";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { isValidTimeZone, resolveBirthMoment } from "@/lib/astrology/geo";
import { ahead, daySnapshot, moonSignDays } from "@/lib/astrology/daily";
import { decisionsFor } from "@/lib/astrology/decisions";
import { moonVoidOfCourse } from "@/lib/astrology/moonvoc";
import { fullKundli } from "@/lib/astrology/kundli";
import { gunMilan } from "@/lib/astrology/match";
import { panchangFor } from "@/lib/astrology/panchang";
import { muhurtaScan } from "@/lib/astrology/muhurta";
import { varshaphalFor } from "@/lib/astrology/varshaphal";
import { buildPeriods } from "@/lib/systems/periods";
import { dashaSequence } from "@/lib/systems/lore";
import { kundliGlance, matchGlance } from "@/lib/systems/glance";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { bump } from "@/lib/counters";
import { botToken, proGrant, provenIdentity } from "@/lib/pay/server";

const BirthSchema = z.object({
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  birthTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  birthTimeUnknown: z.boolean().default(false),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timeZone: z.string().min(1).max(64),
});

const Body = z.object({
  /** The identity this request proves for itself, for the paid kinds. */
  initData: z.string().min(1).max(4096).optional(),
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
  return `${kind}|${appDayIso()}|${JSON.stringify(birth)}`;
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

  // Every insight kind the app draws (today, kundli, match, panchang, muhurta, moon) is a
  // reading the person actually saw, so each is counted by kind and by day.
  void bump(`insight:${kind}`);
  // Same rule as a reading: the proof travels with the request, the cookie does not decide.
  const identity = provenIdentity(parsed.initData, botToken());
  const pro = identity !== null && proGrant(req, identity) !== null;

  // Match is a Pro feature: two charts read against each other is the paid depth, and it
  // is refused here rather than only hidden on the screen.
  if (kind === "match" && !pro) {
    return NextResponse.json(
      { error: "Match is part of AstroVerse Pro.", locked: true },
      { status: 402 }
    );
  }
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
        // The cached body is shared between accounts, so the paid part is taken out of the
        // copy rather than out of the cache.
        return NextResponse.json(pro ? hit.body : { ...(hit.body as Record<string, unknown>), periods: undefined }, {
          headers: { "x-cache": "hit" },
        });
      }
      const ayanamsa = sidereal.ayanamsaDegrees ?? 0;
      const snapshot = daySnapshot(sidereal, now, sidereal.houses.length === 12, ayanamsa);
      const panchangToday = panchangFor(now, birth.latitude, birth.longitude, offsetMinutes);
      const localNow = new Date(now.getTime() + offsetMinutes * 60000);
      // The sky is read at the real instant. Only the clock times printed on the
      // card are local, and they are formatted from the offset.
      const voc = moonVoidOfCourse(now);
      const pad = (n: number) => String(n).padStart(2, "0");
      const wall = `${pad(localNow.getUTCHours())}:${pad(localNow.getUTCMinutes())}`;
      const vocUntil =
        voc.void && voc.ingressMs !== null
          ? new Date(voc.ingressMs + offsetMinutes * 60000).toISOString().slice(11, 16)
          : null;
      const body = {
        today: snapshot,
        // The Moon's void stretch, which is the Western caution the brief asks
        // for on travel and money. Null when it is not void.
        voidOfCourse:
          voc.void && voc.ingressMs !== null && vocUntil
            ? {
                moonSign: voc.moonSign,
                until: vocUntil,
                hours: Number(((voc.ingressMs - now.getTime()) / 3600000).toFixed(1)),
              }
            : null,
        moonSigns: moonSignDays(now, ayanamsa),
        week: ahead(sidereal, now, 7, ayanamsa),
        month: ahead(sidereal, now, 30, ayanamsa),
        // The three longer periods on the Today screen: every row is a real window of
        // dates, computed from the ephemeris for the span it prints, with the exact
        // degrees kept for the verification footer.
        periods: buildPeriods({
          chart: sidereal,
          birthUtc,
          now,
          offsetMinutes,
          moonLongitude: sidereal.planets.find((p) => p.planet === "Moon")?.longitude ?? 0,
        }),
        decisions: decisionsFor(sidereal, snapshot, panchangToday, now, wall, vocUntil),
        // The year lord comes from the solar return chart, which is the honest
        // source for a yearly reading; the thirty-day list cannot stretch to it.
        varshaphal: {
          yearLord: varshaphalFor(sidereal, birthUtc, now, offsetMinutes, "your birth place").yearLord,
        },
        resolved: { birthTimeKnown: !birth.birthTimeUnknown, birthUtc: birthUtc.toISOString() },
      };
      dayCache.set(key, { at: Date.now(), body });
      if (dayCache.size > 200) dayCache.delete(dayCache.keys().next().value as string);
      return NextResponse.json(pro ? body : { ...body, periods: undefined });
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
      const match = gunMilan(sidereal, partnerChart);
      return NextResponse.json({
        match,
        glance: matchGlance(match, sidereal, partnerChart),
        resolved: {
          birthTimeKnown: !birth.birthTimeUnknown,
          partnerTimeKnown: !partner.birthTimeUnknown,
        },
      });
    }

    const kundli = {
      ...fullKundli(sidereal, birthUtc, now),
      varshaphal: varshaphalFor(sidereal, birthUtc, now, offsetMinutes, "your birth place"),
    };
    const moonLon = sidereal.planets.find((p) => p.planet === "Moon")?.longitude ?? 0;
    return NextResponse.json({
      kundli,
      glance: kundliGlance(kundli, dashaSequence(moonLon, birthUtc, now, 4), now),
      resolved: { birthTimeKnown: !birth.birthTimeUnknown, birthUtc: birthUtc.toISOString() },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not build that view." },
      { status: 500 }
    );
  }
}
