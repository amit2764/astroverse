import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { getTopic, vedicReading, westernReading } from "../readings";

const unknownTimeInput = {
  birthDate: "1994-12-19",
  birthTime: null,
  birthTimeUnknown: true,
  latitude: 25.44478,
  longitude: 81.84322,
  timezoneOffsetMinutes: 330,
};

const tropical = calculateBirthChart(unknownTimeInput, "western");
const sidereal = calculateBirthChart(unknownTimeInput, "vedic");
const birthUtc = new Date("1994-12-19T06:30:00Z");
const now = new Date("2026-12-15T06:00:00Z");

describe("readings without a birth time", () => {
  it("has no houses to read from", () => {
    expect(tropical.houses).toHaveLength(0);
    expect(tropical.ascendantSign).toBeNull();
    expect(sidereal.ascendantSign).toBeNull();
  });

  it("western refuses to invent houses and says why", () => {
    const reading = westernReading(tropical, getTopic("marriage"), now);
    const all = [reading.summary, ...reading.sections.map((s) => s.body), ...reading.evidence].join(" ");
    expect(reading.headline).toContain("no birth time");
    expect(all.toLowerCase()).toContain("no birth time");
    // It must not claim a house placement that was never cast.
    expect(all.toLowerCase()).not.toContain("seventh house");
    expect(all.toLowerCase()).not.toContain("begins in");
    expect(reading.sections.length).toBeGreaterThanOrEqual(3);
  });

  it("vedic refuses to invent a lagna and says why", () => {
    const reading = vedicReading(sidereal, birthUtc, getTopic("career"), now);
    const all = [reading.summary, ...reading.sections.map((s) => s.body), ...reading.evidence].join(" ");
    expect(reading.headline).toContain("no lagna");
    expect(all.toLowerCase()).toContain("no lagna");
    // It may say a dasha was not computed, but it must not claim one.
    expect(all.toLowerCase()).toContain("not computed");
    // The Moon's nakshatra is still real, so it should appear.
    expect(all).toMatch(/Ashwini|Bharani|Krittika|Rohini|Mrigashira|Ardra|Punarvasu|Pushya|Ashlesha|Magha|Phalguni|Hasta|Chitra|Swati|Vishakha|Anuradha|Jyeshtha|Mula|Ashadha|Shravana|Dhanishta|Shatabhisha|Bhadrapada|Revati/);
  });
});
