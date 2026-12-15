import { describe, expect, it } from "vitest";
import { moonSignDays } from "../daily";

const days = moonSignDays(new Date("2026-12-15T09:00:00+05:30"), 24.2);

describe("daily by Moon sign", () => {
  it("covers all twelve signs once", () => {
    expect(days).toHaveLength(12);
    expect(new Set(days.map((d) => d.sign)).size).toBe(12);
  });

  it("gives every sign a house from 1 to 12 for the Moon and the Sun", () => {
    for (const d of days) {
      expect(d.moonHouse).toBeGreaterThanOrEqual(1);
      expect(d.moonHouse).toBeLessThanOrEqual(12);
      expect(d.sunHouse).toBeGreaterThanOrEqual(1);
      expect(d.sunHouse).toBeLessThanOrEqual(12);
      expect(d.moonTheme.length).toBeGreaterThan(5);
    }
  });

  it("puts one sign with the Moon in its own first house", () => {
    expect(days.filter((d) => d.moonHouse === 1)).toHaveLength(1);
    expect(days.filter((d) => d.sunHouse === 1)).toHaveLength(1);
  });

  it("keeps the houses stepping by one across the signs", () => {
    for (let i = 1; i < days.length; i++) {
      const prev = days[i - 1].moonHouse;
      expect(days[i].moonHouse).toBe(((prev - 2 + 12) % 12) + 1);
    }
  });
});
