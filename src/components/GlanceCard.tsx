"use client";

import { useState } from "react";
import type { GlanceCard } from "@/lib/systems/glance";
import { FACE_COPY } from "@/lib/face-copy";

const PILL: Record<string, string> = {
  good: "pill pill-good",
  caution: "pill pill-hold",
  steady: "pill pill-steady",
};

/** One At a Glance card: a plain sentence on the face, the numbers it was read
 *  from under the control. Used by the kundli and the match, so both lead with
 *  the same shape and neither can drift from the other. */
export function GlanceCardView({ card }: { card: GlanceCard }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="list-card">
      <div className="flex items-baseline justify-between gap-2">
        <p className="list-card-title">{card.title}</p>
        {card.pill ? (
          <span className={`${PILL[card.tone] ?? PILL.steady} shrink-0`}>{card.pill}</span>
        ) : null}
      </div>
      <p className="mt-2 t-body leading-[1.5] text-[var(--text)]">{card.plain}</p>
      {card.facts.length ? (
        <>
          <button
            type="button"
            className="dcard-explore"
            aria-expanded={open}
            onClick={() => setOpen((was) => !was)}
          >
            {open ? FACE_COPY.whyClose : FACE_COPY.whyOpen}
          </button>
          <div className="dcard-why" hidden={!open}>
            {card.facts.map((fact) => (
              <p key={fact} className="dcard-line">
                {fact}
              </p>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
