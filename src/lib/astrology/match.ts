import type { BirthChartResult } from "./types";
import { nakshatraOf } from "./daily";

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

const SIGN_LORD: Record<string, string> = {
  Aries: "Mars", Taurus: "Venus", Gemini: "Mercury", Cancer: "Moon", Leo: "Sun",
  Virgo: "Mercury", Libra: "Venus", Scorpio: "Mars", Sagittarius: "Jupiter",
  Capricorn: "Saturn", Aquarius: "Saturn", Pisces: "Jupiter",
};

const NAKSHATRAS = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha",
  "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada",
  "Uttara Bhadrapada", "Revati",
];

const GANA_BY_NAKSHATRA: Array<"deva" | "manushya" | "rakshasa"> = [
  "deva", "manushya", "rakshasa", "manushya", "deva", "manushya", "deva", "deva", "rakshasa",
  "rakshasa", "manushya", "manushya", "deva", "rakshasa", "deva", "rakshasa", "deva", "rakshasa",
  "rakshasa", "manushya", "manushya", "deva", "rakshasa", "rakshasa", "manushya", "manushya", "deva",
];

const NADI_BY_NAKSHATRA: Array<"Adi" | "Madhya" | "Antya"> = [
  "Adi", "Madhya", "Antya", "Antya", "Madhya", "Adi", "Adi", "Madhya", "Antya",
  "Antya", "Madhya", "Madhya", "Adi", "Antya", "Adi", "Antya", "Madhya", "Adi",
  "Adi", "Madhya", "Antya", "Antya", "Madhya", "Adi", "Madhya", "Antya", "Antya",
];

const YONI_BY_NAKSHATRA = [
  "Horse", "Elephant", "Sheep", "Serpent", "Serpent", "Dog", "Cat", "Sheep", "Cat",
  "Rat", "Rat", "Cow", "Buffalo", "Tiger", "Buffalo", "Tiger", "Deer", "Deer",
  "Dog", "Monkey", "Mongoose", "Monkey", "Lion", "Horse", "Lion", "Cow", "Elephant",
];

/** Each yoni's classical enemy. */
const YONI_ENEMY: Record<string, string> = {
  Horse: "Buffalo", Elephant: "Lion", Sheep: "Monkey", Serpent: "Mongoose", Dog: "Deer",
  Cat: "Rat", Rat: "Cat", Cow: "Tiger", Buffalo: "Horse", Tiger: "Cow", Deer: "Dog",
  Monkey: "Sheep", Mongoose: "Serpent", Lion: "Elephant",
};

const VARNA_RANK: Record<string, number> = {
  Brahmin: 4, Kshatriya: 3, Vaishya: 2, Shudra: 1,
};

const VARNA_BY_SIGN: Record<string, string> = {
  Cancer: "Brahmin", Scorpio: "Brahmin", Pisces: "Brahmin",
  Aries: "Kshatriya", Leo: "Kshatriya", Sagittarius: "Kshatriya",
  Taurus: "Vaishya", Virgo: "Vaishya", Capricorn: "Vaishya",
  Gemini: "Shudra", Libra: "Shudra", Aquarius: "Shudra",
};

type Vashya = "chatushpada" | "manav" | "jalachar" | "vanachar" | "keet";

const VASHYA_BY_SIGN: Record<string, Vashya> = {
  Aries: "chatushpada", Taurus: "chatushpada", Sagittarius: "chatushpada", Capricorn: "chatushpada",
  Gemini: "manav", Virgo: "manav", Libra: "manav", Aquarius: "manav",
  Cancer: "jalachar", Pisces: "jalachar",
  Leo: "vanachar",
  Scorpio: "keet",
};

const VASHYA_SCORE: Record<string, number> = {
  "chatushpada-chatushpada": 2, "manav-manav": 2, "jalachar-jalachar": 2,
  "vanachar-vanachar": 2, "keet-keet": 2,
  "chatushpada-manav": 1, "chatushpada-jalachar": 1, "chatushpada-keet": 1,
  "manav-jalachar": 0.5, "manav-keet": 1, "jalachar-keet": 1,
  "vanachar-chatushpada": 0, "vanachar-manav": 0, "vanachar-jalachar": 0, "vanachar-keet": 1,
};

const FRIENDS: Record<string, { friends: string[]; enemies: string[] }> = {
  Sun: { friends: ["Moon", "Mars", "Jupiter"], enemies: ["Venus", "Saturn"] },
  Moon: { friends: ["Sun", "Mercury"], enemies: [] },
  Mars: { friends: ["Sun", "Moon", "Jupiter"], enemies: ["Mercury"] },
  Mercury: { friends: ["Sun", "Venus"], enemies: ["Moon"] },
  Jupiter: { friends: ["Sun", "Moon", "Mars"], enemies: ["Mercury", "Venus"] },
  Venus: { friends: ["Mercury", "Saturn"], enemies: ["Sun", "Moon"] },
  Saturn: { friends: ["Mercury", "Venus"], enemies: ["Sun", "Moon", "Mars"] },
};

export interface Koota {
  name: string;
  max: number;
  score: number;
  rule: string;
  detail: string;
}

export interface MatchResult {
  total: number;
  outOf: number;
  verdict: string;
  kootas: Koota[];
  bride: { moonSign: string; nakshatra: string; pada: number };
  groom: { moonSign: string; nakshatra: string; pada: number };
  mangal: { bride: boolean; groom: boolean; note: string };
  limits: string[];
  cites: string[];
}

function moonOf(chart: BirthChartResult) {
  const moon = chart.planets.find((p) => p.planet === "Moon")!;
  const nak = nakshatraOf(moon.longitude);
  return {
    sign: moon.sign,
    nakshatra: nak.name,
    pada: nak.pada,
    index: nak.index,
  };
}

function relation(a: string, b: string): "friend" | "neutral" | "enemy" {
  if (FRIENDS[a]?.friends.includes(b)) return "friend";
  if (FRIENDS[a]?.enemies.includes(b)) return "enemy";
  return "neutral";
}

/**
 * Ashtakoota gun milan: the eight kootas out of 36, each computed from the two
 * Moons. Where a classical table is too large to be honest about, the rule this
 * app uses is stated in the koota's own text.
 */
/** The four bands, in words that say what to do. The number above them carries the
 *  arithmetic, so none of these mentions how the score was built. */
export function matchVerdict(total: number): string {
  if (total >= 33) return "This one holds on its own. Build on it rather than keep testing it.";
  if (total >= 25) return "Good enough to move forward on. Watch the one or two things below, not the whole picture.";
  if (total >= 18) {
    return "Workable, if you both go in knowing where you pull apart. Those parts need saying out loud, not hoping away.";
  }
  return "The parts that fit are outnumbered by the parts that will need work. Go in slowly, or not at all.";
}

export function gunMilan(groom: BirthChartResult, bride: BirthChartResult): MatchResult {
  const g = moonOf(groom);
  const b = moonOf(bride);
  const kootas: Koota[] = [];

  // 1. Varna, 1 point
  const gVarna = VARNA_BY_SIGN[g.sign];
  const bVarna = VARNA_BY_SIGN[b.sign];
  const varnaScore = VARNA_RANK[gVarna] >= VARNA_RANK[bVarna] ? 1 : 0;
  kootas.push({
    name: "Varna",
    max: 1,
    score: varnaScore,
    rule: "One point when the groom's varna is equal to or above the bride's, counted from the Moon sign.",
    detail: `Groom's Moon is in ${g.sign} (${gVarna}), bride's in ${b.sign} (${bVarna}).`,
  });

  // 2. Vashya, 2 points
  const gV = VASHYA_BY_SIGN[g.sign];
  const bV = VASHYA_BY_SIGN[b.sign];
  const vashyaScore = VASHYA_SCORE[`${gV}-${bV}`] ?? VASHYA_SCORE[`${bV}-${gV}`] ?? 1;
  kootas.push({
    name: "Vashya",
    max: 2,
    score: vashyaScore,
    rule: "Two points for the same vashya class, one for a workable pairing, none for the wild class against a herd class.",
    detail: `Groom's Moon sign falls in the ${gV} class, bride's in the ${bV} class.`,
  });

  // 3. Tara, 3 points
  const taraScoreFor = (from: number, to: number) => {
    const count = ((to - from + 27) % 27) + 1;
    const remainder = count % 9;
    return [3, 5, 7].includes(remainder) ? 0 : 1;
  };
  const taraG = taraScoreFor(b.index, g.index);
  const taraB = taraScoreFor(g.index, b.index);
  const taraScore = taraG && taraB ? 3 : taraG || taraB ? 1.5 : 0;
  kootas.push({
    name: "Tara",
    max: 3,
    score: taraScore,
    rule: "Count the nakshatras from each Moon to the other, divide by nine; remainders of 3, 5 or 7 are inauspicious. Both benign scores 3, one scores 1.5.",
    detail: `Bride's ${b.nakshatra} to groom's ${g.nakshatra}: ${taraG ? "benign" : "inauspicious"}. Groom's to bride's: ${taraB ? "benign" : "inauspicious"}.`,
  });

  // 4. Yoni, 4 points
  const gY = YONI_BY_NAKSHATRA[g.index];
  const bY = YONI_BY_NAKSHATRA[b.index];
  const yoniScore = gY === bY ? 4 : YONI_ENEMY[gY] === bY || YONI_ENEMY[bY] === gY ? 0 : 2;
  kootas.push({
    name: "Yoni",
    max: 4,
    score: yoniScore,
    rule: "Four points for the same animal yoni, none for the classical enemy pair, two for anything else.",
    detail: `Groom's nakshatra gives the ${gY} yoni, bride's gives the ${bY}.${yoniScore === 2 ? " The full fourteen-by-fourteen classical matrix is not implemented here, so an unrelated pair scores a flat two." : ""}`,
  });

  // 5. Graha maitri, 5 points
  const gLord = SIGN_LORD[g.sign];
  const bLord = SIGN_LORD[b.sign];
  const gRel = relation(gLord, bLord);
  const bRel = relation(bLord, gLord);
  const pair = (r1: string, r2: string) => {
    if (r1 === "friend" && r2 === "friend") return 5;
    if (r1 === "friend" && r2 === "neutral") return 4;
    if (r2 === "friend" && r1 === "neutral") return 4;
    if (r1 === "neutral" && r2 === "neutral") return 3;
    if (r1 === "enemy" && r2 === "enemy") return 0;
    return 1;
  };
  const maitriScore = pair(gRel, bRel);
  kootas.push({
    name: "Graha maitri",
    max: 5,
    score: maitriScore,
    rule: "Friendship between the lords of the two Moon signs, read in both directions.",
    detail: `Groom's Moon sign ${g.sign} is ruled by ${gLord}; bride's ${b.sign} by ${bLord}. ${gLord} regards ${bLord} as ${gRel}, and ${bLord} regards ${gLord} as ${bRel}.`,
  });

  // 6. Gana, 6 points
  const gG = GANA_BY_NAKSHATRA[g.index];
  const bG = GANA_BY_NAKSHATRA[b.index];
  const ganaScore =
    gG === bG ? 6 : gG === "deva" && bG === "manushya" ? 6 : gG === "manushya" && bG === "deva" ? 5 : gG === "rakshasa" || bG === "rakshasa" ? 0 : 6;
  kootas.push({
    name: "Gana",
    max: 6,
    score: ganaScore,
    rule: "Six for the same gana, six for a deva groom with a manushya bride, five the other way, none when either is rakshasa.",
    detail: `Groom's nakshatra ${g.nakshatra} is ${gG}, bride's ${b.nakshatra} is ${bG}.`,
  });

  // 7. Bhakoot, 7 points
  const distance = ((SIGNS.indexOf(b.sign) - SIGNS.indexOf(g.sign) + 12) % 12) + 1;
  const bhakootDosha = [2, 5, 6, 8, 9, 12].includes(distance);
  kootas.push({
    name: "Bhakoot",
    max: 7,
    score: bhakootDosha ? 0 : 7,
    rule: "Seven points unless the Moon signs sit in a 2-12, 5-9 or 6-8 relationship.",
    detail: `Bride's Moon sign ${b.sign} is the ${distance}th from the groom's ${g.sign}.${bhakootDosha ? " That is one of the three relationships the rule rejects." : " That relationship carries no bhakoot dosha."}`,
  });

  // 8. Nadi, 8 points
  const gN = NADI_BY_NAKSHATRA[g.index];
  const bN = NADI_BY_NAKSHATRA[b.index];
  kootas.push({
    name: "Nadi",
    max: 8,
    score: gN === bN ? 0 : 8,
    rule: "Eight points when the two nakshatras fall in different nadis; the same nadi is the strongest dosha in the set.",
    detail: `Groom's nakshatra ${g.nakshatra} is ${gN} nadi, bride's ${b.nakshatra} is ${bN} nadi.`,
  });

  const total = Number(kootas.reduce((sum, k) => sum + k.score, 0).toFixed(1));
  // Four bands, and each one says what to do rather than how the score was built:
  // the number above it already carries the arithmetic.
  const verdict = matchVerdict(total);

  const mangalOf = (chart: BirthChartResult) => {
    const mars = chart.planets.find((p) => p.planet === "Mars");
    if (!mars || mars.house === null) return null;
    return [1, 2, 4, 7, 8, 12].includes(mars.house);
  };
  const mangalG = mangalOf(groom);
  const mangalB = mangalOf(bride);

  return {
    total,
    outOf: 36,
    verdict,
    kootas,
    bride: { moonSign: b.sign, nakshatra: b.nakshatra, pada: b.pada },
    groom: { moonSign: g.sign, nakshatra: g.nakshatra, pada: g.pada },
    mangal: {
      bride: Boolean(mangalB),
      groom: Boolean(mangalG),
      note:
        mangalG === null || mangalB === null
          ? "One of the two charts has no birth time, so the mangal check cannot be made for it."
          : mangalG === mangalB
            ? "Both charts agree on mangal dosha, which the tradition treats as neutralising it."
            : "Only one chart carries mangal dosha. The tradition reads that as one-sided and asks for a remedy or a cancellation check.",
    },
    limits: [
      "This is Ashtakoota, the eight-koota Moon match. It uses the two Moons only, not the full charts.",
      "Yoni is scored on three cases only: the same animal, a classical enemy pair, or neutral. The full fourteen-by-fourteen matrix is not implemented, so a neutral pair scores 2 where the published matrix may give 3.",
      "Dosha cancellations are not applied: a mangal chart that would be cancelled still shows as mangal here.",
      "No kuta is a prediction about the two people. It is a compatibility checklist from one tradition.",
    ],
    cites: [
      `Groom's Moon: ${g.sign}, ${g.nakshatra} pada ${g.pada}`,
      `Bride's Moon: ${b.sign}, ${b.nakshatra} pada ${b.pada}`,
      `Sign lords: ${g.sign} ${gLord}, ${b.sign} ${bLord}`,
      `Nadis: ${gN} and ${bN}`,
      `Yonis: ${gY} and ${bY}`,
    ],
  };
}

export { NAKSHATRAS };
