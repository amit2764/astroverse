import { describe, expect, it } from "vitest";
import { karanaOf, panchangFor, tithiOf } from "../panchang";

const LAT = 25.44478;
const LON = 81.84322;
const IST = 330;

describe("panchang", () => {
  it("puts the tithi at new moon and full moon", () => {
    // A tithi is the twelfth of the angle from the Sun to the Moon: the first
    // begins at conjunction, and Amavasya is the last one before it.
    expect(tithiOf(0, 0).name).toBe("Pratipada");
    expect(tithiOf(0, 0).paksha).toBe("Shukla");
    expect(tithiOf(0, 12).name).toBe("Dwitiya");
    expect(tithiOf(0, 174).name).toBe("Purnima");
    expect(tithiOf(0, 174).paksha).toBe("Shukla");
    expect(tithiOf(0, 348).name).toBe("Amavasya");
    expect(tithiOf(0, 348).paksha).toBe("Krishna");
    expect(tithiOf(0, 186).name).toBe("Pratipada");
    expect(tithiOf(0, 186).paksha).toBe("Krishna");
  });
  it("cycles the karanas in the right order", () => {
    expect(karanaOf(0, 0).name).toBe("Kimstughna");
    expect(karanaOf(0, 6).name).toBe("Bava");
    expect(karanaOf(0, 12).name).toBe("Balava");
    expect(karanaOf(0, 6 * 57).name).toBe("Shakuni");
    expect(karanaOf(0, 6 * 59).name).toBe("Naga");
  });
  it("finds sunrise before sunset and eight choghadiya inside the day", () => {
    const p = panchangFor(new Date("2026-12-15T06:30:00Z"), LAT, LON, IST);
    expect(p.sunrise).not.toBeNull();
    expect(p.sunset).not.toBeNull();
    expect(p.sunrise! < p.sunset!).toBe(true);
    expect(p.choghadiya).toHaveLength(8);
    expect(p.choghadiya[0].start).toBe(p.sunrise);
    expect(p.choghadiya[7].end).toBe(p.sunset);
    expect(p.rahuKaal).not.toBeNull();
    expect(p.weekday).toBe("Tuesday");
  });
  it("keeps the nakshatra index in range", () => {
    const p = panchangFor(new Date("2026-12-15T06:30:00Z"), LAT, LON, IST);
    expect(p.nakshatra.index).toBeGreaterThanOrEqual(0);
    expect(p.nakshatra.index).toBeLessThan(27);
  });
});
