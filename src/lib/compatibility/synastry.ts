import type { BirthChartResult } from "@/lib/astrology/types";

export interface SynastryAspect {
  aPlanet: string;
  bPlanet: string;
  aspect: "Conjunction" | "Sextile" | "Square" | "Trine" | "Opposition";
  orb: number;
  tone: "supportive" | "testing" | "intense";
}

export interface CompatibilityReport {
  system: "western" | "vedic";
  score: number;
  summary: string;
  communication: string;
  emotional: string;
  strengths: string[];
  friction: string[];
  aspects: SynastryAspect[];
  disclaimer: string;
}

const CORE_PLANETS = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"];

const ASPECT_DEFS: Array<{ aspect: SynastryAspect["aspect"]; angle: number; orb: number; tone: SynastryAspect["tone"] }> = [
  { aspect: "Conjunction", angle: 0, orb: 7, tone: "intense" },
  { aspect: "Sextile", angle: 60, orb: 4, tone: "supportive" },
  { aspect: "Square", angle: 90, orb: 6, tone: "testing" },
  { aspect: "Trine", angle: 120, orb: 6, tone: "supportive" },
  { aspect: "Opposition", angle: 180, orb: 7, tone: "testing" },
];

const ELEMENTS: Record<string, string> = {
  Aries: "Fire", Leo: "Fire", Sagittarius: "Fire",
  Taurus: "Earth", Virgo: "Earth", Capricorn: "Earth",
  Gemini: "Air", Libra: "Air", Aquarius: "Air",
  Cancer: "Water", Scorpio: "Water", Pisces: "Water",
};

const PAIR_MEANING: Record<string, string> = {
  "Sun-Sun": "how two senses of direction sit side by side",
  "Sun-Moon": "how one person's purpose meets the other's instincts",
  "Moon-Moon": "how two emotional rhythms line up",
  "Moon-Venus": "how care and affection travel between you",
  "Venus-Venus": "what you both find beautiful and worth tending",
  "Venus-Mars": "attraction and how it gets expressed",
  "Mars-Mars": "how two tempers negotiate",
  "Mercury-Mercury": "how you talk and how quickly you both process",
  "Sun-Saturn": "how commitment and duty show up between you",
  "Moon-Saturn": "how safety and responsibility meet",
};

function pairKey(a: string, b: string): string {
  const direct = `${a}-${b}`;
  if (PAIR_MEANING[direct]) return direct;
  const reverse = `${b}-${a}`;
  if (PAIR_MEANING[reverse]) return reverse;
  return direct;
}

export function findSynastryAspects(chartA: BirthChartResult, chartB: BirthChartResult): SynastryAspect[] {
  const aspects: SynastryAspect[] = [];
  for (const planetA of CORE_PLANETS) {
    const posA = chartA.planets.find((p) => p.planet === planetA);
    if (!posA) continue;
    for (const planetB of CORE_PLANETS) {
      const posB = chartB.planets.find((p) => p.planet === planetB);
      if (!posB) continue;
      let diff = Math.abs(posA.longitude - posB.longitude);
      if (diff > 180) diff = 360 - diff;
      for (const def of ASPECT_DEFS) {
        const orb = Math.abs(diff - def.angle);
        if (orb <= def.orb) {
          aspects.push({
            aPlanet: planetA,
            bPlanet: planetB,
            aspect: def.aspect,
            orb: Number(orb.toFixed(2)),
            tone: def.tone,
          });
          break;
        }
      }
    }
  }
  return aspects.sort((x, y) => x.orb - y.orb);
}

function signDistance(a: string, b: string): number {
  const signs = Object.keys(ELEMENTS);
  const ia = signs.indexOf(a);
  const ib = signs.indexOf(b);
  if (ia < 0 || ib < 0) return 0;
  return Math.abs(ia - ib);
}

function elementTally(chart: BirthChartResult): Record<string, number> {
  const tally: Record<string, number> = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
  for (const name of ["Sun", "Moon", "Mercury", "Venus", "Mars"]) {
    const planet = chart.planets.find((p) => p.planet === name);
    if (planet) tally[ELEMENTS[planet.sign]] += 1;
  }
  if (chart.ascendantSign) tally[ELEMENTS[chart.ascendantSign]] += 1;
  return tally;
}

export function computeCompatibility(chartA: BirthChartResult, chartB: BirthChartResult): CompatibilityReport {
  if (chartA.system !== chartB.system) {
    throw new Error("Cannot mix Western and Vedic charts in compatibility");
  }
  const aspects = findSynastryAspects(chartA, chartB);
  const supportive = aspects.filter((a) => a.tone === "supportive");
  const testing = aspects.filter((a) => a.tone === "testing");
  const intense = aspects.filter((a) => a.tone === "intense");

  const sunA = chartA.planets.find((p) => p.planet === "Sun")!;
  const sunB = chartB.planets.find((p) => p.planet === "Sun")!;
  const moonA = chartA.planets.find((p) => p.planet === "Moon")!;
  const moonB = chartB.planets.find((p) => p.planet === "Moon")!;
  const venusA = chartA.planets.find((p) => p.planet === "Venus")!;
  const venusB = chartB.planets.find((p) => p.planet === "Venus")!;
  const mercuryA = chartA.planets.find((p) => p.planet === "Mercury")!;
  const mercuryB = chartB.planets.find((p) => p.planet === "Mercury")!;

  const moonGap = signDistance(moonA.sign, moonB.sign);
  const sunGap = signDistance(sunA.sign, sunB.sign);

  let score = 58;
  score += supportive.length * 3;
  score -= testing.length * 2;
  score += intense.filter((a) => /Sun|Venus|Moon/.test(a.aPlanet) || /Sun|Venus|Moon/.test(a.bPlanet)).length * 2;
  if (moonGap === 0 || moonGap === 4 || moonGap === 8) score += 8;
  if (moonGap === 6) score -= 6;
  if (sunGap === 4 || sunGap === 8) score += 4;
  const tallyA = elementTally(chartA);
  const tallyB = elementTally(chartB);
  const sharedElement = Object.keys(tallyA).find((el) => tallyA[el] > 0 && tallyB[el] >= 2);
  if (sharedElement) score += 3;
  score = Math.max(35, Math.min(96, Math.round(score)));

  const tightestSupportive = supportive[0];
  const tightestTesting = testing[0];

  const summary = `${sunA.sign} and ${sunB.sign} Suns, ${moonA.sign} and ${moonB.sign} Moons. ${
    tightestSupportive
      ? `The easiest thread between you is ${tightestSupportive.aPlanet} ${tightestSupportive.aspect.toLowerCase()} ${tightestSupportive.bPlanet} within ${tightestSupportive.orb}°, which is about ${PAIR_MEANING[pairKey(tightestSupportive.aPlanet, tightestSupportive.bPlanet)] ?? "how you fit together"}.`
      : "No close supportive aspects between the core planets, so the connection depends more on choice than on ease."
  }`;

  const communication = `Your Mercuries sit in ${mercuryA.sign} and ${mercuryB.sign}. ${
    mercuryA.sign === mercuryB.sign
      ? "You think at the same speed and use the same words, which makes explaining unnecessary and misunderstanding rare."
      : `One of you processes through ${mercuryA.sign} logic and the other through ${mercuryB.sign} logic, so the same sentence can land differently. Say the conclusion first, then the reasoning.`
  }`;

  const emotional = `${
    moonA.sign === moonB.sign
      ? `Both Moons are in ${moonA.sign}, so you recognise each other's moods without being told.`
      : moonGap === 6
        ? `Your Moons are ${moonA.sign} and ${moonB.sign}, opposite signs, which is magnetic and exhausting in equal measure: you each hold the mood the other avoids.`
        : `Your Moons are ${moonA.sign} and ${moonB.sign}, so you settle differently. The one who needs to talk it out and the one who needs to go quiet will both have to bend.`
  } Venus in ${venusA.sign} against Venus in ${venusB.sign} means affection is offered as ${
    venusA.sign === venusB.sign ? "the same gesture, which reads instantly" : `different currencies, and each of you has to learn to accept the other's`
  }.`;

  const strengths: string[] = [];
  if (tightestSupportive) {
    strengths.push(`${tightestSupportive.aPlanet} ${tightestSupportive.aspect.toLowerCase()} ${tightestSupportive.bPlanet} at ${tightestSupportive.orb}° orb: ${PAIR_MEANING[pairKey(tightestSupportive.aPlanet, tightestSupportive.bPlanet)] ?? "a natural ease"}.`);
  }
  if (sharedElement) strengths.push(`Both charts carry ${sharedElement.toLowerCase()}, so you share a baseline way of moving through the world.`);
  if (moonGap === 0 || moonGap === 4 || moonGap === 8) strengths.push(`Moons in ${moonA.sign} and ${moonB.sign} sit in compatible signs, which makes ordinary days easy.`);
  if (strengths.length === 0) strengths.push(`There is no automatic ease between the core planets, which means anything good here is built deliberately.`);

  const friction: string[] = [];
  if (tightestTesting) {
    friction.push(`${tightestTesting.aPlanet} ${tightestTesting.aspect.toLowerCase()} ${tightestTesting.bPlanet} at ${tightestTesting.orb}° orb: ${PAIR_MEANING[pairKey(tightestTesting.aPlanet, tightestTesting.bPlanet)] ?? "a point of recurring tension"}.`);
  }
  if (moonGap === 6) friction.push("Opposite Moons: you each provoke the feeling the other would rather not have.");
  if (mercuryA.sign !== mercuryB.sign) friction.push(`Different Mercury signs mean the same conversation can be heard as criticism by one and as small talk by the other.`);
  if (friction.length === 0) friction.push("No hard aspects in the core planets, so friction will come from circumstances rather than from temperament.");

  return {
    system: chartA.system,
    score,
    summary,
    communication,
    emotional,
    strengths,
    friction,
    aspects: aspects.slice(0, 8),
    disclaimer: "Compatibility is a reflective lens on two charts, not a verdict on a relationship.",
  };
}
