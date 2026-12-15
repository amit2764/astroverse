"use client";

import React, { useEffect, useState } from "react";
import { Spinner } from "@/components/ui";
import { SYSTEMS, type SystemReading, type Topic } from "@/lib/systems/readings";
import type { BirthPayload } from "./Today";

const LEAN_LABEL = { supportive: "leans yes", mixed: "mixed", challenging: "leans no" } as const;

export function DeepDive({ topic, birth, onBack }: { topic: Topic; birth: BirthPayload | null; onBack: () => void }) {
  const [readings, setReadings] = useState<SystemReading[] | null>(null);
  const [failed, setFailed] = useState<string[]>([]);

  useEffect(() => {
    if (!birth) return;
    let live = true;
    (async () => {
      const results = await Promise.all(
        SYSTEMS.filter((s) => !s.requiresName || Boolean(birth?.name)).map(async (s) => {
          try {
            const res = await fetch("/api/systems/reading", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ birth, topic: topic.id, system: s.id }),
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

  if (!birth) return <div className="screen px-5"><p className="mt-6 text-[17px] text-[var(--muted)]">Add your birth details first.</p></div>;
  if (!readings) return <div className="screen flex items-center justify-center px-5"><Spinner label="Running every method" /></div>;

  const withStance = readings.filter((r) => r.stance);
  const without = readings.filter((r) => !r.stance);
  const count = (lean: string) => withStance.filter((r) => r.stance!.lean === lean).length;
  const yes = count("supportive");
  const no = count("challenging");
  const mixed = count("mixed");
  const n = withStance.length;
  let summary: string;
  if (n === 0) summary = "None of the methods that ran has a rule that gives a lean, so there is nothing to compare.";
  else if (yes === n) summary = `All ${n} methods that give a lean agree: supportive.`;
  else if (no === n) summary = `All ${n} methods that give a lean agree: challenging.`;
  else if (yes > 0 && no > 0) summary = `The methods conflict: ${yes} lean yes, ${no} lean no${mixed ? `, ${mixed} mixed` : ""}. Where they disagree, the reasons below say why.`;
  else summary = `${yes} lean yes, ${no} lean no, ${mixed} mixed. No direct conflict, but no strong agreement either.`;

  return (
    <div className="screen px-5">
      <button type="button" className="btn btn-quiet btn-inline mb-2 -ml-2 px-2" onClick={onBack}>← Back</button>
      <header className="mb-4">
        <p className="eyebrow">Deep dive · {topic.label}</p>
        <h1 className="serif mt-1 text-[28px] leading-[1.12]">Every method, one question</h1>
        <p className="mt-2 rounded-[14px] bg-[var(--surface-2)] px-3 py-2 text-[15.5px] font-semibold leading-[1.5]">{summary}</p>
        <p className="mt-2 text-[14.5px] text-[var(--muted)]">
          {readings.length} methods ran. {n} have a classical rule that gives a lean; {without.length} are descriptive only and are not counted, so the tally is not padded.
        </p>
      </header>

      <section className="mt-6">
        {withStance.map((r) => (
          <div key={r.system} className="border-t border-[var(--border)] py-4 first:border-0 first:pt-0">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="serif text-[17px]">{r.systemLabel}</h2>
              <span className="chip">{LEAN_LABEL[r.stance!.lean]}</span>
            </div>
            <p className="mt-1 text-[15.5px] leading-[1.62] text-[var(--text-soft)]">{r.stance!.why}.</p>
            {r.answer ? <p className="mt-1.5 text-[15px] leading-[1.62] text-[var(--muted)]">{r.answer}</p> : null}
          </div>
        ))}
      </section>

      {without.length ? (
        <section className="mt-7 border-t border-[var(--border)] pt-6">
          <p className="eyebrow mb-2">Descriptive only, no lean</p>
          <ul className="space-y-2">
            {without.map((r) => (
              <li key={r.system} className="text-[15px] leading-[1.62] text-[var(--text-soft)]">
                <span className="font-semibold">{r.systemLabel}:</span> {r.headline}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {failed.length ? <div className="banner banner-error mt-3">Could not run: {failed.join(", ")}.</div> : null}

      <section className="banner mt-3">
        <p className="eyebrow mb-1">What this comparison cannot do</p>
        <p className="text-[15px] leading-[1.62]">
          A lean is one classical rule per method, not a forecast. Agreement between methods is not proof, because several of them read the same sky. Tarot is a random draw and is weighted as a weak signal in the wording, not in the count.
        </p>
      </section>
    </div>
  );
}
