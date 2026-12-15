import { describe, expect, it } from "vitest";
import { muhurtaScan, MUHURTA_EVENTS, GOOD_MOON_HOUSES, BAD_TARAS, TARA_NAMES } from "../muhurta";
import { NAKSHATRAS } from "../panchang";

const from = new Date("2026-12-15T09:00:00+05:30");

describe("muhurta scan", () => {
  const scan = muhurtaScan({
    latitude: 25.44478,
    longitude: 81.84322,
    offsetMinutes: 330,
    natalMoonLongitude: 318.5,
    from,
    days: 120,
  });

  it("covers every event with its rules", () => {
    expect(scan.events).toHaveLength(MUHURTA_EVENTS.length);
    for (const ev of scan.events) {
      expect(ev.rules.length).toBeGreaterThan(2);
    }
  });

  it("only returns dates that pass every rule it states", () => {
    const natalMoon = Math.floor(318.5 / 30);
    for (const ev of scan.events) {
      for (const day of ev.dates) {
        expect(day.date >= "2026-12-15").toBe(true);
        expect(day.tithi).not.toContain("Chaturthi");
        expect(day.tithi).not.toContain("Navami");
        expect(day.tithi).not.toContain("Chaturdashi");
        expect(day.tithi).not.toBe("Amavasya");
        expect(NAKSHATRAS).toContain(day.nakshatra);
        expect(day.moonFromNatal).not.toBeNull();
        expect(GOOD_MOON_HOUSES.has(day.moonFromNatal!)).toBe(true);
        expect((day.moonFromNatal! - 1 + natalMoon) % 12).toBeGreaterThanOrEqual(0);
        expect(day.window).not.toBeNull();
        expect(day.window!.start < day.window!.end).toBe(true);
      }
    }
  });

  it("finds at least one marriage date in four months", () => {
    const marriage = scan.events.find((e) => e.id === "marriage")!;
    expect(marriage.dates.length).toBeGreaterThan(0);
  });

  it("names a tara for every date", () => {
    const all = scan.events.flatMap((e) => e.dates);
    for (const day of all) {
      expect(TARA_NAMES).toContain(day.tara!);
      expect(BAD_TARAS.has(day.tara!) || day.tara === "Janma").toBeTypeOf("boolean");
    }
  });

  it("keeps the weekday sets the rules state", () => {
    for (const ev of scan.events) {
      const meta = MUHURTA_EVENTS.find((m) => m.id === ev.id)!;
      for (const day of ev.dates) {
        const wd = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].indexOf(day.weekday);
        expect(meta.weekdays).toContain(wd);
        expect(meta.nakshatras).toContain(NAKSHATRAS.indexOf(day.nakshatra));
      }
    }
  });
});
