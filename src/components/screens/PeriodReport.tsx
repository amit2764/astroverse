"use client";

import { useState } from "react";
import type { DatedLine, LifeArea, PeriodReport, PeriodRow } from "@/lib/systems/periods";

const PILL: Record<string, string> = {
  good: "pill pill-good",
  caution: "pill pill-hold",
  steady: "pill pill-steady",
};

/** The one control every card on these three tabs shares. The face of the card is
 *  the plain sentence; the numbers behind it wait here until they are asked for. */
function Why({ facts }: { facts: string[] }) {
  const [open, setOpen] = useState(false);
  if (!facts.length) return null;
  return (
    <>
      <button
        type="button"
        className="dcard-explore"
        aria-expanded={open}
        onClick={() => setOpen((was) => !was)}
      >
        {open ? "Hide the reasoning" : "Explore why \u2192"}
      </button>
      <div className="dcard-why" hidden={!open}>
        {facts.map((fact) => (
          <p key={fact} className="dcard-line">
            {fact}
          </p>
        ))}
      </div>
    </>
  );
}

/** One card: a plain sentence on the face, the computation behind the control. */
function Card({
  title,
  pill,
  tone = "steady",
  plain,
  facts,
}: {
  title: string;
  pill?: string;
  tone?: string;
  plain: string;
  facts: string[];
}) {
  return (
    <div className="list-card">
      <div className="flex items-baseline justify-between gap-2">
        <p className="list-card-title">{title}</p>
        {pill ? <span className={`${PILL[tone] ?? PILL.steady} shrink-0`}>{pill}</span> : null}
      </div>
      <p className="mt-2 t-body leading-[1.5] text-[var(--text)]">{plain}</p>
      <Why facts={facts} />
    </div>
  );
}

/** The heading counts what is actually there: a list of one is not "two things". */
function countTitle(count: number, verb: string): string {
  if (!count) return `Nothing to ${verb}`;
  if (count === 1) return `One thing to ${verb}`;
  if (count === 2) return `Two things to ${verb}`;
  return `${count} things to ${verb}`;
}

/** Two dated actions, each with the dates it belongs to. */
function LinesCard({
  title,
  lines,
  empty,
  tone,
}: {
  title: string;
  lines: DatedLine[];
  empty: string;
  tone: string;
}) {
  return (
    <div className="list-card">
      <p className="list-card-title">{title}</p>
      {lines.length ? (
        <ul className="mt-3">
          {lines.map((line) => (
            <li key={`${line.dates}-${line.text}`} className="mt-2.5 first:mt-0">
              <div className="flex items-baseline gap-2">
                <span className={`${PILL[line.tone] ?? PILL.steady} shrink-0`}>{line.dates}</span>
                <span className="t-body leading-[1.45] text-[var(--text)]">{line.text}</span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 t-body leading-[1.5] text-[var(--text-soft)]">{empty}</p>
      )}
      <Why facts={lines.flatMap((line) => line.facts).slice(0, 4)} />
    </div>
  );
}

function RowCard({ row }: { row: PeriodRow }) {
  return (
    <Card title={row.title} pill={row.dates} tone={row.tone} plain={row.meaning} facts={row.facts} />
  );
}

function AreaCard({ area }: { area: LifeArea }) {
  return (
    <Card title={area.area} pill={area.dates} tone={area.tone} plain={area.text} facts={area.facts} />
  );
}

/** Weekly: seven days, the steadiest, the one to watch, and the two things to do
 *  and to leave alone, each dated. */
function Weekly({ report }: { report: PeriodReport }) {
  const week = report.week;
  if (!week) return null;
  return (
    <>
      <p className="eyebrow">{report.rangeLabel}</p>
      <div className="week-strip" role="list" aria-label="The next seven days">
        {week.strip.map((day) => (
          <div key={day.date} className="week-cell" data-tone={day.tone} role="listitem">
            <span className="week-dow">{day.weekday}</span>
            <span className="week-num">{day.dayNum}</span>
            <span className="week-label">{day.label}</span>
          </div>
        ))}
      </div>
      <div className="mt-3">
        <Card title="The steadiest day" pill="Best" tone="good" plain={week.bestPlain} facts={week.best.facts} />
        <Card title="The day to watch" pill="Watch" tone="caution" plain={week.watchPlain} facts={week.watch.facts} />
        <LinesCard
          title={countTitle(week.actions.length, "do")}
          lines={week.actions}
          empty="Nothing in these dates favours one thing over another."
          tone="good"
        />
        <LinesCard
          title={countTitle(week.cautions.length, "hold off")}
          lines={week.cautions}
          empty="Nothing exact is working against you in these dates."
          tone="caution"
        />
      </div>
    </>
  );
}

/** Monthly: the month's themes, three areas of life, and the two moon turns. */
function Monthly({ report }: { report: PeriodReport }) {
  const month = report.month;
  if (!month) return null;
  return (
    <>
      <p className="eyebrow">{report.rangeLabel}</p>
      <p className="eyebrow mt-5">The month&apos;s turning points</p>
      <div className="mt-2">
        {report.rows.slice(0, 4).map((row) => (
          <RowCard key={`${row.start}-${row.title}`} row={row} />
        ))}
      </div>
      <p className="eyebrow mt-5">Work, money and people</p>
      <div className="mt-2">
        {month.areas.map((area) => (
          <AreaCard key={area.area} area={area} />
        ))}
      </div>
      <p className="eyebrow mt-5">The moon&apos;s two turns</p>
      <div className="mt-2">
        {month.turns.length ? (
          month.turns.map((turn) => (
            <Card
              key={turn.dates}
              title={turn.headline}
              pill={turn.kind}
              tone="steady"
              plain={turn.text}
              facts={turn.facts}
            />
          ))
        ) : (
          <Card
            title="No moon turn lands this month"
            plain="The month runs between one new moon and the next without a full moon inside it."
            facts={[]}
          />
        )}
      </div>
    </>
  );
}

/** Yearly: four quarters on the face, and the stretch the sky supports most. */
function Yearly({ report }: { report: PeriodReport }) {
  const year = report.year;
  if (!year) return null;
  return (
    <>
      <p className="eyebrow">{report.rangeLabel}</p>
      <div className="mt-2">
        {year.quarters.map((quarter) => (
          <Card
            key={quarter.range}
            title={`${quarter.title} · ${quarter.range}`}
            pill={quarter.pill}
            tone={quarter.tone}
            plain={`${quarter.line1} ${quarter.line2}`}
            facts={quarter.facts}
          />
        ))}
        <Card
          title="The best window"
          pill={year.best.dates}
          tone="good"
          plain={year.best.text}
          facts={year.best.facts}
        />
      </div>
    </>
  );
}

/** The three longer periods. Each tab answers its own question, in its own shape,
 *  and every card on it is a plain sentence with the computation behind it. */
export function PeriodReportView({ report }: { report: PeriodReport }) {
  return (
    <div className="period-view">
      {report.period === "Weekly" ? <Weekly report={report} /> : null}
      {report.period === "Monthly" ? <Monthly report={report} /> : null}
      {report.period === "Yearly" ? <Yearly report={report} /> : null}
      {report.verification.length ? (
        <div className="mt-5 border-t border-[var(--border)] pt-4">
          <p className="t-secondary leading-[1.5] text-[var(--muted)]">
            Every date here is computed from the ephemeris for this window.
          </p>
          <Why facts={report.verification} />
        </div>
      ) : null}
    </div>
  );
}
