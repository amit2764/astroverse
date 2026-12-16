"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { Decision } from "@/lib/astrology/decisions";

const TONE: Record<string, string> = {
  Yes: "text-[var(--accent)]",
  Hold: "text-[var(--muted)]",
  No: "text-[var(--text)]",
};

const ADVANCE_MS = 5200;

/**
 * The swipe mechanics shared by both carousels: one card at a time, the next
 * one peeking at the edge so it is obviously swipeable, dots underneath, and it
 * advances itself while nobody is touching it. A finger on it stops the clock
 * instead of fighting the swipe, and it picks up where it left off.
 *
 * The cards themselves are passed in, so the landing page can carry question
 * cards and the Readings screen can carry topic cards with their own artwork,
 * while the behaviour stays identical.
 */
export function AutoCarousel<T>({
  items,
  renderItem,
  getKey,
  onPick,
  label,
  className = "qcarousel",
}: {
  items: T[];
  renderItem: (item: T, index: number, active: boolean) => React.ReactNode;
  getKey: (item: T) => string;
  onPick?: (item: T, index: number) => void;
  label: string;
  className?: string;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const count = items.length;

  const sync = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const centre = track.scrollLeft + track.clientWidth / 2;
    let best = 0;
    let bestGap = Infinity;
    Array.from(track.children).forEach((child, index) => {
      const el = child as HTMLElement;
      const gap = Math.abs(el.offsetLeft + el.offsetWidth / 2 - centre);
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

  const goTo = useCallback((index: number) => {
    const track = trackRef.current;
    const el = track?.children[index] as HTMLElement | undefined;
    if (!track || !el) return;
    track.scrollTo({ left: el.offsetLeft - (track.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (count < 2 || held) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActive((current) => {
        const next = (current + 1) % count;
        // A slow phone must not advance onto a card whose artwork is still
        // arriving: the card waits for its picture instead of the other way
        // round, and the next tick picks it up once the picture is there.
        const slide = trackRef.current?.children[next] as HTMLElement | undefined;
        const pictures = slide ? Array.from(slide.querySelectorAll("img")) : [];
        if (pictures.some((img) => !img.complete)) return current;
        goTo(next);
        return current;
      });
    }, ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [count, held, goTo]);

  if (!count) return null;

  return (
    <section className={className} aria-label={label}>
      <div
        className={`${className}-track`}
        ref={trackRef}
        onPointerDown={() => setHeld(true)}
        onPointerUp={() => setHeld(false)}
        onPointerCancel={() => setHeld(false)}
        onPointerLeave={() => setHeld(false)}
      >
        {items.map((item, index) => (
          <div key={getKey(item)} className={`${className}-slide`} data-active={index === active}>
            {renderItem(item, index, index === active)}
          </div>
        ))}
      </div>
      <div className={`${className}-dots`} aria-hidden>
        {items.map((item, index) => (
          <span key={getKey(item)} className={`${className}-dot`} data-on={index === active} />
        ))}
      </div>
    </section>
  );
}

/** The landing page card: the question, the verdict, and the reason it says so. */
export function QuestionCard({
  decision,
  active,
  onOpen,
  onFocus,
}: {
  decision: Decision;
  active: boolean;
  onOpen?: () => void;
  onFocus?: () => void;
}) {
  return (
    <button
      type="button"
      className="qcard"
      aria-label={`${decision.question}: ${decision.verdict}`}
      onClick={() => (active ? onOpen?.() : onFocus?.())}
    >
      <span className="qcard-question">{decision.question}</span>
      <span className={`qcard-verdict ${TONE[decision.verdict]}`}>{decision.verdict}</span>
      <span className="qcard-reason">{decision.reason}</span>
    </button>
  );
}
