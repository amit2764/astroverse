import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { computeAnswer, computeDailyReading, detectTopic } from "../reading";

function chartFor(date: string, time: string, lat: number, lon: number) {
  return calculateBirthChart(
    { birthDate: date, birthTime: time, birthTimeUnknown: false, latitude: lat, longitude: lon, timezoneOffsetMinutes: 330 },
    "western"
  );
}

const amit = chartFor("1994-12-19", "08:42", 25.4358, 81.8463);
const other = chartFor("2001-02-02", "04:15", 28.6139, 77.209);
const today = new Date("2026-12-15T04:30:00Z");

describe("daily reading", () => {
  it("is built from the chart, not fixed copy", () => {
    const reading = computeDailyReading(amit, today);
    expect(reading.source).toBe("computed");
    expect(reading.headline.length).toBeGreaterThan(3);
    // The focus paragraph names the tenth-house sign and the ruler of that sign.
    expect(reading.focus).toContain("tenth house");
    expect(reading.connection).toContain("Venus in");
    expect(reading.sky).toMatch(/Moon is in (Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces)/);
    expect(reading.disclaimer.length).toBeGreaterThan(10);
  });

  it("differs between charts", () => {
    const a = computeDailyReading(amit, today);
    const b = computeDailyReading(other, today);
    expect(a.focus).not.toBe(b.focus);
    expect(a.connection).not.toBe(b.connection);
  });

  it("differs between days for the same chart", () => {
    const a = computeDailyReading(amit, new Date("2026-12-15T04:30:00Z"));
    const b = computeDailyReading(amit, new Date("2027-02-20T04:30:00Z"));
    expect(a.sky).not.toBe(b.sky);
  });

  it("is deterministic within a day", () => {
    expect(computeDailyReading(amit, today)).toEqual(computeDailyReading(amit, today));
  });
});

describe("question routing", () => {
  it("maps questions to the right topic", () => {
    expect(detectTopic("Is this a good time to change jobs?")).toBe("career");
    expect(detectTopic("Why do my relationships keep repeating?")).toBe("love");
    expect(detectTopic("Should I take this loan?")).toBe("money");
    expect(detectTopic("When will things settle down?")).toBe("timing");
    expect(detectTopic("hello")).toBe("general");
  });

  it("answers with placements from the chart", () => {
    const answer = computeAnswer({ chart: amit, question: "How is my career going to go?", date: today });
    expect(answer).toContain("tenth house");
    expect(answer).toContain("Saturn");
    expect(answer.split(". ").length).toBeGreaterThan(2);
    // Must reference a real sign from the chart rather than a generic sentence.
    expect(answer).toMatch(/(Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces)/);
  });

  it("gives different answers to different questions", () => {
    const career = computeAnswer({ chart: amit, question: "Should I change jobs?", date: today });
    const love = computeAnswer({ chart: amit, question: "What about my love life?", date: today });
    expect(career).not.toBe(love);
  });
});
