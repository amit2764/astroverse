import type { BirthChartResult } from "@/lib/astrology/types";
import { computeTropicalAscendant } from "@/lib/astrology/engine";
import {
  TRANSIT_BODIES,
  degreeInSign,
  longitudeOf,
  nextProgressedIngress,
  progressedChart,
  signOfLongitude,
  solarReturnMoment,
  transitHits,
} from "@/lib/astrology/timing";
import type { Topic } from "./readings";
import type { ReadingSection } from "./lore";
import { DISCLAIMER } from "./readings";
import { composeVerdict, houseScore, leanFromScore, windowAround, windowBetween } from "./verdict";
import { dignityOf } from "./lore";
import * as Astronomy from "astronomy-engine";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function fmtLocal(d: Date, offsetMinutes: number): string {
  const shifted = new Date(d.getTime() + offsetMinutes * 60000);
  const hh = String(shifted.getUTCHours()).padStart(2, "0");
  const mm = String(shifted.getUTCMinutes()).padStart(2, "0");
  return `${shifted.getUTCDate()} ${MONTHS[shifted.getUTCMonth()]} ${shifted.getUTCFullYear()}, ${hh}:${mm}`;
}

function fmtDate(d: Date, offsetMinutes: number): string {
  const shifted = new Date(d.getTime() + offsetMinutes * 60000);
  return `${shifted.getUTCDate()} ${MONTHS[shifted.getUTCMonth()]} ${shifted.getUTCFullYear()}`;
}

function tzLabel(offsetMinutes: number): string {
  const sign = offsetMinutes < 0 ? "-" : "+";
  const abs = Math.abs(offsetMinutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `UTC${sign}${h}${m ? `:${String(m).padStart(2, "0")}` : ""}`;
}

const posOf = (chart: BirthChartResult, planet: string) => chart.planets.find((p) => p.planet === planet);

// --- Secondary progressions --------------------------------------------------

/** What each phase of the progressed-moon cycle means, in plain words. */
const PHASE_PLAIN: Record<string, string> = {
  "New Moon": "starting",
  "Waxing Crescent": "gathering",
  "First Quarter": "pushing",
  "Waxing Gibbous": "refining",
  "Full Moon": "full and visible",
  "Disseminating": "handing on",
  "Last Quarter": "letting go",
  "Waning Crescent": "resting",
  "Balsamic": "closing",
};

/**
 * How far away a slow marker is, said the way a person would say it.
 *
 * The computed value is in years with two decimals, and printed raw it produced "about 0.01
 * years from now", which is a calculation artefact, not an answer. Anything under a month is
 * said as under a month rather than as a fraction.
 */
function plainDistance(years: number): string {
  if (!Number.isFinite(years) || years <= 0) return "within the next month";
  if (years < 0.08) return "in under a month";
  if (years < 1) {
    const months = Math.max(1, Math.round(years * 12));
    return `in about ${months} month${months === 1 ? "" : "s"}`;
  }
  const whole = Math.round(years);
  return `in about ${whole} year${whole === 1 ? "" : "s"}`;
}

export function progressionsReading(
  chart: BirthChartResult,
  birthUtc: Date,
  topic: Topic,
  now: Date,
  offsetMinutes: number
) {
  const prog = progressedChart(birthUtc, now);
  const sun = prog.points.find((p) => p.planet === "Sun")!;
  const moon = prog.points.find((p) => p.planet === "Moon")!;
  const natalSun = posOf(chart, "Sun");
  const sunMoved = natalSun ? signOfLongitude(natalSun.longitude) !== sun.sign : true;
  const sunIngress = nextProgressedIngress(birthUtc, now, "Sun");
  const moonIngress = nextProgressedIngress(birthUtc, now, "Moon");
  const progressedRuler = prog.points.find((p) => p.planet === topic.planets[0]);

  const sections: ReadingSection[] = [
    {
      title: "What a progressed chart is",
      body: `Secondary [[progressions|progressions]] use a rule of thumb that has been in use since the seventeenth century: one day after birth stands for one year of life. You are ${prog.ageYears} years old, so the progressed chart is cast for ${fmtDate(prog.moment, offsetMinutes)}, one day per year after your birth. Nothing is measured in the sky at that date; the date is a convention, and it is the only way this chart is built.`,
      cites: [
        `Age: ${prog.ageYears} years`,
        `Progressed moment: ${fmtLocal(prog.moment, offsetMinutes)} ${tzLabel(offsetMinutes)}`,
        "Rule: 1 day = 1 year",
      ],
    },
    {
      title: "Your progressed Sun",
      body: `The progressed Sun is in ${sun.sign} at ${sun.degreeInSign}°, moving about one degree a year. ${
        sunMoved
          ? `That is a change from your natal ${natalSun ? signOfLongitude(natalSun.longitude) : "sign"}: the progressed Sun changes sign roughly every thirty years, and you are past that line. In this reading the shift is read as the layer of life you have grown into, not as a new personality.`
          : `That is still your natal sign, so you have not yet crossed the sign line in this chart. The change of progressed Sun sign, roughly every thirty years, is one of the few slow markers this method gives.`
      }${sunIngress ? `\n\nThe progressed Sun reaches ${sunIngress.sign} around ${fmtDate(sunIngress.when, offsetMinutes)}, ${plainDistance(sunIngress.yearsAway)}.` : ""}`,
      cites: [`Progressed Sun: ${sun.sign} ${sun.degreeInSign}°`, `Natal Sun: ${natalSun ? `${signOfLongitude(natalSun.longitude)} ${degreeInSign(natalSun.longitude)}°` : "unknown"}`],
    },
    {
      title: "Your progressed Moon",
      // The phase is named by what it does to the matter, and the angle moves into the cites.
      body: `The progressed Moon is in ${moon.sign} at ${moon.degreeInSign}°. Read as a mood, it is the ${PHASE_PLAIN[prog.moonPhase.name] ?? "middle"} part of a cycle that runs about twenty-nine and a half years, and it is the fastest thing in this chart, so it is the part that actually changes while you watch.${moonIngress ? `\n\nIt reaches ${moonIngress.sign} around ${fmtDate(moonIngress.when, offsetMinutes)}, ${plainDistance(moonIngress.yearsAway)}.` : ""}`,
      cites: [`Progressed Moon: ${moon.sign} ${moon.degreeInSign}°`, `Phase angle: ${prog.moonPhase.angle}°`, `Phase: ${prog.moonPhase.name}`],
    },
    {
      title: `For ${topic.label.toLowerCase()}`,
      body: progressedRuler
        ? `${topic.planets[0]} is read first for ${topic.label.toLowerCase()}. In the progressed chart it is in ${progressedRuler.sign} at ${progressedRuler.degreeInSign}°${progressedRuler.retrograde ? ", retrograde" : ""}. ${
            progressedRuler.sign === (posOf(chart, progressedRuler.planet) ? signOfLongitude(posOf(chart, progressedRuler.planet)!.longitude) : "")
              ? `That is the same sign as at birth, so this planet has not yet changed its progressed sign and the reading here is a slow deepening rather than a shift.`
              : `That is a different sign from birth (${signOfLongitude(posOf(chart, progressedRuler.planet)!.longitude)}), so this is the layer that has changed.`
          }\n\nThe other progressed points are ${prog.points.filter((p) => p.planet !== progressedRuler.planet).map((p) => `${p.planet} in ${p.sign}`).join(", ")}.`
        : `No progressed ruler is computed for this question.`,
      cites: prog.points.map((p) => `${p.planet}: ${p.sign} ${p.degreeInSign}°${p.retrograde ? " R" : ""}`),
    },
    {
      title: "What this cannot answer",
      body: `A progressed chart cannot give a date for an event. It marks slow change in what a planet means for you, and the timing it offers is measured in years, not weeks. The progressed [[ascendant]] and the progressed house cusps are not computed here, because a progressed ascendant needs a progression rate for the ascendant itself and a house-system choice this reading does not make. Only the five visible planets are progressed; the outer planets move too slowly to change sign in a lifetime and are not shown.`,
      cites: ["Computed: Sun, Moon, Mercury, Venus, Mars", "Not computed: progressed ascendant, progressed cusps, outer planets"],
      limit: true,
    },
  ];

  // The progressed Moon runs a 29.5-year cycle, and the half of it you are in is the
  // one thing in this chart that changes while you watch: waxing builds, waning releases.
  const waxing = prog.moonPhase.angle < 180;
  return {
    verdict: composeVerdict({
      topicId: topic.id,
      lean: waxing ? "supportive" : "challenging",
      confidence: "low",
      window: moonIngress
        ? windowAround(moonIngress.when, 30, "the month the progressed Moon changes sign.")
        : null,
      // No colon, no two clauses: the sign that carries the slow change, then what it does.
      headline: `${sun.sign} is the slow work - the stretch ${waxing ? "builds" : "releases"}.`,
      watch: `The progressed ruler for this question is ${progressedRuler?.sign ?? "unread"}, and that is the slow condition to watch.`,
      step: `Nothing here moves in a week: give the change ${waxing ? "the next few years to build" : "the next few years to release"}.`,
      takeaway: `At ${prog.ageYears} years the progressed Sun is in ${sun.sign} and the progressed Moon in ${moon.sign}, in a ${prog.moonPhase.name} phase. The phase is ${waxing ? "waxing, so this stretch builds rather than releases" : "waning, so this stretch releases rather than builds"}.`,
    }),
    system: "progressions" as const,
    systemLabel: "Progressions",
    topic: topic.id,
    topicLabel: topic.label,
    headline: `Progressed Sun in ${sun.sign}, progressed Moon in ${moon.sign}`,
    summary: `At ${prog.ageYears} years, the progressed chart puts the Sun in ${sun.sign} and the Moon in ${moon.sign}, a ${prog.moonPhase.name} phase.`,
    answer: `Your progressed Sun is in ${sun.sign} and your progressed Moon is in ${moon.sign}, in a ${prog.moonPhase.name} phase${moonIngress ? `, with the progressed Moon changing sign around ${fmtDate(moonIngress.when, offsetMinutes)}` : ""}. For ${topic.label.toLowerCase()}, ${topic.planets[0]} has progressed into ${progressedRuler?.sign ?? "an unread sign"}.`,
    evidence: [
      `Progressed Sun: ${sun.sign} ${sun.degreeInSign}°`,
      `Progressed Moon: ${moon.sign} ${moon.degreeInSign}°`,
      `Phase: ${prog.moonPhase.name} (${prog.moonPhase.angle}°)`,
      `Age: ${prog.ageYears} years`,
    ],
    sections,
    disclaimer: DISCLAIMER,
    source: "computed" as const,
  };
}

// --- Solar return ------------------------------------------------------------

export function solarReturnReading(
  chart: BirthChartResult,
  topic: Topic,
  now: Date,
  offsetMinutes: number,
  latitude: number,
  longitude: number
) {
  const natalSun = posOf(chart, "Sun");
  const when = natalSun ? solarReturnMoment(natalSun.longitude, now) : null;
  if (!natalSun || !when) {
    const sections: ReadingSection[] = [
      {
        title: "The return cannot be cast",
        body: "The solar return needs the Sun's exact natal longitude, and that could not be read from this birth record.",
        cites: ["Natal Sun longitude: unavailable"],
        limit: true,
      },
    ];
    return {
      system: "solarReturn" as const,
      systemLabel: "Solar return",
      topic: topic.id,
      topicLabel: topic.label,
      headline: "Solar return not available",
      summary: "The natal Sun could not be read, so the return chart cannot be cast.",
      sections,
      evidence: ["Natal Sun longitude: unavailable"],
      disclaimer: DISCLAIMER,
      source: "computed" as const,
    };
  }

  const returnSun = longitudeOf(Astronomy.Body.Sun, when);
  const returnMoon = longitudeOf(Astronomy.Body.Moon, when);
  const asc = computeTropicalAscendant(when, latitude, longitude);
  const bodies = ["Mercury", "Venus", "Mars", "Jupiter", "Saturn"].map((name) => ({
    name,
    body: (Astronomy.Body as unknown as Record<string, Astronomy.Body>)[name],
  }));
  const returnPlanets = [
    { name: "Sun", lon: returnSun },
    { name: "Moon", lon: returnMoon },
    ...bodies.map((b) => ({ name: b.name, lon: longitudeOf(b.body, when) })),
  ];
  const topicSign = signOfLongitude(asc + (topic.houses[0] - 1) * 30);
  const topicRuler = returnPlanets.find((p) => p.name === RULER_OF[topicSign]);

  const sections: ReadingSection[] = [
    {
      title: "What a solar return is",
      body: `A [[solar-return|solar return]] chart is cast for the exact moment the Sun comes back to the degree it held at your birth. That happens once a year, within a day of your birthday. It is not the same as a birthday: the moment is fixed by the Sun, so it drifts a few hours each year and can fall on the day before or after.`,
      cites: [`Natal Sun: ${signOfLongitude(natalSun.longitude)} ${degreeInSign(natalSun.longitude)}°`],
    },
    {
      title: "This year's return",
      body: `The next return is on ${fmtLocal(when, offsetMinutes)} ${tzLabel(offsetMinutes)}, when the Sun is back at ${signOfLongitude(returnSun)} ${degreeInSign(returnSun)}°. The chart is cast for your birth place, ${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°, which is the convention when you are not told where someone will be. If you are somewhere else on that date, the ascendant and houses shift and the chart is a different one.`,
      cites: [
        `Return moment: ${fmtLocal(when, offsetMinutes)} ${tzLabel(offsetMinutes)}`,
        `Return Sun: ${signOfLongitude(returnSun)} ${degreeInSign(returnSun)}°`,
        "Location used: birth place",
      ],
    },
    {
      title: "The return chart",
      body: `The return ascendant is ${signOfLongitude(asc)} at ${degreeInSign(asc)}°, so the ${ord(topic.houses[0])} house of the year, the one that rules ${topic.label.toLowerCase()}, falls in ${topicSign}, ruled by ${RULER_OF[topicSign]}. ${
        topicRuler ? `${RULER_OF[topicSign]} sits at ${signOfLongitude(topicRuler.lon)} ${degreeInSign(topicRuler.lon)}° in the return chart.` : ""
      }\n\nThe other points: ${returnPlanets.filter((p) => p.name !== "Sun").map((p) => `${p.name} in ${signOfLongitude(p.lon)}`).join(", ")}.`,
      cites: returnPlanets.map((p) => `${p.name}: ${signOfLongitude(p.lon)} ${degreeInSign(p.lon)}°`).concat(`Return ascendant: ${signOfLongitude(asc)}`),
    },
    {
      title: `For ${topic.label.toLowerCase()}`,
      body: `The return chart is read for the twelve months that follow it, which for you runs from ${fmtDate(when, offsetMinutes)} to about the same date next year. For ${topic.label.toLowerCase()}, the chart points at ${topicSign} and ${RULER_OF[topicSign]}. That is the house of the year for this matter, and it describes the conditions of the year rather than the outcome of the question.`,
      cites: [`House ${topic.houses[0]} of the return chart: ${topicSign}`, `Ruler: ${RULER_OF[topicSign]}`],
    },
    {
      title: "What this cannot answer",
      body: `A solar return chart cannot answer a yes or no question, and it cannot tell you the year will be good or bad. It describes the twelve months it covers and nothing outside them. It also depends on place: cast for a different city on the day, the ascendant moves by roughly a degree every four minutes, so the chart here is only exact if you are at your birth place on that date. No return chart is computed for any earlier year.`,
      cites: ["Place-dependent: ascendant moves ~1° per 4 minutes", "One year per chart, no history"],
      limit: true,
    },
  ];

  // The year's chart is judged by the condition of the planet that rules the house of
  // the matter in the return chart: the same house-and-dignity rule the natal charts use.
  const returnRulerHouse = topicRuler
    ? chart.houses.length === 12
      ? ((SIGNS_ORDER.indexOf(signOfLongitude(topicRuler.lon)) - SIGNS_ORDER.indexOf(signOfLongitude(asc)) + 12) % 12) + 1
      : null
    : null;
  const returnRulerSign = topicRuler ? signOfLongitude(topicRuler.lon) : null;
  const returnScore =
    topicRuler && returnRulerSign ? houseScore(returnRulerHouse, dignityOf(topicRuler.name, returnRulerSign)) : 0;
  const returnEnd = new Date(when.getTime() + 365 * 86400000);
  return {
    verdict: composeVerdict({
      topicId: topic.id,
      lean: leanFromScore(returnScore),
      confidence: "low",
      window: windowBetween(when, returnEnd, now, "the twelve months this chart covers, from the return itself."),
      // Plain: when the year turns, and that the chart for it sets the tone.
      headline: `${signOfLongitude(asc)} rising sets the tone for the year.`,
      watch: `The return's ${topic.houses[0]} house is in ${topicSign}, ruled by ${RULER_OF[topicSign]}.`,
      step: `Re-read this after the return on ${fmtDate(when, offsetMinutes)}: the chart changes with it.`,
      takeaway: `This year's return puts the ${topic.houses[0]} house in ${topicSign}, ruled by ${RULER_OF[topicSign]}${topicRuler ? `, which sits in ${signOfLongitude(topicRuler.lon)} for the year` : ""}. The chart runs from ${fmtDate(when, offsetMinutes)} until the Sun comes back to the same degree.`,
    }),
    system: "solarReturn" as const,
    systemLabel: "Solar return",
    topic: topic.id,
    topicLabel: topic.label,
    headline: `Solar return on ${fmtDate(when, offsetMinutes)}, ${signOfLongitude(asc)} rising`,
    summary: `The Sun returns to its natal degree on ${fmtLocal(when, offsetMinutes)} ${tzLabel(offsetMinutes)}, with ${signOfLongitude(asc)} rising at your birth place.`,
    answer: `Your next solar return is on ${fmtLocal(when, offsetMinutes)} ${tzLabel(offsetMinutes)}. That chart has ${signOfLongitude(asc)} rising and puts the house of ${topic.label.toLowerCase()} in ${topicSign}, ruled by ${RULER_OF[topicSign]}, which describes the conditions of the year rather than an outcome.`,
    evidence: [
      `Return moment: ${fmtLocal(when, offsetMinutes)} ${tzLabel(offsetMinutes)}`,
      `Return Sun: ${signOfLongitude(returnSun)} ${degreeInSign(returnSun)}°`,
      `Return ascendant: ${signOfLongitude(asc)} ${degreeInSign(asc)}°`,
      `House ${topic.houses[0]}: ${topicSign}`,
    ],
    sections,
    timeline: [{ date: fmtDate(when, offsetMinutes), what: `Solar return: the year described by this chart starts here` }],
    disclaimer: DISCLAIMER,
    source: "computed" as const,
  };
}

const RULER_OF: Record<string, string> = {
  Aries: "Mars", Taurus: "Venus", Gemini: "Mercury", Cancer: "Moon", Leo: "Sun",
  Virgo: "Mercury", Libra: "Venus", Scorpio: "Mars", Sagittarius: "Jupiter",
  Capricorn: "Saturn", Aquarius: "Saturn", Pisces: "Jupiter",
};

const SIGNS_ORDER = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

function ord(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

// --- Transit calendar --------------------------------------------------------

/** The transits headline, kept under ten words even when the point it names is long
 * ("the 6th house cusp"): the full clause is used when it fits, the short one otherwise. */
function transitHeadline(planet: string, target: string, net: number): string {
  const head = `${planet} reaches your ${target}`;
  const full = `${head} - ${net >= 2 ? "that is the help" : net <= -2 ? "that is the friction" : "that is the turning point"}.`;
  if (full.split(/\s+/).filter(Boolean).length <= 9) return full;
  return `${head} - ${net >= 2 ? "it helps" : net <= -2 ? "it tests" : "it turns"}.`;
}

export function transitCalendarReading(
  chart: BirthChartResult,
  topic: Topic,
  now: Date,
  offsetMinutes: number,
  months = 12
) {
  const points: Array<{ name: string; longitude: number }> = [];
  const sun = posOf(chart, "Sun");
  const moon = posOf(chart, "Moon");
  if (sun) points.push({ name: "Sun", longitude: sun.longitude });
  if (moon) points.push({ name: "Moon", longitude: moon.longitude });
  if (chart.ascendantDegree !== null && chart.houses.length === 12) {
    points.push({ name: "Ascendant", longitude: chart.ascendantDegree });
    const cusp = chart.houses[topic.houses[0] - 1];
    if (cusp !== undefined) points.push({ name: `${ord(topic.houses[0])} house cusp`, longitude: cusp });
  }
  const hits = transitHits(points, now, months, TRANSIT_BODIES);
  const topicHits = hits.filter((h) => h.target !== "Sun" && h.target !== "Moon");

  const byMonth = new Map<string, typeof hits>();
  for (const h of hits) {
    const key = `${MONTHS[new Date(h.when.getTime() + offsetMinutes * 60000).getUTCMonth()]} ${new Date(h.when.getTime() + offsetMinutes * 60000).getUTCFullYear()}`;
    byMonth.set(key, [...(byMonth.get(key) ?? []), h]);
  }

  const sections: ReadingSection[] = [
    {
      title: "What this calendar is",
      body: `A [[transit]] is where a planet is now, measured against where your planets were at birth. This calendar lists the exact moments, in the next ${months} months, when a transiting planet perfects an aspect to a natal point. "Exact" means the angle is precise to the minute it is computed for; the effect is read as a window of days either side, not as a single instant.`,
      cites: [`Natal points used: ${points.map((p) => p.name).join(", ")}`, `Transiting bodies: ${TRANSIT_BODIES.map((b) => b.name).join(", ")}`],
    },
    {
      title: `${hits.length} exact hits in the next ${months} months`,
      body: hits.length
        ? [...byMonth.entries()]
            .slice(0, 12)
            .map(
              ([month, list]) =>
                `**${month}**: ${list
                  .slice(0, 6)
                  .map((h) => `${h.planet} ${h.aspect} natal ${h.target} on ${fmtDate(h.when, offsetMinutes)}${h.retrograde ? " (retrograde)" : ""}`)
                  .join("; ")}${list.length > 6 ? `; and ${list.length - 6} more` : ""}`
            )
            .join("\n\n")
        : `No exact [[transit]] from ${TRANSIT_BODIES.map((b) => b.name).join(", ")} to these points falls in the next ${months} months, which is unusual but possible with only three bodies and four points.`,
      cites: hits.slice(0, 20).map((h) => `${fmtDate(h.when, offsetMinutes)}: ${h.planet} ${h.aspect} natal ${h.target}`),
    },
    {
      title: `For ${topic.label.toLowerCase()}`,
      body: topicHits.length
        ? `The hits that touch the points tied to ${topic.label.toLowerCase()}, which here are your ascendant and the cusp of the house that rules it, are: ${topicHits
            .slice(0, 8)
            .map((h) => `${h.planet} ${h.aspect} your ${h.target} on ${fmtDate(h.when, offsetMinutes)}`)
            .join("; ")}. ${
            topicHits[0].tone === "supportive"
              ? "The first of them is a supportive angle, which the tradition reads as a window where this matter moves more easily."
              : topicHits[0].tone === "testing"
                ? "The first of them is a square, which the tradition reads as friction that forces a decision."
                : "The first of them is a conjunction or opposition, which the tradition reads as intensity rather than good or bad."
          }`
        : `No transiting ${TRANSIT_BODIES.map((b) => b.name).join(", ")} reaches your ascendant or the cusp that rules ${topic.label.toLowerCase()} in the next ${months} months${chart.houses.length === 12 ? "" : ", and without a birth time there are no house cusps to measure against at all"}.`,
      cites: topicHits.slice(0, 8).map((h) => `${fmtDate(h.when, offsetMinutes)}: ${h.planet} ${h.aspect} ${h.target}`),
    },
    {
      title: "What this cannot answer",
      body: `A transit calendar cannot tell you what will happen on a date. It marks when a planet is at an exact angle to a point in your birth chart, and the tradition reads those as windows of pressure or ease. The correspondence is not measured by anything; no study shows that a transit date predicts an event. Only three transiting bodies are used, Jupiter, Saturn and Mars, because the Sun, Moon, Mercury and Venus pass the same angles every month and would fill the calendar with noise. A retrograde planet can perfect the same aspect up to three times, and each pass is listed separately rather than collapsed into one.`,
      cites: ["Bodies: Jupiter, Saturn, Mars", "Orb: exact only, no applying orb window"],
      limit: true,
    },
  ];

  const timeline = hits.slice(0, 12).map((h) => ({
    date: fmtDate(h.when, offsetMinutes),
    what: `${h.planet} ${h.aspect} your natal ${h.target}${h.retrograde ? ", retrograde" : ""} (${h.tone})`,
  }));

  // The lean is the net tone of the exact hits that touch this question: supportive
  // angles count for it, squares and oppositions against, and the first useful date is
  // the first supportive hit, or the first hit at all when there is none.
  const judged = topicHits.length ? topicHits : hits;
  const net = judged.reduce((total, h) => total + (h.tone === "supportive" ? 1 : h.tone === "testing" ? -1 : 0), 0);
  const firstGood = judged.find((h) => h.tone === "supportive") ?? judged[0] ?? null;
  return {
    verdict: composeVerdict({
      topicId: topic.id,
      lean: net >= 2 ? "supportive" : net <= -2 ? "challenging" : "mixed",
      confidence: judged.length >= 3 ? "moderate" : "low",
      window: firstGood
        ? windowAround(firstGood.when, 7, `the fortnight around the exact hit on your ${firstGood.target.toLowerCase()}.`)
        : null,
      // Plain and dated: when the help starts, and whether it outweighs the friction. The
      // count of exact hits and the angles stay in Explore why.
      headline: firstGood
        ? transitHeadline(firstGood.planet, firstGood.target.toLowerCase(), net)
        : "Nothing exact lands on this question in the next year.",
      watch: firstGood
        ? `Watch how the weeks around ${fmtDate(firstGood.when, offsetMinutes)} feel: that is when the first real push comes.`
        : "Watch for the subject to move at all: nothing in the sky is pushing it this year.",
      step: `Put the decision in the fortnight around ${firstGood ? fmtDate(firstGood.when, offsetMinutes) : "no date this year"}.`,
      takeaway: `${firstGood ? `The first real opening is the fortnight around ${fmtDate(firstGood.when, offsetMinutes)}` : "Nothing in the next twelve months reaches the part of your chart that rules this question"}. ${net > 0 ? "Make the ask or the move inside that window, because the sky helps more often than it resists." : net < 0 ? "Expect the friction first, so keep anything you cannot undo until the later dates have passed." : "Treat that date as a checkpoint rather than a green light, because the chart gives as much as it takes."}`,
      honesty: firstGood
        ? null
        : "No exact hit from Jupiter, Saturn or Mars reaches the points that rule this question in the next twelve months, so no window can be given.",
    }),
    system: "transits" as const,
    systemLabel: "Transit calendar",
    topic: topic.id,
    topicLabel: topic.label,
    headline: `${hits.length} exact transits in the next ${months} months`,
    summary: hits.length
      ? `The next exact hits are ${hits
          .slice(0, 3)
          .map((h) => `${h.planet} ${h.aspect} your ${h.target} on ${fmtDate(h.when, offsetMinutes)}`)
          .join(", ")}.`
      : `No exact hits from Jupiter, Saturn or Mars in the next ${months} months.`,
    answer: hits.length
      ? `Over the next ${months} months the exact hits are listed below, starting with ${hits[0].planet} ${hits[0].aspect} your natal ${hits[0].target} on ${fmtDate(hits[0].when, offsetMinutes)}. ${topicHits.length ? `${topicHits.length} of them touch your ascendant or the cusp of the house that rules ${topic.label.toLowerCase()}.` : `None of them touches the points that rule ${topic.label.toLowerCase()}.`}`
      : `Nothing exact lands in the next ${months} months.`,
    evidence: hits.slice(0, 10).map((h) => `${fmtDate(h.when, offsetMinutes)}: ${h.planet} ${h.aspect} natal ${h.target}`),
    sections,
    timeline,
    disclaimer: DISCLAIMER,
    source: "computed" as const,
  };
}
