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

export type SystemId = "western" | "vedic" | "tarot" | "numerology";

export interface SystemInfo {
  id: SystemId;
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
];

export interface ReadingSection {
  title: string;
  body: string;
}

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
      sections: [
        {
          title: "What a date alone can say",
          body: `Your Sun is in ${sunSign}${sunPos ? ` at ${sunPos.degreeInSign}°` : ""} and your Moon is in ${moonSign}${moonPos ? ` at ${moonPos.degreeInSign}°, read at midday` : ""}. For ${topic.label.toLowerCase()} that means the matter runs on ${SIGN_READING[sunSign].core}, with ${moonSign} underneath: ${SIGN_READING[moonSign].inMatter}.`,
        },
        {
          title: `The planets that rule this matter`,
          body: `${planetA} sits in ${signOf(chart, planetA)} and ${planetB} in ${signOf(chart, planetB)}. Read by sign only, ${planetA} says the answer arrives through ${SIGN_READING[signOf(chart, planetA)].inMatter}, and ${planetB} adds ${SIGN_READING[signOf(chart, planetB)].inMatter}.`,
        },
        {
          title: "What is missing",
          body: `Houses, the ascendant and anything about timing need a birth time to within a couple of hours. Without it, this reading can tell you the tone of the matter but not which area of life carries it.`,
        },
      ],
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

  const sections: ReadingSection[] = [
    {
      title: `The ${wordOrdinal(primary)} house`,
      body: `For ${topic.label.toLowerCase()}, your chart starts at the ${wordOrdinal(primary)} house, which begins in ${primarySign}. That means this area of your life runs the way ${primarySign} runs: ${SIGN_READING[primarySign].core}. In practice, ${SIGN_READING[primarySign].inMatter}.`,
    },
    {
      title: `${planetA} and ${planetB}`,
      body: `${planetA}, which rules this matter for you, sits in ${degreeText(chart, planetA)}. ${PLANET_FUNCTION[planetA]} is therefore filtered through ${signOf(chart, planetA)}: ${SIGN_READING[signOf(chart, planetA)].inMatter}. ${planetB} adds a second note from ${signOf(chart, planetB)}: ${SIGN_READING[signOf(chart, planetB)].inMatter}.`,
    },
    {
      title: `The ruler, ${ruler}`,
      body: `${primarySign} is ruled by ${ruler}, and in your chart ${ruler} is in ${degreeText(chart, ruler)}. That placement is where the matter actually gets decided, rather than in the house itself: ${SIGN_READING[signOf(chart, ruler)].inMatter}.`,
    },
  ];

  if (relevantAspect) {
    const tone =
      relevantAspect.tone === "supportive"
        ? `an opening: what you put in during this transit tends to come back`
        : relevantAspect.tone === "testing"
          ? `friction: the same question is being pressed until you answer it plainly`
          : `concentration: this matter is louder than usual right now`;
    sections.push({
      title: "Right now",
      body: `Transiting ${relevantAspect.transitPlanet} is ${relevantAspect.aspect.toLowerCase()} your natal ${relevantAspect.natalPoint} within ${relevantAspect.orb}°, which is ${tone}. Transiting ${transits[0].planet} is in ${transits[0].sign}, so the general weather for the next few weeks leans ${SIGN_READING[transits[0].sign].core}.`,
    });
  }

  const headline = `${primarySign} ${ordinal(primary)} house, ${ruler} in ${signOf(chart, ruler)}`;
  const summary = `Read in the tropical zodiac, ${topic.label.toLowerCase()} for you turns on the ${ordinal(primary)} house in ${primarySign} and its ruler ${ruler}, which sits in ${signOf(chart, ruler)}. ${SIGN_READING[primarySign].inMatter[0].toUpperCase()}${SIGN_READING[primarySign].inMatter.slice(1)}.`;

  return {
    system: "western",
    systemLabel: "Western",
    topic: topic.id,
    topicLabel: topic.label,
    headline,
    summary,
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
      sections: [
        {
          title: "Why there is no lagna",
          body: `The lagna is the rising degree, and it moves through a whole sign in about two hours. Without a birth time any lagna would be a guess, and a guessed lagna moves every house in the reading. So this reading stops at the Moon.`,
        },
        {
          title: `Moon in ${moon.sign}, ${nakshatra}`,
          body: `At midday your sidereal Moon is at ${moon.sign} ${moon.degreeInSign}°, in ${nakshatra}. The Moon travels roughly half a degree an hour, so the nakshatra holds for a few hours either side of that, and the exact pada is unknown. In nakshatra terms, the grain of ${topic.label.toLowerCase()} for you is set by ${nakshatra} rather than by a house.`,
        },
        {
          title: "What to add",
          body: `A birth time, even an approximate one from a family member or a birth certificate, turns this into a full Vedic reading with a lagna, twelve houses and an exact dasha start.`,
        },
      ],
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

  const sections: ReadingSection[] = [
    {
      title: "Your lagna and the matter",
      body: `In the sidereal zodiac your lagna is ${lagna}, and from there the ${wordOrdinal(primary)} house, which rules ${topic.label.toLowerCase()}, falls in ${primarySign}. A ${lagna} lagna handles this kind of question the way ${lagna} does: ${SIGN_READING[lagna].core}. The house itself answers in ${primarySign} terms: ${SIGN_READING[primarySign].inMatter}.`,
    },
    {
      title: `Nakshatra: ${nakshatra}`,
      body: `Your Moon sits in ${nakshatra}, at ${moon.sign} ${moon.degreeInSign}°, which is the lunar mansion Vedic reading uses for the emotional grain of a chart. The Moon here is what makes the question feel the way it feels to you rather than how it looks from outside, and in the ${wordOrdinal(secondary)} house context it points to ${SIGN_READING[houseSign(sidereal, secondary)].inMatter}.`,
    },
    {
      title: `Dasha: ${dasha.lord}`,
      body: `By the Vimshottari cycle you are in a ${dasha.lord} mahadasha, ${dasha.elapsedYears} years into a ${dasha.years} year period that runs to ${new Date(dasha.endsAt).toISOString().slice(0, 10)}. ${PLANET_FUNCTION[dasha.lord] ?? "this planet"} is the theme the whole period is organised around, so ${topic.label.toLowerCase()} questions tend to be decided through that lens until the period turns.`,
    },
    {
      title: `${planetA} in the sidereal chart`,
      body: lordPos
        ? `${planetA} sits in ${lordPos.sign} ${lordPos.degreeInSign}° in your ${wordOrdinal(lordPos.house ?? 1)} house${lordPos.retrograde ? ", retrograde" : ""}${lordPos.nakshatra ? `, in ${lordPos.nakshatra}` : ""}. That is the working planet for this question: it says the answer arrives through ${SIGN_READING[lordPos.sign].inMatter}.`
        : `${planetA} is not placed in this chart.`,
    },
  ];

  return {
    system: "vedic",
    systemLabel: "Vedic",
    topic: topic.id,
    topicLabel: topic.label,
    headline: `${lagna} lagna · ${nakshatra} Moon · ${dasha.lord} dasha`,
    summary: `Sidereal reading: lagna ${lagna}, the ${ordinal(primary)} house in ${primarySign}, Moon in ${nakshatra}, and a ${dasha.lord} mahadasha running now.`,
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

  const sections: ReadingSection[] = cards.slice(0, 3).map((card, index) => {
    const meaning = card.reversed ? card.reversedMeaning : card.uprightMeaning;
    const stage = positions[index] ?? "Guidance";
    const tie =
      stage === "Past"
        ? `Read backwards, this is the pattern already in motion: ${meaning.toLowerCase()}`
        : stage === "Present"
          ? `Read as the present, this is what is actually on the table: ${meaning.toLowerCase()}`
          : `Read as guidance, this is the move that fits: ${meaning.toLowerCase()}`;
    return {
      title: `${stage}: ${card.name}${card.reversed ? " (reversed)" : ""}`,
      body: `${tie} For ${topic.label.toLowerCase()} this lands against your ${guide} in ${guidePos ? `${guidePos.sign} ${guidePos.degreeInSign}°` : "chart"}, which governs ${PLANET_FUNCTION[guide]} here. ${card.keywords.join(", ")}.`,
    };
  });

  const upright = cards.filter((c) => !c.reversed).length;
  const summary = `Three cards drawn for ${topic.label.toLowerCase()}: ${cards
    .map((c) => `${c.name}${c.reversed ? " reversed" : ""}`)
    .join(", ")}. ${upright} of 3 landed upright, and the reading is tied to ${guide} in ${guidePos?.sign ?? "your chart"}.`;

  return {
    system: "tarot",
    systemLabel: "Tarot",
    topic: topic.id,
    topicLabel: topic.label,
    headline: cards[1] ? `${cards[1].name}${cards[1].reversed ? " reversed" : ""} at the centre` : "A three-card draw",
    summary,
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

const NUMBER_MEANING: Record<number, { core: string; inMatter: string }> = {
  1: { core: "starting things and standing alone", inMatter: "the matter moves when you act first and ask later" },
  2: { core: "pairing, patience and diplomacy", inMatter: "it resolves through the other person, not around them" },
  3: { core: "expression, speech and visibility", inMatter: "saying it out loud changes what happens" },
  4: { core: "structure, routine and repair", inMatter: "the boring consistent thing is the fix" },
  5: { core: "change, movement and appetite", inMatter: "staying still is what makes it hurt; movement resolves it" },
  6: { core: "care, duty and the home", inMatter: "someone else's need is part of the answer" },
  7: { core: "study, solitude and analysis", inMatter: "understanding it properly matters more than deciding fast" },
  8: { core: "power, money and consequences", inMatter: "the outcome is tied to what you are willing to own" },
  9: { core: "completion, release and service", inMatter: "the way through is finishing something rather than starting" },
  11: { core: "intuition and exposure", inMatter: "the answer comes as a hunch you keep dismissing" },
  22: { core: "building at scale", inMatter: "it wants a structure, not a feeling" },
  33: { core: "teaching and care at scale", inMatter: "it resolves by helping someone through the same thing" },
};

export function numerologyReading(birthDate: string, topic: Topic, now: Date): SystemReading {
  const path = lifePath(birthDate);
  const year = personalYear(birthDate, now.getUTCFullYear());
  const topicNumber = reduce(topic.number + year);
  const pathMeaning = NUMBER_MEANING[path] ?? NUMBER_MEANING[9];
  const yearMeaning = NUMBER_MEANING[year] ?? NUMBER_MEANING[9];
  const topicMeaning = NUMBER_MEANING[topicNumber] ?? NUMBER_MEANING[9];

  return {
    system: "numerology",
    systemLabel: "Numerology",
    topic: topic.id,
    topicLabel: topic.label,
    headline: `Life path ${path} · personal year ${year}`,
    summary: `Your birth date reduces to a life path of ${path}, and ${now.getUTCFullYear()} is a personal year of ${year}. For ${topic.label.toLowerCase()}, the combined number is ${topicNumber}.`,
    sections: [
      {
        title: `Life path ${path}`,
        body: `Every digit of ${birthDate} adds to ${path}. That number describes the way you do things generally: ${pathMeaning.core}. For ${topic.label.toLowerCase()} it means ${pathMeaning.inMatter}.`,
      },
      {
        title: `Personal year ${year}`,
        body: `${now.getUTCFullYear()} is a ${year} year for you, counted from your birth day and month. A ${year} year is about ${yearMeaning.core}, so the question of ${topic.label.toLowerCase()} is being asked inside that weather: ${yearMeaning.inMatter}.`,
      },
      {
        title: `${topic.label} this year: ${topicNumber}`,
        body: `Your personal year ${year} combined with the number of this matter (${topic.number}) gives ${topicNumber}. That is the specific note for ${topic.label.toLowerCase()} right now: ${topicMeaning.inMatter}.`,
      },
    ],
    evidence: [
      `Life path ${path} from ${birthDate}`,
      `Personal year ${year} for ${now.getUTCFullYear()}`,
      `Matter number ${topic.number}, combined ${topicNumber}`,
    ],
    disclaimer: DISCLAIMER,
    source: "computed",
  };
}
