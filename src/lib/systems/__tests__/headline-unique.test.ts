import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { TOPICS, getTopic, numerologyReading, tarotReading, vedicReading, westernReading } from "../readings";
import { chineseReading, kpReading } from "../content-chinese-kp";
import { jaiminiReading, prashnaReading } from "../content-jaimini-prashna";
import { castHexagram, ichingReading, runesReading, drawRunes } from "../content-oracles";
import { celticCrossReading, yesNoReading } from "../content-spreads";
import { progressionsReading, solarReturnReading, transitCalendarReading } from "../content-timing";
import { chaldeanReading } from "../content-chaldean";
import type { ReadingVerdict } from "../verdict";

/**
 * The face of a reading is the pill, the headline and the takeaway. Two methods that
 * print the same headline for the same question are telling the reader that the choice
 * of method does not matter, which is the one thing the app exists to deny. This test
 * holds every method on every question to its own sentence, and it is deliberately
 * strict: a method that has nothing of its own to say fails the build rather than
 * falling back to the question's shared copy.
 */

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

const tropical = calculateBirthChart(amit, "western");
const sidereal = calculateBirthChart(amit, "vedic");
const tropicalOther = calculateBirthChart(other, "western");
const siderealOther = calculateBirthChart(other, "vedic");
const birthUtc = new Date("1994-12-19T03:12:00Z");
const birthUtcOther = new Date("1988-03-04T10:50:00Z");
const now = new Date("2026-12-15T06:00:00Z");

const verdictOf = (reading: { verdict?: ReadingVerdict }) => reading.verdict as ReadingVerdict;

function verdictsFor(topicId: string, chartSet: "amit" | "other"): Array<[string, ReadingVerdict]> {
  const topic = getTopic(topicId);
  const vedic = chartSet === "amit" ? sidereal : siderealOther;
  const western = chartSet === "amit" ? tropical : tropicalOther;
  const utc = chartSet === "amit" ? birthUtc : birthUtcOther;
  return [
    ["western", verdictOf(westernReading(western, topic, now))],
    ["vedic", verdictOf(vedicReading(vedic, utc, topic, now))],
    ["kp", verdictOf(kpReading(vedic, topic, now))],
    ["jaimini", verdictOf(jaiminiReading(vedic, topic, now))],
    ["prashna", verdictOf(prashnaReading(vedic, topic, now, "25.44, 81.84"))],
    ["tarot", verdictOf(tarotReading(western, topic))],
    ["numerology", verdictOf(numerologyReading(chartSet === "amit" ? amit.birthDate : other.birthDate, topic, now, chartSet === "amit" ? "Amit Kaushal" : "Other Person"))],
    ["chinese", verdictOf(chineseReading(chartSet === "amit" ? amit.birthDate : other.birthDate, utc, 8, 267, topic, now))],
    ["progressions", verdictOf(progressionsReading(western, utc, topic, now, 330))],
    ["solar return", verdictOf(solarReturnReading(western, topic, now, 330, amit.latitude, amit.longitude))],
    ["transits", verdictOf(transitCalendarReading(western, topic, now, 330))],
    ["chaldean", verdictOf(chaldeanReading(chartSet === "amit" ? "Amit Kaushal" : "Other Person", chartSet === "amit" ? amit.birthDate : other.birthDate, topic))],
    ["iching", verdictOf(ichingReading(topic, castHexagram(() => 1)))],
    // A seeded draw: the runes headline depends on the cast, so an unseeded draw made this
    // test fail once in a fresh clone when two random casts happened to read the same.
    ["runes", verdictOf(runesReading(topic, drawRunes(3, () => 0.37)))],
    ["celtic", verdictOf(celticCrossReading(western, topic))],
    ["yes no", verdictOf(yesNoReading(topic))],
  ];
}

describe("every method answers in its own words", () => {
  it("gives no two methods the same headline on the same question", () => {
    const clashes: string[] = [];
    for (const topic of TOPICS) {
      const seen = new Map<string, string>();
      for (const [name, verdict] of verdictsFor(topic.id, "amit")) {
        const headline = verdict.headline.trim();
        const owner = seen.get(headline);
        if (owner) clashes.push(`${topic.id}: ${owner} and ${name} both say "${headline}"`);
        else seen.set(headline, name);
      }
    }
    expect(clashes, clashes.join("\n")).toEqual([]);
  });

  it("gives no two methods the same takeaway on the same question", () => {
    const clashes: string[] = [];
    for (const topic of TOPICS) {
      const seen = new Map<string, string>();
      for (const [name, verdict] of verdictsFor(topic.id, "amit")) {
        const takeaway = verdict.takeaway.trim();
        const owner = seen.get(takeaway);
        if (owner) clashes.push(`${topic.id}: ${owner} and ${name} share a takeaway`);
        else seen.set(takeaway, name);
      }
    }
    expect(clashes, clashes.join("\n")).toEqual([]);
  });

  it("puts the meaning on the face, not only the name of the value", () => {
    // His 22:13 brief, in his own example: "Your Pisces Karakamsa puts Jupiter in the
    // 5th house - love grows through joy and shared values". The named value comes first
    // and a plain clause says what it means. A headline that is only a label fails here.
    const bare: string[] = [];
    for (const topic of TOPICS) {
      for (const [name, verdict] of verdictsFor(topic.id, "amit")) {
        const headline = verdict.headline.trim();
        // Dates are not words a reader counts: "Open 22 Dec 2026 – 11 Jan 2027" is a date,
        // not six words of prose, so month names and bare numbers are excluded here.
        const MONTHS = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)$/i;
        const words = headline
          .split(/\s+/)
          .filter(Boolean)
          .filter((w) => !MONTHS.test(w) && !/^\d{1,4}$/.test(w)).length;
        const clause = headline.split(/\s+[\u2014-]\s+|:\s+/).slice(1).join(" ").trim();
        const meaningWords = clause.split(/\s+/).filter(Boolean).length;
        // A label is short and says nothing a reader can use. A sentence that already
        // carries its own meaning in prose passes on length alone.
        if (words < 8 && meaningWords < 5) bare.push(`${topic.id}/${name}: "${headline}"`);
      }
    }
    expect(bare, bare.join("\n")).toEqual([]);
  });

  it("never lets the paragraph repeat the headline", () => {
    // A body that says its own title again is the defect he caught by eye: the paragraph
    // has to start where the headline stops. Any six-word run shared between the two is
    // an echo, so the build fails on one.
    const grams = (text: string) => {
      const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
      const out = new Set<string>();
      for (let i = 0; i + 6 <= words.length; i += 1) out.add(words.slice(i, i + 6).join(" "));
      return out;
    };
    const echoes: string[] = [];
    for (const topic of TOPICS) {
      for (const [name, verdict] of verdictsFor(topic.id, "amit")) {
        const head = grams(verdict.headline);
        const shared = [...grams(verdict.takeaway)].filter((g) => head.has(g));
        if (shared.length) echoes.push(`${topic.id}/${name}: "${shared[0]}"`);
      }
    }
    expect(echoes, echoes.join("\n")).toEqual([]);
  });

  it("keeps the converted headlines short, plain and free of the colon shape", () => {
    // His 00:26 brief: the h2 is a plain sentence of 8 to 10 words, no colon, no double
    // clause, no untranslated term. These three are converted; each method joins this list
    // as its copy is rewritten, so the rule cannot drift back.
    const converted = new Set(["kp", "iching", "numerology", "jaimini", "progressions", "chinese", "western", "vedic", "tarot", "celtic", "yes no", "prashna", "chaldean", "solar return", "transits", "runes"]);
    const bad: string[] = [];
    for (const topic of TOPICS) {
      for (const [name, verdict] of verdictsFor(topic.id, "amit")) {
        if (!converted.has(name)) continue;
        const headline = verdict.headline.trim();
        // Dates are not words a reader counts: "Open 22 Dec 2026 – 11 Jan 2027" is a date,
        // not six words of prose, so month names and bare numbers are excluded here.
        const MONTHS = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)$/i;
        const words = headline
          .split(/\s+/)
          .filter(Boolean)
          .filter((w) => !MONTHS.test(w) && !/^\d{1,4}$/.test(w)).length;
        if (words > 11) bad.push(`${topic.id}/${name}: ${words} words: "${headline}"`);
        if (headline.includes(":")) bad.push(`${topic.id}/${name}: colon: "${headline}"`);
        if (headline.split(/\s+-\s+/).length > 2) bad.push(`${topic.id}/${name}: more than one dash clause: "${headline}"`);
      }
    }
    expect(bad, bad.join("\n")).toEqual([]);
  });

  it("gives a different headline for a different chart", () => {
    // The drawn methods are excluded: their headline comes from the cards, and this test
    // draws the same cards for both charts on purpose so the draw cannot be the difference.
    // Prashna is excluded for the same kind of reason: a horary chart is cast for the
    // moment of asking, so the birth chart is not its input at all.
    // "yes no" belongs here too: its headline comes from a random card, so two charts can
    // legitimately print the same sentence and the test was failing at random on it.
    const drawn = new Set(["tarot", "iching", "runes", "celtic", "prashna", "yes no"]);
    const same: string[] = [];
    for (const topic of TOPICS) {
      const a = new Map(verdictsFor(topic.id, "amit"));
      const b = new Map(verdictsFor(topic.id, "other"));
      for (const [name, first] of a) {
        if (drawn.has(name)) continue;
        const second = b.get(name);
        if (second && first.headline === second.headline) same.push(`${topic.id}: ${name} prints the same headline for two charts`);
      }
    }
    expect(same, same.join("\n")).toEqual([]);
  });
});
