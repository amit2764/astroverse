import * as Astronomy from "astronomy-engine";
import { getLahiriAyanamsa } from "./engine";

const norm = (d: number) => ((d % 360) + 360) % 360;
const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];
const DAY = 86400000;
const iso = (d: Date) => d.toISOString().slice(0, 10);

export interface SadeSatiPeriod {
  start: string;
  end: string;
  phases: Array<{ sign: string; phase: "rising" | "peak" | "setting"; start: string; end: string }>;
  ongoing: boolean;
}

export function saturnSignIndex(date: Date): number {
  const lon = norm(Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Saturn, date, true)).elon - getLahiriAyanamsa(date));
  return Math.floor(lon / 30) % 12;
}

export function sadeSatiSigns(natalMoonSignIndex: number): string[] {
  return [SIGNS[(natalMoonSignIndex + 11) % 12], SIGNS[natalMoonSignIndex], SIGNS[(natalMoonSignIndex + 1) % 12]];
}

/**
 * Sade Sati is the stretch when Saturn transits the twelfth sign from the natal
 * Moon, the Moon's own sign, and the second from it: about seven and a half
 * years in three phases. Found by walking Saturn's sidereal sign forward and
 * recording the edges, so the dates are Saturn's, not a table's.
 */
export function sadeSatiPeriods(natalMoonSignIndex: number, from: Date, years = 60): SadeSatiPeriod[] {
  const twelfth = (natalMoonSignIndex + 11) % 12;
  const peak = natalMoonSignIndex;
  const second = (natalMoonSignIndex + 1) % 12;

  const periods: SadeSatiPeriod[] = [];
  let current: SadeSatiPeriod | null = null;
  let phase: SadeSatiPeriod["phases"][number] | null = null;

  const step = 2 * DAY;
  const end = from.getTime() + years * 365.2425 * DAY;
  for (let t = from.getTime(); t <= end; t += step) {
    const date = new Date(t);
    const idx = saturnSignIndex(date);
    const kind = idx === twelfth ? "rising" : idx === peak ? "peak" : idx === second ? "setting" : null;
    if (kind) {
      if (!current) {
        current = { start: iso(date), end: iso(date), phases: [], ongoing: false };
        phase = { sign: SIGNS[idx], phase: kind, start: iso(date), end: iso(date) };
      } else if (phase) {
        current.end = iso(date);
        if (phase.phase !== kind) {
          current.phases.push(phase);
          phase = { sign: SIGNS[idx], phase: kind, start: iso(date), end: iso(date) };
        } else {
          phase.end = iso(date);
        }
      }
    } else if (current) {
      if (phase) {
        phase.end = iso(date);
        current.phases.push(phase);
        // The period ends where its last phase ends, not at the last sampled
        // day that was still inside the band.
        current.end = phase.end;
        phase = null;
      }
      periods.push(current);
      current = null;
    }
  }
  if (current) {
    if (phase) {
      phase.end = iso(new Date(end));
      current.phases.push(phase);
    }
    current.ongoing = true;
    periods.push(current);
  }
  return periods;
}
