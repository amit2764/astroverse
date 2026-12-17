import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { buildPeriods } from "../periods";

const chart = calculateBirthChart(
  {
    birthDate: "1994-12-19",
    birthTime: "08:42",
    birthTimeUnknown: false,
    latitude: 25.44478,
    longitude: 81.84322,
    timezoneOffsetMinutes: 330,
  },
  "vedic"
);
const moon = chart.planets.find((p) => p.planet === "Moon")!;

const at = (iso: string) =>
  buildPeriods({
    chart,
    birthUtc: new Date("1994-12-19T03:12:00Z"),
    now: new Date(iso),
    offsetMinutes: 330,
    moonLongitude: moon.longitude,
  });

const reports = at("2026-12-17T06:20:00Z");
const week = reports.Weekly.week!;
const month = reports.Monthly.month!;
const year = reports.Yearly.year!;

const NAME = /\b(Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces|Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn|Rahu|Ketu)\b/;

describe("the three tabs, one job each", () => {
  it("gives weekly seven days from today, and picks the steadiest and the one to watch", () => {
    expect(week.strip).toHaveLength(7);
    expect(week.strip[0].date).toBe(reports.Weekly.start);
    const scores = week.strip.map((d) => d.score);
    expect(week.best.score).toBe(Math.max(...scores));
    expect(week.watch.score).toBe(Math.min(...scores));
    expect(week.bestPlain).toContain(week.best.dayNum);
    expect(week.watchPlain).toContain(week.watch.dayNum);
  });

  it("never calls a day workable while its daylight is void", () => {
    const today = week.strip[0];
    expect(today.label).toBe("Keep small");
    expect(today.tone).toBe("caution");
  });

  it("keeps the plain faces free of planets and signs", () => {
    const faces = [
      week.bestPlain,
      week.watchPlain,
      ...month.areas.map((a) => a.text),
      ...reports.Monthly.rows.map((r) => r.meaning),
      ...month.turns.map((t) => t.text),
      ...year.quarters.flatMap((q) => [q.line1, q.line2]),
      year.best.text,
    ];
    for (const face of faces) expect(face).not.toMatch(NAME);
  });

  it("gives every plain face the computation behind it", () => {
    for (const day of week.strip) expect(day.facts.length).toBeGreaterThan(0);
    for (const area of month.areas) expect(area.facts.length).toBeGreaterThan(0);
    for (const quarter of year.quarters) expect(quarter.facts.length).toBeGreaterThan(0);
    expect(year.best.facts.length).toBeGreaterThan(0);
  });

  it("reads three areas of life, each from its own planet", () => {
    expect(month.areas).toHaveLength(3);
    const planets = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
    const named = month.areas
      .map((a) => planets.find((p) => a.facts[0].startsWith(p)) ?? "")
      .filter(Boolean);
    expect(new Set(named).size).toBe(named.length);
  });

  it("turns the month on its own new and full moon", () => {
    expect(month.turns.length).toBeGreaterThan(0);
    for (const turn of month.turns) {
      expect(["New moon", "Full moon"]).toContain(turn.kind);
      expect(turn.dates.length).toBeGreaterThan(0);
    }
  });

  it("gives the year four quarters with two lines each, and one dated best window", () => {
    expect(year.quarters).toHaveLength(4);
    for (const q of year.quarters) {
      expect(q.line1.length).toBeGreaterThan(0);
      expect(q.pill.length).toBeGreaterThan(0);
    }
    expect(year.best.dates).toMatch(/\d/);
    expect(year.best.text).toContain(year.best.dates);
  });
});
