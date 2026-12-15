import { describe, expect, it } from "vitest";
import { getMoonPhase } from "../moon";

describe("moon phase", () => {
  it("computes the phase from the ephemeris rather than a fixed value", () => {
    const phase = getMoonPhase(new Date("2026-12-15T04:30:00Z"));
    expect(phase.phaseAngle).toBeGreaterThan(66);
    expect(phase.phaseAngle).toBeLessThan(68);
    expect(phase.illumination).toBeGreaterThan(0.28);
    expect(phase.illumination).toBeLessThan(0.33);
    expect(phase.waxing).toBe(true);
    expect(phase.name).toBe("Waxing Crescent");
    expect(phase.daysToFullMoon).toBeGreaterThan(0);
    expect(phase.daysToFullMoon).toBeLessThan(30);
  });

  it("gives a different phase a week later", () => {
    const a = getMoonPhase(new Date("2026-12-15T04:30:00Z"));
    const b = getMoonPhase(new Date("2026-12-22T04:30:00Z"));
    expect(Math.abs(a.phaseAngle - b.phaseAngle)).toBeGreaterThan(30);
    expect(a.name).not.toBe(b.name);
  });
});
