import { describe, expect, it } from "vitest";
import * as Astronomy from "astronomy-engine";
import {
  progressedChart,
  solarReturnMoment,
  transitHits,
  nextProgressedIngress,
  longitudeOf,
  moonPhaseName,
} from "../timing";

const birth = new Date("1990-06-15T08:50:00Z"); // 14:20 IST
const now = new Date("2026-12-15T00:00:00Z");

describe("secondary progressions", () => {
  it("advances one day per year", () => {
    const p = progressedChart(birth, now);
    expect(p.ageYears).toBeCloseTo(36.5, 0);
    const days = (p.moment.getTime() - birth.getTime()) / 86400000;
    expect(days).toBeCloseTo(p.ageYears, 1);
  });
  it("moves the Sun about a degree a year", () => {
    const a = progressedChart(birth, birth);
    const b = progressedChart(birth, new Date(birth.getTime() + 10 * 365.2425 * 86400000));
    const sunA = a.points.find((p) => p.planet === "Sun")!;
    const sunB = b.points.find((p) => p.planet === "Sun")!;
    let d = sunB.longitude - sunA.longitude;
    if (d < 0) d += 360;
    expect(d).toBeGreaterThan(9);
    expect(d).toBeLessThan(11);
  });
  it("names the eight phases", () => {
    expect(moonPhaseName(0)).toBe("new moon");
    expect(moonPhaseName(90)).toBe("first quarter");
    expect(moonPhaseName(180)).toBe("full moon");
    expect(moonPhaseName(270)).toBe("last quarter");
  });
  it("finds a future progressed ingress", () => {
    const i = nextProgressedIngress(birth, now, "Sun");
    expect(i).not.toBeNull();
    expect(i!.yearsAway).toBeGreaterThan(0);
    expect(i!.when.getTime()).toBeGreaterThan(now.getTime());
  });
});

describe("solar return", () => {
  it("lands within two days of the birthday and puts the Sun back on its degree", () => {
    const natalSun = longitudeOf(Astronomy.Body.Sun, birth);
    const when = solarReturnMoment(natalSun, now)!;
    expect(when).not.toBeNull();
    const md = `${when.getUTCMonth() + 1}-${when.getUTCDate()}`;
    expect(["6-13", "6-14", "6-15", "6-16", "6-17"]).toContain(md);
    let d = Math.abs(longitudeOf(Astronomy.Body.Sun, when) - natalSun);
    if (d > 180) d = 360 - d;
    expect(d).toBeLessThan(0.01);
  });
});

describe("transit hits", () => {
  it("returns sorted exact hits and re-finds the same aspect at the date given", () => {
    const target = longitudeOf(Astronomy.Body.Saturn, new Date(now.getTime() + 40 * 86400000));
    const hits = transitHits([{ name: "Sun", longitude: target }], now, 3, [
      { name: "Saturn", body: Astronomy.Body.Saturn },
    ]);
    expect(hits.length).toBeGreaterThan(0);
    for (let i = 1; i < hits.length; i++) {
      expect(hits[i].when.getTime()).toBeGreaterThanOrEqual(hits[i - 1].when.getTime());
    }
    const h = hits[0];
    const angle = { conjunct: 0, sextile: 60, square: 90, trine: 120, opposite: 180 }[h.aspect]!;
    let d = Math.abs(longitudeOf(Astronomy.Body.Saturn, h.when) - target - angle);
    if (d > 180) d = 360 - d;
    expect(d).toBeLessThan(0.05);
  });
});
