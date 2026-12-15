import { afterEach, describe, expect, it, vi } from "vitest";
import {
  formatOffset,
  isValidTimeZone,
  offsetMinutesAt,
  resolveBirthMoment,
  searchPlaces,
} from "../geo";

describe("timezone offsets for a birth date", () => {
  it("returns the historical offset, not today's", () => {
    expect(offsetMinutesAt(Date.parse("1994-12-19T00:00:00Z"), "Asia/Kolkata")).toBe(330);
    expect(offsetMinutesAt(Date.parse("1994-10-14T00:00:00Z"), "Europe/London")).toBe(60);
    expect(offsetMinutesAt(Date.parse("1994-01-14T00:00:00Z"), "Europe/London")).toBe(0);
    expect(offsetMinutesAt(Date.parse("1985-03-05T00:00:00Z"), "Australia/Sydney")).toBe(600);
    expect(offsetMinutesAt(Date.parse("2026-07-01T00:00:00Z"), "America/New_York")).toBe(-240);
    expect(offsetMinutesAt(Date.parse("2026-01-01T00:00:00Z"), "America/New_York")).toBe(-300);
  });

  it("resolves a wall-clock birth time to UTC in the right zone", () => {
    const kolkata = resolveBirthMoment("1994-12-19", "08:42", "Asia/Kolkata");
    expect(kolkata.offsetMinutes).toBe(330);
    expect(kolkata.utc.toISOString()).toBe("1994-12-19T03:12:00.000Z");

    const london = resolveBirthMoment("1994-10-14", "08:42", "Europe/London");
    expect(london.offsetMinutes).toBe(60);
    expect(london.utc.toISOString()).toBe("1994-10-14T07:42:00.000Z");

    const sydney = resolveBirthMoment("1985-03-05", "22:15", "Australia/Sydney");
    expect(sydney.offsetMinutes).toBe(600);
    expect(sydney.utc.toISOString()).toBe("1985-03-05T12:15:00.000Z");
  });

  it("rejects unknown zones", () => {
    expect(isValidTimeZone("Asia/Kolkata")).toBe(true);
    expect(isValidTimeZone("Mars/Olympus")).toBe(false);
    expect(() => resolveBirthMoment("1994-12-19", "08:42", "Mars/Olympus")).toThrow();
  });

  it("formats offsets for display", () => {
    expect(formatOffset(330)).toBe("UTC+05:30");
    expect(formatOffset(-300)).toBe("UTC-05:00");
    expect(formatOffset(0)).toBe("UTC+00:00");
  });
});

describe("place lookup", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses the built-in gazetteer when the geocoder is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const places = await searchPlaces("Prayagraj");
    expect(places.length).toBeGreaterThan(0);
    expect(places[0].name).toBe("Prayagraj");
    expect(places[0].timeZone).toBe("Asia/Kolkata");
    expect(places[0].latitude).toBeCloseTo(25.4358, 3);
  });

  it("maps geocoder results and keeps the timezone", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          results: [
            {
              id: 1234,
              name: "Bristol",
              latitude: 51.4545,
              longitude: -2.5879,
              country: "United Kingdom",
              admin1: "England",
              timezone: "Europe/London",
            },
          ],
        }),
      })
    );
    const places = await searchPlaces("Bristol");
    expect(places).toHaveLength(1);
    expect(places[0]).toMatchObject({
      name: "Bristol",
      region: "England",
      country: "United Kingdom",
      timeZone: "Europe/London",
    });
  });

  it("returns nothing for very short queries", async () => {
    expect(await searchPlaces("a")).toEqual([]);
  });
});
