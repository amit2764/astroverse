import type { KundliPlanet } from "./kundli";

/** The classical japa counts for each planet's mantra, in the tradition's own numbers. */
const JAPA: Record<string, number> = {
  Sun: 7000, Moon: 11000, Mars: 10000, Mercury: 9000, Jupiter: 19000,
  Venus: 16000, Saturn: 23000, Rahu: 18000, Ketu: 17000,
};

const MANTRA: Record<string, string> = {
  Sun: "Om Suryaya Namah",
  Moon: "Om Chandraya Namah",
  Mars: "Om Mangalaya Namah",
  Mercury: "Om Budhaya Namah",
  Jupiter: "Om Gurave Namah",
  Venus: "Om Shukraya Namah",
  Saturn: "Om Shanaischaraya Namah",
  Rahu: "Om Rahave Namah",
  Ketu: "Om Ketave Namah",
};

const DAY: Record<string, string> = {
  Sun: "Sunday", Moon: "Monday", Mars: "Tuesday", Mercury: "Wednesday",
  Jupiter: "Thursday", Venus: "Friday", Saturn: "Saturday", Rahu: "Saturday", Ketu: "Tuesday",
};

const CHARITY: Record<string, string> = {
  Sun: "wheat, jaggery or copper",
  Moon: "rice, milk or silver",
  Mars: "red lentils or jaggery",
  Mercury: "green gram or green cloth",
  Jupiter: "chana dal, turmeric or yellow cloth",
  Venus: "white rice, ghee or white cloth",
  Saturn: "black sesame, black gram or iron",
  Rahu: "black gram or sesame",
  Ketu: "sesame or a blanket",
};

const DEITY: Record<string, string> = {
  Sun: "Surya, or Shiva",
  Moon: "Parvati, or Gauri",
  Mars: "Hanuman, or Kartikeya",
  Mercury: "Vishnu, or Ganesha",
  Jupiter: "Brihaspati, or Dakshinamurti",
  Venus: "Lakshmi",
  Saturn: "Shani, or Hanuman",
  Rahu: "Durga, or Bhairava",
  Ketu: "Ganesha",
};

/** How far from the Sun each planet is counted as combust. */
const COMBUST_ORB: Record<string, number> = {
  Moon: 12, Mars: 17, Mercury: 14, Jupiter: 11, Venus: 10, Saturn: 15,
};

const STRAIN_HOUSES = new Set([6, 8, 12]);

export interface Remedy {
  planet: string;
  why: string[];
  mantra: string;
  japa: number;
  day: string;
  charity: string;
  deity: string;
}

export interface RemedyResult {
  items: Remedy[];
  checked: string[];
  limits: string[];
  cites: string[];
}

function build(planet: string, why: string[]): Remedy {
  return {
    planet,
    why,
    mantra: MANTRA[planet],
    japa: JAPA[planet],
    day: DAY[planet],
    charity: CHARITY[planet],
    deity: DEITY[planet],
  };
}

export function remediesFor(opts: {
  planets: Array<KundliPlanet & { longitude?: number }>;
  hasHouses: boolean;
  doshasPresent: string[];
  sadeSatiActive: boolean;
}): RemedyResult {
  const { planets, hasHouses, doshasPresent, sadeSatiActive } = opts;
  const sun = planets.find((p) => p.planet === "Sun");
  const scores: Array<{ planet: string; why: string[]; score: number }> = [];

  for (const p of planets) {
    if (!MANTRA[p.planet]) continue;
    const why: string[] = [];
    let score = 0;
    if (p.dignity === "debilitated") {
      why.push(`${p.planet} is debilitated in ${p.sign}.`);
      score += 3;
    }
    const orb = COMBUST_ORB[p.planet];
    if (orb && sun && sun.longitude !== undefined && p.longitude !== undefined && p.planet !== "Sun") {
      const gap = Math.abs(((p.longitude - sun.longitude) % 360 + 360) % 360);
      const sep = Math.min(gap, 360 - gap);
      if (sep <= orb) {
        why.push(`${p.planet} sits ${sep.toFixed(1)}° from the Sun, inside the ${orb}° combustion orb.`);
        score += 2;
      }
    }
    if (hasHouses && p.house && STRAIN_HOUSES.has(p.house)) {
      why.push(`${p.planet} is in the ${p.house}th house, one of the three the tradition reads as difficult.`);
      score += 2;
    }
    if (score >= 2) scores.push({ planet: p.planet, why, score });
  }

  const byDosha: Array<{ planet: string; why: string[] }> = [];
  if (doshasPresent.includes("Mangal dosha (manglik)")) {
    byDosha.push({ planet: "Mars", why: ["Mangal dosha is present in this chart."] });
  }
  if (doshasPresent.some((d) => d.toLowerCase().includes("kaal sarp"))) {
    byDosha.push({ planet: "Rahu", why: ["Kaal sarp dosha is present in this chart, so Rahu is the node to read."] });
  }
  if (sadeSatiActive) {
    byDosha.push({ planet: "Saturn", why: ["Sade Sati is running now, which is Saturn crossing the signs around your Moon."] });
  }

  const picked: Remedy[] = [];
  const seen = new Set<string>();
  for (const d of byDosha) {
    if (seen.has(d.planet)) continue;
    seen.add(d.planet);
    const strain = scores.find((s) => s.planet === d.planet);
    picked.push(build(d.planet, [...d.why, ...(strain?.why ?? [])]));
  }
  for (const s of scores.sort((a, b) => b.score - a.score)) {
    if (picked.length >= 4) break;
    if (seen.has(s.planet)) continue;
    seen.add(s.planet);
    picked.push(build(s.planet, s.why));
  }

  const checked: string[] = [
    "Debilitation (a planet in the sign opposite its exaltation).",
    "Combustion (how close a planet sits to the Sun, using the tradition's own orbs).",
    hasHouses
      ? "Placement in the 6th, 8th or 12th house."
      : "Placement in the 6th, 8th or 12th house, which needs a birth time and is skipped here.",
    "The doshas this chart actually shows, and whether Sade Sati is running.",
  ];

  return {
    items: picked,
    checked,
    limits: [
      "Nothing here is a promise that anything will change. A mantra and a charity are what the tradition prescribes for a strained planet; this app can tell you which planet the chart marks and what the texts give for it, not that it will work.",
      "No gemstones. A stone is a purchase with a cost and a claim attached, and neither is something this can stand behind.",
      "The japa counts are the tradition's own published numbers, not a schedule. They are counted in cycles of 108, and the texts differ on the totals.",
      "No timing is applied to these. A classical remedy has its own muhurta and its own duration, and this card does not pick one.",
      "Nothing here is medical, legal or financial advice.",
    ],
    cites: [
      "Debilitation, combustion orbs, house placement and doshas: computed from this chart's own sidereal positions.",
      "Mantra, japa count, day, charity and deity: the classical remedial sets given for each of the nine planets in the Vedic tradition.",
    ],
  };
}
