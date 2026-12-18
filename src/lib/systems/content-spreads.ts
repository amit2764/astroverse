import type { BirthChartResult } from "@/lib/astrology/types";
import type { DrawnTarotCard } from "@/lib/tarot/deck";
import { cardViews, drawSpread } from "@/lib/tarot/deck";
import type { Topic } from "./readings";
import type { ReadingSection } from "./lore";
import { composeVerdict } from "./verdict";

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

/** What each suit is the ground of, for the sentence that places a card in the matter. */
const SUIT_GROUND: Record<string, string> = {
  Cups: "feeling and relationship",
  Wands: "drive and action",
  Swords: "thought and speech",
  Pentacles: "money, body and work",
};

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
      body: `Ten cards from the full 78-card deck, drawn without repeats and laid in the ten positions of the [[celtic-cross]]. The first six are the matter and its setting; the last four are you in it, the people around it, what you want and dread, and where it lands.`,
      cites: cards.map((c) => `${c.position}: ${name(c)}`),
    },
    ...cards.map((c): ReadingSection => ({
      title: `${c.position}: ${name(c)}`,
      body: (() => {
        // The card's own meaning carries its keyword; this second paragraph says where
        // the card sits in the matter. An earlier version spliced the keyword list into
        // a clause ("that reads as test, pentacles in the part of the matter"), which
        // had no subject and no verb.
        const ground = SUIT_GROUND[suitOf(c)];
        const placement = ground
          ? `the suit is ${suitOf(c).toLowerCase()}, so the card sits in the ${ground} part of the matter`
          : "it is a major arcana card, so it is read as a turning point rather than as the texture of a week";
        return `In the position of ${c.position.toLowerCase()}, which stands for ${POSITION_MEANING[c.position]}, you drew ${name(c)}: ${meaning(c).toLowerCase()}\n\nIn a ${topic.label.toLowerCase()} question, ${placement}.`;
      })(),
      cites: [`${c.position}: ${name(c)}`, `Keywords: ${c.keywords.join(", ")}`],
    })),
    {
      title: "The pattern across all ten",
      // Said the way a person would: how many came up the right way, and how many are
      // major cards, which is what "upright" and "major arcana" were standing in for.
      body: `${upright} of the ten cards came up the right way and ${10 - upright} came up upside down. ${majors === 0 ? "None of them is a major card, so this is ordinary circumstance rather than a turning point" : majors >= 4 ? `${majors} of them are major cards, which is a lot: the matter carries weight beyond the everyday` : `${majors} of them are major cards, a normal share for a ten-card spread`}. By suit: ${suitCounts.map(([s, n]) => `${n} ${s.toLowerCase()}`).join(", ")}.\n\nThe suit that leads says what kind of question this has turned out to be.`,
      cites: [`Upright: ${upright} of 10`, `Major arcana: ${majors}`, ...suitCounts.map(([s, n]) => `${s}: ${n}`)],
    },
    {
      title: "What this cannot answer",
      body: `A Celtic cross describes a situation and its likely drift; it cannot give a date, name a person or promise the outcome card. The outcome position, ${name(outcome)}, is where the matter lands if nothing changes, and the point of seeing it is to decide whether to change something. Card meanings here are short, composed from rank and suit for the minors, not full traditional texts. No chart facts are computed for the cards.`,
      cites: ["Tarot is not astronomy: the chart is not used to choose or read these cards"],
      limit: true,
    },
  ];

  const spreadLean: "supportive" | "mixed" | "challenging" =
    upright >= 7 ? "supportive" : upright <= 3 ? "challenging" : "mixed";

  return {
    verdict: composeVerdict({
      topicId: topic.id,
      lean: spreadLean,
      confidence: "low",
      window: null,
      // The two cards that matter, one clause each, no colon.
      headline: `${cards[0].name} starts it - ${outcome.name} ends it.`,
      watch: `${name(cards[1])} sits in the challenge position, and that is what the spread says has to move.`,
      step: `Change one thing the challenge card names before the outcome card can land.`,
      takeaway: `The challenge position holds ${name(cards[1])}, and ${upright} of the ten landed upright, which is the balance the whole cross is read against.`,
      honesty:
        "A ten-card spread gives no date, and one draw cannot be checked against another. Read it as a description of the situation and its drift.",
      timingClue: "A ten-card spread gives no date; it describes the situation and its drift.",
    }),
    headline: `${name(cards[0])} crossed by ${name(cards[1])}`,
    summary: `Celtic cross for ${topic.label.toLowerCase()}: present ${name(cards[0])}, challenge ${name(cards[1])}, outcome ${name(outcome)}.`,
    answer: `The matter sits in ${name(cards[0])}, crossed by ${name(cards[1])}. If nothing changes it lands at ${name(outcome)}: ${meaning(outcome).toLowerCase()}`,
    evidence: cards.map((c) => `${c.position}: ${name(c)}`).concat(`${chart.sunSign} Sun, for reference only`),
    sections,
    cards: cardViews(cards),
    // The cross is read against the topic's own open question, so it carries none.
    question: undefined,
  };
}

/** A yes-or-no method needs a question one card can answer, so each topic has its own
 *  rather than borrowing the open question the tarot spread asks. */
export const YES_NO_QUESTION: Record<Topic["id"], string> = {
  marriage: "Will I marry someone I already know?",
  business: "Will this business be worth the money and effort I am putting into it?",
  career: "Will this job give me the recognition I am working for?",
  study: "Will this course of study take me where I want to go?",
  relationships: "Will this relationship still be standing a year from now?",
  health: "Will my health hold up through the next few months?",
  money: "Will the money I am owed arrive?",
  family: "Will the disagreement in my family settle this year?",
};

export function yesNoReading(topic: Topic, cards: DrawnTarotCard[] = drawSpread(["The answer"])) {
  const card = cards[0];
  const major = card.arcana === "Major";
  const call = card.reversed ? "No" : "Yes";
  const strength = major ? "emphatically" : "plainly";
  const sections: ReadingSection[] = [
    {
      title: "The card",
      body: `One card, from the full 78-card deck: ${name(card)}. By the common convention a card that lands [[upright]] answers yes and one that lands [[reversed]] answers no, and a [[major-arcana|major arcana]] card says it ${strength}.\n\n${meaning(card)}`,
      cites: [`Card: ${name(card)}`, `Arcana: ${card.arcana}`, "One card from 78, upright or reversed"],
    },
    {
      title: "The rule, and how far to trust it",
      body: `Yes or no here is one rule: upright is yes, reversed is no. It is a coin with a story attached, because the draw is random and the orientation is a 50% chance. Asked again, it can say the opposite, and neither answer is more true. It is useful for noticing how you react to the answer, not for deciding.`,
      cites: ["Rule: upright yes, reversed no", "Orientation chance: 50%"],
      limit: true,
    },
  ];
  return {
    cards: cardViews(cards),
    question: YES_NO_QUESTION[topic.id],
    headline: `${call}, ${strength}: ${name(card)}`,
    summary: `One card for ${topic.label.toLowerCase()}: ${name(card)}, which is a ${call.toLowerCase()} by the upright and reversed rule.`,
    answer: `${call}. The card is ${name(card)}, ${meaning(card).toLowerCase()}`,
    verdict: composeVerdict({
      topicId: topic.id,
      lean: card.reversed ? "challenging" : "supportive",
      confidence: "low",
      window: null,
      // No colon, and the orientation is said plainly.
      headline: `${card.name}${card.name.includes(" ") ? "" : " landed"} ${card.reversed ? "upside down" : "right way up"} - that reads ${call.toLowerCase()}.`,
      watch: `The card is ${card.arcana.toLowerCase()} arcana, so the answer carries ${strength.toLowerCase()} weight.`,
      step: `Treat the ${call.toLowerCase()} as this week's answer, not a permanent one.`,
      takeaway: `${meaning(card)}`,
      decision: {
        pill: call.toUpperCase(),
        qualifier: card.reversed ? "the card landed reversed" : "the card landed upright",
      },
      honesty:
        "One card is one coin with a story attached: the only input is which way it landed, so it says nothing about when, and asking again can say the opposite.",
      timingClue: "One card says which way, not when.",
    }),
    evidence: [`Card: ${name(card)}`, "Rule: upright yes, reversed no"],
    sections,
  };
}
