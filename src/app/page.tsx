"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Compass,
  Layers,
  Heart,
  User,
  BookOpen,
  MessageSquare,
  ChevronRight,
} from "lucide-react";
import { useTelegram } from "@/components/TelegramProvider";
import { NatalChartWheel } from "@/components/astrology/NatalChartWheel";
import { TarotCardView } from "@/components/astrology/TarotCardView";
import type { BirthChartResult, AstrologySystem } from "@/lib/astrology/types";
import type { DrawnTarotCard } from "@/lib/tarot/deck";

type Tab = "home" | "chart" | "match" | "moon" | "profile" | "tarot" | "ask";
type ChartSubTab = "wheel" | "planets" | "houses" | "aspects";

export default function AstroVerseApp() {
  const { firstName, isTelegram } = useTelegram();
  const [step, setStep] = useState<"welcome" | "birth" | "app">("welcome");
  const [tab, setTab] = useState<Tab>("home");
  const [chartSubTab, setChartSubTab] = useState<ChartSubTab>("wheel");
  const [system, setSystem] = useState<AstrologySystem>("western");

  // Birth Profile State
  const [birthDate, setBirthDate] = useState("1994-10-14");
  const [birthTime, setBirthTime] = useState("08:42");
  const [birthTimeUnknown, setBirthTimeUnknown] = useState(false);
  const [birthCity, setBirthCity] = useState("London, United Kingdom");
  const [chart, setChart] = useState<BirthChartResult | null>(null);
  const [loadingChart, setLoadingChart] = useState(false);

  // Tarot State
  const [tarotCards, setTarotCards] = useState<DrawnTarotCard[]>([]);
  const [loadingTarot, setLoadingTarot] = useState(false);

  // AI Astrologer State
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<
    Array<{ role: "user" | "assistant"; text: string }>
  >([
    {
      role: "assistant",
      text: "Ask a question about your natal chart, current transits, or a relationship dynamic. Responses are grounded in your calculated placements.",
    },
  ]);

  const [todayFormatted, setTodayFormatted] = useState("");
  useEffect(() => {
    setTodayFormatted(
      new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      })
    );
  }, []);

  async function handleCalculateChart(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setLoadingChart(true);
    try {
      const res = await fetch("/api/chart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          birthDate,
          birthTime: birthTimeUnknown ? null : birthTime,
          birthTimeUnknown,
          latitude: 51.5074,
          longitude: -0.1278,
          timezoneOffsetMinutes: 0,
          system,
        }),
      });
      const data = await res.json();
      if (data.chart) {
        setChart(data.chart);
        setStep("app");
        setTab("home");
      }
    } finally {
      setLoadingChart(false);
    }
  }

  async function handleDrawTarot(spreadType: "daily" | "three_card") {
    setLoadingTarot(true);
    try {
      const res = await fetch("/api/tarot/draw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ spreadType }),
      });
      const data = await res.json();
      if (data.cards) setTarotCards(data.cards);
    } finally {
      setLoadingTarot(false);
    }
  }

  function handleAskSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    const q = question.trim();
    setQuestion("");
    const basis = chart
      ? `Based on your ${chart.system === "vedic" ? "Vedic Sidereal" : "Western Tropical"} chart (${chart.sunSign} Sun, ${chart.moonSign} Moon${chart.ascendantSign ? `, ${chart.ascendantSign} Ascendant` : ""})`
      : "Based on your selected system";
    setMessages((prev) => [
      ...prev,
      { role: "user", text: q },
      {
        role: "assistant",
        text: `${basis}: focus on steady, deliberate action today. Your placements favour clarity over urgency.`,
      },
    ]);
  }

  if (step === "welcome") {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-between bg-[#f7f3f8] px-[22px] py-10 text-[#362d44] animate-fade-slide">
        <div className="flex items-center justify-between text-[11px] font-medium tracking-[1.27px] text-[#705585] uppercase">
          <span>ASTROVERSE</span>
          <span>DEC 14 · THE SKY</span>
        </div>

        <div className="my-auto flex flex-col items-center text-center">
          <div className="relative flex h-44 w-44 items-center justify-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 rounded-full border border-dashed border-[#dfd4e5]"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="h-28 w-28 rounded-full border border-[#dfd4e5] bg-gradient-to-b from-[#e6dcf0] to-[#fcf9fc]"
            />
          </div>
          <span className="mt-8 text-[10px] font-medium tracking-[1.27px] text-[#705585] uppercase">
            A DAILY GUIDE TO THE SKY
          </span>
          <h1 className="mt-2 font-serif text-[38px] leading-[42px] text-[#362d44]">
            The sky has a story for you.
          </h1>
          <p className="mt-3 text-[14px] leading-[21px] text-[#5d526b]">
            Daily insights, birth charts, and cycles—look at the patterns that make you, you.
          </p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setStep("birth")}
            className="flex w-full items-center justify-between rounded-[22px] border border-[#dfd4e5] bg-[#e6dcf0] px-5 py-3.5 text-[14px] font-medium text-[#362d44] transition hover:bg-[#ddd0ea]"
          >
            <span>Find my stars</span>
            <span>→</span>
          </button>
          <button
            type="button"
            onClick={() => setStep("app")}
            className="w-full py-1 text-center text-[12px] text-[#705585]"
          >
            Already have an account? Sign in
          </button>
        </div>
      </div>
    );
  }

  if (step === "birth") {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-between bg-[#f7f3f8] px-[22px] py-8 text-[#362d44] animate-fade-slide">
        <div>
          <button
            type="button"
            onClick={() => setStep("welcome")}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#dfd4e5] bg-[#fcf9fc] text-sm"
          >
            ←
          </button>
          <span className="mt-6 block text-[10px] font-medium tracking-[1.27px] text-[#705585] uppercase">
            THE BEGINNING
          </span>
          <h1 className="mt-1.5 font-serif text-[34px] leading-[38px] text-[#362d44]">
            It starts with your birth.
          </h1>
          <p className="mt-2 text-[13px] leading-[19px] text-[#5d526b]">
            Your birth details help us map the sky at the moment you arrived.
          </p>

          <form onSubmit={handleCalculateChart} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#705585]">
                Birth date
              </label>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full rounded-[16px] border border-[#dfd4e5] bg-[#fcf9fc] px-4 py-3 text-sm"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#705585]">
                Birth time
              </label>
              <input
                type="time"
                value={birthTime}
                disabled={birthTimeUnknown}
                onChange={(e) => setBirthTime(e.target.value)}
                className="w-full rounded-[16px] border border-[#dfd4e5] bg-[#fcf9fc] px-4 py-3 text-sm disabled:opacity-50"
              />
              <label className="mt-2 flex items-center gap-2 text-xs text-[#5d526b]">
                <input
                  type="checkbox"
                  checked={birthTimeUnknown}
                  onChange={(e) => setBirthTimeUnknown(e.target.checked)}
                />
                I don&apos;t know my birth time
              </label>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#705585]">
                Birthplace
              </label>
              <input
                type="text"
                value={birthCity}
                onChange={(e) => setBirthCity(e.target.value)}
                className="w-full rounded-[16px] border border-[#dfd4e5] bg-[#fcf9fc] px-4 py-3 text-sm"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loadingChart}
              className="mt-4 flex w-full items-center justify-between rounded-[22px] border border-[#dfd4e5] bg-[#e6dcf0] px-5 py-3.5 text-[14px] font-medium text-[#362d44] transition hover:bg-[#ddd0ea]"
            >
              <span>{loadingChart ? "Mapping your sky..." : "Reveal my chart"}</span>
              <span>→</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-screen max-w-md bg-[#f7f3f8] pb-24 text-[#362d44]">
      {/* Compact Editorial Header */}
      <header className="flex items-center justify-between px-[22px] pt-6 pb-3">
        <button
          type="button"
          onClick={() => setTab("home")}
          className="font-serif text-[26px] leading-none tracking-tight text-[#362d44]"
        >
          AstroVerse
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSystem(system === "western" ? "vedic" : "western")}
            className="rounded-[20px] border border-[#dfd4e5] bg-[#fcf9fc] px-3 py-1.5 text-[11px] font-medium text-[#69557f]"
          >
            {system === "western" ? "Western" : "Vedic"}
          </button>
          <button
            type="button"
            onClick={() => setTab("profile")}
            aria-label="Open profile"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#dfd4e5] bg-[#fcf9fc] text-[#362d44]"
          >
            <User className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main className="px-[22px] pt-2">
        <AnimatePresence mode="wait">
          {/* HOME SCREEN (03 · Today) */}
          {tab === "home" && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-5"
            >
            <section className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-medium tracking-[1.27px] text-[#705585] uppercase">
                  {todayFormatted || "MONDAY / OCT 19"}
                </span>
                <span className="rounded-[20px] border border-[#dfd4e5] px-2.5 py-1 text-[11px] font-medium text-[#69557f]">
                  Daily edition
                </span>
              </div>
              <h1 className="font-serif text-[38px] leading-[42px] text-[#362d44]">
                Good morning, {firstName}.
              </h1>
              <p className="text-[14px] leading-[21px] text-[#5d526b]">
                Here&apos;s what&apos;s moving in your sky.
              </p>
            </section>

            {/* Daily Horoscope Card */}
            <section className="overflow-hidden rounded-[22px] border border-[#dfd4e5] bg-[#fcf9fc] transition hover:border-[#c9b7d6]">
              <div className="h-20 w-full bg-gradient-to-b from-[#e6dcf0] via-[#efe8f5] to-[#fcf9fc] px-4 pt-3">
                <svg viewBox="0 0 300 56" className="h-full w-full opacity-70">
                  <polyline
                    points="20,42 75,24 135,34 195,14 265,28"
                    fill="none"
                    stroke="#705585"
                    strokeWidth="1"
                  />
                  {[
                    [20, 42],
                    [75, 24],
                    [135, 34],
                    [195, 14],
                    [265, 28],
                  ].map(([cx, cy], i) => (
                    <circle key={i} cx={cx} cy={cy} r="2.5" fill="#705585" />
                  ))}
                </svg>
              </div>
              <div className="p-4 pt-1">
                <span className="text-[10px] font-medium tracking-[1.27px] text-[#705585] uppercase">
                  TODAY&apos;S HOROSCOPE
                </span>
                <h2 className="mt-1.5 font-serif text-[28px] leading-[32px] text-[#362d44]">
                  Make space for clarity.
                </h2>
                <p className="mt-2 text-[13px] leading-[19px] text-[#5d526b]">
                  {chart
                    ? `${chart.sunSign} Sun · ${chart.moonSign} Moon${chart.ascendantSign ? ` · ${chart.ascendantSign} Rising` : ""}`
                    : "Before you answer, give yourself a quiet moment. What feels urgent may not be what matters most."}
                </p>
              </div>
            </section>

            {/* Your Big Three */}
            <section className="space-y-2">
              <h2 className="font-serif text-[24px] text-[#362d44]">Your big three</h2>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "SUN", val: chart?.sunSign ?? "Libra" },
                  { label: "MOON", val: chart?.moonSign ?? "Aquarius" },
                  { label: "RISING", val: chart?.ascendantSign ?? "Scorpio" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-[18px] border border-[#dfd4e5] bg-[#fcf9fc] p-3 text-center"
                  >
                    <div className="text-[10px] font-medium tracking-[1.2px] text-[#705585]">
                      {item.label}
                    </div>
                    <div className="mt-1 font-serif text-[18px] text-[#362d44]">
                      {item.val}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Quick Navigation List */}
            <section className="border-t border-[#E8E4DD] pt-4">
              {[
                { label: "Natal Chart & Placements", sub: "Wheel, houses & aspects", target: "chart" as Tab },
                { label: "Tarot Sanctuary", sub: "Daily card & three-card spread", target: "tarot" as Tab },
                { label: "AI Astrologer", sub: "Chart-grounded conversation", target: "ask" as Tab },
                { label: "Compatibility", sub: "Compare two birth profiles", target: "match" as Tab },
              ].map((item) => (
                <button
                  key={item.target}
                  type="button"
                  onClick={() => setTab(item.target)}
                  className="flex w-full items-center justify-between border-b border-[#E8E4DD] py-3.5 text-left transition hover:opacity-75"
                >
                  <div>
                    <div className="text-sm font-medium text-[#211D35]">{item.label}</div>
                    <div className="text-xs text-[#777286]">{item.sub}</div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#777286]" />
                </button>
              ))}
            </section>

            {/* Minimal Birth Profile Form */}
            <section className="border-t border-[#E8E4DD] pt-6">
              <h2 className="font-serif text-xl text-[#211D35]">Birth Profile</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#777286]">
                Birth time and location determine your Ascendant and 12 house cusps.
              </p>

              <form onSubmit={handleCalculateChart} className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  {(["western", "vedic"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSystem(s)}
                      className={`border py-2 text-xs font-medium tracking-wide uppercase transition ${
                        system === s
                          ? "border-[#211D35] bg-[#211D35] text-white"
                          : "border-[#E8E4DD] bg-white text-[#777286]"
                      }`}
                    >
                      {s === "western" ? "Western (Tropical)" : "Vedic (Sidereal)"}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#211D35]">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full border border-[#E8E4DD] bg-white px-3 py-2.5 text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#211D35]">
                    Birth Time
                  </label>
                  <input
                    type="time"
                    value={birthTime}
                    disabled={birthTimeUnknown}
                    onChange={(e) => setBirthTime(e.target.value)}
                    className="w-full border border-[#E8E4DD] bg-white px-3 py-2.5 text-sm disabled:opacity-50"
                  />
                  <label className="mt-2 flex items-center gap-2 text-xs text-[#777286]">
                    <input
                      type="checkbox"
                      checked={birthTimeUnknown}
                      onChange={(e) => setBirthTimeUnknown(e.target.checked)}
                    />
                    Birth time unknown (Ascendant & houses omitted)
                  </label>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#211D35]">
                    Birth City
                  </label>
                  <input
                    type="text"
                    value={birthCity}
                    onChange={(e) => setBirthCity(e.target.value)}
                    className="w-full border border-[#E8E4DD] bg-white px-3 py-2.5 text-sm"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loadingChart}
                  className="w-full bg-[#6E5ACB] py-3 text-sm font-medium text-white transition hover:opacity-95 disabled:opacity-60"
                >
                  {loadingChart ? "Calculating..." : "Calculate Natal Chart"}
                </button>
              </form>
            </section>
          </motion.div>
        )}

        {/* BIRTH CHART SCREEN */}
        {tab === "chart" && (
          <div className="space-y-6">
            <div>
              <h1 className="font-serif text-2xl text-[#211D35]">Natal Chart</h1>
              <p className="mt-1 text-xs text-[#777286]">
                {system === "western" ? "Tropical Zodiac" : "Sidereal Zodiac · Lahiri"} · {birthCity}
              </p>
            </div>

            {!chart ? (
              <div className="border-t border-[#E8E4DD] pt-6">
                <p className="text-sm text-[#777286]">
                  No chart calculated yet. Calculate your natal chart from your birth profile.
                </p>
                <button
                  type="button"
                  onClick={() => handleCalculateChart()}
                  className="mt-4 bg-[#6E5ACB] px-5 py-2.5 text-sm font-medium text-white"
                >
                  Calculate Now
                </button>
              </div>
            ) : (
              <>
                {/* Sub-tabs */}
                <div className="flex border-b border-[#E8E4DD]">
                  {(["wheel", "planets", "houses", "aspects"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setChartSubTab(st)}
                      className={`flex-1 pb-2.5 text-xs font-medium capitalize transition ${
                        chartSubTab === st
                          ? "border-b-2 border-[#211D35] text-[#211D35]"
                          : "text-[#777286]"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                {chartSubTab === "wheel" && (
                  <div className="space-y-6">
                    <NatalChartWheel chart={chart} />
                    <div className="grid grid-cols-3 border-y border-[#E8E4DD] py-3 text-center">
                      <div>
                        <div className="text-[11px] text-[#777286] uppercase">Sun</div>
                        <div className="mt-0.5 font-serif text-base">{chart.sunSign}</div>
                      </div>
                      <div className="border-x border-[#E8E4DD]">
                        <div className="text-[11px] text-[#777286] uppercase">Moon</div>
                        <div className="mt-0.5 font-serif text-base">{chart.moonSign}</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-[#777286] uppercase">Ascendant</div>
                        <div className="mt-0.5 font-serif text-base">
                          {chart.ascendantSign ?? "—"}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {chartSubTab === "planets" && (
                  <div className="divide-y divide-[#E8E4DD] border-b border-[#E8E4DD]">
                    {chart.planets.map((p) => (
                      <div key={p.planet} className="flex items-center justify-between py-3 text-sm">
                        <span className="font-medium text-[#211D35]">
                          {p.planet} {p.retrograde ? "℞" : ""}
                        </span>
                        <span className="text-[#777286]">
                          {p.sign} {p.degreeInSign}°
                          {p.house ? ` · House ${p.house}` : ""}
                          {p.nakshatra ? ` · ${p.nakshatra}` : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {chartSubTab === "houses" && (
                  <div className="divide-y divide-[#E8E4DD] border-b border-[#E8E4DD]">
                    {chart.houses.length === 0 ? (
                      <p className="py-4 text-sm text-[#777286]">
                        Houses require a known birth time.
                      </p>
                    ) : (
                      chart.houses.map((deg, idx) => (
                        <div key={idx} className="flex items-center justify-between py-2.5 text-sm">
                          <span className="font-medium">House {idx + 1}</span>
                          <span className="text-[#777286]">{deg.toFixed(2)}°</span>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {chartSubTab === "aspects" && (
                  <div className="divide-y divide-[#E8E4DD] border-b border-[#E8E4DD]">
                    {chart.aspects.map((a, idx) => (
                      <div key={idx} className="flex items-center justify-between py-2.5 text-sm">
                        <span className="font-medium">
                          {a.planetA} {a.aspect} {a.planetB}
                        </span>
                        <span className="text-[#777286]">Orb {a.orb}°</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* TAROT SCREEN */}
        {tab === "tarot" && (
          <div className="space-y-6">
            <div>
              <h1 className="font-serif text-2xl text-[#211D35]">Tarot Sanctuary</h1>
              <p className="mt-1 text-xs text-[#777286]">
                Cards are drawn server-side before interpretation.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleDrawTarot("daily")}
                disabled={loadingTarot}
                className="bg-[#6E5ACB] py-3 text-xs font-medium tracking-wide text-white uppercase"
              >
                Daily Card
              </button>
              <button
                type="button"
                onClick={() => handleDrawTarot("three_card")}
                disabled={loadingTarot}
                className="border border-[#211D35] bg-white py-3 text-xs font-medium tracking-wide text-[#211D35] uppercase"
              >
                Three-Card Spread
              </button>
            </div>

            <div>
              {tarotCards.map((c) => (
                <TarotCardView key={`${c.id}-${c.position}`} card={c} />
              ))}
            </div>
          </div>
        )}

        {/* COMPATIBILITY SCREEN */}
        {tab === "match" && (
          <div className="space-y-5">
            <div>
              <h1 className="font-serif text-2xl text-[#211D35]">Compatibility</h1>
              <p className="mt-1 text-xs text-[#777286]">
                Structured synastry comparing two calculated charts.
              </p>
            </div>
            <div className="space-y-4 border-t border-[#E8E4DD] pt-4 text-sm text-[#777286]">
              <div>
                <h2 className="font-medium text-[#211D35]">Communication Themes</h2>
                <p className="mt-1">
                  Evaluates Mercury and Sun aspects to highlight how you exchange ideas.
                </p>
              </div>
              <div className="border-t border-[#E8E4DD] pt-4">
                <h2 className="font-medium text-[#211D35]">Emotional Dynamics</h2>
                <p className="mt-1">
                  Compares Moon and Venus placements for instinctive rhythm and care.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* AI ASTROLOGER SCREEN */}
        {tab === "ask" && (
          <div className="space-y-4">
            <div>
              <h1 className="font-serif text-2xl text-[#211D35]">AI Astrologer</h1>
              <p className="mt-1 text-xs text-[#777286]">
                Grounded in your verified chart data · Spiritual reflection only
              </p>
            </div>

            <div className="space-y-3 border-t border-[#E8E4DD] pt-4">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`p-3 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "ml-8 bg-[#211D35] text-white"
                      : "mr-4 border border-[#E8E4DD] bg-white text-[#211D35]"
                  }`}
                >
                  {m.text}
                </div>
              ))}
            </div>

            <form onSubmit={handleAskSubmit} className="flex gap-2 pt-2">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about your chart or today's transits..."
                className="flex-1 border border-[#E8E4DD] bg-white px-3 py-2.5 text-sm"
              />
              <button
                type="submit"
                className="bg-[#6E5ACB] px-4 text-xs font-medium text-white uppercase"
              >
                Ask
              </button>
            </form>
          </div>
        )}

        {/* MOON CALENDAR SCREEN (06 · Moon calendar) */}
        {tab === "moon" && (
          <div key="moon" className="animate-fade-slide space-y-6">
            <div>
              <span className="text-[10px] font-medium tracking-[1.27px] text-[#705585] uppercase">
                06 / THE LUNAR CYCLE
              </span>
              <h1 className="mt-1 font-serif text-[32px] leading-tight text-[#362d44]">
                Moon calendar
              </h1>
              <p className="mt-1 text-[13px] text-[#5d526b]">
                Follow the Moon, one phase at a time.
              </p>
            </div>

            <div className="flex flex-col items-center rounded-[22px] border border-[#dfd4e5] bg-[#fcf9fc] p-6 text-center">
              <div className="h-20 w-20 rounded-full border border-[#dfd4e5] bg-gradient-to-r from-[#f7f3f8] via-[#d9a7a7] to-[#c98e8e]" />
              <span className="mt-4 text-[10px] font-medium tracking-[1.27px] text-[#705585] uppercase">
                CURRENT PHASE
              </span>
              <h2 className="mt-1 font-serif text-[26px] text-[#362d44]">
                Waxing gibbous
              </h2>
              <p className="mt-1.5 text-[13px] text-[#5d526b]">
                The Moon is more than half lit and still growing brighter.
              </p>
            </div>
          </div>
        )}

        {/* PROFILE & SUBSCRIPTION SCREEN */}
        {tab === "profile" && (
          <div className="space-y-6">
            <h1 className="font-serif text-2xl text-[#1C1917]">
              Select your Membership
            </h1>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-[#EAE2DC] bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-lg">Free</span>
                  <span className="rounded-full bg-[#1C1917] px-2 py-0.5 text-[10px] font-medium text-white">
                    Current
                  </span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#777286]">
                  Daily guidance &amp; basic natal chart.
                </p>
              </div>

              <div className="rounded-2xl border-2 border-[#1C1917] bg-white p-4">
                <span className="font-serif text-lg">Plus</span>
                <p className="mt-3 text-xs leading-relaxed text-[#777286]">
                  For deeper insights &amp; full synastry.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#EAE2DC] bg-white p-4 space-y-3 text-sm text-[#1C1917]">
              {[
                "Unlimited AI chart & tarot readings",
                "Full Western & Vedic compatibility",
                "Weekly & monthly transit forecasts",
                "Saved reading journal",
              ].map((benefit) => (
                <div key={benefit} className="flex items-center gap-2.5">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#1C1917] text-[10px] text-white">
                    ✓
                  </span>
                  <span>{benefit}</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="w-full rounded-full bg-[#1C1917] py-3.5 text-sm font-medium text-white"
            >
              Continue · 400 Stars/mo
            </button>
          </div>
        )}
        </AnimatePresence>
      </main>

      {/* Clean Bottom Navigation (01-07 Figma) */}
      <nav className="fixed bottom-0 left-0 right-0 mx-auto flex max-w-md items-center justify-between border-t border-[#dfd4e5] bg-[#fcf9fc] px-5 py-2.5">
        {[
          { id: "home", label: "Today", Icon: BookOpen },
          { id: "chart", label: "Chart", Icon: Compass },
          { id: "match", label: "Match", Icon: Heart },
          { id: "moon", label: "Moon", Icon: Layers },
          { id: "profile", label: "Profile", Icon: User },
        ].map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id as Tab)}
              className={`flex flex-col items-center gap-1 text-[11px] font-medium transition ${
                active ? "text-[#362d44]" : "text-[#705585]"
              }`}
            >
              <Icon className="h-4 w-4" strokeWidth={active ? 2 : 1.5} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
