"use client";

import React from "react";
import AstroLogo from "@/components/AstroLogo";

/** The first screen a new visitor sees, and the one the app falls back to when
 *  no birth details are saved. It sells the app in one screen and gets out of
 *  the way: the chart is one tap, and the sky is readable without a chart at
 *  all. */
const FEATURES = [
    {
        title: "Daily Timing & Decisions",
        body: "Real-time Nakshatra, Hora, and tight transit alerts tailored to your natal Moon.",
    },
    {
        title: "Honest Kundli & Vargas",
        body: "Transparent D1, D9, D7, and D10 calculations, clearly flagging what can and cannot be cast when birth time is unknown.",
    },
    {
        title: "Synastry & Match",
        body: "Compare any two charts across Sidereal (Vedic) or Tropical (Western) systems.",
    },
];

export function Welcome({ onCast, onExplore }: { onCast: () => void; onExplore: () => void }) {
    return (
        <div className="screen px-6">
            <section className="welcome-hero">
                <AstroLogo size={56} title="AstroVerse" />
                <span className="wordmark welcome-wordmark serif">
                    <span className="wm-a">Astro</span>
                    <span className="wm-v">Verse</span>
                </span>
                <p className="eyebrow welcome-eyebrow">Vedic &amp; Western ephemeris</p>
                <h1 className="serif welcome-headline">Precision astrology, written like a personal almanac.</h1>
                <p className="welcome-sub">
                    Daily planetary transits, honest kundli analysis, and chart compatibility, computed to the arc-minute
                    without generic horoscope fluff.
                </p>
                <button type="button" className="welcome-cta" onClick={onCast}>
                    Cast My Chart
                </button>
                <button type="button" className="welcome-ghost" onClick={onExplore}>
                    Explore Today&apos;s Sky First
                </button>
            </section>

            <section className="welcome-cards">
                {FEATURES.map((feature) => (
                    <article key={feature.title} className="welcome-card">
                        <h2 className="serif welcome-card-title">{feature.title}</h2>
                        <p className="welcome-card-body">{feature.body}</p>
                    </article>
                ))}
            </section>

            <p className="welcome-note">Your birth details stay stored locally on your device.</p>
        </div>
    );
}
