"use client";

import React, { useState } from "react";
import { SYSTEMS, type SystemId, type Topic } from "@/lib/systems/readings";
import { Spinner } from "@/components/ui";

export function Systems({
  topic,
  hasName,
  birthSummary,
  onEditBirth,
  onOpen,
  onLearn,
  onDeepDive,
  onBack,
}: {
  topic: Topic;
  hasName: boolean;
  birthSummary: string;
  onEditBirth: () => void;
  onOpen: (system: SystemId) => void;
  onLearn: (system: SystemId) => void;
  onDeepDive: () => void;
  onBack: () => void;
}) {
  const [busy, setBusy] = useState<SystemId | null>(null);

  return (
    <div className="screen px-5">
      <button type="button" className="btn btn-quiet btn-inline mb-2 -ml-2 px-2" onClick={onBack}>
        ← All questions
      </button>

      <header className="mb-5">
        <p className="eyebrow">{topic.label}</p>
        <h1 className="serif mt-1 text-[30px] leading-tight">{topic.question}</h1>
        <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--muted)]">
          {birthSummary}{" "}
          <button type="button" className="font-semibold underline" onClick={onEditBirth}>
            edit
          </button>
        </p>
      </header>

      <button type="button" className="btn btn-primary mb-3" onClick={onDeepDive}>
        Deep dive: run every method and compare
      </button>

      <div className="space-y-3">
        {SYSTEMS.filter((system) => !system.requiresName || hasName).map((system) => (
          <div key={`${system.id}-wrap`}>
          <button
            key={system.id}
            type="button"
            disabled={busy !== null}
            onClick={() => {
              setBusy(system.id);
              onOpen(system.id);
            }}
            className="card flex w-full items-center gap-3.5 p-4 text-left transition active:scale-[0.995] disabled:opacity-60"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--surface-2)] text-[15px] font-semibold text-[var(--accent)]">
              {system.label.slice(0, 1)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15.5px] font-semibold">{system.label}</span>
              <span className="mt-0.5 block text-[11.5px] text-[var(--accent)]">{system.tagline}</span>
              <span className="mt-1 block text-[12px] leading-snug text-[var(--muted)]">
                {system.detail}
              </span>
            </span>
            {busy === system.id ? (
              <span className="spinner shrink-0 text-[var(--accent)]" aria-hidden />
            ) : (
              <span className="shrink-0 text-[var(--muted)]">→</span>
            )}
          </button>
            <button
              type="button"
              className="mt-1 mb-1 w-full px-2 text-left text-[11.5px] font-semibold text-[var(--accent)]"
              onClick={() => onLearn(system.id)}
            >
              What {system.label} can and cannot do →
            </button>
          </div>
        ))}
      </div>

      <p className="mt-5 text-center text-[11px] leading-relaxed text-[var(--muted)]">
        Every system reads the same birth moment, computed on the server. Nothing here is
        pre-written.
      </p>

      {busy ? (
        <div className="mt-3 flex justify-center">
          <Spinner label="Reading your chart" />
        </div>
      ) : null}
    </div>
  );
}
