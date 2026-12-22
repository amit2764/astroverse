"use client";

import React, { useEffect, useRef, useState } from "react";
import type { SystemReading } from "@/lib/systems/catalog";
import { GLOSSARY, glossaryLabel, startsSentence } from "@/lib/systems/glossary";
import { RevealRow, TarotSpread } from "@/components/TarotCard";
import { shareStoryCard } from "@/lib/story-card";
import ThemePill from "@/components/ThemePill";
import { alignSelectedPill, fadeMethodStrip, snapMethodStrip } from "@/lib/method-strip";
import { LockGlyph } from "@/components/LockGlyph";
import { APP_LINK, shareMessage } from "@/lib/attribution";
import { count } from "@/lib/count";
import { moonCardBlob } from "@/lib/card-image";
import { useApp } from "@/lib/hooks";
import { pillBand } from "@/lib/systems/verdict";
import { OPEN_TOPICS } from "@/lib/systems/verdict";
import { spreadHint, verdictHeld } from "@/lib/reveal";
import { TOPICS } from "@/lib/systems/catalog";

/**
 * Renders reading text where every [[term]] is a tappable word. Tapping opens
 * the explanation in place, under the paragraph, so nothing is explained away
 * from the sentence that used it.
 */
export function ExplainedText({
  text,
  openKey,
  onToggle,
  keyPrefix,
}: {
  text: string;
  openKey: string | null;
  onToggle: (key: string) => void;
  keyPrefix: string;
}) {
  const paragraphs = text.split("\n\n");
  return (
    <>
      {paragraphs.map((paragraph, pIndex) => {
        const parts = paragraph.split(/\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g);
        const nodes: React.ReactNode[] = [];
        for (let i = 0; i < parts.length; i += 3) {
          const plain = parts[i];
          if (plain) nodes.push(<React.Fragment key={`t-${i}`}>{plain}</React.Fragment>);
          const id = parts[i + 1];
          if (!id) continue;
          // A link he wrote a label for keeps that label. A bare one takes its in-sentence
          // form, unless it opens the sentence, where the name keeps its capital.
          const label = parts[i + 2] ?? glossaryLabel(id, i === 0 && startsSentence(parts[i] ?? ""));
          const key = `${keyPrefix}-${pIndex}-${id}`;
          const open = openKey === key;
          nodes.push(
            <button
              key={`b-${i}`}
              type="button"
              onClick={() => onToggle(key)}
              aria-expanded={open}
              className="term"
            >
              {label}
            </button>
          );
        }
        const openId = parts.filter((_, i) => i % 3 === 1).find((id) => openKey === `${keyPrefix}-${pIndex}-${id}`);
        return (
          <React.Fragment key={`p-${pIndex}`}>
            <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">{nodes}</p>
            {openId && GLOSSARY[openId] ? (
              <div className="mt-2 rounded-[14px] border border-[var(--border)] bg-[var(--surface-2)] p-3">
                <p className="t-secondary font-semibold text-[var(--text)]">{GLOSSARY[openId].term}</p>
                <p className="mt-1 t-secondary leading-[1.62] text-[var(--text-soft)]">
                  {GLOSSARY[openId].long}
                </p>
                {GLOSSARY[openId].here ? (
                  <p className="mt-2 t-secondary leading-[1.62] text-[var(--muted)]">
                    <span className="font-semibold">In this app: </span>
                    {GLOSSARY[openId].here}
                  </p>
                ) : null}
                <button
                  type="button"
                  className="mt-2 t-secondary font-semibold text-[var(--accent)]"
                  onClick={() => onToggle(`${keyPrefix}-${pIndex}-${openId}`)}
                >
                  Close
                </button>
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
    </>
  );
}

/** What the collapsed accordion is called, per method: the divination methods have no chart to point at. */
const BASIS_LABEL: Record<string, string> = {
  western: "See the astrological basis",
  vedic: "See the astrological basis",
  progressions: "See the astrological basis",
  solarReturn: "See the astrological basis",
  transits: "See the astrological basis",
  kp: "See the astrological basis",
  jaimini: "See the astrological basis",
  prashna: "See the astrological basis",
  chinese: "See the astrological basis",
  tarot: "See the cards and the basis",
  celtic: "See the cards and the basis",
  yesno: "See the card and the basis",
  iching: "See the cast and the basis",
  runes: "See the draw and the basis",
  numerology: "See the arithmetic and the basis",
  chaldean: "See the arithmetic and the basis",
};

const ORDINAL = [
  "first",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
  "seventh",
  "eighth",
  "ninth",
  "tenth",
  "eleventh",
  "twelfth",
];

/** What a topic reads, in the words the surface no longer uses: the houses and planets a
 *  reading of this topic actually looks at, kept where the working is. */
export function topicBasis(topic: { label: string; houses: number[]; planets: string[] }): string {
  const houses = topic.houses.map((house) => ORDINAL[house - 1] ?? `${house}th`);
  const joined =
    houses.length > 1 ? `${houses.slice(0, -1).join(", ")} and ${houses[houses.length - 1]}` : houses[0];
  return `${topic.label} reads the ${joined} house${houses.length > 1 ? "s" : ""}, with ${topic.planets.join(" and ")}.`;
}

export function basisLabel(system: string): string {
  return BASIS_LABEL[system] ?? "See the basis";
}

export function Result({
  reading,
  methods,
  onSelect,
  onBack,
  nativeBack = false,
  onChangeTopic,
  onLearn,
  onRedraw,
  onLocked,
}: {
  reading: SystemReading;
  /** Every method this topic offers, so the strip can move the reading without going back. */
  methods: { id: string; label: string; locked?: boolean }[];
  onSelect: (system: string) => void;
  onBack: () => void;
  /** Inside Telegram the app draws its own header and back button, so the custom row and
   *  the theme control step out of the way and the title moves up under it. */
  nativeBack?: boolean;
  onChangeTopic: () => void;
  onLearn: () => void;
  /** Draws the spread again, which is a new draw and not a replay of this one. */
  onRedraw?: () => void;
  /** Opens the paywall for a method this account has not bought. */
  onLocked?: () => void;
}) {
  // The chart this reading was cast for: the card is drawn from it, never from a sample.
  const app = useApp();
  // Sections that only said what the reading cannot answer are gone from every screen.
  const sections = reading.sections.filter((sec) => !/cannot answer/i.test(sec.title));
  const [openKey, setOpenKey] = useState<string | null>(null);
  const toggle = (key: string) => setOpenKey((current) => (current === key ? null : key));
  // The mechanics are folded away by default: the answer is the screen, the working is
  // there for anyone who wants to check it.
  const [basisOpen, setBasisOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<number, boolean>>({});
  const [saved, setSaved] = useState(false);
  // Which drawn card the reader has tapped, so its own interpretation opens below.
  const [activeCard, setActiveCard] = useState<number | null>(null);
  // Which cards in the draw have been turned. The answer is not in the page until all of
  // them are: the verdict names the past, present and guidance cards, so one turned card
  // would leak the other two.
  const [turned, setTurned] = useState<number[]>([]);
  const drawTotal = (reading.cards?.length ?? 0) + (reading.reveals?.length ?? 0);
  const held = verdictHeld(drawTotal, turned.length);
  const hint = spreadHint(drawTotal, turned.length);
  const turn = (index: number) => setTurned((current) => (current.includes(index) ? current : [...current, index]));
  const [flash, setFlash] = useState<number | null>(null);
  const verdict = reading.verdict;
  // The card shows a council score only when this screen actually holds one. It does not:
  // the council is computed where the methods are compared, and a number derived from the
  // single verdict here would be an invented score on something he can post.
  const councilScore: number | null = null;
  const topicMeta = TOPICS.find((t) => t.id === reading.topic);
  // Whether this question has a yes or no at all. The verdict layer decides it from the
  // question, so the screen only has to label the timing row honestly.
  const openQuestion = OPEN_TOPICS.includes(reading.topic);
  const question = reading.question ?? topicMeta?.question ?? reading.topicLabel;
  // The method strip starts at the left edge and stays there: the active pill is marked,
  // not scrolled to, so the row always reads from its first method.
  const strip = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState<"none" | "left" | "right" | "both">("none");
  // The row's edges are geometry: the mask hides only the pill that would be cut, and
  // once a scroll settles the row is pulled back to a pill boundary so nothing is
  // sliced at the left either.
  const settle = useRef<number | null>(null);
  const updateFade = () => {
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
  };
  useEffect(() => {
    updateFade();
    const onResize = () => updateFade();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (settle.current) window.clearTimeout(settle.current);
    };
  }, [reading.system, methods.length]);

  // The row starts at its first method. The active pill is only brought into view when it
  // would otherwise be off screen, and then just far enough to sit at the edge: a strip that
  // opens on the middle of the list looks like no method is chosen.
  useEffect(() => {
    const track = strip.current;
    if (!track) return;
    const pill = track.querySelector<HTMLButtonElement>('[data-on="true"]');
    if (!pill) return;
    const frame = requestAnimationFrame(() => {
      // The chosen method becomes the first whole pill in the row rather than a pill
      // parked against an edge with a sliced neighbour beside it.
      alignSelectedPill(track);
    });
    return () => cancelAnimationFrame(frame);
  }, [reading.system, methods.length]);

  /** The section that reads one drawn card: the draw order is the section order. */
  const sectionForCard = (index: number) => {
    const card = reading.cards?.[index];
    if (!card) return -1;
    return sections.findIndex((sec) => sec.title.toLowerCase().includes(card.name.toLowerCase()));
  };

  const pickCard = (index: number) => {
    setActiveCard(index);
    const target = sectionForCard(index);
    setBasisOpen(true);
    if (target < 0) return;
    setCollapsed((current) => ({ ...current, [target]: false }));
    setFlash(target);
    window.setTimeout(() => {
      document.getElementById(`card-section-${target}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 140);
    window.setTimeout(() => setFlash(null), 1800);
  };

  // The same words the screen shows, for the share sheet: a bare link flattened to its
  // in-sentence form, an explicit label kept as written.
  const flattenLinks = (text: string) =>
    text.replace(/\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g, (_m, id: string, label: string | undefined, offset: number, whole: string) =>
      label ?? glossaryLabel(id, startsSentence(whole.slice(0, offset)))
    );

  const readingText = () =>
    [
      verdict ? `${verdict.pill}${verdict.qualifier ? ` — ${verdict.qualifier}` : ""}` : "",
      verdict?.headline ?? reading.headline,
      verdict?.takeaway ?? reading.summary,
      ...(verdict?.actions.map((a) => `${a.label}: ${a.text}`) ?? []),
      ...reading.sections.map((sec) => `${sec.title}\n${flattenLinks(sec.body)}`),
    ]
      .filter(Boolean)
      .join("\n\n");

  const shareReading = async () => {
    // One tap sends the card. It is drawn here, in this browser, from the chart this
    // device already computed: no name and no placement goes into a URL, where the address
    // bar, the history, a forwarded link and the server's access log would each keep a copy.
    try {
      const blob = await moonCardBlob({ chart: app.chart, name: app.profile?.name ?? null });
      if (blob) {
        const file = new File([blob], "astroverse.png", { type: "image/png" });
        const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
        if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
          count("share:tapped");
          await nav.share({ files: [file], text: `${shareMessage().text}\n${APP_LINK}` });
          return;
        }
        // A browser with no share sheet keeps the card by downloading it.
        const href = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = href;
        link.download = "astroverse.png";
        link.click();
        URL.revokeObjectURL(href);
        return;
      }
    } catch {
      // A browser that cannot draw the card falls through to the link.
    }

    // Inside Telegram the share is the app itself: Telegram's own sheet, with the mini app
    // link tagged so a share can be told from a profile link, and one plain line above it.
    const wa = (window as unknown as {
      Telegram?: { WebApp?: { openTelegramLink?: (u: string) => void } };
    }).Telegram?.WebApp;
    if (wa?.openTelegramLink) {
      try {
        wa.openTelegramLink(APP_LINK);
        return;
      } catch {
        // A client that refuses the sheet falls through to the card below.
      }
    }

    // Outside the client the story card is the share: a 1080x1920 PNG drawn from the
    // tokens, shared as a file where the browser can take one and downloaded where it
    // cannot. The text share stays as the fallback if drawing fails.
    if (verdict) {
      try {
        await shareStoryCard({
          question,
          pill: verdict.pill,
          qualifier: verdict.qualifier ?? null,
          band: pillBand(verdict.pill),
          headline: verdict.headline,
          council: councilScore,
          spread: (reading.reveals ?? []).map((c) => ({ glyph: c.glyph, name: c.name, note: c.note })),
          caution: verdict.caution ?? null,
          takeaway: verdict.takeaway ?? null,
          nextStep: verdict.actions.find((action) => /next step/i.test(action.label))?.text ?? null,
          method: reading.systemLabel,
          date: new Date(),
        });
        return;
      } catch {
        // Fall through to the text share.
      }
    }
    const text = readingText();
    try {
      if (navigator.share) {
        void navigator.share({ title: verdict?.headline ?? reading.headline, text: text.slice(0, 900) });
        return;
      }
      window.open(APP_LINK, "_blank");
    } catch {
      // A client that blocks sharing leaves the Save button as the fallback.
    }
  };

  const saveReading = () => {
    try {
      const blob = new Blob([readingText()], { type: "text/plain;charset=utf-8" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `${reading.system}-${reading.topic}.txt`;
      link.click();
      URL.revokeObjectURL(link.href);
      setSaved(true);
    } catch {
      setSaved(false);
    }
  };

  const isOpen = (index: number) => !collapsed[index];
  const toggleSection = (index: number) =>
    setCollapsed((current) => ({ ...current, [index]: !current[index] }));

  return (
    <div className="reading-detail-inner">
      {/* One row: the topic, its plain-English line under it, and the theme control. The
          houses and planets are in the collapsed basis, not here. */}
      <header className="reading-head">
        <div className="min-w-0 flex-1">
          <h1 className="app-header-title serif">{reading.topicLabel}</h1>
          <p className="app-header-sub">{topicMeta?.blurb ?? reading.systemLabel}</p>
        </div>
        {nativeBack ? null : <ThemePill />}
      </header>

      {/* The methods, left aligned from the first one, the active pill filled. */}
      <div className="-mx-6 px-4">
        <div className="method-strip-wrap" data-fade={fade}>
          <div
            className="method-strip"
            role="tablist"
            aria-label={`Methods for ${reading.topicLabel}`}
            ref={strip}
            onScroll={updateFade}
          >
            {methods.map((method) => (
              <button
                key={method.id}
                type="button"
                role="tab"
                aria-selected={method.id === reading.system}
                className="method-pill"
                data-on={method.id === reading.system}
                data-locked={method.locked === true}
                data-method-pill
                onClick={() => (method.locked ? onLocked?.() : onSelect(method.id))}
              >
                {method.locked ? <LockGlyph className="method-lock" /> : null}
                {method.label}
              </button>
            ))}
          </div>
          <span className="strip-fade strip-fade-left" aria-hidden />
          <span className="strip-fade strip-fade-right" aria-hidden />
        </div>
      </div>

      {/* The question appears once, here, and nowhere else on the screen. */}
      <section className="question-callout">
        <p className="question-label">The question</p>
        <p className="question-text">{question}</p>
      </section>

      {reading.cards?.length ? (
        <TarotSpread
          className="tarot-block"
          cards={reading.cards}
          onPick={pickCard}
          onReveal={(index: number) => turn(index)}
          onRedraw={reading.cards.length > 1 ? onRedraw : undefined}
        />
      ) : null}

      {/* While the spread is face down the answer is not in the page at all: the badge, the
          paragraph, the two rows and the reasoning stay out of the DOM until a card has been
          turned. Masking a card name would still say a card is named and how long the word is,
          which reads as a redaction rather than a reading. One plain line says what to do. */}
      {reading.reveals?.length ? (
        <RevealRow className="tarot-block" cards={reading.reveals} onReveal={(index: number) => turn(index)} />
      ) : null}

      {hint ? <p className="spread-hint">{hint}</p> : null}

      {/* The verdict: the answer first, in plain words, with what to do about it.
          Nothing above this line except the two chips that say what it is. */}
      {held ? null : verdict ? (
        <section className="verdict-card">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="verdict-pill shrink-0" data-band={pillBand(verdict.pill)}>
              {verdict.pill}
            </span>
          </div>
          {verdict.caution ? <p className="verdict-caution">{verdict.caution}</p> : null}
          <h1 className="serif mt-3 t-title leading-[1.16]">{verdict.headline}</h1>
          <dl className="answer-pair">
            <div className="answer-row">
              {/* An open question has no decision to date, so its timing is a secondary line
                  rather than the answer. */}
              <dt>{openQuestion ? "Timing" : "When"}</dt>
              <dd>{verdict.when}</dd>
            </div>
            {verdict.whom ? (
              <div className="answer-row">
                <dt>Whom</dt>
                <dd>{verdict.whom}</dd>
              </div>
            ) : null}
          </dl>
          <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">{verdict.takeaway}</p>
          {reading.cards?.length === 1 && onRedraw ? (
            <div className="draw-again-row">
              <button type="button" className="btn-draw-again" onClick={onRedraw}>
                <span aria-hidden>&#8634;</span> Draw Again
              </button>
            </div>
          ) : null}

          <ul className="mt-4 space-y-3 border-t border-[var(--border)] pt-4">
            {verdict.actions
              .filter((action) => action.kind !== "window" && action.kind !== "whom")
              .map((action) => (
              <li key={action.kind} className="action-bullet">
                <p className="eyebrow">{action.label}</p>
                <p className="mt-1 t-secondary leading-[1.55] text-[var(--text)]">{action.text}</p>
              </li>
              ))}
          </ul>

        </section>
      ) : (
        <header>
          <h1 className="card serif mt-3 px-4 py-3 t-title leading-[1.16]">{reading.headline}</h1>
          <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">{reading.summary}</p>
        </header>
      )}

      {/* The mechanics, folded away, and only once a card has been turned: the reasoning
          names the cards as surely as the headline does. */}
      {held ? null : (
      <>
      <button
        type="button"
        className="basis-toggle"
        aria-expanded={basisOpen}
        onClick={() => setBasisOpen((open) => !open)}
      >
        <span className="t-body font-semibold">{basisOpen ? "Hide the reasoning" : "Explore why \u2192"}</span>
        <span className="t-body shrink-0 text-[var(--muted)]" aria-hidden>
          {basisOpen ? "−" : "+"}
        </span>
      </button>

      {basisOpen ? (
        <div className="mt-3">
          {verdict ? (
            <ul className="mb-3 space-y-3">
              {verdict.actions
                .filter((action) => action.kind === "window")
                .map((action) => (
                  <li key={action.kind}>
                    <p className="eyebrow">{action.label}</p>
                    <p className="mt-1 t-secondary leading-[1.55] text-[var(--text)]">{action.text}</p>
                  </li>
                ))}
            </ul>
          ) : null}
          {verdict?.detail?.length ? (
            <div className="mb-3 space-y-2">
              {verdict.detail.map((line, index) => (
                <p key={index} className="t-meta leading-[1.55] text-[var(--muted)]">
                  {line}
                </p>
              ))}
            </div>
          ) : null}
          {verdict?.honesty ? (
            <p className="mb-2 t-meta leading-[1.5] text-[var(--muted)]">{verdict.honesty}</p>
          ) : null}
          {topicMeta ? (
            <p className="mb-2 t-meta leading-[1.5] text-[var(--muted)]">{topicBasis(topicMeta)}</p>
          ) : null}
          <p className="t-secondary leading-[1.55] text-[var(--muted)]">
            {reading.headline}. {reading.summary}
          </p>

          {reading.answer ? (
            <p className="mt-2 t-secondary leading-[1.6] text-[var(--text-soft)]">{reading.answer}</p>
          ) : null}

          <div className="mt-2 flex gap-2">
            <button type="button" className="chip" onClick={() => setCollapsed({})}>
              Open all
            </button>
            <button
              type="button"
              className="chip"
              onClick={() => setCollapsed(Object.fromEntries(sections.map((_, index) => [index, true])))}
            >
              Fold all
            </button>
          </div>

          <div className="mt-3">
            {sections.map((section, index) => (
              <section
                key={`${section.title}-${index}`}
                id={`card-section-${index}`}
                style={{ scrollMarginTop: 88 }}
                className={
                  (section.limit
                    ? "border-t border-[var(--border)] py-4 text-[var(--muted)]"
                    : "border-t border-[var(--border)] py-4") +
                  (flash === index ? " card-section-flash" : "") +
                  (activeCard !== null && sectionForCard(activeCard) === index ? " card-section-active" : "")
                }
              >
                <button
                  type="button"
                  className="flex w-full items-baseline justify-between gap-3 text-left"
                  onClick={() => toggleSection(index)}
                  aria-expanded={isOpen(index)}
                >
                  <h2 className="serif t-secondary leading-[1.3] font-semibold">{section.title}</h2>
                  <span className="shrink-0 t-meta font-semibold text-[var(--muted)]">
                    {isOpen(index) ? "−" : "+"}
                  </span>
                </button>

                {!isOpen(index) ? (
                  <p className="mt-1 line-clamp-1 t-secondary text-[var(--muted)]">
                    {flattenLinks(section.body)}
                  </p>
                ) : null}

                {isOpen(index) ? (
                  <ExplainedText
                    text={section.body}
                    openKey={openKey}
                    onToggle={toggle}
                    keyPrefix={`s${index}`}
                  />
                ) : null}
              </section>
            ))}
          </div>

          {reading.timeline?.length ? (
            <section className="mt-3 border-t border-[var(--border)] pt-4">
              <p className="eyebrow mb-2">The dates this reading computed</p>
              <ul className="space-y-2">
                {reading.timeline.map((entry) => (
                  <li key={`${entry.date}-${entry.what}`} className="flex gap-3">
                    <span className="w-20 shrink-0 t-secondary font-semibold text-[var(--accent)]">
                      {entry.date}
                    </span>
                    <span className="min-w-0 t-secondary leading-[1.5] text-[var(--text-soft)]">
                      {entry.what}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="mt-3 border-t border-[var(--border)] pt-4">
            <p className="eyebrow mb-2">Every fact this reading used</p>
            <ul className="space-y-1.5">
              {reading.evidence.map((item) => (
                <li key={item} className="flex gap-2 t-meta leading-[1.5] text-[var(--muted)]">
                  <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <p className="mt-3 t-meta leading-[1.5] text-[var(--muted)]">{reading.disclaimer}</p>
        </div>
      ) : null}
      </>
      )}

      {/* The actions sit in the order they are reached for: the two ways out of this
          reading, then the pair that keeps or sends it, then what the method can do. */}
      <div className="reading-actions">
        <button type="button" className="btn btn-primary" onClick={onBack}>
          Read it another way
        </button>
        <button type="button" className="btn btn-secondary" onClick={onChangeTopic}>
          Ask about something else
        </button>
        <div className="reading-pair">
          <button type="button" className="btn btn-secondary" onClick={saveReading}>
            {saved ? "Saved" : "Save"}
          </button>
          <button type="button" className="btn btn-secondary" onClick={shareReading}>
            Send card
          </button>
        </div>
        <button type="button" className="reading-learn" onClick={onLearn}>
          <span className="reading-learn-text">
            <span className="reading-learn-title">What {reading.systemLabel} can and cannot do</span>
            <span className="reading-learn-sub">
              How this method is worked out here, what it is good at, and its limits.
            </span>
          </span>
          <span className="reading-learn-arrow" aria-hidden>
            →
          </span>
        </button>
      </div>
    </div>
  );
}
