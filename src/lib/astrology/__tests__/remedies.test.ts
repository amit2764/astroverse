import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "../engine";
import { fullKundli } from "../kundli";
import { remediesFor } from "../remedies";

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
const kundli = fullKundli(chart, new Date("1990-06-15T08:50:00Z"), new Date("2026-12-15T09:00:00+05:30"));

describe("remedies", () => {
  it("gives a full classical set for every item it returns", () => {
    for (const item of kundli.remedies.items) {
      expect(item.mantra).toMatch(/^Om /);
      expect(item.japa).toBeGreaterThan(0);
      expect(item.day.length).toBeGreaterThan(3);
      expect(item.charity.length).toBeGreaterThan(3);
      expect(item.deity.length).toBeGreaterThan(3);
      expect(item.why.length).toBeGreaterThan(0);
    }
  });

  it("keeps Sade Sati running for this profile and says so through Saturn", () => {
    expect(kundli.sadeSati.active).not.toBeNull();
    expect(kundli.remedies.items.some((i) => i.planet === "Saturn")).toBe(true);
  });

  it("caps the list and never repeats a planet", () => {
    expect(kundli.remedies.items.length).toBeLessThanOrEqual(4);
    const names = kundli.remedies.items.map((i) => i.planet);
    expect(new Set(names).size).toBe(names.length);
  });

  it("returns an empty list when nothing is strained", () => {
    const clean = remediesFor({ planets: [], hasHouses: true, doshasPresent: [], sadeSatiActive: false });
    expect(clean.items).toHaveLength(0);
    expect(clean.limits.length).toBeGreaterThan(2);
  });

  it("names a debilitated planet", () => {
    const one = remediesFor({
      planets: [
        {
          planet: "Mars",
          sign: "Cancer",
          degree: 4,
          house: 2,
          nakshatra: "Pushya",
          pada: 1,
          retrograde: false,
          dignity: "debilitated",
          navamsa: "Virgo",
          longitude: 94,
        },
      ],
      hasHouses: true,
      doshasPresent: [],
      sadeSatiActive: false,
    });
    expect(one.items[0].planet).toBe("Mars");
    expect(one.items[0].why[0]).toContain("debilitated");
  });
});
