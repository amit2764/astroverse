import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { GLOSSARY } from "../glossary";
import { LEARN } from "../learn";
import {
  SYSTEMS,
  getTopic,
  numerologyReading,
  tarotReading,
  vedicReading,
  westernReading,
  type SystemReading,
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

function readingsFor(topicId: string): SystemReading[] {
  const topic = getTopic(topicId);
  return [
    westernReading(tropical, topic, now),
    vedicReading(sidereal, birthUtc, topic, now),
    tarotReading(tropical, topic),
    numerologyReading(input.birthDate, topic, now),
  ];
}

describe("content depth", () => {
  it("gives every system at least six sections for every question", () => {
    for (const topic of ["marriage", "business", "career", "study", "relationships", "health", "money", "family"]) {
      for (const reading of readingsFor(topic)) {
        expect(reading.sections.length).toBeGreaterThanOrEqual(6);
        expect(reading.sections.length).toBeLessThanOrEqual(12);
      }
    }
  });

  it("cites computed facts in every section", () => {
    for (const reading of readingsFor("marriage")) {
      for (const section of reading.sections) {
        expect(section.cites.length).toBeGreaterThan(0);
      }
    }
  });

  it("marks what the system cannot answer, in every system", () => {
    for (const reading of readingsFor("career")) {
      expect(reading.sections.some((s) => s.limit)).toBe(true);
    }
  });

  it("only uses glossary terms that exist", () => {
    const missing: string[] = [];
    for (const topic of ["marriage", "health", "money"]) {
      for (const reading of readingsFor(topic)) {
        for (const section of reading.sections) {
          for (const match of section.body.matchAll(/\[\[([a-z0-9-]+)(?:\|[^\]]+)?\]\]/g)) {
            if (!GLOSSARY[match[1]]) missing.push(`${reading.system}: ${match[1]}`);
          }
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it("explains something in most sections", () => {
    for (const reading of readingsFor("marriage")) {
      const withTerms = reading.sections.filter((s) => /\[\[[a-z0-9-]+/.test(s.body)).length;
      expect(withTerms).toBeGreaterThanOrEqual(Math.ceil(reading.sections.length * 0.4));
    }
  });

  it("differs between topics inside one system", () => {
    const marriage = westernReading(tropical, getTopic("marriage"), now);
    const career = westernReading(tropical, getTopic("career"), now);
    const marriageText = marriage.sections.map((s) => s.body).join(" ");
    const careerText = career.sections.map((s) => s.body).join(" ");
    expect(marriageText).not.toBe(careerText);
  });
});

describe("learn layer", () => {
  it("covers every system with method, strengths and limits", () => {
    for (const system of SYSTEMS) {
      const screen = LEARN[system.id];
      expect(screen.what.length).toBeGreaterThan(0);
      expect(screen.method.length).toBeGreaterThanOrEqual(2);
      expect(screen.goodAt.length).toBeGreaterThan(0);
      expect(screen.cannot.length).toBeGreaterThan(0);
      expect(screen.caution.length).toBeGreaterThan(20);
    }
  });
});
