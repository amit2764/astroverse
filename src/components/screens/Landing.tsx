"use client";

import React from "react";
import { TOPICS, type Topic } from "@/lib/systems/readings";
import { AutoCarousel, TopicCard } from "@/components/ShouldCarousel";

/**
 * The Readings screen: one engraved topic card at a time, centred, with the
 * dots under it. The grid that used to sit below repeated the same eight
 * topics, so it is gone and the carousel is the screen.
 */
export function Landing({ onPick }: { onPick: (topic: Topic) => void }) {
  return (
    <div className="screen flex flex-col justify-center px-0">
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
