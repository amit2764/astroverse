import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "../engine";
import { gunMilan } from "../match";

function chart(date: string, time: string) {
  return calculateBirthChart(
    {
      birthDate: date,
      birthTime: time,
      birthTimeUnknown: false,
      latitude: 25.44478,
      longitude: 81.84322,
      timezoneOffsetMinutes: 330,
    },
    "vedic"
  );
}

describe("gun milan", () => {
  const a = chart("1990-06-15", "14:20");
  const b = chart("1992-03-08", "06:05");

  it("scores eight kootas out of thirty-six", () => {
    const m = gunMilan(a, b);
    expect(m.kootas).toHaveLength(8);
    expect(m.kootas.map((k) => k.max)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(m.outOf).toBe(36);
    expect(m.total).toBeGreaterThanOrEqual(0);
    expect(m.total).toBeLessThanOrEqual(36);
    expect(m.total).toBe(Number(m.kootas.reduce((s, k) => s + k.score, 0).toFixed(1)));
  });

  it("states the rule behind every koota", () => {
    const m = gunMilan(a, b);
    for (const koota of m.kootas) {
      expect(koota.rule.length).toBeGreaterThan(30);
      expect(koota.detail.length).toBeGreaterThan(20);
    }
  });

  it("is symmetric in the total when the same two charts are swapped", () => {
    const m1 = gunMilan(a, b);
    const m2 = gunMilan(b, a);
    // Varna and Gana are directional by tradition, so only the totals are close.
    expect(Math.abs(m1.total - m2.total)).toBeLessThanOrEqual(2);
  });
});
