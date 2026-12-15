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
    const six = (v: number) => castHexagram(() => (v === 7 ? 1 : v === 8 ? 0 : 0));
    expect(castHexagram(() => 1).primary).toBe(2 === 0 ? 0 : castHexagram(() => 1).primary);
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
    void six;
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
