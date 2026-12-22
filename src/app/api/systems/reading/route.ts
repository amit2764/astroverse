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
import { chineseReading, kpReading } from "@/lib/systems/content-chinese-kp";
import { castYarrowHexagram, drawRunes, ichingReading, runesReading } from "@/lib/systems/content-oracles";
import { chaldeanReading } from "@/lib/systems/content-chaldean";
import { progressionsReading, solarReturnReading, transitCalendarReading } from "@/lib/systems/content-timing";
import { CELTIC_POSITIONS, celticCrossReading, yesNoReading } from "@/lib/systems/content-spreads";
import { drawSpread, drawTarotCards } from "@/lib/tarot/deck";
import { jaiminiReading, prashnaReading } from "@/lib/systems/content-jaimini-prashna";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { bump } from "@/lib/counters";
import { seededRandom } from "@/lib/draws";
import { DISCLAIMER } from "@/lib/systems/readings";
import { isProMethod } from "@/lib/pay/config";
import { botToken, isAdminTelegramId, proGrant, provenIdentity } from "@/lib/pay/server";

const BirthSchema = z.object({
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  birthTime: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
  birthTimeUnknown: z.boolean().default(false),
  name: z.string().trim().max(80).nullable().optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timeZone: z.string().min(1).max(64),
});

const Body = z.object({
  /** The identity this request proves for itself. Paid methods are authorized by this, not
   *  by whatever cookie the browser happens to hold. */
  initData: z.string().min(1).max(4096).optional(),
  /** The seed the stored draw was made with, so the same state reproduces the same cards. */
  drawSeed: z.number().int().min(0).max(4294967295).optional(),
  birth: BirthSchema,
  topic: z.string().min(2).max(40),
  system: z.enum(["western", "vedic", "tarot", "numerology", "chinese", "kp", "jaimini", "prashna", "iching", "runes", "celtic", "yesno", "progressions", "solarReturn", "transits", "chaldean"]),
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

  const { birth, topic: topicId, system, drawSeed } = parsed;

  // The gate is here as well as on the screen: a locked method is not computed for an
  // account that has not bought it, whatever the browser asks for. The account is the one
  // this request proves with its own initData; a session cookie from some other sign-in is
  // not evidence of anything.
  const identity = provenIdentity(parsed.initData, botToken());
  // The owner's own account opens everything, which is what the screen already assumes: it
  // shows him no pay sheet and no lock. Without this the server refused his own app and the
  // screen blamed a missing chart detail for it.
  const entitled = identity !== null && (isAdminTelegramId(identity) || proGrant(req, identity) !== null);
  if (isProMethod(system) && !entitled) {
    return NextResponse.json(
      { error: "That method is part of AstroVerse Pro.", locked: true },
      { status: 402 }
    );
  }
  // One generator per request: seeded when the client sent the stored draw's seed, so a
  // reading redrawn from the same state gives the same cards, and cryptographic otherwise.
  const rand = drawSeed === undefined ? Math.random : seededRandom(drawSeed);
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
    } else if (system === "chaldean") {
      if (!birth.name || birth.name.trim() === "") {
        return NextResponse.json({ error: "Chaldean numerology needs a name. Add one to your birth details." }, { status: 400 });
      }
      reading = chaldeanReading(birth.name, birth.birthDate, topic);
    } else if (system === "progressions" || system === "solarReturn" || system === "transits") {
      const chart = calculateBirthChart(input, "western");
      reading =
        system === "progressions"
          ? progressionsReading(chart, birthUtc, topic, now, offsetMinutes)
          : system === "solarReturn"
            ? solarReturnReading(chart, topic, now, offsetMinutes, birth.latitude, birth.longitude)
            : transitCalendarReading(chart, topic, now, offsetMinutes);
    } else if (system === "celtic" || system === "yesno") {
      const chart = calculateBirthChart(input, "western");
      const built =
        system === "celtic"
          ? celticCrossReading(chart, topic, drawSpread(CELTIC_POSITIONS, rand))
          : yesNoReading(topic, drawSpread(["The answer"], rand));
      reading = {
        system,
        systemLabel: system === "celtic" ? "Celtic cross" : "Yes or no",
        topic: topic.id,
        topicLabel: topic.label,
        headline: built.headline,
        summary: built.summary,
        answer: built.answer,
        verdict: built.verdict,
        sections: built.sections,
        cards: built.cards,
        question: "question" in built ? built.question : undefined,
        evidence: built.evidence,
        disclaimer: DISCLAIMER,
        source: "computed",
      };
    } else if (system === "iching" || system === "runes") {
      const built =
        system === "iching"
          ? ichingReading(topic, castYarrowHexagram(rand))
          : runesReading(topic, drawRunes(3, rand));
      reading = {
        system,
        systemLabel: system === "iching" ? "I Ching" : "Runes",
        topic: topic.id,
        topicLabel: topic.label,
        headline: built.headline,
        summary: built.summary,
        answer: built.answer,
        verdict: built.verdict,
        sections: built.sections,
        evidence: built.evidence,
        reveals: "reveals" in built ? built.reveals : undefined,
        disclaimer: DISCLAIMER,
        source: "computed",
      };
    } else if (system === "chinese") {
      const tropical = calculateBirthChart(input, "western");
      const sun = tropical.planets.find((p) => p.planet === "Sun")!;
      const localHour = birthTime ? Number(birthTime.slice(0, 2)) : 12;
      const built = chineseReading(birth.birthDate, birthUtc, localHour, sun.longitude, topic, now);
      reading = {
        system: "chinese",
        systemLabel: "Chinese",
        topic: topic.id,
        topicLabel: topic.label,
        headline: built.headline,
        summary: built.summary,
        answer: built.answer,
        verdict: built.verdict,
        sections: built.sections,
        evidence: built.evidence,
        disclaimer: DISCLAIMER,
        source: "computed",
      };
    } else if (system === "kp") {
      const chart = calculateBirthChart(input, "vedic");
      const built = kpReading(chart, topic, now);
      reading = {
        system: "kp",
        systemLabel: "KP",
        topic: topic.id,
        topicLabel: topic.label,
        headline: built.headline,
        summary: built.summary,
        answer: built.answer,
        verdict: built.verdict,
        sections: built.sections,
        evidence: built.evidence,
        disclaimer: DISCLAIMER,
        source: "computed",
      };
    } else if (system === "jaimini") {
      const chart = calculateBirthChart(input, "vedic");
      const built = jaiminiReading(chart, topic, now);
      reading = {
        system: "jaimini",
        systemLabel: "Jaimini",
        topic: topic.id,
        topicLabel: topic.label,
        headline: built.headline,
        summary: built.summary,
        answer: built.answer,
        verdict: built.verdict,
        sections: built.sections,
        evidence: built.evidence,
        disclaimer: DISCLAIMER,
        source: "computed",
      };
    } else if (system === "prashna") {
      // Horary: the chart for this moment at the place on the profile.
      const local = new Intl.DateTimeFormat("en-CA", {
        timeZone: birth.timeZone,
        year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false,
      }).formatToParts(now);
      const get = (type: string) => local.find((p) => p.type === type)?.value ?? "00";
      const localDate = `${get("year")}-${get("month")}-${get("day")}`;
      const localTime = `${get("hour")}:${get("minute")}`;
      const castResolved = resolveBirthMoment(localDate, localTime, birth.timeZone);
      const chart = calculateBirthChart(
        {
          birthDate: localDate,
          birthTime: localTime,
          birthTimeUnknown: false,
          latitude: birth.latitude,
          longitude: birth.longitude,
          timezoneOffsetMinutes: castResolved.offsetMinutes,
        },
        "vedic"
      );
      const built = prashnaReading(chart, topic, now, `${birth.latitude.toFixed(2)}, ${birth.longitude.toFixed(2)}`);
      reading = {
        system: "prashna",
        systemLabel: "Prashna",
        topic: topic.id,
        topicLabel: topic.label,
        headline: built.headline,
        summary: built.summary,
        answer: built.answer,
        verdict: built.verdict,
        stance: { lean: built.verdict.lean, why: built.verdict.qualifier },
        sections: built.sections,
        evidence: built.evidence,
        disclaimer: DISCLAIMER,
        source: "computed",
      };
    } else if (system === "tarot") {
      const chart = calculateBirthChart(input, "western");
      reading = tarotReading(chart, topic, drawTarotCards("three_card", rand));
    } else {
      reading = numerologyReading(birth.birthDate, topic, now, birth.name);
    }

    // One row per method per day: the count Amit asks for, with nothing about who asked.
    void bump(`reading:${system}`);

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
