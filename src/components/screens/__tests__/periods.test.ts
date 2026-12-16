import { describe, expect, it } from "vitest";
import { periodContent, type Period, type Scope } from "@/components/screens/Horoscope";

/** One planet's days, with the count of aspects it makes on each, the shape the API sends. */
const days = (...dates: string[]): Record<string, number> =>
  Object.fromEntries(dates.map((d) => [d, 1]));

/** Four windows of the same sky, shaped the way the API builds them, counted from today.
 *  Mercury leads all four, which is exactly the case that used to collapse into one piece of
 *  copy. */
const scopes: { week: Scope; month: Scope; year: Scope } = {
  week: {
    Mercury: days("2026-12-21", "2026-12-22", "2026-12-26"),
    Moon: days("2026-12-23"),
  },
  month: {
    Mercury: days("2026-12-21", "2026-12-22", "2026-12-26", "2026-12-29", "2027-01-04", "2027-01-11"),
    Moon: days("2026-12-23", "2027-01-02"),
    Venus: days("2027-01-07"),
  },
  year: {
    Mercury: days(
      "2026-12-21", "2026-12-22", "2026-12-26", "2026-12-29", "2027-01-04",
      "2027-01-11", "2027-02-08", "2027-03-14", "2027-05-02", "2027-07-19", "2027-09-30",
    ),
    Moon: days("2026-12-23", "2027-01-02", "2027-04-11", "2027-08-06"),
    Venus: days("2027-01-07", "2027-06-01"),
    Saturn: days("2027-10-12"),
  },
};

const yearLord = { planet: "Jupiter", rule: "Jupiter colours the year through expansion and agreements." };

const view = (period: Period) =>
  periodContent("Daily" === period ? "Daily" : period, {
    goodFor: ["messages", "paperwork"],
    holdOff: ["signing without reading"],
    week: [],
    month: [],
    scopes,
    yearLord,
  });

const block = (period: Period) => {
  const v = view(period);
  return [v.meta, v.note ?? "", ...v.good, ...v.hold].join(" | ");
};

describe("the four periods on the Today screen", () => {
  it("cannot render the same block twice", () => {
    const periods: Period[] = ["Daily", "Weekly", "Monthly", "Yearly"];
    const blocks = periods.map(block);
    for (let i = 0; i < blocks.length; i += 1) {
      for (let j = i + 1; j < blocks.length; j += 1) {
        expect(blocks[i], `${periods[i]} reads like ${periods[j]}`).not.toBe(blocks[j]);
      }
    }
  });

  it("counts the days in its own window, not the longest one", () => {
    expect(view("Weekly").meta).toContain("3 exact days");
    expect(view("Monthly").meta).toContain("6 exact days");
    expect(view("Yearly").meta).toContain("leads the year, 11 days");
  });

  it("takes good and hold from the planets that land in the window", () => {
    // Two planets land in this week, so two lines; the month carries three, so three.
    expect(view("Weekly").good).toHaveLength(2);
    expect(view("Weekly").good[0]).toContain("Mercury, 3 days");
    expect(view("Weekly").good[1]).toContain("Moon, 1 day");
    expect(view("Monthly").good).toHaveLength(3);
    // The month carries a third planet, so the longer view says something the week cannot.
    expect(view("Monthly").note).toContain("The month adds Venus, 1 day from 7 Jan");
    expect(view("Monthly").hold[0]).toContain("Mercury, 6 days");
    expect(view("Yearly").good[0]).toContain("Mercury, 11 days");
  });

  it("prints a day once, and says so when a day carries two hits", () => {
    const note = view("Monthly").note ?? "";
    const listed = note.split("Moon,")[0];
    const dates = listed.match(/\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/g) ?? [];
    expect(dates.length).toBeGreaterThan(3);
    expect(new Set(dates).size).toBe(dates.length);

    const doubled = periodContent("Weekly", {
      goodFor: [], holdOff: [], week: [], month: [], yearLord,
      scopes: { week: { Mercury: { "2026-12-21": 2 } }, month: {}, year: {} },
    });
    expect(doubled.note ?? "").toContain("21 Dec, twice");
    expect((doubled.note ?? "").split("21 Dec").length - 1).toBe(1);
  });

  it("says what the longer view changes when the driver is the same", () => {
    const same = periodContent("Monthly", {
      goodFor: [], holdOff: [], week: [], month: [], yearLord,
      scopes: {
        week: { Mercury: days("2026-12-21", "2026-12-22") },
        month: { Mercury: days("2026-12-21", "2026-12-22", "2026-12-30", "2027-01-05") },
        year: {},
      },
    });
    expect(same.note ?? "").toContain("Same driver as the week, stretched");
    expect(same.note ?? "").toContain("2 more Mercury days");
  });
});
