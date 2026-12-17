"use client";

import React, { useEffect, useState } from "react";
import { pillBand, verdictKind } from "@/lib/systems/verdict";
import { drawKindOf, drawSeed } from "@/lib/draws";
import { Spinner } from "@/components/ui";
import { LeanCallout, LeanTrigger, useLeanExplainer } from "@/components/LeanHelp";
import { LEAN_SUBTITLE } from "@/lib/lean-copy";
import { SYSTEMS, type SystemReading, type Topic } from "@/lib/systems/catalog";
import type { BirthPayload } from "./Today";

const LEAN_LABEL = { supportive: "leans yes", mixed: "mixed", challenging: "leans no" } as const;

/** Every method now carries a verdict, so the compare view reads those instead of a stance. */
function leanOf(r: SystemReading): "supportive" | "mixed" | "challenging" | null {
  return r.verdict?.lean ?? r.stance?.lean ?? null;
}

export function DeepDive({
  topic,
  birth,
  nativeBack = false,
  onBack,
}: {
  topic: Topic;
  birth: BirthPayload | null;
  /** Inside Telegram the native header carries the back arrow. */
  nativeBack?: boolean;
  onBack: () => void;
}) {
  const [readings, setReadings] = useState<SystemReading[] | null>(null);
  const lean = useLeanExplainer();
  const plainLean = useLeanExplainer();
  const [failed, setFailed] = useState<string[]>([]);

  useEffect(() => {
    if (!birth) return;
    let live = true;
    (async () => {
      const results = await Promise.all(
        SYSTEMS.filter((s) => !s.requiresName || Boolean(birth?.name)).map(async (s) => {
          const kind = drawKindOf(s.id);
          try {
            const res = await fetch("/api/systems/reading", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ birth, topic: topic.id, system: s.id, drawSeed: kind ? drawSeed(topic.id, kind) : undefined }),
            });
            const json = await res.json();
            return res.ok ? (json.reading as SystemReading) : s.label;
          } catch {
            return s.label;
          }
        })
      );
      if (!live) return;
      setReadings(results.filter((r): r is SystemReading => typeof r !== "string"));
      setFailed(results.filter((r): r is string => typeof r === "string"));
    })();
    return () => {
      live = false;
    };
  }, [birth, topic.id]);

  if (!birth) return <div className="screen px-6"><p className="mt-6 t-body text-[var(--muted)]">Add your birth details first.</p></div>;
  if (!readings) return <div className="screen flex items-center justify-center px-6"><Spinner label="Running every method" /></div>;

  const withStance = readings.filter((r) => leanOf(r) !== null);
  const without = readings.filter((r) => leanOf(r) === null);
  // The tally counts what each method's badge says, not its lean: a HOLD is counted as a hold
  // even where the method's rule tilts yes, which is what stops a summary reading "yes" over a
  // card that says HOLD.
  const kindOf = (r: SystemReading) => (r.verdict ? verdictKind(r.verdict.pill) : "none");
  const yes = readings.filter((r) => kindOf(r) === "yes").length;
  const hold = readings.filter((r) => kindOf(r) === "hold").length;
  const mixed = readings.filter((r) => kindOf(r) === "mixed").length;
  const no = readings.filter((r) => kindOf(r) === "no").length;
  const n = yes + hold + mixed + no;
  const parts: string[] = [];
  if (yes) parts.push(`${yes} Yes`);
  if (hold) parts.push(`${hold} Hold`);
  if (mixed) parts.push(`${mixed} Mixed`);
  if (no) parts.push(`${no} No`);
  const tally = n === 0 ? "No method answered yet." : `${parts.join(" · ")} of ${n} methods.`;
  const summary =
    n === 0
      ? "The methods that ran give no answer on this question yet."
      : yes === n
        ? `Every one of the ${n} methods answers Yes.`
        : no === n
          ? `Every one of the ${n} methods answers No.`
          : tally;

  return (
    <div className="screen px-6">
      {nativeBack ? null : (
        <button type="button" className="btn btn-quiet btn-inline mb-2 -ml-2 px-2" onClick={onBack}>← Back</button>
      )}
      <header className="mb-3">
        <h1 className="serif t-headline leading-[1.12]">Every method, one question</h1>
        <p className="mt-2 rounded-[14px] bg-[var(--surface-2)] px-3 py-2 t-secondary font-semibold leading-[1.5]">{summary}</p>
        {/* His one-line subtitle sits directly under the tally, with the ? beside it. */}
        <p className="lean-subtitle">{LEAN_SUBTITLE}</p>
        <div className="lean-subtitle-row">
          <LeanTrigger open={lean.open} toggle={lean.toggle} id={lean.id} />
        </div>
        <LeanCallout open={lean.open} id={lean.id} />
      </header>

      <section className="mt-6">
        {withStance.map((r) => (
          <div key={r.system} className="border-t border-[var(--border)] py-4 first:border-0 first:pt-0">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="serif t-body">{r.systemLabel}</h2>
              {/* The badge carries the method's own word, coloured by what that word means: a
                HOLD is amber even where the method leans yes, because the reader is being
                told to wait. */}
              <span className="verdict-pill shrink-0" data-band={pillBand(r.verdict?.pill ?? LEAN_LABEL[leanOf(r)!])}>
                {r.verdict?.pill ?? LEAN_LABEL[leanOf(r)!]}
              </span>
            </div>
            <p className="mt-1 t-secondary leading-[1.62] text-[var(--text-soft)]">
              {r.verdict?.headline ?? r.stance?.why ?? ""}
            </p>
            {r.answer ? <p className="mt-1.5 t-secondary leading-[1.62] text-[var(--muted)]">{r.answer}</p> : null}
          </div>
        ))}
      </section>

      {without.length ? (
        <section className="mt-7 border-t border-[var(--border)] pt-6">
          {/* The word lean appears in this heading too, so the explanation is reachable here. */}
          <div className="lean-subtitle-row">
            <p className="eyebrow">Descriptive only, no lean</p>
            <LeanTrigger open={plainLean.open} toggle={plainLean.toggle} id={plainLean.id} />
          </div>
          <LeanCallout open={plainLean.open} id={plainLean.id} />
          <ul className="space-y-2">
            {without.map((r) => (
              <li key={r.system} className="t-secondary leading-[1.62] text-[var(--text-soft)]">
                <span className="font-semibold">{r.systemLabel}:</span> {r.headline}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* A method that needs something the reader has not given is a fact, not an error:
          one line saying what it needs and how many others ran, never a red wall of names. */}
      {failed.length ? (
        <p className="deepdive-note">
          {birth.birthTimeUnknown
            ? `${failed.length} method${failed.length === 1 ? " needs" : "s need"} an exact birth time; the other ${readings.length} ran.`
            : `${failed.length} method${failed.length === 1 ? "" : "s"} could not run for this question; the other ${readings.length} ran.`}
        </p>
      ) : null}

      <section className="banner mt-3">
        <p className="eyebrow mb-1">What this comparison cannot do</p>
        <p className="t-secondary leading-[1.62]">
          A lean is one classical rule per method, not a forecast. Agreement between methods is not proof, because several of them read the same sky. Tarot is a random draw and is weighted as a weak signal in the wording, not in the count.
        </p>
      </section>
    </div>
  );
}
