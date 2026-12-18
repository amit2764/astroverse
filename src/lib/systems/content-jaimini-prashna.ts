import type { BirthChartResult } from "@/lib/astrology/types";
import type { Topic } from "./readings";
import { dignityOf, houseSign, ordinal, wordOrdinal, type ReadingSection } from "./lore";
import { composeVerdict, houseScore, leanFromScore, plainDate, plainRange, windowBetween, type ReadingVerdict } from "./verdict";
import { charaDasha, charaPeriodFor, rashiAspects } from "./chara";
import { moonIngressMs, moonNextAspectTo } from "@/lib/astrology/moonvoc";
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

/** Which karaka carries each question, so the timing is read from the planet the
 *  matter actually belongs to rather than from the same sign every time. */
const TOPIC_KARAKA: Record<string, string> = {
  marriage: "Darakaraka",
  relationships: "Darakaraka",
  family: "Matrikaraka",
  career: "Amatyakaraka",
  money: "Amatyakaraka",
  business: "Amatyakaraka",
  study: "Putrakaraka",
  health: "Gnatikaraka",
};

/** Who a karaka's matter is spoken to, for a next step that names no planet. */
const KARAKA_OBJECT: Record<string, string> = {
  Atmakaraka: "yourself",
  Amatyakaraka: "the person who carries your work",
  Bhratrikaraka: "the people you work alongside",
  Matrikaraka: "your family",
  Putrakaraka: "the people you are responsible for",
  Gnatikaraka: "the person you find difficult",
  Darakaraka: "the person this is about",
};

/** The same karaka in plain words, for a window label that sits on the face. */
const KARAKA_SHORT: Record<string, string> = {
  Atmakaraka: "the life itself",
  Amatyakaraka: "work and money",
  Bhratrikaraka: "peers and siblings",
  Matrikaraka: "home and family",
  Putrakaraka: "children and what you create",
  Gnatikaraka: "obstacles and health",
  Darakaraka: "the partner",
};

export function jaiminiReading(chart: BirthChartResult, topic: Topic, now: Date = new Date()) {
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

  // Jaimini's clock: the chara dasha. The matter is timed by the sign its own karaka
  // occupies, or by a sign that aspects that one, so the window comes from the
  // sequence rather than from a guess about the future.
  const carrierName = TOPIC_KARAKA[topic.id] ?? "Atmakaraka";
  const carrier = karakas.find((k) => k.karaka === carrierName) ?? ak;
  const period = charaPeriodFor(chart, carrier.sign, now);
  const sequence = charaDasha(chart);
  const window = period
    ? windowBetween(period.start, period.end, now, `the turn this school gives ${KARAKA_SHORT[carrier.karaka] ?? "the matter"}.`)
    : null;

  sections.push({
    title: `The clock: chara dasha in ${carrier.sign}`,
    body: `Jaimini times a matter with the chara dasha, a sequence of sign periods that starts at the ascendant and runs the whole zodiac. Each period lasts as many years as there are signs from it to its own ruler, counted in that sign's own direction, less one; a sign whose ruler sits in it gets twelve.\n\nThe ${carrier.karaka} is ${carrier.planet} in ${carrier.sign}, so the matter runs in the ${carrier.sign} period or in one that aspects it by rashi drishti (${rashiAspects(carrier.sign).join(", ")}). ${period ? `The stretch that carries it is ${plainRange(new Date(period.start).toISOString().slice(0, 10), new Date(period.end).toISOString().slice(0, 10))}, and the ${period.sign} period is ${period.years} years long.` : "No period in the next eight cycles carries that sign."}`,
    cites: [
      `Sequence from ${chart.ascendantSign ?? chart.moonSign}: ${sequence.map((p) => `${p.sign} ${p.years}y`).join(", ")}`,
      `${carrier.karaka}: ${carrier.planet} ${carrier.degree}° ${carrier.sign}`,
      ...(period ? [`Window: ${period.start.toISOString().slice(0, 10)} to ${period.end.toISOString().slice(0, 10)}`] : []),
    ],
  });

  sections.push({
    title: "What this cannot answer",
    body: `This computes the seven chara karakas, the karakamsa, the chara dasha sequence and the rashi drishti between the signs. What it does not compute is the argala and virodhargala interventions, which Jaimini uses to shorten or lengthen a period, or the pada charts. So the window is the period the matter is given, not a date inside it: a twelve year period says when the matter is being run, not which month it lands in. Scorpio and Aquarius are counted from Mars and Saturn here, because Rahu and Ketu are not cast in this chart.`,
    cites: ["Computed: chara karakas, karakamsa, chara dasha, rashi drishti", "Not computed: argala, virodhargala, pada charts"],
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
  const strongHouse = karakamsaLordHouse !== null && [1, 2, 4, 5, 7, 9, 10, 11].includes(karakamsaLordHouse);
  const weakHouse = karakamsaLordHouse !== null && [6, 8, 12].includes(karakamsaLordHouse);
  // Said as what to notice in yourself, not as where a ruler sits.
  const jaiminiWatch = strongHouse
    ? "Watch for treating this as already settled: what supports it is real, and it still does not answer for the other person."
    : weakHouse
      ? "Watch for the part you keep quiet about: that is the part deciding this."
      : "Watch for waiting on certainty before you say anything: nothing here supplies it, and saying it is what moves it.";
  const jaiminiScore = houseScore(
    karakamsaLordHouse,
    karakamsaLordPos ? dignityOf(karakamsaLord, karakamsaLordPos.sign) : "neutral"
  );

  return {
    verdict: composeVerdict({
      topicId: topic.id,
      lean: leanFromScore(jaiminiScore),
      confidence: karakamsaLordHouse ? "moderate" : "low",
      window,
      // Plain first: the sign is named as the sign of the soul's intent, and the tone is the
      // meaning. "Karakamsa" and the ruling planet stay in the basis behind Explore why.
      headline: `${karakamsa} sets the tone - ${SIGN_TONE_SHORT[karakamsa]}.`,
      // The face rows are written from the same computed house band and the same carrier
      // karaka as the panel, so the plain layer and the reasoning can never disagree.
      watch: jaiminiWatch,
      // No rulers or houses in the paragraph: the same three computed bands, in the words a
      // reader can use. The chart reasoning stays in the basis.
      takeaway: `${strongHouse ? "The ground here is solid enough to act on." : weakHouse ? "What decides this is something that has not been said out loud yet." : "Nothing here pushes it either way, so the decision is yours to make rather than the moment's."} ${strongHouse ? "Put the question to the person this is about and let the answer be the answer." : "Say the thing you have only said to yourself before you plan anything around it."}`,
      step: `Say it out loud to ${KARAKA_OBJECT[carrier.karaka] ?? "the person this is about"}, and put a date on the answer.`,
      basis: period
        ? `Timed by the ${period.sign} chara dasha period, which carries the ${carrier.karaka} in ${carrier.sign}.`
        : null,
      honesty:
        "The window is the sign period Jaimini gives this matter, which runs for years at a time, not a month inside it. The argala rules that would narrow it are not computed here.",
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

/** The same tone in four words or fewer, for the headline: the long form stays in Explore why. */
const SIGN_TONE_SHORT: Record<string, string> = {
  Aries: "it will not wait",
  Taurus: "it needs to keep",
  Gemini: "it learns by talking",
  Cancer: "it needs safety first",
  Leo: "it needs an audience",
  Virgo: "it fixes the details",
  Libra: "it needs a partner",
  Scorpio: "it commits or leaves",
  Sagittarius: "it needs a horizon",
  Capricorn: "it builds slowly",
  Aquarius: "it refuses routine",
  Pisces: "it needs rest first",
};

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

  // The only clock a horary chart has is the Moon's own motion: the question is
  // answered when the Moon, which is the person asking, completes its applying
  // aspect to the planet that signifies the matter. If it completes none before it
  // leaves the sign, the question changes hands at the ingress instead.
  const significator = lord === "Moon" ? null : moonNextAspectTo(now, lord);
  const ingressMs = moonIngressMs(now);
  const perfectsAt = significator ? significator.at : ingressMs;
  const window = perfectsAt
    ? windowBetween(
        new Date(perfectsAt - DAY_MS),
        new Date(perfectsAt + DAY_MS),
        now,
        significator ? "the day the question completes." : "the day the question changes hands."
      )
    : null;
  const whenLine = significator
    ? `The Moon perfects a ${ASPECT_WORD[significator.angle]} to ${lord} on ${plainDate(new Date(significator.at).toISOString())}, and horary reads that perfection as the moment the matter resolves.`
    : ingressMs
      ? `The Moon completes no aspect to ${lord} before it leaves ${moon.sign}, so the question changes hands when the Moon changes sign on ${plainDate(new Date(ingressMs).toISOString())}, and it is asked again from there.`
      : `Neither the Moon's next aspect nor its next ingress could be computed from this chart.`;

  const verdict = composeVerdict({
    topicId: topic.id,
    lean,
    confidence: favourable === 3 ? "moderate" : "low",
    window,
    // Plain: how many of the old tests come out in the reader's favour, without the house.
    headline: favourable === 3
      ? "All three old tests come out for you."
      : favourable === 0
        ? "None of the three old tests favours this."
        : `${favourable === 1 ? "One" : "Two"} of the three old tests favours this.`.replace("Two of the three old tests favours", "Two of the three old tests favour"),
    watch: perfectsAt
      ? `Watch what changes by ${plainDate(new Date(perfectsAt).toISOString())}: that is the day this stops being an open question.`
      : `Watch for the same question coming back, because nothing in this chart closes it.`,
    step: `Ask the question once, at the moment you mean it: a horary chart is cast for that minute.`,
    basis: `${whenLine}`,
    honesty:
      "The window is when the question itself resolves, which in horary is the Moon's next completed aspect and can be days rather than months. The place used is your birth place, because that is the only one on the profile.",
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
      title: "When it resolves",
      body: `${whenLine}\n\nThis is the classical horary rule rather than a forecast: the chart is asked a question at a moment, and the answer has its own clock in the Moon's motion. ${significator ? `The aspect perfects at ${significator.angle}°, which is the ${ASPECT_WORD[significator.angle]} that decides it.` : "A Moon that perfects nothing before it changes sign says the matter is not settled in this sign at all."}`,
      cites: [
        significator
          ? `Moon to ${lord}: ${ASPECT_WORD[significator.angle]} perfects ${new Date(significator.at).toISOString()}`
          : `Moon to ${lord}: no aspect before ingress`,
        ...(ingressMs ? [`Moon ingress: ${new Date(ingressMs).toISOString()}`] : []),
      ],
    },
    {
      title: "What this cannot answer",
      body: `It cannot answer a question about a different place than the one used here, because a horary chart is place-specific and only your birth place is on the profile. It does not read the Moon's aspects to the other planets after the first one that perfects, so it gives the next turning point rather than the whole sequence. And a horary chart is only valid for the question actually asked at that moment.`,
      cites: ["Location: birth place, not current location", "Timing: Moon's next applying aspect, then its ingress"],
      limit: true,
    },
  ];

  return {
    headline: `${primarySign} ${wordOrdinal(primary)} house · lord ${lord}`,
    summary: `Prashna cast for now at ${placeLabel}: the ${wordOrdinal(primary)} house is in ${primarySign}, ruled by ${lord}, with the Moon ${waxing ? "waxing" : "waning"}.`,
    answer: `${verdict.pill}, with ${verdict.confidence} confidence. ${reasoning} ${whenLine}`,
    verdict,
    evidence: [
      `Cast: ${now.toISOString()}`,
      `Place: ${placeLabel}`,
      `Ascendant: ${chart.ascendantSign ?? "not cast"}`,
      `${ordinal(primary)} house: ${primarySign}, lord ${lord}`,
      `Moon: ${moon.sign} ${moon.degreeInSign}°, ${waxing ? "waxing" : "waning"}`,
      ...(perfectsAt ? [`Resolves: ${new Date(perfectsAt).toISOString()}`] : []),
    ],
    sections,
  };
}

/** The day either side of a computed moment, which is the resolution a chart of this
 *  kind can honestly claim. */
const DAY_MS = 86400000;

/** Aspect angles in words, for the section that explains when the question resolves. */
const ASPECT_WORD: Record<number, string> = {
  0: "conjunction",
  60: "sextile",
  90: "square",
  120: "trine",
  180: "opposition",
};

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
