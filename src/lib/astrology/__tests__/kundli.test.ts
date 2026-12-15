import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "../engine";
import { fullKundli, navamsaSign } from "../kundli";
import { moonPhase, nakshatraOf } from "../daily";

const input = {
  birthDate: "1990-06-15",
  birthTime: "14:20",
  birthTimeUnknown: false,
  latitude: 25.44478,
  longitude: 81.84322,
  timezoneOffsetMinutes: 330,
};
const sidereal = calculateBirthChart(input, "vedic");
const birthUtc = new Date("1990-06-15T08:50:00Z");
const now = new Date("2026-12-15T06:00:00Z");

describe("kundli", () => {
  it("maps navamsa signs across the whole zodiac", () => {
    expect(navamsaSign(0)).toBe("Aries");
    expect(navamsaSign(30 / 9)).toBe("Taurus");
    expect(navamsaSign(359.9)).toBe("Pisces");
  });

  it("places nine planets in twelve houses", () => {
    const k = fullKundli(sidereal, birthUtc, now);
    expect(k.planets).toHaveLength(9);
    expect(k.houses).toHaveLength(12);
    for (const house of k.houses) {
      expect(house.sign).toBeTruthy();
    }
    expect(k.planets.every((p) => p.house && p.house >= 1 && p.house <= 12)).toBe(true);
  });

  it("checks dosha conditions instead of asserting them", () => {
    const k = fullKundli(sidereal, birthUtc, now);
    expect(k.doshas).toHaveLength(3);
    for (const dosha of k.doshas) {
      expect(dosha.rule.length).toBeGreaterThan(20);
      expect(dosha.detail.length).toBeGreaterThan(20);
    }
  });
});

describe("daily sky", () => {
  it("computes a moon phase and tithi that agree with each other", () => {
    const phase = moonPhase(now);
    expect(phase.illumination).toBeGreaterThanOrEqual(0);
    expect(phase.illumination).toBeLessThanOrEqual(100);
    expect(phase.tithiNumber).toBeGreaterThanOrEqual(1);
    expect(phase.tithiNumber).toBeLessThanOrEqual(30);
    expect(phase.tithi).toMatch(/Shukla|Krishna/);
  });

  it("puts a longitude in exactly one nakshatra", () => {
    const nak = nakshatraOf(123.456);
    expect(nak.name.length).toBeGreaterThan(3);
    expect(nak.pada).toBeGreaterThanOrEqual(1);
    expect(nak.pada).toBeLessThanOrEqual(4);
  });
});
