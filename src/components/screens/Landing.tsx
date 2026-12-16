"use client";

import React from "react";
import {
  Activity,
  Briefcase,
  GraduationCap,
  Heart,
  Home,
  IndianRupee,
  TrendingUp,
  Users,
} from "lucide-react";
import { TOPICS, type Topic } from "@/lib/systems/readings";
import { AutoCarousel, TopicCard } from "@/components/ShouldCarousel";

const ICONS: Record<Topic["id"], typeof Heart> = {
  marriage: Heart,
  business: Briefcase,
  career: TrendingUp,
  study: GraduationCap,
  relationships: Users,
  health: Activity,
  money: IndianRupee,
  family: Home,
};

export function Landing({
  onPick,
  hasProfile,
  onEditBirth,
}: {
  onPick: (topic: Topic) => void;
  hasProfile: boolean;
  onEditBirth: () => void;
}) {
  return (
    <div className="screen flex flex-col">
      <AutoCarousel
        items={TOPICS}
        getKey={(topic) => topic.id}
        label="Topics"
        className="tcarousel"
        renderItem={(topic, _index, active) => (
          <TopicCard
            topic={topic}
            active={active}
            onOpen={() => onPick(topic)}
            onFocus={() => {}}
          />
        )}
      />

      <div className="flex-1 px-6 pt-2">
        <div className="cat-grid">
          {TOPICS.map((topic) => {
            const Icon = ICONS[topic.id];
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => onPick(topic)}
                className="cat-card"
                aria-label={topic.label}
              >
                <span className="cat-disc">
                  <Icon className="h-[19px] w-[19px]" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
                </span>
                <span className="cat-label">{topic.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 shrink-0 px-6 text-center">
        {hasProfile ? (
          <button type="button" className="btn btn-quiet" onClick={onEditBirth}>
            Edit my birth details
          </button>
        ) : null}
      </div>
    </div>
  );
}
