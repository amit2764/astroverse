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
      <p className="tarot-pos">{card.position}</p>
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
      <p className="tarot-numeral">{card.numeral || "\u00a0"}</p>
      <p className="tarot-name">{card.name}</p>
      <span className="tarot-badge" data-orientation={card.reversed ? "reversed" : "upright"}>
        {card.reversed ? "Reversed" : "Upright"}
      </span>
    </div>
  );
}

/** The draw as it was laid: three cards, one card, or the ten of a Celtic cross in a
 *  strip you can swipe. Tapping a card opens its own interpretation below. */
export function TarotSpread({
  cards,
  onPick,
  onRedraw,
}: {
  cards: DrawnCardView[];
  onPick?: (index: number) => void;
  onRedraw?: () => void;
}) {
  if (!cards.length) return null;
  const size: "spread" | "single" | "strip" = cards.length === 1 ? "single" : cards.length > 3 ? "strip" : "spread";
  return (
    <section className="mt-4 mb-4">
      <div className={size === "strip" ? "tarot-strip" : size === "single" ? "tarot-single" : "tarot-spread"}>
        {cards.map((card, index) => (
          <TarotCard key={`${card.position}-${card.id}`} card={card} size={size} index={index} onPick={onPick} />
        ))}
      </div>
      <p className="mt-3 t-meta leading-[1.5] text-[var(--muted)]">
        {cards.length === 1
          ? "One card from the 78-card deck, shown as it landed."
          : `${cards.length} cards from the 78-card deck, shown as they landed.`}
        {onPick ? " Tap a card to open its reading." : ""}
      </p>
      {onRedraw ? (
        <button type="button" className="chip mt-3" onClick={onRedraw}>
          Draw again
        </button>
      ) : null}
    </section>
  );
}
