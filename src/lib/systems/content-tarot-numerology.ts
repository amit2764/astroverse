import type { BirthChartResult } from "@/lib/astrology/types";
import type { DrawnTarotCard } from "@/lib/tarot/deck";
import type { Topic } from "./readings";
import {
  SIGN_READING,
  ordinal,
  wordOrdinal,
  type ReadingSection,
} from "./lore";

const SUIT_PLANET: Record<Topic["tarot"], string> = {
  cups: "Moon",
  wands: "Mars",
  pentacles: "Venus",
  swords: "Mercury",
  major: "Sun",
};

const SUIT_MEANING: Record<string, { element: string; domain: string; pace: string }> = {
  cups: { element: "water", domain: "feeling, relationship and what you want emotionally", pace: "months" },
  wands: { element: "fire", domain: "drive, action and what you are willing to start", pace: "days to weeks" },
  swords: { element: "air", domain: "thought, speech and conflict", pace: "weeks" },
  pentacles: { element: "earth", domain: "money, body, work and the tangible", pace: "seasons" },
  major: { element: "the major arcana", domain: "a turning point rather than an everyday matter", pace: "the whole arc, not a single date" },
};

/** What this question is actually about, so a card's basis is framed by the matter and
 *  not by a planet's generic function. */
const TOPIC_FRAME: Record<Topic["id"], string> = {
  marriage: "the promise being made and the daily shape of it",
  business: "what you commit and what it returns",
  career: "the work and the standing it brings",
  study: "what is being learned and whether it holds",
  relationships: "how the two of you actually treat each other",
  health: "the body and what it needs",
  money: "what comes in, what goes out and what it buys",
  family: "the people you did not choose and the ground you share",
};

function suitOf(card: DrawnTarotCard): string {
  const name = card.name.toLowerCase();
  for (const suit of ["cups", "wands", "swords", "pentacles"]) {
    if (name.includes(suit)) return suit;
  }
  return "major";
}

export function tarotSections(
  chart: BirthChartResult,
  topic: Topic,
  cards: DrawnTarotCard[]
): ReadingSection[] {
  const guide = SUIT_PLANET[topic.tarot];
  const guidePos = chart.planets.find((p) => p.planet === guide) ?? null;
  const positions = ["Past", "Present", "Guidance"];
  const sections: ReadingSection[] = [];

  sections.push({
    title: "The draw itself",
    body: `Three cards from the 78-card deck, each one [[upright]] or [[reversed]], placed in a fixed [[spread]]: past, present, guidance. The cards are ${cards
      .map((c) => `${c.name}${c.reversed ? " reversed" : ""}`)
      .join(", ")}.\n\nThis is a real [[tarot]] draw, not a selection. Asking the same question again will produce different cards, and that is the honest behaviour of a deck rather than a fault.`,
    cites: [
      ...cards.map((c, i) => `${positions[i] ?? "Card"}: ${c.name}${c.reversed ? " (reversed)" : ""}`),
      "Draw: three cards from 78, one per position, no repeats",
    ],
  });

  cards.slice(0, 3).forEach((card, index) => {
    const stage = positions[index] ?? "Guidance";
    const meaning = card.reversed ? card.reversedMeaning : card.uprightMeaning;
    const tie =
      stage === "Past"
        ? `Read backwards through the [[spread]], this is the pattern already in motion: ${meaning.toLowerCase()}`
        : stage === "Present"
          ? `Read as the present in a [[spread]], this is what is actually on the table: ${meaning.toLowerCase()}`
          : `Read as guidance, this is the move that fits: ${meaning.toLowerCase()}`;
    // Each card's basis is its own: its suit, its own keywords, the position it fills
    // and the way up it landed. Two cards in one spread never share a sentence.
    const suit = suitOf(card);
    const suitLine =
      suit === "major"
        ? "A [[major-arcana|major arcana]] card is read as a turning point rather than as the texture of a week."
        : `The suit is ${suit}, which is ${SUIT_MEANING[suit].domain}.`;
    const frame = TOPIC_FRAME[topic.id];
    // A keyword can be a pair ("Mastery, inward"), so only its head goes into the
    // possessive; the rest gets its own clause. Splicing both into "this card's X"
    // produced "this card's mastery, inward is read", which reads as a typo.
    const [keyHead, ...keyRest] = (card.keywords[0] ?? card.name)
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const key = (keyHead ?? card.name).toLowerCase();
    const keyTail = keyRest.length ? `, and the second note on it is ${keyRest.join(" and ").toLowerCase()}` : "";
    sections.push({
      title: `${stage}: ${card.name}${card.reversed ? " reversed" : ""}`,
      body: `${tie}\n\n${suitLine} In a ${topic.label.toLowerCase()} question the cards are answering ${frame}, so this card's ${key} is read against that rather than on its own${keyTail}.${card.reversed ? " Reversed, the theme is present but blocked or turned inward: read it as the thing that is not moving rather than as its opposite." : " Upright, the theme is available to you now rather than later."}`,
      cites: [
        `${stage}: ${card.name}${card.reversed ? " reversed" : ""}`,
        `Suit: ${suit}${suit === "major" ? "" : ` (${SUIT_MEANING[suit].element})`}`,
        `Keywords: ${card.keywords.join(", ")}`,
      ],
    });
  });

  const suits = cards.map(suitOf);
  const counts = suits.reduce<Record<string, number>>((acc, suit) => {
    acc[suit] = (acc[suit] ?? 0) + 1;
    return acc;
  }, {});
  const dominant = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "major";
  const dominantInfo = SUIT_MEANING[dominant] ?? SUIT_MEANING.major;

  sections.push({
    title: `The suits: ${dominant} leads`,
    body: `Your draw is ${Object.entries(counts)
      .map(([suit, count]) => `${count} ${suit}`)
      .join(", ")}. [[suits|Suits]] are the kind of answer you are being given, and ${dominant} dominates here, which points at ${dominantInfo.domain}, in the element of ${dominantInfo.element}.\n\nWhen one suit repeats, read the other cards through it: the same card means something different in a cups draw than in a swords draw.`,
    cites: Object.entries(counts).map(([suit, count]) => `${suit}: ${count}`),
  });

  const uprightCount = cards.filter((c) => !c.reversed).length;
  const majors = cards.filter((c) => suitOf(c) === "major").length;

  sections.push({
    title: "The three cards together",
    body: `[[upright|Upright]]: ${uprightCount} of 3. ${uprightCount === 3 ? "A fully upright draw reads as a situation with nothing hidden in it: what you see is what is there." : uprightCount === 0 ? "A fully reversed draw reads as a situation where nothing is moving in the direction you want yet, which is information rather than a refusal." : "A mixed draw reads as a situation partly open and partly stuck, which is the most common and the most useful shape."}\n\n${majors > 0 ? `${majors} [[major-arcana|major arcana]] card${majors > 1 ? "s" : ""} in the draw, which raises the stakes: majors are read as turning points rather than as the texture of a week.` : `Only [[minor-arcana|minor arcana]] cards appeared, which reads as the ordinary texture of the situation rather than a turning point.`} Read left to right, the spread is a sentence: ${cards.map((c) => c.name).join(" → ")}.`,
    cites: [
      `Upright: ${uprightCount} of 3`,
      `Major arcana: ${majors}`,
      `Order: ${cards.map((c) => c.name).join(" → ")}`,
    ],
  });

  sections.push({
    title: `The chart anchor: ${guide}`,
    body: `The cards are read against your chart rather than on their own. ${guide} is the planet this question is read through, and in your chart it sits ${guidePos ? `in ${guidePos.sign} ${guidePos.degreeInSign}°${guidePos.house ? ` in the ${ordinal(guidePos.house)} house` : ""}${guidePos.retrograde ? ", retrograde" : ""}` : "outside the computed chart"}.\n\nThat placement decides how the cards are read: ${SIGN_READING[guidePos?.sign ?? "Aries"].inMatter}. For a ${topic.label.toLowerCase()} question the whole spread is answering ${TOPIC_FRAME[topic.id]}, and the anchor is what keeps it from reading as generic card meanings.`,
    cites: [
      `${guide}: ${guidePos ? `${guidePos.sign} ${guidePos.degreeInSign}°` : "not placed"}`,
      guidePos?.house ? `${guide} house: ${ordinal(guidePos.house)}` : "No house placement",
    ],
  });

  sections.push({
    title: "Timing, and how much to trust it",
    body: `Traditionally each suit carries a pace: wands in days, swords in weeks, cups in months, pentacles in seasons. Your draw leads with ${dominant}, so the convention would put this at ${dominantInfo.pace}.\n\nTreat that as the weakest part of a tarot reading. It is a tradition rather than a calculation, and no draw can give you a date the way a [[transit]] or a [[dasha]] can.`,
    cites: [`Dominant suit: ${dominant}`, `Convention: ${dominantInfo.pace}`],
  });

  sections.push({
    title: "What tarot cannot answer",
    body: `It cannot compute anything from your birth chart, cannot tell you what another person will do, and cannot give a reliable date. It also cannot be repeated for the same question: ask five times and you get five draws, and the one you prefer is not the true one. What it is good at is naming the stake in a decision you already half understand.`,
    cites: ["Tarot is not astronomy: no chart facts are computed for the cards"],
    limit: true,
  });

  return sections;
}

// --- Numerology --------------------------------------------------------------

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

/** Pythagorean table: A is 1 and the letters run 1-9 repeatedly. */
export function pythagoreanNameNumber(name: string): { total: number; reduced: number } {
  const letters = name.toUpperCase().replace(/[^A-Z]/g, "");
  const total = letters
    .split("")
    .reduce((sum, l) => sum + ((l.charCodeAt(0) - 65) % 9) + 1, 0);
  return { total, reduced: reduceNumber(total) };
}

export function reduceNumber(n: number): number {
  while (n > 9 && n !== 11 && n !== 22 && n !== 33) {
    n = String(n)
      .split("")
      .reduce((sum, digit) => sum + Number(digit), 0);
  }
  return n;
}

/**
 * The life path, reduced component by component rather than by adding every digit at
 * once. The order matters: a day, a month or a year that is itself 11, 22 or 33 is a
 * master number and is carried whole, so 11 November 2009 gives 11 + 11 + 11 = 33,
 * not the 6 that summing all the digits would give.
 */
export function lifePath(birthDate: string): number {
  const [year, month, day] = birthDate.split("-").map(Number);
  return reduceNumber(reduceNumber(day) + reduceNumber(month) + reduceNumber(year));
}

export function personalYear(birthDate: string, year: number): number {
  const [, month, day] = birthDate.split("-").map(Number);
  return reduceNumber(reduceNumber(day) + reduceNumber(month) + reduceNumber(year));
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function numerologySections(
  birthDate: string,
  topic: Topic,
  now: Date,
  name?: string | null
): ReadingSection[] {
  const expression = name && name.trim() ? pythagoreanNameNumber(name) : null;
  const path = lifePath(birthDate);
  const year = personalYear(birthDate, now.getUTCFullYear());
  const topicNumber = reduceNumber(topic.number + year);
  const day = Number(birthDate.split("-")[2]);
  const birthdayNumber = reduceNumber(day);
  const pathMeaning = NUMBER_MEANING[path] ?? NUMBER_MEANING[9];
  const yearMeaning = NUMBER_MEANING[year] ?? NUMBER_MEANING[9];
  const topicMeaning = NUMBER_MEANING[topicNumber] ?? NUMBER_MEANING[9];
  const birthdayMeaning = NUMBER_MEANING[birthdayNumber] ?? NUMBER_MEANING[9];

  const personalMonth = (offset: number) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
    const month = d.getUTCMonth() + 1;
    return {
      label: `${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
      number: reduceNumber(year + reduceNumber(month)),
    };
  };
  const months = Array.from({ length: 6 }, (_, i) => personalMonth(i));

  return [
    {
      title: `Life path ${path}`,
      body: `Every digit of ${birthDate} adds to ${birthDate.replace(/\D/g, "").split("").join(" + ")} = ${path}. Your [[life-path]] describes the way you do things generally: ${pathMeaning.core}.\n\nFor ${topic.label.toLowerCase()} that means ${pathMeaning.inMatter}. The arithmetic is shown because it is checkable, which is the one thing numerology can offer that the other systems cannot.`,
      cites: [`Life path ${path} from ${birthDate}`, `Digits: ${birthDate.replace(/\D/g, "").split("").join(" + ")}`],
    },
    {
      title: `Personal year ${year}`,
      body: `${now.getUTCFullYear()} is a ${year} year for you, counted from your birth day and month rather than the calendar. A [[personal-year]] of ${year} is about ${yearMeaning.core}, so the question of ${topic.label.toLowerCase()} is being asked inside that weather: ${yearMeaning.inMatter}.`,
      cites: [
        `Personal year ${year} for ${now.getUTCFullYear()}`,
        `From day ${day} and month ${birthDate.split("-")[1]}`,
      ],
    },
    {
      title: `${topic.label} this year: ${topicNumber}`,
      body: `Your personal year ${year} plus the number this matter carries (${topic.number}) gives ${topicNumber}. That is the specific note for ${topic.label.toLowerCase()} right now: ${topicMeaning.inMatter}.\n\nA combined number is how numerology gets from a general year to a particular question, and it is the only step in this reading that depends on which question you asked.`,
      cites: [`Matter number ${topic.number}`, `Combined with personal year ${year} = ${topicNumber}`],
    },
    {
      title: `Birthday number ${birthdayNumber}`,
      body: `You were born on the ${day}, which reduces to ${birthdayNumber}. The [[birthday-number]] is read as a talent you arrived with, narrower than the life path: ${birthdayMeaning.core}.\n\nWhere the life path is the through-line and the personal year is the weather, this is the specific skill you keep reaching for, and it shows up in how you handle ${topic.label.toLowerCase()} rather than in what happens.`,
      cites: [`Day of birth: ${day}`, `Reduced: ${birthdayNumber}`],
    },
    {
      title: `This month: ${months[0].label}`,
      body: `${months[0].label} is a [[personal-month]] of ${months[0].number} for you: ${(NUMBER_MEANING[months[0].number] ?? NUMBER_MEANING[9]).inMatter}.\n\nPersonal months are how numerology gets to a useful time scale, because a year is too coarse to plan with and a day is too fine.`,
      cites: [`${months[0].label}: ${months[0].number}`],
    },
    {
      title: "The next six months",
      body: `Month by month from now: ${months.map((m) => `${m.label} ${m.number}`).join(", ")}. The months that carry this question most directly are the ones matching ${topicNumber}: ${months.filter((m) => m.number === topicNumber).map((m) => m.label).join(", ") || "none in this window"}.\n\nRead that as where to put effort, not as a deadline. Numerology gives rhythm; it does not schedule events.`,
      cites: months.map((m) => `${m.label}: ${m.number}`),
    },
    ...(expression
      ? [
          {
            title: `Expression number ${expression.reduced}`,
            body: `Your name, "${name!.trim()}", adds to ${expression.total} and reduces to ${expression.reduced}, which is the [[expression-number]]: the talent the name carries, read as ${(NUMBER_MEANING[expression.reduced] ?? NUMBER_MEANING[9]).core}.\n\nThis uses the Pythagorean table, where A is 1 and the letters run to 9, which is a different table from the one Chaldean uses. The same name can give a different number there.`,
            cites: [`Name: ${name!.trim()}`, `Total ${expression.total}`, `Reduced ${expression.reduced}`],
          } satisfies ReadingSection,
        ]
      : [
          {
            title: "What this reading cannot compute",
            body: `Name numerology needs a name, and none is saved on this profile, so the expression and soul-urge numbers are left out rather than estimated. Add a name in your birth details to get them. Without them this reading cannot distinguish two people born on the same date.`,
            cites: ["No name on the profile: expression and soul-urge numbers not computed"],
            limit: true,
          } satisfies ReadingSection,
        ]),
    {
      title: "What numerology cannot answer",
      body: `It cannot be specific about events, cannot read a chart, and cannot tell you whether a decision is right. It is the easiest of the four systems to fake, because arithmetic looks like evidence. Read it as a frame for thinking about the year, not as a measurement of your life.`,
      cites: ["Numerology uses the birth date only"],
      limit: true,
    },
  ];
}

export function numerologySummary(birthDate: string, topic: Topic, now: Date) {
  const path = lifePath(birthDate);
  const year = personalYear(birthDate, now.getUTCFullYear());
  return { path, year, topicNumber: reduceNumber(topic.number + year) };
}

// --- The personal-year fit ---------------------------------------------------
//
// The standard personal-year table says what each number's year is for: 1 starts,
// 2 pairs, 3 expresses, 4 builds, 5 moves, 6 settles the home, 7 studies, 8 takes
// the money seriously, 9 finishes. This table reads each question against those
// meanings, which is the only way numerology reaches a question at all. It is a
// table of the tradition, not a calculation, and the basis says so.

const YEAR_FIT: Record<string, { supports: number[]; strains: number[] }> = {
  marriage: { supports: [2, 6], strains: [5, 7, 9] },
  business: { supports: [1, 4, 8], strains: [7, 9] },
  career: { supports: [1, 4, 8], strains: [7, 9] },
  study: { supports: [3, 7], strains: [5, 9] },
  relationships: { supports: [2, 3, 6], strains: [7, 9] },
  health: { supports: [4, 6], strains: [5, 9] },
  money: { supports: [4, 8], strains: [5, 9] },
  family: { supports: [2, 6], strains: [1, 5] },
};

/** Which way the personal year leans for this question, by the table above. */
export function personalYearLean(topicId: string, year: number): "supportive" | "mixed" | "challenging" {
  const fit = YEAR_FIT[topicId];
  if (!fit) return "mixed";
  if (fit.supports.includes(year)) return "supportive";
  if (fit.strains.includes(year)) return "challenging";
  return "mixed";
}

/**
 * The next personal month, from now, whose number the table favours for this
 * question. Personal months are real arithmetic on the birth date, and their
 * boundaries are calendar months, so the window is a real dated stretch.
 */
export function personalMonthWindow(
  birthDate: string,
  topicId: string,
  now: Date
): { from: string; to: string; label: string; number: number } | null {
  const fit = YEAR_FIT[topicId];
  if (!fit) return null;
  const year = personalYear(birthDate, now.getUTCFullYear());
  for (let offset = 0; offset < 12; offset += 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
    const month = d.getUTCMonth() + 1;
    const number = reduceNumber(year + reduceNumber(month));
    if (!fit.supports.includes(number)) continue;
    const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
    return {
      from: d.toISOString().slice(0, 10),
      to: end.toISOString().slice(0, 10),
      label: `the personal month the table favours for this question (${MONTH_NAMES[d.getUTCMonth()]}).`,
      number,
    };
  }
  return null;
}

export { wordOrdinal };
