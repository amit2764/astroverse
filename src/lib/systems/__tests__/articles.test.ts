import { describe, expect, it } from "vitest";
import { chineseReading } from "../content-chinese-kp";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { TOPICS } from "../catalog";

/**
 * "a earth day master" was on the Chinese card: the article was hard-coded while the element
 * changes with the chart, so Earth, Air and Ether all read wrong. The fix is a helper, and
 * this test walks every topic so a future element cannot reintroduce the slip.
 */
const amit = {
  birthDate: "1994-12-19",
  birthTime: "08:42",
  birthTimeUnknown: false,
  latitude: 25.44478,
  longitude: 81.84322,
  timezoneOffsetMinutes: 330,
};
const sidereal = calculateBirthChart(amit, "vedic");
const now = new Date("2026-12-15T06:00:00Z");

const wrongArticle = /\b(a)\s+(earth|air|ether|element)\b|\b(an)\s+(wood|fire|metal|water)\b/i;

describe("the article in front of a changing word", () => {
  it("never says a earth or an wood anywhere in the Chinese reading", () => {
    const bad: string[] = [];
    for (const topic of TOPICS) {
      const reading = chineseReading(amit.birthDate, new Date("1994-12-19T03:12:00Z"), 8, 267, topic, now);
      const texts = [reading.headline, reading.summary, reading.answer ?? "", reading.verdict?.headline ?? "", reading.verdict?.takeaway ?? ""];
      for (const text of texts) if (wrongArticle.test(text)) bad.push(`${topic.id}: "${text.slice(0, 90)}"`);
    }
    expect(bad, bad.join("\n")).toEqual([]);
  });

  it("says an earth day master when the day element is earth", () => {
    const found = TOPICS.map((topic) => chineseReading(amit.birthDate, new Date("1994-12-19T03:12:00Z"), 8, 267, topic, now).verdict?.takeaway ?? "").find((t) => /earth day master/i.test(t));
    if (found) expect(found).toMatch(/\ban earth day master\b/i);
  });
});
