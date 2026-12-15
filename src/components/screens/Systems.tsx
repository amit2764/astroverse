"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { SYSTEMS, type SystemId } from "@/lib/systems/readings";
import { MethodMark } from "@/components/MethodMark";
import { openFounderChat } from "@/lib/founder";

/** At most seven phase dots, centred on the card that is showing. */
function windowDots(count: number, active: number): number[] {
  const span = Math.min(count, 7);
  const start = Math.max(0, Math.min(active - Math.floor(span / 2), count - span));
  return Array.from({ length: span }, (_, i) => start + i);
}

export function Systems({
  hasName,
  onEditBirth,
  onOpen,
  onDeepDive,
}: {
  hasName: boolean;
  onEditBirth: () => void;
  onOpen: (system: SystemId) => void;
  onDeepDive: () => void;
}) {
  const list = SYSTEMS;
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

  return (
    <div className="screen flex min-h-full flex-col px-0">

      <div className="flex flex-1 flex-col justify-center">
        <div className="px-6">
          <button type="button" className="btn btn-secondary mt-2" onClick={onDeepDive}>
          Deep dive: run every method and compare
          </button>
        </div>
      <div className="carousel flex-1">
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
                <span className="method-main">
                  <span className="method-mark">
                    <MethodMark system={system.id} size={64} />
                  </span>
                  <span className="method-mid">
                    <span className="method-name">{system.label}</span>
                    <span className="method-tagline">{system.tagline}</span>
                  </span>
                </span>
                <span className="method-rule" aria-hidden>✦</span>
                <span className="method-cta">
                  {index !== active
                    ? "Swipe to this one"
                    : system.requiresName && !hasName
                      ? "Add your name"
                      : `Read ${system.label}`}
                </span>
                {index === active ? (
                  <span className="method-foot" aria-hidden>
                    <span className="method-dots">
                      {windowDots(list.length, active).map((dot) => (
                        <span key={dot} className="method-dot" data-on={dot === active} />
                      ))}
                    </span>
                    <span className="method-count">
                      {active + 1} / {list.length}
                    </span>
                  </span>
                ) : null}
              </button>
            </div>
          ))}
          <div className="carousel-slide" data-active={active === list.length}>
            <div className="method-card">
              <span className="method-corner tl">✦</span>
              <span className="method-corner tr">☾</span>
              <span className="method-corner bl">☾</span>
              <span className="method-corner br">✦</span>
              <span className="method-main">
                <span className="method-mark">
                  <svg width="64" height="64" viewBox="0 0 42 42" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 11.5A3.5 3.5 0 0 1 9.5 8h23A3.5 3.5 0 0 1 36 11.5v13a3.5 3.5 0 0 1-3.5 3.5H18l-8 6v-6H9.5A3.5 3.5 0 0 1 6 24.5z" />
                    <path d="M14 15.5h14M14 20.5h9" />
                  </svg>
                </span>
                <span className="method-mid">
                  <span className="method-name">Talk to Founder</span>
                  <span className="method-tagline">A real chat with the person who built this</span>
                </span>
              </span>
              <span className="method-rule" aria-hidden>✦</span>
              <button type="button" className="method-cta" onClick={openFounderChat}>
                Open chat
              </button>
              {active === list.length ? (
                <span className="method-foot" aria-hidden>
                  <span className="method-dots">
                    {windowDots(list.length, active - 1).map((dot) => (
                      <span key={dot} className="method-dot" data-on={false} />
                    ))}
                  </span>
                  <span className="method-count">Talk to Founder</span>
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      </div>
    </div>
  );
}
