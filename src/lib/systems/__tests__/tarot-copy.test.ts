import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { TAROT_DECK } from "@/lib/tarot/deck";
import { TOPICS } from "../catalog";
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

const topic = TOPICS.find((t) => t.id === "business")!;

/** The section that reads one card, given a spread with that card in the present. */
const sectionFor = (cardId: string) => {
  const card = TAROT_DECK.find((c) => c.id === cardId)!;
  const others = TAROT_DECK.filter((c) => c.id !== cardId).slice(0, 2);
  const cards = [
    { ...others[0], reversed: false, position: "Past" },
    { ...card, reversed: false, position: "Present" },
    { ...others[1], reversed: true, position: "Guidance" },
  ];
  return tarotSections(chart, topic, cards).find((s) => s.title.startsWith("Present: "))!;
};

describe("the per-card basis copy", () => {
  it("never splices a two-word keyword into the possessive", () => {
    for (const card of TAROT_DECK) {
      const body = sectionFor(card.id).body;
      // "this card's mastery is read", never "this card's mastery, inward is read".
      expect(body, card.name).toMatch(/so this card's [^.]+? is read against that rather than on its own/);
      expect(body, card.name).not.toMatch(/card's [^.]*,[^.]* is read/);
    }
  });

  it("gives each card in a spread its own sentence", () => {
    const cards = [TAROT_DECK[0], TAROT_DECK[30], TAROT_DECK[60]].map((card, i) => ({
      ...card,
      reversed: i === 1,
      position: ["Past", "Present", "Guidance"][i],
    }));
    const bodies = tarotSections(chart, topic, cards)
      .filter((s) => /^(Past|Present|Guidance): /.test(s.title))
      .map((s) => s.body);
    expect(bodies).toHaveLength(3);
    expect(new Set(bodies).size).toBe(3);
    for (const body of bodies) {
      expect(body).toContain("what you commit and what it returns");
      expect(body).not.toMatch(/affection/);
    }
  });
});
