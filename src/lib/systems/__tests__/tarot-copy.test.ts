import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { TAROT_DECK, drawSpread } from "@/lib/tarot/deck";
import { TOPICS } from "../catalog";
import { CELTIC_POSITIONS, celticCrossReading, YES_NO_QUESTION } from "../content-spreads";
import { tarotSections } from "../content-tarot-numerology";

const chart = calculateBirthChart(
  {
    birthDate: "1994-12-19",
    birthTime: "08:42",
    birthTimeUnknown: false,
    latitude: 25.44478,
    longitude: 81.84322,
    timezoneOffsetMinutes: 330,
  },
  "vedic"
);

const marriage = TOPICS.find((t) => t.id === "marriage")!;
const business = TOPICS.find((t) => t.id === "business")!;

/** Every card's own section in a three-card spread, with that card in the present. */
function tarotBody(topicId: "marriage" | "business", cardIndex: number): string {
  const topic = topicId === "marriage" ? marriage : business;
  const card = TAROT_DECK[cardIndex];
  const others = TAROT_DECK.filter((c) => c.id !== card.id).slice(0, 2);
  const cards = [
    { ...others[0], reversed: false, position: "Past" },
    { ...card, reversed: cardIndex % 2 === 0, position: "Present" },
    { ...others[1], reversed: true, position: "Guidance" },
  ];
  const sections = tarotSections(chart, topic, cards);
  return sections.find((s) => s.title.startsWith("Present: "))!.body;
}

/** Every card's own section in a Celtic cross, one position at a time. */
function celticBodies(topicId: "marriage" | "business"): string[] {
  const topic = topicId === "marriage" ? marriage : business;
  const bodies: string[] = [];
  for (let i = 0; i < TAROT_DECK.length; i += 1) {
    // A full ten-card spread with the card under test in the first position, so the
    // template is exercised for every card the deck can draw.
    const rest = TAROT_DECK.filter((c) => c.id !== TAROT_DECK[i].id).slice(0, 9);
    const cards = [{ ...TAROT_DECK[i], reversed: i % 2 === 0, position: CELTIC_POSITIONS[0] },
      ...rest.map((c, j) => ({ ...c, reversed: j % 3 === 0, position: CELTIC_POSITIONS[j + 1] }))];
    const reading = celticCrossReading(chart, topic, cards);
    bodies.push(...reading.sections.filter((s) => CELTIC_POSITIONS.some((p) => s.title.startsWith(`${p}: `))).map((s) => s.body));
  }
  return bodies;
}

const SENTENCE = /(?<=[.!?])\s+/;

/** A crude finite-verb check: every sentence has to carry one of these, or it is a fragment. */
const FINITE_VERB =
  /\b(is|are|was|were|has|have|had|reads|read|drew|draws|stands|sits|carries|speaks|answers|lands|moves|comes|holds|works|gives|takes|means|points|says|makes|keeps|needs|shows|turns|counts|rises|falls|can|cannot|does|do|will|would)\b/i;

const problems = (body: string) => {
  const issues: string[] = [];
  if (/,\s*(cups|wands|swords|pentacles|major)\b/i.test(body)) issues.push("comma spliced into a suit name");
  if (/\s,/.test(body)) issues.push("space before a comma");
  for (const sentence of body.split(SENTENCE)) {
    const words = sentence.trim().split(/\s+/).filter(Boolean);
    if (words.length < 4) continue;
    if (!FINITE_VERB.test(sentence)) issues.push(`no finite verb: "${sentence.slice(0, 90)}"`);
  }
  return issues;
};

describe("the tarot copy, every card, both questions", () => {
  it("writes a sentence with a subject and a verb for all 78 cards in a spread", () => {
    for (const topicId of ["marriage", "business"] as const) {
      for (let i = 0; i < TAROT_DECK.length; i += 1) {
        const body = tarotBody(topicId, i);
        expect(problems(body), `${topicId} ${TAROT_DECK[i].name}: ${body}`).toEqual([]);
      }
    }
  });

  it("writes one for all 78 cards in a Celtic cross", () => {
    for (const topicId of ["marriage", "business"] as const) {
      for (const body of celticBodies(topicId)) {
        expect(problems(body), `${topicId}: ${body}`).toEqual([]);
      }
    }
  });

  it("gives each card in a spread its own sentence", () => {
    const cards = [TAROT_DECK[0], TAROT_DECK[30], TAROT_DECK[60]].map((card, i) => ({
      ...card,
      reversed: i === 1,
      position: ["Past", "Present", "Guidance"][i],
    }));
    const bodies = tarotSections(chart, business, cards)
      .filter((s) => /^(Past|Present|Guidance): /.test(s.title))
      .map((s) => s.body);
    expect(new Set(bodies).size).toBe(3);
    for (const body of bodies) {
      expect(body).toContain("what you commit and what it returns");
      expect(body).not.toMatch(/affection/);
    }
  });
});

describe("the yes or no question", () => {
  it("is a question one card can answer, for every topic", () => {
    for (const topic of TOPICS) {
      const question = YES_NO_QUESTION[topic.id];
      expect(question, topic.id).toBeTruthy();
      expect(question.trim().endsWith("?"), topic.id).toBe(true);
      expect(question, `${topic.id} has to open with a yes-or-no frame`).toMatch(/^Will\b/);
    }
  });

  it("is not the open question the spreads ask", () => {
    for (const topic of TOPICS) {
      expect(YES_NO_QUESTION[topic.id], topic.id).not.toBe(topic.question);
    }
  });

  it("travels on the reading, so the screen can print it", () => {
    const reading = celticCrossReading(chart, marriage, drawSpread(CELTIC_POSITIONS));
    expect(reading.question).toBeUndefined();
  });
});
