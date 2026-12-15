import type { BirthChartResult } from "./types";
import { calculateBirthChart } from "./engine";
import { solarReturnMoment } from "./timing";
import { HOUSE_THEMES } from "./daily";
import { meanNode } from "./kundli";

const DAY = 86400000;
const norm = (d: number) => ((d % 360) + 360) % 360;

export const SIGN_NAMES = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

/** The planet that rules each sign, which is what the muntha's lord means. */
export const SIGN_LORDS = [
  "Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury",
  "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter",
];

export interface VarshaphalPlanet {
  planet: string;
  sign: string;
  house: number | null;
}

export interface Varshaphal {
  years: number;
  returnAt: string;
  nextReturnAt: string | null;
  place: string;
  lagna: { sign: string; degree: number | null } | null;
  planets: VarshaphalPlanet[];
  muntha: { sign: string; house: number | null; theme: string; lord: string } | null;
  yearLord: { planet: string; rule: string } | null;
  natalLagna: string | null;
  limits: string[];
  cites: string[];
}

const iso = (d: Date) => d.toISOString();

/** The solar return that opened the current year, and the one that closes it. */
function currentReturn(natalSunTropical: number, now: Date): { start: Date; next: Date | null } | null {
  let cursor = new Date(now.getTime() - 400 * DAY);
  let last: Date | null = null;
  for (let i = 0; i < 4; i++) {
    const r = solarReturnMoment(natalSunTropical, cursor);
    if (!r) break;
    if (r.getTime() <= now.getTime()) {
      last = r;
      cursor = new Date(r.getTime() + DAY);
    } else {
      return last ? { start: last, next: r } : null;
    }
  }
  return last ? { start: last, next: null } : null;
}

export function varshaphalFor(
  natal: BirthChartResult,
  birthUtc: Date,
  now: Date,
  offsetMinutes: number,
  placeName: string
): Varshaphal {
  const natalSun = natal.planets.find((p) => p.planet === "Sun");
  const ayanamsa = natal.ayanamsaDegrees ?? 0;
  const natalSunTropical = natalSun ? norm(natalSun.longitude + ayanamsa) : null;
  const natalLagna = natal.ascendantSign;

  const limits: string[] = [
    "The year chart is cast for the place you were born, because that is the place this profile holds. Tajika casts it for where you actually live at the return, so the lagna and the houses can differ if you have moved.",
    "The year lord here is the lord of the muntha sign, which is the simple rule. A full varshesha picks among five candidates (muntha lord, natal lagna lord, year lagna lord, trirashi lord and the lord of the return's weekday) by panchavargiya bala, and that strength calculation is not built here.",
    "No Tajika aspects or yogas (ithasala, isarpha, nakta) are computed, and no mudda dasha. This is the return chart and the muntha, nothing further.",
    "The muntha needs the natal lagna, so a profile without a birth time gets no muntha and no year lord.",
  ];
  const cites = [
    "Solar return: the moment the Sun's apparent geocentric longitude returns to its longitude at birth, found by bisection on the Sun's own position.",
    "Muntha: the natal lagna sign advanced one sign per completed year, which is the Tajika rule for the year's point.",
    "Year lord: the ruler of the muntha's sign, from the classical sign rulerships.",
    "House themes are the same twelve the day reading uses.",
  ];

  if (natalSunTropical === null) {
    return {
      years: 0, returnAt: iso(now), nextReturnAt: null, place: placeName,
      lagna: null, planets: [], muntha: null, yearLord: null, natalLagna,
      limits: ["No Sun position in the natal chart, so no return could be found.", ...limits],
      cites,
    };
  }

  const window = currentReturn(natalSunTropical, now);
  if (!window) {
    return {
      years: 0, returnAt: iso(now), nextReturnAt: null, place: placeName,
      lagna: null, planets: [], muntha: null, yearLord: null, natalLagna,
      limits: ["No solar return was found in the search window.", ...limits],
      cites,
    };
  }

  // The year count is the number of returns since birth, which is what the
  // muntha advances by.
  const years = Math.max(0, Math.round((window.start.getTime() - birthUtc.getTime()) / (365.2425 * DAY)));

  // Cast the year chart for the return moment at the birth place.
  const localMs = window.start.getTime() + offsetMinutes * 60000;
  const local = new Date(localMs);
  const pad = (n: number) => String(n).padStart(2, "0");
  const yearChart = calculateBirthChart(
    {
      birthDate: `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}`,
      birthTime: `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`,
      birthTimeUnknown: false,
      latitude: natal.metadata.latitude,
      longitude: natal.metadata.longitude,
      timezoneOffsetMinutes: offsetMinutes,
    },
    "vedic"
  );

  const yearAsc = yearChart.ascendantSign;
  const yearAscIndex = yearAsc ? SIGN_NAMES.indexOf(yearAsc) : null;

  const yearAyanamsa = yearChart.ayanamsaDegrees ?? 0;
  const rahuLon = norm(meanNode(window.start) - yearAyanamsa);
  const nodes = [
    { planet: "Rahu", longitude: rahuLon },
    { planet: "Ketu", longitude: norm(rahuLon + 180) },
  ];

  const planets: VarshaphalPlanet[] = [
    ...yearChart.planets
      .filter((p) => p.planet !== "Uranus" && p.planet !== "Neptune" && p.planet !== "Pluto")
      .map((p) => ({ planet: p.planet, longitude: p.longitude })),
    ...nodes,
  ].map((p) => {
    const sign = SIGN_NAMES[Math.floor(norm(p.longitude) / 30) % 12];
    return {
      planet: p.planet,
      sign,
      house: yearAscIndex === null ? null : ((SIGN_NAMES.indexOf(sign) - yearAscIndex + 12) % 12) + 1,
    };
  });

  const muntha = natalLagna
    ? (() => {
        const index = (SIGN_NAMES.indexOf(natalLagna) + years) % 12;
        const house = yearAscIndex === null ? null : ((index - yearAscIndex + 12) % 12) + 1;
        return {
          sign: SIGN_NAMES[index],
          house,
          theme: house ? HOUSE_THEMES[house - 1] : "",
          lord: SIGN_LORDS[index],
        };
      })()
    : null;

  return {
    years,
    returnAt: iso(window.start),
    nextReturnAt: window.next ? iso(window.next) : null,
    place: placeName,
    lagna: yearAsc ? { sign: yearAsc, degree: yearChart.ascendantDegree } : null,
    planets,
    muntha,
    yearLord: muntha ? { planet: muntha.lord, rule: "Lord of the muntha sign." } : null,
    natalLagna,
    limits,
    cites,
  };
}
