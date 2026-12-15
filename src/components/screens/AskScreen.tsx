"use client";

import React, { useRef, useState } from "react";
import { useApp } from "@/lib/hooks";
import { Banner, EmptyState } from "@/components/ui";

interface Message {
  role: "user" | "assistant";
  text: string;
}

const SUGGESTIONS = [
  "What should I focus on at work this month?",
  "Why do my relationships keep following the same pattern?",
  "Is this a good time to change jobs?",
  "What do I need to stop doing?",
];

export function AskScreen({ onSetup }: { onSetup: () => void }) {
  const app = useApp();
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  async function ask(text: string) {
    const trimmed = text.trim();
    if (!trimmed || !app.chart || busy) return;
    setError(null);
    setQuestion("");
    const history = messages;
    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setBusy(true);
    try {
      const res = await fetch("/api/astrologer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chart: app.chart, question: trimmed, history }),
      });
      const data = (await res.json()) as { answer?: string; source?: string; error?: string };
      if (!res.ok || !data.answer) {
        setError(data.error ?? "That question did not go through.");
        return;
      }
      setSource(data.source ?? null);
      setMessages((prev) => [...prev, { role: "assistant", text: data.answer as string }]);
      requestAnimationFrame(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }));
    } catch {
      setError("Network problem while asking. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!app.chart) {
    return (
      <div className="screen px-5">
        <header className="mb-4">
          <p className="eyebrow">Ask</p>
          <h1 className="serif mt-1 text-[30px] leading-tight">The astrologer</h1>
        </header>
        <EmptyState
          title="It needs your chart first"
          body="Answers are built from your actual placements and today's transits, so the chart comes first."
          action={
            <button type="button" className="btn btn-primary" onClick={onSetup}>
              Set up my chart
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="screen flex flex-col px-5">
      <header className="mb-3">
        <p className="eyebrow">Ask</p>
        <h1 className="serif mt-1 text-[30px] leading-tight">The astrologer</h1>
        <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted)]">
          Grounded in your {app.chart.sunSign} Sun, {app.chart.moonSign} Moon
          {app.chart.ascendantSign ? `, ${app.chart.ascendantSign} Rising` : ""} and today&apos;s sky.
          {source ? ` Answered ${source === "computed" ? "from your chart" : "with AI from your chart"}.` : ""}
        </p>
      </header>

      {messages.length === 0 ? (
        <div className="space-y-2">
          <p className="text-[12.5px] text-[var(--muted)]">Start with one of these, or ask your own.</p>
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              className="card-flat w-full px-3.5 py-3 text-left text-[13px] transition hover:bg-[var(--surface-2)]"
              onClick={() => void ask(suggestion)}
            >
              {suggestion}
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-3 pb-2">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`max-w-[92%] rounded-[18px] px-3.5 py-2.5 text-[13.5px] leading-relaxed ${
                message.role === "user"
                  ? "ml-auto bg-[var(--accent)] text-[var(--on-accent)]"
                  : "mr-auto border border-[var(--border)] bg-[var(--surface)] text-[var(--text-soft)]"
              }`}
            >
              {message.text}
            </div>
          ))}
          {busy ? (
            <div className="mr-auto flex items-center gap-2 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5">
              <span className="spinner" aria-hidden />
              <span className="text-[12.5px] text-[var(--muted)]">Reading your chart</span>
            </div>
          ) : null}
          <div ref={endRef} />
        </div>
      )}

      {error ? (
        <div className="mt-2">
          <Banner tone="error">{error}</Banner>
        </div>
      ) : null}

      <form
        className="sticky bottom-[76px] mt-3 flex gap-2 bg-[var(--bg)] py-2"
        onSubmit={(event) => {
          event.preventDefault();
          void ask(question);
        }}
      >
        <input
          className="field min-w-0 flex-1"
          placeholder="Ask about your chart"
          value={question}
          maxLength={400}
          onChange={(event) => setQuestion(event.target.value)}
        />
        <button type="submit" className="btn btn-primary btn-inline px-5" disabled={busy || question.trim().length < 2}>
          Ask
        </button>
      </form>
    </div>
  );
}
