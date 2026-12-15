"use client";

import React from "react";
import { SYSTEMS, type SystemId, type Topic } from "@/lib/systems/readings";
import { MethodMark } from "@/components/MethodMark";

export function Systems({
  topic,
  hasName,
  birthSummary,
  onEditBirth,
  onOpen,
  onDeepDive,
  onBack,
}: {
  topic: Topic;
  hasName: boolean;
  birthSummary: string;
  onEditBirth: () => void;
  onOpen: (system: SystemId) => void;
  onDeepDive: () => void;
  onBack: () => void;
}) {
  const list = SYSTEMS.filter((system) => !system.requiresName || hasName);

  return (
    <div className="screen px-0">
      <div className="px-5">
        <button type="button" className="btn btn-quiet btn-inline mb-1 -ml-2 px-2" onClick={onBack}>
          ← All questions
        </button>
        <header className="mb-3">
          <h1 className="card serif px-4 py-3 text-[23px] leading-[1.2]">{topic.question}</h1>
          <button
            type="button"
            onClick={onEditBirth}
            className="mt-2 flex min-h-[44px] w-full items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-left transition active:opacity-70"
          >
            <span className="min-w-0 flex-1 truncate text-[14px] text-[var(--text-soft)]">
              {birthSummary.replace(/\.$/, "")}
            </span>
            <span className="shrink-0 text-[13px] font-semibold text-[var(--accent)]">Edit</span>
          </button>
        </header>

        <div className="cat-grid">
          {list.map((system) => (
            <button
              key={system.id}
              type="button"
              className="cat-card"
              aria-label={system.label}
              onClick={() => onOpen(system.id)}
            >
              <span className="cat-disc">
                <MethodMark system={system.id} size={26} />
              </span>
              <span className="cat-label">{system.label}</span>
            </button>
          ))}
        </div>

        <button type="button" className="btn btn-secondary mt-4" onClick={onDeepDive}>
          Deep dive: run every method and compare
        </button>
      </div>
    </div>
  );
}
