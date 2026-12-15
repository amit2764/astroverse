"use client";

import React, { useState } from "react";
import { useApp } from "@/lib/hooks";
import { calculateChart, updateSystem, placeLabelFor } from "@/lib/store";
import { NatalChartWheel } from "@/components/astrology/NatalChartWheel";
import { EmptyState, ErrorState, SectionTitle, Segmented, SkeletonBlock, Stat } from "@/components/ui";
import { formatOffset } from "@/lib/astrology/geo";

type Section = "planets" | "houses" | "aspects" | null;

const SIGN_NAMES = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

function signForLongitude(longitude: number): string {
  const norm = ((longitude % 360) + 360) % 360;
  return SIGN_NAMES[Math.floor(norm / 30) % 12];
}

export function ChartScreen({ onSetup }: { onSetup: () => void }) {
  const app = useApp();
  const [open, setOpen] = useState<Section>("planets");
  const chart = app.chart;

  return (
    <div className="screen px-5">
      <header className="mb-4">
        <p className="eyebrow">The chart</p>
        <h1 className="serif mt-1 text-[30px] leading-tight">Natal chart</h1>
        {app.profile ? (
          <p className="mt-1 text-[12.5px] text-[var(--muted)]">
            {placeLabelFor(app.profile)} ·{" "}
            {app.resolved ? `${formatOffset(app.resolved.offsetMinutes)} on that date` : "resolving timezone"}
          </p>
        ) : null}
      </header>

      <div className="mb-4">
        <Segmented
          value={chart?.system ?? app.profile?.system ?? "western"}
          onChange={(value) => updateSystem(value)}
          options={[
            { value: "western", label: "Western" },
            { value: "vedic", label: "Vedic" },
          ]}
        />
      </div>

      {app.chartStatus === "loading" ? (
        <div className="space-y-3">
          <SkeletonBlock height={300} />
          <SkeletonBlock height={90} />
        </div>
      ) : app.chartStatus === "error" ? (
        <ErrorState message={app.chartError ?? "Could not calculate the chart."} onRetry={() => void calculateChart()} />
      ) : !chart ? (
        <EmptyState
          title="No chart yet"
          body="Your chart is calculated from your birth date, time and place."
          action={
            <button type="button" className="btn btn-primary" onClick={onSetup}>
              Add my birth details
            </button>
          }
        />
      ) : (
        <>
          <div className="card mb-4 p-3">
            <NatalChartWheel chart={chart} />
            <p className="mt-1 text-center text-[11px] text-[var(--muted)]">
              {chart.system === "vedic" ? "Sidereal · Lahiri ayanamsa" : "Tropical"} ·{" "}
              {chart.houseSystem === "whole_sign" ? "whole-sign houses" : "equal houses"}
              {chart.ayanamsaDegrees !== null ? ` · ayanamsa ${chart.ayanamsaDegrees}°` : ""}
            </p>
          </div>

          <div className="mb-4 grid grid-cols-3 gap-2">
            <Stat label="Sun" value={chart.sunSign} />
            <Stat label="Moon" value={chart.moonSign} />
            <Stat label="Rising" value={chart.ascendantSign ?? "Unknown"} />
          </div>

          <section className="card mb-3 overflow-hidden">
            <button
              type="button"
              className="flex w-full items-center justify-between px-4 py-3.5"
              onClick={() => setOpen(open === "planets" ? null : "planets")}
            >
              <SectionTitle>Planets</SectionTitle>
              <span className="text-[var(--muted)]">{open === "planets" ? "−" : "+"}</span>
            </button>
            {open === "planets" ? (
              <ul className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
                {chart.planets.map((planet) => (
                  <li key={planet.planet} className="flex items-center justify-between px-4 py-2.5">
                    <span className="text-[13.5px] font-semibold">
                      {planet.planet}
                      {planet.retrograde ? <span className="ml-1 text-[var(--muted)]">℞</span> : null}
                    </span>
                    <span className="text-[12.5px] text-[var(--muted)]">
                      {planet.sign} {planet.degreeInSign}°
                      {planet.house ? ` · house ${planet.house}` : ""}
                      {planet.nakshatra ? ` · ${planet.nakshatra}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          <section className="card mb-3 overflow-hidden">
            <button
              type="button"
              className="flex w-full items-center justify-between px-4 py-3.5"
              onClick={() => setOpen(open === "houses" ? null : "houses")}
            >
              <SectionTitle>Houses</SectionTitle>
              <span className="text-[var(--muted)]">{open === "houses" ? "−" : "+"}</span>
            </button>
            {open === "houses" ? (
              chart.houses.length === 12 ? (
                <ul className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
                  {chart.houses.map((cusp, index) => (
                    <li key={index} className="flex items-center justify-between px-4 py-2.5">
                      <span className="text-[13.5px] font-semibold">House {index + 1}</span>
                      <span className="text-[12.5px] text-[var(--muted)]">
                        {signForLongitude(cusp)} {Number((cusp % 30).toFixed(2))}°
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="border-t border-[var(--border)] px-4 py-3 text-[12.5px] text-[var(--muted)]">
                  Houses need a birth time. Add one to see the twelve cusps.
                </p>
              )
            ) : null}
          </section>

          <section className="card overflow-hidden">
            <button
              type="button"
              className="flex w-full items-center justify-between px-4 py-3.5"
              onClick={() => setOpen(open === "aspects" ? null : "aspects")}
            >
              <SectionTitle>Aspects</SectionTitle>
              <span className="text-[var(--muted)]">{open === "aspects" ? "−" : "+"}</span>
            </button>
            {open === "aspects" ? (
              chart.aspects.length === 0 ? (
                <p className="border-t border-[var(--border)] px-4 py-3 text-[12.5px] text-[var(--muted)]">
                  No aspects within orb.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
                  {chart.aspects.map((aspect, index) => (
                    <li key={index} className="flex items-center justify-between px-4 py-2.5">
                      <span className="text-[13px] font-semibold">
                        {aspect.planetA} {aspect.aspect.toLowerCase()} {aspect.planetB}
                      </span>
                      <span className="text-[12px] text-[var(--muted)]">{aspect.orb}° orb</span>
                    </li>
                  ))}
                </ul>
              )
            ) : null}
          </section>
        </>
      )}
    </div>
  );
}
