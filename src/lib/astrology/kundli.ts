import type { BirthChartResult } from "./types";
import { appDayIso } from "@/lib/app-day";
import { sadeSatiPeriods, sadeSatiSigns, type SadeSatiPeriod } from "./sadesati";
import { remediesFor, type RemedyResult } from "./remedies";
import type { Varshaphal } from "./varshaphal";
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

const SIGN_INDEX = (sign: string) => SIGNS.indexOf(sign);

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

const NAISARGIKA: Record<string, number> = { Sun: 60, Moon: 51.43, Venus: 42.86, Jupiter: 34.28, Mercury: 25.71, Mars: 17.14, Saturn: 8.57 };
/** Debilitation points in sidereal longitude: Libra 10, Scorpio 3, Cancer 28, Pisces 15, Capricorn 5, Virgo 27, Aries 20. */
const DEBILITATION: Record<string, number> = { Sun: 190, Moon: 213, Mars: 118, Mercury: 345, Jupiter: 275, Venus: 177, Saturn: 20 };
const DIG_HOUSE: Record<string, number> = { Jupiter: 1, Mercury: 1, Sun: 10, Mars: 10, Saturn: 7, Moon: 4, Venus: 4 };

export interface PlanetStrength {
  planet: string;
  naisargika: number;
  uchcha: number;
  dig: number | null;
  total: number;
  max: number;
}

/**
 * Three of the six shadbala components: natural strength (fixed), exaltation
 * strength (from the longitude) and directional strength (from the house).
 * The other three are not computed, so this is a partial strength, not shadbala.
 */
export function partialStrength(
  planets: Array<{ planet: string; longitude: number; house: number | null }>
): PlanetStrength[] {
  return planets
    .filter((p) => CLASSICAL.includes(p.planet) && p.planet !== undefined)
    .map((p) => {
      let away = Math.abs(norm(p.longitude) - DEBILITATION[p.planet]);
      if (away > 180) away = 360 - away;
      const uchcha = Number((away / 3).toFixed(1));
      let dig: number | null = null;
      if (p.house) {
        let d = Math.abs(p.house - DIG_HOUSE[p.planet]);
        if (d > 6) d = 12 - d;
        dig = Number((60 * (1 - d / 6)).toFixed(1));
      }
      const naisargika = NAISARGIKA[p.planet];
      return {
        planet: p.planet,
        naisargika,
        uchcha,
        dig,
        total: Number((naisargika + uchcha + (dig ?? 0)).toFixed(1)),
        max: 180,
      };
    })
    .sort((a, b) => b.total - a.total);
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
  remedies: RemedyResult;
  varshaphal?: Varshaphal;
  sadeSati: {
    moonSign: string;
    signs: string[];
    periods: SadeSatiPeriod[];
    active: SadeSatiPeriod | null;
    next: SadeSatiPeriod | null;
  };
  vargas: Varga[];
  strength: PlanetStrength[];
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
      ? `Mars is in ${mars?.sign ?? "an unknown sign"}, the ${mars?.house ? ord(mars.house) : "unknown"} house from your lagna, and the ${marsFromMoon ? ord(marsFromMoon) : "unknown"} house from your Moon. ${mangalFromLagna ? "The condition is met from the lagna." : "The condition is not met from the lagna."} ${mangalFromMoon ? "It is met from the Moon." : "It is not met from the Moon."}`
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

  // --- The extra doshas that come from the nodes -------------------------------

  const sun = planets.find((p) => p.planet === "Sun");
  const moonP = planets.find((p) => p.planet === "Moon");
  const jup = planets.find((p) => p.planet === "Jupiter");
  const sat = planets.find((p) => p.planet === "Saturn");
  const rahuP = planets.find((p) => p.planet === "Rahu");
  const ketuP = planets.find((p) => p.planet === "Ketu");

  const separation = (a?: KundliPlanet, b?: KundliPlanet) => {
    if (!a || !b) return null;
    const la = SIGN_INDEX(a.sign) * 30 + a.degree;
    const lb = SIGN_INDEX(b.sign) * 30 + b.degree;
    const d = Math.abs(la - lb) % 360;
    return Number(Math.min(d, 360 - d).toFixed(1));
  };
  const together = (a?: KundliPlanet, b?: KundliPlanet) =>
    !!a && !!b && SIGN_INDEX(a.sign) === SIGN_INDEX(b.sign);

  const grahanSun = together(sun, rahuP) || together(sun, ketuP);
  const grahanMoon = together(moonP, rahuP) || together(moonP, ketuP);
  const grahanWith = grahanSun
    ? (together(sun, rahuP) ? "Rahu" : "Ketu")
    : grahanMoon
      ? (together(moonP, rahuP) ? "Rahu" : "Ketu")
      : null;
  const grahanBody = grahanSun ? "Sun" : grahanMoon ? "Moon" : null;
  const grahanOrb = grahanBody === "Sun" ? separation(sun, grahanWith === "Rahu" ? rahuP : ketuP) : separation(moonP, grahanWith === "Rahu" ? rahuP : ketuP);

  doshas.push({
    name: "Grahan dosha",
    present: grahanSun || grahanMoon,
    rule: "The Sun or the Moon in the same sign as Rahu or Ketu, which is the classical condition for a solar or lunar eclipse falling on that body.",
    detail: grahanBody
      ? `${grahanBody} and ${grahanWith} are both in ${(grahanBody === "Sun" ? sun : moonP)?.sign}, ${grahanOrb}° apart. ${grahanSun ? "A Sun-Rahu or Sun-Ketu pairing is the solar form." : "A Moon-Rahu or Moon-Ketu pairing is the lunar form."}`
      : `Neither the Sun nor the Moon shares a sign with Rahu or Ketu. The Sun is in ${sun?.sign}, the Moon in ${moonP?.sign}, Rahu in ${rahuP?.sign} and Ketu in ${ketuP?.sign}.`,
  });

  doshas.push({
    name: "Guru chandala dosha",
    present: together(jup, rahuP) || together(jup, ketuP),
    rule: "Jupiter in the same sign as Rahu or Ketu.",
    detail: together(jup, rahuP) || together(jup, ketuP)
      ? `Jupiter is in ${jup?.sign} with ${together(jup, rahuP) ? "Rahu" : "Ketu"}, ${separation(jup, together(jup, rahuP) ? rahuP : ketuP)}° apart.`
      : `Jupiter is in ${jup?.sign}, which is neither Rahu's sign (${rahuP?.sign}) nor Ketu's (${ketuP?.sign}).`,
  });

  doshas.push({
    name: "Angarak dosha",
    present: together(mars, rahuP),
    rule: "Mars in the same sign as Rahu.",
    detail: together(mars, rahuP)
      ? `Mars is in ${mars?.sign} with Rahu, ${separation(mars, rahuP)}° apart.`
      : `Mars is in ${mars?.sign} and Rahu in ${rahuP?.sign}, so the two do not share a sign.`,
  });

  doshas.push({
    name: "Shrapit dosha",
    present: together(sat, rahuP),
    rule: "Saturn in the same sign as Rahu.",
    detail: together(sat, rahuP)
      ? `Saturn is in ${sat?.sign} with Rahu, ${separation(sat, rahuP)}° apart.`
      : `Saturn is in ${sat?.sign} and Rahu in ${rahuP?.sign}, so the two do not share a sign.`,
  });

  const moonSignIndex = SIGN_INDEX(moonSign);
  const neighbours = planets.filter(
    (p) => p.planet !== "Moon" && p.planet !== "Rahu" && p.planet !== "Ketu" &&
      [moonSignIndex, (moonSignIndex + 1) % 12, (moonSignIndex + 11) % 12].includes(SIGN_INDEX(p.sign))
  );
  doshas.push({
    name: "Kemadruma dosha",
    present: neighbours.length === 0,
    rule: "No planet in the sign the Moon occupies, or in the sign before or after it, the two signs beside the Moon being the 12th and 2nd from it.",
    detail: neighbours.length === 0
      ? `The Moon is alone in ${moonSign}: no planet sits in ${SIGNS[(moonSignIndex + 11) % 12]}, ${moonSign} or ${SIGNS[(moonSignIndex + 1) % 12]}.`
      : `The Moon in ${moonSign} has ${neighbours.map((p) => `${p.planet} in ${p.sign}`).join(", ")} in its own or an adjacent sign, so the condition is not met.`,
  });

  const limits: string[] = [];
  if (!hasHouses) limits.push("No birth time, so there are no houses and no ascendant: the twelve houses, the house-based doshas and every house reading are missing rather than estimated.");
  limits.push("Rahu and Ketu use the mean node, not the true node. The two differ by up to about 1.5°, which can shift a borderline nakshatra.");
  limits.push("The navamsa (D9), saptamsa (D7) and dashamsa (D10) divisional charts are computed. The other thirteen vargas, the shadbala strengths and the ashtakavarga scores are not, because they need a longer calculation than this build includes.");
  limits.push("Planet strength is partial: only 3 of the 6 shadbala components (natural, exaltation and directional) are computed. Positional, temporal and motional strength, and the aspect strength, are not, and no minimum-strength rule is applied, so these totals rank the planets against each other and are not a shadbala score.");
  limits.push("Dosha cancellation rules are not applied: a manglik chart with a cancellation still shows as manglik here, and the reading says so rather than promising relief.");

  const sadeSatiWindow = (() => {
    const moonIndex = SIGNS.indexOf(moonSign);
    const periods = sadeSatiPeriods(moonIndex, new Date(Math.max(birthUtc.getTime(), now.getTime() - 40 * 365.2425 * 86400000)), 80);
    const today = appDayIso(now);
    const active = periods.find((p) => p.start <= today && p.end >= today) ?? null;
    const next = periods.find((p) => p.start > today) ?? null;
    return { moonSign, signs: sadeSatiSigns(moonIndex), periods, active, next };
  })();

  const remedies = remediesFor({
    planets: planets.map((p, i) => ({ ...p, longitude: positions[i].longitude })),
    hasHouses,
    doshasPresent: doshas.filter((d) => d.present).map((d) => d.name),
    sadeSatiActive: sadeSatiWindow.active !== null,
  });

  return {
    ascendant: hasHouses
      ? { sign: ascSign!, degree: sidereal.ascendantDegree }
      : null,
    houses,
    planets,
    doshas,
    sadeSati: sadeSatiWindow,
    remedies,
    vargas: divisionalCharts(sidereal, birthUtc),
    strength: partialStrength(
      positions.map((p) => ({
        planet: p.planet,
        longitude: p.longitude,
        house: planets.find((q) => q.planet === p.planet)?.house ?? null,
      }))
    ),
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
