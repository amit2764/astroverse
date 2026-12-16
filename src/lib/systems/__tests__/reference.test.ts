// Verification against sources outside this codebase.
//
// Every number in this file came from somewhere other than the app: JPL Horizons for
// planetary positions, published worked examples for the Vimshottari timeline, the
// published KP sub-lord tables, a published Ashtakoota report, and the standard
// numerology rules. The assertions keep the app honest against them, and each one
// prints both numbers so a failure says which side moved.

import { describe, expect, it } from "vitest";
import { calculateBirthChart, computeTropicalAscendant } from "@/lib/astrology/engine";
import { dashaSequence } from "@/lib/systems/lore";
import { subLordOf } from "@/lib/systems/content-chinese-kp";
import { lifePath, personalYear } from "@/lib/systems/content-tarot-numerology";
import { gunMilan } from "@/lib/astrology/match";
import { TAROT_DECK } from "@/lib/tarot/deck";
import { castHexagram, castYarrowHexagram } from "@/lib/systems/content-oracles";
import { beneficHits, sadeSatiNow } from "@/lib/systems/content-vedic";
import { getTopic } from "@/lib/systems/readings";
import { saturnSignIndex } from "@/lib/astrology/sadesati";
import { longitudeOf } from "@/lib/astrology/timing";
import * as Astronomy from "astronomy-engine";
import type { BirthChartResult } from "@/lib/astrology/types";

const DAY = 86400000;
const daysBetween = (a: string, b: string) =>
  Math.abs(new Date(a).getTime() - new Date(b).getTime()) / DAY;

function chartAt(utc: string, latitude = 25.44478, longitude = 81.84322) {
  return calculateBirthChart(
    {
      birthDate: utc.slice(0, 10),
      birthTime: utc.slice(11, 16),
      birthTimeUnknown: false,
      latitude,
      longitude,
      timezoneOffsetMinutes: 0,
    },
    "western"
  );
}

describe("planetary positions against JPL Horizons (observer ecliptic longitude, geocentric)", () => {
  // Horizons: https://ssd.jpl.nasa.gov/horizons/ , QUANTITIES=31, CENTER=500@399, ANG_FORMAT=DEG.
  const cases: Array<{ utc: string; horizons: Record<string, number> }> = [
    {
      utc: "1994-12-19T03:12:00Z",
      horizons: {
        Sun: 266.9809107, Moon: 98.4714342, Mercury: 269.7869862, Venus: 223.1518289,
        Mars: 151.3531086, Jupiter: 242.0756129, Saturn: 337.0299795, Uranus: 294.7536234,
        Neptune: 292.1014766, Pluto: 239.079285,
      },
    },
    {
      utc: "2026-12-16T12:00:00Z",
      horizons: {
        Sun: 264.5366032, Moon: 346.0215277, Mercury: 255.5473224, Venus: 219.0941602,
        Mars: 156.891154, Jupiter: 147.0049009, Saturn: 7.9588807, Uranus: 62.838188,
        Neptune: 1.616551, Pluto: 303.9202739,
      },
    },
    {
      utc: "2000-01-01T12:00:00Z",
      horizons: {
        Sun: 280.3689092, Moon: 223.323786, Mercury: 271.8892699, Venus: 241.5657794,
        Mars: 327.9632921, Jupiter: 25.2530685, Saturn: 40.3956366, Uranus: 314.809168,
        Neptune: 303.1930007, Pluto: 251.4547644,
      },
    },
  ];

  it("matches Horizons to within a hundredth of a degree at three epochs", () => {
    const off: string[] = [];
    for (const c of cases) {
      const chart = chartAt(c.utc);
      for (const [planet, want] of Object.entries(c.horizons)) {
        const got = chart.planets.find((p) => p.planet === planet)!.longitude;
        const diff = Math.abs(got - want);
        if (diff > 0.01) off.push(`${c.utc} ${planet}: app ${got.toFixed(4)} vs Horizons ${want} (${diff.toFixed(4)}°)`);
      }
    }
    expect(off).toEqual([]);
  });
});

describe("Vimshottari against published worked timelines", () => {
  // Sources: astroreads.in "Example A" and "Example B", zodiacrise.com's Chennai example.
  // All three publish the mahadasha dates; they use a 365.25-day year where this app
  // uses the mean tropical year, 365.2425, which is the whole of the drift below.
  const cases = [
    {
      label: "A: 14 Mar 1990, 06:20 IST, Pune",
      utc: "1990-03-14T00:50:00Z", lat: 18.52, lon: 73.86,
      moon: { sign: "Virgo", degree: 28.47, nakshatra: "Chitra" },
      published: [
        ["Mars", "1987-07-02", "1994-07-02"],
        ["Rahu", "1994-07-02", "2012-07-01"],
        ["Jupiter", "2012-07-01", "2028-07-01"],
        ["Saturn", "2028-07-01", "2047-07-02"],
      ] as const,
    },
    {
      label: "B: 02 Aug 1993, 21:45 IST, Lucknow",
      utc: "1993-08-02T16:15:00Z", lat: 26.85, lon: 80.95,
      moon: { sign: "Capricorn", degree: 18.55, nakshatra: "Shravana" },
      published: [
        ["Moon", "1987-03-04", "1997-03-03"],
        ["Mars", "1997-03-03", "2004-03-03"],
        ["Rahu", "2004-03-03", "2022-03-03"],
        ["Jupiter", "2022-03-03", "2038-03-03"],
      ] as const,
    },
    {
      label: "C: 21 Nov 1988, 18:30 IST, Chennai",
      utc: "1988-11-21T13:00:00Z", lat: 13.08, lon: 80.27,
      moon: { sign: "Aries", degree: 7.483, nakshatra: "Ashwini" },
      published: [
        ["Ketu", "1984-12-16", "1991-12-18"],
        ["Venus", "1991-12-18", "2011-12-18"],
        ["Sun", "2011-12-18", "2017-12-17"],
        ["Moon", "2017-12-17", "2027-12-18"],
      ] as const,
    },
  ];

  it("agrees with the published Moon position and the published period dates", () => {
    const problems: string[] = [];
    for (const c of cases) {
      const sidereal = calculateBirthChart(
        {
          birthDate: c.utc.slice(0, 10), birthTime: c.utc.slice(11, 16), birthTimeUnknown: false,
          latitude: c.lat, longitude: c.lon, timezoneOffsetMinutes: 0,
        },
        "vedic"
      );
      const moon = sidereal.planets.find((p) => p.planet === "Moon")!;
      if (moon.sign !== c.moon.sign || Math.abs(moon.degreeInSign - c.moon.degree) > 0.05) {
        problems.push(`${c.label} Moon: app ${moon.sign} ${moon.degreeInSign}, published ${c.moon.sign} ${c.moon.degree}`);
      }
      if (moon.nakshatra !== c.moon.nakshatra) {
        problems.push(`${c.label} nakshatra: app ${moon.nakshatra}, published ${c.moon.nakshatra}`);
      }
      const periods = dashaSequence(moon.longitude, new Date(c.utc), new Date(c.utc), c.published.length);
      for (let i = 0; i < c.published.length; i += 1) {
        const [lord, from, to] = c.published[i];
        const got = periods[i];
        if (!got || got.lord !== lord) {
          problems.push(`${c.label} period ${i}: app ${got?.lord}, published ${lord}`);
          continue;
        }
        const startDiff = daysBetween(got.startsAt, from);
        const endDiff = daysBetween(got.endsAt, to);
        if (startDiff > 5 || endDiff > 5) {
          problems.push(
            `${c.label} ${lord}: app ${got.startsAt.slice(0, 10)} to ${got.endsAt.slice(0, 10)}, published ${from} to ${to} (${startDiff.toFixed(0)}d / ${endDiff.toFixed(0)}d out)`
          );
        }
      }
    }
    expect(problems).toEqual([]);
  });
});

describe("KP sub-lord against the published tables", () => {
  it("splits every nakshatra the way the published Ashwini and Bharani tables do", () => {
    // astrocentral.com/articles/calculating-sublords, complete Ashwini and Bharani tables.
    const points: Array<[number, string, string, string]> = [
      [0.5, "Ketu", "Ketu", "0°30' Aries"],
      [2.25, "Ketu", "Venus", "2°15' Aries"],
      [3.5, "Ketu", "Sun", "3°30' Aries"],
      [4.0, "Ketu", "Moon", "4°00' Aries"],
      [5.0, "Ketu", "Mars", "5°00' Aries"],
      [6.0, "Ketu", "Rahu", "6°00' Aries"],
      [8.0, "Ketu", "Jupiter", "8°00' Aries"],
      [10.0, "Ketu", "Saturn", "10°00' Aries"],
      [12.5, "Ketu", "Mercury", "12°30' Aries"],
      [14.0, "Venus", "Venus", "14°00' Aries, Bharani"],
      [16.0, "Venus", "Sun", "16°00' Aries, Bharani"],
      [25.9, "Venus", "Ketu", "25°54' Aries, Bharani"],
    ];
    const problems: string[] = [];
    for (const [lon, star, sub, label] of points) {
      const got = subLordOf(lon);
      if (got.starLord !== star || got.subLord !== sub) {
        problems.push(`${label}: app ${got.starLord}/${got.subLord}, published ${star}/${sub}`);
      }
    }
    expect(problems).toEqual([]);
  });
});

describe("Ashtakoota against a published worked report", () => {
  function moonChart(longitude: number, sign: string): BirthChartResult {
    return {
      system: "vedic", ayanamsa: "lahiri", ayanamsaDegrees: 23.8, houseSystem: "whole_sign",
      sunSign: "Aries", moonSign: sign, ascendantSign: "Aries", ascendantDegree: 0,
      accuracyLimited: false,
      planets: [
        { planet: "Moon", longitude, sign, degreeInSign: longitude % 30, house: 1, retrograde: false },
        { planet: "Mars", longitude: 10, sign: "Aries", degreeInSign: 10, house: 3, retrograde: false },
      ],
      houses: [], aspects: [],
      metadata: { utcTimestamp: "2000-01-01T00:00:00Z", latitude: 0, longitude: 0, engine: "test" },
    };
  }

  it("reproduces the grahanow sample component by component: Rohini bride, Hasta groom, 26 of 36", () => {
    // grahanow.com/sample-report/matching: Varna 1, Vashya 1, Tara 3, Yoni 2,
    // Graha maitri 5, Gana 6, Bhakoot 0, Nadi 8, total 26.
    const result = gunMilan(moonChart(168, "Virgo"), moonChart(45, "Taurus"));
    const published: Record<string, number> = {
      Varna: 1, Vashya: 1, Tara: 3, Yoni: 2, "Graha maitri": 5, Gana: 6, Bhakoot: 0, Nadi: 8,
    };
    const got = Object.fromEntries(result.kootas.map((k) => [k.name, k.score]));
    expect(got).toEqual(published);
    expect(result.total).toBe(26);
  });

  it("records where the three-way yoni rule differs from the full matrix", () => {
    // bharatephemeris.com publishes Rohini bride vs Ashwini groom as 24.5, with Yoni 3.
    // This app scores yoni as same, classical enemy, or neutral, which gives 2 here.
    // The Match screen states that limit; this test keeps the difference visible.
    const result = gunMilan(moonChart(5, "Aries"), moonChart(45, "Taurus"));
    const yoni = result.kootas.find((k) => k.name === "Yoni")!;
    expect(yoni.score).toBe(2);
    expect(result.total).toBe(23.5);
  });
});

describe("numerology against the standard rules", () => {
  it("reduces component by component and keeps master numbers", () => {
    // 19 Dec 1994: 1 + 3 + 5 = 9. 11 Nov 2009: 11 + 11 + 11 = 33, not 6.
    expect(lifePath("1994-12-19")).toBe(9);
    expect(lifePath("2009-11-11")).toBe(33);
    expect(lifePath("1988-11-21")).toBe(22);
    // Personal year 2026 for a 19 December birth: day 1, month 3, year 1 = 5.
    expect(personalYear("1994-12-19", 2026)).toBe(5);
    expect(personalYear("1994-12-19", 2027)).toBe(6);
  });
});

describe("divination rules rather than only determinism", () => {
  it("holds the 78-card deck: 22 majors, 56 minors, no repeated card", () => {
    expect(TAROT_DECK).toHaveLength(78);
    expect(TAROT_DECK.filter((c) => c.arcana === "Major")).toHaveLength(22);
    expect(TAROT_DECK.filter((c) => c.arcana === "Minor")).toHaveLength(56);
    expect(new Set(TAROT_DECK.map((c) => c.name)).size).toBe(78);
  });

  it("casts yarrow-stalk lines with the classical 1/16, 5/16, 7/16, 3/16 distribution", () => {
    const counts: Record<number, number> = { 6: 0, 7: 0, 8: 0, 9: 0 };
    const casts = 20000;
    for (let i = 0; i < casts; i += 1) {
      for (const line of castYarrowHexagram().lines) counts[line] += 1;
    }
    const total = casts * 6;
    // The idealised distribution is 1/16, 5/16, 7/16, 3/16. The stalk simulation sits
    // within about a percentage point of it, because the residue classes of a split
    // heap are not exactly uniform; the tolerance says so rather than hiding it.
    for (const [value, expected] of [[6, 1 / 16], [7, 5 / 16], [8, 7 / 16], [9, 3 / 16]] as const) {
      const share = counts[value] / total;
      expect(Math.abs(share - expected)).toBeLessThan(0.02);
    }
  });

  it("keeps the three-coin cast as a second, honest option: 1/8, 3/8, 3/8, 1/8", () => {
    const counts: Record<number, number> = { 6: 0, 7: 0, 8: 0, 9: 0 };
    const casts = 20000;
    for (let i = 0; i < casts; i += 1) {
      for (const line of castHexagram().lines) counts[line] += 1;
    }
    const total = casts * 6;
    for (const [value, expected] of [[6, 0.125], [7, 0.375], [8, 0.375], [9, 0.125]] as const) {
      const share = counts[value] / total;
      expect(Math.abs(share - expected)).toBeLessThan(0.01);
    }
  });
});

describe("Vedic benefic transits and Sade Sati are computed, not asserted", () => {
  const birth = {
    birthDate: "1994-12-19", birthTime: "08:42", birthTimeUnknown: false,
    latitude: 25.44478, longitude: 81.84322, timezoneOffsetMinutes: 330,
  };
  const sidereal = calculateBirthChart(birth, "vedic");
  const now = new Date("2026-12-16T00:00:00Z");
  const ayanamsa = sidereal.ayanamsaDegrees ?? 0;

  it("each benefic passage is a real aspect to the cusp it names", () => {
    const hits = beneficHits(sidereal, getTopic("marriage"), now, 24);
    expect(hits.length).toBeGreaterThan(0);
    const angles: Record<string, number> = { conjunct: 0, conjunction: 0, sextile: 60, square: 90, trine: 120, opposite: 180, opposition: 180 };
    for (const hit of hits.slice(0, 6)) {
      const when = new Date(`${hit.when}T12:00:00Z`);
      const body = hit.planet === "Venus" ? Astronomy.Body.Venus : Astronomy.Body.Jupiter;
      const longitude = longitudeOf(body, when);
      const target =
        hit.target === "Moon"
          ? sidereal.planets.find((p) => p.planet === "Moon")!.longitude
          : hit.target === "ascendant"
            ? sidereal.houses[0]
            : sidereal.houses[getTopic("marriage").houses[0] - 1];
      let diff = Math.abs(longitude - (target + ayanamsa));
      if (diff > 180) diff = 360 - diff;
      const want = angles[hit.aspect.toLowerCase()];
      // The hit is bisected to the second; this samples noon of the same day, so the
      // slack below is a day of motion, not tolerance on the aspect.
      expect(Math.abs(diff - want), `${hit.planet} ${hit.aspect} ${hit.target} on ${hit.when}`).toBeLessThan(1.5);
    }
  });

  it("the Sade Sati phase is the sign Saturn is actually in", () => {
    // His Moon is in Gemini, so Saturn's passage over Taurus, Gemini and Cancer is the
    // Sade Sati. Saturn was in that band in the early 2000s.
    const during = sadeSatiNow(sidereal, new Date("2001-06-01T00:00:00Z"));
    expect(during).not.toBeNull();
    const middle = new Date(`${during!.start}T00:00:00Z`);
    expect(["Taurus", "Gemini", "Cancer"]).toContain(during!.sign);
    expect(saturnSignIndex(new Date(`${during!.start}T12:00:00Z`))).toBe(
      ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"].indexOf(during!.sign)
    );
    expect(middle.getTime()).toBeLessThanOrEqual(new Date("2001-06-01T00:00:00Z").getTime());
    // And today he is outside it, which is why the reading has no Sade Sati section.
    expect(sadeSatiNow(sidereal, now)).toBeNull();
  });
});

describe("the ascendant against a published chart", () => {
  it("reproduces astrotheme's positions for Albert Einstein to the arcminute", () => {
    // astrotheme.com/astrology/Albert_Einstein publishes Sun 23d30' Pisces, Moon 14d32'
    // Sagittarius, Ascendant 11d38' Cancer for 14 March 1879, 11:30 LMT, Ulm (48N24,
    // 10E00). Local mean time at 10 east is UT+40m, so the moment is 10:50 UT. This is a
    // different century, hemisphere and time standard from his own chart, which is the
    // point: the same code path has to land on all three.
    const chart = calculateBirthChart(
      {
        birthDate: "1879-03-14", birthTime: "11:30", birthTimeUnknown: false,
        latitude: 48.4, longitude: 10.0, timezoneOffsetMinutes: 40,
      },
      "western"
    );
    const sun = chart.planets.find((p) => p.planet === "Sun")!;
    const moon = chart.planets.find((p) => p.planet === "Moon")!;
    const ascendant = computeTropicalAscendant(new Date("1879-03-14T10:50:00Z"), 48.4, 10.0);
    expect(sun.sign).toBe("Pisces");
    expect(Math.abs(sun.degreeInSign - (23 + 30 / 60))).toBeLessThan(0.05);
    expect(moon.sign).toBe("Sagittarius");
    expect(Math.abs(moon.degreeInSign - (14 + 32 / 60))).toBeLessThan(0.05);
    expect(ascendant).toBeGreaterThan(90);
    expect(ascendant).toBeLessThan(120);
    expect(Math.abs(ascendant - (90 + 11 + 38 / 60))).toBeLessThan(0.05);
  });
});
