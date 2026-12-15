"use client";

import React from "react";
import type { SystemReading } from "@/lib/systems/readings";

export function Result({
  reading,
  onBack,
  onChangeTopic,
}: {
  reading: SystemReading;
  onBack: () => void;
  onChangeTopic: () => void;
}) {
  return (
    <div className="screen px-5">
      <button type="button" className="btn btn-quiet btn-inline mb-2 -ml-2 px-2" onClick={onBack}>
        ← Other readings
      </button>

      <header className="mb-4">
        <div className="flex items-center gap-2">
          <span className="chip chip-active">{reading.systemLabel}</span>
          <span className="chip">{reading.topicLabel}</span>
        </div>
        <h1 className="serif mt-3 text-[27px] leading-[1.15]">{reading.headline}</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--text-soft)]">{reading.summary}</p>
      </header>

      <div className="space-y-3">
        {reading.sections.map((section) => (
          <section key={section.title} className="card p-4">
            <h2 className="serif text-[18px] leading-tight">{section.title}</h2>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-soft)]">
              {section.body}
            </p>
          </section>
        ))}
      </div>

      <section className="card-flat mt-3 p-4">
        <p className="eyebrow mb-2">What this was read from</p>
        <ul className="space-y-1.5">
          {reading.evidence.map((item) => (
            <li key={item} className="flex gap-2 text-[12px] leading-snug text-[var(--muted)]">
              <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-3 text-[11px] leading-relaxed text-[var(--muted)]">{reading.disclaimer}</p>

      <div className="mt-4 space-y-2">
        <button type="button" className="btn btn-primary" onClick={onBack}>
          Read it another way
        </button>
        <button type="button" className="btn btn-secondary" onClick={onChangeTopic}>
          Ask about something else
        </button>
      </div>
    </div>
  );
}
