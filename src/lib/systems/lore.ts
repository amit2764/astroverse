import type { BirthChartResult } from "@/lib/astrology/types";

export const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

export const RULERS: Record<string, string> = {
  Aries: "Mars", Taurus: "Venus", Gemini: "Mercury", Cancer: "Moon", Leo: "Sun",
  Virgo: "Mercury", Libra: "Venus", Scorpio: "Mars", Sagittarius: "Jupiter",
  Capricorn: "Saturn", Aquarius: "Saturn", Pisces: "Jupiter",
};

export const SIGN_READING: Record<string, { core: string; inMatter: string }> = {
  Aries: { core: "direct, quick to start, quick to move on", inMatter: "you act first and refine later, which works when the matter rewards speed" },
  Taurus: { core: "steady, sensory, hard to move", inMatter: "you need the ground to feel solid before you commit, and once you do you do not drift" },
  Gemini: { core: "curious, verbal, quick to change shape", inMatter: "the answer arrives through conversation and reading rather than through waiting" },
  Cancer: { core: "protective, feeling-led, memory-driven", inMatter: "safety decides more than logic here, and that is information rather than weakness" },
  Leo: { core: "visible, generous, proud", inMatter: "the matter resolves when you stop hiding how much you want it" },
  Virgo: { core: "precise, corrective, service-minded", inMatter: "small fixes compound, and the details you keep noticing are the actual answer" },
  Libra: { core: "balancing, relational, aesthetically exact", inMatter: "you will not move until the thing feels fair, and that delay is doing work" },
  Scorpio: { core: "deep, private, all-or-nothing", inMatter: "half measures fail here; the matter asks for one honest decision" },
  Sagittarius: { core: "expansive, blunt, horizon-seeking", inMatter: "the way through is bigger rather than tighter, further rather than faster" },
  Capricorn: { core: "structural, patient, result-measured", inMatter: "time is the tool, and steady accumulation beats a clever move" },
  Aquarius: { core: "pattern-seeing, detached, unconventional", inMatter: "the usual route will not fit, and that is the point rather than a problem" },
  Pisces: { core: "porous, imaginative, boundaried by feeling", inMatter: "clarity comes after rest, not before it" },
};

export const PLANET_FUNCTION: Record<string, string> = {
  Sun: "your sense of direction",
  Moon: "your instincts and mood",
  Mercury: "how you think and speak",
  Venus: "how you give and receive affection",
  Mars: "how you push and defend",
  Jupiter: "where you grow and take risks",
  Saturn: "where you are tested and slowly build",
  Uranus: "where you break patterns",
  Neptune: "where you dissolve and imagine",
  Pluto: "where you are forced to transform",
  Rahu: "where you are hungry and unconventional",
  Ketu: "where you detach and let go",
};

const WORD_ORDINAL: Record<number, string> = {
  1: "first", 2: "second", 3: "third", 4: "fourth", 5: "fifth", 6: "sixth",
  7: "seventh", 8: "eighth", 9: "ninth", 10: "tenth", 11: "eleventh", 12: "twelfth",
};

export function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export function wordOrdinal(n: number): string {
  return WORD_ORDINAL[n] ?? ordinal(n);
}

export function signOf(chart: BirthChartResult, planet: string): string {
  return chart.planets.find((p) => p.planet === planet)?.sign ?? "Aries";
}

export function planetLine(chart: BirthChartResult, planet: string) {
  return chart.planets.find((p) => p.planet === planet) ?? null;
}

export function houseSign(chart: BirthChartResult, house: number): string {
  if (chart.houses.length !== 12) return chart.sunSign;
  const cusp = chart.houses[house - 1];
  const norm = ((cusp % 360) + 360) % 360;
  return SIGNS[Math.floor(norm / 30) % 12];
}

export function degreeText(chart: BirthChartResult, planet: string): string {
  const p = planetLine(chart, planet);
  if (!p) return "";
  return `${p.sign} ${p.degreeInSign}°${p.house ? ` in your ${ordinal(p.house)} house` : ""}${p.retrograde ? ", retrograde" : ""}`;
}

export function planetsInHouse(chart: BirthChartResult, house: number): string[] {
  return chart.planets.filter((p) => p.house === house).map((p) => p.planet);
}

// --- Vedic dignity -----------------------------------------------------------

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

export type Dignity = "exalted" | "own" | "debilitated" | "neutral";

export function dignityOf(planet: string, sign: string): Dignity {
  const ex = EXALTED[planet];
  if (ex?.sign === sign) return "exalted";
  if (ex?.debilitated === sign) return "debilitated";
  if (OWN_SIGNS[planet]?.includes(sign)) return "own";
  return "neutral";
}

export function dignityText(planet: string, sign: string): string {
  const d = dignityOf(planet, sign);
  if (d === "exalted") return `exalted in ${sign}, the strongest sign it can occupy`;
  if (d === "own") return `in its own sign ${sign}, working from home ground`;
  if (d === "debilitated") return `debilitated in ${sign}, the weakest sign for it`;
  const ruler = RULERS[sign];
  return `in ${sign}, a sign ruled by ${ruler}, so it works with ${ruler}'s support rather than alone`;
}

// --- Reading shape -----------------------------------------------------------

export interface ReadingSection {
  title: string;
  /** Paragraphs separated by a blank line. [[term-id]] marks a word the reader can open. */
  body: string;
  /** The computed facts this section came from. */
  cites: string[];
  /** True when the section states what the chart cannot answer. */
  limit?: boolean;
}

// --- Vimshottari dasha -------------------------------------------------------

export const NAKSHATRA_LORDS = [
  "Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury",
];

export const DASHA_YEARS: Record<string, number> = {
  Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17,
};

export interface DashaPeriod {
  lord: string;
  startsAt: string;
  endsAt: string;
  years: number;
  elapsedYears: number;
}

/**
 * The dasha year. Parashara gives the periods in years without fixing the length, and
 * the published tables this app is checked against (and the calculators users will
 * compare it with) use the Julian year of 365.25 days. Using the mean tropical year
 * instead put every date two or three days early, which reads as an error to anyone
 * checking against a published table, so the app follows the published convention.
 */
export const DASHA_YEAR_DAYS = 365.25;
const YEAR_MS = DASHA_YEAR_DAYS * 86400000;

/** The mahadasha containing `now`, plus the ones after it. */
export function dashaSequence(
  moonLongitude: number,
  birthUtc: Date,
  now: Date,
  count = 3
): DashaPeriod[] {
  const nakLength = 360 / 27;
  const norm = ((moonLongitude % 360) + 360) % 360;
  const nakIndex = Math.floor(norm / nakLength);
  const fractionElapsed = (norm % nakLength) / nakLength;
  let lordIndex = nakIndex % 9;
  let lord = NAKSHATRA_LORDS[lordIndex];
  let start = new Date(birthUtc.getTime() - fractionElapsed * DASHA_YEARS[lord] * YEAR_MS);
  let span = DASHA_YEARS[lord];

  const out: DashaPeriod[] = [];
  for (let i = 0; i < 20 && out.length < count; i += 1) {
    const end = new Date(start.getTime() + span * YEAR_MS);
    if (now < end) {
      out.push({
        lord,
        startsAt: start.toISOString(),
        endsAt: end.toISOString(),
        years: span,
        elapsedYears: Number(((Math.max(now.getTime(), start.getTime()) - start.getTime()) / YEAR_MS).toFixed(2)),
      });
    }
    start = end;
    lordIndex = (lordIndex + 1) % 9;
    lord = NAKSHATRA_LORDS[lordIndex];
    span = DASHA_YEARS[lord];
  }
  return out;
}

/** The mahadasha containing `now`. */
export function currentDasha(moonLongitude: number, birthUtc: Date, now: Date): DashaPeriod {
  return dashaSequence(moonLongitude, birthUtc, now, 1)[0];
}

export interface SubPeriod {
  lord: string;
  startsAt: string;
  endsAt: string;
  days: number;
}

/** The antardasha containing `now`, inside the running mahadasha. */
export function antardashaOf(mahadasha: DashaPeriod, now: Date): SubPeriod {
  const start = new Date(mahadasha.startsAt).getTime();
  const total = mahadasha.years * YEAR_MS;
  const startIndex = NAKSHATRA_LORDS.indexOf(mahadasha.lord);
  let cursor = start;
  let found: SubPeriod | null = null;
  for (let i = 0; i < 9; i += 1) {
    const subLord = NAKSHATRA_LORDS[(startIndex + i) % 9];
    const subDays = ((mahadasha.years * DASHA_YEARS[subLord]) / 120) * DASHA_YEAR_DAYS;
    const end = cursor + subDays * 86400000;
    const period = {
      lord: subLord,
      startsAt: new Date(cursor).toISOString(),
      endsAt: new Date(end).toISOString(),
      days: Number(subDays.toFixed(0)),
    };
    if (now.getTime() < end || i === 8) {
      found = found ?? period;
      if (now.getTime() < end) return period;
      return period;
    }
    cursor = end;
  }
  void total;
  return found ?? { lord: mahadasha.lord, startsAt: mahadasha.startsAt, endsAt: mahadasha.endsAt, days: 0 };
}

/**
 * The antardashas from the one running now onward, in order, up to `count`.
 * The nine sub-periods of a mahadasha always follow the Vimshottari order from
 * the mahadasha lord, and their lengths are fixed proportions of it, so the
 * whole sequence can be laid out from the mahadasha's own start.
 */
export function antardashaSeries(mahadasha: DashaPeriod, now: Date, count = 9): SubPeriod[] {
  const start = new Date(mahadasha.startsAt).getTime();
  const startIndex = NAKSHATRA_LORDS.indexOf(mahadasha.lord);
  const all: SubPeriod[] = [];
  let cursor = start;
  for (let i = 0; i < 9; i += 1) {
    const lord = NAKSHATRA_LORDS[(startIndex + i) % 9];
    const days = ((mahadasha.years * DASHA_YEARS[lord]) / 120) * DASHA_YEAR_DAYS;
    const end = cursor + days * 86400000;
    all.push({
      lord,
      startsAt: new Date(cursor).toISOString(),
      endsAt: new Date(end).toISOString(),
      days: Number(days.toFixed(0)),
    });
    cursor = end;
  }
  const running = all.findIndex((p) => now.getTime() < new Date(p.endsAt).getTime());
  const from = running < 0 ? all.length - 1 : running;
  return all.slice(from, from + count);
}

/** The antardasha that follows the running one. */
export function nextAntardasha(mahadasha: DashaPeriod, now: Date): SubPeriod {
  const current = antardashaOf(mahadasha, now);
  const startIndex = NAKSHATRA_LORDS.indexOf(current.lord);
  const nextLord = NAKSHATRA_LORDS[(startIndex + 1) % 9];
  const subDays = ((mahadasha.years * DASHA_YEARS[nextLord]) / 120) * DASHA_YEAR_DAYS;
  const start = new Date(current.endsAt).getTime();
  return {
    lord: nextLord,
    startsAt: new Date(start).toISOString(),
    endsAt: new Date(start + subDays * 86400000).toISOString(),
    days: Number(subDays.toFixed(0)),
  };
}

export function dateText(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10);
}

// --- Cross-system stance -----------------------------------------------------

export type Lean = "supportive" | "mixed" | "challenging";
export interface Stance { lean: Lean; why: string }

/** Classical rule: a house lord in a kendra, trikona or gain house supports; in 6, 8, 12 it strains. */
export function lordStance(lord: string, house: number | null, sign: string | null): Stance | null {
  if (!house) return null;
  const good = [1, 2, 4, 5, 7, 9, 10, 11];
  const bad = [6, 8, 12];
  const dig = sign ? dignityOf(lord, sign) : "neutral";
  if (dig === "debilitated") return { lean: "challenging", why: `${lord}, the lord of the matter, is debilitated in ${sign}` };
  if (bad.includes(house)) return { lean: "challenging", why: `${lord}, the lord of the matter, sits in the ${ordinal(house)} house, a house of strain` };
  if (good.includes(house)) return { lean: "supportive", why: `${lord}, the lord of the matter, sits in the ${ordinal(house)} house${dig === "exalted" || dig === "own" ? ` and is ${dig === "own" ? "in its own sign" : "exalted"}` : ""}` };
  return { lean: "mixed", why: `${lord}, the lord of the matter, sits in the ${ordinal(house)} house, neither a strong nor a strained placement` };
}
