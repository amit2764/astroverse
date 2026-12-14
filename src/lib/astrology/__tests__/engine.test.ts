import { describe, it, expect } from "vitest";
import { calculateBirthChart, getLahiriAyanamsa } from "../engine";

describe("Astrology Calculation Engine", () => {
  it("calculates Western Tropical chart with known birth time", () => {
    const chart = calculateBirthChart(
      {
        birthDate: "1994-10-14",
        birthTime: "08:42",
        birthTimeUnknown: false,
        latitude: 51.5074,
        longitude: -0.1278,
        timezoneOffsetMinutes: 60,
      },
      "western"
    );

    expect(chart.system).toBe("western");
    expect(chart.ayanamsa).toBeNull();
    expect(chart.sunSign).toBe("Libra");
    expect(chart.accuracyLimited).toBe(false);
    expect(chart.ascendantSign).not.toBeNull();
    expect(chart.houses).toHaveLength(12);
    expect(chart.planets.length).toBe(10);
  });

  it("calculates Vedic Sidereal chart with Lahiri ayanamsa and Nakshatra", () => {
    const chart = calculateBirthChart(
      {
        birthDate: "1994-10-14",
        birthTime: "08:42",
        birthTimeUnknown: false,
        latitude: 51.5074,
        longitude: -0.1278,
        timezoneOffsetMinutes: 60,
      },
      "vedic"
    );

    expect(chart.system).toBe("vedic");
    expect(chart.ayanamsa).toBe("lahiri");
    expect(chart.ayanamsaDegrees).toBeGreaterThan(23);
    expect(chart.sunSign).toBe("Virgo"); // ~21° Libra - ~23.8° Lahiri = ~27° Virgo
    expect(chart.planets[0].nakshatra).toBeDefined();
  });

  it("marks accuracyLimited and omits Ascendant/houses when birth time is unknown", () => {
    const chart = calculateBirthChart(
      {
        birthDate: "1994-10-14",
        birthTime: null,
        birthTimeUnknown: true,
        latitude: 51.5074,
        longitude: -0.1278,
      },
      "western"
    );

    expect(chart.accuracyLimited).toBe(true);
    expect(chart.ascendantSign).toBeNull();
    expect(chart.houses).toHaveLength(0);
  });

  it("computes Lahiri ayanamsa near 23.85° at J2000", () => {
    const ayanamsa = getLahiriAyanamsa(new Date("2000-01-01T12:00:00Z"));
    expect(ayanamsa).toBeCloseTo(23.853, 2);
  });
});
