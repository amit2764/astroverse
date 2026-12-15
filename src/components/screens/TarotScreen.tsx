"use client";

import React, { useState } from "react";
import { TarotCardView } from "@/components/astrology/TarotCardView";
import { Banner, EmptyState, SectionTitle, SkeletonBlock } from "@/components/ui";
import type { DrawnTarotCard } from "@/lib/tarot/deck";

export function TarotScreen() {
  const [cards, setCards] = useState<DrawnTarotCard[]>([]);
  const [spread, setSpread] = useState<"daily" | "three_card" | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [drawnAt, setDrawnAt] = useState<string | null>(null);

  async function draw(spreadType: "daily" | "three_card") {
    setStatus("loading");
    setError(null);
    try {
      const res = await fetch("/api/tarot/draw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spreadType }),
      });
      const data = (await res.json()) as { cards?: DrawnTarotCard[]; drawnAt?: string; error?: string };
      if (!res.ok || !data.cards) {
        setStatus("error");
        setError(data.error ?? "The deck did not open. Try again.");
        return;
      }
      setCards(data.cards);
      setSpread(spreadType);
      setDrawnAt(data.drawnAt ?? new Date().toISOString());
      setStatus("ready");
    } catch {
      setStatus("error");
      setError("Network problem while drawing. Try again.");
    }
  }

  return (
    <div className="screen px-5">
      <header className="mb-4">
        <p className="eyebrow">The deck</p>
        <h1 className="serif mt-1 text-[30px] leading-tight">Tarot</h1>
        <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
          Cards are drawn on the server with a cryptographic random number, then read upright or reversed.
        </p>
      </header>

      <div className="mb-4 space-y-2">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void draw("daily")}
          disabled={status === "loading"}
        >
          {status === "loading" ? "Drawing" : "Draw my card"}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => void draw("three_card")}
          disabled={status === "loading"}
        >
          Three-card spread
        </button>
      </div>

      {status === "error" && error ? <Banner tone="error">{error}</Banner> : null}

      {status === "loading" ? (
        <div className="space-y-3">
          <SkeletonBlock height={140} />
          <SkeletonBlock height={140} />
        </div>
      ) : null}

      {status === "idle" ? (
        <EmptyState
          title="The deck is face down"
          body="One card for the day, or three for past, present and guidance. Tap draw when you are ready."
        />
      ) : null}

      {status === "ready" && cards.length > 0 ? (
        <section>
          <SectionTitle
            aside={spread === "three_card" ? <span className="chip">Three cards</span> : <span className="chip">Daily</span>}
          >
            Your draw
          </SectionTitle>
          {cards.map((card) => (
            <TarotCardView key={`${card.id}-${card.position}`} card={card} />
          ))}
          {drawnAt ? (
            <p className="mt-2 text-center text-[11px] text-[var(--muted)]">
              Drawn {new Date(drawnAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
