import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "@/lib/astrology/engine";
import {
  TOPICS,
  currentDasha,
  getTopic,
  lifePath,
  numerologyReading,
  personalYear,
  tarotReading,
  vedicReading,
  westernReading,
  SYSTEMS,
} from "../readings";

const input = {
  birthDate: "1994-12-19",
  birthTime: "08:42",
  birthTimeUnknown: false,
  latitude: 25.44478,
  longitude: 81.84322,
  timezoneOffsetMinutes: 330,
};
const tropical = calculateBirthChart(input, "western");
const sidereal = calculateBirthChart(input, "vedic");
const birthUtc = new Date("1994-12-19T03:12:00Z");
const now = new Date("2026-12-15T06:00:00Z");

describe("topics and systems", () => {
  it("lists the problems the landing screen shows", () => {
    const ids = TOPICS.map((t) => t.id);
    for (const id of ["marriage", "business", "career", "study", "relationships", "health", "money", "family"]) {
      expect(ids).toContain(id);
    }
    expect(SYSTEMS.map((s) => s.id)).toEqual(["western", "vedic", "progressions", "solarReturn", "transits", "chaldean", "tarot", "numerology", "chinese", "kp", "jaimini", "prashna", "iching", "runes", "celtic", "yesno"]);
  });

  it("falls back to a real topic for an unknown id", () => {
    expect(getTopic("nonsense").id).toBe(TOPICS[0].id);
  });
});

describe("western reading", () => {
  it("is built from the tropical chart for the topic's houses", () => {
    const reading = westernReading(tropical, getTopic("marriage"), now);
    expect(reading.sections.length).toBeGreaterThanOrEqual(3);
    // The seventh house governs marriage and starts in a real sign for this chart.
    expect(reading.sections[0].body).toContain("seventh house");
    expect(reading.evidence.join(" ")).toContain("7th house");
    expect(reading.summary.length).toBeGreaterThan(40);
  });

  it("differs between topics", () => {
    const marriage = westernReading(tropical, getTopic("marriage"), now);
    const career = westernReading(tropical, getTopic("career"), now);
    expect(marriage.headline).not.toBe(career.headline);
    expect(marriage.sections[0].body).not.toBe(career.sections[0].body);
  });
});

describe("vedic reading", () => {
  it("uses the sidereal chart, not the tropical one", () => {
    const reading = vedicReading(sidereal, birthUtc, getTopic("career"), now);
    expect(reading.headline).toContain("lagna");
    expect(reading.evidence.join(" ")).toContain("Lahiri");
    // Sidereal lagna for this birth is Capricorn; tropical is also Capricorn but
    // the degree differs, so assert the sidereal ayanamsa is applied at all.
    expect(reading.evidence.join(" ")).toMatch(/Ayanamsa: 2[34]\./);
    expect(reading.evidence.join(" ")).toContain("Mahadasha");
  });

  it("computes a Vimshottari period that contains the present", () => {
    const moon = sidereal.planets.find((p) => p.planet === "Moon")!;
    const dasha = currentDasha(moon.longitude, birthUtc, now);
    expect(new Date(dasha.startsAt).getTime()).toBeLessThan(now.getTime());
    expect(new Date(dasha.endsAt).getTime()).toBeGreaterThan(now.getTime());
    expect(dasha.elapsedYears).toBeGreaterThan(0);
    expect(dasha.elapsedYears).toBeLessThanOrEqual(dasha.years);
  });
});

describe("tarot reading", () => {
  it("reads the cards it actually drew", () => {
    const reading = tarotReading(tropical, getTopic("money"));
    expect(reading.sections.length).toBeGreaterThanOrEqual(6);
    for (const section of reading.sections) {
      expect(section.body.length).toBeGreaterThan(40);
    }
    const evidence = reading.evidence.join(" ");
    expect(evidence).toContain("Past:");
    expect(evidence).toContain("Guidance:");
  });

  it("ties the draw to the planet that rules the suit", () => {
    const reading = tarotReading(tropical, getTopic("study"));
    // Swords questions are read against Mercury.
    expect(reading.evidence.join(" ")).toContain("Mercury");
  });
});

describe("numerology", () => {
  it("computes the life path from the birth date", () => {
    // 1+9+9+4+1+2+1+9 = 36 -> 9
    expect(lifePath("1994-12-19")).toBe(9);
    expect(personalYear("1994-12-19", 2026)).toBe(reduceForTest(1 + 2 + 1 + 9 + 2 + 0 + 2 + 6));
  });

  it("produces a reading that names its own numbers", () => {
    const reading = numerologyReading("1994-12-19", getTopic("money"), now);
    expect(reading.headline).toContain("Life path 9");
    expect(reading.headline).toContain("personal year");
    expect(reading.sections.length).toBeGreaterThanOrEqual(6);
    expect(reading.evidence.join(" ")).toContain("Life path 9");
  });
});

function reduceForTest(n: number): number {
  while (n > 9 && n !== 11 && n !== 22 && n !== 33) {
    n = String(n).split("").reduce((a, b) => a + Number(b), 0);
  }
  return n;
}
