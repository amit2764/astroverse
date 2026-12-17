"use client";

import { useState } from "react";
import type { DrawnCardView, RevealCard } from "@/lib/systems/catalog";
import { haptic } from "@/lib/telegram";

/** The back of a card before it is turned: the deck's own motif, no card information. */
function CardBack() {
  return (
    <span className="tarot-frame tarot-back" aria-hidden>
      <span className="tarot-back-mark">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3.2 13.9 9l5.9 1.7-5.9 1.7L12 18.2 10.1 12.4 4.2 10.7 10.1 9z" />
          <circle cx="12" cy="10.7" r="7.6" />
        </svg>
      </span>
    </span>
  );
}

/** The card's own art, from the 1910 Rider–Waite–Smith deck: the draw the reading
 *  actually made, upright or reversed as it landed. */
function CardFace({ card }: { card: DrawnCardView }) {
  return (
    <span className="tarot-frame" data-reversed={card.reversed ? "true" : "false"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/tarot/${card.id}.webp`}
        alt={`${card.name}${card.reversed ? ", reversed" : ""}`}
        width={179}
        height={300}
        loading="lazy"
        decoding="async"
      />
    </span>
  );
}

export function TarotCard({
  card,
  size = "spread",
  index = 0,
  active = false,
  onPick,
  onReveal,
}: {
  card: DrawnCardView;
  size?: "spread" | "single" | "strip";
  index?: number;
  active?: boolean;
  onPick?: (index: number) => void;
  /** Told which card was turned, so the screen can hold the answer until they all are. */
  onReveal?: (index: number) => void;
}) {
  const label = `${card.position}: ${card.name}${card.reversed ? ", reversed" : ""}`;
  // A card is dealt face down and turned by the person reading it: the flip is the moment
  // the draw becomes theirs, so it carries the selection haptic rather than a plain tap.
  const [revealed, setRevealed] = useState(false);
  const turn = () => {
    if (!revealed) {
      setRevealed(true);
      haptic("selectionChanged");
      onReveal?.(index);
    }
    onPick?.(index);
  };
  return (
    <div className="tarot-item" data-size={size} data-revealed={revealed ? "true" : "false"}>
      {size === "single" ? null : <p className="tarot-pos">{card.position}</p>}
      <button
        type="button"
        className="tarot-card"
        style={{ animationDelay: `${index * 90}ms` }}
        data-active={active ? "true" : "false"}
        data-revealed={revealed ? "true" : "false"}
        aria-label={revealed ? `${label}. Tap to read this card.` : "A card face down. Tap to turn it."}
        onClick={turn}
      >
        <span className="tarot-flip">
          <CardBack />
          <span className="tarot-face">
            <CardFace card={card} />
          </span>
        </span>
      </button>
      {size === "single" ? (
        // One card: its name and the way it landed sit on one centred row under it.
        <div className="tarot-single-meta">
          <p className="tarot-name">{card.name}</p>
          <span className="tarot-badge" data-orientation={card.reversed ? "reversed" : "upright"}>
            {card.reversed ? "Reversed" : "Upright"}
          </span>
        </div>
      ) : (
        <>
          <p className="tarot-numeral">{card.numeral || "\u00a0"}</p>
          <p className="tarot-name">{card.name}</p>
          <span className="tarot-badge" data-orientation={card.reversed ? "reversed" : "upright"}>
            {card.reversed ? "Reversed" : "Upright"}
          </span>
        </>
      )}
    </div>
  );
}

/** The draw as it was laid: three cards, one card, or the ten of a Celtic cross in a
 *  strip you can swipe. Tapping a card opens its own interpretation below. */
export function TarotSpread({
  cards,
  onPick,
  onRedraw,
  onReveal,
  className,
}: {
  cards: DrawnCardView[];
  onPick?: (index: number) => void;
  onRedraw?: () => void;
  onReveal?: (index: number) => void;
  /** The caller sets the block's own spacing when it needs to. */
  className?: string;
}) {
  if (!cards.length) return null;
  const size: "spread" | "single" | "strip" = cards.length === 1 ? "single" : cards.length > 3 ? "strip" : "spread";
  return (
    <section className={className ?? "mt-4 mb-4"}>
      <div className={size === "strip" ? "tarot-strip" : size === "single" ? "tarot-single" : "tarot-spread"}>
        {cards.map((card, index) => (
          <TarotCard
            key={`${card.position}-${card.id}`}
            card={card}
            size={size}
            index={index}
            onPick={onPick}
            onReveal={onReveal}
          />
        ))}
      </div>
      {onRedraw ? (
        <div className="tarot-redraw">
          <button type="button" className="chip" onClick={onRedraw}>
            Draw Again
          </button>
        </div>
      ) : null}
    </section>
  );
}

/**
 * A draw that is not a tarot deck: three runes, or the hexagram of a cast. Same deal and
 * same turn as a tarot card, with the glyph as the face, so a rune cast or an I Ching
 * reading is turned by hand the way the cards are.
 */
export function RevealRow({
  cards,
  onReveal,
  className,
}: {
  cards: RevealCard[];
  onReveal?: (index: number) => void;
  className?: string;
}) {
  return (
    <section className={className ?? "mt-4 mb-4"}>
      <div className={cards.length === 1 ? "tarot-single" : "tarot-spread"}>
        {cards.map((card, index) => (
          <RevealCard key={`${card.position}-${card.name}`} card={card} index={index} onReveal={onReveal} />
        ))}
      </div>
    </section>
  );
}

function RevealCard({ card, index, onReveal }: { card: RevealCard; index: number; onReveal?: (index: number) => void }) {
  const [revealed, setRevealed] = useState(false);
  const turn = () => {
    if (revealed) return;
    setRevealed(true);
    haptic("selectionChanged");
    onReveal?.(index);
  };
  return (
    <div className="tarot-item" data-size={index >= 0 ? "spread" : "spread"} data-revealed={revealed ? "true" : "false"}>
      <p className="tarot-pos">{card.position}</p>
      <button
        type="button"
        className="tarot-card"
        style={{ animationDelay: `${index * 90}ms` }}
        data-revealed={revealed ? "true" : "false"}
        aria-label={revealed ? `${card.position}: ${card.name}` : "A card face down. Tap to turn it."}
        onClick={turn}
      >
        <span className="tarot-flip">
          <CardBack />
          <span className="tarot-face">
            <span className="tarot-frame reveal-face">
              <span className="reveal-glyph" aria-hidden>{card.glyph}</span>
              <span className="reveal-name">{card.name}</span>
              <span className="reveal-note">{card.note}</span>
            </span>
          </span>
        </span>
      </button>
    </div>
  );
}
