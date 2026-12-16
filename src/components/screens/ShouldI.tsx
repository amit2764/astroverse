"use client";

import React, { useState } from "react";
import type { Decision } from "@/lib/astrology/decisions";
import { classify } from "@/lib/astrology/decisions";
import { cap } from "@/lib/text";

const TONE: Record<string, string> = {
  Yes: "text-[#2f5a3c]",
  Hold: "text-[#7d5314]",
  No: "text-[#9b2f25]",
  Neutral: "text-[var(--muted)]",
};

/** One row for a decision he types himself. The seeded questions live in the
 *  carousel above, so this is the only place a question is asked by hand. */
export function AskOwn({ decisions }: { decisions: Decision[] }) {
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
    <div>
      <form onSubmit={ask} className="ask-row">
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Should I buy that ticket?"
          aria-label="Ask your own decision"
        />
        <button type="submit" disabled={!typed.trim()}>
          Decide
        </button>
      </form>
      {answer ? (
        <div className="qbox-panel">
          <p className={`font-semibold ${TONE[answer.verdict]}`}>
            {answer.question} · {answer.verdict}
          </p>
          <ul className="qbox-lines">
            {answer.lines.map((line) => (
              <li key={line}>{cap(line)}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {missed ? (
        <div className="qbox-panel">
          <p>That does not read as a decision. The closest ones:</p>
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
  );
}
