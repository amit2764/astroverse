import type { BirthChartResult } from "@/lib/astrology/types";
import type { DrawnTarotCard } from "@/lib/tarot/deck";
import { drawSpread } from "@/lib/tarot/deck";
import type { Topic } from "./readings";
import type { ReadingSection } from "./lore";

export const CELTIC_POSITIONS = [
  "The present", "The challenge", "The foundation", "The recent past", "The crown",
  "The near future", "The self", "The surroundings", "Hopes and fears", "The outcome",
];

const POSITION_MEANING: Record<string, string> = {
  "The present": "what the matter is at its centre right now",
  "The challenge": "what crosses it, the thing it has to get past",
  "The foundation": "what it rests on, below awareness",
  "The recent past": "what is just ending or has just happened",
  "The crown": "what you are aiming at, or the best that could happen",
  "The near future": "what is coming in the next stretch",
  "The self": "how you stand in this matter",
  "The surroundings": "other people and circumstances around it",
  "Hopes and fears": "what you want and dread at once",
  "The outcome": "where it lands if nothing changes",
};

const name = (c: DrawnTarotCard) => `${c.name}${c.reversed ? " reversed" : ""}`;
const meaning = (c: DrawnTarotCard) => (c.reversed ? c.reversedMeaning : c.uprightMeaning);

function suitOf(c: DrawnTarotCard): string {
  const m = c.name.match(/of (Cups|Wands|Swords|Pentacles)$/);
  return m ? m[1] : "Major";
}

export function celticCrossReading(chart: BirthChartResult, topic: Topic, cards: DrawnTarotCard[] = drawSpread(CELTIC_POSITIONS)) {
  const majors = cards.filter((c) => c.arcana === "Major").length;
  const upright = cards.filter((c) => !c.reversed).length;
  const counts: Record<string, number> = {};
  for (const c of cards) counts[suitOf(c)] = (counts[suitOf(c)] ?? 0) + 1;
  const suitCounts = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const outcome = cards[9];

  const sections: ReadingSection[] = [
    {
      title: "The draw",
      body: `Ten cards were drawn without repeats from the full 78-card deck on the server with a cryptographic random source, each upright or reversed with equal chance, and laid in the ten positions of the [[celtic-cross]]. This is a real [[spread]], not a selection, and a new draw gives different cards.`,
      cites: cards.map((c) => `${c.position}: ${name(c)}`),
    },
    ...cards.map((c): ReadingSection => ({
      title: `${c.position}: ${name(c)}`,
      body: `In the position of ${c.position.toLowerCase()}, which stands for ${POSITION_MEANING[c.position]}, you drew ${name(c)}: ${meaning(c).toLowerCase()}\n\nFor ${topic.label.toLowerCase()} that reads as ${c.keywords.join(", ").toLowerCase()} in the part of the matter this position covers.`,
      cites: [`${c.position}: ${name(c)}`, `Keywords: ${c.keywords.join(", ")}`],
    })),
    {
      title: "The pattern across all ten",
      body: `${upright} of 10 cards are [[upright]] and ${10 - upright} [[reversed]]. ${majors} are [[major-arcana|major arcana]], ${majors >= 4 ? "which is a lot: the matter carries weight beyond the everyday" : majors === 0 ? "so this is ordinary circumstance rather than a turning point" : "a normal share for a ten-card spread"}. By [[suits]]: ${suitCounts.map(([s, n]) => `${n} ${s.toLowerCase()}`).join(", ")}.\n\nThe suit that leads says what kind of question this has turned out to be.`,
      cites: [`Upright: ${upright} of 10`, `Major arcana: ${majors}`, ...suitCounts.map(([s, n]) => `${s}: ${n}`)],
    },
    {
      title: "What this cannot answer",
      body: `A Celtic cross describes a situation and its likely drift; it cannot give a date, name a person or promise the outcome card. The outcome position, ${name(outcome)}, is where the matter lands if nothing changes, and the point of seeing it is to decide whether to change something. Card meanings here are short, composed from rank and suit for the minors, not full traditional texts. No chart facts are computed for the cards.`,
      cites: ["Tarot is not astronomy: the chart is not used to choose or read these cards"],
      limit: true,
    },
  ];

  return {
    headline: `${name(cards[0])} crossed by ${name(cards[1])}`,
    summary: `Celtic cross for ${topic.label.toLowerCase()}: present ${name(cards[0])}, challenge ${name(cards[1])}, outcome ${name(outcome)}.`,
    answer: `The matter sits in ${name(cards[0])}, crossed by ${name(cards[1])}. If nothing changes it lands at ${name(outcome)}: ${meaning(outcome).toLowerCase()}`,
    evidence: cards.map((c) => `${c.position}: ${name(c)}`).concat(`${chart.sunSign} Sun, for reference only`),
    sections,
    cards,
  };
}

export function yesNoReading(topic: Topic, cards: DrawnTarotCard[] = drawSpread(["The answer"])) {
  const card = cards[0];
  const major = card.arcana === "Major";
  const call = card.reversed ? "No" : "Yes";
  const strength = major ? "emphatically" : "plainly";
  const sections: ReadingSection[] = [
    {
      title: "The card",
      body: `One card was drawn from the full 78-card deck on the server: ${name(card)}. By the common convention a card that lands [[upright]] answers yes and one that lands [[reversed]] answers no, and a [[major-arcana|major arcana]] card says it ${strength}.\n\n${meaning(card)}`,
      cites: [`Card: ${name(card)}`, `Arcana: ${card.arcana}`, "Draw: crypto.randomInt, one card from 78"],
    },
    {
      title: "The rule, and how far to trust it",
      body: `Yes or no here is one rule: upright is yes, reversed is no. It is a coin with a story attached, because the draw is random and the orientation is a 50% chance. Asked again, it can say the opposite, and neither answer is more true. It is useful for noticing how you react to the answer, not for deciding.`,
      cites: ["Rule: upright yes, reversed no", "Orientation chance: 50%"],
      limit: true,
    },
  ];
  return {
    headline: `${call}, ${strength}: ${name(card)}`,
    summary: `One card for ${topic.label.toLowerCase()}: ${name(card)}, which is a ${call.toLowerCase()} by the upright and reversed rule.`,
    answer: `${call}. The card is ${name(card)}, ${meaning(card).toLowerCase()}`,
    verdict: {
      call,
      confidence: "low" as const,
      reasoning: `The only input is whether one random card landed upright (${!card.reversed ? "it did" : "it did not"}). That is not evidence about your question, so confidence is deliberately low.`,
    },
    evidence: [`Card: ${name(card)}`, "Rule: upright yes, reversed no"],
    sections,
  };
}
