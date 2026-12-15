import type { BirthChartResult } from "./types";
import { getTransitPositions } from "./transits";
import { moonLongitudeAt, nakshatraOf } from "./daily";

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

const norm = (deg: number) => ((deg % 360) + 360) % 360;
const CLASSICAL = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];

const ORD = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];
const ord = (n: number) => ORD[n] ?? `${n}th`;

const OWN_SIGNS: Record<string, string[]> = {
  Sun: ["Leo"], Moon: ["Cancer"], Mars: ["Aries", "Scorpio"], Mercury: ["Gemini", "Virgo"],
  Jupiter: ["Sagittarius", "Pisces"], Venus: ["Taurus", "Libra"], Saturn: ["Capricorn", "Aquarius"],
};
const EXALTED: Record<string, { sign: string; debilitated: string }> = {
  Sun: { sign: "Aries", debilitated: "Libra" },
  Moon: { sign: "Taurus", debilitated: "Scorpio" },
  Mars: { sign: "Capricorn", debilitated: "Cancer" },
  Mercury: { sign: "Virgo", debilitated: "Pisces" },
  Jupiter: { sign: "Cancer", debilitated: "Capricorn" },
  Venus: { sign: "Pisces", debilitated: "Virgo" },
  Saturn: { sign: "Libra", debilitated: "Aries" },
};

function dignity(planet: string, sign: string): string {
  if (EXALTED[planet]?.sign === sign) return "exalted";
  if (EXALTED[planet]?.debilitated === sign) return "debilitated";
  if (OWN_SIGNS[planet]?.includes(sign)) return "own sign";
  return "neutral";
}

/** Navamsa (D9): each 3°20' of the zodiac maps to one navamsa sign, cycled from Aries. */
export function navamsaSign(longitude: number): string {
  const index = Math.floor(norm(longitude) / (30 / 9) + 1e-9) % 12;
  return SIGNS[index];
}

/**
 * Mean lunar node. The true node oscillates by about 1.5°, so this is the mean
 * one and the reading says so rather than implying more precision than it has.
 */
export function meanNode(date: Date): number {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const T = (jd - 2451545.0) / 36525;
  return norm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T);
}

/** Saptamsa (D7): 7 parts of a sign. Odd signs count from the sign itself, even signs from the 7th from it. */
export function saptamsaSign(longitude: number): string {
  const n = norm(longitude);
  const sign = Math.floor(n / 30) % 12;
  const part = Math.floor((n % 30) / (30 / 7) + 1e-9);
  const start = sign % 2 === 0 ? sign : (sign + 6) % 12;
  return SIGNS[(start + part) % 12];
}

/** Dashamsa (D10): 10 parts of 3°. Odd signs count from the sign itself, even signs from the 9th from it. */
export function dashamsaSign(longitude: number): string {
  const n = norm(longitude);
  const sign = Math.floor(n / 30) % 12;
  const part = Math.floor((n % 30) / 3 + 1e-9);
  const start = sign % 2 === 0 ? sign : (sign + 8) % 12;
  return SIGNS[(start + part) % 12];
}

export interface Varga {
  name: string;
  code: string;
  about: string;
  rule: string;
  lagna: string | null;
  planets: Array<{ planet: string; sign: string }>;
}

export function divisionalCharts(sidereal: BirthChartResult, birthUtc: Date): Varga[] {
  const hasAsc = sidereal.houses.length === 12 && sidereal.houses[0] !== undefined;
  const nodeLon = norm(meanNode(birthUtc) - (sidereal.ayanamsaDegrees ?? 0));
  const points = [
    ...sidereal.planets.filter((p) => CLASSICAL.includes(p.planet)).map((p) => ({ planet: p.planet, longitude: p.longitude })),
    { planet: "Rahu", longitude: nodeLon },
    { planet: "Ketu", longitude: norm(nodeLon + 180) },
  ];
  const ascLon = hasAsc ? sidereal.houses[0] : null;
  const make = (name: string, code: string, about: string, rule: string, f: (l: number) => string): Varga => ({
    name, code, about, rule,
    lagna: ascLon !== null ? f(ascLon) : null,
    planets: points.map((p) => ({ planet: p.planet, sign: f(p.longitude) })),
  });
  return [
    make("Navamsa", "D9", "marriage and the partner, and the inner strength of each planet", "Each sign is split into nine parts of 3°20' and the parts run from Aries onward.", navamsaSign),
    make("Saptamsa", "D7", "children and what you create (not marriage)", "Each sign is split into seven parts; odd signs count from the sign itself, even signs from the 7th from it.", saptamsaSign),
    make("Dashamsa", "D10", "career, status and public life", "Each sign is split into ten parts of 3°; odd signs count from the sign itself, even signs from the 9th from it.", dashamsaSign),
  ];
}

export interface KundliPlanet {
  planet: string;
  sign: string;
  degree: number;
  house: number | null;
  nakshatra: string;
  pada: number;
  retrograde: boolean;
  dignity: string;
  navamsa: string;
}

export interface KundliHouse {
  house: number;
  sign: string;
  occupants: string[];
}

export interface Dosha {
  name: string;
  present: boolean;
  rule: string;
  detail: string;
}

export interface Kundli {
  ascendant: { sign: string; degree: number | null } | null;
  houses: KundliHouse[];
  planets: KundliPlanet[];
  doshas: Dosha[];
  vargas: Varga[];
  counts: { planets: number; houses: number; doshasPresent: number };
  limits: string[];
  cites: string[];
}

export function fullKundli(
  sidereal: BirthChartResult,
  birthUtc: Date,
  now: Date
): Kundli {
  const hasHouses = sidereal.houses.length === 12 && sidereal.ascendantSign !== null;
  const ascSign = sidereal.ascendantSign;
  const ascIndex = ascSign ? SIGNS.indexOf(ascSign) : null;

  const nodeLongitude = norm(meanNode(birthUtc) - (sidereal.ayanamsaDegrees ?? 0));
  const rahu = nodeLongitude;
  const ketu = norm(nodeLongitude + 180);

  const positions = [
    ...sidereal.planets.filter((p) => CLASSICAL.includes(p.planet)).map((p) => ({
      planet: p.planet,
      longitude: p.longitude,
      retrograde: p.retrograde,
      house: p.house,
    })),
    { planet: "Rahu", longitude: rahu, retrograde: true, house: null as number | null },
    { planet: "Ketu", longitude: ketu, retrograde: true, house: null as number | null },
  ];

  const planets: KundliPlanet[] = positions.map((p) => {
    const sign = SIGNS[Math.floor(norm(p.longitude) / 30) % 12];
    const nak = nakshatraOf(p.longitude);
    const house = hasHouses && ascIndex !== null
      ? ((Math.floor(norm(p.longitude) / 30) - ascIndex + 12) % 12) + 1
      : null;
    return {
      planet: p.planet,
      sign,
      degree: Number((norm(p.longitude) % 30).toFixed(2)),
      house,
      nakshatra: nak.name,
      pada: nak.pada,
      retrograde: p.retrograde,
      dignity: dignity(p.planet, sign),
      navamsa: navamsaSign(p.longitude),
    };
  });

  const houses: KundliHouse[] = hasHouses && ascIndex !== null
    ? Array.from({ length: 12 }, (_, i) => {
        const sign = SIGNS[(ascIndex + i) % 12];
        return {
          house: i + 1,
          sign,
          occupants: planets.filter((p) => p.house === i + 1).map((p) => p.planet),
        };
      })
    : [];

  // --- Doshas: the actual classical conditions, checked -----------------------

  const mars = planets.find((p) => p.planet === "Mars");
  const mangalFromLagna = hasHouses && mars?.house ? [1, 2, 4, 7, 8, 12].includes(mars.house) : false;
  const moonSign = sidereal.moonSign;
  const marsFromMoon = mars
    ? ((SIGNS.indexOf(mars.sign) - SIGNS.indexOf(moonSign) + 12) % 12) + 1
    : null;
  const mangalFromMoon = marsFromMoon ? [1, 2, 4, 7, 8, 12].includes(marsFromMoon) : false;

  const doshas: Dosha[] = [];

  doshas.push({
    name: "Mangal dosha (manglik)",
    present: mangalFromLagna || mangalFromMoon,
    rule: "Mars placed in the 1st, 2nd, 4th, 7th, 8th or 12th house, counted from the lagna or from the Moon.",
    detail: hasHouses
      ? `Mars is in the ${mars?.house ? ord(mars.house) : "unknown"} house from your lagna (${mars?.sign ?? "unknown"}), and the ${marsFromMoon ? ord(marsFromMoon) : "unknown"} house from your Moon. ${mangalFromLagna ? "The condition is met from the lagna." : "The condition is not met from the lagna."} ${mangalFromMoon ? "It is met from the Moon." : "It is not met from the Moon."}`
      : `Mars is in ${mars?.sign ?? "unknown"}, but without a birth time there are no houses, so the house condition cannot be checked.`,
  });

  // Kaal sarp: every classical planet on one side of the Rahu–Ketu axis.
  const inArc = (from: number, to: number, value: number) => {
    const span = norm(to - from);
    return norm(value - from) <= span;
  };
  const longitudeOf = (name: string) => positions.find((p) => p.planet === name)!.longitude;
  const forward = CLASSICAL.map(longitudeOf);
  const allForward = forward.every((lon) => inArc(rahu, ketu, lon));
  const allBackward = forward.every((lon) => inArc(ketu, rahu, lon));
  const kaalSarp = allForward || allBackward;

  doshas.push({
    name: "Kaal sarp dosha",
    present: kaalSarp,
    rule: "All seven classical planets lying inside the arc between Rahu and Ketu, so none of them is outside the axis.",
    detail: kaalSarp
      ? `All seven classical planets fall between Rahu at ${rahu.toFixed(2)}° and Ketu at ${ketu.toFixed(2)}°, on the ${allForward ? "Rahu to Ketu" : "Ketu to Rahu"} side.`
      : `At least one classical planet sits outside the Rahu–Ketu axis, so the condition is not met. Rahu is at ${rahu.toFixed(2)}°, Ketu at ${ketu.toFixed(2)}°.`,
  });

  // Sade sati: Saturn transiting the 12th, 1st or 2nd sign from the natal Moon.
  const saturnNow = getTransitPositions(now).find((p) => p.planet === "Saturn")!;
  const saturnSidereal = norm(saturnNow.longitude - (sidereal.ayanamsaDegrees ?? 0));
  const saturnSign = SIGNS[Math.floor(saturnSidereal / 30) % 12];
  const fromMoon = ((SIGNS.indexOf(saturnSign) - SIGNS.indexOf(moonSign) + 12) % 12) + 1;
  const sadeSati = [12, 1, 2].includes(fromMoon);

  doshas.push({
    name: "Sade sati",
    present: sadeSati,
    rule: "Saturn transiting the 12th, 1st or 2nd sign from your natal Moon.",
    detail: `Saturn is in ${saturnSign} today, which is the ${ord(fromMoon)} house from your Moon in ${moonSign}. ${sadeSati ? "That places you inside the sade sati window." : "That places you outside the sade sati window."}`,
  });

  const limits: string[] = [];
  if (!hasHouses) limits.push("No birth time, so there are no houses and no ascendant: the twelve houses, the house-based doshas and every house reading are missing rather than estimated.");
  limits.push("Rahu and Ketu use the mean node, not the true node. The two differ by up to about 1.5°, which can shift a borderline nakshatra.");
  limits.push("The navamsa (D9), saptamsa (D7) and dashamsa (D10) divisional charts are computed. The other thirteen vargas, the shadbala strengths and the ashtakavarga scores are not, because they need a longer calculation than this build includes.");
  limits.push("Dosha cancellation rules are not applied: a manglik chart with a cancellation still shows as manglik here, and the reading says so rather than promising relief.");

  return {
    ascendant: hasHouses
      ? { sign: ascSign!, degree: sidereal.ascendantDegree }
      : null,
    houses,
    planets,
    doshas,
    vargas: divisionalCharts(sidereal, birthUtc),
    counts: {
      planets: planets.length,
      houses: houses.length,
      doshasPresent: doshas.filter((d) => d.present).length,
    },
    limits,
    cites: [
      `Ayanamsa: ${sidereal.ayanamsaDegrees}° (Lahiri)`,
      `Ascendant: ${ascSign ?? "not cast"}${sidereal.ascendantDegree !== null ? ` ${sidereal.ascendantDegree}°` : ""}`,
      `Rahu (mean node): ${rahu.toFixed(2)}°, Ketu: ${ketu.toFixed(2)}°`,
      `Moon: ${moonSign} ${sidereal.planets.find((p) => p.planet === "Moon")?.degreeInSign}°`,
      `Saturn today: ${saturnSign} (sidereal)`,
    ],
  };
}

export { moonLongitudeAt };
