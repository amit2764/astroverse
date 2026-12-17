// Jaimini's clock.
//
// Jaimini reads a chart through karakas and signs rather than houses, and its
// timing system is the chara dasha: a sequence of sign periods that starts at the
// ascendant and runs the whole zodiac. This file computes that sequence and picks
// the period that carries a given karaka's matter, which is what turns a Jaimini
// reading from "how the matter stands" into "and when it moves".
//
// The rule, stated so it can be checked against a book:
//   1. Each sign's period is the number of signs from it to its own ruler, counted
//      in that sign's own direction, less one. A sign whose ruler sits in it gets
//      twelve years.
//   2. Signs are savya (odd-footed: Aries, Taurus, Gemini, Libra, Scorpio,
//      Sagittarius) and count forward; apsavya (Cancer, Leo, Virgo, Capricorn,
//      Aquarius, Pisces) and count backward.
//   3. The sequence itself runs forward from the ascendant when the ascendant is
//      savya, and backward when it is apsavya.
//   4. A matter ripens in the period of the sign its karaka occupies, or of a sign
//      that aspects that sign by rashi drishti.
//
// Rahu and Ketu are not cast in this chart, so Scorpio and Aquarius are counted
// from Mars and Saturn, the rulers the rest of the app already uses for them.

import type { BirthChartResult } from "@/lib/astrology/types";
import { SIGNS } from "./lore";
import { windowBetween, type VerdictWindow } from "./verdict";

const RULER: Record<string, string> = {
  Aries: "Mars", Taurus: "Venus", Gemini: "Mercury", Cancer: "Moon", Leo: "Sun",
  Virgo: "Mercury", Libra: "Venus", Scorpio: "Mars", Sagittarius: "Jupiter",
  Capricorn: "Saturn", Aquarius: "Saturn", Pisces: "Jupiter",
};

/** Odd-footed signs count forward, even-footed count backward. */
const SAVYA = new Set(["Aries", "Taurus", "Gemini", "Libra", "Scorpio", "Sagittarius"]);

const MOVABLE = ["Aries", "Cancer", "Libra", "Capricorn"];
const FIXED = ["Taurus", "Leo", "Scorpio", "Aquarius"];
const DUAL = ["Gemini", "Virgo", "Sagittarius", "Pisces"];

const DAY_MS = 86400000;
const YEAR_DAYS = 365.25;

export interface CharaPeriod {
  sign: string;
  years: number;
  start: Date;
  end: Date;
}

/**
 * Rashi drishti: the sign aspects Jaimini gives each sign. Movable signs aspect the
 * fixed signs except the one next to them, fixed signs aspect the movable signs
 * except the one before them, and dual signs aspect each other.
 */
export function rashiAspects(sign: string): string[] {
  const at = SIGNS.indexOf(sign);
  if (MOVABLE.includes(sign)) return FIXED.filter((s) => SIGNS.indexOf(s) !== (at + 1) % 12);
  if (FIXED.includes(sign)) return MOVABLE.filter((s) => SIGNS.indexOf(s) !== (at + 11) % 12);
  return DUAL.filter((s) => s !== sign);
}

/** The years Jaimini gives one sign: signs from it to its ruler, less one. */
export function charaYears(chart: BirthChartResult, sign: string): number {
  const ruler = RULER[sign];
  const rulerSign = chart.planets.find((p) => p.planet === ruler)?.sign ?? sign;
  if (rulerSign === sign) return 12;
  const step = SAVYA.has(sign) ? 1 : -1;
  let cursor = SIGNS.indexOf(sign);
  for (let n = 1; n <= 11; n += 1) {
    cursor = (cursor + step + 12) % 12;
    if (SIGNS[cursor] === rulerSign) return n;
  }
  return 12;
}

/**
 * The twelve sign periods, in order, from the birth moment. The sequence direction
 * is set once by the ascendant's own foot, and each period's length by the rule
 * above, so two charts born minutes apart can run the same signs in either order.
 */
export function charaDasha(chart: BirthChartResult): CharaPeriod[] {
  const start = new Date(chart.metadata.utcTimestamp);
  const ascendant = chart.ascendantSign ?? chart.moonSign;
  const forward = SAVYA.has(ascendant);
  const periods: CharaPeriod[] = [];
  let cursor = start.getTime();
  for (let i = 0; i < 12; i += 1) {
    const sign = SIGNS[(SIGNS.indexOf(ascendant) + (forward ? i : -i) + 120) % 12];
    const years = charaYears(chart, sign);
    const end = cursor + years * YEAR_DAYS * DAY_MS;
    periods.push({ sign, years, start: new Date(cursor), end: new Date(end) });
    cursor = end;
  }
  return periods;
}

/** The whole cycle, in years, so the sequence can be walked past the first twelve. */
export function charaCycleYears(chart: BirthChartResult): number {
  return charaDasha(chart).reduce((total, period) => total + period.years, 0);
}

/**
 * The period that carries one sign's matter, searched from now through the next
 * few cycles. The sign's own period comes before a period that merely aspects it,
 * so the answer is the first stretch in which the matter is actually being run.
 */
export function charaPeriodFor(
  chart: BirthChartResult,
  sign: string,
  now: Date
): CharaPeriod | null {
  const base = charaDasha(chart);
  const cycle = base.reduce((total, period) => total + period.years * YEAR_DAYS * DAY_MS, 0);
  const wanted = [sign, ...rashiAspects(sign)];
  // Chronological, not sign by sign: the earliest stretch that carries the matter wins,
  // whether that is the karaka's own sign next year or a sign that aspects it. Searching
  // the sign first and the years second would answer with a period seventy years out
  // while a period that also carries the matter was already running.
  for (let cycleIndex = 0; cycleIndex < 8; cycleIndex += 1) {
    const shift = cycleIndex * cycle;
    for (const period of base) {
      const start = period.start.getTime() + shift;
      const end = period.end.getTime() + shift;
      if (end <= now.getTime()) continue;
      if (!wanted.includes(period.sign)) continue;
      return {
        sign: period.sign,
        years: period.years,
        start: new Date(start),
        end: new Date(end),
      };
    }
  }
  return null;
}

/** The dated window for a Jaimini answer, from the period the karaka's sign gets. */
export function charaWindow(
  chart: BirthChartResult,
  sign: string,
  now: Date,
  label: string
): VerdictWindow | null {
  const period = charaPeriodFor(chart, sign, now);
  if (!period) return null;
  return windowBetween(period.start, period.end, now, label);
}
