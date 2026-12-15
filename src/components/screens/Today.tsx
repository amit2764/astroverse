"use client";

import React, { useEffect, useState } from "react";
import { Spinner } from "@/components/ui";
import type { DaySnapshot, AheadDay } from "@/lib/astrology/daily";

export interface BirthPayload {
  name?: string | null;
  birthDate: string;
  birthTime: string | null;
  birthTimeUnknown: boolean;
  latitude: number;
  longitude: number;
  timeZone: string;
}

interface Payload {
  today: DaySnapshot;
  week: AheadDay[];
  month: AheadDay[];
}

export function Today({ birth, onKundli }: { birth: BirthPayload | null; onKundli: () => void }) {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!birth) return;
    let live = true;
    (async () => {
      try {
        const res = await fetch("/api/insight", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ birth, kind: "today" }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Could not build today's sky.");
        if (live) setData(json as Payload);
      } catch (err) {
        if (live) setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    })();
    return () => {
      live = false;
    };
  }, [birth]);

  if (!birth) {
    return (
      <div className="screen px-5">
        <p className="mt-6 text-[13.5px] text-[var(--muted)]">
          Add your birth details first, then today&apos;s sky can be read against your chart.
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="screen px-5">
        <div className="banner banner-error mt-4">{error}</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="screen flex items-center justify-center px-5">
        <Spinner label="Reading today's sky" />
      </div>
    );
  }

  const { today, week, month } = data;
  const monthHits = month.filter((d) => d.hits.length > 0);

  return (
    <div className="screen px-5">
      <header className="mb-4">
        <p className="eyebrow">Today · {today.date}</p>
        <h1 className="serif mt-1 text-[27px] leading-[1.12]">{today.headline}</h1>
        <p className="mt-2 rounded-[14px] bg-[var(--surface-2)] px-3 py-2 text-[12.5px] font-semibold leading-snug text-[var(--text)]">
          In one line: good for {today.goodFor[0]}; skip {today.holdOff[0]}.
        </p>
        <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--text-soft)]">{today.summary}</p>
      </header>

      <div className="grid grid-cols-2 gap-2">
        <section className="card p-3.5">
          <p className="eyebrow mb-1.5">Good for</p>
          <ul className="space-y-1">
            {today.goodFor.map((item) => (
              <li key={item} className="text-[11.5px] leading-snug text-[var(--text-soft)]">
                · {item}
              </li>
            ))}
          </ul>
        </section>
        <section className="card-flat p-3.5">
          <p className="eyebrow mb-1.5">Hold off on</p>
          <ul className="space-y-1">
            {today.holdOff.map((item) => (
              <li key={item} className="text-[11.5px] leading-snug text-[var(--text-soft)]">
                · {item}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card mt-3 p-4">
        <p className="eyebrow mb-2">Your sky today, planet by planet</p>
        <ul className="divide-y divide-[var(--border)]">
          {today.planets.map((p) => (
            <li key={p.planet} className="py-2 first:pt-0 last:pb-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[13px] font-semibold">{p.planet}</span>
                <span className="text-[11.5px] text-[var(--muted)]">
                  {p.sign} {p.degree}°{p.house ? ` · ${p.house}H` : ""}
                  {p.retrograde ? " · R" : ""}
                </span>
              </div>
              <p className="mt-0.5 text-[11.5px] leading-snug text-[var(--text-soft)]">
                {p.nakshatra} pada {p.pada}
                {p.aspect ? ` · ${p.aspect}` : " · no tight aspect to your chart"}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="card mt-3 p-4">
        <p className="eyebrow mb-2">The next seven days</p>
        <ul className="space-y-2">
          {week.slice(1).map((d) => (
            <li key={d.date} className="flex gap-2.5">
              <span className="w-9 shrink-0 text-[11px] font-semibold text-[var(--muted)]">{d.weekday}</span>
              <span className="min-w-0">
                <span className="block text-[12px] text-[var(--text-soft)]">
                  {d.tithi} · {d.nakshatra}
                </span>
                {d.hits.length ? (
                  <span className="mt-0.5 block text-[11.5px] leading-snug text-[var(--accent)]">
                    {d.hits.join(" · ")}
                  </span>
                ) : (
                  <span className="mt-0.5 block text-[11px] text-[var(--muted)]">quiet day</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card mt-3 p-4">
        <p className="eyebrow mb-2">The next thirty days, when it moves</p>
        {monthHits.length ? (
          <ul className="space-y-2">
            {monthHits.map((d) => (
              <li key={d.date} className="flex gap-2.5">
                <span className="w-14 shrink-0 text-[11px] font-semibold text-[var(--muted)]">
                  {d.date.slice(5)}
                </span>
                <span className="min-w-0 text-[11.5px] leading-snug text-[var(--text-soft)]">
                  {d.hits.join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[12px] text-[var(--muted)]">
            No tight transit to your Sun, Moon or ascendant in the next thirty days.
          </p>
        )}
      </section>

      <button
        type="button"
        className="card-flat mt-3 flex w-full items-center justify-between p-4 text-left"
        onClick={onKundli}
      >
        <span>
          <span className="block text-[13.5px] font-semibold">Your full kundli</span>
          <span className="mt-0.5 block text-[11.5px] text-[var(--muted)]">
            Nine planets, twelve houses, navamsa and the doshas that can be checked.
          </span>
        </span>
        <span className="shrink-0 text-[var(--muted)]">→</span>
      </button>

      <section className="card-flat mt-3 p-4">
        <p className="eyebrow mb-2">What this was read from</p>
        <ul className="space-y-1.5">
          {today.cites.map((cite) => (
            <li key={cite} className="flex gap-2 text-[11.5px] leading-snug text-[var(--muted)]">
              <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
              {cite}
            </li>
          ))}
        </ul>
      </section>

      <section className="banner mt-3">
        <p className="eyebrow mb-1">What this cannot answer</p>
        <ul className="space-y-1">
          {today.limits.map((limit) => (
            <li key={limit} className="text-[12px] leading-relaxed">
              · {limit}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
