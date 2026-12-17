"use client";

import React from "react";
import type { SystemId } from "@/lib/systems/catalog";
import { LEARN } from "@/lib/systems/learn";

export function Learn({
  system,
  nativeBack = false,
  onBack,
}: {
  system: SystemId;
  /** Inside Telegram the native header carries the back arrow. */
  nativeBack?: boolean;
  onBack: () => void;
}) {
  const screen = LEARN[system];

  return (
    <div className="screen px-6">
      {nativeBack ? null : (
        <button type="button" className="btn btn-quiet btn-inline mb-2 -ml-2 px-2" onClick={onBack}>
          ← Back
        </button>
      )}

      <header className="mb-3">
        <h1 className="serif t-headline leading-[1.12]">{screen.label}</h1>
      </header>

      <div className="space-y-3">
        <section className="mt-7 border-t border-[var(--border)] pt-6">
          <p className="eyebrow mb-2">What it is</p>
          {screen.what.map((paragraph) => (
            <p key={paragraph.slice(0, 24)} className="mt-1.5 t-body leading-[1.62] text-[var(--text-soft)]">
              {paragraph}
            </p>
          ))}
        </section>

        <section className="mt-7 border-t border-[var(--border)] pt-6">
          <p className="eyebrow mb-2">How it is calculated here</p>
          <ol className="space-y-2.5">
            {screen.method.map((step, index) => (
              <li key={step.step} className="flex gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] t-meta font-semibold text-[var(--accent)]">
                  {index + 1}
                </span>
                <span>
                  <span className="block t-body font-semibold leading-tight">{step.step}</span>
                  <span className="mt-0.5 block t-secondary leading-[1.62] text-[var(--text-soft)]">
                    {step.detail}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-7 border-t border-[var(--border)] pt-6">
          <p className="eyebrow mb-2">Good at</p>
          <ul className="space-y-1.5">
            {screen.goodAt.map((item) => (
              <li key={item} className="flex gap-2 t-secondary leading-[1.62] text-[var(--text-soft)]">
                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[var(--success)]" />
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-7 border-t border-[var(--border)] pt-6">
          <p className="eyebrow mb-2">Cannot do</p>
          <ul className="space-y-1.5">
            {screen.cannot.map((item) => (
              <li key={item} className="flex gap-2 t-secondary leading-[1.62] text-[var(--text-soft)]">
                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[var(--danger)]" />
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="banner">
          <p className="eyebrow mb-1">Before you trust a reading</p>
          <p className="t-secondary leading-[1.62]">{screen.caution}</p>
        </section>
      </div>
    </div>
  );
}
