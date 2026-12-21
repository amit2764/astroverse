import { describe, expect, it } from "vitest";
import type { Panchang } from "@/lib/astrology/panchang";
import { dailyLine } from "@/lib/daily-line";

/** The morning line is one short message: the day, the moon, and the one window worth
 *  knowing. No chart, no promise, nothing that the app's first screen does not also say. */

const day = {
  weekday: "Monday",
  nakshatra: { name: "Rohini", pada: 2 },
  tithi: { paksha: "Shukla", name: "Dashami", percent: 42 },
  rahuKaal: { name: "Rahu kaal", start: "10:30", end: "12:00" },
} as unknown as Panchang;

describe("dailyLine", () => {
  it("says the day, the moon and the window, and points at the app", () => {
    const text = dailyLine(day, new Date("2026-12-21T01:30:00Z"));
    expect(text).toContain("Monday");
    expect(text).toContain("21 December");
    expect(text).toContain("Moon in Rohini");
    expect(text).toContain("Shukla Dashami");
    expect(text).toContain("Rahu kaal 10:30-12:00");
    expect(text).toContain("Today's reading is open");
    expect(text.split("\n").length).toBeLessThanOrEqual(5);
  });

  it("drops the window rather than printing a broken one when the day has none", () => {
    const bare = { ...day, rahuKaal: undefined } as unknown as Panchang;
    const text = dailyLine(bare, new Date("2026-12-21T01:30:00Z"));
    expect(text).not.toContain("Rahu kaal");
    expect(text).toContain("Moon in Rohini");
  });
});
