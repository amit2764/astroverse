import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { buildPeriods, spanLabel } from "../periods";

/** A real profile: 19 December 1994, 08:42, in India. */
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

const reports = at("2026-12-16T18:11:00Z");
const all = Object.values(reports);
const rowsOf = (r: (typeof reports)[keyof typeof reports]) => [
  ...r.rows,
  ...(r.cautionRows ?? []),
  ...(r.focus ?? []),
];

describe("the longer periods on the Today screen", () => {
  it("names its own window in the header, from the day it is read", () => {
    expect(reports.Weekly.rangeLabel).toBe("Next 7 Days • Dec 16 – Dec 23");
    expect(reports.Monthly.rangeLabel).toBe("Next 30 Days • Dec 16 – Jan 15");
    expect(reports.Yearly.rangeLabel).toBe("12-Month Outlook • Dec 2026 – Dec 2027");
  });

  it("prints no date outside the window it prints in the header", () => {
    for (const report of all) {
      for (const row of rowsOf(report)) {
        expect(row.start >= report.start, `${report.period} row starts before the window`).toBe(true);
        expect(row.end <= report.end, `${report.period} row ends after the window`).toBe(true);
        expect(row.dates.length, `${report.period} row without a date badge`).toBeGreaterThan(0);
        expect(row.facts.length, `${report.period} row without a mechanic`).toBeGreaterThan(0);
      }
      for (const quarter of report.quarters ?? []) {
        expect(quarter.start >= report.start).toBe(true);
        expect(quarter.end <= report.end).toBe(true);
      }
    }
  });

  it("puts the exact date of every fact inside the dates of the row it explains", () => {
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const dayOf = (text: string) => {
      const match = text.match(/(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})/);
      if (!match) return null;
      return `${match[3]}-${String(monthNames.indexOf(match[2]) + 1).padStart(2, "0")}-${match[1].padStart(2, "0")}`;
    };
    for (const report of all) {
      for (const row of rowsOf(report)) {
        for (const fact of row.facts) {
          const iso = dayOf(fact);
          if (!iso) continue;
          expect(iso >= row.start && iso <= row.end, `${fact} sits outside ${row.dates}`).toBe(true);
        }
      }
    }
  });

  it("carries a dated window on every period, and a summary sentence over them", () => {
    expect(reports.Weekly.rows.length).toBeGreaterThan(1);
    expect(reports.Monthly.rows.length).toBeGreaterThan(1);
    expect(reports.Monthly.focus?.length).toBeGreaterThan(0);
    for (const report of all) {
      expect(report.keySummary.length).toBeGreaterThan(20);
      expect(report.headline).toBe(report.keySummary);
    }
  });

  it("moves every date when the day it is read moves", () => {
    const tomorrow = at("2026-12-17T18:11:00Z");
    expect(tomorrow.Weekly.start).not.toBe(reports.Weekly.start);
    expect(tomorrow.Weekly.end).not.toBe(reports.Weekly.end);
    expect(tomorrow.Yearly.start).not.toBe(reports.Yearly.start);
    expect(tomorrow.Yearly.quarters![3].end).not.toBe(reports.Yearly.quarters![3].end);
  });

  it("matches the published Sun ingress into sidereal Capricorn", () => {
    // Published: Makar Sankranti falls on 14 January 2027, and the tropical
    // ingress into Capricorn on 21 December 2026.
    const line = reports.Yearly.verification.find((l) => l.includes("Sun enters sidereal Capricorn"));
    expect(line, "no Sun ingress in the year's verification").toBeDefined();
    expect(line).toContain("14 Jan 2027");
    expect(line).toContain("21 Dec 2026");
  });

  it("matches the published new and full moons inside the month", () => {
    const facts = reports.Monthly.verification.join("\n");
    // Published: full moon 24 December 2026 at 01:28 UTC, new moon 7 January 2027 at 20:25 UTC.
    expect(facts).toContain("Full Moon — 24 Dec 2026, 06:58");
    expect(facts).toContain("New Moon — 8 Jan 2027, 01:55");
  });

  it("gives the year four quarters that cover the window end to end", () => {
    const quarters = reports.Yearly.quarters!;
    expect(quarters).toHaveLength(4);
    expect(quarters[0].start).toBe(reports.Yearly.start);
    expect(quarters[3].end).toBe(reports.Yearly.end);
    for (let i = 1; i < quarters.length; i += 1) {
      const previousEnd = quarters[i - 1].end;
      const dayAfter = new Date(`${previousEnd}T00:00:00Z`).getTime() + 86400000;
      expect(quarters[i].start).toBe(new Date(dayAfter).toISOString().slice(0, 10));
    }
    for (const quarter of quarters) {
      expect(quarter.driver.length).toBeGreaterThan(0);
      expect(quarter.facts.length).toBeGreaterThan(0);
      expect(["Lean in", "Hold steady", "Mixed"]).toContain(quarter.decision);
    }
  });

  it("keeps the mechanics out of the plain layer and in the footer", () => {
    const plain = all
      .flatMap((r) => [r.keySummary, ...rowsOf(r).map((row) => `${row.title} ${row.meaning}`)])
      .join(" ");
    expect(plain).not.toMatch(/°|retrograde degree|sextile|trine|square|opposite|conjunct/i);
    for (const report of all) {
      expect(report.verification[0]).toContain("Window:");
      expect(report.verification.join(" ")).toMatch(/ayanamsa/);
    }
  });

  it("prints a date badge as a range when the window is longer than a day", () => {
    expect(spanLabel("2026-12-17", "2026-12-19")).toBe("17–19 Dec");
    expect(spanLabel("2026-12-28", "2027-01-03")).toBe("28 Dec – 3 Jan");
    expect(spanLabel("2026-12-19", "2026-12-19")).toBe("19 Dec");
  });
});
