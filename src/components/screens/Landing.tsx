"use client";

import React from "react";
import { TOPICS, type Topic } from "@/lib/systems/catalog";
import { AutoCarousel, TopicCard } from "@/components/ShouldCarousel";

/**
 * The Readings screen: the heading, then the readings.
 *
 * Nothing sits above the topic cards. The free/Pro line, the comparison link and the method
 * list were all removed by Amit's call: the tab is a heading and the readings, and the
 * comparison lives on the Systems screen where it belongs. The price still appears where Pro
 * is actually bought, in Settings and in the Pro block on Today.
 */
export function Landing({
  onPick,
}: {
  onPick: (topic: Topic) => void;
}) {
  return (
    <div className="screen flex flex-col px-0">
      <h1 className="serif t-headline px-6 pb-4">Readings</h1>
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
