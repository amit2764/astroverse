"use client";

import React, { useState } from "react";
import type { Decision } from "@/lib/astrology/decisions";
import { classify } from "@/lib/astrology/decisions";

const TONE: Record<string, string> = {
  Yes: "text-[var(--accent)]",
  Hold: "text-[var(--muted)]",
  Neutral: "text-[var(--muted)]",
  No: "text-[var(--text)]",
};

export function ShouldI({ decisions }: { decisions: Decision[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [answer, setAnswer] = useState<Decision | null>(null);
  const [missed, setMissed] = useState<Decision[] | null>(null);

  function ask(event: React.FormEvent) {
    event.preventDefault();
    const matches = classify(typed, decisions);
    if (!matches.length) {
      setAnswer(null);
      setMissed(decisions.slice(0, 3));
      return;
    }
    setMissed(null);
    setAnswer(matches[0]);
  }

  return (
    <section className="mt-6 border-t border-[var(--border)] pt-5">
      <div className="qbox-list">
        {decisions.map((d) => (
          <div key={d.id} className="qbox-item">
            <button
              type="button"
              className="qbox"
              onClick={() => setOpen(open === d.id ? null : d.id)}
              aria-expanded={open === d.id}
            >
              <span className="qbox-question">{d.question}</span>
              <span className={`qbox-verdict ${TONE[d.verdict]}`}>{d.verdict}</span>
            </button>
            {open === d.id ? (
              <div className="qbox-panel">
                <ul className="qbox-lines">
                  {d.lines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ))}

        <div className="qbox-item">
          <form onSubmit={ask} className="qbox qbox-ask">
            <input
              className="qbox-input"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder="Ask your own"
              aria-label="Ask your own decision"
            />
            <button type="submit" className="qbox-ask-btn" disabled={!typed.trim()}>
              Decide
            </button>
          </form>
          {answer ? (
            <div className="qbox-panel">
              <p className={`font-semibold ${TONE[answer.verdict]}`}>{answer.verdict}</p>
              <ul className="qbox-lines">
                {answer.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {missed ? (
            <div className="qbox-panel">
              <p>I cannot read that as a decision. Closest ones:</p>
              <div className="mt-1 flex flex-wrap gap-2">
                {missed.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className="chip"
                    onClick={() => {
                      setTyped(m.question);
                      setAnswer(m);
                      setMissed(null);
                    }}
                  >
                    {m.question}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
