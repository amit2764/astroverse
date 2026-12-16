"use client";

import { useState } from "react";
import type { DatedLine, PeriodReport, PeriodRow, QuarterRow } from "@/lib/systems/periods";

const PILL: Record<string, string> = {
  good: "pill pill-good",
  caution: "pill pill-hold",
  steady: "pill pill-steady",
};

/** One dated window: the badge is the dates, and everything after it is what those
 *  dates are for. No row is allowed to print without them. */
function Row({ row }: { row: PeriodRow }) {
  return (
    <li className="mt-3 first:mt-0">
      <div>
        <div className="flex items-baseline gap-2">
          <span className={`${PILL[row.tone] ?? PILL.steady} shrink-0`}>{row.dates}</span>
          <span className="t-body font-semibold text-[var(--text)]">{row.title}</span>
        </div>
        <p className="mt-1 t-secondary leading-[1.55] text-[var(--text-soft)]">{row.meaning}</p>
      </div>
    </li>
  );
}

function ActionLine({ line }: { line: DatedLine }) {
  return (
    <li className="mt-2.5 first:mt-0">
      <div>
        <div className="flex items-baseline gap-2">
          <span className={`${PILL[line.tone] ?? PILL.steady} shrink-0`}>{line.dates}</span>
          <span className="t-body leading-[1.45] text-[var(--text)]">{line.text}</span>
        </div>
      </div>
    </li>
  );
}

function QuarterCard({ quarter }: { quarter: QuarterRow }) {
  return (
    <div className="list-card">
      <div className="flex items-baseline justify-between gap-2">
        <p className="list-card-title">
          {quarter.title} · {quarter.range}
        </p>
        <span className={`${PILL[quarter.tone] ?? PILL.steady} shrink-0`}>{quarter.decision}</span>
      </div>
      <p className="mt-2 t-secondary font-semibold text-[var(--text)]">{quarter.driver}</p>
      <p className="mt-1 t-secondary leading-[1.55] text-[var(--text-soft)]">{quarter.text}</p>
    </div>
  );
}

/** The three longer periods, each printed from its own window: a dated header, the
 *  windows that carry dates, and the exact degrees kept one tap away. */
export function PeriodReportView({ report }: { report: PeriodReport }) {
  const [open, setOpen] = useState(false);
  const quarterly = Boolean(report.quarters?.length);

  return (
    <div>
      <p className="eyebrow">{report.rangeLabel}</p>

      {quarterly ? (
        <>
          <p className="mt-2 t-body leading-[1.5] text-[var(--text)]">{report.headline}</p>
          <div className="mt-3 space-y-2">
            {report.quarters!.map((q) => (
              <QuarterCard key={q.start} quarter={q} />
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="list-card mt-2">
            <p className="list-card-title">{report.keyTitle}</p>
            <p className="mt-2 t-body leading-[1.5] text-[var(--text)]">{report.keySummary}</p>
            <ul className="mt-3">
              {report.rows.map((row) => (
                <Row key={`${row.start}-${row.title}`} row={row} />
              ))}
            </ul>
          </div>

          {report.cautionRows?.length ? (
            <div className="list-card">
              <p className="list-card-title">Caution windows</p>
              <ul className="mt-3">
                {report.cautionRows.map((row) => (
                  <Row key={`${row.start}-${row.title}`} row={row} />
                ))}
              </ul>
            </div>
          ) : null}

          {report.focus?.length ? (
            <div className="list-card">
              <p className="list-card-title">Core focus</p>
              <ul className="mt-3">
                {report.focus.map((row) => (
                  <li key={`${row.start}-${row.title}`} className="mt-3 first:mt-0">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className={`${PILL[row.tone] ?? PILL.steady} shrink-0`}>{row.dates}</span>
                        <span className="t-body font-semibold text-[var(--text)]">{row.title}</span>
                        <span className="t-secondary text-[var(--muted)]">{row.pill}</span>
                      </div>
                      <p className="mt-1 t-secondary leading-[1.55] text-[var(--text-soft)]">{row.meaning}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {report.period === "Weekly" ? (
            <>
              <div className="list-card">
                <p className="list-card-title">Good for</p>
                <ul className="mt-3">
                  {report.good.length ? (
                    report.good.map((line) => <ActionLine key={`${line.dates}-${line.text}`} line={line} />)
                  ) : (
                    <li className="t-secondary leading-[1.5] text-[var(--text-soft)]">
                      <span>Nothing in these dates favours one thing over another.</span>
                    </li>
                  )}
                </ul>
              </div>
              <div className="list-card">
                <p className="list-card-title">Hold off on</p>
                <ul className="mt-3">
                  {report.hold.length ? (
                    report.hold.map((line) => <ActionLine key={`${line.dates}-${line.text}`} line={line} />)
                  ) : (
                    <li className="t-secondary leading-[1.5] text-[var(--text-soft)]">
                      <span>Nothing exact is working against you in these dates.</span>
                    </li>
                  )}
                </ul>
              </div>
            </>
          ) : null}
        </>
      )}

      <button
        type="button"
        className="mt-7 flex w-full items-center justify-between border-t border-[var(--border)] pt-5 text-left"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="t-secondary font-semibold text-[var(--text-soft)]">See ephemeris verification</span>
        <span className="t-secondary shrink-0 text-[var(--muted)]">{open ? "−" : "+"}</span>
      </button>
      {open ? (
        <ul className="mt-3 space-y-1.5">
          {report.verification.map((line) => (
            <li key={line} className="t-secondary leading-[1.5] text-[var(--muted)]">
              {line}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
