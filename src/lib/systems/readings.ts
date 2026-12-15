import type { BirthChartResult } from "@/lib/astrology/types";

export type TopicId =
  | "marriage"
  | "business"
  | "career"
  | "study"
  | "relationships"
  | "health"
  | "money"
  | "family";

export interface Topic {
  id: TopicId;
  label: string;
  question: string;
  blurb: string;
  /** Houses that govern the matter, most specific first. */
  houses: [number, number];
  /** Planets read first for this matter. */
  planets: [string, string];
  /** Tarot suit or arcana emphasis. */
  tarot: "cups" | "wands" | "pentacles" | "swords" | "major";
  /** Numerology theme number (1-9) used when reading the personal year. */
  number: number;
}

export const TOPICS: Topic[] = [
  {
    id: "marriage",
    label: "Marriage",
    question: "When and whom do I marry?",
    blurb: "The seventh house, Venus and the Moon",
    houses: [7, 2],
    planets: ["Venus", "Moon"],
    tarot: "cups",
    number: 2,
  },
  {
    id: "business",
    label: "Business",
    question: "Will my business grow?",
    blurb: "The tenth house, Saturn and Mars",
    houses: [10, 11],
    planets: ["Saturn", "Mars"],
    tarot: "pentacles",
    number: 8,
  },
  {
    id: "career",
    label: "Career",
    question: "Is this the right job for me?",
    blurb: "Work, recognition and the tenth house",
    houses: [10, 6],
    planets: ["Sun", "Saturn"],
    tarot: "wands",
    number: 1,
  },
  {
    id: "study",
    label: "Study",
    question: "Will I clear my exams?",
    blurb: "The ninth house, Mercury and Jupiter",
    houses: [9, 3],
    planets: ["Mercury", "Jupiter"],
    tarot: "swords",
    number: 7,
  },
  {
    id: "relationships",
    label: "Relationships",
    question: "Why do my relationships repeat?",
    blurb: "Love, friendship and the fifth house",
    houses: [5, 7],
    planets: ["Venus", "Moon"],
    tarot: "cups",
    number: 6,
  },
  {
    id: "health",
    label: "Health",
    question: "Where should I be careful with my health?",
    blurb: "The sixth house, Mars and Saturn",
    houses: [6, 1],
    planets: ["Mars", "Saturn"],
    tarot: "swords",
    number: 4,
  },
  {
    id: "money",
    label: "Money",
    question: "Will my money situation improve?",
    blurb: "The second house, Jupiter and Venus",
    houses: [2, 8],
    planets: ["Jupiter", "Venus"],
    tarot: "pentacles",
    number: 8,
  },
  {
    id: "family",
    label: "Family",
    question: "How do I handle things at home?",
    blurb: "The fourth house, the Moon and the Sun",
    houses: [4, 3],
    planets: ["Moon", "Sun"],
    tarot: "cups",
    number: 2,
  },
];

export function getTopic(id: string): Topic {
  return TOPICS.find((t) => t.id === id) ?? TOPICS[0];
}

export type SystemId =
  | "western"
  | "vedic"
  | "tarot"
  | "numerology"
  | "chinese"
  | "kp"
  | "jaimini"
  | "prashna"
  | "iching"
  | "runes"
  | "celtic"
  | "yesno"
  | "progressions"
  | "solarReturn"
  | "transits"
  | "chaldean";

export interface SystemInfo {
  id: SystemId;
  /** Needs a name on the profile; hidden when there is none. */
  requiresName?: boolean;
  label: string;
  tagline: string;
  detail: string;
}

export const SYSTEMS: SystemInfo[] = [
  {
    id: "western",
    label: "Western",
    tagline: "Tropical chart and today's transits",
    detail: "Your Sun, Moon and Ascendant in the tropical zodiac, read through the houses that rule this matter.",
  },
  {
    id: "vedic",
    label: "Vedic",
    tagline: "Sidereal chart, nakshatra and dasha",
    detail: "The same moment read in the sidereal zodiac, with your birth nakshatra and the planetary period you are in.",
  },
  {
    id: "progressions",
    label: "Progressions",
    tagline: "The chart moved forward, one day per year",
    detail: "Secondary progressions: one day after birth stands for one year of life, so the chart advances slowly with you.",
  },
  {
    id: "solarReturn",
    label: "Solar return",
    tagline: "The chart for the moment the Sun comes back",
    detail: "Cast for the exact instant the Sun returns to its natal degree, and read for the twelve months that follow.",
  },
  {
    id: "transits",
    label: "Transit calendar",
    tagline: "Exact dates for the next twelve months",
    detail: "Every moment in the next year when Jupiter, Saturn or Mars perfects an aspect to a point in your birth chart.",
  },
  {
    id: "chaldean",
    label: "Chaldean",
    tagline: "Name and birth numbers, letter by letter",
    detail: "Chaldean numerology, which values letters 1 to 8 and never 9. It needs your name, so it only appears when one is entered.",
    requiresName: true,
  },
  {
    id: "tarot",
    label: "Tarot",
    tagline: "A three-card draw, read against your chart",
    detail: "Cards drawn at random on the server, then read for this question using the ruler of the house that governs it.",
  },
  {
    id: "numerology",
    label: "Numerology",
    tagline: "Life path and personal year",
    detail: "Your birth date reduced to a life path number, and the personal year you are in right now.",
  },
  {
    id: "chinese",
    label: "Chinese",
    tagline: "Animal, element and the four pillars",
    detail: "The sexagenary year, the solar month, the day pillar and the hour pillar, read for this question.",
  },
  {
    id: "kp",
    label: "KP",
    tagline: "Sub-lords and ruling planets",
    detail: "Krishnamurti sub-lords for the house cusps and the planets, which is what that school reads.",
  },
  {
    id: "jaimini",
    label: "Jaimini",
    tagline: "Chara karakas and the karakamsa",
    detail: "The seven chara karakas ranked by degree, and the karakamsa sign that follows from the Atmakaraka.",
  },
  {
    id: "prashna",
    label: "Prashna",
    tagline: "Horary chart cast for this moment",
    detail: "A chart cast for the minute the question was asked, read through the house that rules it.",
  },
  {
    id: "iching",
    label: "I Ching",
    tagline: "Six cast lines and a hexagram",
    detail: "A hexagram cast with three coins per line from a real random source, with its changing lines.",
  },
  {
    id: "runes",
    label: "Runes",
    tagline: "Three Elder Futhark runes",
    detail: "Three runes drawn without repeats, past, present and future, with reversals where they exist.",
  },
  {
    id: "celtic",
    label: "Celtic cross",
    tagline: "Ten tarot cards in ten positions",
    detail: "The full ten-card spread from a 78-card deck: the matter, what crosses it, its roots, its drift and its outcome.",
  },
  {
    id: "yesno",
    label: "Yes or no",
    tagline: "One card, upright or reversed",
    detail: "A single tarot card answering yes or no by the upright and reversed rule, with its confidence stated.",
  },
];

import type { ReadingSection, Stance } from "./lore";
import { lordStance, dashaSequence } from "./lore";
export type { ReadingSection };
import { nextTransitHit, westernNoTimeSections, westernSections } from "./content-western";
import { vedicNoTimeSections, vedicSections } from "./content-vedic";
import { numerologySections, tarotSections } from "./content-tarot-numerology";

export interface SystemReading {
  system: SystemId;
  systemLabel: string;
  topic: TopicId;
  topicLabel: string;
  headline: string;
  summary: string;
  sections: ReadingSection[];
  /** The concrete computed facts the reading was built from. */
  evidence: string[];
  disclaimer: string;
  source: "computed";
  /** The answer to the question in one paragraph, at the top of the reading. */
  answer?: string;
  /** A verdict, only where the tradition actually gives one. */
  verdict?: { call: string; confidence: "low" | "moderate" | "high"; reasoning: string };
  /** The dates that matter for this question, in order. */
  timeline?: Array<{ date: string; what: string }>;
  /** Which way this method leans, only where it has a rule that gives one. */
  stance?: Stance;
}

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
    return {
      system: "western",
      systemLabel: "Western",
      topic: topic.id,
      topicLabel: topic.label,
      headline: `${sunSign} Sun · ${moonSign} Moon · no birth time`,
      summary: `There is no birth time on this profile, so the houses and the ascendant cannot be cast. This reading uses only what a birth date supports: the Sun, the Moon and the aspects between the planets. Add a time to unlock the house reading.`,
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

  const headline = `${primarySign} ${ordinal(primary)} house, ${ruler} in ${signOf(chart, ruler)}`;
  const summary = `Read in the tropical zodiac, ${topic.label.toLowerCase()} for you turns on the ${ordinal(primary)} house in ${primarySign} and its ruler ${ruler}, which sits in ${signOf(chart, ruler)}. ${SIGN_READING[primarySign].inMatter[0].toUpperCase()}${SIGN_READING[primarySign].inMatter.slice(1)}.`;

  return {
    system: "western",
    systemLabel: "Western",
    topic: topic.id,
    topicLabel: topic.label,
    headline,
    summary,
    stance: lordStance(ruler, planetLine(chart, ruler)?.house ?? null, planetLine(chart, ruler)?.sign ?? null) ?? undefined,
    answer: `For ${topic.label.toLowerCase()}, your chart puts the matter in the ${ordinal(primary)} house in ${primarySign}, ruled by ${ruler} in ${signOf(chart, ruler)}. ${SIGN_READING[primarySign].inMatter[0].toUpperCase()}${SIGN_READING[primarySign].inMatter.slice(1)}, and the deciding planet is ${ruler}, so the question moves when ${ruler}'s condition is met rather than when you push harder.`,
    timeline: (() => {
      const hit = nextTransitHit(planetLine(chart, ruler)?.longitude ?? 0, date, 18);
      return hit ? [{ date: dateText2(hit.when), what: `Transiting ${hit.planet} ${hit.aspect.toLowerCase()} your natal ${ruler}` }] : [];
    })(),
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

  let cursor = new Date(birthUtc.getTime() - elapsedAtBirth * 365.2425 * 86400000);
  let currentLord = lord;
  let currentIndex = lordIndex;
  let start = cursor;
  let span = years;

  // Walk forward until the period containing `now` is found.
  for (let i = 0; i < 12; i += 1) {
    const end = new Date(start.getTime() + span * 365.2425 * 86400000);
    if (now < end) {
      return {
        lord: currentLord,
        startsAt: start.toISOString(),
        endsAt: end.toISOString(),
        years: span,
        elapsedYears: Number(((now.getTime() - start.getTime()) / (365.2425 * 86400000)).toFixed(2)),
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
    endsAt: new Date(start.getTime() + span * 365.2425 * 86400000).toISOString(),
    years: span,
    elapsedYears: 0,
  };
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
    return {
      system: "vedic",
      systemLabel: "Vedic",
      topic: topic.id,
      topicLabel: topic.label,
      headline: `${moon.sign} Moon · ${nakshatra} · no lagna`,
      summary: `No birth time, so there is no lagna and no house reading. This is the sidereal chart by date alone: the Moon at midday, its nakshatra, and the Sun.`,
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
  return {
    system: "vedic",
    systemLabel: "Vedic",
    topic: topic.id,
    topicLabel: topic.label,
    headline: `${lagna} lagna · ${nakshatra} Moon · ${dasha.lord} dasha`,
    summary: `Sidereal reading: lagna ${lagna}, the ${ordinal(primary)} house in ${primarySign}, Moon in ${nakshatra}, and a ${dasha.lord} mahadasha running now.`,
    stance: lordStance(houseLordName, houseLordHouse, houseLordPos?.sign ?? null) ?? undefined,
    answer: `For ${topic.label.toLowerCase()} your sidereal chart gives a ${lagna} lagna with the ${ordinal(primary)} house in ${primarySign}, carried by ${houseLordName}. The running period is ${dasha.lord} until ${new Date(dasha.endsAt).toISOString().slice(0, 10)}, so the matter moves with the dasha rather than with effort alone.`,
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

import { drawTarotCards } from "@/lib/tarot/deck";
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
    verdict: {
      call: uprightCount >= 2 ? "Leaning yes" : uprightCount === 1 ? "Unclear" : "Leaning no",
      confidence: "low",
      reasoning: `${uprightCount} of the three cards landed upright, which is the only yes-or-no signal a three-card draw gives. Tarot is not a scoring system, so the confidence is deliberately low.`,
    },
    sections,
    evidence: [
      ...cards.map((c) => `${c.position}: ${c.name}${c.reversed ? " (reversed)" : ""}`),
      `${guide}: ${guidePos ? `${guidePos.sign} ${guidePos.degreeInSign}° in the ${wordOrdinal(guidePos.house ?? 1)} house` : "not placed"}`,
      `Draw made with crypto.randomInt on the server`,
    ],
    disclaimer: DISCLAIMER,
    source: "computed",
  };
}

// ---------------------------------------------------------------------------
// Numerology: life path, personal year, topic number
// ---------------------------------------------------------------------------

function reduce(n: number): number {
  while (n > 9 && n !== 11 && n !== 22 && n !== 33) {
    n = String(n)
      .split("")
      .reduce((sum, digit) => sum + Number(digit), 0);
  }
  return n;
}

export function lifePath(birthDate: string): number {
  const digits = birthDate.replace(/\D/g, "").split("").map(Number);
  return reduce(digits.reduce((a, b) => a + b, 0));
}

export function personalYear(birthDate: string, year: number): number {
  const [, month, day] = birthDate.split("-").map(Number);
  return reduce(reduce(day) + reduce(month) + reduce(year));
}

export function numerologyReading(birthDate: string, topic: Topic, now: Date, name?: string | null): SystemReading {
  const path = lifePath(birthDate);
  const year = personalYear(birthDate, now.getUTCFullYear());
  const topicNumber = reduce(topic.number + year);

  return {
    system: "numerology",
    systemLabel: "Numerology",
    topic: topic.id,
    topicLabel: topic.label,
    headline: `Life path ${path} · personal year ${year}`,
    summary: `Your birth date reduces to a life path of ${path}, and ${now.getUTCFullYear()} is a personal year of ${year}. For ${topic.label.toLowerCase()}, the combined number is ${topicNumber}.`,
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
