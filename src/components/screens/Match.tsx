"use client";
import { withProof } from "@/lib/pay/proof";

import React, { useEffect, useState } from "react";
import { BirthForm } from "@/components/BirthForm";
import { Spinner } from "@/components/ui";
import type { BirthProfile } from "@/lib/store";
import type { MatchResult } from "@/lib/astrology/match";
import { GlanceCardView } from "@/components/GlanceCard";
import type { MatchGlance } from "@/lib/systems/glance";
import { FACE_COPY } from "@/lib/face-copy";
import { awardMatchXp, loadProgress, pairKey } from "@/lib/progress";
import type { BirthPayload } from "./Today";

const MOON_CACHE = "astroverse.moonsign.v1";

/** The Moon sign is kept for the session, keyed by the profile it belongs to,
 *  so the label survives a tab switch without a second calculation. */
function readMoonSign(key: string): string | null | undefined {
  try {
    const raw = sessionStorage.getItem(MOON_CACHE);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as { key: string; sign: string | null };
    return parsed.key === key ? parsed.sign : undefined;
  } catch {
    return undefined;
  }
}

function rememberMoonSign(key: string, sign: string | null) {
  try {
    sessionStorage.setItem(MOON_CACHE, JSON.stringify({ key, sign }));
  } catch {
    // A full or blocked session store just means it is asked for again later.
  }
}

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

export function Match({
  birth,
  system,
}: {
  birth: BirthPayload | null;
  /** The saved profile's zodiac system, so the partner form opens on the same
   *  one instead of always on the western cards. */
  system?: "western" | "vedic";
}) {
  const [partner, setPartner] = useState<BirthPayload | null>(null);
  const [data, setData] = useState<MatchResult | null>(null);
  const [glance, setGlance] = useState<MatchGlance | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [moonSign, setMoonSign] = useState<string | null>(null);
  // Which system the match was asked for. Only the Vedic score exists today, so
  // a Western request has to say so rather than pass the same number off as its
  // own.
  const [matchSystem, setMatchSystem] = useState<"western" | "vedic">("vedic");

  // Your own chart's Moon sign, for the label under the date. It is asked for
  // once per profile and kept for the session, so switching tabs does not
  // recompute it and the label is there the moment the screen comes back.
  const moonKey = birth ? JSON.stringify(birth) : "";
  useEffect(() => {
    if (!birth || !moonKey) return;
    const key = moonKey;
    const cached = readMoonSign(key);
    if (cached !== undefined) {
      setMoonSign(cached);
      return;
    }
    let alive = true;
    setMoonSign(null);
    void fetch("/api/insight", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(withProof({ birth, kind: "moon" })),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const sign = json?.moon?.certain ? (json.moon.sign as string) : null;
        rememberMoonSign(key, sign);
        if (alive) setMoonSign(sign);
      })
      .catch(() => {
        // The label is a nicety; the date alone is enough if this fails.
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moonKey]);

  async function run(payload: BirthPayload, chosen: "western" | "vedic") {
    if (!birth) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/insight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(withProof({ birth, partner: payload, kind: "match" })),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not compute the match.");
      setData(json.match as MatchResult);
      setGlance((json.glance as MatchGlance) ?? null);
      setPartner(payload);
      setMatchSystem(chosen);
      // The ask is this submit, and the result is in hand: that is the commit point for
      // the match XP. Paid once per pair per day, so asking the same pair again today,
      // switching tabs or coming back to the screen pays nothing.
      awardMatchXp(loadProgress(), pairKey(birth, payload), new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (!birth) {
    return (
      <div className="screen px-6">
        <p className="mt-6 t-body text-[var(--muted)]">
          Add your own birth details first, then the other chart can be matched against yours.
        </p>
      </div>
    );
  }

  if (!partner || !data) {
    return (
      <div className="screen px-6">
        <header className="mb-3">
          <h1 className="serif t-headline leading-[1.12]">Chart compatibility</h1>
        </header>

        <div className="syn-card">
          <div className="syn-side">
            <span className="syn-circle is-you" aria-hidden>
              You
            </span>
            <span className="syn-meta">
              {new Date(`${birth.birthDate}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
            </span>
            <span className="syn-sub">Your saved chart</span>
          </div>
          <span className="syn-link" aria-hidden>
            <svg width="34" height="34" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.2">
              <circle cx="15" cy="20" r="9" />
              <circle cx="25" cy="20" r="9" />
            </svg>
          </span>
          <div className="syn-side">
            <span className="syn-circle is-partner" aria-hidden>
              ?
            </span>
            <span className="syn-meta">Partner&rsquo;s chart</span>
            <span className="syn-sub">Enter details below</span>
          </div>
        </div>

        {error ? <div className="banner banner-error mb-3">{error}</div> : null}
        {busy ? (
          <div className="flex justify-center py-6">
            <Spinner label="Scoring the match" />
          </div>
        ) : (
          <div className="match-form-card">
            <BirthForm
              submitLabel="See the match"
              richSystem
              initial={system ? { system } : undefined}
              onSubmit={(profile) => {
                const payload = toPayload(profile);
                if (!payload) {
                  setError("That profile has no place. Pick a city or enter coordinates.");
                  return;
                }
                void run(payload, profile.system);
              }}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="screen match-result px-6">
      <header className="mb-4">
        <p className="eyebrow">{FACE_COPY.matchEyebrow}</p>
        {matchSystem === "western" ? (
          <p className="mt-3 rounded-[14px] bg-[var(--surface-2)] px-3 py-2 t-secondary leading-[1.5] text-[var(--text-soft)]">
            The other system is not computed yet, so this score is the classical one.
          </p>
        ) : null}
        <h1 className="serif mt-2 t-headline leading-none">
          {data.total}
          <span className="t-body text-[var(--muted)]"> / {data.outOf}</span>
        </h1>
        <p className="mt-1 t-body leading-[1.62] text-[var(--text-soft)]">{data.verdict}</p>
        <p className="mt-2 t-secondary leading-[1.5] text-[var(--muted)]">{FACE_COPY.matchScoreLine}</p>
      </header>

      {glance ? (
        <section className="mt-4">
          <div className="mt-2">
            {glance.strengths.map((card) => (
              <GlanceCardView key={card.title} card={card} />
            ))}
            {glance.watches.map((card) => (
              <GlanceCardView key={card.title} card={card} />
            ))}
            <GlanceCardView
              card={{
                ...glance.synastry,
                facts: [
                  `Your Moon ${data.groom.moonSign}, ${data.groom.nakshatra}; their Moon ${data.bride.moonSign}, ${data.bride.nakshatra}.`,
                  ...glance.synastry.facts,
                  ...data.kootas.map((k) => `${k.name} ${k.score} of ${k.max}: ${k.rule} ${k.detail}`),
                  ...data.limits,
                ],
              }}
            />
          </div>
        </section>
      ) : null}



      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-3">Friction across the two charts</p>
        <p className="t-secondary leading-[1.62] text-[var(--text-soft)]">
          {data.mangal.groom || data.mangal.bride
            ? `The pattern the classical reading checks for is present in ${data.mangal.groom && data.mangal.bride ? "both charts" : data.mangal.groom ? "yours" : "theirs"}, which is what the note below explains.`
            : "The pattern the classical reading checks for is present in neither chart, so this adds nothing to watch."}
        </p>
        <p className="mt-1 t-secondary leading-[1.5] text-[var(--muted)]">{data.mangal.note}</p>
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
      </div>
    </div>
  );
}
