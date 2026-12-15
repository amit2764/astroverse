import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { fourPillars, subLordOf } from "../content-chinese-kp";
import { charaKarakas } from "../content-jaimini-prashna";
import { GLOSSARY } from "../glossary";

const input = {
  birthDate: "1990-06-15",
  birthTime: "14:20",
  birthTimeUnknown: false,
  latitude: 25.44478,
  longitude: 81.84322,
  timezoneOffsetMinutes: 330,
};
const sidereal = calculateBirthChart(input, "vedic");
const tropical = calculateBirthChart(input, "western");
const birthUtc = new Date("1990-06-15T08:50:00Z");

describe("four pillars", () => {
  it("builds four pillars from the date, hour and Sun", () => {
    const sun = tropical.planets.find((p) => p.planet === "Sun")!;
    const { pillars } = fourPillars("1990-06-15", birthUtc, 14, sun.longitude);
    expect(pillars).toHaveLength(4);
    for (const pillar of pillars) {
      expect(pillar.stem.length).toBeGreaterThan(1);
      expect(pillar.branch.length).toBeGreaterThan(2);
      expect(["yang", "yin"]).toContain(pillar.polarity);
    }
    // 1990 is a Horse year in the sexagenary cycle.
    expect(pillars[0].branch).toBe("Horse");
  });
});

describe("kp sub lords", () => {
  it("assigns one sub lord inside every nakshatra", () => {
    const span = 360 / 27;
    for (let i = 0; i < 27; i += 1) {
      const mid = i * span + span / 2;
      const { starLord, subLord } = subLordOf(mid);
      expect(starLord).toBeTruthy();
      expect(subLord).toBeTruthy();
    }
    // The first slice of a nakshatra always belongs to its own star lord.
    expect(subLordOf(0.5).subLord).toBe(subLordOf(0.5).starLord);
  });
});

describe("jaimini karakas", () => {
  it("ranks seven planets by degree, highest first", () => {
    const karakas = charaKarakas(sidereal);
    expect(karakas).toHaveLength(7);
    expect(karakas[0].karaka).toBe("Atmakaraka");
    for (let i = 1; i < karakas.length; i += 1) {
      expect(karakas[i - 1].degree).toBeGreaterThanOrEqual(karakas[i].degree);
    }
  });
});

describe("glossary coverage", () => {
  it("defines the terms the new systems use", () => {
    for (const id of ["sub-lord", "prashna", "karakamsa", "atmakaraka"]) {
      expect(GLOSSARY[id]).toBeTruthy();
    }
  });
});

import { lordStance } from "../lore";
describe("cross-system stance", () => {
  it("reads a lord by house and dignity", () => {
    expect(lordStance("Venus", 7, "Libra")?.lean).toBe("supportive");
    expect(lordStance("Venus", 8, "Gemini")?.lean).toBe("challenging");
    expect(lordStance("Mars", 3, "Gemini")?.lean).toBe("mixed");
    expect(lordStance("Saturn", 1, "Aries")?.lean).toBe("challenging");
    expect(lordStance("Mars", null, null)).toBeNull();
  });
});
