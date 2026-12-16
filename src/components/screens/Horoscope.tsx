"use client";

import type { AheadDay } from "@/lib/astrology/daily";
import { cap } from "@/lib/text";

/** What each planet actually drives, and the one thing not to do while it does. */
const DRIVER: Record<string, { good: string; hold: string }> = {
  Sun: { good: "being seen, asking for what you want", hold: "waiting for someone else to approve it" },
  Moon: { good: "home, family, looking after someone", hold: "deciding on a mood" },
  Mars: { good: "hard conversations, physical work, cutting something loose", hold: "forcing a yes out of anyone" },
  Mercury: { good: "messages, paperwork, anything you have to put on paper", hold: "signing without reading it twice" },
  Jupiter: { good: "asking for more, agreements, teaching", hold: "promising more than you can carry" },
  Venus: { good: "money, buying, mending something", hold: "buying on impulse" },
  Saturn: { good: "structure, slow work, finishing what is open", hold: "expecting speed" },
};

const PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];

export type Period = "Daily" | "Weekly" | "Monthly" | "Yearly";

/** One window of the sky: planet -> the day it lands on -> how many aspects it makes that day.
 *  The screen never copies one window's text into another: each is summarised from its own days. */
export type Scope = Record<string, Record<string, number>>;

/** The same shape for callers that hold a day list rather than a pre-built scope. */
export function scopeOf(days: AheadDay[]): Scope {
  const seen: Record<string, Map<string, number>> = {};
  for (const day of days) {
    for (const hit of day.hits) {
      const planet = hit.split(" ")[0];
      if (!planet) continue;
      const byDate = (seen[planet] ??= new Map<string, number>());
      byDate.set(day.date, (byDate.get(day.date) ?? 0) + 1);
    }
  }
  const out: Scope = {};
  for (const [planet, byDate] of Object.entries(seen)) {
    out[planet] = Object.fromEntries([...byDate.entries()].sort((x, y) => x[0].localeCompare(y[0])));
  }
  return out;
}

const short = (iso: string) => {
  const [, m, d] = iso.split("-");
  return `${Number(d)} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(m) - 1]}`;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const times = (n: number) => (n === 2 ? "twice" : n === 3 ? "three times" : `${n} times`);

interface Entry {
  planet: string;
  days: Array<[string, number]>;
}

/** The planets that land in this window, most days first. */
function ranked(scope: Scope): Entry[] {
  return Object.entries(scope)
    .filter(([planet, byDate]) => Boolean(DRIVER[planet]) && Object.keys(byDate).length > 0)
    .map(([planet, byDate]) => ({ planet, days: Object.entries(byDate) }))
    .sort((a, b) => b.days.length - a.days.length || PLANETS.indexOf(a.planet) - PLANETS.indexOf(b.planet));
}

/** One planet's days, each printed once. A day it aspects twice says so instead of appearing
 *  twice in the list. */
const dayList = (days: Array<[string, number]>) =>
  days.map(([date, n]) => `${short(date)}${n > 1 ? `, ${times(n)}` : ""}`).join(", ");

/** The year's shape: how many days the leading planet lands in each month. */
function monthList(days: Array<[string, number]>): string {
  const byMonth = new Map<string, number>();
  for (const [iso] of days) {
    const [, m] = iso.split("-");
    byMonth.set(m, (byMonth.get(m) ?? 0) + 1);
  }
  return [...byMonth.entries()]
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([m, n]) => `${MONTHS[Number(m) - 1]} ${n}`)
    .join(" · ");
}

const listNames = (names: string[]) =>
  names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

export interface PeriodView {
  /** The one line that says what drives the span. */
  meta: string;
  /** The days it lands on, or the rule behind it. */
  note?: string;
  good: string[];
  hold: string[];
}

/** One window's own reading. The headline counts the leading planet's days in this window, the
 *  good and hold lines come from the planets that land in it, and the list is those days printed
 *  once each, so a week with seven days cannot read like a month with twenty-three. */
function windowView(
  period: "Weekly" | "Monthly" | "Yearly",
  scope: Scope,
  shorter: Scope | null,
  yearLord: { planet: string; rule: string } | null,
): PeriodView {
  const list = ranked(scope);
  const lead = list[0];
  const heading = period === "Weekly" ? "This week" : period === "Monthly" ? "This month" : "This year";

  if (!lead) {
    const span = period === "Yearly" ? "the next twelve months" : period === "Monthly" ? "the next thirty days" : "the next seven days";
    return { meta: heading, note: `No exact transit to your Sun, Moon or ascendant in ${span}. The span is quiet.`, good: [], hold: [] };
  }

  const counted = (e: Entry) => `${e.planet}, ${e.days.length} ${e.days.length === 1 ? "day" : "days"}`;
  const good = list.slice(0, 2).map((e) => `${counted(e)}: ${DRIVER[e.planet].good}`);
  const hold = list.slice(0, 2).map((e) => `${counted(e)}: ${DRIVER[e.planet].hold}`);
  const others = list.slice(1);
  const rest = others.length
    ? ` ${listNames(others.map((e) => `${e.planet} ${e.days.length} ${e.days.length === 1 ? "day" : "days"}`))} land${others.length === 1 ? "s" : ""} in this window too.`
    : "";

  if (period === "Yearly") {
    const meta = `Year lord ${yearLord?.planet ?? "unknown"} · ${lead.planet} lands ${lead.days.length} ${lead.days.length === 1 ? "day" : "days"} across the year`;
    const rule = yearLord ? ` The year lord sets the tone: ${cap(yearLord.rule)}` : "";
    return { meta, note: `${lead.planet} by month: ${monthList(lead.days)}.${rest}${rule}`, good, hold };
  }

  const meta = `Driven by ${lead.planet}, ${lead.days.length} exact ${lead.days.length === 1 ? "day" : "days"}`;
  let tail = "";
  if (period === "Monthly") {
    // What the longer view actually changes. If it changes nothing but the length, say that
    // rather than repeating the week in different words.
    const weekPlanets = new Set(Object.keys(shorter ?? {}));
    const added = list.filter((e) => !weekPlanets.has(e.planet));
    const inWeek = new Set(Object.keys(shorter?.[lead.planet] ?? {}));
    const beyond = lead.days.filter(([date]) => !inWeek.has(date));
    if (added.length) {
      tail = ` The month adds ${added
        .map((e) => `${e.planet}, ${e.days.length} ${e.days.length === 1 ? "day" : "days"} from ${short(e.days[0][0])}`)
        .join(", and ")}.`;
    } else if (beyond.length) {
      tail = ` Same driver as the week, stretched: the thirty days add ${beyond.length} more ${lead.planet} ${beyond.length === 1 ? "day" : "days"} (${beyond.slice(0, 6).map(([d]) => short(d)).join(", ")}${beyond.length > 6 ? ", …" : ""}) and no other planet.`;
    } else {
      tail = ` The thirty days add no day the week does not already carry, and no other planet.`;
    }
  }
  return { meta, note: `${lead.planet}: ${dayList(lead.days)}.${rest}${tail}`, good, hold };
}

/** The body of one timeframe, without any tabs of its own: the Today screen
 *  carries one segmented control and asks this for what sits under it. */
export function periodContent(
  period: Period,
  {
    goodFor,
    holdOff,
    week,
    month,
    scopes,
    yearLord,
  }: {
    goodFor: string[];
    holdOff: string[];
    week: AheadDay[];
    month: AheadDay[];
    /** planet -> days for each window, counted from today. Falls back to the day lists when an
     *  older cached payload arrives without them. */
    scopes?: { week: Scope; month: Scope; year: Scope };
    yearLord: { planet: string; rule: string } | null;
  },
): PeriodView {
  if (period === "Daily") {
    return { meta: "Today", good: goodFor.map(cap), hold: holdOff.map(cap) };
  }
  const weekScope = scopes?.week ?? scopeOf(week.slice(1));
  const monthScope = scopes?.month ?? scopeOf(month.slice(1));
  const yearScope = scopes?.year ?? {};
  if (period === "Weekly") return windowView("Weekly", weekScope, null, yearLord);
  if (period === "Monthly") return windowView("Monthly", monthScope, weekScope, yearLord);
  return windowView("Yearly", yearScope, monthScope, yearLord);
}
