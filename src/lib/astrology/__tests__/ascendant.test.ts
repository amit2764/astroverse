import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "../engine";

/**
 * Reference ascendants computed independently of engine.ts by solving for the
 * ecliptic degree crossing the eastern horizon: for each candidate longitude the
 * equatorial coordinates are derived, the hour angle is taken against local
 * sidereal time, and the root of altitude = 0 with a negative hour angle is
 * found by bisection. If the quadrant in computeTropicalAscendant is wrong the
 * result lands 180 degrees away and every case below fails.
 *
 * Cases cover the northern tropics, a mid-northern latitude, the southern
 * hemisphere, the equator, and a high latitude above the Arctic circle.
 */
const CASES = [
  {
    name: "Prayagraj, northern tropics, 1994-12-19 08:42 IST",
    birthDate: "1994-12-19",
    birthTime: "08:42",
    timezoneOffsetMinutes: 330,
    latitude: 25.4358,
    longitude: 81.8463,
    expectedLongitude: 294.7967,
    expectedSign: "Capricorn",
  },
  {
    name: "Delhi, 1990-06-15 10:30 IST",
    birthDate: "1990-06-15",
    birthTime: "10:30",
    timezoneOffsetMinutes: 330,
    latitude: 28.6139,
    longitude: 77.209,
    expectedLongitude: 149.7377,
    expectedSign: "Leo",
  },
  {
    name: "London, mid-northern, 1994-10-14 08:42 BST",
    birthDate: "1994-10-14",
    birthTime: "08:42",
    timezoneOffsetMinutes: 60,
    latitude: 51.5074,
    longitude: -0.1278,
    expectedLongitude: 213.7028,
    expectedSign: "Scorpio",
  },
  {
    name: "Sydney, southern hemisphere, 1985-03-05 22:15 AEDT",
    birthDate: "1985-03-05",
    birthTime: "22:15",
    timezoneOffsetMinutes: 660,
    latitude: -33.8688,
    longitude: 151.2093,
    expectedLongitude: 227.4425,
    expectedSign: "Scorpio",
  },
  {
    name: "Cape Town, southern hemisphere, 2010-09-09 08:30 SAST",
    birthDate: "2010-09-09",
    birthTime: "08:30",
    timezoneOffsetMinutes: 120,
    latitude: -33.9249,
    longitude: 18.4241,
    expectedLongitude: 201.4178,
    expectedSign: "Libra",
  },
  {
    name: "Quito, on the equator, 2000-07-01 18:20 ECT",
    birthDate: "2000-07-01",
    birthTime: "18:20",
    timezoneOffsetMinutes: -300,
    latitude: -0.1807,
    longitude: -78.4678,
    expectedLongitude: 280.9638,
    expectedSign: "Capricorn",
  },
  {
    name: "Tromso, high latitude, 1975-01-20 03:40 CET",
    birthDate: "1975-01-20",
    birthTime: "03:40",
    timezoneOffsetMinutes: 60,
    latitude: 69.6492,
    longitude: 18.9553,
    expectedLongitude: 222.0616,
    expectedSign: "Scorpio",
  },
];

describe("ascendant and house cusps", () => {
  for (const testCase of CASES) {
    it(`matches an independent horizon solve: ${testCase.name}`, () => {
      const chart = calculateBirthChart(
        {
          birthDate: testCase.birthDate,
          birthTime: testCase.birthTime,
          birthTimeUnknown: false,
          latitude: testCase.latitude,
          longitude: testCase.longitude,
          timezoneOffsetMinutes: testCase.timezoneOffsetMinutes,
        },
        "western"
      );

      expect(chart.ascendantSign).toBe(testCase.expectedSign);
      // 0.1 degrees covers the difference between the approximate GMST used by
      // the reference solve and astronomy-engine's sidereal time.
      expect(Math.abs(chart.houses[0] - testCase.expectedLongitude)).toBeLessThan(0.1);
      expect(chart.houses).toHaveLength(12);
    });
  }

  it("places the ascendant in house 1 and steps cusps by 30 degrees (equal houses)", () => {
    const chart = calculateBirthChart(
      {
        birthDate: "1994-12-19",
        birthTime: "08:42",
        birthTimeUnknown: false,
        latitude: 25.4358,
        longitude: 81.8463,
        timezoneOffsetMinutes: 330,
      },
      "western"
    );
    expect(chart.houseSystem).toBe("equal");
    chart.houses.forEach((cusp, index) => {
      const expected = (chart.houses[0] + index * 30) % 360;
      expect(Math.abs(((cusp - expected + 540) % 360) - 180)).toBeLessThan(0.001);
    });
    const sun = chart.planets.find((p) => p.planet === "Sun")!;
    expect(sun.house).toBe(Math.floor((((sun.longitude - chart.houses[0]) % 360) + 360) % 360 / 30) + 1);
  });

  it("uses whole-sign cusps for the Vedic system", () => {
    const chart = calculateBirthChart(
      {
        birthDate: "1994-12-19",
        birthTime: "08:42",
        birthTimeUnknown: false,
        latitude: 25.4358,
        longitude: 81.8463,
        timezoneOffsetMinutes: 330,
      },
      "vedic"
    );
    expect(chart.houseSystem).toBe("whole_sign");
    expect(chart.houses[0] % 30).toBeCloseTo(0, 6);
    // Sidereal ascendant is the tropical one minus the ayanamsa: 294.80 - 23.86 = 270.94,
    // which lands in Capricorn, and the whole-sign cusp snaps to 0 degrees Capricorn.
    expect(chart.ascendantSign).toBe("Capricorn");
    expect(Math.abs(chart.houses[0] - 270)).toBeLessThan(0.001);
    expect(Math.abs(294.7999 - chart.ayanamsaDegrees! - 270.94)).toBeLessThan(0.1);
  });

  it("omits the ascendant and houses when the birth time is unknown", () => {
    const chart = calculateBirthChart(
      {
        birthDate: "1994-12-19",
        birthTime: null,
        birthTimeUnknown: true,
        latitude: 25.4358,
        longitude: 81.8463,
        timezoneOffsetMinutes: 330,
      },
      "western"
    );
    expect(chart.ascendantSign).toBeNull();
    expect(chart.houses).toHaveLength(0);
    expect(chart.planets.every((p) => p.house === null)).toBe(true);
    expect(chart.accuracyLimited).toBe(true);
  });
});
