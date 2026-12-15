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
  methods,
  onEditBirth,
}: {
  onPick: (topic: Topic) => void;
  hasProfile: boolean;
  /** How many reading methods this profile can use, counted from the live list. */
  methods: number;
  onEditBirth: () => void;
}) {
  return (
    <div className="screen flex flex-col px-5">
      <header className="shrink-0">
        <p className="eyebrow">{methods} ways to read</p>
        <h1 className="serif mt-1 text-[28px] leading-[1.08]">What do you want to know?</h1>
        <p className="mt-1.5 text-[15.5px] leading-[1.5] text-[var(--muted)]">
          Pick what is on your mind. Your birth details go in once, then you can read the same
          question {methods} ways.
        </p>
      </header>

      {/* Fills whatever is left of the screen, so the page ends with the last
          card instead of leaving an empty band under it. */}
      <div className="mt-6 flex-1">
        {TOPICS.map((topic) => {
          const Icon = ICONS[topic.id];
          return (
            <button
              key={topic.id}
              type="button"
              onClick={() => onPick(topic)}
              className="flex w-full items-baseline gap-3 border-t border-[var(--border)] py-3.5 text-left transition active:opacity-70"
            >
              <span className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center text-[var(--accent)]">
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-semibold leading-[1.35] text-[var(--text)]">
                  {topic.label}
                </span>
                <span className="mt-0.5 block text-[14px] leading-[1.5] text-[var(--muted)]">
                  {topic.blurb}
                </span>
              </span>
              <span className="shrink-0 text-[var(--muted)]">→</span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 shrink-0 text-center">
        {hasProfile ? (
          <button type="button" className="btn btn-quiet" onClick={onEditBirth}>
            Edit my birth details
          </button>
        ) : (
          <p className="text-[14px] leading-[1.62] text-[var(--muted)]">
            Your birth date, time and place stay on this device.
          </p>
        )}
      </div>
    </div>
  );
}
