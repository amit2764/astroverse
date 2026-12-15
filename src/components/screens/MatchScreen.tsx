"use client";

import React, { useState } from "react";
import { useApp } from "@/lib/hooks";
import { BirthForm } from "@/components/BirthForm";
import { Banner, EmptyState, SectionTitle, Spinner } from "@/components/ui";
import type { BirthProfile, ResolvedInfo } from "@/lib/store";
import type { BirthChartResult } from "@/lib/astrology/types";
import type { CompatibilityReport } from "@/lib/compatibility/synastry";
import { formatOffset } from "@/lib/astrology/geo";

function ScoreRing({ score }: { score: number }) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const filled = (score / 100) * circumference;
  return (
    <svg viewBox="0 0 120 120" className="h-[120px] w-[120px] shrink-0" role="img" aria-label={`Compatibility score ${score} out of 100`}>
      <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--border)" strokeWidth="8" />
      <circle
        cx="60"
        cy="60"
        r={radius}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={`${filled} ${circumference}`}
        transform="rotate(-90 60 60)"
      />
      <text x="60" y="58" textAnchor="middle" fontSize="26" fill="var(--text)" fontFamily="var(--font-serif)">
        {score}
      </text>
      <text x="60" y="76" textAnchor="middle" fontSize="9" fill="var(--muted)" letterSpacing="1.2">
        OUT OF 100
      </text>
    </svg>
  );
}

export function MatchScreen({ onSetup }: { onSetup: () => void }) {
  const app = useApp();
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<CompatibilityReport | null>(null);
  const [otherLabel, setOtherLabel] = useState<string | null>(null);
  const [otherResolved, setOtherResolved] = useState<ResolvedInfo | null>(null);

  async function compare(profile: BirthProfile) {
    if (!app.chart) return;
    const coords = profile.place
      ? { latitude: profile.place.latitude, longitude: profile.place.longitude, timeZone: profile.place.timeZone }
      : profile.manual;
    if (!coords) {
      setError("That person needs a birthplace.");
      return;
    }
    setBusy(true);
    setError(null);
    setReport(null);
    try {
      const chartRes = await fetch("/api/chart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          birthDate: profile.date,
          birthTime: profile.timeUnknown ? null : profile.time,
          birthTimeUnknown: profile.timeUnknown,
          latitude: coords.latitude,
          longitude: coords.longitude,
          timeZone: coords.timeZone,
          system: app.chart.system,
          placeLabel: profile.place ? profile.place.name : null,
        }),
      });
      const chartData = (await chartRes.json()) as { chart?: BirthChartResult; resolved?: ResolvedInfo; error?: string };
      if (!chartRes.ok || !chartData.chart) {
        setError(chartData.error ?? "Could not calculate that chart.");
        return;
      }
      const reportRes = await fetch("/api/compatibility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chartA: app.chart, chartB: chartData.chart }),
      });
      const reportData = (await reportRes.json()) as { report?: CompatibilityReport; error?: string };
      if (!reportRes.ok || !reportData.report) {
        setError(reportData.error ?? "Could not compare those charts.");
        return;
      }
      setReport(reportData.report);
      setOtherResolved(chartData.resolved ?? null);
      setOtherLabel(
        profile.place
          ? [profile.place.name, profile.place.country].filter(Boolean).join(", ")
          : "Manual coordinates"
      );
      setShowForm(false);
    } catch {
      setError("Network problem while comparing. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!app.chart) {
    return (
      <div className="screen px-5">
        <header className="mb-4">
          <p className="eyebrow">Two charts</p>
          <h1 className="serif mt-1 text-[30px] leading-tight">Compatibility</h1>
        </header>
        <EmptyState
          title="Start with your own chart"
          body="Compatibility compares your chart with someone else's, so yours has to exist first."
          action={
            <button type="button" className="btn btn-primary" onClick={onSetup}>
              Set up my chart
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="screen px-5">
      <header className="mb-4">
        <p className="eyebrow">Two charts</p>
        <h1 className="serif mt-1 text-[30px] leading-tight">Compatibility</h1>
        <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
          Real synastry: every aspect below is calculated between the two charts, not guessed from Sun signs.
        </p>
      </header>

      {error ? (
        <div className="mb-3">
          <Banner tone="error">{error}</Banner>
        </div>
      ) : null}

      {!report ? (
        showForm ? (
          <div className="card p-4">
            <SectionTitle>The other person</SectionTitle>
            <BirthForm
              compact
              submitLabel={busy ? "Comparing" : "Compare charts"}
              busy={busy}
              initial={{ system: app.chart.system }}
              onSubmit={(profile) => void compare(profile)}
            />
            <button type="button" className="btn btn-quiet mt-1" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <EmptyState
            title="Add the second chart"
            body="Date, time and place for the other person. A birth time is optional but makes the comparison sharper."
            action={
              <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
                Add their birth details
              </button>
            }
          />
        )
      ) : (
        <div className="space-y-3">
          <section className="card flex items-center gap-4 p-4">
            <ScoreRing score={report.score} />
            <div className="min-w-0">
              <p className="eyebrow">You and {otherLabel ?? "them"}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-soft)]">{report.summary}</p>
            </div>
          </section>

          <section className="card p-4">
            <SectionTitle>Communication</SectionTitle>
            <p className="text-[13px] leading-relaxed text-[var(--text-soft)]">{report.communication}</p>
          </section>

          <section className="card p-4">
            <SectionTitle>Emotional rhythm</SectionTitle>
            <p className="text-[13px] leading-relaxed text-[var(--text-soft)]">{report.emotional}</p>
          </section>

          <section className="card p-4">
            <SectionTitle>What works</SectionTitle>
            <ul className="space-y-2">
              {report.strengths.map((item) => (
                <li key={item} className="flex gap-2 text-[13px] leading-relaxed text-[var(--text-soft)]">
                  <span className="mt-[3px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--success)]" />
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-4">
            <SectionTitle>Where it strains</SectionTitle>
            <ul className="space-y-2">
              {report.friction.map((item) => (
                <li key={item} className="flex gap-2 text-[13px] leading-relaxed text-[var(--text-soft)]">
                  <span className="mt-[3px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--gold)]" />
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-4">
            <SectionTitle>Aspects between you</SectionTitle>
            <ul className="divide-y divide-[var(--border)]">
              {report.aspects.map((aspect, index) => (
                <li key={index} className="flex items-center justify-between py-2">
                  <span className="text-[12.5px] font-semibold">
                    {aspect.aPlanet} {aspect.aspect.toLowerCase()} {aspect.bPlanet}
                  </span>
                  <span className="text-[11.5px] text-[var(--muted)]">{aspect.orb}°</span>
                </li>
              ))}
            </ul>
            {otherResolved ? (
              <p className="mt-2 text-[11px] text-[var(--muted)]">
                Their chart used {formatOffset(otherResolved.offsetMinutes)} on their birth date.
              </p>
            ) : null}
            <p className="mt-2 text-[11px] text-[var(--muted)]">{report.disclaimer}</p>
          </section>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setReport(null);
              setOtherLabel(null);
              setShowForm(true);
            }}
          >
            Compare someone else
          </button>
        </div>
      )}

      {busy && !report ? (
        <div className="mt-3 flex justify-center">
          <Spinner label="Comparing charts" />
        </div>
      ) : null}
    </div>
  );
}
