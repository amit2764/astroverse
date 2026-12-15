"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { SYSTEMS, type SystemId, type Topic } from "@/lib/systems/readings";
import { MethodMark } from "@/components/MethodMark";

/** At most seven phase dots, centred on the card that is showing. */
function windowDots(count: number, active: number): number[] {
  const span = Math.min(count, 7);
  const start = Math.max(0, Math.min(active - Math.floor(span / 2), count - span));
  return Array.from({ length: span }, (_, i) => start + i);
}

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
  const list = SYSTEMS.filter((system) => !system.requiresName || hasName);
  const [active, setActive] = useState(0);
  const trackRef = useRef<HTMLDivElement | null>(null);

  // The active card is whichever slide sits nearest the middle of the track.
  const sync = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const centre = track.scrollLeft + track.clientWidth / 2;
    let best = 0;
    let bestGap = Infinity;
    Array.from(track.children).forEach((child, index) => {
      const el = child as HTMLElement;
      const mid = el.offsetLeft + el.offsetWidth / 2;
      const gap = Math.abs(mid - centre);
      if (gap < bestGap) {
        bestGap = gap;
        best = index;
      }
    });
    setActive(best);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    sync();
    track.addEventListener("scroll", sync, { passive: true });
    return () => track.removeEventListener("scroll", sync);
  }, [sync]);

  function goTo(index: number) {
    const track = trackRef.current;
    if (!track) return;
    const el = track.children[index] as HTMLElement | undefined;
    if (!el) return;
    track.scrollTo({ left: el.offsetLeft - (track.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  }

  const current = list[active] ?? list[0];

  return (
    <div className="screen px-0">
      <div className="px-5">
        <button type="button" className="btn btn-quiet btn-inline mb-1 -ml-2 px-2" onClick={onBack}>
          ← All questions
        </button>
        <header className="mb-1">
          <p className="eyebrow">{topic.label}</p>
          <h1 className="serif mt-1 text-[26px] leading-tight">{topic.question}</h1>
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
      </div>

      <div className="carousel">
        <div className="sky-art" aria-hidden>
          <svg className="rays" width="360" height="150" viewBox="0 0 360 150" fill="none" stroke="currentColor" strokeWidth="1">
            <circle cx="180" cy="150" r="42" />
            <circle cx="180" cy="150" r="60" opacity="0.6" />
            {Array.from({ length: 15 }, (_, i) => {
              const a = Math.PI + (i / 14) * Math.PI;
              return (
                <line key={i} x1={180 + Math.cos(a) * 66} y1={150 + Math.sin(a) * 66} x2={180 + Math.cos(a) * 108} y2={150 + Math.sin(a) * 108} />
              );
            })}
          </svg>
          <svg className="planet-a" width="52" height="52" viewBox="0 0 52 52" fill="none" stroke="currentColor" strokeWidth="1">
            <circle cx="26" cy="26" r="11" />
            <ellipse cx="26" cy="26" rx="24" ry="7" transform="rotate(-18 26 26)" />
          </svg>
          <svg className="planet-b" width="46" height="46" viewBox="0 0 46 46" fill="none" stroke="currentColor" strokeWidth="1">
            <circle cx="23" cy="23" r="8" />
            <path d="M23 3v6M23 37v6M3 23h6M37 23h6M9 9l4 4M33 33l4 4M37 9l-4 4M13 33l-4 4" />
          </svg>
          <svg className="clouds" width="300" height="54" viewBox="0 0 300 54" fill="none" stroke="currentColor" strokeWidth="1">
            <path d="M6 40c10-14 26-14 36-4 6-12 24-14 32-2 10-6 24-2 26 8" />
            <path d="M196 44c8-12 22-12 30-4 6-10 20-12 28-2" opacity="0.7" />
          </svg>
        </div>
        <div className="carousel-track" ref={trackRef}>
          {list.map((system, index) => (
            <div key={system.id} className="carousel-slide" data-active={index === active}>
              <button
                type="button"
                className="method-card"
                aria-label={`${system.label}: ${system.tagline}`}
                onClick={() => {
                  if (index === active) onOpen(system.id);
                  else goTo(index);
                }}
              >
                <span className="method-corner tl">✦</span>
                <span className="method-corner tr">☾</span>
                <span className="method-corner bl">☾</span>
                <span className="method-corner br">✦</span>
                <span className="method-mark">
                  <MethodMark system={system.id} size={42} />
                </span>
                <span className="method-name">{system.label}</span>
                <span className="method-tagline">{system.tagline}</span>
                <span className="method-rule" aria-hidden>✦</span>
                <span className="method-cta">
                  {index === active ? `Read ${system.label}` : "Swipe to this one"}
                </span>
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="moon-dots" role="tablist" aria-label="Reading methods">
        {windowDots(list.length, active).map((index) => (
          <button
            key={index}
            type="button"
            role="tab"
            className="moon-dot"
            aria-selected={index === active}
            aria-label={list[index]?.label ?? `Method ${index + 1}`}
            data-phase={index % 8}
            data-on={index === active}
            onClick={() => goTo(index)}
          />
        ))}
      </div>

      <div className="px-5">
        <p className="mt-3 text-center text-[14.5px] leading-[1.62] text-[var(--muted)]">
          {active + 1} of {list.length}. Swipe the cards, or tap the middle one to open it.
        </p>

        {current ? (
          <>
            <button
              type="button"
              className="btn btn-primary mt-3"
              onClick={() => onOpen(current.id)}
            >
              Read {current.label}
            </button>
            <p className="mt-2 text-[15.5px] leading-[1.62] text-[var(--text-soft)]">{current.detail}</p>
            <button
              type="button"
              className="mt-3 flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border)] px-4 text-[15px] font-semibold text-[var(--accent)]"
              onClick={() => onLearn(current.id)}
            >
              What {current.label} can and cannot do →
            </button>
          </>
        ) : null}

        <button type="button" className="btn btn-secondary mt-4" onClick={onDeepDive}>
          Deep dive: run every method and compare
        </button>
      </div>
    </div>
  );
}
