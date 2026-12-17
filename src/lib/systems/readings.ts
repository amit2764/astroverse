import type { BirthChartResult } from "@/lib/astrology/types";

import type { ReadingSection, Stance } from "./lore";
import { TOPICS, SYSTEMS, getTopic } from "./catalog";
import type { TopicId, Topic, SystemId, SystemReading } from "./catalog";
export * from "./catalog";
import { DASHA_YEAR_DAYS, lordStance, dashaSequence, antardashaOf, antardashaSeries, dignityOf, dateText } from "./lore";
import { composeVerdict, houseScore, leanFromScore, plainDate, windowAround, windowBetween, type VerdictWindow } from "./verdict";
export type { ReadingSection };
import { nextTransitHit, westernNoTimeSections, westernSections } from "./content-western";
import { beneficHits, sadeSatiNow, vedicNoTimeSections, vedicSections } from "./content-vedic";
import {
  lifePath,
  numerologySections,
  personalMonthWindow,
  personalYear,
  personalYearLean,
  reduceNumber as reduce,
  tarotSections,
} from "./content-tarot-numerology";

export { lifePath, personalYear };


function dateText2(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export const DISCLAIMER =
  "Read as reflection, not prediction. Nothing here is medical, financial or legal advice.";

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

const RULERS: Record<string, string> = {
  Aries: "Mars", Taurus: "Venus", Gemini: "Mercury", Cancer: "Moon", Leo: "Sun",
  Virgo: "Mercury", Libra: "Venus", Scorpio: "Mars", Sagittarius: "Jupiter",
  Capricorn: "Saturn", Aquarius: "Saturn", Pisces: "Jupiter",
};

const SIGN_READING: Record<string, { core: string; inMatter: string }> = {
  Aries: { core: "direct, quick to start, quick to move on", inMatter: "you act first and refine later, which works when the matter rewards speed" },
  Taurus: { core: "steady, sensory, hard to move", inMatter: "you need the ground to feel solid before you commit, and once you do you do not drift" },
  Gemini: { core: "curious, verbal, quick to change shape", inMatter: "the answer arrives through conversation and reading rather than through waiting" },
  Cancer: { core: "protective, feeling-led, memory-driven", inMatter: "safety decides more than logic here, and that is information rather than weakness" },
  Leo: { core: "visible, generous, proud", inMatter: "the matter resolves when you stop hiding how much you want it" },
  Virgo: { core: "precise, corrective, service-minded", inMatter: "small fixes compound, and the details you keep noticing are the actual answer" },
  Libra: { core: "balancing, relational, aesthetically exact", inMatter: "you will not move until the thing feels fair, and that delay is doing work" },
  Scorpio: { core: "deep, private, all-or-nothing", inMatter: "half measures fail here; the matter asks for one honest decision" },
  Sagittarius: { core: "expansive, blunt, horizon-seeking", inMatter: "the way through is bigger rather than tighter, further rather than faster" },
  Capricorn: { core: "structural, patient, result-measured", inMatter: "time is the tool, and steady accumulation beats a clever move" },
  Aquarius: { core: "pattern-seeing, detached, unconventional", inMatter: "the usual route will not fit, and that is the point rather than a problem" },
  Pisces: { core: "porous, imaginative, boundaried by feeling", inMatter: "clarity comes after rest, not before it" },
};

const PLANET_FUNCTION: Record<string, string> = {
  Sun: "your sense of direction",
  Moon: "your instincts and mood",
  Mercury: "how you think and speak",
  Venus: "how you give and receive affection",
  Mars: "how you push and defend",
  Jupiter: "where you grow and take risks",
  Saturn: "where you are tested and slowly build",
  Uranus: "where you break patterns",
  Neptune: "where you dissolve and imagine",
  Pluto: "where you are forced to transform",
};

function signOf(chart: BirthChartResult, planet: string): string {
  return chart.planets.find((p) => p.planet === planet)?.sign ?? "Aries";
}

function planetLine(chart: BirthChartResult, planet: string) {
  return chart.planets.find((p) => p.planet === planet) ?? null;
}

const WORD_ORDINAL: Record<number, string> = {
  1: "first", 2: "second", 3: "third", 4: "fourth", 5: "fifth", 6: "sixth",
  7: "seventh", 8: "eighth", 9: "ninth", 10: "tenth", 11: "eleventh", 12: "twelfth",
};

function wordOrdinal(n: number): string {
  return WORD_ORDINAL[n] ?? ordinal(n);
}

export function houseSign(chart: BirthChartResult, house: number): string {
  if (chart.houses.length !== 12) return chart.sunSign;
  const cusp = chart.houses[house - 1];
  const norm = ((cusp % 360) + 360) % 360;
  return SIGNS[Math.floor(norm / 30) % 12];
}

function degreeText(chart: BirthChartResult, planet: string): string {
  const p = planetLine(chart, planet);
  if (!p) return "";
  return `${p.sign} ${p.degreeInSign}°${p.house ? ` in your ${ordinal(p.house)} house` : ""}${p.retrograde ? ", retrograde" : ""}`;
}

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

// ---------------------------------------------------------------------------
// Western: tropical chart, topic houses, live transits
// ---------------------------------------------------------------------------

import { findTransitAspects, getTransitPositions } from "@/lib/astrology/transits";

export function westernReading(
  chart: BirthChartResult,
  topic: Topic,
  date: Date
): SystemReading {
  const [primary, secondary] = topic.houses;
  const [planetA, planetB] = topic.planets;

  // Without a birth time there are no houses and no ascendant. Rather than
  // quietly substituting the Sun sign for a house cusp, say so and read only
  // what a date alone can support.
  if (chart.houses.length !== 12) {
    const sunSign = chart.sunSign;
    const moonSign = chart.moonSign;
    const sunPos = planetLine(chart, "Sun");
    const moonPos = planetLine(chart, "Moon");
    // Without houses the question has no department to be read from, so the one
    // real relation a birth date does give is used: the angle between the Sun and
    // the Moon. It is a broad signal, and the confidence says so.
    const sunMoon = chart.aspects.find(
      (a) => (a.planetA === "Sun" && a.planetB === "Moon") || (a.planetA === "Moon" && a.planetB === "Sun")
    );
    const signScore = sunMoon
      ? sunMoon.aspect === "Trine" || sunMoon.aspect === "Sextile"
        ? 2
        : sunMoon.aspect === "Square" || sunMoon.aspect === "Opposition"
          ? -2
          : 0
      : 0;
    return {
      system: "western",
      systemLabel: "Western",
      topic: topic.id,
      topicLabel: topic.label,
      headline: `${sunSign} Sun · ${moonSign} Moon · no birth time`,
      summary: `There is no birth time on this profile, so the houses and the ascendant cannot be cast. This reading uses only what a birth date supports: the Sun, the Moon and the aspects between the planets. Add a time to unlock the house reading.`,
      verdict: composeVerdict({
        topicId: topic.id,
        lean: leanFromScore(signScore),
        confidence: "low",
        window: null,
        honesty:
          "No birth time on this profile, so the houses were not cast and no date can be given. This answer is read from the Sun and Moon signs alone.",
      }),
      sections: westernNoTimeSections(chart, topic),
      evidence: [
        `Sun: ${sunSign}${sunPos ? ` ${sunPos.degreeInSign}°` : ""}`,
        `Moon: ${moonSign}${moonPos ? ` ${moonPos.degreeInSign}° at midday, since no time was given` : ""}`,
        `${planetA}: ${signOf(chart, planetA)}`,
        `${planetB}: ${signOf(chart, planetB)}`,
        "No birth time: houses and ascendant not cast",
      ],
      disclaimer: DISCLAIMER,
      source: "computed",
    };
  }

  const primarySign = houseSign(chart, primary);
  const secondarySign = houseSign(chart, secondary);
  const ruler = RULERS[primarySign];
  const rulerPos = planetLine(chart, ruler);
  const transits = getTransitPositions(date);
  const aspects = findTransitAspects(chart, date);
  const relevantAspect =
    aspects.find((a) => a.transitPlanet === planetA) ??
    aspects.find((a) => a.transitPlanet === ruler) ??
    aspects[0];

  const evidence = [
    `${ordinal(primary)} house begins in ${primarySign}${chart.houses.length === 12 ? ` at ${(chart.houses[primary - 1] % 30).toFixed(2)}°` : ""}`,
    `${ordinal(secondary)} house begins in ${secondarySign}`,
    `${planetA}: ${degreeText(chart, planetA)}`,
    `${planetB}: ${degreeText(chart, planetB)}`,
    `Ruler of the ${ordinal(primary)} house: ${ruler} in ${degreeText(chart, ruler)}`,
    `Transiting ${transits[0].planet} in ${transits[0].sign}${transits[0].retrograde ? " retrograde" : ""}`,
  ];
  if (relevantAspect) {
    evidence.push(
      `Transiting ${relevantAspect.transitPlanet} ${relevantAspect.aspect.toLowerCase()} natal ${relevantAspect.natalPoint} at ${relevantAspect.orb}° orb`
    );
  }

  const sections = westernSections(chart, topic, date, { primary, secondary, ruler });

  // The lean, from three classical readings of the same chart: where the planet
  // that decides the matter sits, the tightest natal aspect it is in, and the tone
  // of the transit pressing on the chart today. Each contributes one step, so no
  // single placement can carry the answer on its own.
  const rulerHouse = planetLine(chart, ruler)?.house ?? null;
  const rulerDignity = dignityOf(ruler, signOf(chart, ruler));
  let score = houseScore(rulerHouse, rulerDignity);
  const tightestNatal = chart.aspects
    .filter((a) => a.planetA === ruler || a.planetB === ruler)
    .sort((a, b) => a.orb - b.orb)[0];
  if (tightestNatal) {
    if (tightestNatal.aspect === "Square" || tightestNatal.aspect === "Opposition") score -= 1;
    if (tightestNatal.aspect === "Trine" || tightestNatal.aspect === "Sextile") score += 1;
  }
  if (relevantAspect) score += relevantAspect.tone === "supportive" ? 1 : relevantAspect.tone === "testing" ? -1 : 0;

  const hit = nextTransitHit(planetLine(chart, ruler)?.longitude ?? 0, date, 18);
  const verdict = composeVerdict({
    topicId: topic.id,
    lean: leanFromScore(score),
    confidence: Math.abs(score) >= 3 ? "moderate" : "low",
    window: hit ? windowAround(hit.when, 5, "the week the slow sky reaches the planet that decides this matter.") : null,
  });

  const headline = `${primarySign} ${ordinal(primary)} house, ${ruler} in ${signOf(chart, ruler)}`;
  const summary = `Read in the tropical zodiac, ${topic.label.toLowerCase()} for you turns on the ${ordinal(primary)} house in ${primarySign} and its ruler ${ruler}, which sits in ${signOf(chart, ruler)}. ${SIGN_READING[primarySign].inMatter[0].toUpperCase()}${SIGN_READING[primarySign].inMatter.slice(1)}.`;

  return {
    system: "western",
    systemLabel: "Western",
    topic: topic.id,
    topicLabel: topic.label,
    headline,
    summary,
    verdict,
    stance: lordStance(ruler, planetLine(chart, ruler)?.house ?? null, planetLine(chart, ruler)?.sign ?? null) ?? undefined,
    answer: `For ${topic.label.toLowerCase()}, your chart puts the matter in the ${ordinal(primary)} house in ${primarySign}, ruled by ${ruler} in ${signOf(chart, ruler)}. ${SIGN_READING[primarySign].inMatter[0].toUpperCase()}${SIGN_READING[primarySign].inMatter.slice(1)}, and the deciding planet is ${ruler}, so the question moves when ${ruler}'s condition is met rather than when you push harder.`,
    timeline: hit
      ? [{ date: dateText2(hit.when), what: `Transiting ${hit.planet} ${hit.aspect.toLowerCase()} your natal ${ruler}` }]
      : [],
    sections,
    evidence,
    disclaimer: DISCLAIMER,
    source: "computed",
  };
}

// ---------------------------------------------------------------------------
// Vedic: sidereal chart, nakshatra, Vimshottari dasha
// ---------------------------------------------------------------------------

const NAKSHATRA_LORDS = [
  "Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury",
];

const DASHA_YEARS: Record<string, number> = {
  Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17,
};

export interface DashaPeriod {
  lord: string;
  startsAt: string;
  endsAt: string;
  years: number;
  elapsedYears: number;
}

/** Vimshottari mahadasha from the Moon's sidereal nakshatra. */
export function currentDasha(moonLongitude: number, birthUtc: Date, now: Date): DashaPeriod {
  const nakLength = 360 / 27;
  const norm = ((moonLongitude % 360) + 360) % 360;
  const nakIndex = Math.floor(norm / nakLength);
  const fractionElapsed = (norm % nakLength) / nakLength;
  const lordIndex = nakIndex % 9;
  const lord = NAKSHATRA_LORDS[lordIndex];
  const years = DASHA_YEARS[lord];
  const elapsedAtBirth = fractionElapsed * years;

  let cursor = new Date(birthUtc.getTime() - elapsedAtBirth * DASHA_YEAR_DAYS * 86400000);
  let currentLord = lord;
  let currentIndex = lordIndex;
  let start = cursor;
  let span = years;

  // Walk forward until the period containing `now` is found.
  for (let i = 0; i < 12; i += 1) {
    const end = new Date(start.getTime() + span * DASHA_YEAR_DAYS * 86400000);
    if (now < end) {
      return {
        lord: currentLord,
        startsAt: start.toISOString(),
        endsAt: end.toISOString(),
        years: span,
        elapsedYears: Number(((now.getTime() - start.getTime()) / (DASHA_YEAR_DAYS * 86400000)).toFixed(2)),
      };
    }
    start = end;
    currentIndex = (currentIndex + 1) % 9;
    currentLord = NAKSHATRA_LORDS[currentIndex];
    span = DASHA_YEARS[currentLord];
  }

  return {
    lord: currentLord,
    startsAt: start.toISOString(),
    endsAt: new Date(start.getTime() + span * DASHA_YEAR_DAYS * 86400000).toISOString(),
    years: span,
    elapsedYears: 0,
  };
}

/**
 * The next stretch in which the planet that carries this matter is handed the
 * running sub-period. The Vimshottari sequence is arithmetic, so this is a real
 * dated window rather than an interpretation: the search walks the remaining
 * sub-periods of the running mahadasha, then the next mahadasha's.
 */
function matterWindow(
  sidereal: BirthChartResult,
  birthUtc: Date,
  now: Date,
  houseLord: string
): VerdictWindow | null {
  const moon = sidereal.planets.find((p) => p.planet === "Moon")!;
  const periods = dashaSequence(moon.longitude, birthUtc, now, 3);
  for (const maha of periods) {
    const match = antardashaSeries(maha, now, 9).find((s) => s.lord === houseLord);
    if (match) {
      return windowBetween(
        new Date(match.startsAt),
        new Date(match.endsAt),
        now,
        "a stretch the running cycle favours for this matter."
      );
    }
  }
  return null;
}

export function vedicReading(
  sidereal: BirthChartResult,
  birthUtc: Date,
  topic: Topic,
  now: Date
): SystemReading {
  const [primary, secondary] = topic.houses;

  // No birth time means no lagna and no houses. The Moon also moves about half a
  // degree an hour, so even the nakshatra is approximate at midday; say so rather
  // than presenting a lagna that was never cast.
  if (sidereal.houses.length !== 12 || !sidereal.ascendantSign) {
    const moon = sidereal.planets.find((p) => p.planet === "Moon")!;
    const nakshatra = moon.nakshatra ?? "unknown";
    const moonDignity = dignityOf("Moon", moon.sign);
    return {
      system: "vedic",
      systemLabel: "Vedic",
      topic: topic.id,
      topicLabel: topic.label,
      headline: `${moon.sign} Moon · ${nakshatra} · no lagna`,
      summary: `No birth time, so there is no lagna and no house reading. This is the sidereal chart by date alone: the Moon at midday, its nakshatra, and the Sun.`,
      verdict: composeVerdict({
        topicId: topic.id,
        lean: moonDignity === "debilitated" ? "challenging" : moonDignity === "neutral" ? "mixed" : "supportive",
        confidence: "low",
        window: null,
        honesty:
          "No birth time on this profile, so no lagna, no houses and no period can be cast, and no date is given. This answer is read from the Moon's sign alone.",
      }),
      sections: vedicNoTimeSections(sidereal, topic),
      evidence: [
        `Moon: ${moon.sign} ${moon.degreeInSign}° in ${nakshatra} (at midday)`,
        `Ayanamsa: ${sidereal.ayanamsaDegrees ?? 0}° (Lahiri)`,
        `Sun: ${sidereal.sunSign}`,
        "No birth time: lagna and houses not cast",
      ],
      disclaimer: DISCLAIMER,
      source: "computed",
    };
  }

  const lagna = sidereal.ascendantSign;
  const primarySign = houseSign(sidereal, primary);
  const moon = sidereal.planets.find((p) => p.planet === "Moon")!;
  const nakshatra = moon.nakshatra ?? "unknown";
  const dasha = currentDasha(moon.longitude, birthUtc, now);
  const [planetA] = topic.planets;
  const lordPos = sidereal.planets.find((p) => p.planet === planetA);

  const evidence = [
    `Lagna (sidereal ascendant): ${lagna}${sidereal.ascendantDegree !== null ? ` ${sidereal.ascendantDegree}°` : ""}`,
    `Moon: ${moon.sign} ${moon.degreeInSign}° in ${nakshatra}`,
    `Ayanamsa: ${sidereal.ayanamsaDegrees ?? 0}° (Lahiri)`,
    `${ordinal(primary)} house from lagna: ${primarySign}`,
    `${planetA}: ${lordPos ? `${lordPos.sign} ${lordPos.degreeInSign}° in the ${wordOrdinal(lordPos.house ?? 1)} house` : "not placed"}`,
    `Mahadasha: ${dasha.lord}, ${dasha.elapsedYears} of ${dasha.years} years elapsed`,
  ];

  const sections = vedicSections(sidereal, birthUtc, topic, now, { primary, secondary });

  const houseLordName = RULERS[primarySign];
  const houseLordPos = sidereal.planets.find((p) => p.planet === houseLordName) ?? null;
  const ascIdx = SIGNS.indexOf(lagna);
  const houseLordHouse = houseLordPos && ascIdx >= 0 ? ((SIGNS.indexOf(houseLordPos.sign) - ascIdx + 12) % 12) + 1 : null;

  // The lean, from the lord of the house that rules the matter and from who is
  // actually running the period right now: a sub-period handed to the matter's own
  // lord is the strongest classical signal a dasha chart gives.
  const lordDignity = houseLordPos ? dignityOf(houseLordName, houseLordPos.sign) : "neutral";
  let score = houseScore(houseLordHouse, lordDignity);
  const sub = antardashaOf(dasha, now);
  const subPos = sidereal.planets.find((p) => p.planet === sub.lord) ?? null;
  if (sub.lord === houseLordName) score += 2;
  if (dasha.lord === houseLordName) score += 1;
  // Sade Sati's peak is Saturn over the natal Moon, the classical strain on the Moon's
  // matters, so it counts against the matter rather than being mentioned and ignored.
  const sadeSati = sadeSatiNow(sidereal, now);
  if (sadeSati?.phase === "peak") score -= 1;
  if (subPos?.house) score += [1, 2, 4, 5, 7, 9, 10, 11].includes(subPos.house) ? 1 : [6, 8, 12].includes(subPos.house) ? -1 : 0;

  // Two real windows can open this matter: the stretch the cycle hands to the planet
  // that carries it, and the weeks around a benefic passage over the cusp that rules it.
  // The reader gets whichever comes first, because that is the one he can act on.
  const cycleWindow = matterWindow(sidereal, birthUtc, now, houseLordName);
  const beneficWindow = (() => {
    const hit = beneficHits(sidereal, topic, now, 24).find(
      (h) => h.target === `${wordOrdinal(primary)} house cusp` && h.tone === "supportive"
    );
    return hit
      ? windowAround(new Date(hit.when), 10, "a benefic passage over the point that rules this matter.")
      : null;
  })();
  const window = [cycleWindow, beneficWindow]
    .filter((w): w is VerdictWindow => Boolean(w))
    .sort((a, b) => a.from.localeCompare(b.from))[0] ?? null;
  const verdict = composeVerdict({
    topicId: topic.id,
    lean: leanFromScore(score),
    confidence: Math.abs(score) >= 3 ? "moderate" : "low",
    window,
  });

  return {
    system: "vedic",
    systemLabel: "Vedic",
    topic: topic.id,
    topicLabel: topic.label,
    headline: `${lagna} lagna · ${nakshatra} Moon · ${dasha.lord} dasha`,
    summary: `Sidereal reading: lagna ${lagna}, the ${ordinal(primary)} house in ${primarySign}, Moon in ${nakshatra}, and a ${dasha.lord} mahadasha running now.`,
    verdict,
    stance: lordStance(houseLordName, houseLordHouse, houseLordPos?.sign ?? null) ?? undefined,
    answer: `For ${topic.label.toLowerCase()} your sidereal chart gives a ${lagna} lagna with the ${ordinal(primary)} house in ${primarySign}, carried by ${houseLordName}. The running period is ${dasha.lord} until ${plainDate(dasha.endsAt)}, so the matter moves with the dasha rather than with effort alone.`,
    timeline: dashaSequence(moon.longitude, birthUtc, now, 2).map((p) => ({
      date: new Date(p.startsAt).toISOString().slice(0, 10),
      what: `${p.lord} mahadasha ${new Date(p.startsAt) <= now ? "began" : "begins"}`,
    })),
    sections,
    evidence,
    disclaimer: DISCLAIMER,
    source: "computed",
  };
}

// ---------------------------------------------------------------------------
// Tarot: a real draw, interpreted against the chart
// ---------------------------------------------------------------------------

import { cardViews, drawTarotCards } from "@/lib/tarot/deck";
import type { DrawnTarotCard } from "@/lib/tarot/deck";

const SUIT_PLANET: Record<Topic["tarot"], string> = {
  cups: "Moon",
  wands: "Mars",
  pentacles: "Venus",
  swords: "Mercury",
  major: "Sun",
};

export function tarotReading(
  chart: BirthChartResult,
  topic: Topic,
  cards: DrawnTarotCard[] = drawTarotCards("three_card")
): SystemReading {
  const guide = SUIT_PLANET[topic.tarot];
  const guidePos = chart.planets.find((p) => p.planet === guide);
  const positions: Array<"Past" | "Present" | "Guidance"> = ["Past", "Present", "Guidance"];

  const sections = tarotSections(chart, topic, cards);

  const upright = cards.filter((c) => !c.reversed).length;
  const summary = `Three cards drawn for ${topic.label.toLowerCase()}: ${cards
    .map((c) => `${c.name}${c.reversed ? " reversed" : ""}`)
    .join(", ")}. ${upright} of 3 landed upright, and the reading is tied to ${guide} in ${guidePos?.sign ?? "your chart"}.`;

  const uprightCount = cards.filter((c) => !c.reversed).length;
  return {
    system: "tarot",
    systemLabel: "Tarot",
    topic: topic.id,
    topicLabel: topic.label,
    headline: cards[1] ? `${cards[1].name}${cards[1].reversed ? " reversed" : ""} at the centre` : "A three-card draw",
    summary,
    stance: { lean: uprightCount >= 2 ? "supportive" : uprightCount === 1 ? "mixed" : "challenging", why: `${uprightCount} of 3 cards upright (a weak signal: tarot is not a scoring system)` },
    answer: `Three cards drawn for ${topic.label.toLowerCase()}: ${cards.map((c) => `${c.name}${c.reversed ? " reversed" : ""}`).join(", ")}. ${uprightCount} of 3 landed upright, and the guidance card is ${cards[2]?.name ?? "not drawn"}.`,
    verdict: composeVerdict({
      topicId: topic.id,
      lean: uprightCount >= 2 ? "supportive" : uprightCount === 1 ? "mixed" : "challenging",
      confidence: "low",
      window: null,
      honesty:
        "A tarot draw gives no date, and one draw cannot be checked against another: ask again and the cards change. Read this as a prompt for thinking about the question.",
    }),
    sections,
    cards: cardViews(cards),
    evidence: [
      ...cards.map((c) => `${c.position}: ${c.name}${c.reversed ? " (reversed)" : ""}`),
      `${guide}: ${guidePos ? `${guidePos.sign} ${guidePos.degreeInSign}° in the ${wordOrdinal(guidePos.house ?? 1)} house` : "not placed"}`,
      `Draw: three cards from 78, one per position`,
    ],
    disclaimer: DISCLAIMER,
    source: "computed",
  };
}

// ---------------------------------------------------------------------------
// Numerology: life path, personal year, topic number
// ---------------------------------------------------------------------------

export function numerologyReading(birthDate: string, topic: Topic, now: Date, name?: string | null): SystemReading {
  const path = lifePath(birthDate);
  const year = personalYear(birthDate, now.getUTCFullYear());
  const topicNumber = reduce(topic.number + year);
  const month = personalMonthWindow(birthDate, topic.id, now);

  return {
    system: "numerology",
    systemLabel: "Numerology",
    topic: topic.id,
    topicLabel: topic.label,
    headline: `Life path ${path} · personal year ${year}`,
    summary: `Your birth date reduces to a life path of ${path}, and ${now.getUTCFullYear()} is a personal year of ${year}. For ${topic.label.toLowerCase()}, the combined number is ${topicNumber}.`,
    verdict: composeVerdict({
      topicId: topic.id,
      lean: personalYearLean(topic.id, year),
      confidence: "low",
      window: month ? { from: month.from, to: month.to, label: month.label } : null,
    }),
    answer: `Your life path is ${path} and ${now.getUTCFullYear()} is a personal year of ${year} for you, so ${topic.label.toLowerCase()} combines to ${topicNumber} this year. That is the number to read: it is the note the matter carries until the year turns.`,
    sections: numerologySections(birthDate, topic, now, name),
    evidence: [
      `Life path ${path} from ${birthDate}`,
      `Personal year ${year} for ${now.getUTCFullYear()}`,
      `Matter number ${topic.number}, combined ${topicNumber}`,
    ],
    disclaimer: DISCLAIMER,
    source: "computed",
  };
}
