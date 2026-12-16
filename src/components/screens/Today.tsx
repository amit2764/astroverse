"use client";

import React, { useEffect, useState } from "react";
import { fetchInsight, prefetchToday } from "@/lib/insight-cache";
import { writeDayCache } from "@/lib/day-cache";
import type { DaySnapshot, AheadDay, MoonSignDay } from "@/lib/astrology/daily";
import type { Panchang } from "@/lib/astrology/panchang";
import { Horoscope } from "@/components/screens/Horoscope";
import { ShouldI } from "@/components/screens/ShouldI";
import type { Decision } from "@/lib/astrology/decisions";
import { MuhurtaCard } from "./Muhurta";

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
  moonSigns: MoonSignDay[];
  week: AheadDay[];
  month: AheadDay[];
  varshaphal?: { yearLord: { planet: string; rule: string } | null };
  decisions?: Decision[];
}

export function Today({
  birth,
  period = "Daily",
  onKundli,
}: {
  birth: BirthPayload | null;
  period?: "Daily" | "Weekly" | "Monthly" | "Yearly";
  onKundli: () => void;
}) {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [panchang, setPanchang] = useState<Panchang | null>(null);

  useEffect(() => {
    if (!birth) return;
    let live = true;
    (async () => {
      try {
        const json = await fetchInsight<Payload>(birth, "today");
        if (live) setData(json);
        writeDayCache(
          { date: birth.birthDate, time: birth.birthTime, place: { latitude: birth.latitude, longitude: birth.longitude } },
          json
        );
      } catch (err) {
        if (live) setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    })();
    return () => {
      live = false;
    };
  }, [birth]);

  useEffect(() => {
    if (!birth) return;
    let live = true;
    (async () => {
      try {
        const day = new Date().toISOString().slice(0, 10);
        const res = await fetch(`/day/${day}.json`);
        if (res.ok) {
          const json = (await res.json()) as { panchang: Panchang };
          if (live) setPanchang(json.panchang);
        } else {
          const json = await fetchInsight<{ panchang: Panchang }>(birth, "panchang");
          if (live) setPanchang(json.panchang);
        }
      } catch {
        // The day's own reading still stands without the panchang card.
      }
    })();
    return () => {
      live = false;
    };
  }, [birth]);

  if (!birth) {
    return (
      <div className="screen px-6">
        <p className="mt-6 t-body text-[var(--muted)]">
          Add your birth details first, then today&apos;s sky can be read against your chart.
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="screen px-6">
        <div className="banner banner-error mt-4">{error}</div>
      </div>
    );
  }

  if (!data) {
    // The screen is drawn first and the reading lands inside it: the period
    // boxes and the shape of the page are there from the first paint, and no
    // full screen loader ever covers the app.
    return (
      <div className="screen px-6">
        <header className="mb-4">
          <div className="skeleton h-[26px] w-3/4 rounded-[6px]" aria-hidden />
          <div className="skeleton mt-3 h-[14px] w-full rounded-[4px]" aria-hidden />
          <div className="skeleton mt-2 h-[14px] w-5/6 rounded-[4px]" aria-hidden />
        </header>
        <p className="t-secondary text-[var(--muted)]">Reading today&apos;s sky for you.</p>
      </div>
    );
  }

  const { today, week, month } = data;
  const monthHits = month.filter((d) => d.hits.length > 0);

  return (
    <div className="screen px-6">
      <header className="mb-4">
        <h1 className="serif t-headline leading-[1.12]">{today.headline}</h1>
        <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">{today.summary}</p>
      </header>

      <Horoscope
        initialPeriod={period}
        goodFor={today.goodFor}
        holdOff={today.holdOff}
        week={week}
        month={month}
        yearLord={data.varshaphal?.yearLord ?? null}
      />

      {data.decisions?.length ? <ShouldI decisions={data.decisions} /> : null}

      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-3">Your sky today, planet by planet</p>
        <ul>
          {today.planets.map((p) => (
            <li key={p.planet} className="border-t border-[var(--border)] py-3 first:border-0 first:pt-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className="t-body font-semibold text-[var(--text)]">{p.planet}</span>
                <span className="t-secondary text-[var(--muted)]">
                  {p.sign} {p.degree}°{p.house ? ` · ${p.house}H` : ""}
                  {p.retrograde ? " · retrograde" : ""}
                </span>
              </div>
              <p className="mt-0.5 t-secondary leading-[1.5] text-[var(--text-soft)]">
                {p.nakshatra} pada {p.pada}
                {p.aspect ? ` · ${p.aspect}` : " · no tight aspect to your chart"}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-2">The next seven days</p>
        <ul className="space-y-2">
          {week.slice(1).map((d) => (
            <li key={d.date} className="flex gap-2.5">
              <span className="w-9 shrink-0 t-secondary font-semibold text-[var(--muted)]">{d.weekday}</span>
              <span className="min-w-0">
                <span className="block t-secondary text-[var(--text-soft)]">
                  {d.tithi} · {d.nakshatra}
                </span>
                {d.hits.length ? (
                  <span className="mt-0.5 block t-secondary leading-[1.5] text-[var(--accent)]">
                    {d.hits.join(" · ")}
                  </span>
                ) : (
                  <span className="mt-0.5 block t-secondary text-[var(--muted)]">quiet day</span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-2">The next thirty days, when it moves</p>
        {monthHits.length ? (
          <ul className="space-y-2">
            {monthHits.map((d) => (
              <li key={d.date} className="flex gap-2.5">
                <span className="w-14 shrink-0 t-secondary font-semibold text-[var(--muted)]">
                  {d.date.slice(5)}
                </span>
                <span className="min-w-0 t-secondary leading-[1.5] text-[var(--text-soft)]">
                  {d.hits.join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="t-secondary text-[var(--muted)]">
            No tight transit to your Sun, Moon or ascendant in the next thirty days.
          </p>
        )}
      </section>

      <button
        type="button"
        className="mt-7 flex w-full items-center justify-between border-t border-[var(--border)] pt-5 text-left"
        onClick={onKundli}
      >
        <span className="t-body font-semibold">Your full kundli</span>
        <span className="t-body shrink-0 text-[var(--muted)]">→</span>
      </button>


      {panchang ? (
        <section className="mt-7 border-t border-[var(--border)] pt-6">
          <p className="eyebrow mb-2">Panchang</p>
          <div className="space-y-1.5 t-secondary leading-[1.62] text-[var(--text-soft)]">
            <p><span className="font-semibold text-[var(--text)]">Tithi</span> · {panchang.tithi.paksha} {panchang.tithi.name} ({panchang.tithi.percent}% through)</p>
            <p><span className="font-semibold text-[var(--text)]">Nakshatra</span> · {panchang.nakshatra.name}, pada {panchang.nakshatra.pada}</p>
            <p><span className="font-semibold text-[var(--text)]">Yoga</span> · {panchang.yoga.name}</p>
            <p><span className="font-semibold text-[var(--text)]">Karana</span> · {panchang.karana.name}</p>
            <p>
              <span className="font-semibold text-[var(--text)]">Sunrise and sunset</span> · {panchang.sunrise ?? "no sunrise"} to {panchang.sunset ?? "no sunset"}
              {panchang.daylightMinutes ? ` · ${Math.floor(panchang.daylightMinutes / 60)}h ${panchang.daylightMinutes % 60}m of daylight` : ""}
            </p>
          </div>
          <div className="mt-3 space-y-2">
            {[panchang.rahuKaal, panchang.gulikaKaal, panchang.abhijit].filter(Boolean).map((w) => (
              <div key={w!.name} className="flex items-baseline justify-between gap-3 border-t border-[var(--border)] pt-2 t-secondary">
                <span className="font-semibold text-[var(--text)]">{w!.name}</span>
                <span className="text-[var(--muted)]">{w!.start} to {w!.end}</span>
              </div>
            ))}
          </div>
          <p className="eyebrow mb-1 mt-3">Choghadiya, the eight parts of the day</p>
          <div className="flex flex-wrap gap-1.5">
            {panchang.choghadiya.map((c) => (
              <span key={`${c.name}-${c.start}`} className="chip" style={c.good ? { borderColor: "var(--success)", color: "var(--success)" } : undefined}>
                {c.name} {c.start}
              </span>
            ))}
          </div>
          {panchang.hora.length ? (
            <div className="mt-3">
              <p className="eyebrow mb-1">Hora · the planetary hours</p>
              <p className="t-secondary leading-[1.5] text-[var(--text-soft)]">
                {(() => {
                  const now = new Date();
                  const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
                  const at = panchang.hora.find((h) => h.start <= hhmm && hhmm < h.end);
                  return at
                    ? `Now: the ${at.lord} hora, until ${at.end}.`
                    : "The horas for this day are listed below.";
                })()}
              </p>
              <details className="mt-1.5">
                <summary className="cursor-pointer t-secondary font-semibold text-[var(--text-soft)]">
                  All 24 hours, sunrise to sunrise
                </summary>
                <ul className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1">
                  {panchang.hora.map((h) => (
                    <li key={`${h.lord}-${h.start}`} className="flex items-baseline justify-between gap-1 t-secondary">
                      <span className="text-[var(--text-soft)]">{h.lord}</span>
                      <span className="text-[var(--muted)]">{h.start}</span>
                    </li>
                  ))}
                </ul>
              </details>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-1">Today for each Moon sign</p>
        <details className="mt-2">
          <summary className="cursor-pointer t-secondary font-semibold text-[var(--text-soft)]">
            All twelve signs
          </summary>
          <ul className="mt-2 space-y-3">
            {data.moonSigns.map((m) => (
              <li key={m.sign} className="border-t border-[var(--border)] pt-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="t-body font-semibold text-[var(--text)]">{m.sign}</span>
                  <span className="shrink-0 t-secondary text-[var(--muted)]">
                    Moon in the {m.moonHouse}th · Sun in the {m.sunHouse}th
                  </span>
                </div>
                <p className="mt-1 t-secondary leading-[1.6] text-[var(--text-soft)]">
                  Moon: {m.moonTheme}. Sun: {m.sunTheme}.
                </p>
              </li>
            ))}
          </ul>
        </details>
      </section>

      <MuhurtaCard birth={birth} />

    </div>
  );
}
