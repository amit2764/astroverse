"use client";

import React from "react";
import { TOPICS, type Topic } from "@/lib/systems/catalog";
import { AutoCarousel, TopicCard } from "@/components/ShouldCarousel";

/**
 * The Readings screen: one engraved topic card at a time, centred, with the
 * dots under it. The grid that used to sit below repeated the same eight
 * topics, so it is gone and the carousel is the screen.
 */
export function Landing({
  onPick,
  onKundli,
  onToday,
}: {
  onPick: (topic: Topic) => void;
  onKundli: () => void;
  onToday: () => void;
}) {
  return (
    <div className="screen flex flex-col px-0">
      <h1 className="serif t-headline px-6 pb-2">Readings</h1>
      {/* One line, because a stranger arriving from a link should know what is free and
          what costs, without the screen turning into a pitch. */}
      <p className="t-secondary px-6 pb-4 text-[var(--muted)]">
        Today&rsquo;s reading and your chart are free. Pro is 199 Stars once.
      </p>
      <div className="px-6 pb-4">
        <div className="methods-card">
          <p className="methods-title">Deep Dive: Run every method and compare</p>
          <p className="methods-body">
            Every topic below runs on both systems and shows where they agree. Open one and the reading carries the
            Western chart and the Vedic chart side by side, with the method named on each line.
          </p>
          <div className="methods-grid">
            <div className="method-col">
              <p className="method-name">Western</p>
              <p className="method-body">
                Tropical chart, modern psychological transits, house progressions, void moon tracking.
              </p>
              <button type="button" className="method-link" onClick={onToday}>
                Void moon and today&rsquo;s transits are on Today
              </button>
            </div>
            <div className="method-col">
              <p className="method-name">Vedic (Kundli)</p>
              <p className="method-body">
                Sidereal chart, Nakshatras, Sade Sati, Varshaphala year chart, Dashas, and Panchanga timings.
              </p>
              <button type="button" className="method-link" onClick={onKundli}>
                Sade Sati and the vargas are on your kundli
              </button>
            </div>
          </div>
        </div>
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
    </div>
  );
}
