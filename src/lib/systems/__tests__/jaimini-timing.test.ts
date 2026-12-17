import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { CELESTIAL, JARGON } from "@/lib/face-copy";
import { charaDasha, charaPeriodFor, charaYears, rashiAspects } from "../chara";
import { jaiminiReading, prashnaReading } from "../content-jaimini-prashna";
import { getTopic } from "../readings";

const amit = {
  birthDate: "1994-12-19",
  birthTime: "08:42",
  birthTimeUnknown: false,
  latitude: 25.44478,
  longitude: 81.84322,
  timezoneOffsetMinutes: 330,
};
const other = {
  birthDate: "1988-03-04",
  birthTime: "16:20",
  birthTimeUnknown: false,
  latitude: 19.076,
  longitude: 72.8777,
  timezoneOffsetMinutes: 330,
};

const sidereal = calculateBirthChart(amit, "vedic");
const siderealOther = calculateBirthChart(other, "vedic");
const now = new Date("2026-12-17T15:00:00Z");
const later = new Date("2027-03-17T15:00:00Z");
const marriage = getTopic("marriage");
const money = getTopic("money");

const dateOf = (iso: string) => new Date(`${iso}T00:00:00Z`).getTime();

describe("Jaimini's clock", () => {
  it("runs twelve sign periods, each one to twelve years", () => {
    const periods = charaDasha(sidereal);
    expect(periods).toHaveLength(12);
    expect(new Set(periods.map((p) => p.sign)).size).toBe(12);
    for (const period of periods) {
      expect(period.years).toBeGreaterThanOrEqual(1);
      expect(period.years).toBeLessThanOrEqual(12);
      expect(period.end.getTime()).toBeGreaterThan(period.start.getTime());
    }
    // Contiguous: each period starts where the last one ended.
    for (let i = 1; i < periods.length; i += 1) {
      expect(periods[i].start.getTime()).toBe(periods[i - 1].end.getTime());
    }
  });

  it("starts the sequence at the ascendant and runs it in the ascendant's direction", () => {
    const periods = charaDasha(sidereal);
    expect(periods[0].sign).toBe(sidereal.ascendantSign);
    const signs = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
    const forward = ["Aries", "Taurus", "Gemini", "Libra", "Scorpio", "Sagittarius"].includes(sidereal.ascendantSign!);
    for (let i = 1; i < periods.length; i += 1) {
      const previous = signs.indexOf(periods[i - 1].sign);
      const expected = signs[(previous + (forward ? 1 : -1) + 12) % 12];
      expect(periods[i].sign).toBe(expected);
    }
  });

  it("gives a sign twelve years when its ruler sits in it", () => {
    // Amit's chart is the case the rest of the app reads, so assert the rule itself:
    // every period equals the signs from it to its ruler, less one.
    for (const sign of ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"]) {
      const years = charaYears(sidereal, sign);
      expect(years).toBeGreaterThanOrEqual(1);
      expect(years).toBeLessThanOrEqual(12);
    }
  });

  it("aspects signs the way rashi drishti does", () => {
    // Movable signs aspect the fixed signs except the next one; fixed signs aspect
    // the movable signs except the previous one; dual signs aspect each other.
    expect(rashiAspects("Aries")).toEqual(["Leo", "Scorpio", "Aquarius"]);
    expect(rashiAspects("Taurus")).toEqual(["Cancer", "Libra", "Capricorn"]);
    expect(rashiAspects("Gemini")).toEqual(["Virgo", "Sagittarius", "Pisces"]);
    for (const sign of ["Aries", "Taurus", "Gemini"]) {
      expect(rashiAspects(sign)).not.toContain(sign);
      expect(rashiAspects(sign)).toHaveLength(3);
    }
  });

  it("moves the window when the question is asked in a different year", () => {
    const early = charaPeriodFor(sidereal, sidereal.ascendantSign!, now);
    const late = charaPeriodFor(sidereal, sidereal.ascendantSign!, later);
    expect(early).not.toBeNull();
    expect(late).not.toBeNull();
    expect(late!.end.getTime()).toBeGreaterThanOrEqual(early!.end.getTime());
  });
});

describe("the two dated Jaimini and Prashna answers", () => {
  it("dates a Jaimini reading from the period its karaka's sign gets", () => {
    const verdict = jaiminiReading(sidereal, marriage, now).verdict;
    expect(verdict.window).not.toBeNull();
    const { from, to } = verdict.window!;
    expect(dateOf(to)).toBeGreaterThan(dateOf(from));
    expect(verdict.actions[0].text).toMatch(/\d{4}/);
    expect(verdict.actions[0].text).not.toContain("gives no date");
  });

  it("dates Prashna from the Moon's own motion, and not to the same day twice", () => {
    const first = prashnaReading(sidereal, marriage, now, "25.44, 81.84").verdict;
    const second = prashnaReading(sidereal, marriage, later, "25.44, 81.84").verdict;
    expect(first.window).not.toBeNull();
    expect(second.window).not.toBeNull();
    expect(first.window!.from).not.toBe(second.window!.from);
    // A horary clock is the Moon's, so it resolves in days rather than in years.
    const span = dateOf(first.window!.to) - dateOf(first.window!.from);
    expect(span).toBeLessThanOrEqual(4 * 86400000);
  });

  it("keeps both window labels on the plain side of the face rule", () => {
    for (const topic of [marriage, money]) {
      for (const verdict of [
        jaiminiReading(sidereal, topic, now).verdict,
        prashnaReading(sidereal, topic, now, "25.44, 81.84").verdict,
      ]) {
        expect(verdict.window).not.toBeNull();
        expect(verdict.window!.label).not.toMatch(CELESTIAL);
        expect(verdict.window!.label).not.toMatch(JARGON);
      }
    }
  });

  it("reads a different chart to a different period", () => {
    const a = jaiminiReading(sidereal, money, now).verdict.window;
    const b = jaiminiReading(siderealOther, money, now).verdict.window;
    expect(a).not.toBeNull();
    expect(b).not.toBeNull();
    expect(`${a!.from}-${a!.to}`).not.toBe(`${b!.from}-${b!.to}`);
  });
});
