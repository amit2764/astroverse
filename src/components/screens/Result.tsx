"use client";

import React, { useState } from "react";
import type { SystemReading } from "@/lib/systems/readings";
import { GLOSSARY } from "@/lib/systems/glossary";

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
          const label = parts[i + 2] ?? GLOSSARY[id]?.term ?? id;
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
              <span className="term-mark" aria-hidden>
                ?
              </span>
            </button>
          );
        }
        const openId = parts.filter((_, i) => i % 3 === 1).find((id) => openKey === `${keyPrefix}-${pIndex}-${id}`);
        return (
          <React.Fragment key={`p-${pIndex}`}>
            <p className="mt-2 text-[17px] leading-[1.62] text-[var(--text-soft)]">{nodes}</p>
            {openId && GLOSSARY[openId] ? (
              <div className="mt-2 rounded-[14px] border border-[var(--border)] bg-[var(--surface-2)] p-3">
                <p className="text-[15px] font-semibold text-[var(--text)]">{GLOSSARY[openId].term}</p>
                <p className="mt-1 text-[15.5px] leading-[1.62] text-[var(--text-soft)]">
                  {GLOSSARY[openId].long}
                </p>
                {GLOSSARY[openId].here ? (
                  <p className="mt-2 text-[14.5px] leading-[1.62] text-[var(--muted)]">
                    <span className="font-semibold">In this app: </span>
                    {GLOSSARY[openId].here}
                  </p>
                ) : null}
                <button
                  type="button"
                  className="mt-2 text-[14.5px] font-semibold text-[var(--accent)]"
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

export function Result({
  reading,
  onBack,
  onChangeTopic,
  onLearn,
}: {
  reading: SystemReading;
  onBack: () => void;
  onChangeTopic: () => void;
  onLearn: () => void;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const toggle = (key: string) => setOpenKey((current) => (current === key ? null : key));
  // Long readings are scanned, not read straight through, so only the first
  // three sections start open. This is the one pattern taken from CHANI.
  const [collapsed, setCollapsed] = useState<Record<number, boolean>>({});
  const [saved, setSaved] = useState(false);

  const readingText = () =>
    [reading.headline, reading.summary, reading.answer, ...reading.sections.map((sec) => `${sec.title}\n${sec.body.replace(/\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g, (_m, id: string, label?: string) => label ?? GLOSSARY[id]?.term ?? "")}`)]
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
        void navigator.share({ title: reading.headline, text: text.slice(0, 900) });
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
    <div className="screen px-5">
      <button type="button" className="btn btn-quiet btn-inline mb-2 -ml-2 px-2" onClick={onBack}>
        ← Other readings
      </button>

      <header className="mb-4">
        <div className="flex items-center gap-2">
          <span className="chip chip-active">{reading.systemLabel}</span>
          <span className="chip">{reading.topicLabel}</span>
        </div>
        <h1 className="serif mt-3 text-[29px] leading-[1.14]">{reading.headline}</h1>
        <p className="mt-3 text-[17px] leading-[1.6] text-[var(--text-soft)]">{reading.summary}</p>
        {reading.answer ? (
          <div className="mt-5 border-l-2 border-[var(--accent)] pl-3.5">
            <p className="eyebrow mb-1">The short answer</p>
            <p className="text-[17px] leading-[1.6] text-[var(--text)]">{reading.answer}</p>
            {reading.verdict ? (
              <p className="mt-2 border-t border-[var(--border)] pt-2 text-[14.5px] leading-[1.62] text-[var(--text-soft)]">
                <span className="font-semibold">{reading.verdict.call}</span> · {reading.verdict.confidence}{" "}
                confidence. {reading.verdict.reasoning}
              </p>
            ) : null}
          </div>
        ) : null}

        <p className="mt-2 text-[14.5px] text-[var(--muted)]">
          {reading.sections.length} sections, {["iching", "runes", "tarot", "celtic", "yesno"].includes(reading.system) ? "built from a real random draw" : "all computed from your birth details"}. Tap any underlined word to
          see what it means, or a section title to fold it.
        </p>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            className="chip"
            onClick={() => setCollapsed({})}
          >
            Open all
          </button>
          <button
            type="button"
            className="chip"
            onClick={() =>
              setCollapsed(
                Object.fromEntries(reading.sections.map((_, index) => [index, true]))
              )
            }
          >
            Fold all
          </button>
        </div>
      </header>

      <div className="mt-7">
        <div className="space-y-0">
        {reading.sections.map((section, index) => (
          <section
            key={`${section.title}-${index}`}
            className={
              section.limit
                ? "border-t border-[var(--border)] py-5 text-[var(--muted)]"
                : "border-t border-[var(--border)] py-5"
            }
          >
            <button
              type="button"
              className="flex w-full items-baseline justify-between gap-3 text-left"
              onClick={() => toggleSection(index)}
              aria-expanded={isOpen(index)}
            >
              <h2 className="serif text-[21px] leading-[1.25]">{section.title}</h2>
              <span className="shrink-0 text-[12px] font-semibold text-[var(--muted)]">
                {index + 1}/{reading.sections.length} {isOpen(index) ? "−" : "+"}
              </span>
            </button>

            {!isOpen(index) ? (
              <p className="mt-1 line-clamp-1 text-[15px] text-[var(--muted)]">
                {section.body.replace(/\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g, (_m, id: string, label?: string) => label ?? GLOSSARY[id]?.term ?? "")}
              </p>
            ) : null}

            {isOpen(index) ? <ExplainedText
              text={section.body}
              openKey={openKey}
              onToggle={toggle}
              keyPrefix={`s${index}`}
            /> : null}

            {isOpen(index) && section.cites?.length ? (
              <div className="mt-3 border-t border-[var(--border)] pt-2">
                <p className="eyebrow mb-1">Read from</p>
                <ul className="space-y-1">
                  {section.cites.map((cite) => (
                    <li
                      key={cite}
                      className="flex gap-2 text-[14.5px] leading-[1.5] text-[var(--muted)]"
                    >
                      <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
                      {cite}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        ))}
        </div>
      </div>

      {reading.timeline?.length ? (
        <section className="mt-7 border-t border-[var(--border)] pt-6">
          <p className="eyebrow mb-2">The dates that matter for this question</p>
          <ul className="space-y-2">
            {reading.timeline.map((entry) => (
              <li key={`${entry.date}-${entry.what}`} className="flex gap-3">
                <span className="w-16 shrink-0 text-[14px] font-semibold text-[var(--accent)]">
                  {entry.date}
                </span>
                <span className="min-w-0 text-[15px] leading-[1.5] text-[var(--text-soft)]">
                  {entry.what}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <button
        type="button"
        className="mt-7 flex w-full items-center justify-between border-t border-[var(--border)] pt-5 text-left"
        onClick={onLearn}
      >
        <span>
          <span className="block text-[17px] font-semibold">
            What {reading.systemLabel} can and cannot do
          </span>
          <span className="mt-0.5 block text-[14.5px] text-[var(--muted)]">
            How this system is calculated here, what it is good at, and its limits.
          </span>
        </span>
        <span className="shrink-0 text-[var(--muted)]">→</span>
      </button>

      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-2">Every fact this reading used</p>
        <ul className="space-y-1.5">
          {reading.evidence.map((item) => (
            <li key={item} className="flex gap-2 text-[15px] leading-[1.5] text-[var(--muted)]">
              <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-3 text-[14px] leading-[1.62] text-[var(--muted)]">{reading.disclaimer}</p>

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
