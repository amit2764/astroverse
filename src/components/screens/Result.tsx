"use client";

import React, { useState } from "react";
import type { SystemReading } from "@/lib/systems/catalog";
import { GLOSSARY, glossaryLabel, startsSentence } from "@/lib/systems/glossary";
import { TarotSpread } from "@/components/TarotCard";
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

export function basisLabel(system: string): string {
  return BASIS_LABEL[system] ?? "See the basis";
}

export function Result({
  reading,
  onBack,
  onChangeTopic,
  onLearn,
  onRedraw,
}: {
  reading: SystemReading;
  onBack: () => void;
  onChangeTopic: () => void;
  onLearn: () => void;
  /** Draws the spread again, which is a new draw and not a replay of this one. */
  onRedraw?: () => void;
}) {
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
  const [flash, setFlash] = useState<number | null>(null);
  const verdict = reading.verdict;
  const topicMeta = TOPICS.find((t) => t.id === reading.topic);
  const subtitle = topicMeta?.blurb ?? reading.topicLabel;
  const question = reading.question ?? topicMeta?.question ?? reading.topicLabel;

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

  const shareReading = () => {
    const text = readingText();
    try {
      const wa = (window as unknown as { Telegram?: { WebApp?: { openTelegramLink?: (u: string) => void } } }).Telegram?.WebApp;
      const url = `https://t.me/share/url?url=${encodeURIComponent("https://astroverse-lac.vercel.app")}&text=${encodeURIComponent(text.slice(0, 900))}`;
      if (wa?.openTelegramLink) {
        wa.openTelegramLink(url);
        return;
      }
      if (navigator.share) {
        void navigator.share({ title: verdict?.headline ?? reading.headline, text: text.slice(0, 900) });
        return;
      }
      window.open(url, "_blank");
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
    <div className="screen px-6">
      {/* The header stays one compact row so the reading starts high on the screen. */}
      <header className="reading-head">
        <div className="min-w-0 flex-1">
          <h1 className="serif t-body leading-[1.2] text-[var(--text)]">{reading.topicLabel}</h1>
          <p className="t-meta leading-[1.35] text-[var(--muted)]">{subtitle}</p>
        </div>
        <span className="chip chip-active shrink-0">{reading.systemLabel}</span>
      </header>

      {/* The question appears once, here, and nowhere else on the screen. */}
      <section className="question-callout">
        <p className="question-label">The question</p>
        <p className="question-text">{question}</p>
      </section>

      {reading.cards?.length ? <TarotSpread cards={reading.cards} onPick={pickCard} onRedraw={onRedraw} /> : null}

      {/* The verdict: the answer first, in plain words, with what to do about it.
          Nothing above this line except the two chips that say what it is. */}
      {verdict ? (
        <section className="verdict-card">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="verdict-pill shrink-0" data-lean={verdict.lean}>
              {verdict.pill}
            </span>
            <span className="min-w-0 flex-1 basis-[150px] text-[12px] leading-[1.3] text-[var(--muted)]">
              {verdict.qualifier}
            </span>
          </div>
          <h1 className="serif mt-3 t-title leading-[1.16]">{verdict.headline}</h1>
          <p className="mt-2 t-body leading-[1.62] text-[var(--text-soft)]">{verdict.takeaway}</p>

          <ul className="mt-4 space-y-3 border-t border-[var(--border)] pt-4">
            {verdict.actions.map((action) => (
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

      {/* The mechanics, folded away. Everything technical lives behind this one control. */}
      <button
        type="button"
        className="basis-toggle"
        aria-expanded={basisOpen}
        onClick={() => setBasisOpen((open) => !open)}
      >
        <span className="t-body font-semibold">{basisLabel(reading.system)}</span>
        <span className="t-body shrink-0 text-[var(--muted)]" aria-hidden>
          {basisOpen ? "−" : "+"}
        </span>
      </button>

      {basisOpen ? (
        <div className="mt-3">
          {verdict?.honesty ? (
            <p className="mb-2 t-meta leading-[1.5] text-[var(--muted)]">{verdict.honesty}</p>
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

      <button
        type="button"
        className="mt-6 flex w-full items-center justify-between border-t border-[var(--border)] pt-4 text-left"
        onClick={onLearn}
      >
        <span>
          <span className="block t-body font-semibold">What {reading.systemLabel} can and cannot do</span>
          <span className="mt-0.5 block t-secondary text-[var(--muted)]">
            How this method is worked out here, what it is good at, and its limits.
          </span>
        </span>
        <span className="t-body shrink-0 text-[var(--muted)]">→</span>
      </button>

      <div className="mt-4 space-y-2">
        <button type="button" className="btn btn-primary" onClick={onBack}>
          Read it another way
        </button>
        <button type="button" className="btn btn-secondary" onClick={onChangeTopic}>
          Ask about something else
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn btn-secondary" onClick={saveReading}>
            {saved ? "Saved" : "Save"}
          </button>
          <button type="button" className="btn btn-secondary" onClick={shareReading}>
            Share
          </button>
        </div>
      </div>
    </div>
  );
}
