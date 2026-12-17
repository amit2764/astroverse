import { getTransitPositions } from "./transits";
import { moonLongitudeAt } from "./daily";

const norm = (d: number) => ((d % 360) + 360) % 360;
/** Signed shortest angle, so a difference never wraps the wrong way. */
const shortest = (d: number) => {
  const x = norm(d);
  return x > 180 ? x - 360 : x;
};

const ASPECTS = [0, 60, 90, 120, 180];
const STEP = 10 * 60 * 1000;
const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

export interface VoidOfCourse {
  void: boolean;
  /** When the Moon enters the next sign, in epoch milliseconds. */
  ingressMs: number | null;
  moonSign: string;
}

/**
 * The Moon is void of course between its last applying major aspect to a planet
 * and its ingress into the next sign. Found by walking the Moon forward in ten
 * minute steps to the ingress and asking whether any of the five major aspects
 * perfects on the way: if none does, the Moon is void for the rest of the sign.
 * The planets are carried from the start and the ingress and interpolated, so a
 * planet that moves during the window is not treated as frozen.
 */
const signAt = (d: Date) => SIGNS[Math.floor(norm(moonLongitudeAt(d)) / 30) % 12];

/** When the Moon leaves the sign it is in, to the minute. */
export function moonIngressMs(now: Date): number | null {
  const sign = signAt(now);
  let t = now.getTime();
  let ingressMs: number | null = null;
  for (let i = 0; i < 940; i += 1) {
    t += STEP;
    if (signAt(new Date(t)) !== sign) {
      ingressMs = t;
      break;
    }
  }
  if (ingressMs === null) return null;

  // The walk lands on the first ten minute step that is already in the next sign,
  // so the bracket it found is up to ten minutes late. A warning that says "start
  // nothing before this time" must not err late, so the bracket is bisected to the
  // minute and the time it reports is the same whichever moment it is asked at.
  let lo = ingressMs - STEP;
  let hi = ingressMs;
  while (hi - lo > 60 * 1000) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (signAt(new Date(mid)) === sign) lo = mid;
    else hi = mid;
  }
  return hi;
}

export interface AspectCrossing {
  /** When the aspect perfects, in epoch milliseconds. */
  at: number;
  /** The aspect angle that perfects. */
  angle: number;
}

/**
 * When the Moon's next applying aspect to one planet perfects, before it leaves
 * the sign it is in. Horary reads that perfection as the moment the question
 * resolves, so this is the only clock a prashna chart has. The planet is carried
 * from now to the ingress and interpolated, so a planet that moves over the
 * window is not treated as frozen.
 */
export function moonNextAspectTo(now: Date, planet: string): AspectCrossing | null {
  const start = getTransitPositions(now).find((p) => p.planet === planet);
  if (!start) return null;
  const ingressMs = moonIngressMs(now) ?? now.getTime() + 3 * 24 * 60 * 60 * 1000;
  const end = getTransitPositions(new Date(ingressMs)).find((p) => p.planet === planet);
  const delta = end ? shortest(end.longitude - start.longitude) : 0;
  const span = ingressMs - now.getTime();
  const separationAt = (ms: number) => {
    const frac = span ? Math.min(1, Math.max(0, ms / span)) : 0;
    return Math.abs(shortest(moonLongitudeAt(new Date(now.getTime() + ms)) - (start.longitude + delta * frac)));
  };

  let previous = separationAt(0);
  for (let ms = STEP; ms <= span; ms += STEP) {
    const separation = separationAt(ms);
    for (const angle of ASPECTS) {
      if ((previous - angle) * (separation - angle) < 0) {
        const closing = previous > angle;
        let lo = ms - STEP;
        let hi = ms;
        while (hi - lo > 60 * 1000) {
          const mid = lo + Math.floor((hi - lo) / 2);
          const at = separationAt(mid);
          if (closing ? at > angle : at < angle) lo = mid;
          else hi = mid;
        }
        return { at: now.getTime() + hi, angle };
      }
    }
    previous = separation;
  }
  return null;
}

export function moonVoidOfCourse(now: Date): VoidOfCourse {
  const sign = signAt(now);
  const ingressMs = moonIngressMs(now);
  if (ingressMs === null) return { void: false, ingressMs: null, moonSign: sign };

  const span = ingressMs - now.getTime();
  const atStart = getTransitPositions(now);
  const atEnd = getTransitPositions(new Date(ingressMs));
  const bodies = atStart.map((p, i) => ({
    lon: p.longitude,
    delta: shortest(atEnd[i].longitude - p.longitude),
  }));

  // An aspect counts as perfecting only where the separation actually crosses the
  // aspect angle. Asking whether the Moon is merely near an aspect within a few
  // tenths of a degree declares the Moon not void for the hour after the last
  // aspect has already perfected, which is exactly the stretch the warning is
  // supposed to cover.
  let previous: number[] | null = null;
  for (let ms = 0; ms <= span; ms += STEP) {
    const moon = moonLongitudeAt(new Date(now.getTime() + ms));
    const frac = span ? ms / span : 0;
    const separations = bodies.map((body) =>
      Math.abs(shortest(moon - (body.lon + body.delta * frac)))
    );
    if (previous) {
      for (let i = 0; i < separations.length; i += 1) {
        for (const angle of ASPECTS) {
          if ((previous[i] - angle) * (separations[i] - angle) < 0) {
            return { void: false, ingressMs, moonSign: sign };
          }
        }
      }
    }
    previous = separations;
  }
  return { void: true, ingressMs, moonSign: sign };
}
