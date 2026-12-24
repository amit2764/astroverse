"use client";
import { withProof } from "@/lib/pay/proof";
import { appDayIso } from "@/lib/app-day";

import React, { startTransition, useEffect, useState } from "react";
import { Spinner } from "@/components/ui";
import type { Kundli } from "@/lib/astrology/kundli";
import type { BirthPayload } from "./Today";
import { NorthChart } from "@/components/NorthChart";
import { PlanetGlyph } from "@/components/PlanetGlyph";
import { cap } from "@/lib/text";
import { GlanceCardView } from "@/components/GlanceCard";
import type { KundliGlance } from "@/lib/systems/glance";
import { cacheKey, readCached, writeCached } from "@/lib/reading-cache";

/** A locale-aware count with a plain fallback: a WebView without the locale
 *  data must not be able to throw mid-render. */
function fmtCount(n: number) {
  try {
    return n.toLocaleString("en-IN");
  } catch {
    return String(n);
  }
}

export function KundliScreen({
  birth,
  onSetup,
}: {
  birth: BirthPayload | null;
  onSetup: () => void;
}) {
  const [data, setData] = useState<Kundli | null>(null);
  const [glance, setGlance] = useState<KundliGlance | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!birth) return;
    const key = cacheKey(["kundli", birth, new Date().toDateString()]);
    // The kundli is the same chart all day, so a device that has seen it opens the tab
    // without asking the server again.
    const held = readCached<{ kundli: Kundli; glance: KundliGlance | null }>(key);
    if (held) {
      setData(held.kundli);
      setGlance(held.glance);
      return;
    }
    let live = true;
    (async () => {
      try {
        const res = await fetch("/api/insight", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(withProof({ birth, kind: "kundli" })),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Could not build the kundli.");
        if (live) {
          writeCached(key, { kundli: json.kundli as Kundli, glance: (json.glance as KundliGlance) ?? null });
          const kundli = json.kundli as Kundli;
          const glance = (json.glance as KundliGlance) ?? null;
          startTransition(() => {
            setData(kundli);
            setGlance(glance);
          });
        }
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
      <div className="screen px-6">
        <p className="mt-6 t-body text-[var(--muted)]">Add your birth details first.</p>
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
    return (
      <div className="screen flex items-center justify-center px-6">
        <Spinner label="Casting your kundli" />
      </div>
    );
  }

  return (
    <div className="screen kundli-screen px-6">
      <header className="mb-3">
        <h1 className="serif t-headline leading-[1.12]">
          {data.ascendant ? `${data.ascendant.sign} lagna` : "No lagna cast"}
        </h1>
      </header>

      {data.ascendant ? null : (
        <div className="cta-banner mb-4">
          <p className="cta-banner-text">
            Birth time unknown. Add it to unlock your ascendant and the twelve houses.
          </p>
          <button type="button" className="cta-banner-button" onClick={onSetup}>
            Add birth time
          </button>
        </div>
      )}

      {glance ? (
        <section className="mt-4">
          <p className="eyebrow mb-2">At a glance</p>
          <div className="mt-2">
            {glance.strengths.map((card) => (
              <GlanceCardView key={card.title} card={card} />
            ))}
            <GlanceCardView card={glance.phase} />
            {glance.challenges.map((card) => (
              <GlanceCardView key={card.title} card={card} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-3">The nine planets</p>
        <div className="space-y-2">
          {data.planets.map((p) => (
            <div key={p.planet} className="flex gap-3 border-b border-[var(--border)] pb-3 last:border-0 last:pb-0">
              <PlanetGlyph planet={p.planet} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="t-body font-semibold">{p.planet}</span>
                  <span className="t-secondary text-[var(--muted)]">
                    {p.sign} {p.degree}°{p.house ? ` · ${p.house}H` : ""}
                  </span>
                </div>
                <p className="mt-0.5 t-secondary leading-[1.5] text-[var(--text-soft)]">
                  {p.nakshatra} pada {p.pada} · navamsa {p.navamsa}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {p.retrograde ? <span className="pill">Retrograde</span> : null}
                  {p.dignity && p.dignity.toLowerCase() !== "neutral" ? <span className="pill pill-soft">{p.dignity}</span> : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {data.houses.length ? (
        <section className="mt-7 border-t border-[var(--border)] pt-6">
          <p className="eyebrow mb-3">The chart, in the North Indian layout</p>
          <NorthChart houses={data.houses} planets={data.planets} ascendant={data.ascendant?.sign ?? null} />
          <p className="mt-1 t-meta leading-[1.5] text-[var(--muted)]">
            House 1 is the top-centre diamond and the rest run anticlockwise. Su Sun, Mo Moon, Ma Mars, Me
            Mercury, Ju Jupiter, Ve Venus, Sa Saturn, Ra Rahu, Ke Ketu.
          </p>
        </section>
      ) : null}

      {data.houses.length ? (
        <section className="mt-7 border-t border-[var(--border)] pt-6">
          <p className="eyebrow mb-3">The twelve houses</p>
          <div className="grid grid-cols-2 gap-2">
            {data.houses.map((h) => (
              <div key={h.house} className="rounded-[12px] border border-[var(--border)] p-2.5">
                <p className="t-meta font-semibold text-[var(--muted)]">
                  House {h.house} · {h.sign}
                </p>
                <p className="mt-0.5 t-secondary leading-[1.5] text-[var(--text-soft)]">
                  {h.occupants.length ? h.occupants.join(", ") : "empty"}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-1">Planet strength (partial, 3 of 6 shadbala parts)</p>
        <ul className="space-y-2">
          {data.strength.map((s) => (
            <li key={s.planet}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="t-body font-semibold">{s.planet}</span>
                <span className="t-secondary text-[var(--text-soft)]">{s.total} / {s.max}</span>
              </div>
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${Math.round((s.total / s.max) * 100)}%` }} />
              </div>
              <p className="mt-1 t-secondary leading-[1.5] text-[var(--muted)]">
                natural {s.naisargika} · exaltation {s.uchcha}{s.dig !== null ? ` · directional ${s.dig}` : " · directional not computed (no houses)"}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-7 border-t border-[var(--border)] pt-6 space-y-3">
        <p className="eyebrow">Divisional charts</p>
        {data.vargas.map((v) => (
          <div key={v.code} className="border-t border-[var(--border)] pt-4 first:border-0 first:pt-0">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="serif t-body leading-tight">{v.name} ({v.code})</h2>
              <span className="chip shrink-0">{v.lagna ? `lagna ${v.lagna}` : "no lagna"}</span>
            </div>
            <p className="mt-1 t-secondary leading-[1.62] text-[var(--text-soft)]">Read for {v.about}.</p>
            <p className="mt-1.5 t-secondary leading-[1.62] text-[var(--text)]">
              {v.planets.map((p) => `${p.planet} ${p.sign}`).join(" · ")}
            </p>
            <p className="mt-1.5 t-secondary leading-[1.62] text-[var(--muted)]">Rule: {v.rule}</p>
          </div>
        ))}
      </section>

      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <SadeSatiPanel data={data.sadeSati} />
      </section>

      {data.varshaphal ? (
        <section className="mt-7 border-t border-[var(--border)] pt-6">
          <p className="eyebrow mb-1">Varshaphal · the year chart</p>
          <p className="t-secondary leading-[1.62] text-[var(--text-soft)]">
            Year {data.varshaphal.years}, from {data.varshaphal.returnAt.slice(0, 10)}
            {data.varshaphal.nextReturnAt ? ` to ${data.varshaphal.nextReturnAt.slice(0, 10)}` : ""}. Cast for
            the moment the Sun returned to its longitude at your birth, at {data.varshaphal.place}.
          </p>
          <div className="mt-2 space-y-2">
            <div className="border-t border-[var(--border)] pt-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="t-body font-semibold text-[var(--text)]">Year lagna</span>
                <span className="shrink-0 t-secondary text-[var(--muted)]">
                  {data.varshaphal.lagna ? `${data.varshaphal.lagna.sign}${data.varshaphal.lagna.degree !== null ? ` ${data.varshaphal.lagna.degree}°` : ""}` : "not cast"}
                </span>
              </div>
            </div>
            {data.varshaphal.muntha ? (
              <div className="border-t border-[var(--border)] pt-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="t-body font-semibold text-[var(--text)]">Muntha</span>
                  <span className="shrink-0 t-secondary text-[var(--muted)]">
                    {data.varshaphal.muntha.sign}{data.varshaphal.muntha.house ? ` · ${data.varshaphal.muntha.house}th from the year lagna` : ""}
                  </span>
                </div>
                <p className="mt-0.5 t-secondary leading-[1.5] text-[var(--text-soft)]">
                  {data.varshaphal.muntha.house ? `The year's weight sits on ${data.varshaphal.muntha.theme}.` : ""}
                  {" "}Your natal lagna {data.varshaphal.natalLagna} advances one sign per completed year, so at year {data.varshaphal.years} it is in {data.varshaphal.muntha.sign}.
                </p>
              </div>
            ) : null}
            {data.varshaphal.yearLord ? (
              <div className="border-t border-[var(--border)] pt-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="t-body font-semibold text-[var(--text)]">Year lord</span>
                  <span className="shrink-0 t-secondary text-[var(--muted)]">{data.varshaphal.yearLord.planet}</span>
                </div>
                <p className="mt-0.5 t-secondary leading-[1.5] text-[var(--text-soft)]">
                  Rule: {data.varshaphal.yearLord.rule}
                </p>
              </div>
            ) : null}
            <div className="border-t border-[var(--border)] pt-2">
              <p className="t-secondary leading-[1.75] text-[var(--text-soft)]">
                {data.varshaphal.planets.map((p) => `${p.planet} ${p.sign}${p.house ? ` (${p.house})` : ""}`).join(" · ")}
              </p>
            </div>
          </div>
                  </section>
      ) : null}

      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-1">Remedies · what the chart marks, and what the texts give for it</p>
        {data.remedies.items.length ? (
          <div className="space-y-2">
            {data.remedies.items.map((r) => (
              <div key={r.planet} className="rounded-[12px] border border-[var(--border)] p-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="t-body font-semibold text-[var(--text)]">{r.planet}</span>
                  <span className="shrink-0 t-secondary text-[var(--muted)]">{r.day}</span>
                </div>
                {r.why.map((w) => (
                  <p key={w} className="mt-1 t-secondary leading-[1.5] text-[var(--text-soft)]">· {cap(w)}</p>
                ))}
                <p className="mt-1.5 t-secondary text-[var(--text)]">{r.mantra}</p>
                <p className="t-secondary leading-[1.5] text-[var(--muted)]">
                  {fmtCount(r.japa)} repetitions, counted in cycles of 108 · charity: {r.charity} · deity: {r.deity}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="t-secondary leading-[1.62] text-[var(--text-soft)]">
            No planet in this chart carries one of the strain marks checked here, and no dosha or
            Sade Sati window is present, so there is nothing for this card to prescribe.
          </p>
        )}
              </section>

      <section className="mt-7 border-t border-[var(--border)] pt-6 space-y-4">
        <p className="eyebrow">Doshas, with the condition checked</p>
        {data.doshas.map((d) => (
          <div key={d.name} className="border-t border-[var(--border)] pt-4 first:border-0 first:pt-0">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="serif t-body leading-tight">{d.name}</h2>
              <span className={`dosha-pill ${d.present ? "is-present" : "is-clear"}`}>
                {d.present ? (
                  <span className="dosha-dot" aria-hidden />
                ) : (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="m4 12.5 5 5L20 6.5" />
                  </svg>
                )}
                {d.present ? "Present" : "Not Present"}
              </span>
            </div>
            <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">{d.detail}</p>
            <p className="mt-2 t-secondary leading-[1.6] rule-line">Rule: {d.rule}</p>
          </div>
        ))}
      </section>

      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-3">What this was computed from</p>
        <ul className="space-y-1.5">
          {data.cites.map((cite) => (
            <li key={cite} className="flex gap-2 t-secondary leading-[1.5] text-[var(--muted)]">
              <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
              {cite}
            </li>
          ))}
        </ul>
      </section>

      <section className="banner mt-3">
        <Notes notes={data.limits} />
      </section>
    </div>
  );
}

/** The calculation notes: the first one always visible, the rest behind a
 *  chevron. The section used to be a full screen of bullets. */
function Notes({ notes }: { notes: string[] }) {
  const [open, setOpen] = useState(false);
  if (!notes.length) return null;
  return (
    <div className="notes-card">
      <button type="button" className="notes-summary" aria-expanded={open} onClick={() => setOpen((was) => !was)}>
        <span>Transparency &amp; Calculation Notes ({notes.length})</span>
        <svg
          className="notes-chev"
          data-open={open}
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <p className="notes-lead">{notes[0]}</p>
      {open ? (
        <ul className="notes-list">
          {notes.slice(1).map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Saturn's three passes around the Moon, as three steps with the one running
 *  now lit. The dates are Saturn's own, walked sign by sign, not a table. */
function SadeSatiPanel({ data }: { data: Kundli["sadeSati"] }) {
  const monthYear = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
  const today = appDayIso();
  // The engine records one window per Saturn sign. Sade Sati is the run of
  // three of them, rising then peak then setting, so the card gathers the three
  // consecutive phases that hold today, or the next three that will.
  const phases = data.periods.flatMap((period) => period.phases);
  let from = phases.findIndex((ph) => ph.start <= today && ph.end >= today);
  if (from < 0) from = phases.findIndex((ph) => ph.start > today);
  const window: Array<{ sign: string; phase: string; start: string; end: string }> = [];
  const seen = new Set<string>();
  for (let k = from; k >= 0 && k < phases.length && seen.size < 3; k += 1) {
    const ph = phases[k];
    const last = window[window.length - 1];
    // Saturn steps back over a sign boundary and returns, which records the
    // same phase twice. One step, from the first entry to the last.
    if (last && last.phase === ph.phase) last.end = ph.end;
    else window.push({ ...ph });
    seen.add(ph.phase);
  }
  const runningNow = phases.some((ph) => ph.start <= today && ph.end >= today);
  const span = window.length ? { start: window[0].start, end: window[window.length - 1].end } : null;
  return (
    <div className="sati-card">
      <div className="sati-head">
        <p className="sati-title">Sade Sati</p>
        {span ? (
          <span className={`badge ${runningNow ? "badge-hold" : "badge-neutral"}`}>
            {runningNow ? "Running now" : "Next"}: {monthYear(span.start)} to {monthYear(span.end)}
          </span>
        ) : null}
      </div>
      <p className="sati-sub">
        Saturn crossing the three signs around your Moon: {data.signs.join(", ")}. Your Moon is in {data.moonSign}.
      </p>
      {window.length ? (
        <ol className="sati-steps">
          {window.map((ph) => {
            const current = ph.start <= today && ph.end >= today;
            return (
              <li key={`${ph.phase}-${ph.start}`} className="sati-step" data-current={current}>
                <span className="sati-dot" aria-hidden />
                <span className="sati-step-body">
                  <span className="sati-step-name">
                    {ph.phase === "rising" ? "Rising" : ph.phase === "peak" ? "Peak" : "Setting"} · Saturn in {ph.sign}
                  </span>
                  <span className="sati-step-date">
                    {monthYear(ph.start)} to {monthYear(ph.end)}
                  </span>
                </span>
                {current ? <span className="sati-now">Now</span> : null}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="sati-sub">No further period in the next eighty years.</p>
      )}
      <p className="sati-note">
        A classical marker, not a forecast: it marks a stretch of discipline, not misfortune.
      </p>
    </div>
  );
}

