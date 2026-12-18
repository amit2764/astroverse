"use client";
import { withProof } from "@/lib/pay/proof";

import React, { useEffect, useMemo, useState } from "react";
import { pillBand, verdictKind } from "@/lib/systems/verdict";
import { distinctLines, nameList, rulingOf, type VoteSide } from "@/lib/systems/compare";
import { drawKindOf, drawSeed } from "@/lib/draws";
import { Spinner } from "@/components/ui";
import { SYSTEMS, type SystemId, type SystemReading, type Topic } from "@/lib/systems/catalog";
import type { BirthPayload } from "./Today";

/** The word a row's badge carries: the side the card counted, not the method's own phrasing. */
const SIDE_WORD: Record<VoteSide, string> = { yes: "YES", hold: "HOLD", no: "NO", mixed: "MIXED" };

/** Every method now carries a verdict, so the compare view reads those instead of a stance. */
function leanOf(r: SystemReading): "supportive" | "mixed" | "challenging" | null {
  return r.verdict?.lean ?? r.stance?.lean ?? null;
}

/**
 * Every method, one question.
 *
 * The screen answers the question once, at the top, and then shows the fifteen
 * answers it was built from. The card is a ruling, not a tally: a rule decides
 * which way the field went, the rule is printed on the card, and the counts sit
 * beside it so the reader can check the ruling rather than trust it. Each row
 * below is one method, folded to the single line it adds, opening on tap.
 */
export function DeepDive({
  topic,
  birth,
  nativeBack = false,
  onBack,
  onOpenMethod,
}: {
  topic: Topic;
  birth: BirthPayload | null;
  /** Inside Telegram the native header carries the back arrow. */
  nativeBack?: boolean;
  onBack: () => void;
  /** Opens one method's full reading, where the screen that owns readings can. */
  onOpenMethod?: (system: SystemId) => void;
}) {
  const [readings, setReadings] = useState<SystemReading[] | null>(null);
  const [failed, setFailed] = useState<string[]>([]);
  const [filter, setFilter] = useState<"all" | VoteSide>("all");
  const [open, setOpen] = useState<string | null>(null);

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
              body: JSON.stringify(withProof({ birth, topic: topic.id, system: s.id, drawSeed: kind ? drawSeed(topic.id, kind) : undefined })),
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

  // The votes are the badges the reader sees, in the order the screen lists them, so
  // the names on the card are the names in the rows below it.
  const answered = useMemo(() => (readings ?? []).filter((r) => Boolean(r.verdict)), [readings]);
  const ruling = useMemo(
    () => rulingOf(answered.map((r) => ({ label: r.systemLabel, pill: r.verdict!.pill })), topic.id),
    [answered, topic.id]
  );
  const lines = useMemo(
    () =>
      distinctLines(
        answered.map((r) => ({
          key: r.system,
          label: r.systemLabel,
          pill: r.verdict!.pill,
          headline: r.verdict!.headline,
          when: r.verdict!.when,
          basis: r.verdict!.basis,
          takeaway: r.verdict!.takeaway,
          answer: r.answer,
        }))
      ),
    [answered]
  );

  if (!birth) return <div className="screen px-6"><p className="mt-6 t-body text-[var(--muted)]">Add your birth details first.</p></div>;
  if (!readings) return <div className="screen flex items-center justify-center px-6"><Spinner label="Running every method" /></div>;

  const without = readings.filter((r) => leanOf(r) === null);
  // A pill that opens an empty list is a dead end, so a side with no votes gets none.
  const filterChoices: Array<{ key: "all" | VoteSide; label: string; count: number }> = [
    { key: "all", label: "All", count: answered.length },
    { key: "yes", label: "Yes", count: ruling.counts.yes },
    { key: "hold", label: "Hold", count: ruling.counts.hold },
    { key: "no", label: "No", count: ruling.counts.no },
  ];
  const filters = filterChoices.filter((entry) => entry.key === "all" || entry.count > 0);
  if (ruling.counts.mixed) filters.push({ key: "mixed", label: "Mixed", count: ruling.counts.mixed });
  const rows = filter === "all" ? answered : answered.filter((r) => verdictKind(r.verdict!.pill) === filter);
  const voteLabel = (
    [
      ruling.counts.yes ? `${ruling.counts.yes} yes` : "",
      ruling.counts.hold ? `${ruling.counts.hold} hold` : "",
      ruling.counts.no ? `${ruling.counts.no} no` : "",
      ruling.counts.mixed ? `${ruling.counts.mixed} mixed` : "",
    ].filter(Boolean) as string[]
  ).join(", ");

  return (
    <div className="screen px-6">
      {nativeBack ? null : (
        <button type="button" className="btn btn-quiet btn-inline mb-2 -ml-2 px-2" onClick={onBack}>← Back</button>
      )}
      <header className="mb-3">
        <h1 className="serif t-headline leading-[1.12]">Every method, one question</h1>
      </header>

      <section className="ruling-card" aria-label="The ruling">
        <div className="ruling-top">
          <span className="ruling-kicker">{ruling.kicker}</span>
          <span className="ruling-meta">
            {ruling.valid} method{ruling.valid === 1 ? "" : "s"}
            {ruling.counts.mixed ? `, ${ruling.counts.mixed} mixed` : ""}
          </span>
        </div>

        <span className="verdict-pill ruling-pill" data-band={ruling.band === "none" ? "hold" : ruling.band}>
          {ruling.pill}
        </span>
        <p className="ruling-bottom">{ruling.bottomLine}</p>

        <div className="vote-bar" role="img" aria-label={voteLabel}>
          {(["yes", "hold", "no", "mixed"] as VoteSide[])
            .filter((side) => ruling.counts[side] > 0)
            .map((side) => (
              <span key={side} className="vote-seg" data-side={side} style={{ flexGrow: ruling.counts[side] }} />
            ))}
          {/* Where no mixed vote exists the bar is the whole field, so the line marks the
              smallest share that rules alone: it is the rule, drawn. */}
          {ruling.counts.mixed === 0 ? (
            <span
              className="vote-half"
              aria-hidden
              style={{ left: `${(ruling.threshold / Math.max(ruling.valid, 1)) * 100}%` }}
            />
          ) : null}
        </div>
        {/* The count and the names on one line per side: the bar says how much, this
            says who, and neither repeats the other. */}
        <div className="vote-sides">
          {(["yes", "hold", "no", "mixed"] as VoteSide[])
            .filter((side) => side !== "mixed" || ruling.counts.mixed > 0)
            .map((side) => (
              <p key={side} className="vote-side" data-side={side}>
                <i aria-hidden />
                <b>{side === "mixed" ? "Mixed" : side === "yes" ? "Yes" : side === "hold" ? "Hold" : "No"}</b>
                <span className="vote-count">{ruling.counts[side]}</span>
                {ruling.counts[side] ? <span className="vote-names">{nameList(ruling.sides[side], 2)}</span> : null}
              </p>
            ))}
        </div>

        <dl className="ruling-brief">
          <div>
            <dt>This week</dt>
            <dd>{ruling.thisWeek}</dd>
          </div>
          <div>
            <dt>Defer</dt>
            <dd>{ruling.defer}</dd>
          </div>
          <div>
            <dt>Deciding</dt>
            <dd>{ruling.deciding}</dd>
          </div>
        </dl>

        {ruling.ruleLine ? <p className="ruling-rule">{ruling.ruleLine}</p> : null}
      </section>

      <div className="filter-row" role="group" aria-label="Show methods by their vote">
        {filters.map((entry) => (
          <button
            key={entry.key}
            type="button"
            className="chip filter-chip"
            data-on={filter === entry.key}
            aria-pressed={filter === entry.key}
            onClick={() => setFilter(entry.key)}
          >
            {entry.label}
            <span className="filter-count">{entry.count}</span>
          </button>
        ))}
      </div>

      <section className="method-list">
        {rows.map((r) => {
          const verdict = r.verdict!;
          const verdictSide = verdictKind(verdict.pill);
          const isOpen = open === r.system;
          return (
            <div key={r.system} className="method-row" data-open={isOpen}>
              <button
                type="button"
                className="method-row-head"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : r.system)}
              >
                <span className="method-row-title">
                  <span className="serif method-row-name">{r.systemLabel}</span>
                  {isOpen ? null : <span className="method-row-line">{lines[r.system]}</span>}
                </span>
                <span className="verdict-pill shrink-0" data-band={verdictSide}>{SIDE_WORD[verdictSide]}</span>
                <span className="method-row-caret" aria-hidden>{isOpen ? "−" : "+"}</span>
              </button>

              {isOpen ? (
                <div className="method-row-body">
                  {/* The method's own word for its answer, kept here rather than on the
                      badge: the badge has to agree with the count on the card, and this
                      is where the reader is asking what this method actually said. */}
                  <div className="method-row-verdict">
                    <span className="verdict-pill" data-band={pillBand(verdict.pill)}>{verdict.pill}</span>
                    <span className="method-row-qualifier">{verdict.qualifier}</span>
                  </div>
                  <p>{verdict.takeaway}</p>
                  <dl className="ruling-brief">
                    <div>
                      <dt>When</dt>
                      <dd>{verdict.when}</dd>
                    </div>
                    {verdict.whom ? (
                      <div>
                        <dt>Whom</dt>
                        <dd>{verdict.whom}</dd>
                      </div>
                    ) : null}
                    {verdict.basis ? (
                      <div>
                        <dt>Why</dt>
                        <dd>{verdict.basis}</dd>
                      </div>
                    ) : null}
                  </dl>
                  {onOpenMethod ? (
                    <button type="button" className="method-row-open" onClick={() => onOpenMethod(r.system)}>
                      Open the full reading
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </section>

      {without.length ? (
        <section className="mt-6 border-t border-[var(--border)] pt-6">
          <p className="eyebrow mb-2">Descriptive only, no lean</p>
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
          Each method answers from one classical rule, not from a forecast. When several agree it is a useful check rather than proof, because some of them are reading the same sky. Tarot is a random draw, so it is worded as a weak signal instead of being counted heavily.
        </p>
      </section>
    </div>
  );
}
