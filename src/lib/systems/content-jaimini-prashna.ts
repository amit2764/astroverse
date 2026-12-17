import type { BirthChartResult } from "@/lib/astrology/types";
import type { Topic } from "./readings";
import { dignityOf, houseSign, ordinal, wordOrdinal, type ReadingSection } from "./lore";
import { composeVerdict, houseScore, leanFromScore, type ReadingVerdict } from "./verdict";
import { navamsaSign } from "@/lib/astrology/kundli";

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];
const CLASSICAL = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];

const KARAKA_NAMES = [
  "Atmakaraka", "Amatyakaraka", "Bhratrikaraka", "Matrikaraka",
  "Putrakaraka", "Gnatikaraka", "Darakaraka",
];

const KARAKA_MEANING: Record<string, string> = {
  Atmakaraka: "the self, and what the whole chart is organised around",
  Amatyakaraka: "the career and the adviser, the planet that carries work",
  Bhratrikaraka: "siblings, peers and the people you compete with",
  Matrikaraka: "the mother, the home and what you are nurtured by",
  Putrakaraka: "children, students and what you create",
  Gnatikaraka: "obstacles, illness and the people you struggle with",
  Darakaraka: "the spouse and the partner you actually end up with",
};

export interface Karaka {
  karaka: string;
  planet: string;
  sign: string;
  degree: number;
  meaning: string;
}

/** Chara karakas: the seven planets ranked by degree inside their sign, highest first. */
export function charaKarakas(chart: BirthChartResult): Karaka[] {
  const ranked = CLASSICAL
    .map((name) => chart.planets.find((p) => p.planet === name))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => ({ planet: p.planet, sign: p.sign, degree: p.degreeInSign, longitude: p.longitude }))
    .sort((a, b) => b.degree - a.degree);
  return ranked.slice(0, 7).map((p, index) => ({
    karaka: KARAKA_NAMES[index],
    planet: p.planet,
    sign: p.sign,
    degree: Number(p.degree.toFixed(2)),
    meaning: KARAKA_MEANING[KARAKA_NAMES[index]],
  }));
}

export function jaiminiReading(chart: BirthChartResult, topic: Topic) {
  const karakas = charaKarakas(chart);
  const ak = karakas[0];
  const dk = karakas.find((k) => k.karaka === "Darakaraka");
  const akPlanet = chart.planets.find((p) => p.planet === ak.planet)!;
  const karakamsa = navamsaSign(akPlanet.longitude);
  const amk = karakas.find((k) => k.karaka === "Amatyakaraka");

  const sections: ReadingSection[] = [];

  sections.push({
    title: "What Jaimini reads",
    body: `Jaimini does not read houses from the ascendant the way the other Vedic systems do. It ranks the seven planets by how far through its sign each one has travelled, and gives each a role. The highest degree is the [[atmakaraka|Atmakaraka]], the soul's own planet; the next is the career, then siblings, mother, children, obstacles and finally the spouse.\n\nThe result is a chart with no house machinery at all: everything is read from the karakas and the signs they occupy.`,
    cites: ["Method: seven planets ranked by degree within sign"],
  });

  sections.push({
    title: `Atmakaraka: ${ak.planet} at ${ak.degree}° ${ak.sign}`,
    body: `Your Atmakaraka is ${ak.planet}, at ${ak.degree}° of ${ak.sign}. In Jaimini this is the planet the whole life is organised around: ${KARAKA_MEANING.Atmakaraka}.\n\nFor ${topic.label.toLowerCase()}, that means the question keeps coming back to whatever ${ak.planet} governs, and no answer will hold unless it fits that.`,
    cites: [`Atmakaraka: ${ak.planet} ${ak.degree}° ${ak.sign}`],
  });

  sections.push({
    title: `Karakamsa: ${karakamsa}`,
    body: `The [[karakamsa]] is the navamsa sign of the Atmakaraka, and in your chart that is ${karakamsa}. Jaimini reads the karakamsa as the inner chart, the field the soul is actually working in.\n\nA ${karakamsa} karakamsa gives the question its inner tone: ${SIGN_TONE[karakamsa]}.`,
    cites: [`Karakamsa: ${karakamsa}`, `From ${ak.planet} at ${ak.degree}° ${ak.sign}`],
  });

  sections.push({
    title: `Darakaraka: ${dk?.planet ?? "not placed"}`,
    body: dk
      ? `The Darakaraka is the lowest of the seven by degree, and it is read as the partner: ${dk.planet} at ${dk.degree}° of ${dk.sign}. For ${topic.label.toLowerCase()}, and for marriage in particular, this is the planet Jaimini reads as the spouse rather than as the seventh house.\n\n${dk.planet} in ${dk.sign} describes the kind of person and the kind of partnership the chart is pointed at.`
      : `No Darakaraka can be computed from this chart.`,
    cites: dk ? [`Darakaraka: ${dk.planet} ${dk.degree}° ${dk.sign}`] : ["Darakaraka: not placed"],
  });

  sections.push({
    title: "The full ranking",
    body: karakas
      .map((k) => `${k.karaka} ${k.planet} (${k.degree}° ${k.sign})`)
      .join(", ") + ".\n\nRead the ranking as a hierarchy of what the life is for, from the top down. When two karakas sit in the same sign, the matters they rule arrive together in your life.",
    cites: karakas.map((k) => `${k.karaka}: ${k.planet} ${k.degree}°`),
  });

  if (amk) {
    sections.push({
      title: `Amatyakaraka: ${amk.planet}`,
      body: `The Amatyakaraka is ${amk.planet} at ${amk.degree}° of ${amk.sign}, read as the planet that carries work and livelihood. Where the Atmakaraka says what the life is for, the Amatyakaraka says what you actually do all day to serve it.\n\nIf the question is about money or career, Jaimini reads this planet before any house.`,
      cites: [`Amatyakaraka: ${amk.planet} ${amk.degree}° ${amk.sign}`],
    });
  }

  sections.push({
    title: "What this cannot answer",
    body: `This computes the seven chara karakas and the karakamsa. Jaimini's rashi drishti, the argala and virodhargala interventions and the pada charts are not computed here, so this reading does not give timing or event prediction. It also cannot rank the planets when two share an exact degree, which is rare but possible.`,
    cites: ["Computed: chara karakas, karakamsa", "Not computed: rashi drishti, argala, pada charts"],
    limit: true,
  });

  // Jaimini has no houses to read the matter from, so the lean comes from the karakamsa
  // itself: the sign the soul's own planet falls in, and the condition of its lord.
  const karakamsaLord = RULER[karakamsa];
  const karakamsaLordPos = chart.planets.find((p) => p.planet === karakamsaLord) ?? null;
  const ascSign = chart.ascendantSign;
  const karakamsaLordHouse =
    karakamsaLordPos && ascSign
      ? ((SIGNS.indexOf(karakamsaLordPos.sign) - SIGNS.indexOf(ascSign) + 12) % 12) + 1
      : null;
  const jaiminiScore = houseScore(
    karakamsaLordHouse,
    karakamsaLordPos ? dignityOf(karakamsaLord, karakamsaLordPos.sign) : "neutral"
  );

  return {
    verdict: composeVerdict({
      topicId: topic.id,
      lean: leanFromScore(jaiminiScore),
      confidence: karakamsaLordHouse ? "moderate" : "low",
      window: null,
      headline: `Karakamsa ${karakamsa}, ruled by ${karakamsaLord}.`,
      watch: `${karakamsa} is the karakamsa, and ${karakamsaLord} rules it from the ${karakamsaLordHouse ?? "unread"} house.`,
      step: `Read the karakamsa first: ${karakamsa} is the sign this matter is decided in.`,
      honesty:
        "Jaimini's rashi drishti and pada charts, which is where this school gets its timing, are not computed here. This says how the matter stands, not when it moves.",
    }),
    headline: `Atmakaraka ${ak.planet} · karakamsa ${karakamsa}`,
    summary: `Jaimini reading: the Atmakaraka is ${ak.planet} at ${ak.degree}° of ${ak.sign}, the karakamsa is ${karakamsa}, and the Darakaraka is ${dk?.planet ?? "unplaced"}.`,
    answer: `Jaimini reads this question through ${ak.planet}, the Atmakaraka, and through the karakamsa in ${karakamsa}. ${dk ? `For ${topic.label.toLowerCase()}, the Darakaraka ${dk.planet} in ${dk.sign} is the partner this chart is pointed at.` : ""}`,
    evidence: [
      ...karakas.map((k) => `${k.karaka}: ${k.planet} ${k.degree}° ${k.sign}`),
      `Karakamsa: ${karakamsa}`,
    ],
    sections,
  };
}

const SIGN_TONE: Record<string, string> = {
  Aries: "it wants to be first and will not wait",
  Taurus: "it wants something it can hold and keep",
  Gemini: "it learns by talking and moving",
  Cancer: "it needs safety before it can act",
  Leo: "it needs to be seen doing it",
  Virgo: "it fixes details until the whole thing works",
  Libra: "it needs the other person to be in it",
  Scorpio: "it goes all the way or not at all",
  Sagittarius: "it needs a bigger horizon to aim at",
  Capricorn: "it builds slowly and refuses shortcuts",
  Aquarius: "it refuses the usual route on principle",
  Pisces: "it needs rest and imagination before clarity",
};

// --- Prashna -----------------------------------------------------------------

export function prashnaReading(
  chart: BirthChartResult,
  topic: Topic,
  now: Date,
  placeLabel: string
): {
  sections: ReadingSection[];
  answer: string;
  verdict: ReadingVerdict;
  evidence: string[];
  headline: string;
  summary: string;
} {
  const hasHouses = chart.houses.length === 12;
  const primary = topic.houses[0];
  const primarySign = hasHouses ? houseSign(chart, primary) : chart.sunSign;
  const lord = RULER[primarySign];
  const lordPos = chart.planets.find((p) => p.planet === lord);
  const moon = chart.planets.find((p) => p.planet === "Moon")!;
  const moonHouse = moon.house;
  const beneficHouses = [1, 2, 4, 5, 7, 9, 10, 11];
  const lordWellPlaced = lordPos?.house ? beneficHouses.includes(lordPos.house) : false;
  const waxing = isWaxing(moon.longitude, chart.planets.find((p) => p.planet === "Sun")!.longitude);
  const moonStrong = moonHouse ? beneficHouses.includes(moonHouse) : false;
  const favourable = (lordWellPlaced ? 1 : 0) + (waxing ? 1 : 0) + (moonStrong ? 1 : 0);

  const reasoning = `${favourable === 3 ? "All three" : `${favourable} of the three`} classical tests came out favourable: the lord of the question's house ${lordWellPlaced ? "is" : "is not"} in a supportive house, the Moon ${waxing ? "is waxing" : "is waning"}, and the Moon ${moonStrong ? "is" : "is not"} in a supportive house.`;
  const lean: "supportive" | "mixed" | "challenging" =
    favourable >= 2 ? "supportive" : favourable === 1 ? "mixed" : "challenging";
  const verdict = composeVerdict({
    topicId: topic.id,
    lean,
    confidence: favourable === 3 ? "moderate" : "low",
    window: null,
    headline: `${favourable} of 3 classical tests favourable on the ${primary} house.`,
    watch: `The Moon is ${waxing ? "waxing" : "waning"} and ${moonStrong ? "sits in a supportive house" : "sits outside the supportive houses"}.`,
    step: `Ask the question once, at the moment you mean it: a horary chart is cast for that minute.`,
    honesty:
      "A horary chart is cast for the minute it is asked and the place it is asked in, and this one uses your birth place. Prashna timing needs the Moon's future aspects, which are not computed, so no date is given.",
  });

  const sections: ReadingSection[] = [
    {
      title: "The moment this was cast",
      body: `A [[prashna]] chart is not your birth chart. It is cast for the minute the question is asked, which is why the answer is about now rather than about your life. This one is cast for ${now.toISOString().slice(0, 16).replace("T", " ")} UTC at ${placeLabel}.\n\nThat is also its biggest limitation, and it is stated again at the end: the location used is your birth place, not wherever you are sitting now.`,
      cites: [`Cast: ${now.toISOString()}`, `Place used: ${placeLabel}`],
    },
    {
      title: `The ${wordOrdinal(primary)} house: ${primarySign}`,
      body: hasHouses
        ? `For ${topic.label.toLowerCase()}, the question is read from the ${wordOrdinal(primary)} house, which in this chart begins in ${primarySign}. That house is the matter itself; what happens to it is read from its lord, which is the next section.`
        : `The chart has no houses, so the question cannot be placed in one. Prashna cannot be cast without a place and a moment that produce an ascendant.`,
      cites: hasHouses ? [`${ordinal(primary)} house: ${primarySign}`] : ["No houses cast"],
    },
    {
      title: `Its lord: ${lord}`,
      body: lordPos
        ? `${primarySign} is ruled by ${lord}, and in this chart ${lord} sits in ${lordPos.sign} ${lordPos.degreeInSign}°${lordPos.house ? ` in the ${wordOrdinal(lordPos.house)} house` : ""}${lordPos.retrograde ? ", retrograde" : ""}. A lord in a supportive house is the first classical yes signal; a lord in the sixth, eighth or twelfth is the first no.\n\nHere it is ${lordWellPlaced ? "in a supportive house" : "not in a supportive house"}.`
        : `The lord ${lord} is not placed in this chart.`,
      cites: lordPos ? [`${lord}: ${lordPos.sign} ${lordPos.degreeInSign}° house ${lordPos.house}`] : [`${lord}: not placed`],
    },
    {
      title: "The Moon: the mind asking",
      body: `The Moon is at ${moon.sign} ${moon.degreeInSign}°${moonHouse ? ` in the ${wordOrdinal(moonHouse)} house` : ""}, and it is ${waxing ? "waxing, which prashna reads as growing" : "waning, which prashna reads as decreasing"}. In horary the Moon is the person asking, so a weak Moon weakens the question itself rather than the answer.`,
      cites: [`Moon: ${moon.sign} ${moon.degreeInSign}°`, `Phase: ${waxing ? "waxing" : "waning"}`],
    },
    {
      title: "The verdict and its rule",
      body: `Prashna's classical tests here are three: the lord of the question's house in a supportive house, a waxing Moon, and the Moon itself in a supportive house. ${reasoning} That gives ${verdict.pill.toLowerCase()} with ${verdict.confidence} confidence.\n\nThis is a rule applied to a chart, not a prediction, and the confidence word is there because two of three tests is not a strong result.`,
      cites: [`Tests favourable: ${favourable} of 3`, `Verdict: ${verdict.pill} (${verdict.confidence})`],
    },
    {
      title: "What this cannot answer",
      body: `It cannot answer a question about a different place than the one used here, because a horary chart is place-specific and only your birth place is on the profile. It also cannot give timing: prashna timing needs the Moon's future aspects, which are not computed. And a horary chart is only valid for the question actually asked at that moment.`,
      cites: ["Location: birth place, not current location", "Timing: not computed"],
      limit: true,
    },
  ];

  return {
    headline: `${primarySign} ${wordOrdinal(primary)} house · lord ${lord}`,
    summary: `Prashna cast for now at ${placeLabel}: the ${wordOrdinal(primary)} house is in ${primarySign}, ruled by ${lord}, with the Moon ${waxing ? "waxing" : "waning"}.`,
    answer: `${verdict.pill}, with ${verdict.confidence} confidence. ${reasoning}`,
    verdict,
    evidence: [
      `Cast: ${now.toISOString()}`,
      `Place: ${placeLabel}`,
      `Ascendant: ${chart.ascendantSign ?? "not cast"}`,
      `${ordinal(primary)} house: ${primarySign}, lord ${lord}`,
      `Moon: ${moon.sign} ${moon.degreeInSign}°, ${waxing ? "waxing" : "waning"}`,
    ],
    sections,
  };
}

const RULER: Record<string, string> = {
  Aries: "Mars", Taurus: "Venus", Gemini: "Mercury", Cancer: "Moon", Leo: "Sun",
  Virgo: "Mercury", Libra: "Venus", Scorpio: "Mars", Sagittarius: "Jupiter",
  Capricorn: "Saturn", Aquarius: "Saturn", Pisces: "Jupiter",
};

function isWaxing(moonLongitude: number, sunLongitude: number): boolean {
  const diff = ((moonLongitude - sunLongitude) % 360 + 360) % 360;
  return diff < 180;
}

export { SIGNS };
