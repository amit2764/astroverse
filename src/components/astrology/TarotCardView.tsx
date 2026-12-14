"use client";

import React, { useState } from "react";
import type { DrawnTarotCard } from "@/lib/tarot/deck";

export function TarotCardView({ card }: { card: DrawnTarotCard }) {
  const [revealed, setRevealed] = useState(true);

  return (
    <div className="border-b border-[#E8E4DD] py-5 last:border-b-0">
      <div className="flex items-start gap-4">
        <button
          type="button"
          onClick={() => setRevealed((r) => !r)}
          className="flex h-36 w-24 shrink-0 flex-col items-center justify-between rounded-sm border border-[#C9A66B] bg-[#F7F5F1] p-2.5 text-center transition hover:bg-[#FFFFFF]"
          aria-label={`Toggle ${card.name} card`}
        >
          <span className="text-[10px] font-medium tracking-widest text-[#777286] uppercase">
            {card.arcana}
          </span>
          <div className="flex flex-col items-center">
            <span className="font-serif text-base text-[#211D35]">
              {revealed ? card.name : "AstroVerse"}
            </span>
            {revealed && card.reversed && (
              <span className="mt-1 text-[9px] tracking-wider text-[#C9A66B] uppercase">
                Reversed
              </span>
            )}
          </div>
          <span className="text-[9px] tracking-widest text-[#777286] uppercase">
            {revealed ? card.position : "Tap"}
          </span>
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium tracking-wider text-[#6E5ACB] uppercase">
              {card.position} • {card.reversed ? "Reversed" : "Upright"}
            </span>
          </div>
          <h3 className="mt-1 font-serif text-xl text-[#211D35]">{card.name}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#777286]">
            {card.reversed ? card.reversedMeaning : card.uprightMeaning}
          </p>
          <p className="mt-2 text-xs text-[#777286]">
            {card.keywords.join(" · ")}
          </p>
        </div>
      </div>
    </div>
  );
}
