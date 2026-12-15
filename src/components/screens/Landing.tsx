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
    <div className="screen px-5">
      <header className="mb-6 pt-1">
        <p className="eyebrow">AstroVerse</p>
        <h1 className="serif mt-1 text-[34px] leading-[1.1]">What do you want to know?</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--muted)]">
          Pick the thing that is actually on your mind. You will add your birth details once, then
          read the same question through Western, Vedic, Tarot and Numerology.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3">
        {TOPICS.map((topic) => {
          const Icon = ICONS[topic.id];
          return (
            <button
              key={topic.id}
              type="button"
              onClick={() => onPick(topic)}
              className="card fade-up flex min-h-[124px] flex-col justify-between p-3.5 text-left transition active:scale-[0.99]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-2)] text-[var(--accent)]">
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
              </span>
              <span className="mt-2 block">
                <span className="block text-[15px] font-semibold leading-tight">{topic.label}</span>
                <span className="mt-0.5 block text-[11px] leading-snug text-[var(--muted)]">
                  {topic.blurb}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 text-center">
        {hasProfile ? (
          <button type="button" className="btn btn-quiet" onClick={onEditBirth}>
            Edit my birth details
          </button>
        ) : (
          <p className="text-[11.5px] leading-relaxed text-[var(--muted)]">
            Your birth date, time and place stay on this device.
          </p>
        )}
      </div>
    </div>
  );
}
