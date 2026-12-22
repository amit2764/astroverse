"use client";
import { withProof } from "@/lib/pay/proof";

import React, { startTransition, useEffect, useMemo, useRef, useState } from "react";
import { SYSTEMS, type SystemId, type SystemReading, type Topic } from "@/lib/systems/catalog";
import { Spinner } from "@/components/ui";
import { ExplainedText, basisLabel } from "./Result";
import type { BirthPayload } from "./Today";
import ThemePill from "@/components/ThemePill";
import { alignSelectedPill, fadeMethodStrip, snapMethodStrip } from "@/lib/method-strip";
import { pillBand } from "@/lib/systems/verdict";
import { drawKindOf, drawSeed } from "@/lib/draws";
import { awardXp, loadProgress } from "@/lib/progress";
import FixedBarGap from "@/components/FixedBarGap";
import { cacheKey, readCached, writeCached } from "@/lib/reading-cache";
import { isProMethod } from "@/lib/pay/config";
import { LockGlyph } from "@/components/LockGlyph";
import { BirthDetailsSheet } from "@/components/BirthDetailsSheet";
import { missingNeeds, needLine } from "@/lib/systems/needs";
import { saveProfile, type BirthProfile } from "@/lib/store";

/** A reading that did not arrive, with the reason the server actually gave. The old screen
 *  printed one sentence about a missing chart detail for every failure, which was a lie when
 *  the method was simply not bought. */
interface ReadingFailed {
  error: string;
  locked: boolean;
}

function isReading(value: SystemReading | ReadingFailed | undefined): value is SystemReading {
  return Boolean(value) && typeof value === "object" && "system" in (value as SystemReading);
}

/** The method last read for each topic, for this session, so re-entering a topic lands on it. */
const METHOD_KEY = "astroverse.method.v1";

function rememberedMethod(topicId: string): SystemId | null {
  try {
    const raw = sessionStorage.getItem(METHOD_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, string>;
    return (map[topicId] as SystemId) ?? null;
  } catch {
    return null;
  }
}

function rememberMethod(topicId: string, system: SystemId) {
  try {
    const raw = sessionStorage.getItem(METHOD_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[topicId] = system;
    sessionStorage.setItem(METHOD_KEY, JSON.stringify(map));
  } catch {
    // A blocked session store only means the topic opens on the default method again.
  }
}

/**
 * One topic, read by the method you pick.
 *
 * The topic stays anchored at the top, the methods are a strip of pills, and the
 * reading for the chosen method sits under them, so an answer is one tap away
 * rather than sixteen swipes. Each method's reading is fetched once and kept for
 * the session: moving along the strip and back costs nothing.
 */
export function Systems({
  topic,
  birth,
  hasName,
  defaultSystem,
  nativeBack,
  onOpen,
  onDeepDive,
  onBack,
  isPro,
  onLocked,
  profile,
}: {
  topic: Topic;
  birth: BirthPayload | null;
  hasName: boolean;
  defaultSystem?: "western" | "vedic";
  /** True when Telegram's own back button is in charge, so this screen must not draw one. */
  nativeBack: boolean;
  onOpen: (system: SystemId) => void;
  onDeepDive: () => void;
  /** Close the topic and go back to the Readings deck. */
  onBack: () => void;
  /** Whether this account has bought Pro. A locked method is still listed: a method that
   *  exists one day and vanishes the next reads as a bug, so it stays and says why. */
  isPro: boolean;
  /** Opens the paywall, for a method this account has not bought. */
  onLocked: () => void;
  /** The saved profile, so the birth-details sheet opens filled in rather than empty. */
  profile?: BirthProfile | null;
}) {
  const methods = useMemo(() => SYSTEMS.filter((s) => !s.requiresName || hasName), [hasName]);
  const open = (id: SystemId) => isPro || !isProMethod(id);
  const [selected, setSelected] = useState<SystemId>(() => {
    const remembered = rememberedMethod(topic.id);
    if (remembered && methods.some((m) => m.id === remembered) && open(remembered)) return remembered;
    if (defaultSystem && methods.some((m) => m.id === defaultSystem) && open(defaultSystem)) return defaultSystem;
    return methods.find((m) => open(m.id))?.id ?? "western";
  });

  useEffect(() => {
    rememberMethod(topic.id, selected);
  }, [topic.id, selected]);
  const [readings, setReadings] = useState<Partial<Record<SystemId, SystemReading | ReadingFailed>>>({});
  const [openTerm, setOpenTerm] = useState<string | null>(null);
  /** The mechanics stay folded away until asked for, and fold again on a new method. */
  const [basisOpen, setBasisOpen] = useState(false);

  // A term opened on one method should not stay open when the method changes.
  useEffect(() => {
    setOpenTerm(null);
    setBasisOpen(false);
  }, [selected]);

  /** The stored seed for this question's draw, so a card reading does not redraw on every
   *  open. Systems that draw nothing send none and are not affected. */
  const seedFor = (system: SystemId): number | undefined => {
    const kind = drawKindOf(system);
    return kind ? drawSeed(topic.id, kind) : undefined;
  };

  useEffect(() => {
    if (!birth) return;
    if (readings[selected] !== undefined) return;
    const seed = seedFor(selected);
    const key = cacheKey(["reading", birth, topic.id, selected, seed ?? null]);
    // An answer this device already has opens without a round trip, which is what makes
    // moving along the strip and back feel like one screen rather than a series of loads.
    const held = readCached<SystemReading>(key);
    if (held) {
      setReadings((cur) => (cur[selected] !== undefined ? cur : { ...cur, [selected]: held }));
      return;
    }
    let live = true;
    (async () => {
      try {
        const res = await fetch("/api/systems/reading", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(withProof({ birth, topic: topic.id, system: selected, drawSeed: seed })),
        });
        const json = (await res.json()) as { reading?: SystemReading; error?: string; locked?: boolean };
        if (!live) return;
        if (res.ok && json.reading) writeCached(key, json.reading);
        // The server's own words, kept. A locked method, a rate limit and a real fault read
        // very differently, and only one of them is fixed by changing a detail on the chart.
        const value: SystemReading | ReadingFailed =
          res.ok && json.reading
            ? json.reading
            : {
                error: json.error ?? "That reading could not be built just now.",
                locked: Boolean(json.locked),
              };
        // The pill has already flipped. The reading lands in a lower-priority pass, so a
        // long card never holds the frame the tap asked for.
        startTransition(() => setReadings((cur) => ({ ...cur, [selected]: value })));
      } catch {
        if (live)
          startTransition(() =>
            setReadings((cur) => ({
              ...cur,
              [selected]: { error: "The reading could not be reached. Check the connection and try again.", locked: false },
            })),
          );
      }
    })();
    return () => {
      live = false;
    };
  }, [birth, selected, topic.id, readings]);

  /** The row's edges are geometry: the mask hides only the pill that would be cut, and a
   *  settled scroll is pulled back to a pill boundary so nothing is sliced at the left. */
  function updateFade() {
    const track = strip.current;
    if (!track) return;
    const max = track.scrollWidth - track.clientWidth;
    const left = track.scrollLeft > 4;
    const right = max > 4 && track.scrollLeft < max - 4;
    const next = left && right ? "both" : left ? "left" : right ? "right" : "none";
    setFade((cur) => (cur === next ? cur : next));
    fadeMethodStrip(track);
    if (settle.current) window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => snapMethodStrip(track), 140);
  }

  useEffect(() => {
    updateFade();
    const onResize = () => updateFade();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (settle.current) window.clearTimeout(settle.current);
    };
    // The strip's width changes with the topic and the methods it offers.
  }, [topic.id, methods.length]);

  // The reminder appears only once the card's callout has left the screen, so the question is
  // never printed twice at once. It sits inside the ribbon that already pins, below the pills,
  // which is why it cannot overlap it.
  useEffect(() => {
    let shown = false;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const target = callout.current;
      // The callout lives in the card, not in the ribbon, so the ribbon is found from the screen.
      const ribbon = document.querySelector(".topic-anchor");
      if (!target || !ribbon) return;
      const calloutBottom = target.getBoundingClientRect().bottom;
      const ribbonBottom = ribbon.getBoundingClientRect().bottom;
      // Enter when the card's own callout is clearly under the ribbon, leave only once it is
      // clearly back below it, so a position sitting on the boundary cannot oscillate.
      const next = shown ? calloutBottom < ribbonBottom + 20 : calloutBottom < ribbonBottom - 4;
      if (next === shown) return;
      shown = next;
      setQuestionStuck(next);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
    // The card only exists once its reading has arrived, so this has to re-arm then, not only
    // when the topic opens.
  }, [topic.id, selected, readings]);

  const anchor = useRef<HTMLDivElement>(null);
  const current = readings[selected];
  // The council is every method that has spoken on this question so far, and it is
  // recomputed each time another one opens, which is what drives the reveal.
  const spoken = Object.values(readings)
    .filter((entry): entry is SystemReading => isReading(entry))
    .map((entry) => entry.verdict?.lean)
    .filter((lean): lean is "supportive" | "mixed" | "challenging" => Boolean(lean));
  // Three methods on one question is one of his four earning rules, and it pays once a day.
  useEffect(() => {
    if (spoken.length < 3) return;
    awardXp(loadProgress(), "threeMethods", new Date());
  }, [spoken.length]);
  // The strip opens on its first method; the active pill is only scrolled to when it would
  // otherwise be off screen, and then only as far as the edge.
  useEffect(() => {
    const track = strip.current;
    if (!track) return;
    const pill = track.querySelector<HTMLButtonElement>('[data-on="true"]');
    if (!pill) return;
    const frame = requestAnimationFrame(() => alignSelectedPill(track));
    return () => cancelAnimationFrame(frame);
  }, [topic.id, selected]);
  const label = methods.find((m) => m.id === selected)?.label ?? "";
  /** What this method needs and the saved chart does not have, so the screen can name it. */
  const gaps = missingNeeds(selected, birth);
  const [birthSheet, setBirthSheet] = useState(false);
  // The method to offer when this one cannot run: the first one that is not this one.
  const nextMethod = methods.find((m) => m.id !== selected) ?? null;
  const strip = useRef<HTMLDivElement>(null);
  const settle = useRef<number | null>(null);
  const callout = useRef<HTMLDivElement>(null);
  /** Which ends of the pill strip have content beyond them, so the edge fade only shows there. */
  const [fade, setFade] = useState<"none" | "left" | "right" | "both">("none");
  /** True once the card's own question has scrolled up out of the reading, so the ribbon can
   *  carry a one-line reminder without the two ever being on screen together. */
  const [questionStuck, setQuestionStuck] = useState(false);

  return (
    <div className="screen readings-screen px-0">
      {/* The topic and the method strip travel together: the strip sits inside the anchored
          block so the topic you chose stays on screen while the reading scrolls under it. The
          block is fixed, so the gap holds the height it used to take in the flow. */}
      <FixedBarGap of={anchor} className="topic-anchor-gap" />
      <div className="topic-anchor" ref={anchor}>
        {/* Inside Telegram the mini app draws its own back button, and the app hands it the
            same close. In a plain browser there is no such control, so the row stays. */}
        {!nativeBack ? (
          <button type="button" className="btn btn-quiet btn-inline topic-back" onClick={onBack}>
            <span aria-hidden>&larr;</span> Back
          </button>
        ) : null}
        <div className="topic-head">
          <div className="topic-head-text">
            <h1 className="topic-title serif">{topic.label}</h1>
            <p className="app-header-sub">{topic.blurb}</p>
          </div>
          {nativeBack ? null : <ThemePill />}
        </div>
        <div className="method-strip-wrap" data-fade={fade}>
        <div
          className="method-strip"
          role="tablist"
          aria-label={`Methods for ${topic.label}`}
          ref={strip}
          onScroll={updateFade}
        >
          {methods.map((m) => {
            const locked = !open(m.id);
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={m.id === selected}
                className="method-pill"
                data-on={m.id === selected}
                data-locked={locked}
                data-method-pill
                onClick={() => (locked ? onLocked() : setSelected(m.id))}
              >
                {locked ? <LockGlyph className="method-lock" /> : null}
                {m.label}
              </button>
            );
          })}
          <button
            type="button"
            className="method-pill method-pill-compare"
            data-locked={!isPro}
            data-method-pill
            onClick={onDeepDive}
          >
            {!isPro ? <LockGlyph className="method-lock" /> : null}
            Compare all
          </button>
        </div>
          <span className="strip-fade strip-fade-left" aria-hidden />
          <span className="strip-fade strip-fade-right" aria-hidden />
        </div>
        {/* Always in the DOM and painted over the content below the ribbon, never in the flow:
            a reminder that mounts and unmounts changes the document height, and a height change
            during a scroll moves the scroll position, which can flip the same condition back. */}
        <p className="topic-mini" data-show={questionStuck} aria-hidden>
          <span className="topic-mini-text">{topic.question}</span>
        </p>
      </div>

      {!birth ? (
        <div className="px-6">
          <p className="mt-6 t-body text-[var(--muted)]">Add your birth details first.</p>
        </div>
      ) : current === undefined ? (
        <div className="flex justify-center px-6 py-10">
          <Spinner label={`Reading ${label} for ${topic.label.toLowerCase()}`} />
        </div>
      ) : !isReading(current) ? (
        // A dead end is a thing to get out of, not a red wall: the reason in the server's own
        // words, then the one action that clears it, then a method that works with what the
        // chart already has. A method this account has not bought says so, and offers Pro,
        // rather than blaming the chart for a payment.
        <div className="px-6 birthfix">
          <p className="deadend-line">{current.error}</p>
          {current.locked ? (
            <button type="button" className="btn birthfix-btn" onClick={onLocked}>
              See what Pro opens
            </button>
          ) : gaps.length ? (
            <button type="button" className="btn birthfix-btn" onClick={() => setBirthSheet(true)}>
              Add birth details
            </button>
          ) : null}
          {nextMethod ? (
            <button type="button" className="btn btn-quiet btn-inline" onClick={() => setSelected(nextMethod.id)}>
              Try {nextMethod.label} instead
            </button>
          ) : null}
        </div>
      ) : (
        <article className="reading-card">
          <div className="question-callout" ref={callout}>
            <p className="question-label">The question</p>
            <p className="question-text">{topic.question}</p>
          </div>

          {current.verdict ? (
            <div className="verdict-inline mt-3">
              {/* Two columns on a desktop: what the reading says on the left, when and
                  what to do about it on the right. On a phone the wrappers are plain
                  blocks, so the order and spacing are exactly as they were. */}
              <div className="verdict-left">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="verdict-pill" data-band={pillBand(current.verdict.pill)}>
                  {current.verdict.pill}
                </span>
              </div>
              {current.verdict.caution ? (
                <p className="verdict-caution">{current.verdict.caution}</p>
              ) : null}
              <h2 className="serif mt-3 t-title leading-[1.22]">{current.verdict.headline}</h2>
              {/* When it happens and who it is about sit with the verdict, where the
                  question is answered; the rail holds what to do about it. */}
              <dl className="answer-pair">
                <div className="answer-row">
                  {/* An open question has no decision to date, so its timing is secondary. */}
                  <dt>{current.verdict.pill === "FOCUS" ? "Timing" : "When"}</dt>
                  <dd>{current.verdict.when}</dd>
                </div>
                {current.verdict.whom ? (
                  <div className="answer-row">
                    <dt>Whom</dt>
                    <dd>{current.verdict.whom}</dd>
                  </div>
                ) : null}
              </dl>
              {/* The question asked, answered on the face: when it happens, and who it is about. */}
              <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">{current.verdict.takeaway}</p>
              </div>
              <div className="verdict-right">
                            <ul className="mt-4 space-y-3 border-t border-[var(--border)] pt-4">
                {current.verdict.actions
                  .filter((action) => action.kind !== "window" && action.kind !== "whom")
                  .map((action) => (
                  <li key={action.kind}>
                    <p className="eyebrow">{action.label}</p>
                    <p className="mt-1 t-secondary leading-[1.55] text-[var(--text)]">{action.text}</p>
                  </li>
                  ))}
              </ul>
              </div>
            </div>
          ) : (
            <>
              <h2 className="serif mt-1 t-title leading-[1.22]">{current.headline}</h2>
              <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">{current.answer ?? current.summary}</p>
            </>
          )}

          {gaps.length ? (
            <div className="birthfix">
              <p className="deadend-line">{needLine(selected, label, gaps)}</p>
              <button type="button" className="btn birthfix-btn" onClick={() => setBirthSheet(true)}>
                Add birth details
              </button>
              {nextMethod ? (
                <button type="button" className="btn btn-quiet btn-inline" onClick={() => setSelected(nextMethod.id)}>
                  Try {nextMethod.label} instead
                </button>
              ) : null}
            </div>
          ) : null}

          <button
            type="button"
            className="basis-toggle"
            aria-expanded={basisOpen}
            onClick={() => setBasisOpen((open) => !open)}
          >
            <span className="t-secondary font-semibold">{basisOpen ? "Hide the reasoning" : "Explore why \u2192"}</span>
            <span className="t-secondary shrink-0 text-[var(--muted)]" aria-hidden>
              {basisOpen ? "\u2212" : "+"}
            </span>
          </button>

          {basisOpen ? (
            <div className="mt-2">
              {current.verdict ? (
                <ul className="mb-3 space-y-3">
                  {current.verdict.actions
                    .filter((action) => action.kind === "window")
                    .map((action) => (
                      <li key={action.kind}>
                        <p className="eyebrow">{action.label}</p>
                        <p className="mt-1 t-secondary leading-[1.55] text-[var(--text)]">{action.text}</p>
                      </li>
                    ))}
                </ul>
              ) : null}
              {current.verdict?.detail?.length ? (
                <div className="mb-3 space-y-2">
                  {current.verdict.detail.map((line, index) => (
                    <p key={index} className="t-meta leading-[1.55] text-[var(--muted)]">
                      {line}
                    </p>
                  ))}
                </div>
              ) : null}
              {current.verdict?.honesty && current.verdict.honesty !== current.verdict.actions[0]?.text ? (
                <p className="mb-3 t-meta leading-[1.5] text-[var(--muted)]">{current.verdict.honesty}</p>
              ) : null}
              <p className="t-meta leading-[1.5] text-[var(--muted)]">
                {current.headline}. {current.summary}
              </p>
              <div className="mt-3">
                {current.sections.map((section, index) => (
                  <section
                    key={`${section.title}-${index}`}
                    className="border-t border-[var(--border)] pt-3 first:border-0 first:pt-0 [&+&]:mt-3"
                  >
                    <h3 className="t-secondary font-semibold text-[var(--text)]">{section.title}</h3>
                    <ExplainedText
                      text={section.body}
                      openKey={openTerm}
                      onToggle={(key) => setOpenTerm((cur) => (cur === key ? null : key))}
                      keyPrefix={`${current.system}-${index}`}
                    />
                  </section>
                ))}
              </div>
              {current.timeline?.length ? (
                <ul className="mt-3 space-y-2 border-t border-[var(--border)] pt-3">
                  {current.timeline.map((entry) => (
                    <li key={`${entry.date}-${entry.what}`} className="flex gap-3">
                      <span className="w-20 shrink-0 t-meta font-semibold text-[var(--accent)]">{entry.date}</span>
                      <span className="min-w-0 t-meta leading-[1.5] text-[var(--text-soft)]">{entry.what}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}

          <button type="button" className="btn btn-quiet btn-inline mt-4" onClick={() => onOpen(current.system)}>
            Open the full {current.systemLabel} reading
          </button>
        </article>
      )}

      {/* Saving runs the chart again, and the reading on this screen is keyed by the birth it
          was cast for, so clearing what is held is what makes it run again in place. */}
      <BirthDetailsSheet
        open={birthSheet}
        initial={profile ?? undefined}
        submitLabel={`Save & run ${label}`}
        onClose={() => setBirthSheet(false)}
        onSubmit={(next) => {
          saveProfile(next);
          setReadings({});
          setBirthSheet(false);
        }}
      />
    </div>
  );
}
