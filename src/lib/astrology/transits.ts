import * as Astronomy from "astronomy-engine";
import type { BirthChartResult } from "./types";

export interface TransitPosition {
  planet: string;
  longitude: number;
  sign: string;
  retrograde: boolean;
}

export interface TransitAspect {
  transitPlanet: string;
  natalPoint: string;
  aspect: "Conjunction" | "Sextile" | "Square" | "Trine" | "Opposition";
  orb: number;
  tone: "supportive" | "testing" | "intense";
}

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

const BODIES: Array<{ name: string; body: Astronomy.Body }> = [
  { name: "Sun", body: Astronomy.Body.Sun },
  { name: "Mercury", body: Astronomy.Body.Mercury },
  { name: "Venus", body: Astronomy.Body.Venus },
  { name: "Mars", body: Astronomy.Body.Mars },
  { name: "Jupiter", body: Astronomy.Body.Jupiter },
  { name: "Saturn", body: Astronomy.Body.Saturn },
];

const norm360 = (deg: number) => ((deg % 360) + 360) % 360;

function longitudeOf(body: Astronomy.Body, date: Date): number {
  if (body === Astronomy.Body.Sun) return norm360(Astronomy.SunPosition(date).elon);
  return norm360(Astronomy.Ecliptic(Astronomy.GeoVector(body, date, true)).elon);
}

export function getTransitPositions(date: Date): TransitPosition[] {
  return BODIES.map(({ name, body }) => {
    const longitude = longitudeOf(body, date);
    const now = longitude;
    const before = longitudeOf(body, new Date(date.getTime() - 3600 * 1000));
    let diff = now - before;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    return {
      planet: name,
      longitude: Number(longitude.toFixed(4)),
      sign: SIGNS[Math.floor(longitude / 30) % 12],
      retrograde: name !== "Sun" && diff < 0,
    };
  });
}

/** Transiting planets aspecting the natal Sun, Moon or Ascendant, tightest first. */
export function findTransitAspects(chart: BirthChartResult, date: Date): TransitAspect[] {
  const natal: Array<{ point: string; longitude: number }> = [];
  const sun = chart.planets.find((p) => p.planet === "Sun");
  const moon = chart.planets.find((p) => p.planet === "Moon");
  if (sun) natal.push({ point: "Sun", longitude: sun.longitude });
  if (moon) natal.push({ point: "Moon", longitude: moon.longitude });
  if (chart.houses.length === 12) natal.push({ point: "Ascendant", longitude: chart.houses[0] });

  const defs: Array<{ aspect: TransitAspect["aspect"]; angle: number; orb: number; tone: TransitAspect["tone"] }> = [
    { aspect: "Conjunction", angle: 0, orb: 3, tone: "intense" },
    { aspect: "Sextile", angle: 60, orb: 2.5, tone: "supportive" },
    { aspect: "Square", angle: 90, orb: 3, tone: "testing" },
    { aspect: "Trine", angle: 120, orb: 3, tone: "supportive" },
    { aspect: "Opposition", angle: 180, orb: 3, tone: "testing" },
  ];

  const found: TransitAspect[] = [];
  for (const transit of getTransitPositions(date)) {
    for (const point of natal) {
      let diff = Math.abs(transit.longitude - point.longitude);
      if (diff > 180) diff = 360 - diff;
      for (const def of defs) {
        const orb = Math.abs(diff - def.angle);
        if (orb <= def.orb) {
          found.push({
            transitPlanet: transit.planet,
            natalPoint: point.point,
            aspect: def.aspect,
            orb: Number(orb.toFixed(2)),
            tone: def.tone,
          });
          break;
        }
      }
    }
  }
  return found.sort((a, b) => a.orb - b.orb);
}
