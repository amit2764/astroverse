import type { BirthChartResult } from "@/lib/astrology/types";
import { HOUSE_THEMES } from "@/lib/astrology/daily";

import type { ReadingSection, Stance } from "./lore";
import { TOPICS, SYSTEMS, getTopic } from "./catalog";
import type { TopicId, Topic, SystemId, SystemReading } from "./catalog";
/** The Sun and the Moon take an article; the other planets do not. */
/** Capitalise the first letter of a word that starts a headline. */
const upFirst = (word: string): string => `${word.charAt(0).toUpperCase()}${word.slice(1)}`;

const withArticle = (name: string): string => (/^(sun|moon)$/i.test(name) ? `the ${name}` : name);

export * from "./catalog";
import { DASHA_YEAR_DAYS, lordStance, dashaSequence, antardashaOf, antardashaSeries, dignityOf, dateText } from "./lore";
import { vedicPartner, westernPartner } from "./whom";
import { transitHits } from "@/lib/astrology/timing";
import * as Astronomy from "astronomy-engine";
import { composeVerdict, houseScore, leanFromScore, plainDate, windowAround, windowBetween, stakeOf, plainRange, type VerdictWindow } from "./verdict";
export type { ReadingSection };
import { westernNoTimeSections, westernSections } from "./content-western";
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

  // The window is the next time a slow planet reaches one of the three points the
  // question turns on: the cusp of the seventh, Venus itself, or the ruler of the
  // seventh. Jupiter first, because a Jupiter passage is the classical opening; Venus
  // next; and the outer planets only if neither lands inside three years. That is why a
  // chart-based method never has to say it gives no date.
  const venusPos = chart.planets.find((p) => p.planet === "Venus");
  const rulerPos2 = chart.planets.find((p) => p.planet === ruler);
  const windowTargets: Array<{ name: string; longitude: number }> = [
    { name: `${ordinal(primary)} house cusp`, longitude: chart.houses[primary - 1] },
    ...(venusPos ? [{ name: "natal Venus", longitude: venusPos.longitude }] : []),
    ...(rulerPos2 ? [{ name: `${ruler}, the ruler of that house`, longitude: rulerPos2.longitude }] : []),
  ];
  const innerHits = transitHits(windowTargets, date, 36, INNER_WINDOW_BODIES);
  const allHits = innerHits.length ? innerHits : transitHits(windowTargets, date, 60, OUTER_WINDOW_BODIES);
  const hit = allHits.find((h) => h.planet === "Jupiter") ?? allHits[0] ?? null;
  const hitWindow = hit ? windowAround(hit.when, 5, `${hit.planet} ${aspectVerb(hit.aspect)} your ${hit.target}.`) : null;
  // The body argues the opening only. The factor behind the lean is the Why line's job,
  // so the house, its ruler and the transit are said once, there, and not again here.
  // What it means for the decision, not a description of the reading. His 07:06 brief quoted
  // the old sentence as the filler to remove.
  const westernTakeaway = hit
    ? `The caution lifts for that stretch and comes back after it, so the decision is worth making inside those weeks rather than waiting for a better one.`
    : `Nothing changes this on its own inside five years, so waiting for a better moment will not produce one; the decision has to be made on the information you already have.`;
  const verdict = composeVerdict({
    topicId: topic.id,
    lean: leanFromScore(score),
    confidence: Math.abs(score) >= 3 ? "moderate" : "low",
    window: hitWindow,
    headline: `${primarySign} for ${topic.label.toLowerCase()} - ${ruler} sets the pace.`,
    takeaway: westernTakeaway,
    partner: PARTNER_TOPICS.includes(topic.id) ? westernPartner(chart) : null,
    // The house is in the basis; this says where to look in the world, not which house it is.
    watch: `Watch ${HOUSE_THEMES[(rulerHouse ?? 1) - 1]}: ${ruler} sits in your ${ordinal(rulerHouse ?? 1)} house, so that is where this moves first.`,
    step: hitWindow
      ? `Settle whatever is still unresolved before ${plainDate(hitWindow.from)}, so that stretch is not spent on it.`
      : null,
    basis: `Your ${ordinal(primary)} house falls in ${primarySign} and its ruler ${ruler} sits in the ${ordinal(rulerHouse ?? 1)} in ${signOf(chart, ruler)}${relevantAspect ? `, with transiting ${relevantAspect.transitPlanet} ${aspectWord(relevantAspect.aspect)} your natal ${relevantAspect.natalPoint} today` : ""}.`,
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
    // Meaning first: what it means for the question, then what decides it. The house number,
    // the sign and the ruling planet stay in the basis behind Explore why.
    answer: `${SIGN_READING[primarySign].inMatter[0].toUpperCase()}${SIGN_READING[primarySign].inMatter.slice(1)}. ${ruler} is what decides this for you, so the matter moves when ${ruler}'s condition is met rather than when you push harder.`,
    timeline: hit
      ? [{ date: dateText2(hit.when), what: `Transiting ${hit.planet} ${aspectWord(hit.aspect)} your ${hit.target}` }]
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
/** Questions whose answer includes a partner, so the chart is read for one. */
const PARTNER_TOPICS: TopicId[] = ["marriage", "relationships"];

/** Jupiter and Saturn: the two slow planets the classical texts read a dasha opening with. */
const SLOW_MARRIAGE_BODIES = [
  { name: "Jupiter", body: Astronomy.Body.Jupiter },
  { name: "Saturn", body: Astronomy.Body.Saturn },
];

/** Jupiter and Venus: the two planets whose passage the Western tradition reads as the opening. */
const INNER_WINDOW_BODIES = [
  { name: "Jupiter", body: Astronomy.Body.Jupiter },
  { name: "Venus", body: Astronomy.Body.Venus },
];

/** The outer planets, used only when neither Jupiter nor Venus lands inside three years. */
const OUTER_WINDOW_BODIES = [
  { name: "Uranus", body: Astronomy.Body.Uranus },
  { name: "Neptune", body: Astronomy.Body.Neptune },
  { name: "Pluto", body: Astronomy.Body.Pluto },
];

/** The aspect as a verb, so a label reads "Jupiter conjunct your seventh house cusp". */
const ASPECT_WORD: Record<string, string> = {
  Conjunction: "conjunct",
  Sextile: "sextile",
  Square: "square",
  Trine: "trine",
  Opposition: "opposite",
};

function aspectWord(aspect: string): string {
  return ASPECT_WORD[aspect] ?? aspect.toLowerCase();
}

/** The same aspect as a finite verb, for a line that reads as a sentence on the face. */
const ASPECT_VERB: Record<string, string> = {
  conjunct: "conjoins",
  sextile: "sextiles",
  square: "squares",
  trine: "trines",
  opposite: "opposes",
};

function aspectVerb(aspect: string): string {
  const word = aspectWord(aspect);
  return ASPECT_VERB[word] ?? `${word}s`;
}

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
        `the ${match.lord} sub-period inside the ${maha.lord} mahadasha, which is the stretch this cycle gives the matter`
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
  // The window is named for what it is. A dasha is a stretch of years; the moment inside
  // it is a slow transit over the seventh cusp, the ascendant or the Moon, which is what
  // the classical texts call the opening rather than the whole period.
  const ayanamsa = sidereal.ayanamsaDegrees ?? 0;
  const toTropical = (longitude: number) => (((longitude + ayanamsa) % 360) + 360) % 360;
  const slowPoints: Array<{ name: string; longitude: number }> = [
    { name: `${wordOrdinal(primary)} house cusp`, longitude: toTropical(sidereal.houses[primary - 1]) },
    { name: "ascendant", longitude: toTropical(sidereal.houses[0]) },
    { name: "Moon", longitude: toTropical(moon.longitude) },
  ];
  const slowHit = transitHits(slowPoints, now, 24, SLOW_MARRIAGE_BODIES)[0] ?? null;
  const periodLabel = `${dasha.lord} mahadasha and its ${sub.lord} sub-period`;
  const transitWindow = slowHit
    ? windowAround(
        slowHit.when,
        10,
        `${slowHit.planet} ${aspectWord(slowHit.aspect)} your ${slowHit.target}, inside the ${periodLabel}.`
      )
    : null;
  const cycleWindow = matterWindow(sidereal, birthUtc, now, houseLordName);
  const beneficWindow = (() => {
    const hit = beneficHits(sidereal, topic, now, 24).find(
      (h) => h.target === `${wordOrdinal(primary)} house cusp` && h.tone === "supportive"
    );
    return hit
      ? windowAround(new Date(hit.when), 10, `${hit.planet} ${aspectVerb(hit.aspect)} your ${wordOrdinal(primary)} house cusp, inside the ${periodLabel}.`)
      : null;
  })();
  const window = [transitWindow, beneficWindow, cycleWindow]
    .filter((w): w is VerdictWindow => Boolean(w))
    .sort((a, b) => a.from.localeCompare(b.from))[0] ?? null;
  const partner = PARTNER_TOPICS.includes(topic.id) ? vedicPartner(sidereal) : null;
  // The paragraph under the verdict is this chart's own argument, so the Vedic tab and
  // the Western tab cannot print the same one: this one is built from the dasha that is
  // running and the passage that lands inside it.
  // Two sentences about the decision: the slow cycle you are in, and what to do with it.
  const vedicTakeaway = [
    `The slow cycle you are in carries this until ${plainDate(dasha.endsAt)}, so it will not settle by itself.`,
    window
      ? `Make the decision inside that stretch rather than waiting on the cycle, because the period carries the matter rather than settling it.`
      : `Nothing inside the next two years opens it, so the decision itself is the thing to work on.`,
  ].join(" ");
  const verdict = composeVerdict({
    topicId: topic.id,
    lean: leanFromScore(score),
    confidence: Math.abs(score) >= 3 ? "moderate" : "low",
    window,
    headline: `${primarySign} for ${topic.label.toLowerCase()} - ${houseLordName} holds the period.`,
    takeaway: vedicTakeaway,
    partner,
    watch: `Watch ${HOUSE_THEMES[(houseLordHouse ?? 1) - 1]}: ${houseLordName} sits in your ${wordOrdinal(houseLordHouse ?? 1)} house, so that is where this moves first.`,
    step: window
      ? `Settle whatever is still unresolved before ${plainDate(window.from)}, so that stretch is not spent on it.`
      : null,
    basis: `Your ${wordOrdinal(primary)} house falls in ${primarySign} and its lord ${houseLordName} sits in the ${wordOrdinal(houseLordHouse ?? 1)}${sub.lord === houseLordName ? `, and the running sub-period is ${sub.lord}'s own` : `, while the sub-period belongs to ${sub.lord}`}${sadeSati?.phase === "peak" ? ", with Saturn transiting your natal Moon" : ""}.`,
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
    // The period is named by what it does, not by the word for it: it runs until a date, and
    // it moves the matter on its own schedule. The lagna and house numbers sit in the basis.
    answer: `${SIGN_READING[primarySign].inMatter[0].toUpperCase()}${SIGN_READING[primarySign].inMatter.slice(1)}. The slow cycle you are in runs until ${plainDate(dasha.endsAt)}, so this moves on its own schedule rather than with effort alone.`,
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

/** A card that landed upside down, said the way a person would say it. */
function wayUp(reversed: boolean): string {
  return reversed ? "upside down" : "the right way up";
}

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
    headline: cards[1] ? `${cards[1].name} at the centre, ${wayUp(cards[1].reversed)}` : "A three-card draw",
    summary,
    stance: { lean: uprightCount >= 2 ? "supportive" : uprightCount === 1 ? "mixed" : "challenging", why: `${uprightCount} of 3 cards upright (a weak signal: tarot is not a scoring system)` },
    answer: `Three cards drawn for ${topic.label.toLowerCase()}: ${cards.map((c) => `${c.name}, ${wayUp(c.reversed)}`).join("; ")}. ${uprightCount === 3 ? "All three landed the right way up" : uprightCount === 0 ? "All three landed upside down" : `${uprightCount} of the three landed the right way up`}, and the guidance card is ${cards[2]?.name ?? "not drawn"}.`,
    verdict: composeVerdict({
      topicId: topic.id,
      lean: uprightCount >= 2 ? "supportive" : uprightCount === 1 ? "mixed" : "challenging",
      confidence: "low",
      window: null,
      headline: `${cards[1]?.name ?? "The draw"} - a prompt, not a forecast.`,
      takeaway: `${cards[0] ? `Behind it sits ${cards[0].name}, ${wayUp(cards[0].reversed)}` : "The past position is empty"}${cards[2] ? `, and the guidance card is ${cards[2].name}, ${wayUp(cards[2].reversed)}` : ""}. ${cards[1] ? `Read as what is actually on the table, it means ${(cards[1].reversed ? cards[1].reversedMeaning : cards[1].uprightMeaning).toLowerCase().replace(/\.$/, "")}` : "Nothing sits in the present position"}.`,
      step: cards[0]
        ? `${cards[0].name} is the pattern already in motion; name it out loud before you act on the guidance card.`
        : null,
      watch: cards[2]
        ? `The guidance card is ${cards[2].name}, ${wayUp(cards[2].reversed)}: ${(cards[2].reversed ? cards[2].reversedMeaning : cards[2].uprightMeaning).toLowerCase()}`
        : null,
      honesty:
        "A tarot draw gives no date, and one draw cannot be checked against another: ask again and the cards change. Read this as a prompt for thinking about the question.",
      timingClue: "Tarot gives no date; it describes the moment, not a month.",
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

/** What each personal-year number means, in the plain words the card's headline uses. */
const PERSONAL_YEAR_PLAIN: Record<number, string> = {
  1: "beginnings",
  2: "patience",
  3: "expression",
  4: "groundwork",
  5: "movement",
  6: "home",
  7: "reflection",
  8: "effort",
  9: "endings",
  11: "intuition",
  22: "building",
  33: "care",
};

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
      // The numbers stay, the jargon goes: a "personal year" is the year you are in, and
      // the plain phrase says what that year is for before the arithmetic is named.
      headline: `${upFirst(PERSONAL_YEAR_PLAIN[year] ?? "quiet")} this year - ${topic.label.toLowerCase()} adds up to ${topicNumber}.`,
      // "Personal year" is a term of the method, not a word a reader knows: the number is
      // always given with what that year is for.
      watch: `This is a year of ${PERSONAL_YEAR_PLAIN[year] ?? "quiet change"}, and this question's own number is ${topicNumber}.`,
      step: `Decide with this year's pace rather than against it: ${PERSONAL_YEAR_PLAIN[year] ?? "quiet change"} is the note to move in.`,
      takeaway: `Your birth date reduces to a life path of ${path}, the through-line of how you work. ${now.getUTCFullYear()} is a personal year of ${year}, which means a year of ${PERSONAL_YEAR_PLAIN[year] ?? "quiet change"}. With this question's own number, the matter reads as ${topicNumber}.`,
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
