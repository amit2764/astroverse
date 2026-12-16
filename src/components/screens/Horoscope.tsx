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

/** The planet with the most exact hits in the span, and the days it lands on. */
function driverOf(days: AheadDay[]): { planet: string; dates: string[] } | null {
  const counts = new Map<string, string[]>();
  for (const day of days) {
    for (const hit of day.hits) {
      const planet = PLANETS.find((p) => hit.startsWith(p));
      if (!planet) continue;
      const list = counts.get(planet) ?? [];
      list.push(day.date);
      counts.set(planet, list);
    }
  }
  let best: { planet: string; dates: string[] } | null = null;
  for (const [planet, dates] of counts) {
    if (!best || dates.length > best.dates.length) best = { planet, dates };
  }
  return best;
}

const short = (iso: string) => {
  const [, m, d] = iso.split("-");
  return `${Number(d)} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(m) - 1]}`;
};

export interface PeriodView {
  /** The one line that says what drives the span. */
  meta: string;
  /** The days it lands on, or the rule behind it. */
  note?: string;
  good: string[];
  hold: string[];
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
    yearLord,
  }: {
    goodFor: string[];
    holdOff: string[];
    week: AheadDay[];
    month: AheadDay[];
    yearLord: { planet: string; rule: string } | null;
  },
): PeriodView {
  if (period === "Daily") {
    return { meta: "Today", good: goodFor.map(cap), hold: holdOff.map(cap) };
  }

  if (period === "Weekly" || period === "Monthly") {
    const d = period === "Weekly" ? driverOf(week.slice(1)) : driverOf(month.slice(1));
    const theme = d ? DRIVER[d.planet] : null;
    if (!d || !theme) {
      return {
        meta: period === "Weekly" ? "This week" : "This month",
        note: `No exact transit to your Sun, Moon or ascendant in this ${period.toLowerCase()}. The span is quiet.`,
        good: [],
        hold: [],
      };
    }
    return {
      meta: `Driven by ${d.planet}, ${d.dates.length} exact ${d.dates.length === 1 ? "day" : "days"}`,
      note: `${d.dates.slice(0, 4).map(short).join(", ")}${d.dates.length > 4 ? ` and ${d.dates.length - 4} more` : ""}.`,
      good: [cap(theme.good)],
      hold: [cap(theme.hold)],
    };
  }

  if (!yearLord) {
    return {
      meta: "This year",
      note: "A year needs a birth time, because the year lord comes from the return chart.",
      good: [],
      hold: [],
    };
  }
  const theme = DRIVER[yearLord.planet];
  if (!theme) {
    return { meta: `Year lord: ${yearLord.planet}`, note: yearLord.rule, good: [], hold: [] };
  }
  return {
    meta: `Year lord: ${yearLord.planet}`,
    note: cap(yearLord.rule),
    good: [cap(theme.good)],
    hold: [cap(theme.hold)],
  };
}
