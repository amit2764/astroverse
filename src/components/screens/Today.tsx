"use client";

import React, { startTransition, useEffect, useMemo, useState } from "react";
import { appDayIso } from "@/lib/app-day";
import { EMPTY, alignmentOf, claimDay, claimedToday, loadProgress, rankOf, type ProgressState } from "@/lib/progress";
import { fetchInsight } from "@/lib/insight-cache";
import { readDayCache, writeDayCache } from "@/lib/day-cache";
import { haptic } from "@/lib/telegram";
import { LockGlyph } from "@/components/LockGlyph";
import type { DaySnapshot, AheadDay, MoonSignDay } from "@/lib/astrology/daily";
import type { Panchang } from "@/lib/astrology/panchang";
import { openPaywall } from "@/lib/pro";
import { todayBox, type TodayLine } from "@/lib/astrology/todaybox";
import type { Decision } from "@/lib/astrology/decisions";
import { AutoCarousel, QuestionCard } from "@/components/ShouldCarousel";
import { MuhurtaCard } from "./Muhurta";
import { PeriodReportView } from "./PeriodReport";
import type { PeriodReport } from "@/lib/systems/periods";
import { PlanetGlyph } from "@/components/PlanetGlyph";
import { cap } from "@/lib/text";
import { useApp } from "@/lib/hooks";
import { dayCardBlob } from "@/lib/card-image";
import { shareMessage } from "@/lib/attribution";
import { count } from "@/lib/count";
import { DecisionBadge, DecisionIcon } from "@/components/DecisionBadge";
import { EXPERT_TELEGRAM_URL, openTelegramLink } from "@/lib/links";
import type { Decision as DecisionType, Verdict } from "@/lib/astrology/decisions";

/**
 * Whether this browser can put a file in its share sheet.
 *
 * Asked with a real file rather than by checking that `share` exists, because a browser can
 * have the sheet and still refuse files, and a button that does nothing is worse than a
 * button that says save.
 */
function canShareFiles(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
  if (!nav.share || !nav.canShare) return false;
  try {
    const probe = new File([new Blob(["probe"], { type: "image/png" })], "probe.png", { type: "image/png" });
    return nav.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

export interface BirthPayload {
  name?: string | null;
  birthDate: string;
  birthTime: string | null;
  birthTimeUnknown: boolean;
  latitude: number;
  longitude: number;
  timeZone: string;
}

interface Payload {
  today: DaySnapshot;
  moonSigns: MoonSignDay[];
  week: AheadDay[];
  month: AheadDay[];
  /** The three longer periods, each computed for the window it prints. */
  periods?: { Weekly: PeriodReport; Monthly: PeriodReport; Yearly: PeriodReport };
  varshaphal?: { yearLord: { planet: string; rule: string } | null };
  decisions?: Decision[];
  /** Present only when the Moon is void of course right now. */
  voidOfCourse?: { moonSign: string; until: string; hours: number } | null;
}

export type Period = "Daily" | "Weekly" | "Monthly" | "Yearly";
const PERIODS: Period[] = ["Daily", "Weekly", "Monthly", "Yearly"];

/** The colour a weekday's ruler gives the day, as a swatch. Classical
 *  correspondence, the same table the wear and colour lines come from. */
const SWATCH: Record<string, string> = {
  Sun: "#8c2f2a",
  Moon: "#efe6d4",
  Mars: "#b9382c",
  Mercury: "#3d6b4a",
  Jupiter: "#c9a227",
  Venus: "#e3c6b3",
  Saturn: "#2b3a67",
};

function Mark({ tone }: { tone: "good" | "hold" }) {
  return (
    <span className={`mark ${tone === "good" ? "mark-good" : "mark-hold"}`} aria-hidden>
      {tone === "good" ? (
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="m4 12.5 5 5L20 6.5" />
        </svg>
      ) : (
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 5v14M15 5v14" />
        </svg>
      )}
    </span>
  );
}

/** Wear and colour, side by side, with the colour itself as a dot, and the one-tap claim
 *  for the day that feeds the streak and the alignment meter. */
function WearColour({
  lines,
  lord,
  claimed,
  onClaim,
}: {
  lines: TodayLine[];
  lord: string;
  claimed: boolean;
  onClaim: () => void;
}) {
  const wear = lines.find((l) => l.key === "wear");
  const colour = lines.find((l) => l.key === "colour");
  const [open, setOpen] = useState(false);
  if (!wear && !colour) return null;
  return (
    <div className="remedy-card">
      <div className="remedy-head">
        <span className="remedy-spark" aria-hidden>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3.5 13.6 9l5.4 1.6-5.4 1.6L12 17.6 10.4 12.2 5 10.6 10.4 9z" />
          </svg>
        </span>
        <p className="remedy-title">Today&rsquo;s remedy &amp; alignment</p>
      </div>
      <div className="wear-card">
        <button type="button" className="wear-cell" aria-expanded={open} onClick={() => setOpen((was) => !was)}>
          <span className="wear-label">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M7 4h10l3 5-8 11L4 9z" />
              <path d="M4 9h16M9.5 9 12 20l2.5-11" />
            </svg>
            Wear
          </span>
          <span className="wear-value">{wear?.line ?? "None"}</span>
        </button>
        <button type="button" className="wear-cell" aria-expanded={open} onClick={() => setOpen((was) => !was)}>
          <span className="wear-label">Colour</span>
          <span className="wear-value">
            {colour ? (
              <>
                <span
                  className="swatch"
                  aria-hidden
                  style={{
                    background: colourDot(colour.line),
                    boxShadow: `inset 0 0 0 2px #fff, 0 0 0 1.5px ${colourDot(colour.line)}`,
                  }}
                />
                {colour.line}
              </>
            ) : (
              "None"
            )}
          </span>
        </button>
      </div>
      <button type="button" className="claim-today" data-claimed={claimed} onClick={onClaim} disabled={claimed}>
        {claimed ? "Claimed for today" : "Claim today  +10"}
      </button>
      <button type="button" className="dcard-explore" aria-expanded={open} onClick={() => setOpen((was) => !was)}>
        {open ? "Hide the reasoning" : "Explore why \u2192"}
      </button>
      {open && wear ? (
        <p className="card-detail">
          {wear.detail} Today is a {lord} day, which is why that colour is the one the day gives you.
        </p>
      ) : null}
    </div>
  );
}

/** Good for, and what to hold off. Tapping either opens why. */
function GoodHold({ good, hold, notes }: { good: string[]; hold: string[]; notes: { good?: string; hold?: string } }) {
  const [open, setOpen] = useState<"good" | "hold" | null>(null);
  return (
    <div>
      {good.length ? (
        <div className="list-card">
          <button
            type="button"
            className="list-card-title w-full justify-between"
            aria-expanded={open === "good"}
            onClick={() => setOpen(open === "good" ? null : "good")}
          >
            <span>Good for</span>
          </button>
          <ul>
            {good.map((item) => (
              <li key={item}>
                <Mark tone="good" />
                <span>{cap(item)}</span>
              </li>
            ))}
          </ul>
          <button type="button" className="dcard-explore" aria-expanded={open === "good"} onClick={() => setOpen(open === "good" ? null : "good")}>
            {open === "good" ? "Hide the reasoning" : "Explore why \u2192"}
          </button>
          {open === "good" && notes.good ? <p className="card-detail">{notes.good}</p> : null}
        </div>
      ) : null}
      {hold.length ? (
        <div className="list-card">
          <button
            type="button"
            className="list-card-title w-full justify-between"
            aria-expanded={open === "hold"}
            onClick={() => setOpen(open === "hold" ? null : "hold")}
          >
            <span>Hold off on</span>
          </button>
          <ul>
            {hold.map((item) => (
              <li key={item}>
                <Mark tone="hold" />
                <span>{cap(item)}</span>
              </li>
            ))}
          </ul>
          <button type="button" className="dcard-explore" aria-expanded={open === "hold"} onClick={() => setOpen(open === "hold" ? null : "hold")}>
            {open === "hold" ? "Hide the reasoning" : "Explore why \u2192"}
          </button>
          {open === "hold" && notes.hold ? <p className="card-detail">{notes.hold}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

/** Today's sky with no birth chart. Everything here is true without one: the
 *  phase, the nakshatra, the windows and the hours all come from the day's own
 *  panchang. The parts that need his chart are named as missing and left open,
 *  never filled with a generic reading. */
/** Sharing the day: Telegram's own share sheet, which posts the card link into a chat or
 *  channel. The link is the page whose preview image is the card, so what gets posted is
 *  the picture and a way in. */
function shareToday() {
  if (typeof window === "undefined") return;
  const url = `${window.location.origin}/share`;
  const text = "Today's sky, free to read";
  const link = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
  const wa = (window as unknown as {
    Telegram?: { WebApp?: { openTelegramLink?: (u: string) => void; openLink?: (u: string) => void } };
  }).Telegram?.WebApp;
  try {
    if (wa?.openTelegramLink) {
      wa.openTelegramLink(link);
      return;
    }
    if (wa?.openLink) {
      wa.openLink(link);
      return;
    }
  } catch {
    // A client that refuses both still gets the tab below.
  }
  window.open(link, "_blank", "noopener,noreferrer");
}

function SkyOnly({ onCast }: { onCast: () => void }) {
  const [day, setDay] = useState<Panchang | null>(null);
  // No profile yet, so nothing has been claimed: the loop shows at zero rather than absent.
  const progress = EMPTY;
  const alignment = alignmentOf(progress, new Date());
  const rank = rankOf(progress.xp);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const key = new Date().toLocaleDateString("en-CA");
        const res = await fetch(`/day/${key}.json`);
        if (!res.ok) return;
        const json = (await res.json()) as { panchang: Panchang };
        if (live) setDay(json.panchang);
      } catch {
        // The chart prompt below still stands without the day's numbers.
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const horaNow = day?.hora.find((h) => h.start <= hhmm && hhmm < h.end) ?? null;

  return (
    <div className="screen px-6">
      <header className="today-hero">
        <div className="today-hero-top">
          <span className="today-date">{day?.weekday ?? "Today"}</span>
          <span className="today-badges">
            {progress.streak > 0 ? (
              <span className="streak-pill" title="Consecutive days claimed">
                {progress.streak}-day streak
              </span>
            ) : null}
            {day?.moonPhase ? <span className="moon-badge">{cap(day.moonPhase)}</span> : null}
          </span>
        </div>
        <div className="today-loop">
          <span className="streak-pill" data-on={progress.streak > 0}>
            {progress.streak > 0 ? `${progress.streak}-day streak` : "No streak yet"}
          </span>
          <span className="alignment-inline">
            Alignment <strong>{alignment}</strong>
          </span>
          <span className="rank-pill">
            {rank.rank.name} <strong>{progress.xp} XP</strong>
          </span>
        </div>
        <h1 className="today-headline">{day ? `Moon in ${day.nakshatra.name}` : "Today's sky"}</h1>
        <p className="today-summary">
          The sky as it is today, read from the ephemeris alone. Nothing here needs a chart.
        </p>
        <button type="button" className="chip mt-3" onClick={shareToday}>
          Share today&apos;s sky
        </button>
        <div className="alignment" aria-label={`Alignment ${alignment} out of 100`}>
          <div className="alignment-head">
            <span className="alignment-label">Alignment</span>
            <span className="alignment-side">
              <span className="rank-pill">{rank.rank.name} · {progress.xp} XP</span>
              <span className="alignment-value">{alignment}</span>
            </span>
          </div>
          <div className="alignment-track">
            <span className="alignment-fill" style={{ width: `${alignment}%` }} />
          </div>
        </div>
      </header>

      {day ? (
        <div className="mt-5 space-y-2">
          <div className="list-card">
            <p className="list-card-title">The day</p>
            <ul>
              <li>
                <span>{cap(`${day.tithi.paksha} ${day.tithi.name}, ${day.tithi.percent}% through`)}</span>
              </li>
              <li>
                <span>{cap(`Nakshatra ${day.nakshatra.name}, pada ${day.nakshatra.pada}`)}</span>
              </li>
              <li>
                <span>{cap(`Yoga ${day.yoga.name}, karana ${day.karana.name}`)}</span>
              </li>
              <li>
                <span>{cap(`Sunrise ${day.sunrise ?? "unknown"} to sunset ${day.sunset ?? "unknown"}`)}</span>
              </li>
            </ul>
          </div>

          <div className="list-card">
            <p className="list-card-title">Windows worth knowing</p>
            <ul>
              {[day.rahuKaal, day.gulikaKaal, day.abhijit].filter(Boolean).map((w) => (
                <li key={w!.name}>
                  <span>{cap(`${w!.name} from ${w!.start} to ${w!.end}`)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <p className="mt-5 t-secondary text-[var(--muted)]">Reading today&apos;s panchang.</p>
      )}

      {day?.choghadiya.length ? (
        <section className="mt-7 border-t border-[var(--border)] pt-6">
          <p className="eyebrow mb-2">Choghadiya, the eight parts of the day</p>
          <div className="flex flex-wrap gap-1.5">
            {day.choghadiya.map((c) => (
              <span
                key={`${c.name}-${c.start}`}
                className="chip"
                style={c.good ? { borderColor: "var(--success)", color: "var(--success)" } : undefined}
              >
                {c.name} {c.start}
              </span>
            ))}
          </div>
        </section>
      ) : null}

      {horaNow ? (
        <section className="mt-7 border-t border-[var(--border)] pt-6">
          <p className="eyebrow mb-2">Hora</p>
          <p className="t-secondary leading-[1.55] text-[var(--text-soft)]">
            {cap(`Now the ${horaNow.lord} hora, until ${horaNow.end}`)}.
          </p>
        </section>
      ) : null}

      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-2">What needs your chart</p>
        <p className="t-secondary leading-[1.6] text-[var(--text-soft)]">
          Your transit readings, the wear and colour for the day, and what it is good for are all read against your
          chart, so none of them are shown here. Cast your chart and this same screen fills in.
        </p>
        <button type="button" className="welcome-cta mt-4" onClick={onCast}>
          Cast My Chart
        </button>
      </section>

      {/* The pitch comes after the free reading has been read, never in front of it. */}
      <section className="mt-7 border-t border-[var(--border)] pt-6">
        <p className="eyebrow mb-2">Beyond the sky</p>
        <p className="t-secondary leading-[1.6] text-[var(--text-soft)]">
          The thirteen methods beyond Western, Vedic and Tarot, the ruling that compares them,
          Match and the week, month and year ahead are Pro: 199 Stars, paid once, no renewal.
        </p>
        <button type="button" className="chip mt-3" onClick={() => openPaywall("method")}>
          What Pro opens
        </button>
      </section>
    </div>
  );
}

/** The colour the day names, as a dot you can see. The classical set, plus the
 *  shades the daily box actually uses. */
const COLOUR_DOT: Record<string, string> = {
  green: "#3f6b3a", emerald: "#2f6b4f", blue: "#2f4f7a", red: "#8c2f2a",
  yellow: "#c9a227", white: "#efe6d4", orange: "#c1662f", pink: "#d98fa0",
  purple: "#5b3f7a", black: "#2b2622", brown: "#7a4e24", grey: "#8a8177",
  gray: "#8a8177", gold: "#b8912f", silver: "#b9b9b9", cream: "#ece0cc",
  maroon: "#6d2b2b", saffron: "#d08a2c", turquoise: "#2f8b8b", indigo: "#3a3f7a",
};

function colourDot(text: string): string {
  const lower = text.toLowerCase();
  for (const [name, hex] of Object.entries(COLOUR_DOT)) {
    if (lower.includes(name)) return hex;
  }
  return "var(--accent)";
}

const SIGN_ORDER = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];

/** A planet's absolute longitude from the sign and degree the day already
 *  carries, so the summary can say how far a planet sits from the Sun. */
function absoluteDegree(p: { sign: string; degree: number }): number {
  return SIGN_ORDER.indexOf(p.sign) * 30 + p.degree;
}

const NAKSHATRAS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"];

/** The sign the Moon is in, from the nakshatra and pada the day already
 *  carries: a pada is 3 degrees 20 minutes, so its sign is certain unless the
 *  pada crosses a sign boundary, in which case this says nothing rather than
 *  guessing. */
function moonSignOf(nakshatra: string, pada: number): string | null {
  const index = NAKSHATRAS.findIndex((n) => n.toLowerCase() === nakshatra.toLowerCase());
  if (index < 0 || !pada) return null;
  const start = index * (360 / 27) + (pada - 1) * (360 / 108);
  const end = start + 360 / 108;
  const a = Math.floor(start / 30) % 12;
  const b = Math.floor(end / 30) % 12;
  return a === b ? SIGN_ORDER[a] : null;
}

/** How close to the Sun a planet has to be before the texts call it burnt. */
const COMBUSTION: Record<string, number> = { Mercury: 14, Venus: 10, Mars: 17, Jupiter: 11, Saturn: 15, Moon: 12 };

/** The one sentence that says what the sky is doing to him today: the tightest
 *  aspect to his own chart, then any planet the Sun has burnt. Both are read
 *  from the day's own numbers, not written in. */
function keyTransit(today: DaySnapshot): string {
  const parts: string[] = [];
  const tightest = today.planets.find((p) => p.aspect);
  if (tightest) parts.push(`${tightest.planet} ${tightest.aspect}`);
  const sun = today.planets.find((p) => p.planet === "Sun");
  if (sun) {
    const burnt = today.planets.filter((p) => {
      const orb = COMBUSTION[p.planet];
      if (!orb || p.planet === "Sun") return false;
      const gap = Math.abs(((absoluteDegree(p) - absoluteDegree(sun) + 540) % 360) - 180);
      return gap <= orb;
    });
    if (burnt.length) {
      const names = burnt.map((p) => p.planet).join(" and ");
      parts.push(`${names} ${burnt.length > 1 ? "are" : "is"} within combustion orb of the Sun, so it works at less than full strength`);
    }
  }
  const retro = today.planets.filter((p) => p.retrograde).map((p) => p.planet);
  if (retro.length) parts.push(`${retro.join(" and ")} ${retro.length > 1 ? "are" : "is"} retrograde`);
  if (!parts.length) return "No tight transit to your chart and nothing retrograde today.";
  return `${parts[0]}.`;
}

/** The Western half of a decision: what the planet that carries the matter is
 *  doing in today's sky, in his chart where there is an aspect to read. */
const KARAKA: Record<string, string[]> = {
  message: ["Mercury", "Moon"],
  hard: ["Mercury", "Mars"],
  sign: ["Mercury", "Saturn"],
  money: ["Venus", "Jupiter"],
  buy: ["Venus", "Moon"],
  travel: ["Moon", "Mercury"],
  start: ["Jupiter", "Sun"],
  cut: ["Mars", "Saturn"],
};

function westernLine(decision: DecisionType, today: DaySnapshot): string {
  const names = KARAKA[decision.id] ?? ["Moon"];
  for (const name of names) {
    const p = today.planets.find((x) => x.planet === name);
    if (!p) continue;
    if (p.aspect) return `${p.planet} ${p.aspect}.`;
    return `${p.planet} is ${p.retrograde ? "retrograde" : "direct"} in ${p.sign} today, with no tight aspect to your chart.`;
  }
  return "No planet carrying this matter is in a tight aspect today.";
}

/** One decision card: the question, the state, and the two lines that explain
 *  it, one from each system. */
function DecisionCard({
  decision,
  today,
}: {
  decision: DecisionType;
  today: DaySnapshot;
}) {
  const [open, setOpen] = useState(false);
  // The face of the card is the sentence the engine derived from the verdict and the
  // clear stretch it found, so the face and the panel are the same calculation.
  const plain = decision.plain;
  return (
    <article className="dcard">
      <div className="dcard-head">
        <span className="dcard-icon">
          <DecisionIcon id={decision.id} />
        </span>
        <h3 className="dcard-question">{decision.question}</h3>
      </div>
      <div className="dcard-marks">
        <DecisionBadge verdict={decision.verdict as Verdict} />
        {/* The one thing every card on this screen shares is the hour, so it is a pill
            with the time in it, not a sentence repeated on eight cards. The full window,
            with what is cut out of it, stays behind Explore why. */}
        {decision.window ? (
          <span className="dcard-window">
            {decision.window.start}&ndash;{decision.window.end}
          </span>
        ) : null}
      </div>
      <p className="dcard-plain">{plain}</p>
      <button
        type="button"
        className="dcard-explore"
        aria-expanded={open}
        onClick={() => setOpen((was) => !was)}
      >
        {open ? "Hide the reasoning" : "Explore why \u2192"}
      </button>
      <div className="dcard-why" hidden={!open}>
        <p className="dcard-line">
          <strong>Why.</strong> {cap(decision.lines[0])}.
        </p>
        <p className="dcard-line">
          <strong>Western.</strong> {cap(westernLine(decision, today))}
        </p>
        <p className="dcard-line">
          <strong>Window.</strong> {cap(decision.windowNote)}.
        </p>
      </div>
    </article>
  );
}

/** The consultation card that replaces the free-text ask bar. The button and
 *  the topic chips open the astrologer's Telegram chat, and nothing is sent
 *  until he sends it himself. */
/** The three questions people ask an astrologer most, as taps that open the reading
 *  rather than a text box that has to guess what they meant. */
const EXPERT_TOPICS: { id: "career" | "marriage" | "money"; label: string }[] = [
  { id: "career", label: "Career move" },
  { id: "marriage", label: "Marriage timing" },
  { id: "money", label: "Financial decision" },
];

function ExpertCard({ onTopic }: { onTopic?: (topicId: "career" | "marriage" | "money") => void }) {
  return (
    <div className="expert-wrap">
      <div className="expert-card">
        <div className="expert-main">
        <span className="expert-badge" aria-hidden>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3v3M12 18v3M3 12h3M18 12h3M6.3 6.3l2.1 2.1M15.6 15.6l2.1 2.1M17.7 6.3l-2.1 2.1M8.4 15.6l-2.1 2.1" />
            <circle cx="12" cy="12" r="3.2" />
          </svg>
        </span>
        <span className="expert-copy">
          <span className="expert-title serif">Need a personal answer?</span>
          <span className="expert-sub">Consult an astrologer for career, marriage, or exact timing.</span>
        </span>
        <button type="button" className="expert-cta" onClick={() => openTelegramLink(EXPERT_TELEGRAM_URL)}>
          Talk to Expert →
        </button>
        </div>
        {/* The card's own quick actions, along its bottom edge: the chips act on the card's
            promise, so they sit inside it, under a hairline, not in the gap below it. */}
        {onTopic ? (
          <div className="expert-chips" role="group" aria-label="Ask about">
            {EXPERT_TOPICS.map((topic) => (
              <button key={topic.id} type="button" className="expert-chip" onClick={() => onTopic(topic.id)}>
                {topic.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function Today({
  birth,
  period: initialPeriod = "Daily",
  onKundli,
  onCast,
  onTopic,
  isPro,
  onLockedPeriod,
}: {
  birth: BirthPayload | null;
  period?: Period;
  onKundli: () => void;
  onCast?: () => void;
  /** Opens the reading for one of the quick-tap questions under the expert card. */
  onTopic?: (topicId: "career" | "marriage" | "money") => void;
  /** Whether this account has bought Pro: the week, the month and the year are behind it. */
  isPro?: boolean;
  /** Opens the paywall when a longer period is tapped without it. */
  onLockedPeriod?: () => void;
}) {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Bumped by the retry button: the effect below keys off it, so asking again is a
   *  new request rather than the same failed promise read from the store. */
  const [attempt, setAttempt] = useState(0);
  const [panchang, setPanchang] = useState<Panchang | null>(null);
  const app = useApp();
  const [drawingCard, setDrawingCard] = useState(false);
  /** The card just drawn, shown in the popup before anything leaves the phone. */
  const [card, setCard] = useState<{ url: string; blob: Blob } | null>(null);
  const [sharing, setSharing] = useState(false);

  /**
   * Today's card, drawn here in this browser from the chart this device already computed and
   * the panchang it already loaded. Drawing it is all this does: the picture opens in a
   * popup first, so nobody sends a card they have not seen. Nothing about the reader goes
   * into a URL, and the card is never sent to the server to be made or to be shown.
   */
  const openDayCard = async () => {
    if (!panchang || drawingCard) return;
    setDrawingCard(true);
    try {
      const blob = await dayCardBlob({
        chart: app.chart,
        name: app.profile?.name ?? null,
        panchang,
        at: new Date(),
      });
      if (!blob) return;
      haptic("light");
      count("card:drawn");
      setCard({ url: URL.createObjectURL(blob), blob });
    } finally {
      setDrawingCard(false);
    }
  };

  const closeCard = () => {
    setCard((held) => {
      if (held) URL.revokeObjectURL(held.url);
      return null;
    });
  };

  /** Keeps the file, for a browser with no share sheet or a reader who would rather save it. */
  const saveCard = () => {
    if (!card) return;
    const link = document.createElement("a");
    link.href = card.url;
    link.download = "astroverse-day.png";
    link.click();
  };

  /** The phone's own sheet, with the picture attached as a file rather than a link. */
  const shareCard = async () => {
    if (!card || sharing) return;
    count("share:tapped");
    const shared = shareMessage();
    const file = new File([card.blob], "astroverse-day.png", { type: "image/png" });
    const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
    if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
      setSharing(true);
      try {
        await nav.share({ files: [file], text: `${shared.text}\n${shared.url}` });
        return;
      } catch {
        // A dismissed sheet is not an error, but a browser that refuses one still needs a way out.
      } finally {
        setSharing(false);
      }
    }
    saveCard();
  };

  // Escape closes the popup, the way a phone expects a sheet to close.
  useEffect(() => {
    if (!card) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCard();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [card]);

  const [period, setPeriod] = useState<Period>(initialPeriod);
  // Declared here with the other hooks: the day card's control is state, and the component
  // returns early before the card exists when there is no birth record or no data yet.
  const [dayOpen, setDayOpen] = useState(false);
  // The daily loop: streak, XP and alignment live on the device, and the day is claimed
  // once. Haptics fire through the Telegram bridge when the app is running inside it.
  const [progress, setProgress] = useState<ProgressState>(EMPTY);
  const [claimGain, setClaimGain] = useState<number | null>(null);
  useEffect(() => {
    setProgress(loadProgress());
  }, []);
  const claim = () => {
    const result = claimDay(loadProgress(), new Date());
    if (result.gained === 0) return;
    setProgress(result.state);
    setClaimGain(result.gained);
    haptic("success");
  };
  const alignment = alignmentOf(progress, new Date());
  const rank = rankOf(progress.xp);
  const claimed = claimedToday(progress, new Date());

  useEffect(() => {
    if (!birth) return;
    let live = true;
    (async () => {
      try {
        const json = await fetchInsight<Payload>(birth, "today");
        // The tab that opened this screen has already flipped. A long screen is drawn in a
        // lower-priority pass, so its size never holds the frame the tap asked for.
        if (live) {
          writeDayCache(birth as Parameters<typeof writeDayCache>[0], json);
          startTransition(() => setData(json));
        }
      } catch (err) {
        if (!live) return;
        // A window that cannot reach the server still has today's reading from its last
        // open. Draw that rather than an empty page with a red band on it.
        const held = readDayCache<Payload>(birth as Parameters<typeof readDayCache>[0]);
        if (held) {
          startTransition(() => setData(held));
          return;
        }
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    })();
    return () => {
      live = false;
    };
  }, [birth, attempt]);

  useEffect(() => {
    if (!birth) return;
    let live = true;
    (async () => {
      try {
        const day = appDayIso();
        const res = await fetch(`/day/${day}.json`);
        if (res.ok) {
          const json = (await res.json()) as { panchang: Panchang };
          if (live) startTransition(() => setPanchang(json.panchang));
        } else {
          const json = await fetchInsight<{ panchang: Panchang }>(birth, "panchang");
          if (live) setPanchang(json.panchang);
        }
      } catch {
        // The day's own reading still stands without the panchang card.
      }
    })();
    return () => {
      live = false;
    };
  }, [birth]);

  const lines = useMemo(() => (data ? todayBox(data.today) : []), [data]);
  // One screen, painted the same way on the first load and after any
  // navigation: there is no compact variant for the prerender to disagree with.
  const frame = "screen px-6";

  if (!birth) {
    return <SkyOnly onCast={onCast ?? (() => {})} />;
  }

  if (error) {
    // A failure is a thing to get out of, not a red wall. The sentence says what could not
    // be reached, and the button asks again instead of sending the reader back through the
    // whole app to reload it.
    return (
      <div className={frame}>
        <header className="mb-4">
          <h1 className="today-headline">Today</h1>
        </header>
        <div className="banner banner-error mt-2">{error}</div>
        <button
          type="button"
          className="btn btn-secondary mt-4"
          onClick={() => {
            haptic("light");
            setError(null);
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </button>
      </div>
    );
  }

  if (!data) {
    // The screen is drawn first and the reading lands inside it: the shape of
    // the page is there from the first paint, and no full screen loader ever
    // covers the app.
    return (
      <div className={frame}>
        <header className="mb-4">
          <div className="skeleton h-[26px] w-3/4 rounded-[6px]" aria-hidden />
          <div className="skeleton mt-3 h-[14px] w-full rounded-[4px]" aria-hidden />
          <div className="skeleton mt-2 h-[14px] w-5/6 rounded-[4px]" aria-hidden />
        </header>
        <p className="t-secondary text-[var(--muted)]">Reading today&apos;s sky for you.</p>
      </div>
    );
  }

  const { today, week, month } = data;
  const monthHits = month.filter((d) => d.hits.length > 0);
  const report = period === "Daily" ? null : data.periods?.[period] ?? null;
  const moonSign = moonSignOf(today.moonNakshatra, today.moonPada);
  const doLine = lines.find((l) => l.key === "do");
  /** The remedy card is today's, so it sits above the period ribbon rather than inside one period. */
  const hasRemedy = lines.some((l) => l.key === "wear" || l.key === "colour");
  const avoidLine = lines.find((l) => l.key === "avoid");
  // The face of the day card is derived from the numbers the card holds, not written by
  // hand: the illumination gives the shape of the day, and the void-of-course flag gives
  // its plain warning with the time the flag itself carries.
  const lit = today.phase.illumination;
  // Both numbers come from the phase itself: how much of the Moon is lit, and
  // whether it is filling or emptying. A bright waxing Moon is still building, so
  // illumination alone would call it winding down when it is doing the opposite.
  const filling = today.phase.paksha === "waxing";
  // The sentence names the Moon, because the Moon is what the two numbers describe. It
  // used to say "the day", which meant the Moon's fortnight to the code and the reader's
  // own day to the reader: at four in the morning a waning Moon read as "your day is
  // ending", and at dawn on a waxing one "the day is building" read as a thing already
  // under way. The astronomy was right both times; only the subject was wrong.
  const shape =
    lit < 10
      ? "The Moon is dark, so the day starts from quiet"
      : filling
        ? lit < 45
          ? "The Moon is filling, so this is a day to begin something"
          : "The Moon is nearly full, so the day is at full stretch"
        : lit > 55
          ? "The Moon is emptying, so this is a day to finish rather than begin"
          : "The Moon is nearly spent, so finish rather than start";
  // The second sentence measures the hours, not the day, so it says so and names the hours
  // it covers. It used to say "nothing in the day works against beginning something", which
  // argued with the Moon's line on a waning day: one sentence said finish, the other said
  // begin. Both are true; they are about different things.
  const hours = data.voidOfCourse
    ? `The hours are clean after ${data.voidOfCourse.until}: until then the Moon is void of course, and nothing begun in that stretch holds.`
    : "The hours are clean: no void stretch today.";
  const dayPlain = `${shape}. ${hours}`;

  return (
    <div className={frame}>
      {/* On a phone these are three stacked blocks, exactly as they were. On a desktop the
          wrapper turns into two columns: the day and the way to ask about it on the left,
          the decisions on the right. */}
      <div className="today-top">
      <div className="today-col-main">
      <section className="day-card">
        <div className="day-card-top">
          <h1 className="today-headline">{today.weekday}</h1>
          <span className="streak-pill" data-on={progress.streak > 0}>
            {progress.streak > 0 ? `${progress.streak}-day streak` : "No streak yet"}
          </span>
        </div>
        <p className="day-card-plain">{dayPlain}</p>
        <div className="alignment" aria-label={`Alignment ${alignment} out of 100`}>
          <div className="alignment-head">
            <span className="alignment-label">Alignment</span>
            <span className="alignment-side">
              <span className="rank-pill">{rank.rank.name} · {progress.xp} XP</span>
              <span className="alignment-value">{alignment}</span>
            </span>
          </div>
          <div className="alignment-track">
            <span className="alignment-fill" style={{ width: `${alignment}%` }} />
          </div>
        </div>
        <button
          type="button"
          className="dcard-explore"
          aria-expanded={dayOpen}
          onClick={() => setDayOpen((was) => !was)}
        >
          {dayOpen ? "Hide the reasoning" : "Explore why \u2192"}
        </button>
        <button
          type="button"
          className="dcard-explore"
          style={{ display: "block", marginTop: 10 }}
          onClick={openDayCard}
          disabled={!panchang || drawingCard}
        >
          {drawingCard ? "Drawing your card" : "Send today's card \u2192"}
        </button>
        <div className="day-card-why" hidden={!dayOpen}>
          <p className="day-card-phase">
            {`${cap(today.phase.name)} · Moon ${today.phase.illumination}% lit in ${today.moonNakshatra}${moonSign ? ` (${moonSign})` : ""}`}
          </p>
          <div className="day-card-tags">
            <span className="day-tag"><span>Vedic:</span> {panchang ? `${panchang.tithi.paksha} ${panchang.tithi.name}` : "Reading the panchang"}</span>
            <span className="day-tag"><span>Western:</span> Moon in {moonSign ?? `the ${today.moonNakshatra} nakshatra`}</span>
          </div>
          <p className="day-card-transit">
            {keyTransit(today)}
            {data.voidOfCourse
              ? ` The Moon is void of course until ${data.voidOfCourse.until}, so start nothing you want to last.`
              : ""}
          </p>
        </div>
      </section>

      <ExpertCard onTopic={onTopic} />

      {hasRemedy ? (
        <div className="today-remedy">
          <WearColour lines={lines} lord={today.weekdayLord} claimed={claimed} onClaim={claim} />
        </div>
      ) : null}
      </div>

      {data.decisions?.length ? (
        <div className="today-decisions mt-4">
          <AutoCarousel
            items={data.decisions}
            getKey={(d) => d.id}
            label="Today's decisions"
            className="qcarousel"
            renderItem={(decision) => (
              <DecisionCard decision={decision} today={today} />
            )}
          />
        </div>
      ) : null}

      </div>

      {/* The ribbon's own padding adds 8, so 12 here keeps the gap below the remedy card
          the same 20 as the gap above it. */}
      <div className={hasRemedy ? "seg-sticky mt-3" : "seg-sticky mt-5"}>
        <div className="seg" role="tablist" aria-label="Horoscope period">
          {PERIODS.map((option) => {
            // Today is free; the longer windows are Pro. The tab stays where it is and
            // says so, because a period that disappears reads as a bug.
            const locked = option !== "Daily" && !isPro;
            return (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={option === period}
                className="seg-item"
                data-on={option === period}
                data-locked={locked}
                onClick={() => (locked ? onLockedPeriod?.() : setPeriod(option))}
              >
                {locked ? <LockGlyph className="seg-lock" /> : null}
                {option}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {period === "Daily" ? (
          <>
            <GoodHold
              good={today.goodFor}
              hold={today.holdOff}
              notes={{ good: doLine?.detail, hold: avoidLine?.detail }}
            />
          </>
        ) : report ? (
          <PeriodReportView report={report} />
        ) : (
          <p className="t-secondary text-[var(--muted)]">Reading this window for you.</p>
        )}
      </div>

      <>
          <section className="mt-7 border-t border-[var(--border)] pt-6">
            <p className="eyebrow mb-3">Your sky today, planet by planet</p>
            <ul>
              {today.planets.map((p) => (
                <li key={p.planet} className="flex gap-3 border-t border-[var(--border)] py-3 first:border-0 first:pt-0">
                  <PlanetGlyph planet={p.planet} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="t-body font-semibold text-[var(--text)]">{p.planet}</span>
                      <span className="t-secondary text-[var(--muted)]">
                        {p.sign} {p.degree}°{p.house ? ` · ${p.house}H` : ""}
                      </span>
                    </div>
                    <p className="mt-1 t-secondary leading-[1.5] text-[var(--text-soft)]">
                      {p.nakshatra} pada {p.pada}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {p.retrograde ? <span className="pill">Retrograde</span> : null}
                      {p.aspect ? <span className="pill pill-soft">{p.aspect}</span> : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-7 border-t border-[var(--border)] pt-6">
            <p className="eyebrow mb-2">The next seven days</p>
            <ul className="space-y-2">
              {week.slice(1).map((d) => (
                <li key={d.date} className="flex gap-2.5">
                  <span className="w-9 shrink-0 t-secondary font-semibold text-[var(--muted)]">{d.weekday}</span>
                  <span className="min-w-0">
                    <span className="block t-secondary text-[var(--text-soft)]">
                      {d.tithi} · {d.nakshatra}
                    </span>
                    {d.hits.length ? (
                      <span className="mt-0.5 block t-secondary leading-[1.5] text-[var(--accent)]">{d.hits.join(" · ")}</span>
                    ) : (
                      <span className="mt-0.5 block t-secondary text-[var(--muted)]">quiet day</span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-7 border-t border-[var(--border)] pt-6">
            <p className="eyebrow mb-2">The next thirty days, when it moves</p>
            {monthHits.length ? (
              <ul className="space-y-2">
                {monthHits.map((d) => (
                  <li key={d.date} className="flex gap-2.5">
                    <span className="w-14 shrink-0 t-secondary font-semibold text-[var(--muted)]">{d.date.slice(5)}</span>
                    <span className="min-w-0 t-secondary leading-[1.5] text-[var(--text-soft)]">{d.hits.join(" · ")}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="t-secondary text-[var(--muted)]">
                No tight transit to your Sun, Moon or ascendant in the next thirty days.
              </p>
            )}
          </section>

          <button
            type="button"
            className="mt-7 flex w-full items-center justify-between border-t border-[var(--border)] pt-5 text-left"
            onClick={onKundli}
          >
            <span className="t-body font-semibold">Your full kundli</span>
            <span className="t-body shrink-0 text-[var(--muted)]">→</span>
          </button>

          {panchang ? (
            <section className="mt-7 border-t border-[var(--border)] pt-6">
              <p className="eyebrow mb-2">Panchang</p>
              <div className="space-y-1.5 t-secondary leading-[1.62] text-[var(--text-soft)]">
                <p><span className="font-semibold text-[var(--text)]">Tithi</span> · {panchang.tithi.paksha} {panchang.tithi.name} ({panchang.tithi.percent}% through)</p>
                <p><span className="font-semibold text-[var(--text)]">Nakshatra</span> · {panchang.nakshatra.name}, pada {panchang.nakshatra.pada}</p>
                <p><span className="font-semibold text-[var(--text)]">Yoga</span> · {panchang.yoga.name}</p>
                <p><span className="font-semibold text-[var(--text)]">Karana</span> · {panchang.karana.name}</p>
                <p>
                  <span className="font-semibold text-[var(--text)]">Sunrise and sunset</span> · {panchang.sunrise ?? "no sunrise"} to {panchang.sunset ?? "no sunset"}
                  {panchang.daylightMinutes ? ` · ${Math.floor(panchang.daylightMinutes / 60)}h ${panchang.daylightMinutes % 60}m of daylight` : ""}
                </p>
              </div>
              <div className="mt-3 space-y-2">
                {[panchang.rahuKaal, panchang.gulikaKaal, panchang.abhijit].filter(Boolean).map((w) => (
                  <div key={w!.name} className="flex items-baseline justify-between gap-3 border-t border-[var(--border)] pt-2 t-secondary">
                    <span className="font-semibold text-[var(--text)]">{w!.name}</span>
                    <span className="text-[var(--muted)]">{w!.start} to {w!.end}</span>
                  </div>
                ))}
              </div>
              <p className="eyebrow mb-1 mt-3">Choghadiya, the eight parts of the day</p>
              <div className="flex flex-wrap gap-1.5">
                {panchang.choghadiya.map((c) => (
                  <span key={`${c.name}-${c.start}`} className="chip" style={c.good ? { borderColor: "var(--success)", color: "var(--success)" } : undefined}>
                    {c.name} {c.start}
                  </span>
                ))}
              </div>
              {panchang.hora.length ? (
                <div className="mt-3">
                  <p className="eyebrow mb-1">Hora · the planetary hours</p>
                  <p className="t-secondary leading-[1.5] text-[var(--text-soft)]">
                    {(() => {
                      const now = new Date();
                      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
                      const at = panchang.hora.find((h) => h.start <= hhmm && hhmm < h.end);
                      return at ? `Now: the ${at.lord} hora, until ${at.end}.` : "The horas for this day are listed below.";
                    })()}
                  </p>
                  <details className="mt-1.5">
                    <summary className="cursor-pointer t-secondary font-semibold text-[var(--text-soft)]">
                      All 24 hours, sunrise to sunrise
                    </summary>
                    <ul className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1">
                      {panchang.hora.map((h) => (
                        <li key={`${h.lord}-${h.start}`} className="flex items-baseline justify-between gap-1 t-secondary">
                          <span className="text-[var(--text-soft)]">{h.lord}</span>
                          <span className="text-[var(--muted)]">{h.start}</span>
                        </li>
                      ))}
                    </ul>
                  </details>
                </div>
              ) : null}
            </section>
          ) : null}

          <section className="mt-7 border-t border-[var(--border)] pt-6">
            <p className="eyebrow mb-1">Today for each Moon sign</p>
            <details className="mt-2">
              <summary className="cursor-pointer t-secondary font-semibold text-[var(--text-soft)]">All twelve signs</summary>
              <ul className="mt-2 space-y-3">
                {data.moonSigns.map((m) => (
                  <li key={m.sign} className="border-t border-[var(--border)] pt-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="t-body font-semibold text-[var(--text)]">{m.sign}</span>
                      <span className="shrink-0 t-secondary text-[var(--muted)]">
                        Moon in the {m.moonHouse}th · Sun in the {m.sunHouse}th
                      </span>
                    </div>
                    <p className="mt-1 t-secondary leading-[1.6] text-[var(--text-soft)]">
                      Moon: {m.moonTheme}. Sun: {m.sunTheme}.
                    </p>
                  </li>
                ))}
              </ul>
            </details>
          </section>

          <MuhurtaCard birth={birth} />

        {/*
          The card is shown before it is sent. A reader who taps "Send today's card" gets the
          picture itself, on the paper ground, and chooses from there: the phone's share
          sheet with the file attached, or a plain save for a browser without one. Nothing is
          sent from here except by the reader's own hand, and the image never leaves the
          device to be shown.
        */}
        {card ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Today's card"
            onClick={closeCard}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 90,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
              background: "rgba(30, 22, 14, 0.52)",
              backdropFilter: "blur(2px)",
            }}
          >
            <div
              onClick={(event) => event.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: 420,
                maxHeight: "calc(100vh - 32px)",
                overflowY: "auto",
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 24,
                padding: "14px 14px 16px",
                boxShadow: "0 24px 60px -20px rgba(40, 28, 16, 0.55)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <span className="serif" style={{ fontSize: 16, color: "var(--text)" }}>Today&apos;s card</span>
                <button
                  type="button"
                  onClick={closeCard}
                  aria-label="Close"
                  style={{
                    border: 0,
                    background: "transparent",
                    color: "var(--muted)",
                    fontSize: 15,
                    fontWeight: 600,
                    padding: "6px 4px",
                  }}
                >
                  Close
                </button>
              </div>
              <img
                src={card.url}
                alt="Today's card, ready to send"
                width={1080}
                height={1350}
                style={{
                  display: "block",
                  width: "100%",
                  height: "auto",
                  borderRadius: 14,
                  border: "1px solid var(--border)",
                  background: "#f6eeda",
                }}
              />
              <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                <button type="button" className="btn btn-primary" onClick={() => void shareCard()} disabled={sharing}>
                  {sharing ? "Opening the share sheet" : canShareFiles() ? "Share" : "Save image"}
                </button>
                {canShareFiles() ? (
                  <button type="button" className="btn btn-secondary" onClick={saveCard} style={{ flex: "0 0 auto", width: "auto", paddingInline: 18 }}>
                    Save
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </>
    </div>
  );
}
