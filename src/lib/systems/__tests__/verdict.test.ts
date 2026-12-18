import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "@/lib/astrology/engine";
import {
  TOPICS,
  getTopic,
  numerologyReading,
  tarotReading,
  vedicReading,
  westernReading,
  type SystemReading,
} from "../readings";
import { castHexagram, ichingReading, runesReading, drawRunes } from "../content-oracles";
import { chineseReading, kpReading } from "../content-chinese-kp";
import { jaiminiReading, prashnaReading } from "../content-jaimini-prashna";
import { celticCrossReading, yesNoReading } from "../content-spreads";
import { progressionsReading, solarReturnReading, transitCalendarReading } from "../content-timing";
import { chaldeanReading } from "../content-chaldean";
import { composeVerdict, plainDate, plainRange, topicCopyComplete, type ReadingVerdict } from "../verdict";

const input = {
  birthDate: "1994-12-19",
  birthTime: "08:42",
  birthTimeUnknown: false,
  latitude: 25.44478,
  longitude: 81.84322,
  timezoneOffsetMinutes: 330,
};
const noTime = { ...input, birthTime: null, birthTimeUnknown: true };
const tropical = calculateBirthChart(input, "western");
const sidereal = calculateBirthChart(input, "vedic");
const tropicalNoTime = calculateBirthChart(noTime, "western");
const siderealNoTime = calculateBirthChart(noTime, "vedic");
const birthUtc = new Date("1994-12-19T03:12:00Z");
const now = new Date("2026-12-15T06:00:00Z");

/** Every method, built the way the reading route builds it. */
function allReadings(topicId: string): SystemReading[] {
  const topic = getTopic(topicId);
  const out: SystemReading[] = [
    westernReading(tropical, topic, now),
    vedicReading(sidereal, birthUtc, topic, now),
    tarotReading(tropical, topic),
    numerologyReading(input.birthDate, topic, now, "Amit Kaushal"),
    progressionsReading(tropical, birthUtc, topic, now, 330),
    solarReturnReading(tropical, topic, now, 330, input.latitude, input.longitude),
    transitCalendarReading(tropical, topic, now, 330),
    chaldeanReading("Amit Kaushal", input.birthDate, topic),
  ];
  const chinese = chineseReading(input.birthDate, birthUtc, 8, 267, topic, now);
  const kp = kpReading(sidereal, topic, now);
  const jaimini = jaiminiReading(sidereal, topic, now);
  const prashna = prashnaReading(sidereal, topic, now, "25.44, 81.84");
  const iching = ichingReading(topic, castHexagram(() => 1));
  const runes = runesReading(topic, drawRunes());
  const celtic = celticCrossReading(tropical, topic);
  const yesNo = yesNoReading(topic);
  for (const built of [chinese, kp, jaimini, prashna, iching, runes, celtic, yesNo]) {
    out.push({
      system: "western",
      systemLabel: "test",
      topic: topic.id,
      topicLabel: topic.label,
      headline: built.headline,
      summary: built.summary,
      answer: built.answer,
      verdict: built.verdict,
      sections: built.sections,
      evidence: built.evidence,
      disclaimer: "",
      source: "computed",
    });
  }
  return out;
}

/** Words that must never reach the plain-language layer. */
const JARGON = [
  "Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Rahu", "Ketu",
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio",
  "Sagittarius", "Capricorn", "Aquarius", "Pisces",
  "house", "lagna", "dasha", "nakshatra", "ascendant", "retrograde", "zodiac",
  "sub-lord", "karaka", "karakamsa", "hexagram", "trigram", "rune", "tarot",
  "arcana", "I Ching", "life path", "personal year", "numerology", "Chaldean",
  "transit", "progressed", "solar return", "natal", "conjunction", "trine",
  "square", "opposition", "sextile", "planet", "pillar", "BaZi", "KP",
];

function jargonIn(text: string): string[] {
  return JARGON.filter((word) => new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(text));
}

function sentenceCount(text: string): number {
  return text.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 0).length;
}

describe("the verdict layer", () => {
  it("has copy for every topic and every lean", () => {
    for (const entry of topicCopyComplete()) {
      expect(entry.missing).toEqual([]);
    }
    expect(topicCopyComplete()).toHaveLength(TOPICS.length);
  });

  it("gives every method a verdict for every question", () => {
    for (const topic of TOPICS) {
      for (const reading of allReadings(topic.id)) {
        expect(reading.verdict, `${reading.system} for ${topic.id}`).toBeTruthy();
      }
    }
  });

  it("answers in plain words: no planet, sign, card or method names in the badge or its clause", () => {
    const offenders: string[] = [];
    for (const topic of TOPICS) {
      for (const reading of allReadings(topic.id)) {
        const verdict = reading.verdict as ReadingVerdict;
        // The headline stays in plain words. The paragraph under it now argues from the
        // factor the method computed, which is what his 10:11 brief asked for, so it may
        // name planets; the cross-method test in answer.test.ts keeps the two paragraphs
        // from becoming the same paragraph.
        // His 10:11 brief asks the answer itself to name the computed factor, so plain
        // words are enforced on the badge and its clause, which carry the verdict alone.
        for (const [field, text] of [["pill", verdict.pill], ["qualifier", verdict.qualifier]] as const) {
          const hits = jargonIn(text);
          if (hits.length) offenders.push(`${reading.system}/${topic.id} ${field}: ${hits.join(", ")}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("writes the takeaway as two sentences, and a third only to rule out the near term", () => {
    for (const topic of TOPICS) {
      const verdict = westernReading(tropical, topic, now).verdict as ReadingVerdict;
      const count = sentenceCount(verdict.takeaway);
      // His 07:06 brief: the main answer is under three sentences. One crisp sentence is now
      // allowed where the old rule demanded two; filler was the thing that made it two.
      expect(count, verdict.takeaway).toBeGreaterThanOrEqual(1);
      expect(count, verdict.takeaway).toBeLessThanOrEqual(3);
      if (count === 3) expect(verdict.takeaway).toContain("Nothing in the next three years supports this matter");
    }
  });

  it("writes a window more than a year out as 'not before', never as a range that reads as now", () => {
    const far = composeVerdict({
      topicId: "marriage",
      lean: "supportive",
      window: { from: "2029-01-22", to: "2030-08-23", label: "a stretch the cycle favours." },
    });
    expect(far.actions[0].text.startsWith("Not before 22 Jan 2029")).toBe(true);
    expect(far.actions[0].text).not.toContain("22 Jan 2029 – ");
    // A supportive lean with a far window carries the wait in the pill, not the date.
    expect(far.pill).toBe("HOLD");
    expect(far.qualifier).not.toMatch(/\d{4}/);

    const mixedFar = composeVerdict({
      topicId: "marriage",
      lean: "mixed",
      window: { from: "2029-01-22", to: "2030-08-23", label: "a stretch the cycle favours." },
    });
    // Every date lives in the timing bullet, never in the pill's clause, so the card
    // cannot print the same date twice.
    expect(mixedFar.qualifier).not.toMatch(/\d{4}/);
    expect(mixedFar.actions[0].text).toContain("22 Jan 2029");

    const farOff = composeVerdict({
      topicId: "marriage",
      lean: "supportive",
      window: { from: "2034-01-22", to: "2035-08-23", label: "a stretch the cycle favours." },
    });
    expect(farOff.takeaway).toContain("Nothing in the next three years supports this matter");
  });

  it("gives two or three things to do, with the dates first", () => {
    for (const topic of TOPICS) {
      const verdict = vedicReading(sidereal, birthUtc, topic, now).verdict as ReadingVerdict;
      expect(verdict.actions.length).toBeGreaterThanOrEqual(2);
      expect(verdict.actions.length).toBeLessThanOrEqual(3);
      expect(verdict.actions[0].label).toBe("Timing");
      expect(verdict.actions[0].text).toMatch(/\d{4}/);
    }
  });

  it("never invents a date for a method that has none", () => {
    const verdict = tarotReading(tropical, getTopic("marriage")).verdict as ReadingVerdict;
    expect(verdict.window).toBeNull();
    expect(verdict.honesty).toContain("no date");
    expect(verdict.actions[0].text).toContain("no date");
  });

  it("keeps a real window when the method computes one, and says what it is", () => {
    const verdict = vedicReading(sidereal, birthUtc, getTopic("marriage"), now).verdict as ReadingVerdict;
    expect(verdict.window).not.toBeNull();
    const window = verdict.window!;
    expect(window.from).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(window.to).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(new Date(window.from).getTime()).toBeLessThanOrEqual(new Date(window.to).getTime());
    // A window more than a year out is written as "not before" its opening date; a nearer
    // one is written as the range itself.
    const startsLater = new Date(`${window.from}T00:00:00Z`).getTime() - now.getTime() > 365 * 86400000;
    expect(verdict.actions[0].text).toContain(
      startsLater ? `Not before ${plainDate(window.from)}` : plainRange(window.from, window.to)
    );
  });

  it("never puts a window that has already closed in front of the reader", () => {
    for (const topic of TOPICS) {
      const verdict = vedicReading(sidereal, birthUtc, topic, now).verdict as ReadingVerdict;
      if (!verdict.window) continue;
      expect(new Date(verdict.window.to).getTime()).toBeGreaterThan(now.getTime());
    }
  });

  it("agrees with itself: the same chart and question give the same verdict twice", () => {
    const a = westernReading(tropical, getTopic("career"), now).verdict;
    const b = westernReading(tropical, getTopic("career"), now).verdict;
    expect(a).toEqual(b);
    const v = vedicReading(sidereal, birthUtc, getTopic("money"), now).verdict;
    const w = vedicReading(sidereal, birthUtc, getTopic("money"), now).verdict;
    expect(v).toEqual(w);
  });

  it("differs between questions: the same chart does not give one answer for every matter", () => {
    const headlines = new Set(
      TOPICS.map((topic) => (westernReading(tropical, topic, now).verdict as ReadingVerdict).headline)
    );
    expect(headlines.size).toBe(TOPICS.length);
  });

  it("says plainly when the houses could not be cast", () => {
    const verdict = westernReading(tropicalNoTime, getTopic("marriage"), now).verdict as ReadingVerdict;
    expect(verdict.honesty).toContain("No birth time");
    expect(verdict.window).toBeNull();
    const vedic = vedicReading(siderealNoTime, birthUtc, getTopic("career"), now).verdict as ReadingVerdict;
    expect(vedic.honesty).toContain("No birth time");
  });

  it("carries the wait in the pill when the only opening is years out", () => {
    const far = composeVerdict({
      topicId: "marriage",
      lean: "supportive",
      window: { from: "2034-11-16", to: "2036-02-10", label: "a stretch the running cycle favours for this matter." },
    });
    expect(far.pill).toBe("HOLD");
    // The pill carries the wait and the timing bullet carries the date, so the card never
    // prints the same date twice.
    expect(far.qualifier).not.toMatch(/\d{4}/);
    expect(far.actions[0].text).toContain("2034");
    const near = composeVerdict({
      topicId: "marriage",
      lean: "supportive",
      window: { from: new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10), to: new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10), label: "a stretch." },
    });
    expect(near.pill).toBe("YES");
  });

  it("never shows a lean yes whose only window is more than a year away, on any method or question", () => {
    const offenders: string[] = [];
    const year = 365 * 86400000;
    for (const topic of TOPICS) {
      for (const reading of allReadings(topic.id)) {
        const verdict = reading.verdict as ReadingVerdict;
        const startsLater = verdict.window
          ? new Date(`${verdict.window.from}T00:00:00Z`).getTime() - now.getTime() > year
          : false;
        if (verdict.lean === "supportive" && startsLater && verdict.pill === "YES") {
          offenders.push(`${reading.system}/${topic.id}`);
        }
        if (verdict.lean === "supportive" && startsLater && verdict.pill !== "HOLD") {
          offenders.push(`${reading.system}/${topic.id} pill ${verdict.pill}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("does not print the same date in the pill clause and the timing bullet", () => {
    const offenders: string[] = [];
    for (const topic of TOPICS) {
      for (const reading of allReadings(topic.id)) {
        const verdict = reading.verdict as ReadingVerdict;
        const years = (text: string): string[] => text.match(/\b20\d{2}\b/g) ?? [];
        const shared = years(verdict.qualifier).filter((y) => years(verdict.actions[0].text).includes(y));
        if (shared.length) offenders.push(`${reading.system}/${topic.id}: ${shared.join(",")}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("composes a verdict from a lean without a date when a method has none", () => {
    const verdict = composeVerdict({ topicId: "money", lean: "mixed", confidence: "low" });
    expect(verdict.pill).toBe("CAUTION");
    expect(verdict.window).toBeNull();
    expect(verdict.actions).toHaveLength(3);
  });

  it("lets a method name its own decision where the tradition does", () => {
    const iching = ichingReading(getTopic("career"), castHexagram(() => 1)).verdict as ReadingVerdict;
    expect(["ACT NOW", "WAIT", "ADAPT"]).toContain(iching.pill);
  });
});
