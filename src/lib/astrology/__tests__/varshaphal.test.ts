import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "../engine";
import { varshaphalFor } from "../varshaphal";

const chart = calculateBirthChart(
  {
    birthDate: "1990-06-15",
    birthTime: "14:20",
    birthTimeUnknown: false,
    latitude: 25.44478,
    longitude: 81.84322,
    timezoneOffsetMinutes: 330,
  },
  "vedic"
);
const birthUtc = new Date("1990-06-15T08:50:00Z");
const now = new Date("2026-12-15T09:00:00+05:30");
const v = varshaphalFor(chart, birthUtc, now, 330, "Prayagraj");

describe("varshaphal", () => {
  it("finds the return that opened the current year", () => {
    expect(new Date(v.returnAt).getTime()).toBeLessThanOrEqual(now.getTime());
    expect(v.nextReturnAt).not.toBeNull();
    expect(new Date(v.nextReturnAt!).getTime()).toBeGreaterThan(now.getTime());
    // A year chart lasts a year, within a day.
    const span = new Date(v.nextReturnAt!).getTime() - new Date(v.returnAt).getTime();
    expect(span / 86400000).toBeGreaterThan(364);
    expect(span / 86400000).toBeLessThan(367);
  });

  it("counts completed years and advances the muntha by that many signs", () => {
    expect(v.years).toBe(36);
    const natal = ["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"].indexOf(v.natalLagna!);
    const muntha = ["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"].indexOf(v.muntha!.sign);
    expect((natal + v.years) % 12).toBe(muntha);
    expect(v.muntha!.lord.length).toBeGreaterThan(3);
  });

  it("casts the year chart with a lagna and houses for every planet", () => {
    expect(v.lagna).not.toBeNull();
    expect(v.planets.length).toBeGreaterThanOrEqual(9);
    for (const p of v.planets) {
      expect(p.house).not.toBeNull();
      expect(p.house!).toBeGreaterThanOrEqual(1);
      expect(p.house!).toBeLessThanOrEqual(12);
    }
    expect(v.planets.filter((p) => p.house === 1).length).toBeGreaterThanOrEqual(1);
  });

  it("puts the muntha in the house its sign falls in from the year lagna", () => {
    const signs = ["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"];
    const expected = ((signs.indexOf(v.muntha!.sign) - signs.indexOf(v.lagna!.sign) + 12) % 12) + 1;
    expect(v.muntha!.house).toBe(expected);
    expect(v.muntha!.theme.length).toBeGreaterThan(5);
  });

  it("states what it cannot answer", () => {
    expect(v.limits.length).toBeGreaterThan(3);
    expect(v.limits.join(" ")).toContain("panchavargiya");
  });
});
