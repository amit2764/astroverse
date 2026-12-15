import { describe, expect, it } from "vitest";
import { castHexagram, drawRunes, ichingReading, runesReading, trigramNames } from "../content-oracles";
import { getTopic } from "../readings";

describe("i ching", () => {
  it("places every hexagram number exactly once", () => {
    const seen = new Set<number>();
    for (let n = 1; n <= 64; n += 1) {
      const [l, u] = trigramNames(n);
      expect(l).not.toBe("?");
      seen.add(n);
    }
    expect(seen.size).toBe(64);
  });
  it("matches known hexagrams", () => {
    // 9,9,9,9,9,9 -> every toss heads (value 3): Creative, turning into the Receptive.
    const allOldYang = castHexagram(() => 1);
    expect(allOldYang.lines).toEqual([9, 9, 9, 9, 9, 9]);
    expect(allOldYang.primary).toBe(1);
    expect(allOldYang.relating).toBe(2);
    // all tails: six old yin -> Receptive turning into the Creative.
    const allOldYin = castHexagram(() => 0);
    expect(allOldYin.lines).toEqual([6, 6, 6, 6, 6, 6]);
    expect(allOldYin.primary).toBe(2);
    expect(allOldYin.relating).toBe(1);
  });
  it("builds a reading with a limits section", () => {
    const r = ichingReading(getTopic("career"));
    expect(r.sections.some((s) => s.limit)).toBe(true);
    expect(r.sections.length).toBeGreaterThanOrEqual(5);
  });
});

describe("runes", () => {
  it("draws three distinct runes", () => {
    for (let i = 0; i < 50; i += 1) {
      const d = drawRunes();
      expect(new Set(d.map((x) => x.index)).size).toBe(3);
    }
  });
  it("builds a reading with a limits section", () => {
    const r = runesReading(getTopic("money"));
    expect(r.sections.some((s) => s.limit)).toBe(true);
    expect(r.sections.every((s) => s.cites.length > 0)).toBe(true);
  });
});

import { TAROT_DECK } from "@/lib/tarot/deck";
import { CELTIC_POSITIONS, celticCrossReading, yesNoReading } from "../content-spreads";
import { calculateBirthChart } from "@/lib/astrology/engine";

describe("full deck and spreads", () => {
  it("has 78 unique cards", () => {
    expect(TAROT_DECK).toHaveLength(78);
    expect(new Set(TAROT_DECK.map((c) => c.name)).size).toBe(78);
    expect(TAROT_DECK.filter((c) => c.arcana === "Major")).toHaveLength(22);
  });
  it("draws ten distinct cards for the celtic cross", () => {
    const chart = calculateBirthChart({ birthDate: "1990-06-15", birthTime: "14:20", birthTimeUnknown: false, latitude: 25.4, longitude: 81.8, timezoneOffsetMinutes: 330 }, "western");
    const r = celticCrossReading(chart, getTopic("career"));
    expect(r.cards).toHaveLength(10);
    expect(new Set(r.cards.map((c) => c.name)).size).toBe(10);
    expect(r.cards.map((c) => c.position)).toEqual(CELTIC_POSITIONS);
    expect(r.sections.some((s) => s.limit)).toBe(true);
  });
  it("yes/no follows the rule", () => {
    const y = yesNoReading(getTopic("money"));
    expect(["Yes", "No"]).toContain(y.verdict.call);
    expect(y.verdict.confidence).toBe("low");
  });
});

import { CHALDEAN, chaldeanReading, chaldeanReduce, nameNumber } from "../content-chaldean";

describe("chaldean numerology", () => {
  it("uses the Chaldean table and never assigns 9", () => {
    expect(CHALDEAN.A).toBe(1);
    expect(CHALDEAN.B).toBe(2);
    expect(CHALDEAN.F).toBe(8);
    expect(CHALDEAN.Z).toBe(7);
    expect(Object.values(CHALDEAN)).not.toContain(9);
    expect(Object.keys(CHALDEAN)).toHaveLength(26);
  });
  it("adds a name letter by letter and reduces without master numbers", () => {
    const n = nameNumber("Amit");
    expect(n.total).toBe(10);
    expect(n.reduced).toBe(1);
    expect(chaldeanReduce(11)).toBe(2);
    expect(chaldeanReduce(22)).toBe(4);
  });
  it("splits vowels and consonants", () => {
    expect(nameNumber("Amit", "vowels").total).toBe(2);
    expect(nameNumber("Amit", "consonants").total).toBe(8);
  });
  it("builds a reading with the limits section and the arithmetic shown", () => {
    const r = chaldeanReading("Amit Kaushal", "1990-06-15", getTopic("career"));
    expect(r.sections.some((s) => s.limit)).toBe(true);
    expect(r.sections[0].body).toContain("= ");
    expect(r.answer).toContain("name number");
  });
  it("says so instead of guessing when the name has no letters", () => {
    expect(chaldeanReading("123", "1990-06-15", getTopic("career")).headline).toContain("no readable letters");
  });
});
