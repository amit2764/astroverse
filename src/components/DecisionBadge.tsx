"use client";

import React from "react";
import type { Verdict } from "@/lib/astrology/decisions";

/** The four decision states, in the palette the brief names: sage for go,
 *  amber for hold, terracotta for avoid, cream for the ones the sky leaves
 *  open. The icon carries the same meaning as the colour so the state does not
 *  depend on seeing colour. */
const STATES: Record<Verdict, { label: string; cls: string; icon: "check" | "pause" | "stop" | "test" }> = {
    Yes: { label: "GO", cls: "badge-go", icon: "check" },
    Hold: { label: "HOLD", cls: "badge-hold", icon: "pause" },
    No: { label: "AVOID", cls: "badge-avoid", icon: "stop" },
    Neutral: { label: "NEUTRAL", cls: "badge-neutral", icon: "test" },
};

function BadgeIcon({ kind }: { kind: "check" | "pause" | "stop" | "test" }) {
    const common = {
        width: 12,
        height: 12,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 2.4,
        strokeLinecap: "round" as const,
        strokeLinejoin: "round" as const,
        "aria-hidden": true,
    };
    if (kind === "check") return <svg {...common}><path d="m4 12.5 5 5L20 6.5" /></svg>;
    if (kind === "pause") return <svg {...common}><path d="M9 5v14M15 5v14" /></svg>;
    if (kind === "stop") return <svg {...common}><path d="M6 6l12 12M18 6 6 18" /></svg>;
    return <svg {...common}><circle cx="12" cy="12" r="8" /><path d="M12 8h.01" /></svg>;
}

export function DecisionBadge({ verdict, long }: { verdict: Verdict; long?: boolean }) {
    const state = STATES[verdict];
    return (
        <span className={`badge ${state.cls}`}>
            <BadgeIcon kind={state.icon} />
            {long ? `${state.label}${verdict === "Yes" ? " / GOOD FOR" : verdict === "Hold" ? " / CAUTION" : verdict === "No" ? " / WAIT" : " / TEST"}` : state.label}
        </span>
    );
}

/** One small line icon per decision, so a card is recognisable before the
 *  question is read. */
export function DecisionIcon({ id }: { id: string }) {
    const common = {
        width: 18,
        height: 18,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.5,
        strokeLinecap: "round" as const,
        strokeLinejoin: "round" as const,
        "aria-hidden": true,
    };
    switch (id) {
        case "message":
        case "hard":
            return <svg {...common}><path d="M4 6h16v10H9l-5 4z" /><path d="M8 10h8M8 13h5" /></svg>;
        case "sign":
            return <svg {...common}><path d="M4 20h16" /><path d="M6 16 16.5 5.5a2 2 0 0 1 3 3L9 19H6z" /></svg>;
        case "money":
        case "buy":
            return <svg {...common}><circle cx="12" cy="12" r="8" /><path d="M12 7v10M9.5 9.5h4a1.8 1.8 0 0 1 0 3.6h-3a1.8 1.8 0 0 0 0 3.6h4" /></svg>;
        case "travel":
            return <svg {...common}><path d="M3 13.5 21 4l-5.5 17-3-6.5z" /></svg>;
        case "cut":
            return <svg {...common}><circle cx="6" cy="6" r="2.4" /><circle cx="6" cy="18" r="2.4" /><path d="M8 7.5 20 18M8 16.5 20 6" /></svg>;
        default:
            return <svg {...common}><path d="M12 3v4M12 17v4M3 12h4M17 12h4" /><circle cx="12" cy="12" r="3.4" /></svg>;
    }
}
