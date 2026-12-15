import * as Astronomy from "astronomy-engine";
import type {
  AstrologySystem,
  BirthChartResult,
  BirthInput,
  ChartAspect,
  PlanetaryPosition,
} from "./types";

const ZODIAC_SIGNS = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
] as const;

const NAKSHATRAS = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
  "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni",
  "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha",
  "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
] as const;

function norm360(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/**
 * Lahiri (Chitra Paksha) Ayanamsa approximation in degrees for a given Date.
 * Reference: 23°51'11" (23.853056°) at J2000.0 (2000-01-01T12:00:00Z),
 * precessing at ~50.29" per Julian year (0.0139694°/year).
 */
export function getLahiriAyanamsa(date: Date): number {
  const j2000 = Date.UTC(2000, 0, 1, 12, 0, 0);
  const yearsSinceJ2000 = (date.getTime() - j2000) / (365.25 * 86400 * 1000);
  return 23.853056 + yearsSinceJ2000 * 0.0139694;
}

function getSign(longitude: number): { sign: string; degreeInSign: number } {
  const lon = norm360(longitude);
  const idx = Math.floor(lon / 30) % 12;
  return {
    sign: ZODIAC_SIGNS[idx],
    degreeInSign: Number((lon % 30).toFixed(2)),
  };
}

function getNakshatra(siderealLon: number): string {
  const idx = Math.floor(norm360(siderealLon) / (360 / 27)) % 27;
  return NAKSHATRAS[idx];
}

function getPlanetEclipticLongitude(body: Astronomy.Body, date: Date): number {
  if (body === Astronomy.Body.Sun) {
    return norm360(Astronomy.SunPosition(date).elon);
  }
  const vec = Astronomy.GeoVector(body, date, true);
  const ecl = Astronomy.Ecliptic(vec);
  return norm360(ecl.elon);
}

function isRetrograde(body: Astronomy.Body, date: Date): boolean {
  if (body === Astronomy.Body.Sun || body === Astronomy.Body.Moon) return false;
  const prev = new Date(date.getTime() - 3600 * 1000);
  const lonNow = getPlanetEclipticLongitude(body, date);
  const lonPrev = getPlanetEclipticLongitude(body, prev);
  let diff = lonNow - lonPrev;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return diff < 0;
}

/**
 * Ascendant ecliptic longitude (tropical).
 *
 * The ascendant is the point of the ecliptic crossing the eastern horizon, i.e.
 * the ecliptic degree whose hour angle is about -90° from the meridian. With
 * RAMC the right ascension of the meridian and eps the obliquity:
 *
 *   tan(ASC) = cos(RAMC) / -(sin(RAMC)·cos(eps) + tan(lat)·sin(eps))
 *
 * The denominator sign matters: dropping it (or negating both terms) returns the
 * descendant, 180° away. Verified against an independent horizon-crossing solve
 * for northern, southern, equatorial and high-latitude cases in
 * __tests__/ascendant.test.ts.
 */
export function computeTropicalAscendant(
  date: Date,
  latitude: number,
  longitude: number
): number {
  const gmstHours = Astronomy.SiderealTime(date);
  const lstHours = (gmstHours + longitude / 15 + 24) % 24;
  const ramcRad = (lstHours * 15 * Math.PI) / 180;
  // Keep tan(lat) finite; beyond ±89.5° the ascendant is degenerate anyway.
  const latRad = (Math.max(-89.5, Math.min(89.5, latitude)) * Math.PI) / 180;
  const epsRad = (23.4392911 * Math.PI) / 180;

  const y = Math.cos(ramcRad);
  const x = -(Math.sin(ramcRad) * Math.cos(epsRad) + Math.tan(latRad) * Math.sin(epsRad));
  return norm360((Math.atan2(y, x) * 180) / Math.PI);
}

function computeAspects(planets: PlanetaryPosition[]): ChartAspect[] {
  const defs: Array<{ name: ChartAspect["aspect"]; angle: number; orb: number }> = [
    { name: "Conjunction", angle: 0, orb: 8 },
    { name: "Sextile", angle: 60, orb: 5 },
    { name: "Square", angle: 90, orb: 7 },
    { name: "Trine", angle: 120, orb: 7 },
    { name: "Opposition", angle: 180, orb: 8 },
  ];

  const aspects: ChartAspect[] = [];
  for (let i = 0; i < planets.length; i++) {
    for (let j = i + 1; j < planets.length; j++) {
      let diff = Math.abs(planets[i].longitude - planets[j].longitude);
      if (diff > 180) diff = 360 - diff;
      for (const d of defs) {
        const orb = Math.abs(diff - d.angle);
        if (orb <= d.orb) {
          aspects.push({
            planetA: planets[i].planet,
            planetB: planets[j].planet,
            aspect: d.name,
            orb: Number(orb.toFixed(2)),
          });
          break;
        }
      }
    }
  }
  return aspects;
}

/** House number (1-12) for an ecliptic longitude, from the 12 cusps. */
function houseOf(longitude: number, cusps: number[]): number | null {
  if (cusps.length !== 12) return null;
  return Math.floor(norm360(longitude - cusps[0]) / 30) + 1;
}

export function calculateBirthChart(
  input: BirthInput,
  system: AstrologySystem
): BirthChartResult {
  const timeStr = !input.birthTimeUnknown && input.birthTime ? input.birthTime : "12:00";
  const [year, month, day] = input.birthDate.split("-").map(Number);
  const [hour, minute] = timeStr.split(":").map(Number);
  const offsetMs = (input.timezoneOffsetMinutes ?? 0) * 60 * 1000;
  const utcDate = new Date(Date.UTC(year, month - 1, day, hour, minute, 0) - offsetMs);

  const ayanamsaDeg = system === "vedic" ? getLahiriAyanamsa(utcDate) : 0;

  let ascendantLon: number | null = null;
  let houses: number[] = [];
  if (!input.birthTimeUnknown && input.birthTime) {
    const tropAsc = computeTropicalAscendant(utcDate, input.latitude, input.longitude);
    ascendantLon = system === "vedic" ? norm360(tropAsc - ayanamsaDeg) : tropAsc;
    // Western: equal houses from the ascendant degree.
    // Vedic: whole-sign houses, cusp 1 at 0° of the ascendant's sign.
    const start =
      system === "vedic" ? Math.floor(ascendantLon / 30) * 30 : ascendantLon;
    houses = Array.from({ length: 12 }, (_, i) => norm360(start + i * 30));
  }

  const bodies: Array<{ name: string; body: Astronomy.Body }> = [
    { name: "Sun", body: Astronomy.Body.Sun },
    { name: "Moon", body: Astronomy.Body.Moon },
    { name: "Mercury", body: Astronomy.Body.Mercury },
    { name: "Venus", body: Astronomy.Body.Venus },
    { name: "Mars", body: Astronomy.Body.Mars },
    { name: "Jupiter", body: Astronomy.Body.Jupiter },
    { name: "Saturn", body: Astronomy.Body.Saturn },
    { name: "Uranus", body: Astronomy.Body.Uranus },
    { name: "Neptune", body: Astronomy.Body.Neptune },
    { name: "Pluto", body: Astronomy.Body.Pluto },
  ];

  const planets: PlanetaryPosition[] = bodies.map(({ name, body }) => {
    const tropLon = getPlanetEclipticLongitude(body, utcDate);
    const lon = system === "vedic" ? norm360(tropLon - ayanamsaDeg) : tropLon;
    const { sign, degreeInSign } = getSign(lon);
    return {
      planet: name,
      longitude: Number(lon.toFixed(4)),
      sign,
      degreeInSign,
      house: houseOf(lon, houses),
      retrograde: isRetrograde(body, utcDate),
      ...(system === "vedic" ? { nakshatra: getNakshatra(lon) } : {}),
    };
  });

  const sun = planets.find((p) => p.planet === "Sun")!;
  const moon = planets.find((p) => p.planet === "Moon")!;
  const ascInfo = ascendantLon !== null ? getSign(ascendantLon) : null;

  return {
    system,
    ayanamsa: system === "vedic" ? "lahiri" : null,
    ayanamsaDegrees: system === "vedic" ? Number(ayanamsaDeg.toFixed(4)) : null,
    houseSystem: system === "vedic" ? "whole_sign" : "equal",
    sunSign: sun.sign,
    moonSign: moon.sign,
    ascendantSign: ascInfo?.sign ?? null,
    ascendantDegree: ascInfo?.degreeInSign ?? null,
    accuracyLimited: input.birthTimeUnknown || !input.birthTime,
    planets,
    houses,
    aspects: computeAspects(planets),
    metadata: {
      utcTimestamp: utcDate.toISOString(),
      latitude: input.latitude,
      longitude: input.longitude,
      engine: "astronomy-engine (MIT)",
    },
  };
}
