// The catalogue: topic names, method names and the shapes the screens need.
// It carries no computation, so the first screen can import it without pulling
// the ephemeris, the tarot deck or the content builders into the browser.

import type { ReadingSection, Stance } from "./lore";
import type { ReadingVerdict } from "./verdict";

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
    blurb: "Love, commitment and the partner you choose",
    houses: [7, 2],
    planets: ["Venus", "Moon"],
    tarot: "cups",
    number: 2,
  },
  {
    id: "business",
    label: "Business",
    question: "Will my business grow?",
    blurb: "Trade, growth and what you are building",
    houses: [10, 11],
    planets: ["Saturn", "Mars"],
    tarot: "pentacles",
    number: 8,
  },
  {
    id: "career",
    label: "Career",
    question: "Is this the right job for me?",
    blurb: "Work, recognition and where the job takes you",
    houses: [10, 6],
    planets: ["Sun", "Saturn"],
    tarot: "wands",
    number: 1,
  },
  {
    id: "study",
    label: "Study",
    question: "Will I clear my exams?",
    blurb: "Learning, exams and the results you earn",
    houses: [9, 3],
    planets: ["Mercury", "Jupiter"],
    tarot: "swords",
    number: 7,
  },
  {
    id: "relationships",
    label: "Relationships",
    question: "Why do my relationships repeat?",
    blurb: "Love, friendship and the patterns you repeat",
    houses: [5, 7],
    planets: ["Venus", "Moon"],
    tarot: "cups",
    number: 6,
  },
  {
    id: "health",
    label: "Health",
    question: "Where should I be careful with my health?",
    blurb: "Your body, your energy and where to be careful",
    houses: [6, 1],
    planets: ["Mars", "Saturn"],
    tarot: "swords",
    number: 4,
  },
  {
    id: "money",
    label: "Money",
    question: "Will my money situation improve?",
    blurb: "Earnings, savings and what you can safely commit",
    houses: [2, 8],
    planets: ["Jupiter", "Venus"],
    tarot: "pentacles",
    number: 8,
  },
  {
    id: "family",
    label: "Family",
    question: "How do I handle things at home?",
    blurb: "Home, family and the decisions that settle things",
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
    detail: "Cards drawn from the deck, then read for this question using the ruler of the house that governs it.",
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
    detail: "A hexagram cast with three coins per line, with its changing lines.",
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
  /** The answer in one technical paragraph, shown inside the collapsed basis. */
  answer?: string;
  /**
   * The answer the screen leads with: decision pill, plain headline, a two-sentence
   * takeaway and two or three things to do. Every reading carries one, built from
   * the facts that reading computed.
   */
  verdict?: ReadingVerdict;
  /** The dates that matter for this question, in order. */
  timeline?: Array<{ date: string; what: string }>;
  /** Which way this method leans, only where it has a rule that gives one. */
  stance?: Stance;
  /** The question this reading was cast to answer, where the method needs its own
   *  wording rather than the topic's open question. */
  question?: string;
  /** The cards a draw actually produced, in spread order, so the screen can show
   *  the draw rather than describe it. Only the divination methods carry these. */
  cards?: DrawnCardView[];
  /** The cards a rune cast or a hexagram produces, in draw order, for methods whose
   *  cards are not a tarot deck. Same idea, different face. */
  reveals?: RevealCard[];
}

/** One card of a non-tarot draw: the position it fills, the glyph on its face, what it
 *  is called, and the one line that says how it landed. */
export interface RevealCard {
  position: string;
  glyph: string;
  name: string;
  note: string;
}

/** One drawn card, as the screen needs it: what it is, which way up it landed and
 *  which position in the spread it fills. */
export interface DrawnCardView {
  id: string;
  name: string;
  numeral: string;
  arcana: "Major" | "Minor";
  reversed: boolean;
  position: string;
  keywords: string[];
}

export type { ReadingSection };
