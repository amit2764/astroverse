import type { BirthChartResult } from "@/lib/astrology/types";
import { moonLongitudeAt } from "@/lib/astrology/daily";
import type { Panchang } from "@/lib/astrology/panchang";
import { getTransitPositions } from "@/lib/astrology/transits";

export type Verdict = "Yes" | "Hold" | "No" | "Neutral";

export interface Decision {
  id: string;
  question: string;
  keywords: string[];
  verdict: Verdict;
  /** Three short lines, one per vote. The first is the one that decided it. */
  lines: string[];
  /** The same three lines in one string, for callers that render a paragraph. */
  reason: string;
}

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

const norm360 = (deg: number) => ((deg % 360) + 360) % 360;

/** The sign a planet owns, and the sign that exalts or debilitates it. This is
 *  the classical table, not a guess: a planet in its own or exaltation sign
 *  works from strength, in its debilitation sign it does not. */
const DIGNITY: Record<string, { own: string[]; exalt: string; debilitate: string }> = {
  Sun: { own: ["Leo"], exalt: "Aries", debilitate: "Libra" },
  Moon: { own: ["Cancer"], exalt: "Taurus", debilitate: "Scorpio" },
  Mars: { own: ["Aries", "Scorpio"], exalt: "Capricorn", debilitate: "Cancer" },
  Mercury: { own: ["Gemini", "Virgo"], exalt: "Virgo", debilitate: "Pisces" },
  Jupiter: { own: ["Sagittarius", "Pisces"], exalt: "Cancer", debilitate: "Capricorn" },
  Venus: { own: ["Taurus", "Libra"], exalt: "Pisces", debilitate: "Virgo" },
  Saturn: { own: ["Capricorn", "Aquarius"], exalt: "Libra", debilitate: "Aries" },
};

/** What each planet governs, in the words the reading uses when it has to say
 *  why a retrograde matters to the question at hand. */
const DOMAIN: Record<string, string> = {
  Mercury: "speech, trade and paperwork",
  Venus: "money, comfort and agreements",
  Mars: "effort and nerve",
  Jupiter: "money and growth",
  Saturn: "commitments and time",
  Sun: "standing and authority",
  Moon: "mood and the body",
};

const STALLS: Record<string, string> = {
  Mercury: "details get lost and papers need a second read",
  Venus: "value is hard to judge and comfort is postponed",
  Mars: "effort meets friction",
  Jupiter: "expansion stalls",
  Saturn: "commitments move slowly",
  Sun: "authority does not land",
  Moon: "the mood keeps changing",
};

/** How close to the Sun a planet has to be before the texts call it burnt. */
const COMBUSTION_ORB: Record<string, number> = {
  Mercury: 14, Venus: 10, Mars: 17, Jupiter: 11, Saturn: 15, Moon: 12,
};

/** The five classical tithi classes, in order from the first of a fortnight. */
const TITHI_CLASS = ["Nanda", "Bhadra", "Jaya", "Rikta", "Purna"];

/** Which planet rules each sign. */
const SIGN_LORD: Record<string, string> = {
  Aries: "Mars", Taurus: "Venus", Gemini: "Mercury", Cancer: "Moon",
  Leo: "Sun", Virgo: "Mercury", Libra: "Venus", Scorpio: "Mars",
  Sagittarius: "Jupiter", Capricorn: "Saturn", Aquarius: "Saturn", Pisces: "Jupiter",
};

interface Vote {
  line: string;
  weight: -1 | 0 | 1;
}

interface Question {
  id: string;
  question: string;
  keywords: string[];
  /** The houses that carry the matter, the first one being the primary. */
  houses: number[];
  /** The house whose lord is read, when it is not the primary house. */
  lordHouse?: number;
  /** The planets whose own condition is read today. */
  conditionKaraka: string[];
  /** The tithi classes that favour this matter, and the one that empties it. */
  tithiPlus: string[];
  tithiMinus: string[];
  /** The planetary hours that suit this matter, and the ones that do not. */
  horaPlus: string[];
  horaMinus: string[];
  /** What the house vote is about, in a few words, for the line. */
  matter: string;
}

const QUESTIONS: Question[] = [
  {
    id: "money",
    question: "Money in or out today?",
    keywords: ["money", "pay", "loan", "invest", "refund", "salary", "bank"],
    houses: [2, 11],
    conditionKaraka: ["Jupiter"],
    tithiPlus: ["Nanda", "Purna"],
    tithiMinus: ["Rikta"],
    horaPlus: ["Jupiter", "Venus", "Mercury"],
    horaMinus: ["Saturn", "Mars", "Sun"],
    matter: "money in",
  },
  {
    id: "sign",
    question: "Sign something today?",
    keywords: ["sign", "contract", "agreement", "paper", "document", "register"],
    houses: [3, 10],
    lordHouse: 10,
    conditionKaraka: ["Mercury"],
    tithiPlus: ["Purna", "Bhadra"],
    tithiMinus: ["Rikta"],
    horaPlus: ["Mercury", "Jupiter", "Venus"],
    horaMinus: ["Saturn", "Mars"],
    matter: "a signature",
  },
  {
    id: "message",
    question: "Send that message today?",
    keywords: ["message", "text", "reply", "email", "call", "ask", "say"],
    houses: [3],
    conditionKaraka: ["Mercury"],
    tithiPlus: ["Purna", "Bhadra"],
    tithiMinus: ["Rikta"],
    horaPlus: ["Mercury", "Jupiter", "Venus"],
    horaMinus: ["Saturn", "Mars"],
    matter: "a message",
  },
  {
    id: "travel",
    question: "Travel today?",
    keywords: ["travel", "trip", "journey", "train", "flight", "go to", "drive"],
    houses: [9, 3],
    conditionKaraka: ["Moon"],
    tithiPlus: ["Jaya", "Purna"],
    tithiMinus: ["Rikta"],
    horaPlus: ["Moon", "Mercury", "Jupiter"],
    horaMinus: ["Saturn", "Mars"],
    matter: "travel",
  },
  {
    id: "start",
    question: "Start the new work today?",
    keywords: ["start", "begin", "launch", "open", "new work", "apply"],
    houses: [10],
    conditionKaraka: ["Sun", "Mars"],
    tithiPlus: ["Purna", "Jaya"],
    tithiMinus: ["Rikta"],
    horaPlus: ["Sun", "Mars", "Jupiter"],
    horaMinus: ["Saturn", "Moon"],
    matter: "a new start",
  },
  {
    id: "buy",
    question: "Buy the thing today?",
    keywords: ["buy", "purchase", "order", "shop", "book"],
    houses: [2, 4],
    conditionKaraka: ["Venus"],
    tithiPlus: ["Nanda", "Purna"],
    tithiMinus: ["Rikta"],
    horaPlus: ["Venus", "Jupiter", "Mercury"],
    horaMinus: ["Saturn", "Mars", "Sun"],
    matter: "a purchase",
  },
  {
    id: "hard",
    question: "Have the hard conversation today?",
    keywords: ["hard", "confront", "argument", "difficult", "tell him", "tell her"],
    houses: [3, 6],
    conditionKaraka: ["Mars"],
    tithiPlus: ["Jaya"],
    tithiMinus: [],
    horaPlus: ["Mars", "Saturn", "Sun"],
    horaMinus: ["Venus", "Moon"],
    matter: "straight talk",
  },
  {
    // His fifth category. The classical reading of pruning is the waning Moon
    // and the cutting nakshatras, with the sixth house carrying health and
    // what is cleared out of the body and the routine.
    id: "cut",
    question: "Cut something loose today?",
    keywords: ["cut", "declutter", "quit", "stop", "clean", "throw", "end it", "health", "detox", "fast"],
    houses: [6, 8, 12],
    conditionKaraka: ["Mars", "Saturn"],
    tithiPlus: ["Rikta"],
    tithiMinus: ["Purna"],
    horaPlus: ["Saturn", "Mars"],
    horaMinus: ["Jupiter", "Venus"],
    matter: "clearing out",
  },
];

const ordinal = (n: number) => {
  const suffix = n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th";
  return `${n}${suffix}`;
};

export function decisionsFor(
  natal: BirthChartResult,
  _day: unknown,
  panchang: Panchang,
  now: Date
): Decision[] {
  const ayanamsa = natal.ayanamsaDegrees ?? 0;
  const positions = getTransitPositions(now).map((p) => ({
    ...p,
    longitude: norm360(p.longitude - ayanamsa),
    sign: SIGNS[Math.floor(norm360(p.longitude - ayanamsa) / 30) % 12],
  }));
  const moonLongitude = norm360(moonLongitudeAt(now) - ayanamsa);
  const sun = positions.find((p) => p.planet === "Sun")!;
  const byPlanet = new Map(positions.map((p) => [p.planet, p]));
  const moon = {
    planet: "Moon",
    longitude: moonLongitude,
    sign: SIGNS[Math.floor(moonLongitude / 30) % 12],
    retrograde: false,
  };
  byPlanet.set("Moon", moon);

  const hasHouses = natal.houses.length === 12;
  const ascSign = hasHouses ? Math.floor(norm360(natal.houses[0]) / 30) % 12 : null;

  const houseOf = (longitude: number): number | null => {
    if (ascSign === null) return null;
    return ((Math.floor(norm360(longitude) / 30) - ascSign + 12) % 12) + 1;
  };

  /** The Moon read against the matter's house rather than only in it: the
   *  classical transit rule, where the Moon supports a house from the 1st, 2nd,
   *  3rd, 5th, 7th, 9th and 11th from it, works against it from the 4th, 6th,
   *  8th and 12th, and says nothing from the 10th. It moves every day. */
  function moonVote(houses: number[], matter: string): Vote {
    const house = houseOf(moon.longitude);
    if (house === null) {
      return {
        line: "No birth time, so the Moon cannot be placed against your houses",
        weight: 0,
      };
    }
    const from = ((houses[0] - house + 12) % 12) + 1;
    const where = `The Moon in your ${ordinal(house)} house is ${from === 1 ? "in" : `${ordinal(from)} from`} the ${ordinal(houses[0])} that carries ${matter}`;
    if ([1, 2, 3, 5, 7, 9, 11].includes(from)) {
      return { line: `${where}, a place that supports it`, weight: 1 };
    }
    if ([4, 6, 8, 12].includes(from)) {
      return { line: `${where}, a place that works against it`, weight: -1 };
    }
    return { line: `${where}, which neither helps nor hurts`, weight: 0 };
  }

  /** Retrograde, burnt by the Sun, or in the sign that weakens it: any one of
   *  those is a real drag. Own sign or exaltation is real strength. */
  function conditionOf(planet: string): { weight: -1 | 0 | 1; phrase: string } {
    const body = byPlanet.get(planet);
    if (!body) return { weight: 0, phrase: "is not in today's sky" };
    const dignity = DIGNITY[planet];
    const orb = COMBUSTION_ORB[planet] ?? 0;
    let gap = Math.abs(body.longitude - sun.longitude);
    if (gap > 180) gap = 360 - gap;
    if (dignity && body.sign === dignity.debilitate) {
      return { weight: -1, phrase: `is in ${body.sign}, the sign that weakens it` };
    }
    if (orb && gap <= orb) {
      return { weight: -1, phrase: `is ${gap.toFixed(1)}° from the Sun, so burnt` };
    }
    if (body.retrograde) {
      return { weight: -1, phrase: `is retrograde, and as the planet of ${DOMAIN[planet] ?? "the matter"}, ${STALLS[planet] ?? "what it does stalls"}` };
    }
    if (dignity && (dignity.own.includes(body.sign) || body.sign === dignity.exalt)) {
      return { weight: 1, phrase: `is in ${body.sign}, a sign that lifts it` };
    }
    return { weight: 0, phrase: `is in ${body.sign}, nothing working against it` };
  }

  /** The planet the natural significator question is read from: the strongest
   *  or the most afflicted of them decides, and the line names which. */
  function karakaVote(planets: string[]): Vote {
    const read = planets.map((p) => ({ planet: p, ...conditionOf(p) }));
    const pick =
      read.find((r) => r.weight === -1) ?? read.find((r) => r.weight === 1) ?? read[0];
    return { line: `${pick.planet} ${pick.phrase}`, weight: pick.weight };
  }

  /** The lord of the house that carries the matter, read in its own transit:
   *  a house is only as good as its lord's condition that day. */
  function lordVote(q: Question): Vote {
    const houses = q.houses;
    const house = q.lordHouse ?? houses[0];
    if (ascSign === null) {
      return {
        line: `No birth time, so the lord of the ${ordinal(house)} cannot be found`,
        weight: 0,
      };
    }
    const signIndex = Math.floor(norm360(natal.houses[house - 1]) / 30) % 12;
    const lord = SIGN_LORD[SIGNS[signIndex]];
    const read = conditionOf(lord);
    return {
      line: `Your ${ordinal(house)} lord ${lord} ${read.phrase}`,
      weight: read.weight,
    };
  }

  /** The tithi's own class: the texts give each a character, and a Rikta one
   *  is held to empty whatever is begun under it. */
  function tithiVote(q: Question, panchang: Panchang): Vote {
    const within = (panchang.tithi.index % 15) + 1;
    const klass = TITHI_CLASS[(within - 1) % 5];
    const name = `${panchang.tithi.paksha} ${panchang.tithi.name}`;
    if (q.tithiMinus.includes(klass)) {
      return { line: `${name} is a ${klass} tithi, which empties ${q.matter}`, weight: -1 };
    }
    if (q.tithiPlus.includes(klass)) {
      return { line: `${name} is a ${klass} tithi, which favours ${q.matter}`, weight: 1 };
    }
    return { line: `${name} is a ${klass} tithi, which says nothing about ${q.matter}`, weight: 0 };
  }

  /** The planetary hour running now. Its lord's nature either suits the matter
   *  or works against it, and it changes every hour. */
  function horaVote(q: Question, nowLocal: Date, panchang: Panchang): Vote {
    const hhmm = `${String(nowLocal.getHours()).padStart(2, "0")}:${String(nowLocal.getMinutes()).padStart(2, "0")}`;
    const at = panchang.hora.find((h) => h.start <= hhmm && hhmm < h.end);
    if (!at) return { line: "No hora is running yet, the day has not begun", weight: 0 };
    if (q.horaPlus.includes(at.lord)) {
      return { line: `The ${at.lord} hora is running, which suits ${q.matter}`, weight: 1 };
    }
    if (q.horaMinus.includes(at.lord)) {
      return { line: `The ${at.lord} hora is running, which works against ${q.matter}`, weight: -1 };
    }
    return { line: `The ${at.lord} hora is running, which says nothing about ${q.matter}`, weight: 0 };
  }

  return QUESTIONS.map((q) => {
    const moon = moonVote(q.houses, q.matter);
    const condition = karakaVote(q.conditionKaraka);
    const lord = lordVote(q);
    const tithi = tithiVote(q, panchang);
    const hora = horaVote(q, now, panchang);
    // The three votes about the chart itself carry double weight: what the
    // significators are doing is the reading, and the hour and the tithi are
    // the day's weather on top of it.
    const score =
      2 * (moon.weight + condition.weight + lord.weight) + tithi.weight + hora.weight;
    const verdict: Verdict =
      score >= 2 ? "Yes" : score >= 0 ? "Neutral" : score >= -2 ? "Hold" : "No";

    // The line that carries the verdict comes first, so the card's one reason
    // is the one that actually decided it.
    const votes = [moon, condition, lord, tithi, hora];
    const lead =
      verdict === "Yes"
        ? votes.find((v) => v.weight === 1) ?? votes[0]
        : verdict === "Hold" || verdict === "No"
          ? votes.find((v) => v.weight === -1) ?? votes[0]
          : votes[0];
    const ordered = [lead, ...votes.filter((v) => v !== lead)];

    return {
      id: q.id,
      question: q.question,
      keywords: q.keywords,
      verdict,
      lines: ordered.map((v) => v.line),
      reason: ordered.map((v) => v.line).join("; "),
    };
  });
}

/** The closest seeded decisions for a typed line, or none when nothing matches. */
export function classify(question: string, list: Decision[]): Decision[] {
  const q = question.toLowerCase();
  return list
    .map((d) => ({ d, hits: d.keywords.filter((k) => q.includes(k)).length }))
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 2)
    .map((x) => x.d);
}
