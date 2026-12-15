import * as Astronomy from "astronomy-engine";

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

const norm = (d: number) => ((d % 360) + 360) % 360;
const wrap180 = (d: number) => {
  let x = norm(d);
  if (x > 180) x -= 360;
  return x;
};
export const signOfLongitude = (l: number) => SIGNS[Math.floor(norm(l) / 30) % 12];
export const degreeInSign = (l: number) => Number((norm(l) % 30).toFixed(2));

export function longitudeOf(body: Astronomy.Body, date: Date): number {
  if (body === Astronomy.Body.Sun) return norm(Astronomy.SunPosition(date).elon);
  return norm(Astronomy.Ecliptic(Astronomy.GeoVector(body, date, true)).elon);
}

const DAY = 86400000;
const TROPICAL_YEAR = 365.2425;

// --- Secondary progressions --------------------------------------------------
// One day after birth stands for one year of life. This is the standard
// "day for a year" rule, and it is a convention, not a measurement.

export interface ProgressedChart {
  ageYears: number;
  /** The moment one day per year after birth, which is what the progressed chart is cast for. */
  moment: Date;
  points: Array<{ planet: string; longitude: number; sign: string; degreeInSign: number; retrograde: boolean }>;
  moonPhase: { name: string; angle: number };
}

const PROGRESSED_BODIES: Array<{ name: string; body: Astronomy.Body }> = [
  { name: "Sun", body: Astronomy.Body.Sun },
  { name: "Moon", body: Astronomy.Body.Moon },
  { name: "Mercury", body: Astronomy.Body.Mercury },
  { name: "Venus", body: Astronomy.Body.Venus },
  { name: "Mars", body: Astronomy.Body.Mars },
];

export function progressedChart(birthUtc: Date, now: Date): ProgressedChart {
  const ageYears = (now.getTime() - birthUtc.getTime()) / (TROPICAL_YEAR * DAY);
  const moment = new Date(birthUtc.getTime() + ageYears * DAY);
  const points = PROGRESSED_BODIES.map(({ name, body }) => {
    const lon = longitudeOf(body, moment);
    const before = longitudeOf(body, new Date(moment.getTime() - 3600 * 1000));
    const diff = wrap180(lon - before);
    return {
      planet: name,
      longitude: Number(lon.toFixed(4)),
      sign: signOfLongitude(lon),
      degreeInSign: degreeInSign(lon),
      retrograde: diff < 0,
    };
  });
  const sun = points.find((p) => p.planet === "Sun")!;
  const moon = points.find((p) => p.planet === "Moon")!;
  const angle = norm(moon.longitude - sun.longitude);
  return { ageYears: Number(ageYears.toFixed(2)), moment, points, moonPhase: { name: moonPhaseName(angle), angle: Number(angle.toFixed(1)) } };
}

export function moonPhaseName(angle: number): string {
  const a = norm(angle);
  if (a < 11.25 || a >= 348.75) return "new moon";
  if (a < 78.75) return "crescent";
  if (a < 101.25) return "first quarter";
  if (a < 168.75) return "gibbous";
  if (a < 191.25) return "full moon";
  if (a < 258.75) return "disseminating";
  if (a < 281.25) return "last quarter";
  return "balsamic";
}

/** The next date the progressed Sun or Moon changes sign, found by bisection on the progressed longitude. */
export function nextProgressedIngress(
  birthUtc: Date,
  now: Date,
  planet: "Sun" | "Moon"
): { when: Date; sign: string; yearsAway: number } | null {
  const body = planet === "Sun" ? Astronomy.Body.Sun : Astronomy.Body.Moon;
  const at = (years: number) => longitudeOf(body, new Date(birthUtc.getTime() + years * DAY));
  const ageNow = (now.getTime() - birthUtc.getTime()) / (TROPICAL_YEAR * DAY);
  const startSign = Math.floor(at(ageNow) / 30);
  let lo = ageNow;
  for (let y = ageNow + 0.05; y < ageNow + 30; y += 0.05) {
    if (Math.floor(at(y) / 30) !== startSign) {
      let hi = y;
      for (let i = 0; i < 40; i++) {
        const mid = (lo + hi) / 2;
        if (Math.floor(at(mid) / 30) === startSign) lo = mid;
        else hi = mid;
      }
      const sign = signOfLongitude(at(hi));
      const yearsAway = hi - ageNow;
      return { when: new Date(now.getTime() + yearsAway * TROPICAL_YEAR * DAY), sign, yearsAway: Number(yearsAway.toFixed(2)) };
    }
    lo = y;
  }
  return null;
}

// --- Solar return ------------------------------------------------------------

/** The instant the Sun returns to its natal longitude. Exactly one per year. */
export function solarReturnMoment(natalSunLongitude: number, from: Date): Date | null {
  const target = norm(natalSunLongitude);
  const diff = (d: Date) => wrap180(longitudeOf(Astronomy.Body.Sun, d) - target);
  let prev = new Date(from.getTime());
  let prevDiff = diff(prev);
  for (let day = 1; day <= 370; day++) {
    const cur = new Date(from.getTime() + day * DAY);
    const curDiff = diff(cur);
    if (prevDiff < 0 && curDiff >= 0 && Math.abs(curDiff - prevDiff) < 180) {
      let lo = prev.getTime();
      let hi = cur.getTime();
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (diff(new Date(mid)) < 0) lo = mid;
        else hi = mid;
      }
      return new Date(hi);
    }
    prev = cur;
    prevDiff = curDiff;
  }
  return null;
}

// --- Transit calendar --------------------------------------------------------

const ASPECTS: Array<{ name: string; angle: number; tone: "supportive" | "testing" | "intense" }> = [
  { name: "conjunct", angle: 0, tone: "intense" },
  { name: "sextile", angle: 60, tone: "supportive" },
  { name: "square", angle: 90, tone: "testing" },
  { name: "trine", angle: 120, tone: "supportive" },
  { name: "opposite", angle: 180, tone: "intense" },
];

export interface TransitHit {
  when: Date;
  planet: string;
  aspect: string;
  target: string;
  tone: "supportive" | "testing" | "intense";
  retrograde: boolean;
}

/**
 * Exact dates on which a transiting planet perfects an aspect to a natal point,
 * found by scanning a day at a time and bisecting the crossing. A retrograde
 * planet can perfect the same aspect up to three times, and each pass is kept.
 */
export function transitHits(
  natalPoints: Array<{ name: string; longitude: number }>,
  from: Date,
  months: number,
  bodies: Array<{ name: string; body: Astronomy.Body }>
): TransitHit[] {
  const hits: TransitHit[] = [];
  const days = Math.round(months * 30.44);
  const times = Array.from({ length: days + 1 }, (_, i) => new Date(from.getTime() + i * DAY));
  for (const { name, body } of bodies) {
    // One longitude per day, reused across every natal point and aspect.
    const track = times.map((d) => longitudeOf(body, d));
    const lonAt = (ms: number) => longitudeOf(body, new Date(ms));
    for (const point of natalPoints) {
      for (const aspect of ASPECTS) {
        const signed = (v: number) => wrap180(v - point.longitude - aspect.angle);
        for (let day = 1; day <= days; day++) {
          const prevVal = signed(track[day - 1]);
          const curVal = signed(track[day]);
          const rising = prevVal < 0 && curVal >= 0;
          const falling = prevVal > 0 && curVal <= 0;
          if ((rising || falling) && Math.abs(curVal - prevVal) < 90) {
            let lo = times[day - 1].getTime();
            let hi = times[day].getTime();
            for (let i = 0; i < 40; i++) {
              const mid = (lo + hi) / 2;
              const v = signed(lonAt(mid));
              if (rising ? v < 0 : v > 0) lo = mid;
              else hi = mid;
            }
            const when = new Date(hi);
            const before = lonAt(when.getTime() - DAY);
            const after = lonAt(when.getTime() + DAY);
            hits.push({
              when,
              planet: name,
              aspect: aspect.name,
              target: point.name,
              tone: aspect.tone,
              retrograde: wrap180(after - before) < 0,
            });
          }
        }
      }
    }
  }
  return hits.sort((a, b) => a.when.getTime() - b.when.getTime());
}

export const TRANSIT_BODIES: Array<{ name: string; body: Astronomy.Body }> = [
  { name: "Jupiter", body: Astronomy.Body.Jupiter },
  { name: "Saturn", body: Astronomy.Body.Saturn },
  { name: "Mars", body: Astronomy.Body.Mars },
];
