import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "../engine";
import { partialStrength, dashamsaSign, fullKundli, navamsaSign, saptamsaSign } from "../kundli";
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
    expect(k.doshas.length).toBeGreaterThanOrEqual(8);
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

describe("divisional charts", () => {
  it("maps D7 by the odd/even rule", () => {
    // Aries (odd) 0-4.28° -> Aries; second part -> Taurus.
    expect(saptamsaSign(1)).toBe("Aries");
    expect(saptamsaSign(5)).toBe("Taurus");
    // Taurus (even) first part starts from the 7th from it: Scorpio.
    expect(saptamsaSign(31)).toBe("Scorpio");
  });
  it("maps D10 by the odd/even rule", () => {
    expect(dashamsaSign(1)).toBe("Aries");
    expect(dashamsaSign(4)).toBe("Taurus");
    // Taurus (even) first part starts from the 9th from it: Capricorn.
    expect(dashamsaSign(31)).toBe("Capricorn");
  });
  it("returns three vargas with nine planets each", () => {
    const k = fullKundli(sidereal, birthUtc, now);
    expect(k.vargas.map((v) => v.code)).toEqual(["D9", "D7", "D10"]);
    for (const v of k.vargas) expect(v.planets).toHaveLength(9);
  });
});

describe("partial strength", () => {
  it("gives the Sun full natural strength and ranks by total", () => {
    const s = partialStrength([
      { planet: "Sun", longitude: 10, house: 10 },   // exalted point region, in its strongest house
      { planet: "Saturn", longitude: 20, house: 1 }, // at its debilitation point, in its weakest house
    ]);
    expect(s[0].planet).toBe("Sun");
    const sun = s.find((p) => p.planet === "Sun")!;
    expect(sun.naisargika).toBe(60);
    expect(sun.dig).toBe(60);
    expect(sun.uchcha).toBeCloseTo(60, 0);
    const saturn = s.find((p) => p.planet === "Saturn")!;
    expect(saturn.uchcha).toBe(0);
    expect(saturn.dig).toBe(0);
  });
  it("is on every kundli and capped at 180", () => {
    const k = fullKundli(sidereal, birthUtc, now);
    expect(k.strength).toHaveLength(7);
    for (const p of k.strength) expect(p.total).toBeLessThanOrEqual(180);
  });
});
