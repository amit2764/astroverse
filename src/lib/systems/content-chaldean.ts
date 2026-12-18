import type { Topic } from "./readings";
import type { ReadingSection } from "./lore";
import { DISCLAIMER } from "./readings";
import { composeVerdict } from "./verdict";

/**
 * Chaldean letter values. Note that 9 is not assigned to any letter in this
 * system, which is the clearest difference from Pythagorean numerology.
 */
export const CHALDEAN: Record<string, number> = {
  A: 1, I: 1, J: 1, Q: 1, Y: 1,
  B: 2, K: 2, R: 2,
  C: 3, G: 3, L: 3, S: 3,
  D: 4, M: 4, T: 4,
  E: 5, H: 5, N: 5, X: 5,
  U: 6, V: 6, W: 6,
  O: 7, Z: 7,
  F: 8, P: 8,
};

const VOWELS = new Set(["A", "E", "I", "O", "U"]);

/** Chaldean reduces all the way to a single digit: it does not use master numbers. */
export function chaldeanReduce(n: number): number {
  while (n > 9) {
    n = String(n)
      .split("")
      .reduce((sum, d) => sum + Number(d), 0);
  }
  return n;
}

export interface NameNumber {
  total: number;
  compound: number;
  reduced: number;
  letters: Array<{ letter: string; value: number }>;
}

export function nameNumber(name: string, only?: "vowels" | "consonants"): NameNumber {
  const letters = name
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .split("")
    .filter((l) => {
      if (only === "vowels") return VOWELS.has(l);
      if (only === "consonants") return !VOWELS.has(l);
      return true;
    })
    .map((letter) => ({ letter, value: CHALDEAN[letter] ?? 0 }));
  const total = letters.reduce((sum, l) => sum + l.value, 0);
  return { total, compound: total, reduced: chaldeanReduce(total), letters };
}

const NUMBER_MEANING: Record<number, { core: string; inMatter: string }> = {
  1: { core: "acting alone, starting, leading", inMatter: "the matter moves when you decide it alone rather than waiting for agreement" },
  2: { core: "pairing, patience, the other person", inMatter: "it turns on someone else's cooperation, and pushing harder breaks it" },
  3: { core: "expression, speech, sociability", inMatter: "saying it out loud, to the right person, is the actual step" },
  4: { core: "structure, order, hard work", inMatter: "the unglamorous consistent thing is the answer" },
  5: { core: "change, movement, appetite", inMatter: "staying still is what makes it hurt; motion resolves it" },
  6: { core: "care, family, responsibility", inMatter: "someone else's need is part of the answer, not a distraction from it" },
  7: { core: "study, solitude, analysis", inMatter: "understanding it properly matters more than deciding quickly" },
  8: { core: "money, power, consequences", inMatter: "the outcome is tied to what you are willing to own" },
  9: { core: "completion, release, service", inMatter: "the way through is finishing something rather than starting something" },
};

const meaningOf = (n: number) => NUMBER_MEANING[n] ?? NUMBER_MEANING[9];

function arithmetic(letters: Array<{ letter: string; value: number }>): string {
  return letters.map((l) => `${l.letter} ${l.value}`).join(" + ");
}

/** A sentence that starts a card: first letter up. */
function cap(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function chaldeanReading(name: string, birthDate: string, topic: Topic) {
  const full = nameNumber(name);
  const soul = nameNumber(name, "vowels");
  const personality = nameNumber(name, "consonants");
  const [year, month, day] = birthDate.split("-").map(Number);
  const psychic = chaldeanReduce(day);
  const destiny = chaldeanReduce(
    String(day).split("").concat(String(month).split(""), String(year).split("")).reduce((a, b) => a + Number(b), 0)
  );
  const clean = name.trim();

  if (full.letters.length === 0) {
    const sections: ReadingSection[] = [
      {
        title: "The name has no letters to read",
        body: `Chaldean numerology works letter by letter, and "${clean}" has no letters in the Latin alphabet that this table covers. Nothing is estimated to fill the gap.`,
        cites: [`Name entered: ${clean}`],
        limit: true,
      },
    ];
    return {
      system: "chaldean" as const,
      systemLabel: "Chaldean",
      topic: topic.id,
      topicLabel: topic.label,
      headline: "Chaldean: no readable letters",
      summary: "The name entered has no letters this system can value, so no name number is computed.",
      sections,
      evidence: [`Name: ${clean}`],
      disclaimer: DISCLAIMER,
      source: "computed" as const,
    };
  }

  const sections: ReadingSection[] = [
    {
      title: "The letters and their values",
      body: `[[chaldean-numerology|Chaldean numerology]] values every letter from 1 to 8 and never uses 9, which is the clearest thing that separates it from the Pythagorean system. "${clean.toUpperCase()}" adds up like this:\n\n${arithmetic(full.letters)} = ${full.total}.\n\nThat is the whole method, and you can check it by hand, which is the one advantage numerology has over every other system here.`,
      cites: [`Letters: ${full.letters.length}`, `Total: ${full.total}`, `Compound number: ${full.compound}`],
    },
    {
      title: `Name number ${full.reduced}`,
      body: `The total ${full.total} reduces to ${full.reduced}. The [[chaldean-name-number|name number]] is read as how you come across and what you are here to do: ${meaningOf(full.reduced).core}.\n\nChaldean also reads the two-digit total before it reduces, called the compound number, and ${full.compound} is yours. The tradition gives each compound number its own reading; this app does not carry those texts, so it reports the compound number rather than inventing a meaning for it.`,
      cites: [`Total ${full.total}`, `Reduced ${full.reduced}`, `Compound ${full.compound}`],
    },
    {
      title: `Soul urge ${soul.reduced} · personality ${personality.reduced}`,
      body: `The vowels only, ${arithmetic(soul.letters)} = ${soul.total}, reduce to ${soul.reduced}. That is the [[soul-urge]], what you actually want underneath: ${meaningOf(soul.reduced).core}.\n\nThe consonants only, ${arithmetic(personality.letters)} = ${personality.total}, reduce to ${personality.reduced}. That is the outer manner, what people meet first: ${meaningOf(personality.reduced).core}.\n\nY is counted as a consonant here, which is the older Chaldean convention; systems that treat Y as a vowel will give a different pair of numbers.`,
      cites: [`Vowels: ${soul.total} to ${soul.reduced}`, `Consonants: ${personality.total} to ${personality.reduced}`],
    },
    {
      title: `Birth numbers: psychic ${psychic}, destiny ${destiny}`,
      body: `The day you were born, ${day}, reduces to ${psychic}, which Chaldean calls the psychic number: the temperament you arrived with, ${meaningOf(psychic).core}.\n\nAll the digits of ${birthDate} reduce to ${destiny}, the destiny number, read as the arc of the life rather than a mood: ${meaningOf(destiny).core}.\n\nNeither of these uses your name, so they hold even when the name changes.`,
      cites: [`Day ${day} reduces to ${psychic}`, `Full date reduces to ${destiny}`],
    },
    {
      title: `For ${topic.label.toLowerCase()}`,
      body: `Chaldean numerology has no houses, no planets and no timing rules, so it cannot answer when or with whom. What it can do is say which of your numbers the question sits on. The theme number read for ${topic.label.toLowerCase()} is ${topic.number}, and ${
        [full.reduced, soul.reduced, personality.reduced, psychic, destiny].includes(topic.number)
          ? `${topic.number} is among your numbers, so the matter is one your own chart of numbers already carries: ${meaningOf(topic.number).inMatter}.`
          : `${topic.number} is not among your numbers (${[full.reduced, soul.reduced, personality.reduced, psychic, destiny].join(", ")}), so this matter is not one your name or birth numbers lean toward: it is something you are doing rather than something you are.`
      }\n\nThat match against the topic number is a bridge built here, not a Chaldean rule. The tradition itself reads the numbers on their own.`,
      cites: [`Topic number ${topic.number}`, `Your numbers: ${[full.reduced, soul.reduced, personality.reduced, psychic, destiny].join(", ")}`],
    },
    {
      title: "What this cannot answer",
      body: `Chaldean numerology cannot time anything, cannot describe a chart, and cannot tell you whether a decision is right. It reads one input, the spelling of a name, so it changes when the spelling changes: "Amit" and "Ameet" are different readings, and neither is wrong. It is read here for the name you entered, which may not be the name on your birth certificate; Chaldean traditionally uses the full name as given at birth, and the profile does not carry that. Compound-number texts are not carried. Nothing here is checked against anything outside the arithmetic.`,
      cites: ["Input: one name, one birth date", "Not computed: compound-number meanings, birth-certificate name"],
      limit: true,
    },
  ];

  // The only real question Chaldean can be asked is whether the matter's number is one
  // the person already carries. That is this app's bridge between the two, not a
  // Chaldean rule, and the basis section says so.
  const numbers = [full.reduced, soul.reduced, personality.reduced, psychic, destiny];
  return {
    verdict: composeVerdict({
      topicId: topic.id,
      lean: numbers.includes(topic.number) ? "supportive" : "mixed",
      confidence: "low",
      window: null,
      // Plain first: what the name says about the person, then the question. The two numbers
      // stay in the basis and in the sections.
      headline: `${cap(meaningOf(full.reduced).core.replace(/\.$/, ""))} - a different ask here.`,
      watch: `The personality number is ${personality.reduced}, which is how this matter meets other people.`,
      step: `Read the name as it is spelled on the birth certificate before acting on this number.`,
      takeaway: `The soul urge is ${soul.reduced}. This question's own number is ${topic.number}, and the name ${numbers.includes(topic.number) ? "already carries it" : "does not carry it"}.`,
      honesty:
        "Chaldean numerology has no timing rules at all, so it cannot say when. It reads one input, the spelling of a name.",
      timingClue: "Chaldean numerology has no timing rules, so it cannot date this.",
    }),
    system: "chaldean" as const,
    systemLabel: "Chaldean",
    topic: topic.id,
    topicLabel: topic.label,
    headline: `Name number ${full.reduced}, soul urge ${soul.reduced}, destiny ${destiny}`,
    summary: `"${clean}" adds to ${full.total}, which reduces to ${full.reduced}, with a soul urge of ${soul.reduced} and a destiny number of ${destiny}.`,
    answer: `Your name number is ${full.reduced} and your soul urge is ${soul.reduced}, from "${clean}" adding to ${full.total}. Your psychic number is ${psychic} and your destiny number is ${destiny}. For ${topic.label.toLowerCase()} the theme number read for the matter is ${topic.number}, which ${[full.reduced, soul.reduced, personality.reduced, psychic, destiny].includes(topic.number) ? `is already among your numbers: ${meaningOf(topic.number).inMatter}` : `is not among your numbers (${[full.reduced, soul.reduced, personality.reduced, psychic, destiny].join(", ")})`}.`,
    evidence: [
      `Name: ${clean}`,
      `Name number ${full.reduced} from ${full.total}`,
      `Soul urge ${soul.reduced} from ${soul.total}`,
      `Personality ${personality.reduced} from ${personality.total}`,
      `Psychic ${psychic}, destiny ${destiny}`,
    ],
    sections,
    disclaimer: DISCLAIMER,
    source: "computed" as const,
  };
}
