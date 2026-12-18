import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { TOPICS, getTopic, numerologyReading, tarotReading, vedicReading, westernReading } from "../readings";
import { chineseReading } from "../content-chinese-kp";
import { kpReading } from "../content-chinese-kp";
import { jaiminiReading, prashnaReading } from "../content-jaimini-prashna";
import { celticCrossReading, yesNoReading } from "../content-spreads";
import { progressionsReading, solarReturnReading, transitCalendarReading } from "../content-timing";
import { chaldeanReading } from "../content-chaldean";
import { castHexagram, ichingReading, runesReading, drawRunes } from "../content-oracles";
import type { ReadingVerdict } from "../verdict";

const amit = {
  birthDate: "1994-12-19",
  birthTime: "08:42",
  birthTimeUnknown: false,
  latitude: 25.44478,
  longitude: 81.84322,
  timezoneOffsetMinutes: 330,
};
/** A second, unrelated birth, so a hardcoded answer cannot pass this file. */
const other = {
  birthDate: "1988-03-04",
  birthTime: "16:20",
  birthTimeUnknown: false,
  latitude: 19.076,
  longitude: 72.8777,
  timezoneOffsetMinutes: 330,
};

const tropical = calculateBirthChart(amit, "western");
const sidereal = calculateBirthChart(amit, "vedic");
const tropicalOther = calculateBirthChart(other, "western");
const siderealOther = calculateBirthChart(other, "vedic");
const birthUtc = new Date("1994-12-19T03:12:00Z");
const birthUtcOther = new Date("1988-03-04T10:50:00Z");
const now = new Date("2026-12-15T06:00:00Z");
const marriage = getTopic("marriage");

const verdictOf = (reading: { verdict?: ReadingVerdict }) => reading.verdict as ReadingVerdict;
const whom = (v: ReadingVerdict) => v.whom ?? "";

/** The sentence the app used to print on every method that had no window. */
const SHARED_NO_DATE = "This method reads the pattern, not the calendar, so it gives no date.";

describe("the answer to a marriage question", () => {
  it("reads the partner out of the chart, not out of the topic", () => {
    const v = verdictOf(vedicReading(sidereal, birthUtc, marriage, now));
    const text = whom(v);
    expect(text.length).toBeGreaterThan(80);
    // Three sentences: how they come across, where the connection comes from, and what
    // the navamsa adds. Each one is chosen from a different computed fact.
    expect(text.split(/(?<=[.!?])\s+/).filter(Boolean).length).toBeGreaterThanOrEqual(3);
    // The person is answered in its own row on the face, and the watch line stays.
    expect(v.actions.map((a) => a.label)).toContain("What to look for");
  });

  it("says something different in each system, because it reads different facts", () => {
    const vedic = whom(verdictOf(vedicReading(sidereal, birthUtc, marriage, now)));
    const western = whom(verdictOf(westernReading(tropical, marriage, now)));
    expect(vedic).not.toBe(western);
    // Not merely a different order: at least one sentence differs.
    const sentences = (text: string) => new Set(text.split(/(?<=[.!?])\s+/).filter(Boolean));
    const shared = [...sentences(vedic)].filter((s) => sentences(western).has(s));
    expect(shared.length).toBeLessThan(sentences(vedic).size);
  });

  it("gives a different person for a different chart", () => {
    const a = whom(verdictOf(vedicReading(sidereal, birthUtc, marriage, now)));
    const b = whom(verdictOf(vedicReading(siderealOther, birthUtcOther, marriage, now)));
    expect(a).not.toBe(b);
  });

  it("dates every chart-based method, and never prints the shared no-date line", () => {
    const chartMethods: Array<[string, ReadingVerdict]> = [
      ["vedic", verdictOf(vedicReading(sidereal, birthUtc, marriage, now))],
      ["western", verdictOf(westernReading(tropical, marriage, now))],
      ["kp", verdictOf(kpReading(sidereal, marriage, now))],
      ["progressions", verdictOf(progressionsReading(tropical, birthUtc, marriage, now, 330))],
      ["solar return", verdictOf(solarReturnReading(tropical, marriage, now, 330, amit.latitude, amit.longitude))],
      ["transit calendar", verdictOf(transitCalendarReading(tropical, marriage, now, 330))],
      ["jaimini", verdictOf(jaiminiReading(sidereal, marriage, now))],
      ["prashna", verdictOf(prashnaReading(sidereal, marriage, now, "25.44, 81.84"))],
    ];
    for (const [name, verdict] of chartMethods) {
      expect(verdict.window, `${name} window`).not.toBeNull();
      expect(verdict.actions[0].text, `${name} timing`).toMatch(/\d{4}/);
      expect(verdict.actions[0].text, `${name} timing`).not.toContain(SHARED_NO_DATE);
    }
  });

  it("gives a method that cannot date its own reason, not one sentence for all of them", () => {
    const cannotDate: Array<[string, ReadingVerdict]> = [
      ["tarot", verdictOf(tarotReading(tropical, marriage))],
      ["iching", verdictOf(ichingReading(marriage, castHexagram(() => 1)))],
      ["runes", verdictOf(runesReading(marriage, drawRunes()))],
      ["celtic", verdictOf(celticCrossReading(tropical, marriage))],
      ["yes no", verdictOf(yesNoReading(marriage))],
      ["chaldean", verdictOf(chaldeanReading("Amit Kaushal", amit.birthDate, marriage))],
    ];
    const lines = cannotDate.map(([name, v]) => {
      expect(v.window, name).toBeNull();
      return v.actions[0].text;
    });
    expect(new Set(lines).size, lines.join(" | ")).toBe(lines.length);
  });

  it("never prints the same sentence in two different methods' verdicts", () => {
    const sentences = (text: string) =>
      text
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 40);
    // The reasoning, which is the part that names planets, cards and periods: the named
    // headline, the named paragraph and the factor, plus the timing line. The plain layer
    // above it is the topic's own advice and is meant to repeat.
    const block = (v: ReadingVerdict) =>
      [...(v.detail ?? []), ...v.actions.filter((a) => a.kind === "window").map((a) => a.text)].join(" ");
    for (const topic of TOPICS) {
      const blocks: Array<[string, ReadingVerdict]> = [
        ["western", verdictOf(westernReading(tropical, topic, now))],
        ["vedic", verdictOf(vedicReading(sidereal, birthUtc, topic, now))],
        ["tarot", verdictOf(tarotReading(tropical, topic))],
        ["numerology", verdictOf(numerologyReading(amit.birthDate, topic, now, "Amit Kaushal"))],
        ["progressions", verdictOf(progressionsReading(tropical, birthUtc, topic, now, 330))],
        ["solar return", verdictOf(solarReturnReading(tropical, topic, now, 330, amit.latitude, amit.longitude))],
        ["transits", verdictOf(transitCalendarReading(tropical, topic, now, 330))],
        ["chaldean", verdictOf(chaldeanReading("Amit Kaushal", amit.birthDate, topic))],
        ["chinese", verdictOf(chineseReading(amit.birthDate, birthUtc, 8, 267, topic, now))],
        ["kp", verdictOf(kpReading(sidereal, topic, now))],
        ["jaimini", verdictOf(jaiminiReading(sidereal, topic, now))],
        ["prashna", verdictOf(prashnaReading(sidereal, topic, now, "25.44, 81.84"))],
        ["iching", verdictOf(ichingReading(topic, castHexagram(() => 1)))],
        ["runes", verdictOf(runesReading(topic, drawRunes()))],
        ["celtic", verdictOf(celticCrossReading(tropical, topic))],
        ["yes no", verdictOf(yesNoReading(topic))],
      ];
      const seen = new Map<string, string>();
      const clashes: string[] = [];
      for (const [name, verdict] of blocks) {
        for (const sentence of sentences(block(verdict))) {
          const previous = seen.get(sentence);
          if (previous && previous !== name) clashes.push(`${topic.id} ${previous}/${name}: ${sentence}`);
          else seen.set(sentence, name);
        }
      }
      expect(clashes, clashes.join("\n")).toEqual([]);
    }
  });

  it("takes the tarot watch line from the guidance card that was drawn", () => {
    const v = verdictOf(tarotReading(tropical, marriage));
    const watch = v.actions.find((a) => a.kind === "watch")?.text ?? "";
    expect(watch).toMatch(/^The guidance card is /);
  });
});
