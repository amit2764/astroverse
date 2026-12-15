"use client";

import React, { useState } from "react";
import { BirthForm } from "@/components/BirthForm";
import { Spinner } from "@/components/ui";
import type { BirthProfile } from "@/lib/store";
import type { MatchResult } from "@/lib/astrology/match";
import type { BirthPayload } from "./Today";

function toPayload(profile: BirthProfile): BirthPayload | null {
  const coords = profile.place
    ? { latitude: profile.place.latitude, longitude: profile.place.longitude, timeZone: profile.place.timeZone }
    : profile.manual;
  if (!coords) return null;
  return {
    birthDate: profile.date,
    birthTime: profile.timeUnknown ? null : profile.time,
    birthTimeUnknown: profile.timeUnknown,
    latitude: coords.latitude,
    longitude: coords.longitude,
    timeZone: coords.timeZone,
  };
}

export function Match({ birth, onBack }: { birth: BirthPayload | null; onBack: () => void }) {
  const [partner, setPartner] = useState<BirthPayload | null>(null);
  const [data, setData] = useState<MatchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(payload: BirthPayload) {
    if (!birth) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/insight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ birth, partner: payload, kind: "match" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not compute the match.");
      setData(json.match as MatchResult);
      setPartner(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (!birth) {
    return (
      <div className="screen px-5">
        <p className="mt-6 text-[17px] text-[var(--muted)]">
          Add your own birth details first, then the other chart can be matched against yours.
        </p>
      </div>
    );
  }

  if (!partner || !data) {
    return (
      <div className="screen px-5">
        <button type="button" className="btn btn-quiet btn-inline mb-2 -ml-2 px-2" onClick={onBack}>
          ← Back
        </button>
        <header className="mb-4">
          <p className="eyebrow">Gun milan</p>
          <h1 className="serif mt-1 text-[28px] leading-[1.12]">Match the other chart</h1>
          <p className="mt-2 text-[15.5px] leading-[1.62] text-[var(--muted)]">
            The eight kootas are computed from both Moons: their signs, nakshatras and nadis. Enter the
            other person&apos;s birth details. Nothing is stored on the server.
          </p>
        </header>
        {error ? <div className="banner banner-error mb-3">{error}</div> : null}
        {busy ? (
          <div className="flex justify-center py-6">
            <Spinner label="Scoring the eight kootas" />
          </div>
        ) : (
          <BirthForm
            submitLabel="See the match"
            onSubmit={(profile) => {
              const payload = toPayload(profile);
              if (!payload) {
                setError("That profile has no place. Pick a city or enter coordinates.");
                return;
              }
              void run(payload);
            }}
          />
        )}
      </div>
    );
  }

  return (
    <div className="screen px-5">
      <button type="button" className="btn btn-quiet btn-inline mb-2 -ml-2 px-2" onClick={onBack}>
        ← Back
      </button>

      <header className="mb-4">
        <p className="eyebrow">Gun milan · Ashtakoota</p>
        <h1 className="serif mt-2 text-[34px] leading-none">
          {data.total}
          <span className="text-[17px] text-[var(--muted)]"> / {data.outOf}</span>
        </h1>
        <p className="mt-1 text-[17px] leading-[1.62] text-[var(--text-soft)]">{data.verdict}</p>
        <p className="mt-2 text-[14.5px] text-[var(--muted)]">
          Your Moon {data.groom.moonSign}, {data.groom.nakshatra} · their Moon {data.bride.moonSign},{" "}
          {data.bride.nakshatra}
        </p>
      </header>

      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-3">The eight kootas</p>
        <ul className="space-y-5">
          {data.kootas.map((koota) => (
            <li key={koota.name} className="border-t border-[var(--border)] pt-4 first:border-0 first:pt-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[17px] font-semibold">{koota.name}</span>
                <span
                  className="text-[15px] font-semibold"
                  style={{ color: koota.score === 0 ? "var(--danger)" : "var(--text)" }}
                >
                  {koota.score} / {koota.max}
                </span>
              </div>
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.round((koota.score / koota.max) * 100)}%`,
                    background: koota.score === 0 ? "var(--danger)" : "var(--accent)",
                  }}
                />
              </div>
              <p className="mt-1.5 text-[15px] leading-[1.62] text-[var(--text-soft)]">{koota.detail}</p>
              <p className="mt-1 text-[14px] leading-[1.62] text-[var(--muted)]">Rule: {koota.rule}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-3">Mangal dosha across the two charts</p>
        <p className="text-[15.5px] leading-[1.62] text-[var(--text-soft)]">
          Yours: {data.mangal.groom ? "present" : "not present"}. Theirs:{" "}
          {data.mangal.bride ? "present" : "not present"}. {data.mangal.note}
        </p>
      </section>

      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-3">Computed from</p>
        <ul className="space-y-1.5">
          {data.cites.map((cite) => (
            <li key={cite} className="flex gap-2 text-[14.5px] leading-[1.5] text-[var(--muted)]">
              <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
              {cite}
            </li>
          ))}
        </ul>
      </section>

      <section className="banner mt-3">
        <p className="eyebrow mb-1">What this cannot answer</p>
        <ul className="space-y-1">
          {data.limits.map((limit) => (
            <li key={limit} className="text-[15px] leading-[1.62]">
              · {limit}
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-4 space-y-2">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            setData(null);
            setPartner(null);
          }}
        >
          Change their details
        </button>
        <button type="button" className="btn btn-primary" onClick={onBack}>
          Back
        </button>
      </div>
    </div>
  );
}
