import * as Astronomy from "astronomy-engine";
import type { BirthChartResult } from "@/lib/astrology/types";
import { degreeInSign, longitudeOf, signOfLongitude, solarReturnMoment, transitHits } from "@/lib/astrology/timing";
import { getLahiriAyanamsa } from "@/lib/astrology/engine";
import { meanNode } from "@/lib/astrology/kundli";
import { antardashaSeries, dashaSequence, type DashaPeriod } from "./lore";

/** The three spans on the Today screen that are longer than a day. Everything a
 *  report prints is computed from the ephemeris for the exact window it names:
 *  there is no date in this file that was typed in by hand. */

const DAY = 86400000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const norm = (d: number) => ((d % 360) + 360) % 360;
const wrap180 = (d: number) => {
  const x = norm(d);
  return x > 180 ? x - 360 : x;
};

export type PeriodName = "Weekly" | "Monthly" | "Yearly";
export type Tone = "good" | "caution" | "steady";

export interface PeriodRow {
  /** First and last local date the row covers, as YYYY-MM-DD. */
  start: string;
  end: string;
  /** "17–19 Dec", the badge the row carries. */
  dates: string;
  pill: string;
  tone: Tone;
  title: string;
  meaning: string;
  /** The concrete thing the row is for, which the Good For and Hold Off lists print. */
  action: string;
  /** The mechanics behind the row, shown only in the verification footer. */
  facts: string[];
}

export interface DatedLine {
  text: string;
  dates: string;
  tone: Tone;
  facts: string[];
}

export interface QuarterRow {
  title: string;
  range: string;
  start: string;
  end: string;
  driver: string;
  text: string;
  decision: string;
  tone: Tone;
  facts: string[];
}

export interface PeriodReport {
  period: PeriodName;
  start: string;
  end: string;
  /** "Next 7 Days • Dec 16 – Dec 23" */
  rangeLabel: string;
  headline: string;
  keyTitle: string;
  keySummary: string;
  rows: PeriodRow[];
  /** Monthly only: the stretches to keep clear, and the dated events the month is built on. */
  cautionRows?: PeriodRow[];
  focus?: PeriodRow[];
  good: DatedLine[];
  hold: DatedLine[];
  quarters?: QuarterRow[];
  verification: string[];
}

// --- Copy: what each planet's passage actually asks of a person ---------------

interface Voice {
  title: string;
  meaning: string;
  action: string;
}

const VOICE: Record<string, { good: Voice; caution: Voice }> = {
  Sun: {
    good: {
      title: "You are seen",
      meaning: "Attention lands where you point it, so this is the stretch to be visible in.",
      action: "Ask for the decision, send the pitch, take the meeting where you speak",
    },
    caution: {
      title: "Visibility cuts against you",
      meaning: "Anything that needs an audience or a public yes is harder than it looks in this stretch.",
      action: "Pushing for recognition, or asking for a public answer you could get privately",
    },
  },
  Moon: {
    good: {
      title: "People come easily",
      meaning: "The mood is with you, which is when the small human things actually get done.",
      action: "Look after someone, fix the room, make the call you keep postponing",
    },
    caution: {
      title: "Mood is doing the deciding",
      meaning: "Feelings run ahead of the facts in this stretch.",
      action: "Deciding on a mood, or reading a quiet reply as a verdict",
    },
  },
  Mercury: {
    good: {
      title: "Words land",
      meaning: "Messages get read and answers come back while this is close.",
      action: "Send the message, sign what you have read, get the agreement in writing",
    },
    caution: {
      title: "Words go sideways",
      meaning: "What you write gets read as something else, so a careless line costs more than usual.",
      action: "Signing, sending the message you would have to explain, or trusting a verbal yes",
    },
  },
  Venus: {
    good: {
      title: "Money and people move easily",
      meaning: "The exchange is easy in this stretch: a favour, a price, a conversation that needs warmth.",
      action: "Buy what you already decided on, ask the favour, mend what has been awkward",
    },
    caution: {
      title: "A warm tone is not a promise",
      meaning: "Pleasant is not the same as agreed, and the price looks better than it is.",
      action: "Buying on impulse, or taking a friendly tone as a commitment",
    },
  },
  Mars: {
    good: {
      title: "Nerve is there",
      meaning: "This is the stretch for the thing you keep avoiding because it takes a hard conversation.",
      action: "Have the hard conversation, do the physical work, cut loose what needs cutting",
    },
    caution: {
      title: "Temper runs short",
      meaning: "Pressure arrives faster than judgement in this stretch.",
      action: "Forcing a yes, escalating an argument, or deciding while angry",
    },
  },
  Jupiter: {
    good: {
      title: "Ask for more",
      meaning: "The bigger version of the ask is available while this is close.",
      action: "Ask for the bigger brief, the introduction, the agreement that expands things",
    },
    caution: {
      title: "The yes is too easy",
      meaning: "Everything looks affordable while this passes, which is when the over-commitment happens.",
      action: "Promising more than you can carry, or signing on optimism",
    },
  },
  Saturn: {
    good: {
      title: "Slow work holds",
      meaning: "What you build in this stretch stays built.",
      action: "Do the structural work: the plan, the filing, the thing that has to hold for years",
    },
    caution: {
      title: "Nothing moves fast",
      meaning: "A rule, a delay or someone else's process is in the way, and pushing costs more than waiting.",
      action: "Expecting a quick yes, or fighting a rule you cannot change this week",
    },
  },
};

// --- Formatting, all in the user's own clock ---------------------------------

const local = (d: Date, off: number) => new Date(d.getTime() + off * 60000);
const isoLocal = (d: Date, off: number) => local(d, off).toISOString().slice(0, 10);
const clockLocal = (d: Date, off: number) => local(d, off).toISOString().slice(11, 16);
const dayLabel = (iso: string) => {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}`;
};
const dayLabelYear = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
const stamp = (d: Date, off: number) => `${dayLabelYear(isoLocal(d, off))}, ${clockLocal(d, off)}`;
/** The same moment in UTC, for the published tables that print it that way. */
const utcStamp = (d: Date) => `${dayLabelYear(d.toISOString().slice(0, 10))}, ${d.toISOString().slice(11, 16)} UTC`;

/** "17–19 Dec", "28 Dec – 3 Jan": one badge per row, always both ends. */
export function spanLabel(a: string, b: string): string {
  if (a === b) return dayLabel(a);
  const [ya, ma, da] = a.split("-").map(Number);
  const [yb, mb, db] = b.split("-").map(Number);
  if (ma === mb && ya === yb) return `${da}–${db} ${MONTHS[ma - 1]}`;
  return `${da} ${MONTHS[ma - 1]} – ${db} ${MONTHS[mb - 1]}`;
}

function headerSpan(a: string, b: string): string {
  const [, ma, da] = a.split("-").map(Number);
  const [, mb, db] = b.split("-").map(Number);
  return `${MONTHS[ma - 1]} ${da} – ${MONTHS[mb - 1]} ${db}`;
}

function monthSpan(a: string, b: string): string {
  const [ya, ma] = a.split("-").map(Number);
  const [yb, mb] = b.split("-").map(Number);
  return `${MONTHS[ma - 1]} ${ya} – ${MONTHS[mb - 1]} ${yb}`;
}

const degreeText = (tropical: number, ay: number) => {
  const sidereal = norm(tropical - ay);
  return `${degreeInSign(sidereal).toFixed(2)}° ${signOfLongitude(sidereal)}`;
};

// --- Ephemeris primitives ----------------------------------------------------

type LonAt = (d: Date) => number;

/** The moment a moving longitude crosses a fixed target, found by scanning a day
 *  at a time and bisecting the crossing to the minute. */
function crossing(lonAt: LonAt, target: number, from: Date, days: number): Date | null {
  const f = (d: Date) => wrap180(lonAt(d) - target);
  let prev = f(from);
  for (let i = 1; i <= days; i += 1) {
    const t = new Date(from.getTime() + i * DAY);
    const cur = f(t);
    if (prev < 0 && cur >= 0 && cur - prev < 90) {
      let lo = from.getTime() + (i - 1) * DAY;
      let hi = t.getTime();
      for (let k = 0; k < 45; k += 1) {
        const mid = (lo + hi) / 2;
        if (f(new Date(mid)) < 0) lo = mid;
        else hi = mid;
      }
      return new Date(hi);
    }
    prev = cur;
  }
  return null;
}

export interface Ingress {
  planet: string;
  when: Date;
  fromSign: string;
  toSign: string;
  longitude: number;
}

/** Every sign change of one body inside the window. The longitude is measured in
 *  the sidereal zodiac the rest of the app is cast in, so an ingress here is the
 *  same event a Vedic panchang prints as a sankranti. */
function ingresses(planet: string, lonAt: LonAt, from: Date, days: number, ay: number): Ingress[] {
  const out: Ingress[] = [];
  const signIndex = (d: Date) => Math.floor(norm(lonAt(d) - ay) / 30) % 12;
  let prevIndex = signIndex(from);
  for (let i = 1; i <= days; i += 1) {
    const t = new Date(from.getTime() + i * DAY);
    const curIndex = signIndex(t);
    if (curIndex === prevIndex) continue;
    const forward = (prevIndex + 1) % 12 === curIndex;
    const target = forward ? norm((prevIndex + 1) * 30 + ay) : norm(prevIndex * 30 + ay);
    const f = (d: Date) => wrap180(lonAt(d) - target);
    let lo = from.getTime() + (i - 1) * DAY;
    let hi = t.getTime();
    const atLo = f(new Date(lo));
    for (let k = 0; k < 45; k += 1) {
      const mid = (lo + hi) / 2;
      const v = f(new Date(mid));
      if ((v < 0) === (atLo < 0)) lo = mid;
      else hi = mid;
    }
    const when = new Date(hi);
    out.push({
      planet,
      when,
      fromSign: signOfLongitude(norm(prevIndex * 30)),
      toSign: signOfLongitude(norm(curIndex * 30)),
      longitude: norm(lonAt(when) - ay),
    });
    prevIndex = curIndex;
  }
  return out;
}

export interface Station {
  planet: string;
  when: Date;
  direction: "retrograde" | "direct";
  longitude: number;
}

/** The days a planet turns. A retrograde span is bounded by two of these. */
function stations(planet: string, lonAt: LonAt, from: Date, days: number, ay: number): Station[] {
  const speed = (d: Date) =>
    wrap180(lonAt(new Date(d.getTime() + DAY / 2)) - lonAt(new Date(d.getTime() - DAY / 2)));
  const out: Station[] = [];
  let prev = speed(from);
  for (let i = 1; i <= days; i += 1) {
    const t = new Date(from.getTime() + i * DAY);
    const cur = speed(t);
    if (Math.sign(cur) !== Math.sign(prev)) {
      let lo = from.getTime() + (i - 1) * DAY;
      let hi = t.getTime();
      const atLo = speed(new Date(lo));
      for (let k = 0; k < 45; k += 1) {
        const mid = (lo + hi) / 2;
        if ((speed(new Date(mid)) < 0) === (atLo < 0)) lo = mid;
        else hi = mid;
      }
      const when = new Date(hi);
      out.push({
        planet,
        when,
        direction: cur < 0 ? "retrograde" : "direct",
        longitude: norm(lonAt(when) - ay),
      });
    }
    prev = cur;
  }
  return out;
}

export interface Lunation {
  when: Date;
  kind: "new" | "full";
}

function lunations(from: Date, days: number): Lunation[] {
  const out: Lunation[] = [];
  for (const [target, kind] of [[0, "new"], [180, "full"]] as Array<[number, "new" | "full"]>) {
    let cursor = new Date(from.getTime() - 2 * DAY);
    for (let i = 0; i < 20; i += 1) {
      const found = Astronomy.SearchMoonPhase(target, cursor, days + 4);
      if (!found) break;
      const when = found.date;
      if (when.getTime() > from.getTime() + days * DAY) break;
      if (when.getTime() >= from.getTime()) out.push({ when, kind });
      cursor = new Date(when.getTime() + 5 * DAY);
    }
  }
  return out.sort((a, b) => a.when.getTime() - b.when.getTime());
}

// --- One sky event, with its plain reading and its mechanics -----------------

type EventKind = "hit" | "ingress" | "station" | "lunation" | "retro" | "dasha" | "return";

interface SkyEvent {
  when: Date;
  /** Last moment of the stretch the event colours; equal to `when` for a point event. */
  until?: Date;
  kind: EventKind;
  planet: string;
  tone: Tone;
  weight: number;
  /** Days either side that the event still counts for. */
  half: number;
  title: string;
  meaning: string;
  action: string;
  fact: string;
  /** A change of dasha is named as what it is rather than as a planet's passage. */
  label?: string;
}

const BENEFIC = new Set(["Jupiter", "Venus", "Moon", "Mercury", "Sun"]);
const HIT_HALF: Record<string, number> = { Moon: 0.5, Sun: 1, Mercury: 2, Venus: 2, Mars: 3, Jupiter: 6, Saturn: 6 };
const HIT_WEIGHT: Record<string, number> = { Moon: 0.25, Sun: 1, Mercury: 1, Venus: 1, Mars: 1, Jupiter: 2, Saturn: 2 };

export interface PeriodContext {
  chart: BirthChartResult;
  birthUtc: Date;
  now: Date;
  offsetMinutes: number;
  moonLongitude: number;
}

interface NatalPoint {
  name: string;
  longitude: number;
}

function natalPoints(chart: BirthChartResult): NatalPoint[] {
  const out: NatalPoint[] = [];
  const sun = chart.planets.find((p) => p.planet === "Sun");
  const moon = chart.planets.find((p) => p.planet === "Moon");
  if (sun) out.push({ name: "Sun", longitude: sun.longitude });
  if (moon) out.push({ name: "Moon", longitude: moon.longitude });
  if (chart.houses.length === 12) out.push({ name: "Ascendant", longitude: chart.houses[0] });
  return out;
}

/** Every dated thing in the next twelve months that this app is willing to print,
 *  with the sentence it means and the degree it happened at. */
export function skyEvents(ctx: PeriodContext, days = 366): SkyEvent[] {
  const { chart, birthUtc, now, offsetMinutes: off, moonLongitude } = ctx;
  // The natal chart is cast with the ayanamsa of the birth moment; a transit in
  // 2027 has to be measured with the ayanamsa of its own date, or the sidereal
  // frame drifts by about half a degree and a sign change lands eleven hours out.
  const ay = chart.ayanamsaDegrees ?? 0;
  const ayAt = (d: Date) => getLahiriAyanamsa(d);
  const siderealLon = (body: Astronomy.Body, d: Date) => norm(longitudeOf(body, d) - ayAt(d));
  const from = new Date(now.getTime());
  const events: SkyEvent[] = [];

  const bodies: Array<{ name: string; body: Astronomy.Body }> = [
    { name: "Moon", body: Astronomy.Body.Moon },
    { name: "Sun", body: Astronomy.Body.Sun },
    { name: "Mercury", body: Astronomy.Body.Mercury },
    { name: "Venus", body: Astronomy.Body.Venus },
    { name: "Mars", body: Astronomy.Body.Mars },
    { name: "Jupiter", body: Astronomy.Body.Jupiter },
    { name: "Saturn", body: Astronomy.Body.Saturn },
  ];

  // 1. Exact aspects to the natal Sun, Moon and ascendant. The chart's own
  //    longitudes are sidereal and the transit engine measures the tropical
  //    frame, so the natal points are shifted into it here; printing a hit
  //    without this step puts every exact date out by about a day.
  const points = natalPoints(chart);
  const tropicalPoints = points.map((p) => ({ name: p.name, longitude: norm(p.longitude + ay) }));
  const hits = points.length
    ? transitHits(tropicalPoints, from, (days / 30.44) + 0.2, bodies)
    : [];
  for (const hit of hits) {
    const tone: Tone =
      hit.aspect === "sextile" || hit.aspect === "trine"
        ? "good"
        : hit.aspect === "square" || hit.aspect === "opposite"
          ? "caution"
          : BENEFIC.has(hit.planet)
            ? "good"
            : "caution";
    const voice = VOICE[hit.planet]?.[tone === "good" ? "good" : "caution"];
    if (!voice) continue;
    const natal = points.find((p) => p.name === hit.target)!;
    const transitTropical = longitudeOf(bodies.find((b) => b.name === hit.planet)!.body, hit.when);
    events.push({
      when: hit.when,
      kind: "hit",
      planet: hit.planet,
      tone,
      weight: HIT_WEIGHT[hit.planet] ?? 1,
      half: HIT_HALF[hit.planet] ?? 1,
      title: voice.title,
      meaning: voice.meaning,
      action: voice.action,
      // Both ends of the aspect are printed in the frame of the day it perfects,
      // so a conjunction shows the same degree twice instead of two numbers that
      // look like a mistake.
      fact: (() => {
        const frame = ayAt(hit.when);
        const natalHere = norm(natal.longitude + ay - frame);
        return `${hit.planet} ${hit.aspect} your natal ${hit.target}${hit.retrograde ? ", retrograde" : ""} — exact ${stamp(hit.when, off)} — ${hit.planet} at ${degreeText(transitTropical, frame)}, your natal ${hit.target} at ${degreeInSign(natalHere).toFixed(2)}° ${signOfLongitude(natalHere)} (sidereal, same ayanamsa)`;
      })(),
    });
  }

  // 2. Sign changes, in the sidereal zodiac the chart is cast in.
  const ingressesAll: Ingress[] = [];
  for (const { name, body } of bodies) {
    if (name === "Moon") continue;
    ingressesAll.push(...ingresses(name, (d) => siderealLon(body, d), from, days, 0));
  }
  for (const ing of ingressesAll) {
    const fast = ing.planet === "Sun" || ing.planet === "Mercury" || ing.planet === "Venus";
    const body = bodies.find((b) => b.name === ing.planet)?.body;
    const speed = body
      ? wrap180(
          siderealLon(body, new Date(ing.when.getTime() + DAY / 2)) -
            siderealLon(body, new Date(ing.when.getTime() - DAY / 2))
        )
      : 0;
    const retro = speed < 0;
    const tone: Tone =
      ing.planet === "Sun"
        ? "steady"
        : retro
          ? "caution"
          : ing.planet === "Saturn" || ing.planet === "Mars"
            ? "caution"
            : "good";
    const title =
      ing.planet === "Jupiter"
        ? "A year-long theme changes hands"
        : ing.planet === "Saturn"
          ? "The structure moves"
          : ing.planet === "Sun"
            ? "The solar month turns"
            : ing.planet === "Mercury"
              ? "The conversation changes ground"
              : ing.planet === "Venus"
                ? "What feels worth it shifts"
                : "The pressure moves";
    const meaning =
      ing.planet === "Jupiter"
        ? `Jupiter leaves ${ing.fromSign} for ${ing.toSign}, which changes what counts as growth for the next twelve months.${retro ? " It is retrograde as it crosses, so this is old ground being re-opened rather than new ground." : ""}`
        : ing.planet === "Saturn"
          ? `Saturn leaves ${ing.fromSign} for ${ing.toSign}: the rules and obligations you work under change shape.${retro ? " It is retrograde as it crosses, so an old obligation comes back for review." : ""}`
          : ing.planet === "Sun"
            ? `The Sun enters ${ing.toSign}, which sets the tone for the month ahead.`
            : `${ing.planet} moves from ${ing.fromSign} into ${ing.toSign}, which shifts the ground this part of your chart stands on.${retro ? " It is retrograde as it crosses, so expect a second pass over this ground." : ""}`;
    events.push({
      when: ing.when,
      kind: "ingress",
      planet: ing.planet,
      tone,
      weight: fast ? 1 : 2,
      half: fast ? 2 : 5,
      title,
      meaning,
      action: tone === "good" ? "Start the thing this new ground makes possible" : tone === "caution" ? "Re-read what the change puts under pressure" : "Notice what changes shape",
      fact:
        ing.planet === "Sun"
          ? (() => {
              const signIndex = Math.floor(ing.longitude / 30) % 12;
              const tropicalWhen = crossing((d) => longitudeOf(Astronomy.Body.Sun, d), signIndex * 30, new Date(ing.when.getTime() - 40 * DAY), 80);
              return `Sun enters sidereal ${ing.toSign} — ${stamp(ing.when, off)} — 0.00° ${ing.toSign} (sidereal)${tropicalWhen ? `; the tropical ingress into ${ing.toSign} falls ${stamp(tropicalWhen, off)} (${utcStamp(tropicalWhen)})` : ""}`;
            })()
          : `${ing.planet} enters sidereal ${ing.toSign} — ${stamp(ing.when, off)} — 0.00° ${ing.toSign} (sidereal)`,
    });
  }

  // 3. Rahu and Ketu, from the mean node. The reading says mean because the true
  //    node oscillates by about a degree and a half either way.
  const nodeAt: LonAt = (d) => norm(meanNode(d) - ayAt(d));
  for (const node of ingresses("Rahu", nodeAt, from, days, 0)) {
    events.push({
      when: node.when,
      kind: "ingress",
      planet: "Rahu",
      tone: "caution",
      weight: 2,
      half: 5,
      title: "The ground under a long story shifts",
      meaning: `Rahu moves from ${node.fromSign} into ${node.toSign}, which moves what pulls at you for the next year and a half.`,
      action: "Re-check the thing you have been chasing without asking why",
      fact: `Rahu (mean node) enters sidereal ${node.toSign} — ${stamp(node.when, off)} — ${degreeInSign(node.longitude).toFixed(2)}° ${node.toSign}; Ketu enters ${signOfLongitude(norm(node.longitude + 180))}`,
    });
  }

  // 4. The days a planet turns, and the retrograde stretches they bound.
  const stationsAll: Station[] = [];
  for (const { name, body } of bodies) {
    if (name === "Moon" || name === "Sun") continue;
    stationsAll.push(...stations(name, (d) => siderealLon(body, d), from, days, 0));
  }
  for (let i = 0; i < stationsAll.length; i += 1) {
    const st = stationsAll[i];
    const tone: Tone = st.direction === "retrograde" ? "caution" : "good";
    events.push({
      when: st.when,
      kind: "station",
      planet: st.planet,
      tone,
      weight: 1.5,
      half: 2,
      title: st.direction === "retrograde" ? "Things slow and get re-read" : "Forward again",
      meaning:
        st.direction === "retrograde"
          ? `${st.planet} turns retrograde: the next few weeks are for re-reading, repairing and finishing what is already open, not for launching.`
          : `${st.planet} turns direct: the thing that stalled starts moving again.`,
      action:
        st.direction === "retrograde"
          ? "Launching something new, or signing before the terms are re-read"
          : "Picking the stalled thing back up and finishing it",
      fact: `${st.planet} stations ${st.direction} — ${stamp(st.when, off)} — ${degreeInSign(st.longitude).toFixed(2)}° ${signOfLongitude(st.longitude)}`,
    });
    if (st.direction === "retrograde") {
      const end = stationsAll.slice(i + 1).find((s) => s.planet === st.planet && s.direction === "direct");
      if (end) {
        events.push({
          when: st.when,
          until: end.when,
          kind: "retro",
          planet: st.planet,
          tone: "caution",
          weight: 0.5,
          half: 0,
          title: "Retrograde in progress",
          meaning: `${st.planet} is retrograde, so this stretch is better for re-doing than for doing.`,
          action: "Starting something you cannot undo, or treating a delay as a refusal",
          fact: `${st.planet} retrograde — ${dayLabelYear(isoLocal(st.when, off))} to ${dayLabelYear(isoLocal(end.when, off))}`,
        });
      }
    }
  }

  // 5. New and full moons: the two dates in a month that anyone can check.
  for (const lun of lunations(from, days)) {
    const sunLon = siderealLon(Astronomy.Body.Sun, lun.when);
    const moonLon = norm(
      Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Moon, lun.when, true)).elon - ayAt(lun.when)
    );
    events.push({
      when: lun.when,
      kind: "lunation",
      planet: "Moon",
      tone: lun.kind === "new" ? "good" : "steady",
      weight: lun.kind === "new" ? 0.75 : 0.5,
      half: 1,
      title: lun.kind === "new" ? "New Moon" : "Full Moon",
      meaning:
        lun.kind === "new"
          ? "A cycle opens: what you start now is what the next month is built on."
          : "The month's work comes to a head: finish it, show it, and let the rest go.",
      action: lun.kind === "new" ? "Starting something you want to still be running next month" : "Finishing and showing what is already done",
      fact: `${lun.kind === "new" ? "New Moon" : "Full Moon"} — ${stamp(lun.when, off)} — Sun ${degreeInSign(sunLon).toFixed(2)}° ${signOfLongitude(sunLon)}, Moon ${degreeInSign(moonLon).toFixed(2)}° ${signOfLongitude(moonLon)} (sidereal)`,
    });
  }

  // 6. The dasha, which is the one date-bearing layer that is not a planet's passage.
  const periods: DashaPeriod[] = dashaSequence(moonLongitude, birthUtc, now, 3);
  for (const maha of periods) {
    const start = new Date(maha.startsAt);
    if (start.getTime() > from.getTime() && start.getTime() <= from.getTime() + days * DAY) {
      events.push({
        when: start,
        kind: "dasha",
        planet: maha.lord,
        tone: BENEFIC.has(maha.lord) ? "good" : "caution",
        weight: 2,
        half: 7,
        title: "A long chapter changes hands",
        meaning: `The ${maha.years}-year period of ${maha.lord} begins: for years after this date, ${maha.lord} is the planet your decisions are read through.`,
        action: "Setting the terms of the next few years rather than the next few weeks",
        label: `Mahadasha ${maha.lord}`,
        fact: `Mahadasha changes to ${maha.lord} — ${dayLabelYear(isoLocal(start, off))} — ends ${dayLabelYear(isoLocal(new Date(maha.endsAt), off))}`,
      });
    }
    for (const sub of antardashaSeries(maha, now, 9)) {
      const subStart = new Date(sub.startsAt);
      if (subStart.getTime() > from.getTime() && subStart.getTime() <= from.getTime() + days * DAY) {
        events.push({
          when: subStart,
          kind: "dasha",
          planet: sub.lord,
          tone: BENEFIC.has(sub.lord) ? "good" : "caution",
          weight: 1,
          half: 3,
          title: "The sub-period turns",
          meaning: `The ${sub.lord} sub-period begins inside the ${maha.lord} chapter and runs ${sub.days} days, which is the stretch that actually steers month-to-month events.`,
          action: "Timing the decision to the planet that is steering, not the decade",
          label: `Antardasha ${sub.lord}`,
          fact: `Antardasha changes from ${maha.lord} to ${sub.lord} — ${dayLabelYear(isoLocal(subStart, off))} — ${dayLabelYear(isoLocal(subStart, off))} to ${dayLabelYear(isoLocal(new Date(sub.endsAt), off))}`,
        });
      }
    }
  }

  // 7. The solar return, the one date in the year that is the person's own.
  const natalSunTropical = longitudeOf(Astronomy.Body.Sun, birthUtc);
  const ret = solarReturnMoment(natalSunTropical, from);
  if (ret && ret.getTime() <= from.getTime() + days * DAY) {
    events.push({
      when: ret,
      kind: "return",
      planet: "Sun",
      tone: "good",
      weight: 1,
      half: 3,
      title: "Your year starts again",
      meaning: "The Sun is back where it was when you were born: the point the year is measured from, and the natural place to set the next twelve months.",
      action: "Writing down the one thing this year has to produce",
      fact: `Solar return — ${stamp(ret, off)} — Sun back at your natal ${degreeText(norm(natalSunTropical), ay)}`,
    });
  }

  return events.sort((a, b) => a.when.getTime() - b.when.getTime());
}

// --- Windows: exact events that fall close enough together to be one stretch ---

const unique = (facts: string[]) => Array.from(new Set(facts));
const strongest = (events: SkyEvent[]): SkyEvent | null =>
  events.slice().sort((a, b) => b.weight - a.weight)[0] ?? null;

interface Cluster {
  start: string;
  end: string;
  events: SkyEvent[];
  net: number;
  tone: Tone;
}

const netOf = (events: SkyEvent[]) =>
  events.reduce((sum, ev) => sum + (ev.tone === "good" ? ev.weight : ev.tone === "caution" ? -ev.weight : 0), 0);

/** Events that land within a day of each other are one window, because that is how
 *  a person reads them: the dates line up. The Moon is left out of the grouping and
 *  folded in afterwards as texture, since it contacts something every other day and
 *  would otherwise chain the whole month into one window. */
function clustersOf(
  events: SkyEvent[],
  off: number,
  gapDays = 1,
  includeMoon = false,
  threshold = 0.75
): Cluster[] {
  const points = events
    .filter((ev) => ev.kind !== "retro" && (includeMoon || ev.planet !== "Moon"))
    .sort((a, b) => a.when.getTime() - b.when.getTime());
  const out: Cluster[] = [];
  let group: SkyEvent[] = [];
  let lastMs = 0;
  const make = (members: SkyEvent[]): Cluster => {
    const dates = members.map((ev) => isoLocal(ev.when, off)).sort();
    const net = netOf(members);
    return {
      start: dates[0],
      end: dates[dates.length - 1],
      events: members,
      net,
      tone: net >= threshold ? "good" : net <= -threshold ? "caution" : "steady",
    };
  };
  for (const ev of points) {
    const ms = ev.when.getTime();
    if (group.length && ms - lastMs > gapDays * DAY) {
      out.push(make(group));
      group = [];
    }
    group.push(ev);
    lastMs = ms;
  }
  if (group.length) out.push(make(group));
  return out;
}

function rowFromCluster(cluster: Cluster, used: Set<string>, off: number, all: SkyEvent[]): PeriodRow {
  const inDates = all.filter((ev) => {
    const iso = isoLocal(ev.when, off);
    return iso >= cluster.start && iso <= cluster.end;
  });
  const pool = cluster.events;
  const sorted = pool.slice().sort((a, b) => b.weight - a.weight);
  const lead = sorted.find((ev) => !used.has(ev.title)) ?? sorted[0];
  if (lead) used.add(lead.title);
  const tone: Tone = cluster.tone;
  const title = lead ? lead.title : "A stretch to note";
  const meaning = lead ? lead.meaning : "The contacts in these dates pull in both directions.";
  return {
    start: cluster.start,
    end: cluster.end,
    dates: spanLabel(cluster.start, cluster.end),
    pill: tone === "good" ? "Go" : tone === "caution" ? "Hold" : "Mixed",
    tone,
    title,
    meaning,
    action: lead ? lead.action : "The thing you control",
    facts: unique([
      ...(lead ? [lead.fact] : []),
      ...inDates.slice().sort((a, b) => b.weight - a.weight).map((ev) => ev.fact),
    ]).slice(0, 4),
  };
}

function actionLines(rows: PeriodRow[], limit: number): DatedLine[] {
  const out: DatedLine[] = [];
  const seen = new Set<string>();
  for (const row of rows.slice(0, limit)) {
    if (seen.has(row.action)) continue;
    seen.add(row.action);
    out.push({ text: row.action, dates: row.dates, tone: row.tone, facts: row.facts.slice(0, 1) });
  }
  return out;
}

// --- The three reports -------------------------------------------------------

function headlineFor(goodRows: PeriodRow[], cautionRows: PeriodRow[], period: PeriodName): string {
  const span = period === "Weekly" ? "week" : period === "Monthly" ? "month" : "year";
  const best = goodRows[0];
  const worst = cautionRows[0];
  if (best && worst) {
    return worst.start === worst.end
      ? `The best of the ${span} is ${best.dates}; ${worst.dates} is the one soft day.`
      : `The best of the ${span} is ${best.dates}; keep ${worst.dates} clear of anything that has to land first time.`;
  }
  if (best) return `Nothing is working against you in this ${span}: the strongest stretch is ${best.dates}.`;
  if (worst) return `Most of this ${span} is heavy going, and ${worst.dates} is the part to protect.`;
  return `No exact transit lands in this ${span}, so it runs on the general sky rather than on your chart.`;
}

/** What a quarter asks of a person, said by the kind of thing driving it. */
function quarterAdvice(driver: SkyEvent, tone: Tone): string {
  if (driver.kind === "dasha") {
    return tone === "good"
      ? "Set the terms of the next few years here, not the next few weeks."
      : "Keep commitments small and let the chapter establish itself before you build on it.";
  }
  if (driver.kind === "return") {
    return "Write down the one thing this year has to produce, and judge the quarter against it.";
  }
  if (driver.kind === "ingress") {
    return tone === "good"
      ? "The theme changes here: what you set up in the first weeks of this quarter is what the rest of it runs on."
      : "Treat the first weeks as a review rather than a start: what you commit to now gets re-opened later.";
  }
  if (driver.kind === "station") {
    return tone === "good"
      ? "What stalled starts moving again, so pick the parked thing back up."
      : "It slows and turns back over itself, so finish what is open rather than opening more.";
  }
  return tone === "good"
    ? "Use it: the ground is moving your way."
    : tone === "caution"
      ? "Build slowly and keep the commitments small."
      : "Watch what changes rather than forcing it.";
}

function yearHeadline(quarters: QuarterRow[]): string {
  const lean = quarters.filter((q) => q.decision === "Lean in");
  const hold = quarters.filter((q) => q.decision === "Hold steady");
  const names = (list: QuarterRow[]) => list.map((q) => q.range).join(" and ");
  if (lean.length && hold.length) {
    const word = (n: number) => ["no", "one", "two", "three", "four"][n] ?? String(n);
    const lead = lean.length === 1 ? "One quarter leans your way" : `${word(lean.length)[0].toUpperCase()}${word(lean.length).slice(1)} quarters lean your way`;
    const tail =
      hold.length === 1
        ? `${hold[0].range} asks for patience`
        : `${names(hold)} ask for patience`;
    return `${lead} (${names(lean)}); ${tail}.`;
  }
  if (lean.length) return `All four quarters lean your way; the strongest is ${lean[0].range}.`;
  if (hold.length) return `Most of the year asks for patience; the part to protect is ${names(hold)}.`;
  return "No quarter carries a decisive shift, so the year runs on what you set in motion.";
}

function verificationFor(
  events: SkyEvent[],
  ay: number,
  ayBirth: number,
  startIso: string,
  endIso: string,
  used: string[],
  cap: number
): string[] {
  // Everything the card prints, plus every dated structural event in the window:
  // the sign changes, the turns, the lunations and the dasha boundaries are what a
  // reader checks a printed date against, so they are listed even when no row names
  // them.
  const structural = events
    .filter((ev) => ev.kind !== "hit" && ev.kind !== "retro")
    .sort((a, b) => a.when.getTime() - b.when.getTime());
  const usedSet = new Set(used);
  const referenced = events.filter((ev) => usedSet.has(ev.fact));
  const lines = unique(
    [...structural, ...referenced]
      .sort((a, b) => a.when.getTime() - b.when.getTime())
      .map((ev) => ev.fact)
  );
  return [
    `Window: ${dayLabelYear(startIso)} to ${dayLabelYear(endIso)}. Every date above falls inside it, and every time is your own clock.`,
    `Zodiac: sidereal, Lahiri ayanamsa ${ay.toFixed(2)}° for this window (${ayBirth.toFixed(2)}° at your birth, the frame your natal chart is cast in).`,
    `Positions: astronomy-engine 2.1.19, geocentric apparent ecliptic longitude. Aspects are exact to the minute, found by bisection; Rahu and Ketu are the mean node.`,
    ...lines.slice(0, cap),
  ];
}

export function buildPeriods(ctx: PeriodContext): Record<PeriodName, PeriodReport> {
  const off = ctx.offsetMinutes;
  const ay = ctx.chart.ayanamsaDegrees ?? 0;
  const events = skyEvents(ctx, 400);
  const startIso = isoLocal(ctx.now, off);
  const startMs = new Date(`${startIso}T00:00:00Z`).getTime() - off * 60000;
  const isoAt = (days: number) => isoLocal(new Date(startMs + days * DAY), off);

  const report = (period: PeriodName, days: number, kind: "flat" | "grouped" | "quarters"): PeriodReport => {
    const s = startIso;
    const e = isoAt(days);
    const inside = events.filter((ev) => {
      const iso = isoLocal(ev.when, off);
      return iso >= s && iso <= e;
    });
    // A week is read day by day, so the Moon's contacts are part of its windows; a
    // month and a year are read by their slow events, and the Moon only adds texture.
    const clusters = clustersOf(inside, off, 1, period === "Weekly", period === "Weekly" ? 0.2 : 0.75);
    const used = new Set<string>();
    const goodClusters = clusters
      .filter((c) => c.tone === "good")
      .sort((a, b) => b.net - a.net || a.start.localeCompare(b.start));
    const cautionClusters = clusters
      .filter((c) => c.tone === "caution")
      .sort((a, b) => a.net - b.net || a.start.localeCompare(b.start));

    const pick = (source: Cluster[], limit: number): PeriodRow[] => {
      const rows: PeriodRow[] = [];
      for (const cluster of source) {
        if (rows.length >= limit) break;
        rows.push(rowFromCluster(cluster, used, off, inside));
      }
      return rows.sort((a, b) => a.start.localeCompare(b.start));
    };

    const goodRows = pick(goodClusters, period === "Weekly" ? 3 : 4);
    const cautionRows = pick(cautionClusters, period === "Weekly" ? 2 : 3);
    const headline = headlineFor(goodRows, cautionRows, period);

    if (kind === "flat") {
      const rows = [...goodRows, ...cautionRows].sort((a, b) => a.start.localeCompare(b.start));
      return {
        period,
        start: s,
        end: e,
        rangeLabel: `Next 7 Days • ${headerSpan(s, e)}`,
        headline,
        keyTitle: "Key timing windows",
        keySummary: headline,
        rows: rows.length
          ? rows
          : [
              {
                start: s,
                end: e,
                dates: spanLabel(s, e),
                pill: "Steady",
                tone: "steady" as Tone,
                title: "No exact transit this week",
                meaning:
                  "Nothing lands within orb of your Sun, Moon or ascendant in these dates, so the week runs on the general sky. Use it for what you control.",
                action: "The thing you control",
                facts: [
                  `No aspect within orb of the natal Sun, Moon or ascendant between ${dayLabelYear(s)} and ${dayLabelYear(e)}.`,
                ],
              },
            ],
        good: actionLines(goodRows, 3),
        hold: actionLines(cautionRows, 3),
        verification: verificationFor(
          inside,
          getLahiriAyanamsa(ctx.now),
          ay,
          s,
          e,
          rows.flatMap((row) => row.facts),
          24
        ),
      };
    }

    if (kind === "grouped") {
      const focus = inside
        .filter((ev) => ev.kind === "lunation" || ev.kind === "ingress" || ev.kind === "station" || ev.kind === "dasha")
        .filter((ev) => ev.planet !== "Moon" || ev.kind === "lunation")
        .map<PeriodRow>((ev) => {
          const iso = isoLocal(ev.when, off);
          return {
            start: iso,
            end: iso,
            dates: dayLabel(iso),
            pill:
              ev.kind === "lunation"
                ? ev.title === "New Moon"
                  ? "Start"
                  : "Finish"
                : ev.kind === "station"
                  ? "Turn"
                  : ev.kind === "dasha"
                    ? "Chapter"
                    : "Shift",
            tone: ev.tone,
            title: ev.title,
            meaning: ev.meaning,
            action: ev.action,
            facts: [ev.fact],
          };
        })
        .slice(0, 5);
      return {
        period,
        start: s,
        end: e,
        rangeLabel: `Next 30 Days • ${headerSpan(s, e)}`,
        headline,
        keyTitle: "Best windows",
        keySummary: headline,
        rows: goodRows,
        cautionRows,
        focus,
        good: actionLines(goodRows, 4),
        hold: actionLines(cautionRows, 4),
        verification: verificationFor(
          inside,
          getLahiriAyanamsa(ctx.now),
          ay,
          s,
          e,
          [...goodRows, ...cautionRows, ...focus].flatMap((row) => row.facts),
          34
        ),
      };
    }

    const quarterDays = Math.round((days + 1) / 4);
    const list: QuarterRow[] = [];
    for (let q = 0; q < 4; q += 1) {
      const qStart = isoAt(q * quarterDays);
      const qEnd = q === 3 ? e : isoAt((q + 1) * quarterDays - 1);
      const inQuarter = inside.filter((ev) => {
        const iso = isoLocal(ev.when, off);
        return iso >= qStart && iso <= qEnd;
      });
      const slow = (ev: SkyEvent) => ev.planet === "Jupiter" || ev.planet === "Saturn" || ev.planet === "Rahu";
      const major = inQuarter
        .filter(
          (ev) =>
            ev.kind === "dasha" ||
            ev.kind === "return" ||
            (ev.kind === "ingress" && slow(ev)) ||
            (ev.kind === "station" && slow(ev)) ||
            (ev.kind === "hit" && slow(ev))
        )
        .sort((a, b) => b.weight - a.weight || a.when.getTime() - b.when.getTime());
      const driver =
        major[0] ??
        inQuarter.find((ev) => ev.kind === "lunation") ??
        inQuarter.find((ev) => ev.kind === "ingress") ??
        inQuarter[0] ??
        null;
      const dIso = driver ? isoLocal(driver.when, off) : qStart;
      const tone: Tone = driver ? driver.tone : "steady";
      list.push({
        title: `Quarter ${q + 1}`,
        range: spanLabel(qStart, qEnd),
        start: qStart,
        end: qEnd,
        driver: driver ? `${driver.title}, ${dayLabel(dIso)}` : "No single dated event drives this quarter",
        text: driver
          ? `${driver.meaning} ${quarterAdvice(driver, tone)}`
          : "Nothing exact lands here, so the quarter runs on the general sky and on what you set in motion before it.",
        decision: tone === "good" ? "Lean in" : tone === "caution" ? "Hold steady" : "Mixed",
        tone,
        facts: unique([
          ...(driver ? [driver.fact] : []),
          ...inQuarter.slice().sort((a, b) => b.weight - a.weight).map((ev) => ev.fact),
        ]).slice(0, 6),
      });
    }
    const yearLine = yearHeadline(list);
    return {
      period,
      start: s,
      end: e,
      rangeLabel: `12-Month Outlook • ${monthSpan(s, e)}`,
      headline: yearLine,
      keyTitle: "The year in four quarters",
      keySummary: yearLine,
      rows: [],
      good: [],
      hold: [],
      quarters: list,
      verification: verificationFor(
        inside,
        getLahiriAyanamsa(ctx.now),
        ay,
        s,
        e,
        list.flatMap((q) => q.facts),
        48
      ),
    };
  };

  return {
    Weekly: report("Weekly", 7, "flat"),
    Monthly: report("Monthly", 30, "grouped"),
    Yearly: report("Yearly", 366, "quarters"),
  };
}
