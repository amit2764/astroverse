"use client";

import React, { useState } from "react";
import { TOPICS, type Topic } from "@/lib/systems/catalog";
import { AutoCarousel, TopicCard } from "@/components/ShouldCarousel";

/**
 * The Readings screen: one engraved topic card at a time, centred, with the
 * dots under it.
 *
 * The top of the screen answers three questions in the space of two chips and a link: which
 * two charts the readings are built from, where each one lives, and how to see every method
 * compared. The long explanation that used to sit here pushed the first topic card off the
 * fold, so it moved behind "What's inside" where someone who wants it can open it.
 */
export function Landing({
  onPick,
  onKundli,
  onToday,
  onCompare,
}: {
  onPick: (topic: Topic) => void;
  onKundli: () => void;
  onToday: () => void;
  onCompare: () => void;
}) {
  const [sheet, setSheet] = useState(false);

  return (
    <div className="screen flex flex-col px-0">
      <header className="readings-head px-6">
        <h1 className="serif t-headline">Readings</h1>
        {/* One line, because a stranger arriving from a link should know what is free and
            what costs, without the screen turning into a pitch. */}
        <p className="t-secondary text-[var(--muted)]">
          Today&rsquo;s reading and your chart are free. Pro is 199 Stars once.
        </p>
      </header>

      <div className="readings-chips px-6">
        <div className="reading-chip">
          <span className="reading-chip-name">Western</span>
          <span className="reading-chip-scope">Tropical &middot; Transits</span>
          <button
            type="button"
            className="reading-chip-link"
            onClick={onToday}
            aria-label="Open the Today tab"
          >
            Today &rarr;
          </button>
        </div>
        <div className="reading-chip">
          <span className="reading-chip-name">Vedic</span>
          <span className="reading-chip-scope">Sidereal &middot; Kundli</span>
          <button
            type="button"
            className="reading-chip-link"
            onClick={onKundli}
            aria-label="Open your Kundli"
          >
            Kundli &rarr;
          </button>
        </div>
      </div>

      <div className="readings-actions px-6">
        <button type="button" className="readings-compare" onClick={onCompare}>
          Compare all methods
        </button>
        <button
          type="button"
          className="readings-info"
          onClick={() => setSheet(true)}
          aria-label="What each method covers"
        >
          What&rsquo;s inside
        </button>
      </div>

      <AutoCarousel
        items={TOPICS}
        getKey={(topic) => topic.id}
        label="Topics"
        className="tcarousel"
        renderItem={(topic, _index, active) => (
          <TopicCard topic={topic} active={active} onOpen={() => onPick(topic)} onFocus={() => {}} />
        )}
      />

      {sheet ? (
        <div
          className="readings-sheet"
          role="dialog"
          aria-modal="true"
          aria-label="What each method covers"
          onClick={() => setSheet(false)}
        >
          <div className="readings-sheet-panel" onClick={(event) => event.stopPropagation()}>
            <div className="readings-sheet-head">
              <h2 className="serif t-title">What each method covers</h2>
              <button type="button" className="readings-sheet-close" onClick={() => setSheet(false)}>
                Close
              </button>
            </div>
            <div className="readings-sheet-col">
              <p className="reading-chip-name">Western</p>
              <p className="reading-sheet-body">
                Tropical chart, modern psychological transits, house progressions and void moon
                tracking. The transits and the void moon are on Today.
              </p>
            </div>
            <div className="readings-sheet-col">
              <p className="reading-chip-name">Vedic</p>
              <p className="reading-sheet-body">
                Sidereal chart, nakshatras, Sade Sati, Varshaphala year chart, dashas and Panchanga
                timings. Sade Sati and the vargas are on Kundli.
              </p>
            </div>
            <p className="reading-sheet-note">
              Every topic runs on both systems and shows where they agree. Open one and the reading
              names the method on each line, so you can see which chart a sentence came from.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
