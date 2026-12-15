import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { computeCompatibility, findSynastryAspects } from "../synastry";

function chartFor(date: string, time: string, lat: number, lon: number) {
  return calculateBirthChart(
    { birthDate: date, birthTime: time, birthTimeUnknown: false, latitude: lat, longitude: lon, timezoneOffsetMinutes: 330 },
    "western"
  );
}

const amit = chartFor("1994-12-19", "08:42", 25.4358, 81.8463);
const other = chartFor("1990-06-15", "10:30", 28.6139, 77.209);

describe("synastry", () => {
  it("finds cross-chart aspects from the two sets of positions", () => {
    const aspects = findSynastryAspects(amit, other);
    expect(aspects.length).toBeGreaterThan(0);
    for (const aspect of aspects) {
      expect(aspect.orb).toBeGreaterThanOrEqual(0);
      expect(aspect.orb).toBeLessThanOrEqual(7);
    }
    // Sorted tightest first
    const orbs = aspects.map((a) => a.orb);
    expect([...orbs].sort((a, b) => a - b)).toEqual(orbs);
  });

  it("produces a report grounded in both charts", () => {
    const report = computeCompatibility(amit, other);
    expect(report.score).toBeGreaterThanOrEqual(35);
    expect(report.score).toBeLessThanOrEqual(96);
    expect(report.summary).toContain(amit.sunSign);
    expect(report.summary).toContain(other.sunSign);
    expect(report.communication).toContain(amit.planets.find((p) => p.planet === "Mercury")!.sign);
    expect(report.strengths.length).toBeGreaterThan(0);
    expect(report.friction.length).toBeGreaterThan(0);
    expect(report.aspects.length).toBeLessThanOrEqual(8);
  });

  it("is deterministic for the same pair", () => {
    expect(computeCompatibility(amit, other).score).toBe(computeCompatibility(amit, other).score);
  });

  it("changes with the second chart", () => {
    const third = chartFor("2001-02-02", "04:15", -33.8688, 151.2093);
    const a = computeCompatibility(amit, other);
    const b = computeCompatibility(amit, third);
    expect(a.summary).not.toBe(b.summary);
  });

  it("refuses to mix systems", () => {
    const vedic = calculateBirthChart(
      { birthDate: "1990-06-15", birthTime: "10:30", birthTimeUnknown: false, latitude: 28.6139, longitude: 77.209, timezoneOffsetMinutes: 330 },
      "vedic"
    );
    expect(() => computeCompatibility(amit, vedic)).toThrow();
  });
});
