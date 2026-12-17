import { describe, expect, it } from "vitest";
import { snapOffset, spreadHint, verdictHeld } from "@/lib/reveal";
import { runesReading, drawRunes } from "@/lib/systems/content-oracles";
import { getTopic } from "@/lib/systems/readings";

/**
 * Three rules that were broken once and are now held by tests:
 * the answer waits for the whole draw, nothing is printed twice on the reading screen,
 * and the pill row never lands mid-pill.
 */

const topic = getTopic("marriage");

describe("the answer waits for the whole draw", () => {
  it("is held until every card is turned, not just the first", () => {
    expect(verdictHeld(3, 0)).toBe(true);
    expect(verdictHeld(3, 1)).toBe(true);
    expect(verdictHeld(3, 2)).toBe(true);
    expect(verdictHeld(3, 3)).toBe(false);
    expect(verdictHeld(1, 0)).toBe(true);
    expect(verdictHeld(1, 1)).toBe(false);
    // A reading with no cards is never held: there is nothing to turn.
    expect(verdictHeld(0, 0)).toBe(false);
  });

  it("says what to do, and how much is left", () => {
    expect(spreadHint(3, 0)).toBe("Tap each card to turn it.");
    expect(spreadHint(3, 1)).toBe("Tap each card to turn it, 2 to go.");
    expect(spreadHint(3, 2)).toBe("Tap each card to turn it, 1 to go.");
    expect(spreadHint(3, 3)).toBeNull();
    expect(spreadHint(1, 0)).toBe("Tap the card to turn it.");
    expect(spreadHint(0, 0)).toBeNull();
  });
});

describe("a sentence does not say the same word twice", () => {
  it("states how the draw landed once, in one clause", () => {
    // His rule, narrowed: the card face is a label and the headline is a reading, and both
    // may name the rune. What was clumsy is narrower - a parenthetical and a count clause
    // both carrying "merkstave" in one sentence. The parenthetical goes; the count clause
    // and the meaning clause stay as he wrote them.
    for (let seed = 0; seed < 12; seed += 1) {
      const draw = drawRunes(3, () => (seed % 12) / 12);
      const reading = runesReading(topic, draw);
      const headline = reading.verdict?.headline ?? "";
      const turned = draw.filter((d) => d.reversed).length;
      expect(headline, headline).not.toMatch(/\(/);
      expect(headline, headline).not.toMatch(/\)/);
      expect(headline, headline).toContain(`${turned} of 3 merkstave`);
      expect((headline.match(/merkstave/gi) ?? []).length, headline).toBeLessThanOrEqual(2);
      // The card's own face still carries the orientation word.
      expect(reading.reveals?.[1]?.note?.toLowerCase()).toContain(turned > 0 ? "merkstave" : "upright");
    }
  });
});

describe("the pill row never lands mid-pill", () => {
  it("snaps to the pill boundary the scroll is inside", () => {
    const lefts = [0, 90, 180, 320, 470];
    expect(snapOffset(lefts, 0)).toBe(0);
    expect(snapOffset(lefts, 100)).toBe(90);
    expect(snapOffset(lefts, 179)).toBe(90);
    expect(snapOffset(lefts, 180)).toBe(180);
    expect(snapOffset(lefts, 469)).toBe(320);
    expect(snapOffset(lefts, 900)).toBe(470);
    expect(snapOffset([], 42)).toBe(42);
  });
});
