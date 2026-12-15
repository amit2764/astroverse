"use client";

import React, { useEffect, useState } from "react";
import type { BirthPayload } from "./Today";
import type { MuhurtaDate, MuhurtaEventResult } from "@/lib/astrology/muhurta";

/** Kept here as a literal so the client bundle does not pull the ephemeris in. */
const BAD_TARAS = new Set(["Vipat", "Pratyari", "Vadha"]);

interface Payload {
  muhurta: {
    events: MuhurtaEventResult[];
    checked: number;
    limits: string[];
    cites: string[];
  };
}

const ordinal = (n: number | null) => {
  if (n === null) return "";
  const suffix = n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th";
  return `${n}${suffix}`;
};

function DateRow({ day }: { day: MuhurtaDate }) {
  const weak = day.tara ? BAD_TARAS.has(day.tara) : false;
  return (
    <div className="border-t border-[var(--border)] pt-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[16px] font-semibold text-[var(--text)]">
          {day.weekday} {day.date}
        </span>
        <span className="shrink-0 text-[14.5px] text-[var(--muted)]">
          {day.window ? `${day.window.name} ${day.window.start} to ${day.window.end}` : "no clean window"}
        </span>
      </div>
      <p className="mt-0.5 text-[14.5px] leading-[1.5] text-[var(--text-soft)]">
        {day.tithi} · {day.nakshatra} · {day.yoga} yoga
      </p>
      <p className="text-[14px] leading-[1.5] text-[var(--muted)]">
        Moon in the {ordinal(day.moonFromNatal)} from your Moon
        {day.tara ? ` · ${day.tara} tara${weak ? ", one of the three read as unfit" : ""}` : ""}
      </p>
    </div>
  );
}

export function MuhurtaCard({ birth }: { birth: BirthPayload | null }) {
  const [data, setData] = useState<Payload["muhurta"] | null>(null);
  const [event, setEvent] = useState<string>("marriage");
  const [openWhy, setOpenWhy] = useState(false);

  useEffect(() => {
    if (!birth) return;
    let live = true;
    (async () => {
      try {
        const res = await fetch("/api/insight", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ birth, kind: "muhurta" }),
        });
        const json = await res.json();
        if (res.ok && live) setData(json.muhurta as Payload["muhurta"]);
      } catch {
        // The rest of the day's reading stands without this card.
      }
    })();
    return () => {
      live = false;
    };
  }, [birth]);

  if (!data) return null;
  const picked = data.events.find((e) => e.id === event) ?? data.events[0];

  return (
    <section className="mt-7 border-t border-[var(--border)] pt-6">
      <p className="eyebrow mb-1">Muhurta · dates the rules allow</p>
      <p className="text-[15.5px] leading-[1.62] text-[var(--text-soft)]">
        Pick what the day is for. Each list holds the next dates, up to six months out, where every
        condition the classical lists set for that act holds at once.
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {data.events.map((e) => (
          <button
            key={e.id}
            type="button"
            onClick={() => setEvent(e.id)}
            aria-pressed={picked.id === e.id}
            className={`chip ${picked.id === e.id ? "chip-active" : ""}`}
          >
            {e.label}
          </button>
        ))}
      </div>

      <p className="mt-3 text-[15px] leading-[1.5] text-[var(--muted)]">{picked.blurb}</p>

      <div className="mt-2 space-y-2">
        {picked.dates.length ? (
          picked.dates.map((day) => <DateRow key={day.date} day={day} />)
        ) : (
          <p className="text-[15.5px] leading-[1.62] text-[var(--text-soft)]">
            No date in the next six months passes every condition for this. That is a real answer,
            not a failure: the tradition expects a narrow set, and the filters here are strict on
            purpose.
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={() => setOpenWhy((v) => !v)}
        className="mt-3 flex w-full items-center justify-between border-t border-[var(--border)] pt-2 text-left"
        aria-expanded={openWhy}
      >
        <span className="eyebrow">Why these dates</span>
        <span className="text-[14px] font-semibold text-[var(--muted)]">{openWhy ? "−" : "+"}</span>
      </button>

      {openWhy ? (
        <div className="mt-2 space-y-3">
          <ul className="space-y-1">
            {picked.rules.map((rule) => (
              <li key={rule} className="flex gap-2 text-[14.5px] leading-[1.5] text-[var(--text-soft)]">
                <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
                {rule}
              </li>
            ))}
          </ul>
          <div>
            <p className="eyebrow mb-1">Read from</p>
            <ul className="space-y-1">
              {data.cites.map((cite) => (
                <li key={cite} className="flex gap-2 text-[14.5px] leading-[1.5] text-[var(--muted)]">
                  <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
                  {cite}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="eyebrow mb-1">What this cannot answer</p>
            <ul className="space-y-1">
              {data.limits.map((limit) => (
                <li key={limit} className="text-[14.5px] leading-[1.62] text-[var(--muted)]">
                  · {limit}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-[14px] leading-[1.62] text-[var(--muted)]">
            {data.checked} days were checked. A date that passes every rule is a date the classical
            lists allow, not a promise about what happens on it.
          </p>
        </div>
      ) : null}
    </section>
  );
}
