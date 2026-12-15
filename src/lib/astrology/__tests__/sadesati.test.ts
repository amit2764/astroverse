import { describe, expect, it } from "vitest";
import * as Astronomy from "astronomy-engine";
import { sadeSatiPeriods, sadeSatiSigns, saturnSignIndex } from "../sadesati";
import { getLahiriAyanamsa } from "../engine";

describe("sade sati", () => {
  it("names the three signs around the natal Moon", () => {
    // Moon in Aquarius (10): Capricorn, Aquarius, Pisces
    expect(sadeSatiSigns(10)).toEqual(["Capricorn", "Aquarius", "Pisces"]);
  });
  it("agrees with the sidereal Saturn computed independently", () => {
    const date = new Date("2026-12-15T00:00:00Z");
    const tropical = ((Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Saturn, date, true)).elon % 360) + 360) % 360;
    const sidereal = ((tropical - getLahiriAyanamsa(date)) % 360 + 360) % 360;
    expect(saturnSignIndex(date)).toBe(Math.floor(sidereal / 30));
    expect(saturnSignIndex(date)).toBe(11); // sidereal Pisces in December 2026
  });
  it("finds a Sade Sati for an Aquarius Moon covering 2020 to 2027", () => {
    const periods = sadeSatiPeriods(10, new Date("2016-01-01T00:00:00Z"), 20);
    expect(periods.length).toBeGreaterThan(0);
    const p = periods[0];
    expect(p.start).toBe("2020-01-26");
    expect(p.end).toBe("2027-06-04");
    const firsts = p.phases.filter((x, i) => p.phases.findIndex((y) => y.phase === x.phase) === i);
    expect(firsts.map((x) => x.phase)).toEqual(["rising", "peak", "setting"]);
    expect(firsts.map((x) => x.sign)).toEqual(["Capricorn", "Aquarius", "Pisces"]);
  });
});
