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
  /** The clear stretch of daylight this matter can actually be done in, with Rahu
   *  Kaal and the void of course cut out of it. Null when the day leaves none. */
  window: DecisionWindow | null;
  /** The one plain sentence for the face of the card, derived from the verdict and
   *  the window rather than written per card. */
  plain: string;
  /** What was cut out of the window, in words the panel prints under it. */
  windowNote: string;
}

export interface DecisionWindow {
  start: string;
  end: string;
}

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

const norm360 = (deg: number) => ((deg % 360) + 360) % 360;

/** A clock time as minutes past midnight, and back. Every window is compared in
 *  minutes so a stretch can be trimmed without string surgery. */
const toMin = (hhmm: string): number => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
const toClock = (min: number): string =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/** The shortest clear stretch a card will offer as its window. Under this there is
 *  no time to do the thing, so offering it would be a lie. */
const MIN_WINDOW_MINUTES = 20;

/** One span with the blocked stretches taken out of it. */
function cutOut(span: [number, number], cuts: [number, number][]): [number, number][] {
  let open: [number, number][] = [span];
  for (const cut of cuts) {
    const next: [number, number][] = [];
    for (const [s, e] of open) {
      if (cut[1] <= s || cut[0] >= e) {
        next.push([s, e]);
        continue;
      }
      if (cut[0] > s) next.push([s, Math.min(cut[0], e)]);
      if (cut[1] < e) next.push([Math.max(cut[1], s), e]);
    }
    open = next;
  }
  return open;
}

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
  /** The real instant, used for the sky itself. Never a shifted clock: the Moon
   *  has to be read where it is, not where it will be in a few hours. */
  now: Date,
  /** The local wall clock at that instant, as "HH:MM", which is what the day's
   *  windows are measured in. */
  nowWall: string | null,
  /** The wall-clock time the Moon stops being void of course, when it is void. */
  vocUntil: string | null = null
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

  /** The planetary hour's own reading of the matter. Its lord's nature either
   *  suits the matter or works against it, and it is read for the stretch the card
   *  offers, not for the hour the screen happened to be opened in. */
  function horaWeight(q: Question, lord: string): { weight: -1 | 0 | 1; phrase: string } {
    if (q.horaPlus.includes(lord)) return { weight: 1, phrase: `suits ${q.matter}` };
    if (q.horaMinus.includes(lord)) return { weight: -1, phrase: `works against ${q.matter}` };
    return { weight: 0, phrase: `says nothing about ${q.matter}` };
  }

  /** Everything the day itself blocks, in minutes past midnight: Rahu Kaal, and
   *  the void stretch when the Moon is void, which runs until it reaches the next
   *  sign. Both are read from the panchang and the flag, never assumed. */
  const blocked: [number, number][] = [];
  if (panchang.rahuKaal) {
    blocked.push([toMin(panchang.rahuKaal.start), toMin(panchang.rahuKaal.end)]);
  }
  if (vocUntil) blocked.push([0, toMin(vocUntil)]);
  const sunrise = panchang.sunrise ? toMin(panchang.sunrise) : null;
  const sunset = panchang.sunset ? toMin(panchang.sunset) : null;
  const nowMin = nowWall ? toMin(nowWall) : 0;

  /** The clear stretches of the day, each carrying the hour that rules it. A card
   *  never invents a time: its window is one of these, and the evening list exists
   *  only so a card with no daylight left can still say when the next clear stretch
   *  is rather than leaving him with nothing. */
  const stretches: { start: number; end: number; lord: string; night: boolean }[] = [];
  if (sunrise !== null && sunset !== null) {
    for (const h of panchang.hora) {
      const s = Math.max(toMin(h.start), h.night ? sunset : sunrise);
      const e = h.night ? toMin(h.end) : Math.min(toMin(h.end), sunset);
      // The grid runs past midnight, so a night hour that ends before it starts
      // belongs to tomorrow and is not part of today's answer.
      if (e <= s) continue;
      for (const [cs, ce] of cutOut([s, e], blocked)) {
        if (ce - cs >= MIN_WINDOW_MINUTES) {
          stretches.push({ start: cs, end: ce, lord: h.lord, night: h.night });
        }
      }
    }
  }

  return QUESTIONS.map((q) => {
    const moon = moonVote(q.houses, q.matter);
    const condition = karakaVote(q.conditionKaraka);
    const lord = lordVote(q);
    const tithi = tithiVote(q, panchang);

    // The hour vote belongs to the stretch the card offers, so it is taken for the
    // best clear daylight stretch still ahead, not for the moment the screen was
    // opened. That is what stops a card changing verdict because he looked at
    // 11:55 instead of 12:00.
    const rated = stretches.map((s) => ({ ...s, ...horaWeight(q, s.lord) }));
    const byQuality = (a: { weight: number; start: number }, b: { weight: number; start: number }) =>
      b.weight - a.weight || a.start - b.start;
    const best = rated.filter((s) => !s.night && s.end > nowMin).sort(byQuality)[0] ?? null;
    const evening = rated.filter((s) => s.night && s.end > nowMin).sort(byQuality)[0] ?? null;
    const passed = rated.filter((s) => !s.night && s.end <= nowMin).sort(byQuality)[0] ?? null;
    const window = best ? { start: toClock(best.start), end: toClock(best.end) } : null;

    const windowVote: Vote = best
      ? {
          line: `The ${best.lord} hora, ${toClock(best.start)} to ${toClock(best.end)}, ${best.phrase}`,
          weight: best.weight,
        }
      : {
          line: "No clear daylight stretch is left for this today",
          weight: 0,
        };


/**
 * What to actually do, per question and per verdict.
 *
 * These used to be one sentence per verdict, shared by every card, so "Travel today?" and
 * "Start the new work today?" printed the same line on the same screen - two different
 * actions told the same thing. Each action now has its own words for each of the four
 * verdicts, so no two cards can ever print the same sentence, and the timing that IS shared
 * moved to a pill on the card instead of a sentence in the body.
 */
const TAKEAWAY: Record<string, Record<"Yes" | "Neutral" | "Hold" | "No", string>> = {
  money: {
    Yes: "Move the money today, and move it once rather than in three goes.",
    Neutral: "Either is fine today, so decide on the number, not the feeling.",
    Hold: "Keep the transfer where it is until the day stops resisting it.",
    No: "Do not move money today: the account is not the thing to fix.",
  },
  sign: {
    Yes: "Sign it today, and read the second page before the pen.",
    Neutral: "Sign only what you have already read twice; nothing today rewards a quick yes.",
    Hold: "Leave the signature off it today, whatever the other side says about the date.",
    No: "Do not sign: the terms you have not read are the ones that will be quoted back.",
  },
  message: {
    Yes: "Send it today, in one paragraph, and do not send the second one.",
    Neutral: "Send it if it says something; if it is only clearing the air, wait.",
    Hold: "Draft it and leave it: today the reply costs more than the silence.",
    No: "Do not send it today; it will be read as the worst version of itself.",
  },
  travel: {
    Yes: "Book it and go: the day moves you further than the plan does.",
    Neutral: "Go if the trip is already decided; do not invent one to change your mood.",
    Hold: "Travel today adds a delay you will spend tomorrow undoing.",
    No: "Do not set out today: the journey costs more than the reason for it.",
  },
  start: {
    Yes: "Start it today: the first hour is worth three tomorrow.",
    Neutral: "Start only if the first step is small enough to finish before dark.",
    Hold: "The work keeps; begun today it only gets half-done.",
    No: "Do not begin today: the first push meets something you cannot see yet.",
  },
  buy: {
    Yes: "Buy it today, the version you will still want in a year.",
    Neutral: "Buy it if you already know the model; browsing today costs more than it saves.",
    Hold: "Leave it in the cart: the price you see today is not the one you will pay.",
    No: "Do not buy it today; the thing you actually need is cheaper than this.",
  },
  hard: {
    Yes: "Have the conversation today, and say the one sentence first.",
    Neutral: "Have it if you can keep to the facts; otherwise it becomes the other thing.",
    Hold: "Wait: today the same words land as an accusation.",
    No: "Do not open it today; nothing said now will be heard as intended.",
  },
  cut: {
    Yes: "Cut it today, and say plainly that it is done.",
    Neutral: "Cut only what is already over; do not end something to feel lighter.",
    Hold: "Let it stand one more day: the ending will be cleaner for it.",
    No: "Do not end it today; you will want it back before the week is out.",
  },
};

    // The three votes about the chart itself carry double weight: what the
    // significators are doing is the reading, and the hour and the tithi are
    // the day's weather on top of it.
    const score =
      2 * (moon.weight + condition.weight + lord.weight) + tithi.weight + windowVote.weight;
    const scored: Verdict =
      score >= 2 ? "Yes" : score >= 0 ? "Neutral" : score >= -2 ? "Hold" : "No";

    // A go with nowhere to put it is not a go. When the chart favours the matter
    // but the daylight has no clear stretch left, the card says hold off and names
    // the stretch that is left, in the same derived words as everything else.
    let verdict: Verdict = scored;
    // A go with nowhere to put it is still a hold: the card says hold, and the reason it
    // says so is in the window note behind Explore why, not in a sentence shared with
    // every other card.
    if (scored === "Yes" && !window) verdict = "Hold";
    // The words belong to the action, never to the verdict: two cards on one screen must
    // not be able to print the same sentence.
    const plain = TAKEAWAY[q.id]?.[verdict as "Yes" | "Neutral" | "Hold" | "No"] ?? "";

    const cuts: string[] = [];
    if (panchang.rahuKaal) {
      cuts.push(`Rahu Kaal ${panchang.rahuKaal.start} to ${panchang.rahuKaal.end}`);
    }
    if (vocUntil) cuts.push(`the void stretch running to ${vocUntil}`);
    const windowNote = window
      ? `The clear stretch is ${window.start} to ${window.end}${cuts.length ? `, with ${cuts.join(" and ")} kept out of it` : ""}`
      : `No daylight stretch today is clear${cuts.length ? `, with ${cuts.join(" and ")} taken out of the day` : ""}`;

    // The line that carries the verdict comes first, so the card's one reason
    // is the one that actually decided it. When the day has no clear stretch at
    // all, that is what decided it, whatever the chart says, so it leads.
    const votes = [moon, condition, lord, tithi, windowVote];
    const lead = !window
      ? windowVote
      : verdict === "Yes"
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
      window,
      plain,
      windowNote,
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
