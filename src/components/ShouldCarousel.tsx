"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import type { Decision } from "@/lib/astrology/decisions";
import { cap } from "@/lib/text";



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

  /** Move one card either way. The dots follow because the index is set here as
   *  well as by the scroll listener: a click should light the next dot at once,
   *  not only once the smooth scroll has landed. */
  const move = useCallback(
    (delta: number) => {
      if (count < 2) return;
      setActive((current) => {
        const next = (current + delta + count) % count;
        goTo(next);
        return next;
      });
    },
    [count, goTo]
  );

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
    <section
      className={className}
      aria-label={label}
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          move(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          move(1);
        }
      }}
    >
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
      {count > 1 ? (
        <div className={`${className}-nav`}>
          <button
            type="button"
            className={`${className}-navbtn`}
            aria-label="Previous card"
            onClick={() => move(-1)}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M10 3 5 8l5 5" />
            </svg>
          </button>
          <button
            type="button"
            className={`${className}-navbtn`}
            aria-label="Next card"
            onClick={() => move(1)}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M6 3l5 5-5 5" />
            </svg>
          </button>
        </div>
      ) : null}
    </section>
  );
}

/** The landing page card: the question, the answer word, and the shortest true
 *  reason. The rest of the reason waits behind a tap rather than sitting on the
 *  card as a paragraph. */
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
  const [open, setOpen] = React.useState(false);
  const first = decision.lines[0] ?? "";
  const rest = decision.lines.slice(1);

  return (
    <div className="qcard" data-open={open}>
      <button
        type="button"
        className="qcard-tap"
        aria-expanded={open}
        aria-label={`${decision.question}: ${decision.verdict}`}
        onClick={() => {
          if (!active) {
            onFocus?.();
            return;
          }
          setOpen((was) => !was);
        }}
      >
        <span className="qcard-question">{decision.question}</span>
        <span className="qcard-badge" data-verdict={decision.verdict}>
          {decision.verdict}
        </span>
        <span className="qcard-reason">{cap(first)}</span>
      </button>
      {open && rest.length ? (
        <ul className="qcard-more">
          {rest.map((clause) => (
            <li key={clause}>{cap(clause)}</li>
          ))}
        </ul>
      ) : null}
      {open ? (
        <button type="button" className="qcard-open" onClick={onOpen}>
          Read the day
        </button>
      ) : null}
    </div>
  );
}

/** The artwork for each topic, drawn as one engraved plate per subject. */
const TOPIC_ART: Record<string, string> = {
  marriage: "/topics/topic-marriage.webp",
  business: "/topics/topic-business.webp",
  career: "/topics/topic-career.webp",
  study: "/topics/topic-study.webp",
  relationships: "/topics/topic-relationships.webp",
  health: "/topics/topic-health.webp",
  money: "/topics/topic-money.webp",
  family: "/topics/topic-home.webp",
};

/** The Readings card: the plate full bleed, the topic name large, one line
 *  under it saying what the reading actually looks at. */
export function TopicCard({
  topic,
  active,
  onOpen,
  onFocus,
}: {
  topic: { id: string; label: string; blurb: string };
  active: boolean;
  onOpen?: () => void;
  onFocus?: () => void;
}) {
  return (
    <button
      type="button"
      className="tcard"
      data-topic={topic.id}
      aria-label={`${topic.label}: ${topic.blurb}`}
      onClick={() => (active ? onOpen?.() : onFocus?.())}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={TOPIC_ART[topic.id]}
        alt=""
        className="tcard-art"
        loading={active ? "eager" : "lazy"}
        fetchPriority={active ? "high" : "low"}
        decoding="async"
      />
      <span className="tcard-scrim" aria-hidden />
      <span className="tcard-text">
        <span className="tcard-name">{topic.label}</span>
        <span className="tcard-blurb">{topic.blurb}</span>
        <span className="tcard-cta">Explore reading →</span>
      </span>
    </button>
  );
}
