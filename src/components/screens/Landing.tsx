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
    <div className="screen flex flex-col px-5">
      <header className="shrink-0">
        <h1 className="card serif px-4 py-3.5 text-[24px] leading-[1.15]">What do you want to know?</h1>
      </header>

      <div className="mt-6 flex-1">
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

      <div className="mt-3 shrink-0 text-center">
        {hasProfile ? (
          <button type="button" className="btn btn-quiet" onClick={onEditBirth}>
            Edit my birth details
          </button>
        ) : null}
      </div>
    </div>
  );
}
