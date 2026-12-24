import type { BirthChartResult } from "./types";
import { appDayIso, appWeekdayIndex } from "@/lib/app-day";
import { getTransitPositions } from "./transits";

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

const NAKSHATRAS = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha",
  "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada",
  "Uttara Bhadrapada", "Revati",
];

/** Classical gana classification, used for what a day is suited to. */
const GANA: Record<string, "deva" | "manushya" | "rakshasa"> = {
  Ashwini: "deva", Bharani: "manushya", Krittika: "rakshasa", Rohini: "manushya", Mrigashira: "deva",
  Ardra: "manushya", Punarvasu: "deva", Pushya: "deva", Ashlesha: "rakshasa", Magha: "rakshasa",
  "Purva Phalguni": "manushya", "Uttara Phalguni": "manushya", Hasta: "deva", Chitra: "rakshasa",
  Swati: "deva", Vishakha: "rakshasa", Anuradha: "deva", Jyeshtha: "rakshasa", Mula: "rakshasa",
  "Purva Ashadha": "manushya", "Uttara Ashadha": "manushya", Shravana: "deva", Dhanishta: "rakshasa",
  Shatabhisha: "rakshasa", "Purva Bhadrapada": "manushya", "Uttara Bhadrapada": "manushya", Revati: "deva",
};

const TITHI_NAMES = [
  "Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami",
  "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi",
];

const WEEKDAY_LORDS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];

const PHASES = [
  { name: "New Moon", until: 22.5 },
  { name: "Waxing crescent", until: 67.5 },
  { name: "First quarter", until: 112.5 },
  { name: "Waxing gibbous", until: 157.5 },
  { name: "Full Moon", until: 202.5 },
  { name: "Waning gibbous", until: 247.5 },
  { name: "Last quarter", until: 292.5 },
  { name: "Waning crescent", until: 337.5 },
  { name: "New Moon", until: 360 },
];

const norm = (deg: number) => ((deg % 360) + 360) % 360;

export function nakshatraOf(longitude: number): { name: string; pada: number; index: number } {
  const span = 360 / 27;
  const n = norm(longitude);
  const index = Math.floor(n / span);
  const within = n % span;
  return { name: NAKSHATRAS[index], pada: Math.floor(within / (span / 4)) + 1, index };
}

export interface MoonPhase {
  elongation: number;
  name: string;
  illumination: number;
  tithiNumber: number;
  tithi: string;
  paksha: "waxing" | "waning";
}

export function moonPhase(date: Date): MoonPhase {
  const positions = getTransitPositions(date);
  const sun = positions.find((p) => p.planet === "Sun")!;
  const moonLongitude = moonLongitudeAt(date);
  const elongation = norm(moonLongitude - sun.longitude);
  const phase = PHASES.find((p) => elongation < p.until) ?? PHASES[0];
  const tithiNumber = Math.floor(elongation / 12) + 1;
  const paksha: "waxing" | "waning" = elongation < 180 ? "waxing" : "waning";
  const within = tithiNumber <= 15 ? tithiNumber : tithiNumber - 15;
  const name =
    tithiNumber === 15 ? "Purnima" : tithiNumber === 30 ? "Amavasya" : TITHI_NAMES[within - 1];
  return {
    elongation: Number(elongation.toFixed(2)),
    name: phase.name,
    illumination: Number((((1 - Math.cos((elongation * Math.PI) / 180)) / 2) * 100).toFixed(1)),
    tithiNumber,
    tithi: `${paksha === "waxing" ? "Shukla" : "Krishna"} ${name}`,
    paksha,
  };
}

/**
 * The Moon's apparent longitude. astronomy-engine is used through transits for
 * the other bodies; the Moon is not in that list, so it is computed here from
 * the same library.
 */
import * as Astronomy from "astronomy-engine";

export function moonLongitudeAt(date: Date): number {
  return norm(Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Moon, date, true)).elon);
}

export interface PlanetLine {
  planet: string;
  sign: string;
  degree: number;
  retrograde: boolean;
  house: number | null;
  nakshatra: string;
  pada: number;
  aspect: string | null;
}

export interface DaySnapshot {
  date: string;
  weekday: string;
  weekdayLord: string;
  phase: MoonPhase;
  moonNakshatra: string;
  moonPada: number;
  gana: "deva" | "manushya" | "rakshasa";
  planets: PlanetLine[];
  goodFor: string[];
  holdOff: string[];
  headline: string;
  summary: string;
  cites: string[];
  limits: string[];
}

const GANA_GUIDANCE: Record<string, { good: string[]; avoid: string[] }> = {
  deva: {
    good: ["learning something new", "meeting people", "starting a negotiation", "anything you want to be remembered for"],
    avoid: ["confrontation for its own sake", "signing something you have not read"],
  },
  manushya: {
    good: ["practical work", "money conversations", "fixing what is broken", "routine that needs to hold"],
    avoid: ["grand gestures", "decisions made purely on feeling"],
  },
  rakshasa: {
    good: ["hard conversations", "cutting something loose", "physical work and repair", "competitive work"],
    avoid: ["first meetings", "anything you need to be liked for"],
  },
};

/** The Moon's house read from each of the twelve signs, which is what a daily
 *  horoscope by Moon sign actually is: the transit's house from that sign, and
 *  the same for the Sun. Nothing here is written per sign by hand. */
export const HOUSE_THEMES = [
  "the body, energy and first impressions",
  "money, speech and family",
  "effort, siblings and short trips",
  "home, the mother and inner ground",
  "children, study and creative work",
  "health, work and what you fix",
  "partners and one-to-one dealings",
  "change, shared money and what ends",
  "travel, teachers and belief",
  "work, status and the public",
  "gains, friends and networks",
  "rest, expense and what is hidden",
];

export interface MoonSignDay {
  sign: string;
  moonHouse: number;
  moonTheme: string;
  sunHouse: number;
  sunTheme: string;
  reading: string;
}

export function moonSignDays(date: Date, ayanamsa = 0): MoonSignDay[] {
  const moonSignIndex = Math.floor(norm(moonLongitudeAt(date) - ayanamsa) / 30) % 12;
  const sunLongitude = getTransitPositions(date).find((p) => p.planet === "Sun")!.longitude;
  const sunSignIndex = Math.floor(norm(sunLongitude - ayanamsa) / 30) % 12;

  return SIGNS.map((sign, i) => {
    const moonHouse = ((moonSignIndex - i + 12) % 12) + 1;
    const sunHouse = ((sunSignIndex - i + 12) % 12) + 1;
    return {
      sign,
      moonHouse,
      moonTheme: HOUSE_THEMES[moonHouse - 1],
      sunHouse,
      sunTheme: HOUSE_THEMES[sunHouse - 1],
      reading: `The Moon runs through the ${ordinal(moonHouse)} house from ${sign}, which is ${HOUSE_THEMES[moonHouse - 1]}; the Sun is in the ${ordinal(sunHouse)}, ${HOUSE_THEMES[sunHouse - 1]}.`,
    };
  });
}

function ordinal(n: number) {
  const suffix = n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th";
  return `${n}${suffix}`;
}

export function daySnapshot(
  chart: BirthChartResult,
  date: Date,
  hasHouses: boolean,
  ayanamsa = 0
): DaySnapshot {
  const phase = moonPhase(date);
  // Nakshatras and sidereal signs are measured from the fixed stars, so the
  // ayanamsa is subtracted from the tropical transit longitudes.
  const positions = getTransitPositions(date).map((p) => {
    const longitude = norm(p.longitude - ayanamsa);
    return {
      planet: p.planet,
      longitude,
      sign: SIGNS[Math.floor(longitude / 30) % 12],
      retrograde: p.retrograde,
    };
  });
  const moonLongitude = norm(moonLongitudeAt(date) - ayanamsa);
  const nak = nakshatraOf(moonLongitude);
  const gana = GANA[nak.name] ?? "manushya";
  const weekdayIndex = appWeekdayIndex(date);
  const weekdayLord = WEEKDAY_LORDS[weekdayIndex];
  const weekdayName = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][weekdayIndex];

  const natalPoints: Array<{ name: string; longitude: number }> = [];
  const sun = chart.planets.find((p) => p.planet === "Sun");
  const moon = chart.planets.find((p) => p.planet === "Moon");
  if (sun) natalPoints.push({ name: "Sun", longitude: sun.longitude });
  if (moon) natalPoints.push({ name: "Moon", longitude: moon.longitude });
  if (chart.houses.length === 12) natalPoints.push({ name: "Ascendant", longitude: chart.houses[0] });

  const aspects: Array<{ aspect: string; angle: number; orb: number }> = [
    { aspect: "Conjunction", angle: 0, orb: 3 },
    { aspect: "Sextile", angle: 60, orb: 2.5 },
    { aspect: "Square", angle: 90, orb: 3 },
    { aspect: "Trine", angle: 120, orb: 3 },
    { aspect: "Opposition", angle: 180, orb: 3 },
  ];

  const planets: PlanetLine[] = positions.map((p) => {
    let best: { text: string; orb: number } | null = null;
    for (const point of natalPoints) {
      let diff = Math.abs(p.longitude - point.longitude);
      if (diff > 180) diff = 360 - diff;
      for (const def of aspects) {
        const orb = Math.abs(diff - def.angle);
        if (orb <= def.orb && (!best || orb < best.orb)) {
          best = { text: `${def.aspect.toLowerCase()} your natal ${point.name} (${orb.toFixed(1)}°)`, orb };
        }
      }
    }
    const house = hasHouses && chart.houses.length === 12
      ? ((Math.floor(norm(p.longitude) / 30) - Math.floor(norm(chart.houses[0]) / 30) + 12) % 12) + 1
      : null;
    const n = nakshatraOf(p.longitude);
    return {
      planet: p.planet,
      sign: p.sign,
      degree: Number((p.longitude % 30).toFixed(2)),
      retrograde: p.retrograde,
      house,
      nakshatra: n.name,
      pada: n.pada,
      aspect: best?.text ?? null,
    };
  });

  const guidance = GANA_GUIDANCE[gana];
  const goodFor = [...guidance.good];
  const holdOff = [...guidance.avoid];

  if (phase.tithiNumber === 30) {
    goodFor.push("rest and closing things out");
    holdOff.push("starting anything you want to last");
  }
  if (phase.tithiNumber === 15) {
    goodFor.push("finishing what the last two weeks opened");
    holdOff.push("dramatic decisions made on a high");
  }
  if (phase.paksha === "waxing") goodFor.push("starting and building");
  else goodFor.push("reviewing, editing and letting go");
  goodFor.push(`work that belongs to ${weekdayLord}`);

  const tightest = planets.find((p) => p.aspect);
  const headline = `${phase.name} · Moon in ${nak.name} · ${weekdayName}`;
  const summary = `The Moon is ${phase.illumination}% lit in ${phase.tithi} (${nak.name} nakshatra, pada ${nak.pada}), and today is ruled by ${weekdayLord}. ${tightest ? `The tightest thing in the sky for you is transiting ${tightest.planet} ${tightest.aspect}.` : "No transiting planet is within orb of your Sun, Moon or ascendant today, so the day runs on the general sky rather than on your chart."}`;

  const cites = [
    `Moon: ${SIGNS[Math.floor(moonLongitude / 30) % 12]} ${(moonLongitude % 30).toFixed(2)}°, ${nak.name} pada ${nak.pada}`,
    `Sun–Moon elongation: ${phase.elongation}° → ${phase.tithi}`,
    `Weekday: ${weekdayName}, ruled by ${weekdayLord}`,
    `Transits: ${positions.map((p) => `${p.planet} ${p.sign}${p.retrograde ? " R" : ""}`).join(", ")}`,
  ];

  const limits: string[] = [];
  if (!hasHouses) limits.push("No birth time on this profile, so transits are not placed in your houses and nothing here is timed to a house.");
  limits.push("The muhurta card above filters the next six months against the rules for one named act. It does not weigh the lagna rising at the moment itself, which a full muhurta reading would.");

  return {
    date: appDayIso(date),
    weekday: weekdayName,
    weekdayLord,
    phase,
    moonNakshatra: nak.name,
    moonPada: nak.pada,
    gana,
    planets,
    goodFor: goodFor.slice(0, 5),
    holdOff: holdOff.slice(0, 4),
    headline,
    summary,
    cites,
    limits,
  };
}

export interface AheadDay {
  date: string;
  weekday: string;
  phase: string;
  tithi: string;
  nakshatra: string;
  hits: string[];
}

/** Which planet lands on which days, for one window: planet -> date -> how many aspects it makes
 *  that day. One date, one entry, with the count kept so the screen can say "twice" instead of
 *  printing the day again. */
export function planetDays(days: AheadDay[]): Record<string, Record<string, number>> {
  const seen: Record<string, Map<string, number>> = {};
  for (const day of days) {
    for (const hit of day.hits) {
      const planet = hit.split(" ")[0];
      if (!planet) continue;
      const byDate = (seen[planet] ??= new Map<string, number>());
      byDate.set(day.date, (byDate.get(day.date) ?? 0) + 1);
    }
  }
  const out: Record<string, Record<string, number>> = {};
  for (const [planet, byDate] of Object.entries(seen)) {
    out[planet] = Object.fromEntries([...byDate.entries()].sort((x, y) => x[0].localeCompare(y[0])));
  }
  return out;
}

/** Day-by-day scan: which days have a real transit hit against this chart. */
export function ahead(chart: BirthChartResult, from: Date, days: number, ayanamsa = 0): AheadDay[] {
  const natalPoints: Array<{ name: string; longitude: number }> = [];
  const sun = chart.planets.find((p) => p.planet === "Sun");
  const moon = chart.planets.find((p) => p.planet === "Moon");
  if (sun) natalPoints.push({ name: "Sun", longitude: sun.longitude });
  if (moon) natalPoints.push({ name: "Moon", longitude: moon.longitude });
  if (chart.houses.length === 12) natalPoints.push({ name: "Ascendant", longitude: chart.houses[0] });

  const out: AheadDay[] = [];
  for (let i = 0; i < days; i += 1) {
    const day = new Date(from.getTime() + i * 86400000);
    const positions = getTransitPositions(day).map((p) => ({ ...p, longitude: norm(p.longitude - ayanamsa) }));
    const phase = moonPhase(day);
    const nak = nakshatraOf(norm(moonLongitudeAt(day) - ayanamsa));
    const hits: string[] = [];
    for (const p of positions) {
      for (const point of natalPoints) {
        let diff = Math.abs(p.longitude - point.longitude);
        if (diff > 180) diff = 360 - diff;
        for (const def of [
          { aspect: "conjunct", angle: 0, orb: 1.2 },
          { aspect: "sextile", angle: 60, orb: 1 },
          { aspect: "square", angle: 90, orb: 1.2 },
          { aspect: "trine", angle: 120, orb: 1.2 },
          { aspect: "opposite", angle: 180, orb: 1.2 },
        ]) {
          if (Math.abs(diff - def.angle) <= def.orb) {
            hits.push(`${p.planet} ${def.aspect} natal ${point.name}`);
          }
        }
      }
    }
    out.push({
      date: appDayIso(day),
      weekday: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][appWeekdayIndex(day)],
      phase: phase.name,
      tithi: phase.tithi,
      nakshatra: nak.name,
      hits: Array.from(new Set(hits)),
    });
  }
  return out;
}
