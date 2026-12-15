"use client";

import React, { useEffect, useState } from "react";
import { useApp, useTelegramState } from "@/lib/hooks";
import { loadReading } from "@/lib/store";
import { Banner, EmptyState, ErrorState, SectionTitle, SkeletonBlock, Stat } from "@/components/ui";
import type { MoonPhaseInfo } from "@/lib/astrology/moon";

export type TabId = "today" | "chart" | "tarot" | "match" | "ask";

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 5) return "Still awake";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 21) return "Good evening";
  return "Good night";
}

export function Today({
  onNavigate,
  onSetup,
}: {
  onNavigate: (tab: TabId) => void;
  onSetup: () => void;
}) {
  const app = useApp();
  const tg = useTelegramState();
  const [moon, setMoon] = useState<MoonPhaseInfo | null>(null);
  const [moonError, setMoonError] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/moon")
      .then((res) => res.json())
      .then((data: { phase?: MoonPhaseInfo }) => {
        if (!alive) return;
        if (data.phase) setMoon(data.phase);
        else setMoonError(true);
      })
      .catch(() => {
        if (alive) setMoonError(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const chart = app.chart;
  const reading = app.reading;
  const name = tg.user?.first_name?.trim();

  if (!chart) {
    return (
      <div className="screen px-5">
        <header className="mb-5">
          <p className="eyebrow">{tg.todayIso || "Today"}</p>
          <h1 className="serif mt-1 text-[30px] leading-tight">
            {name ? `${greeting()}, ${name}.` : `${greeting()}.`}
          </h1>
        </header>
        {app.chartStatus === "loading" ? (
          <div className="space-y-3">
            <SkeletonBlock height={120} />
            <SkeletonBlock height={180} />
          </div>
        ) : app.chartStatus === "error" ? (
          <ErrorState message={app.chartError ?? "Could not load your chart."} onRetry={onSetup} />
        ) : (
          <EmptyState
            title="Your sky is not mapped yet"
            body="Add your birth date, time and place once. Every screen in AstroVerse reads from that chart."
            action={
              <button type="button" className="btn btn-primary" onClick={onSetup}>
                Set up my chart
              </button>
            }
          />
        )}
      </div>
    );
  }

  return (
    <div className="screen px-5">
      <header className="mb-4">
        <p className="eyebrow">{tg.todayIso || "Today"}</p>
        <h1 className="serif mt-1 text-[30px] leading-tight">
          {name ? `${greeting()}, ${name}.` : `${greeting()}.`}
        </h1>
        <p className="mt-1 text-[13.5px] text-[var(--muted)]">
          {chart.sunSign} Sun · {chart.moonSign} Moon
          {chart.ascendantSign ? ` · ${chart.ascendantSign} Rising` : ""}
        </p>
      </header>

      <section className="card mb-4 overflow-hidden">
        <div className="flex items-center gap-4 p-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[var(--surface-2)] text-[30px]">
            {moon ? moon.glyph : "🌙"}
          </div>
          <div className="min-w-0">
            <p className="eyebrow">The Moon</p>
            {moon ? (
              <>
                <p className="serif text-[20px] leading-tight">{moon.name}</p>
                <p className="text-[12.5px] text-[var(--muted)]">
                  {Math.round(moon.illumination * 100)}% lit · in {moon.sign} ·{" "}
                  {moon.waxing ? `full in ${moon.daysToFullMoon} days` : `new in ${moon.daysToNewMoon} days`}
                </p>
              </>
            ) : moonError ? (
              <p className="text-[12.5px] text-[var(--muted)]">Moon data unavailable right now.</p>
            ) : (
              <SkeletonBlock height={34} />
            )}
          </div>
        </div>
      </section>

      <section className="card mb-4 p-4">
        <div className="flex items-center justify-between">
          <p className="eyebrow">Today&apos;s reading</p>
          {reading ? (
            <span className="chip">{reading.source === "computed" ? "From your chart" : "AI + chart"}</span>
          ) : null}
        </div>

        {app.readingStatus === "loading" ? (
          <div className="mt-3 space-y-2">
            <SkeletonBlock height={26} />
            <SkeletonBlock height={64} />
          </div>
        ) : app.readingStatus === "error" ? (
          <div className="mt-3">
            <ErrorState
              message={app.readingError ?? "Could not build today's reading."}
              onRetry={() => void loadReading(true)}
            />
          </div>
        ) : reading ? (
          <>
            <h2 className="serif mt-2 text-[23px] leading-[1.2]">{reading.headline}</h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--text-soft)]">{reading.sky}</p>
            {expanded ? (
              <div className="mt-3 space-y-3 text-[13.5px] leading-relaxed text-[var(--text-soft)]">
                <p>{reading.focus}</p>
                <p>{reading.connection}</p>
                <p>{reading.practice}</p>
                <p className="text-[11.5px] text-[var(--muted)]">{reading.disclaimer}</p>
              </div>
            ) : null}
            <button
              type="button"
              className="mt-3 text-[12.5px] font-semibold text-[var(--accent)]"
              onClick={() => setExpanded((value) => !value)}
            >
              {expanded ? "Show less" : "Read the full reading"}
            </button>
          </>
        ) : (
          <p className="mt-2 text-[13.5px] text-[var(--muted)]">No reading yet.</p>
        )}
      </section>

      <section className="mb-4">
        <SectionTitle>Your big three</SectionTitle>
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Sun" value={chart.sunSign} />
          <Stat label="Moon" value={chart.moonSign} />
          <Stat label="Rising" value={chart.ascendantSign ?? "Unknown"} />
        </div>
        {chart.accuracyLimited ? (
          <p className="mt-2 text-[11.5px] leading-relaxed text-[var(--muted)]">
            No birth time, so the Rising sign and houses are left out.
          </p>
        ) : null}
      </section>

      <section>
        <SectionTitle>Go deeper</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          {[
            { id: "chart" as TabId, title: "Natal chart", sub: "Wheel, houses, aspects" },
            { id: "tarot" as TabId, title: "Tarot", sub: "Daily card or a spread" },
            { id: "ask" as TabId, title: "Ask", sub: "Questions about your chart" },
            { id: "match" as TabId, title: "Compatibility", sub: "Two charts, compared" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="card-flat p-3.5 text-left transition hover:bg-[var(--surface-2)]"
            >
              <p className="text-[14px] font-semibold">{item.title}</p>
              <p className="mt-0.5 text-[11.5px] text-[var(--muted)]">{item.sub}</p>
            </button>
          ))}
        </div>
      </section>

      {app.chartError ? (
        <div className="mt-4">
          <Banner tone="error">{app.chartError}</Banner>
        </div>
      ) : null}
    </div>
  );
}
