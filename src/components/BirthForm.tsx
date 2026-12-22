"use client";

import React, { useEffect, useRef, useState } from "react";
import type { BirthProfile } from "@/lib/store";
import type { GeoPlace } from "@/lib/astrology/geo";
import { formatOffset, offsetMinutesAt, isValidTimeZone } from "@/lib/astrology/geo";
import { Banner, Segmented, Spinner } from "@/components/ui";

const COMMON_ZONES = [
  "Asia/Kolkata", "Asia/Kathmandu", "Asia/Colombo", "Asia/Dhaka", "Asia/Dubai",
  "Asia/Singapore", "Asia/Tokyo", "Europe/London", "Europe/Paris", "Europe/Berlin",
  "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles",
  "America/Toronto", "America/Sao_Paulo", "Australia/Sydney", "Australia/Perth",
  "Africa/Johannesburg", "Africa/Lagos", "UTC",
];

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export interface BirthFormProps {
  initial?: Partial<BirthProfile>;
  submitLabel: string;
  busy?: boolean;
  compact?: boolean;
  /** Show the optional name field. Only the main birth form does. */
  showName?: boolean;
  /** Two rich cards instead of the plain segmented pills. The match screen
   *  uses it, because there the choice changes what gets computed. */
  richSystem?: boolean;
  /** Leave the zodiac system out entirely. The birth-details sheet asks for one missing
   *  detail, not for the whole profile again, and the system is already saved. */
  hideSystem?: boolean;
  onSubmit: (profile: BirthProfile) => void;
  onDirtyChange?: (dirty: boolean) => void;
}

export function BirthForm({ initial, submitLabel, busy, compact, showName, richSystem, hideSystem, onSubmit, onDirtyChange }: BirthFormProps) {
  // Today's date is only known in the browser; computing it during a
  // prerender would make the page uncacheable, so the field's ceiling is set
  // after mount.
  const [maxDate, setMaxDate] = useState<string | undefined>(undefined);
  useEffect(() => {
    setMaxDate(todayIso());
  }, []);
  const [name, setName] = useState(initial?.name ?? "");
  const [date, setDate] = useState(initial?.date ?? "");
  const [time, setTime] = useState(initial?.time ?? "");
  const [timeUnknown, setTimeUnknown] = useState(initial?.timeUnknown ?? false);
  const [system, setSystem] = useState<"western" | "vedic">(initial?.system ?? "western");
  // The match screen offers the western card because the choice belongs to the
  // match, but only the vedic score exists. So that screen always computes
  // vedic, whatever the saved profile says, and the western card says why it
  // cannot be picked.
  const chosen: "western" | "vedic" = richSystem ? "vedic" : system;

  const [cityQuery, setCityQuery] = useState(
    initial?.place ? [initial.place.name, initial.place.region, initial.place.country].filter(Boolean).join(", ") : ""
  );
  const [place, setPlace] = useState<GeoPlace | null>(initial?.place ?? null);
  const [results, setResults] = useState<GeoPlace[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [showResults, setShowResults] = useState(false);

  const [manualOpen, setManualOpen] = useState(Boolean(initial?.manual));
  const [manualLat, setManualLat] = useState(initial?.manual ? String(initial.manual.latitude) : "");
  const [manualLon, setManualLon] = useState(initial?.manual ? String(initial.manual.longitude) : "");
  const [manualZone, setManualZone] = useState(initial?.manual?.timeZone ?? "Asia/Kolkata");

  const [error, setError] = useState<string | null>(null);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    onDirtyChange?.(Boolean(date || cityQuery || time || name));
  }, [date, cityQuery, time, name, onDirtyChange]);

  useEffect(() => {
    if (place) return;
    const query = cityQuery.trim();
    if (query.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    if (debounce.current) clearTimeout(debounce.current);
    setSearching(true);
    debounce.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/geo/search?q=${encodeURIComponent(query)}`);
        const data = (await res.json()) as { places?: GeoPlace[] };
        setResults(data.places ?? []);
        setSearchFailed((data.places ?? []).length === 0);
        setShowResults(true);
      } catch {
        setSearchFailed(true);
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 420);
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, [cityQuery, place]);

  const manualValid =
    manualOpen &&
    manualLat.trim() !== "" &&
    manualLon.trim() !== "" &&
    !Number.isNaN(Number(manualLat)) &&
    !Number.isNaN(Number(manualLon)) &&
    Math.abs(Number(manualLat)) <= 90 &&
    Math.abs(Number(manualLon)) <= 180 &&
    isValidTimeZone(manualZone);

  const offsetPreview = (() => {
    if (manualValid) {
      try {
        return offsetMinutesAt(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)), 12, 0), manualZone);
      } catch {
        return null;
      }
    }
    if (!place || !date) return null;
    try {
      const naive = Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)), 12, 0);
      return offsetMinutesAt(naive, place.timeZone);
    } catch {
      return null;
    }
  })();

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!date) {
      setError("Add your date of birth.");
      return;
    }
    if (date > todayIso()) {
      setError("That date is in the future.");
      return;
    }
    // A tap-through on the native date picker can hand back today's date, which
    // would quietly overwrite a real birth date. Refuse it, and refuse anything
    // that would make the person a small child.
    const fiveYearsAgo = new Date();
    fiveYearsAgo.setFullYear(fiveYearsAgo.getFullYear() - 5);
    const earliest = `${fiveYearsAgo.getFullYear()}-${String(fiveYearsAgo.getMonth() + 1).padStart(2, "0")}-${String(fiveYearsAgo.getDate()).padStart(2, "0")}`;
    if (date === todayIso()) {
      setError("That is today's date, not a birth date. Pick the day you were born.");
      return;
    }
    if (date > earliest) {
      setError("That date is less than five years ago. Pick the day you were born.");
      return;
    }
    if (!timeUnknown && !time) {
      setError("Add your birth time, or tick that you do not know it.");
      return;
    }
    if (!place && !manualValid) {
      setError("Choose your birthplace from the list, or enter coordinates manually.");
      return;
    }
    onSubmit({
      name: name.trim() ? name.trim() : undefined,
      date,
      time: timeUnknown ? "12:00" : time,
      timeUnknown,
      place: manualValid ? null : place,
      manual: manualValid
        ? { latitude: Number(manualLat), longitude: Number(manualLon), timeZone: manualZone }
        : null,
      system: chosen,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {showName ? (
        <div>
          <label className="label" htmlFor="birth-name">Your name (optional)</label>
          <input
            id="birth-name"
            type="text"
            className="field"
            placeholder="As you would write it"
            value={name}
            autoComplete="off"
            maxLength={80}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
      ) : null}

      <div>
        <label className="label" htmlFor="birth-date">Date of birth</label>
        <input
          id="birth-date"
          type="date"
          className="field field-machine"
          value={date}
          max={maxDate}
          onChange={(e) => setDate(e.target.value)}
          required
        />
      </div>

      <div>
        <label className="label" htmlFor="birth-time">Time of birth</label>
        <input
          id="birth-time"
          type="time"
          className="field field-machine disabled:opacity-50"
          value={time}
          disabled={timeUnknown}
          onChange={(e) => setTime(e.target.value)}
        />
        <label className="mt-2 flex min-h-[32px] cursor-pointer items-center gap-2.5 t-secondary text-[var(--muted)]">
          <input
            type="checkbox"
            checked={timeUnknown}
            onChange={(e) => setTimeUnknown(e.target.checked)}
          />
          I don&apos;t know my birth time
        </label>

      </div>

      <div>
        <label className="label" htmlFor="birth-city">Birthplace</label>
        <input
          id="birth-city"
          type="text"
          className="field"
          placeholder="City, for example Prayagraj"
          value={cityQuery}
          autoComplete="off"
          onChange={(e) => {
            setCityQuery(e.target.value);
            setPlace(null);
            setSearchFailed(false);
          }}
          onFocus={() => {
            if (results.length > 0) setShowResults(true);
          }}
        />

        {searching ? (
          <div className="mt-2">
            <Spinner label="Looking for places" />
          </div>
        ) : null}

        {place ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="chip chip-active">
              {[place.name, place.region, place.country].filter(Boolean).join(", ")}
            </span>
            {offsetPreview !== null ? (
              <span className="chip">{formatOffset(offsetPreview)} on that date</span>
            ) : null}
            <button
              type="button"
              className="t-secondary font-semibold text-[var(--muted)] underline"
              onClick={() => {
                setPlace(null);
                setCityQuery("");
                setResults([]);
              }}
            >
              Change
            </button>
          </div>
        ) : null}

        {!place && showResults && results.length > 0 ? (
          <ul className="mt-2 overflow-hidden rounded-[var(--radius-md)] border border-[var(--border)]">
            {results.map((candidate) => (
              <li key={candidate.id}>
                <button
                  type="button"
                  className="flex w-full flex-col items-start gap-0.5 border-b border-[var(--border)] px-3.5 py-3 text-left last:border-b-0 hover:bg-[var(--surface-2)]"
                  onClick={() => {
                    setPlace(candidate);
                    setCityQuery([candidate.name, candidate.region, candidate.country].filter(Boolean).join(", "));
                    setShowResults(false);
                    setManualOpen(false);
                  }}
                >
                  <span className="t-body font-semibold">{candidate.name}</span>
                  <span className="t-secondary text-[var(--muted)]">
                    {[candidate.region, candidate.country].filter(Boolean).join(", ")} · {candidate.timeZone}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {!place && !searching && searchFailed && cityQuery.trim().length >= 2 ? (
          <p className="mt-2 t-secondary text-[var(--muted)]">
            No match for that name.{" "}
            <button type="button" className="font-semibold underline" onClick={() => setManualOpen(true)}>
              Enter latitude and longitude instead
            </button>
          </p>
        ) : null}

        {!manualOpen ? (
          <button
            type="button"
            className="mt-2 t-secondary font-semibold text-[var(--muted)] underline"
            onClick={() => setManualOpen(true)}
          >
            I&apos;d rather enter coordinates myself
          </button>
        ) : null}

        {manualOpen ? (
          <div className="mt-3 space-y-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-2)] p-3.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label" htmlFor="manual-lat">Latitude</label>
                <input
                  id="manual-lat"
                  className="field"
                  inputMode="decimal"
                  placeholder="25.4358"
                  value={manualLat}
                  onChange={(e) => setManualLat(e.target.value)}
                />
              </div>
              <div>
                <label className="label" htmlFor="manual-lon">Longitude</label>
                <input
                  id="manual-lon"
                  className="field"
                  inputMode="decimal"
                  placeholder="81.8463"
                  value={manualLon}
                  onChange={(e) => setManualLon(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="manual-zone">Timezone on your birth date</label>
              <input
                id="manual-zone"
                className="field"
                list="zone-list"
                value={manualZone}
                onChange={(e) => setManualZone(e.target.value)}
              />
              <datalist id="zone-list">
                {COMMON_ZONES.map((zone) => (
                  <option key={zone} value={zone} />
                ))}
              </datalist>
            </div>
          </div>
        ) : null}
      </div>

      {hideSystem ? null : richSystem ? (
        <div>
          <span className="label">Zodiac system</span>
          <div className="system-cards">
            {([
              { value: "vedic" as const, name: "Vedic (Sidereal)", sub: "36-Point Ashtakoota & Manglik", pending: false },
              { value: "western" as const, name: "Western (Tropical)", sub: "Not computed yet", pending: true },
            ]).map((option) => (
              <button
                key={option.value}
                type="button"
                className="system-card"
                data-on={chosen === option.value}
                data-pending={option.pending ? "true" : undefined}
                aria-pressed={chosen === option.value}
                aria-disabled={option.pending ? true : undefined}
                onClick={() => {
                  if (option.pending) return;
                  setSystem(option.value);
                }}
              >
                {chosen === option.value ? (
                  <span className="system-check" aria-hidden>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m4 12.5 5 5L20 6.5" />
                    </svg>
                  </span>
                ) : null}
                <span className="system-name">{option.name}</span>
                <span className="system-sub">{option.sub}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <span className="label">Zodiac system</span>
          <Segmented
            value={system}
            onChange={setSystem}
            options={[
              { value: "western", label: "Western (tropical)" },
              { value: "vedic", label: "Vedic (sidereal)" },
            ]}
          />
        </div>
      )}

      {error ? <Banner tone="error">{error}</Banner> : null}

      <button type="submit" className="btn btn-primary" disabled={busy}>
        {busy ? <Spinner label="Calculating" /> : submitLabel}
      </button>

    </form>
  );
}
