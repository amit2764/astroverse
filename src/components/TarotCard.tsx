"use client";

import type { DrawnCardView } from "@/lib/systems/catalog";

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
}: {
  card: DrawnCardView;
  size?: "spread" | "single" | "strip";
  index?: number;
  active?: boolean;
  onPick?: (index: number) => void;
}) {
  const label = `${card.position}: ${card.name}${card.reversed ? ", reversed" : ""}`;
  return (
    <div className="tarot-item" data-size={size}>
      {size === "single" ? null : <p className="tarot-pos">{card.position}</p>}
      <button
        type="button"
        className="tarot-card"
        style={{ animationDelay: `${index * 90}ms` }}
        data-active={active ? "true" : "false"}
        aria-label={`${label}. Tap to read this card.`}
        onClick={() => onPick?.(index)}
      >
        <CardFace card={card} />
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
  className,
}: {
  cards: DrawnCardView[];
  onPick?: (index: number) => void;
  onRedraw?: () => void;
  /** The caller sets the block's own spacing when it needs to. */
  className?: string;
}) {
  if (!cards.length) return null;
  const size: "spread" | "single" | "strip" = cards.length === 1 ? "single" : cards.length > 3 ? "strip" : "spread";
  return (
    <section className={className ?? "mt-4 mb-4"}>
      <div className={size === "strip" ? "tarot-strip" : size === "single" ? "tarot-single" : "tarot-spread"}>
        {cards.map((card, index) => (
          <TarotCard key={`${card.position}-${card.id}`} card={card} size={size} index={index} onPick={onPick} />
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
