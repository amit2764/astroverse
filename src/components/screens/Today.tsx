"use client";

import React, { useEffect, useState } from "react";
import { Spinner } from "@/components/ui";
import type { DaySnapshot, AheadDay, MoonSignDay } from "@/lib/astrology/daily";
import type { Panchang } from "@/lib/astrology/panchang";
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
}

export function Today({ birth, onKundli }: { birth: BirthPayload | null; onKundli: () => void }) {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [panchang, setPanchang] = useState<Panchang | null>(null);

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

  useEffect(() => {
    if (!birth) return;
    let live = true;
    (async () => {
      try {
        const res = await fetch("/api/insight", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ birth, kind: "panchang" }),
        });
        const json = await res.json();
        if (res.ok && live) setPanchang(json.panchang as Panchang);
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
      <div className="screen px-5">
        <p className="mt-6 text-[17px] text-[var(--muted)]">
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
        <h1 className="serif mt-1 text-[28px] leading-[1.12]">{today.headline}</h1>
        <p className="mt-2 rounded-[14px] bg-[var(--surface-2)] px-3 py-2 text-[15.5px] font-semibold leading-[1.5] text-[var(--text)]">
          In one line: good for {today.goodFor[0]}; skip {today.holdOff[0]}.
        </p>
        <p className="mt-2 text-[17px] leading-[1.62] text-[var(--text-soft)]">{today.summary}</p>
      </header>

      <section className="mt-6 border-t border-[var(--border)] pt-5">
        <p className="eyebrow mb-2">Good for</p>
        <ul className="bullet-list space-y-2">
          {today.goodFor.map((item) => (
            <li key={item} className="text-[var(--text)]">
              {item}
            </li>
          ))}
        </ul>
        <p className="eyebrow mb-2 mt-5 border-t border-[var(--border)] pt-4">Hold off on</p>
        <ul className="bullet-list space-y-2">
          {today.holdOff.map((item) => (
            <li key={item} className="text-[var(--text-soft)]">
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-3">Your sky today, planet by planet</p>
        <ul>
          {today.planets.map((p) => (
            <li key={p.planet} className="border-t border-[var(--border)] py-3 first:border-0 first:pt-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[17px] font-semibold text-[var(--text)]">{p.planet}</span>
                <span className="text-[15px] text-[var(--muted)]">
                  {p.sign} {p.degree}°{p.house ? ` · ${p.house}H` : ""}
                  {p.retrograde ? " · retrograde" : ""}
                </span>
              </div>
              <p className="mt-0.5 text-[14.5px] leading-[1.5] text-[var(--text-soft)]">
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
              <span className="w-9 shrink-0 text-[14px] font-semibold text-[var(--muted)]">{d.weekday}</span>
              <span className="min-w-0">
                <span className="block text-[15px] text-[var(--text-soft)]">
                  {d.tithi} · {d.nakshatra}
                </span>
                {d.hits.length ? (
                  <span className="mt-0.5 block text-[14.5px] leading-[1.5] text-[var(--accent)]">
                    {d.hits.join(" · ")}
                  </span>
                ) : (
                  <span className="mt-0.5 block text-[14px] text-[var(--muted)]">quiet day</span>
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
                <span className="w-14 shrink-0 text-[14px] font-semibold text-[var(--muted)]">
                  {d.date.slice(5)}
                </span>
                <span className="min-w-0 text-[14.5px] leading-[1.5] text-[var(--text-soft)]">
                  {d.hits.join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[15px] text-[var(--muted)]">
            No tight transit to your Sun, Moon or ascendant in the next thirty days.
          </p>
        )}
      </section>

      <button
        type="button"
        className="mt-7 flex w-full items-center justify-between border-t border-[var(--border)] pt-5 text-left"
        onClick={onKundli}
      >
        <span>
          <span className="block text-[17px] font-semibold">Your full kundli</span>
          <span className="mt-0.5 block text-[14.5px] text-[var(--muted)]">
            Nine planets, twelve houses, navamsa and the doshas that can be checked.
          </span>
        </span>
        <span className="shrink-0 text-[var(--muted)]">→</span>
      </button>

      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-2">What this was read from</p>
        <ul className="space-y-1.5">
          {today.cites.map((cite) => (
            <li key={cite} className="flex gap-2 text-[14.5px] leading-[1.5] text-[var(--muted)]">
              <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
              {cite}
            </li>
          ))}
        </ul>
      </section>


      {panchang ? (
        <section className="mt-7 border-t border-[var(--border)] pt-6">
          <p className="eyebrow mb-2">Panchang · {panchang.weekday} {panchang.date}</p>
          <div className="space-y-1.5 text-[15.5px] leading-[1.62] text-[var(--text-soft)]">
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
              <div key={w!.name} className="flex items-baseline justify-between gap-3 border-t border-[var(--border)] pt-2 text-[15px]">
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
              <p className="text-[15px] leading-[1.5] text-[var(--text-soft)]">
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
                <summary className="cursor-pointer text-[14.5px] font-semibold text-[var(--text-soft)]">
                  All 24 hours, sunrise to sunrise
                </summary>
                <ul className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1">
                  {panchang.hora.map((h) => (
                    <li key={`${h.lord}-${h.start}`} className="flex items-baseline justify-between gap-1 text-[14.5px]">
                      <span className="text-[var(--text-soft)]">{h.lord}</span>
                      <span className="text-[var(--muted)]">{h.start}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[14px] leading-[1.62] text-[var(--muted)]">
                  Each day starts on its own lord and then follows the fixed sequence Sun, Venus,
                  Mercury, Moon, Saturn, Jupiter, Mars, twelve hours of daylight and twelve of night.
                  The horas are equal parts of sunrise-to-sunset and sunset-to-sunrise, so their
                  lengths change with the season and the city.
                </p>
              </details>
            </div>
          ) : null}
          <p className="mt-3 text-[14px] leading-[1.62] text-[var(--muted)]">
            Tithi, nakshatra, yoga and karana are read at local noon. Rahu Kaal, Gulika and Abhijit
            divide the daylight into eight, eight and fifteen equal parts, so they are exact for this
            place on this date and change with the city. Char, Labh, Amrit and Shubh are the good
            parts of the day; Udveg, Rog and Kaal are the ones the tradition avoids. None of this is
            an instruction: it is the classical division of the day, shown so you can see it.
          </p>
        </section>
      ) : null}

      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-1">Today for each Moon sign</p>
        <p className="text-[15.5px] leading-[1.62] text-[var(--text-soft)]">
          The Moon is the fastest thing in the sky, so the day reads differently from each sign.
          These are the same two facts read twelve times: which house the Moon and the Sun occupy
          counted from that sign. Nothing here is written per sign by hand.
        </p>
        <details className="mt-2">
          <summary className="cursor-pointer text-[14.5px] font-semibold text-[var(--text-soft)]">
            All twelve signs
          </summary>
          <ul className="mt-2 space-y-3">
            {data.moonSigns.map((m) => (
              <li key={m.sign} className="border-t border-[var(--border)] pt-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[16px] font-semibold text-[var(--text)]">{m.sign}</span>
                  <span className="shrink-0 text-[14px] text-[var(--muted)]">
                    Moon in the {m.moonHouse}th · Sun in the {m.sunHouse}th
                  </span>
                </div>
                <p className="mt-1 text-[15px] leading-[1.6] text-[var(--text-soft)]">
                  Moon: {m.moonTheme}. Sun: {m.sunTheme}.
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[14px] leading-[1.62] text-[var(--muted)]">
            A daily horoscope in the papers is written per sign, one paragraph each. This is the
            computed half of that: the house the Moon and the Sun stand in from your Moon sign, and
            the theme the tradition gives that house. It does not add advice, and it does not know
            the rest of your chart, so it reads the transit alone.
          </p>
        </details>
      </section>

      <MuhurtaCard birth={birth} />

      <section className="banner mt-3">
        <p className="eyebrow mb-1">What this cannot answer</p>
        <ul className="space-y-1">
          {today.limits.map((limit) => (
            <li key={limit} className="text-[15px] leading-[1.62]">
              · {limit}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
