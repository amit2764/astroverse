"use client";

import React, { useState } from "react";
import type { AheadDay } from "@/lib/astrology/daily";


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

const PERIODS = ["Daily", "Weekly", "Monthly", "Yearly"] as const;
type Period = (typeof PERIODS)[number];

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
  return `${Number(d)} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][Number(m) - 1]}`;
};

export function Horoscope({
  initialPeriod = "Daily",
  goodFor,
  holdOff,
  week,
  month,
  yearLord,
}: {
  initialPeriod?: Period;
  goodFor: string[];
  holdOff: string[];
  week: AheadDay[];
  month: AheadDay[];
  yearLord: { planet: string; rule: string } | null;
}) {
  const [period, setPeriod] = useState<Period>(initialPeriod);

  const weekDriver = driverOf(week.slice(1));
  const monthDriver = driverOf(month.slice(1));
  const year = yearLord ? DRIVER[yearLord.planet] : null;

  return (
    <section className="mt-6 border-t border-[var(--border)] pt-5">
      <div className="period-row" role="tablist" aria-label="Horoscope period">
        {PERIODS.map((option) => (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={option === period}
            className="period-box"
            data-on={option === period}
            onClick={() => setPeriod(option)}
          >
            {option}
          </button>
        ))}
      </div>

      {period === "Daily" ? (
        <div className="mt-4">
          <p className="text-[15px] font-semibold text-[var(--text)]">Good for</p>
          <ul className="bullet-list mt-1 space-y-1.5">
            {goodFor.map((item) => (
              <li key={item} className="text-[16px] text-[var(--text)]">{item}</li>
            ))}
          </ul>
          <p className="mt-4 text-[15px] font-semibold text-[var(--text)]">Hold off on</p>
          <ul className="bullet-list mt-1 space-y-1.5">
            {holdOff.map((item) => (
              <li key={item} className="text-[16px] text-[var(--text-soft)]">{item}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {period === "Weekly" || period === "Monthly" ? (
        (() => {
          const d = period === "Weekly" ? weekDriver : monthDriver;
          const theme = d ? DRIVER[d.planet] : null;
          if (!d || !theme) {
            return (
              <p className="mt-4 text-[16px] leading-[1.6] text-[var(--text-soft)]">
                No exact transit to your Sun, Moon or ascendant in this {period.toLowerCase()}. The span is quiet.
              </p>
            );
          }
          return (
            <div className="mt-4">
              <p className="text-[15px] font-semibold text-[var(--text)]">
                Driven by {d.planet} · {d.dates.length} exact {d.dates.length === 1 ? "day" : "days"}
              </p>
              <p className="mt-1 text-[16px] text-[var(--text-soft)]">
                {d.dates.slice(0, 4).map(short).join(", ")}
                {d.dates.length > 4 ? ` and ${d.dates.length - 4} more` : ""}
              </p>
              <p className="mt-4 text-[15px] font-semibold text-[var(--text)]">Good for</p>
              <p className="mt-1 text-[16px] text-[var(--text)]">{theme.good}</p>
              <p className="mt-4 text-[15px] font-semibold text-[var(--text)]">Hold off on</p>
              <p className="mt-1 text-[16px] text-[var(--text-soft)]">{theme.hold}</p>
            </div>
          );
        })()
      ) : null}

      {period === "Yearly" ? (
        yearLord && year ? (
          <div className="mt-4">
            <p className="text-[15px] font-semibold text-[var(--text)]">Year lord: {yearLord.planet}</p>
            <p className="mt-1 text-[16px] leading-[1.6] text-[var(--text-soft)]">{yearLord.rule}</p>
            <p className="mt-4 text-[15px] font-semibold text-[var(--text)]">Good for</p>
            <p className="mt-1 text-[16px] text-[var(--text)]">{year.good}</p>
            <p className="mt-4 text-[15px] font-semibold text-[var(--text)]">Hold off on</p>
            <p className="mt-1 text-[16px] text-[var(--text-soft)]">{year.hold}</p>
          </div>
        ) : (
          <p className="mt-4 text-[16px] leading-[1.6] text-[var(--text-soft)]">
            A year needs a birth time, because the year lord comes from the return chart.
          </p>
        )
      ) : null}
    </section>
  );
}
