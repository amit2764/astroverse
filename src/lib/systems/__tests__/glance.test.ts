import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { fullKundli } from "@/lib/astrology/kundli";
import { gunMilan } from "@/lib/astrology/match";
import { dashaSequence } from "../lore";
import { kundliGlance, matchGlance } from "../glance";

const chart = (date: string, time: string, lat: number, lon: number) =>
  calculateBirthChart(
    {
      birthDate: date,
      birthTime: time,
      birthTimeUnknown: false,
      latitude: lat,
      longitude: lon,
      timezoneOffsetMinutes: 330,
    },
    "vedic"
  );

const mine = chart("1994-12-19", "08:42", 25.44478, 81.84322);
const theirs = chart("1996-07-04", "14:20", 28.6139, 77.209);
const now = new Date("2026-12-17T06:20:00Z");
const kundli = fullKundli(mine, new Date("1994-12-19T03:12:00Z"), now);
const glance = kundliGlance(kundli, dashaSequence(mine.planets.find((p) => p.planet === "Moon")!.longitude, new Date("1994-12-19T03:12:00Z"), now, 4), now);
const match = matchGlance(gunMilan(mine, theirs), mine, theirs);

const NAME = /\b(Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces|Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn|Rahu|Ketu)\b/;

describe("the At a Glance layer", () => {
  it("gives the kundli strengths, a chapter and what is against him", () => {
    expect(glance.strengths.length).toBe(2);
    expect(glance.phase.plain.length).toBeGreaterThan(10);
    expect(glance.challenges.length).toBeGreaterThan(0);
    for (const card of [...glance.strengths, glance.phase, ...glance.challenges]) {
      expect(card.facts.length).toBeGreaterThan(0);
      expect(card.plain).not.toMatch(NAME);
      expect(card.title).not.toMatch(NAME);
    }
  });

  it("reads the chapter from the dasha that is actually running", () => {
    expect(glance.phase.facts[0]).toMatch(/mahadasha/);
    expect(glance.phase.plain).toMatch(/runs to \d{4}/);
  });

  it("leads a match with two strengths and two watches, and keeps the kootas for the panel", () => {
    expect(match.strengths.length).toBe(2);
    expect(match.watches.length).toBe(2);
    for (const card of [...match.strengths, ...match.watches, match.synastry]) {
      expect(card.plain).not.toMatch(NAME);
      expect(card.title).not.toMatch(NAME);
      expect(card.facts.length).toBeGreaterThan(0);
    }
    // The scored koota is what the panel prints, so the score on the face and the
    // rule behind it are the same calculation.
    expect(match.strengths[0].facts[0]).toMatch(/scored \d+ of \d+/);
  });

  it("reads the cross-chart contacts with their orbs", () => {
    expect(match.synastry.facts.join(" ")).toMatch(/orb|No aspect/);
  });
});
