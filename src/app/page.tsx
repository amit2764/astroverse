"use client";

import React, { startTransition, useCallback, useEffect, useRef, useState } from "react";
/** The six icons the tab bar and the sheet use, drawn inline so the first
 *  screen does not carry an icon library to render them. */
type IconProps = { className?: string; strokeWidth?: number };
const stroke = (props: IconProps) => ({
  className: props.className,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: props.strokeWidth ?? 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});
const Sun = (p: IconProps) => (
  <svg {...stroke(p)} aria-hidden><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
);
const Compass = (p: IconProps) => (
  <svg {...stroke(p)} aria-hidden><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></svg>
);
const Moon = (p: IconProps) => (
  <svg {...stroke(p)} aria-hidden><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" /></svg>
);
const Heart = (p: IconProps) => (
  <svg {...stroke(p)} aria-hidden><path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9z" /></svg>
);
const Settings = (p: IconProps) => (
  <svg {...stroke(p)} aria-hidden><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.6a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4z" /></svg>
);
const X = (p: IconProps) => (
  <svg {...stroke(p)} aria-hidden><path d="M18 6 6 18M6 6l12 12" /></svg>
);
import { useApp, useTelegramState } from "@/lib/hooks";
import {
  calculateChart,
  hydrate,
  placeLabelFor,
  resetProfile,
  saveProfile,
  type BirthProfile,
} from "@/lib/store";
import {
  closeMiniApp,
  haptic,
  hideBackButton,
  initTelegram,
  isTelegramClient,
  setClosingConfirmation,
  showBackButton,
} from "@/lib/telegram";
import { formatOffset } from "@/lib/astrology/geo";
import { SYSTEMS, getTopic, type SystemId, type SystemReading, type Topic } from "@/lib/systems/catalog";
import dynamic from "next/dynamic";
const UniverseBackground = dynamic(() => import("@/components/UniverseBackground").then((m) => m.UniverseBackground), { ssr: false });
import { BirthForm } from "@/components/BirthForm";
import { count } from "@/lib/count";

import type { BirthPayload } from "@/components/screens/Today";

// Only the first screen ships with the shell. Everything behind a tap is a
// separate chunk, fetched when it is opened, so a cold open does not carry the
// kundli, the match, the readings or the deep dive.
const Landing = dynamic(() => import("@/components/screens/Landing").then((m) => m.Landing));
const Systems = dynamic(() => import("@/components/screens/Systems").then((m) => m.Systems));
const Result = dynamic(() => import("@/components/screens/Result").then((m) => m.Result));
const ChartScreen = dynamic(() => import("@/components/screens/ChartScreen").then((m) => m.ChartScreen));
const Learn = dynamic(() => import("@/components/screens/Learn").then((m) => m.Learn));
const Today = dynamic(() => import("@/components/screens/Today").then((m) => m.Today));
const Welcome = dynamic(() => import("@/components/screens/Welcome").then((m) => m.Welcome));
const KundliScreen = dynamic(() => import("@/components/screens/KundliScreen").then((m) => m.KundliScreen));
const DeepDive = dynamic(() => import("@/components/screens/DeepDive").then((m) => m.DeepDive));
const Match = dynamic(() => import("@/components/screens/Match").then((m) => m.Match));
import AppHeader from "@/components/AppHeader";
import { clearDraw, drawKindOf, drawSeed } from "@/lib/draws";
import { alignmentOf, loadProgress, rankOf } from "@/lib/progress";
import { Banner, Spinner } from "@/components/ui";
import { initTheme, setTheme, useTheme } from "@/lib/theme";
import { cacheKey, readCached, writeCached } from "@/lib/reading-cache";
import { ServiceWorker } from "@/components/ServiceWorker";
import { ProSheet } from "@/components/ProSheet";
import { LockGlyph } from "@/components/LockGlyph";
import { initPro, openPaywall, usePro } from "@/lib/pro";
import { isProMethod } from "@/lib/pay/config";
import { withProof } from "@/lib/pay/proof";

type Step = "welcome" | "landing" | "birth" | "systems" | "result" | "chart" | "learn" | "today" | "kundli" | "match" | "deepdive";

/** The shell that ships in the HTML. It is deliberately empty: the app opens
 *  onto the screen it is going to show, on the paper background, with no text,
 *  no spinner and no half-built frame in between. Anything that has to wait for
 *  data waits behind the background rather than printing a message. */
function Splash() {
  return (
    <div className="app-shell" aria-hidden>
      <div className="screen px-6" />
    </div>
  );
}

export default function Page() {
  const app = useApp();
  const tg = useTelegramState();
  const pro = usePro();
  // The owner's account is never shown a pay sheet: an admin session opens everything, and
  // the free part of the app stays free for everyone else.
  const isPro = pro.status === "pro" || pro.admin;
  const [step, setStep] = useState<Step>("today");
  /** Whether the reading detail must not draw its own back row: the native one is in charge.
   *  Set where the native button is turned on, so there is one source of truth and no polling. */
  const [nativeBack, setNativeBack] = useState(() => typeof window !== "undefined" && isTelegramClient());
  /** Where the Readings deck was when a topic opened, so closing it lands there again. */
  const deckScroll = useRef(0);
  const restoreScroll = useRef<number | null>(null);
  const [todayPeriod, setTodayPeriod] = useState<"Daily" | "Weekly" | "Monthly" | "Yearly">("Daily");
  const [topic, setTopic] = useState<Topic | null>(null);
  const [reading, setReading] = useState<SystemReading | null>(null);
  const [readingError, setReadingError] = useState<string | null>(null);
  const [readingFor, setReadingFor] = useState<SystemId | null>(null);
  /** The reading screen's own title and one plain-English line: the bar carries them so the
   *  reading starts a row below the top. Houses and planets stay in the collapsed basis. */
  const shownTopic = topic ?? (reading ? getTopic(reading.topic) : null);
  const readingTitle = shownTopic?.label;
  const readingSubtitle = shownTopic?.blurb;
  /** The method strip a reading offers, the same list the topic screen builds. */
  const methodsForReadings = React.useMemo(
    () => SYSTEMS.filter((system) => !system.requiresName || Boolean(app.profile?.name)),
    [app.profile?.name]
  );
  const [sheetOpen, setSheetOpen] = useState(false);
  // The device-stored loop, read when the sheet opens so the rank it shows is current.
  const [progress, setProgress] = useState(() => loadProgress());
  const rank = rankOf(progress.xp);
  useEffect(() => {
    if (sheetOpen) setProgress(loadProgress());
  }, [sheetOpen]);
  const [formDirty, setFormDirty] = useState(false);
  const [learnSystem, setLearnSystem] = useState<SystemId | null>(null);

  // Set when he takes the sky without a chart. It keeps the shell from sending
  // him back to the landing screen on every render.
  const [skyFirst, setSkyFirst] = useState(false);

  useEffect(() => {
    const look = new URLSearchParams(window.location.search).get("look");
    if (look === "b" || look === "a") document.documentElement.dataset.look = look;
    initTheme();
    hydrate();
    initPro();
    // The screens behind the tab bar are separate chunks. Fetch them while the app is idle
    // after the first paint, so the first tap on Kundli or Match is a render and not a wait
    // for a script.
    const idle: (cb: () => void) => number =
      typeof window.requestIdleCallback === "function"
        ? (cb) => window.requestIdleCallback(cb, { timeout: 2500 })
        : (cb) => window.setTimeout(cb, 600);
    const warm = idle(() => {
      void import("@/components/screens/Landing");
      void import("@/components/screens/Systems");
      void import("@/components/screens/Result");
      void import("@/components/screens/Today");
      void import("@/components/screens/KundliScreen");
      void import("@/components/screens/Match");
      void import("@/components/screens/DeepDive");
      void import("@/components/screens/Learn");
    });
    return () => {
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(warm);
      else window.clearTimeout(warm);
    };
  }, []);

  // Escape closes the settings sheet, the way a sheet is expected to behave.
  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSheetOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheetOpen]);

  const view: Step | "splash" = !app.hydrated ? "splash" : step;

  // First open: the app asks for the birth details before it shows anything
  // else, because nothing on the landing page is real without them. It never
  // writes a profile by itself: the person has to submit the form.
  // One passive listener, one attribute write, and only when the answer changes: the bar's
  // hairline fades in once the page has left the top. Nothing here touches layout per frame.
  useEffect(() => {
    // Hysteresis, because a bar that enters its scrolled state at exactly the same position it
    // leaves it will sit on the boundary and flicker. It comes in at 8px and goes away at 3px.
    const ENTER = 8;
    const LEAVE = 3;
    let state: "top" | "scrolled" | null = null;
    let frame = 0;
    // The sky's drift is a continuous compositor animation, and the one place he notices it is
    // while scrolling. It is paused for the gesture and comes back 150ms after the last scroll
    // event: two attribute writes per scroll, none per frame, and nothing to lay out.
    let idle = 0;
    const apply = (fromScroll = false) => {
      frame = 0;
      if (fromScroll) {
        if (document.documentElement.dataset.scrolling !== "true") {
          document.documentElement.dataset.scrolling = "true";
        }
        if (idle) clearTimeout(idle);
        idle = window.setTimeout(() => {
          idle = 0;
          delete document.documentElement.dataset.scrolling;
        }, 150);
      }
      const y = window.scrollY;
      const next = state === "scrolled" ? (y > LEAVE ? "scrolled" : "top") : y > ENTER ? "scrolled" : "top";
      if (next === state) return;
      state = next;
      document.documentElement.dataset.scrolled = next === "scrolled" ? "true" : "false";
    };
    // At most one write per frame, and only when the value actually changes.
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(() => apply(true));
    };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
      if (idle) clearTimeout(idle);
    };
  }, []);

  // First open lands on the sky itself: a complete free reading with nothing to tap and
  // nothing to sign up for. The birth form is offered inside that reading, never in front
  // of it, and the Pro pitch sits after the reading rather than before it.
  useEffect(() => {
    if (!app.hydrated) return;
    if (!app.profile) setSkyFirst(true);
  }, [app.hydrated, app.profile]);

  // One anonymous open, counted once per load. No id, no device: two people opening on the
  // same day and one person opening twice look the same in the table, on purpose.
  useEffect(() => {
    if (!app.hydrated) return;
    count("app:open");
  }, [app.hydrated]);

  // A morning message can ask for the birth form itself: its button opens the app with
  // `cast=1`, so a reader who has no chart lands on the form instead of the sky screen and
  // a reader who already has one goes where they were going. The parameter says where to
  // open, and nothing about the person.
  useEffect(() => {
    if (!app.hydrated || app.profile) return;
    if (new URLSearchParams(window.location.search).get("cast") !== "1") return;
    // The cookie is the second signal, and it is there so a device that had a profile never
    // gets sent back to the birth form: if the webview evicted local storage, opening on Today
    // is honest (it offers Cast My Chart) and does not look like the app has forgotten the
    // person or refused to open.
    const hadProfile = document.cookie
      .split("; ")
      .some((part) => part.startsWith("astroverse_profile="));
    if (hadProfile) return;
    setStep("birth");
  }, [app.hydrated, app.profile]);

  useEffect(() => {
    if (view === "splash" || view === "landing") hideBackButton();
    else if (view === "birth") {
      showBackButton(() => {
        haptic("light");
        setStep(app.profile ? "systems" : "landing");
      });
    } else if (view === "result") {
      setNativeBack(isTelegramClient());
      showBackButton(() => {
        haptic("light");
        setStep("systems");
      });
    } else if (view === "chart") {
      setNativeBack(isTelegramClient());
      showBackButton(() => {
        haptic("light");
        setStep("systems");
      });
    } else if (view === "today" || view === "kundli" || view === "match") {
      setNativeBack(false);
      // A bottom-tab screen is a root: the tab bar is how you leave it, so no
      // back link sits at the top and the Telegram header shows no arrow.
      hideBackButton();
    } else if (view === "deepdive") {
      setNativeBack(isTelegramClient());
      showBackButton(() => {
        haptic("light");
        setStep("systems");
      });
    } else if (view === "learn") {
      setNativeBack(isTelegramClient());
      showBackButton(() => {
        haptic("light");
        setStep(topic ? "systems" : "landing");
      });
    } else if (view === "systems") {
      showBackButton(() => closeTopic());
      setNativeBack(isTelegramClient());
    }
    setClosingConfirmation(view === "birth" && formDirty);
  }, [view, app.profile, formDirty]);

  function pickTopic(picked: Topic) {
    haptic("light");
    deckScroll.current = typeof window === "undefined" ? 0 : window.scrollY;
    setTopic(picked);
    setReading(null);
    setReadingError(null);
    setStep(app.profile ? "systems" : "birth");
  }

  /** Back to the Readings deck, with the deck where the reader left it. */
  const backToDeck = useCallback(() => {
    setTopic(null);
    setReading(null);
    setReadingError(null);
    restoreScroll.current = deckScroll.current;
    setStep("landing");
  }, []);

  // The screen the popstate handler is looking at right now, and the guards that keep one
  // tap from unwinding two entries.
  const viewRef = useRef<Step | "splash">(view);
  viewRef.current = view;
  const closing = useRef(false);

  /** Close the open topic and put the reader back on the Readings deck, where they left it. */
  const closeTopic = useCallback(() => {
    haptic("light");
    // Unwind the history entry a topic open pushed, so the gesture and this control agree and
    // neither leaves an entry behind for the next gesture to swallow.
    if (window.history.state && window.history.state.astroverseTopic && !closing.current) {
      closing.current = true;
      window.history.back();
      return;
    }
    backToDeck();
  }, [backToDeck]);

  // A topic is a page you can come back from: opening one pushes a history entry, so the
  // browser or phone back gesture closes the topic instead of leaving the app. The in-page
  // Back control and Telegram's own BackButton unwind that same entry, so all three routes
  // agree. While a reading is open the gesture steps back to the topic rather than out.
  useEffect(() => {
    if (!topic) return;
    window.history.pushState({ astroverseTopic: true }, "");
    const onPop = () => {
      closing.current = false;
      const at = viewRef.current;
      // A reading, the Compare all page, a learn page or a chart opened from the topic is one
      // step inside it, so the gesture steps back to the topic and the topic entry stays.
      const insideTopic = at === "result" || at === "deepdive" || at === "learn" || at === "chart";
      if (insideTopic) {
        setReading(null);
        setStep("systems");
        window.history.pushState({ astroverseTopic: true }, "");
        return;
      }
      // A tab screen is not the topic: the gesture belongs to the app, not to us.
      if (at !== "systems") return;
      backToDeck();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [topic, backToDeck]);

  // The deck is a carousel whose position matters; coming back to it should not start at the top.
  useEffect(() => {
    if (view !== "landing" || restoreScroll.current === null) return;
    const y = restoreScroll.current;
    restoreScroll.current = null;
    const frame = requestAnimationFrame(() => window.scrollTo(0, y));
    return () => cancelAnimationFrame(frame);
  }, [view]);

  function handleSave(profile: BirthProfile) {
    haptic("success");
    // A chart cast for the first time on this device: the one moment worth counting here.
    if (!app.profile) count("chart:cast");
    saveProfile(profile);
    setFormDirty(false);
    setStep(topic ? "systems" : "today");
  }

  const birthPayload: BirthPayload | null = app.profile
    ? (() => {
        const coords = app.profile!.place
          ? {
              latitude: app.profile!.place.latitude,
              longitude: app.profile!.place.longitude,
              timeZone: app.profile!.place.timeZone,
            }
          : app.profile!.manual;
        if (!coords) return null;
        return {
          name: app.profile!.name ?? null,
          birthDate: app.profile!.date,
          birthTime: app.profile!.timeUnknown ? null : app.profile!.time,
          birthTimeUnknown: app.profile!.timeUnknown,
          latitude: coords.latitude,
          longitude: coords.longitude,
          timeZone: coords.timeZone,
        };
      })()
    : null;

  async function openSystem(system: SystemId) {
    if (!app.profile || !topic) return;
    const coords = app.profile.place
      ? {
          latitude: app.profile.place.latitude,
          longitude: app.profile.place.longitude,
          timeZone: app.profile.place.timeZone,
        }
      : app.profile.manual;
    if (!coords) {
      setReadingError("That birth profile has no place. Add one again.");
      return;
    }

    const drawKind = drawKindOf(system);
    const birth = {
      name: app.profile.name ?? null,
      birthDate: app.profile.date,
      birthTime: app.profile.timeUnknown ? null : app.profile.time,
      birthTimeUnknown: app.profile.timeUnknown,
      latitude: coords.latitude,
      longitude: coords.longitude,
      timeZone: coords.timeZone,
    };
    const seed = drawKind ? drawSeed(topic.id, drawKind) : undefined;
    const key = cacheKey(["reading", birth, topic.id, system, seed ?? null]);

    setReadingFor(system);
    setReadingError(null);
    setStep("result");

    // An answer this device already has is shown without a round trip.
    const held = readCached<SystemReading>(key);
    if (held) {
      setReading(held);
      setReadingFor(null);
      return;
    }
    setReading(null);
    try {
      const res = await fetch("/api/systems/reading", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(withProof({ birth, topic: topic.id, system, drawSeed: seed })),
      });
      const data = (await res.json()) as { reading?: SystemReading; error?: string };
      if (!res.ok || !data.reading) {
        setReadingError(data.error ?? "That reading did not come through.");
        return;
      }
      writeCached(key, data.reading);
      haptic("success");
      // The method pill and the topic header have already moved; the long card arrives in
      // the next pass rather than holding the frame the tap asked for.
      startTransition(() => setReading(data.reading!));
    } catch {
      setReadingError("Network problem while building the reading.");
    } finally {
      setReadingFor(null);
    }
  }

  if (view === "splash") {
    // The birth form is part of the document, so a first open paints it with
    // the HTML instead of waiting for 162 KB of script. A device that already
    // has a profile hides it before the first paint (see the head script and
    // .prerender-form in the stylesheet) and goes straight to the app.
    return (
      <>
        <div className="prerender-form">
          <div className="screen px-6">
            <header className="mb-3">
              <h1 className="serif t-headline leading-[1.15]">First, your birth.</h1>
            </header>
            <BirthForm showName={false} submitLabel="Continue" busy={false} onDirtyChange={() => {}} onSubmit={() => {}} />
          </div>
        </div>
        <div className="prerender-frame" aria-hidden>
          <div className="app-shell">
            <div className="screen px-6">
              <div className="skeleton h-[20px] w-1/3 rounded-[6px]" />
              <div className="skeleton mt-3 h-[26px] w-4/5 rounded-[6px]" />
              <div className="skeleton mt-3 h-[13px] w-full rounded-[4px]" />
              <div className="skeleton mt-2 h-[13px] w-5/6 rounded-[4px]" />
              <div className="skeleton mt-5 h-[132px] w-full rounded-[26px]" />
              <div className="mt-5 flex gap-0 rounded-full border border-[var(--border)] p-1">
                {["Daily", "Weekly", "Monthly", "Yearly"].map((label, i) => (
                  <span key={label} className="seg-item" data-on={i === 0}>{label}</span>
                ))}
              </div>
              <div className="skeleton mt-3 h-[74px] w-full rounded-[18px]" />
              <div className="skeleton mt-2 h-[150px] w-full rounded-[18px]" />
            </div>
            <nav className="nav">
              <div className="nav-row">
                {[
                  { key: "today", label: "Today", Icon: Sun },
                  { key: "readings", label: "Readings", Icon: Compass },
                  { key: "kundli", label: "Kundli", Icon: Moon },
                  { key: "match", label: "Match", Icon: Heart },
                  { key: "settings", label: "Settings", Icon: Settings },
                ].map(({ key, label, Icon }) => (
                  <span key={key} className="nav-item" data-active={key === "today"}>
                    <span className="nav-disc">
                      <Icon strokeWidth={1.6} />
                    </span>
                    <span className="nav-label">{label}</span>
                  </span>
                ))}
              </div>
            </nav>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="relative">
      <UniverseBackground meteor={view === "today" || view === "landing" || view === "welcome"} />
      <div className="app-shell relative z-10">
        {view === "welcome" ? (
          <div className="h-[calc(var(--safe-top)+8px)]" aria-hidden />
        ) : view === "systems" ||
          view === "result" ||
          (nativeBack && (view === "deepdive" || view === "learn" || view === "chart")) ? (
          // A sub-view inside Telegram sits under the mini app's own title bar and native back
          // button, so the brand row and its theme switch come out and the page title moves up
          // under the native header. In a plain browser the row stays, because there is nothing
          // above it and the theme switch has to be reachable.
          <div className="h-[var(--safe-top)]" aria-hidden />
        ) : (
          <AppHeader />
        )}

        {view === "welcome" ? (
          <Welcome
            onCast={() => setStep("birth")}
            onExplore={() => {
              setSkyFirst(true);
              setStep("today");
            }}
          />
        ) : null}

        {view === "landing" ? (
          <Landing
            onPick={pickTopic}
            onKundli={() => setStep("kundli")}
            onToday={() => setStep("today")}
            onCompare={() => (isPro ? setStep("deepdive") : openPaywall("compare"))}
          />
        ) : null}

        {view === "birth" ? (
          <div className="screen px-6">
            <header className="mb-3">
              <h1 className="serif t-headline leading-[1.15]">
                {app.profile ? "Your birth details" : "First, your birth."}
              </h1>
            </header>
            <BirthForm
              showName={Boolean(app.profile)}
              submitLabel={app.profile ? "Save and continue" : "Continue"}
              busy={app.chartStatus === "loading"}
              initial={app.profile ?? undefined}
              onDirtyChange={setFormDirty}
              onSubmit={handleSave}
            />
          </div>
        ) : null}

        {view === "systems" && topic ? (
          <Systems
            topic={topic}
            birth={birthPayload}
            nativeBack={nativeBack}
            onBack={closeTopic}
            hasName={Boolean(app.profile?.name)}
            defaultSystem={app.profile?.system}
            onOpen={(system) => void openSystem(system)}
            onDeepDive={() => (isPro ? setStep("deepdive") : openPaywall("compare"))}
            isPro={isPro}
            onLocked={() => openPaywall("method")}
          />
        ) : null}

        {view === "result" ? (
          <div className="screen reading-detail">
            {reading ? (
              <Result
                reading={reading}
                methods={methodsForReadings.map((method) => ({
                  id: method.id,
                  label: method.label,
                  locked: !isPro && isProMethod(method.id),
                }))}
                onSelect={(system) => void openSystem(system as SystemId)}
                onRedraw={() => {
                  // A deliberate redraw is the one thing that throws the stored draw away.
                  const kind = drawKindOf(reading.system);
                  if (kind) clearDraw(topic?.id ?? reading.topic, kind);
                  void openSystem(reading.system);
                }}
                onBack={() => setStep("systems")}
                onLocked={() => openPaywall("method")}
                onChangeTopic={() => setStep("landing")}
                onLearn={() => {
                  setLearnSystem(reading.system);
                  setStep("learn");
                }}
              />
            ) : readingError ? (
              <div className="pt-4">
                <Banner tone="error">{readingError}</Banner>
                <div className="mt-3 space-y-2">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => readingFor && void openSystem(readingFor)}
                  >
                    Try again
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setStep("systems")}>
                    Pick another system
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
                <Spinner label="Reading your chart" />
              </div>
            )}
          </div>
        ) : null}

        {view === "chart" ? <ChartScreen onSetup={() => setStep("birth")} /> : null}

        {view === "today" ? (
          <Today
            birth={birthPayload}
            period={todayPeriod}
            isPro={isPro}
            onLockedPeriod={() => openPaywall("period")}
            onKundli={() => setStep("kundli")}
            onCast={() => setStep("birth")}
            onTopic={(id) => {
              const picked = getTopic(id);
              if (picked) pickTopic(picked);
            }}
          />
        ) : null}

        {view === "deepdive" && topic ? (
          <DeepDive
            topic={topic}
            birth={birthPayload}
            nativeBack={nativeBack}
            onBack={() => setStep("systems")}
            onOpenMethod={(system) => void openSystem(system)}
          />
        ) : null}

        {view === "match" ? <Match birth={birthPayload} system={app.profile?.system} /> : null}

        {view === "kundli" ? (
          <KundliScreen birth={birthPayload} onSetup={() => setStep("birth")} />
        ) : null}

        {view === "learn" && learnSystem ? (
          <Learn system={learnSystem} nativeBack={nativeBack} onBack={() => setStep(topic ? "systems" : "landing")} />
        ) : null}
      </div>

      <ServiceWorker />
      {view === "welcome" || (view === "birth" && !app.profile) ? null : (
      <nav className="nav" aria-label="Sections">
        <div className="nav-row">
          {[
            { key: "today", label: "Today", icon: Sun, go: () => setStep("today") },
            { key: "readings", label: "Readings", icon: Compass, go: () => (topic ? closeTopic() : setStep("landing")) },
            { key: "kundli", label: "Kundli", icon: Moon, go: () => setStep("kundli") },
            {
              key: "match",
              label: "Match",
              icon: Heart,
              go: () => (isPro ? setStep("match") : openPaywall("match")),
            },
          ].map((item) => {
            const Icon = item.icon;
            const isActive =
              item.key === "readings"
                ? ["landing", "systems", "result", "deepdive", "learn"].includes(view)
                : view === item.key;
            return (
              <button
                key={item.key}
                type="button"
                className="nav-item"
                data-active={isActive}
                aria-current={isActive ? "page" : undefined}
                onClick={() => {
                  haptic("light");
                  item.go();
                }}
              >
                <span className="nav-disc">
                  <Icon strokeWidth={1.6} />
                </span>
                <span className="nav-label">
                  {item.label}
                  {item.key === "match" && !isPro ? <LockGlyph className="nav-lock" /> : null}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            className="nav-item"
            data-active={sheetOpen}
            onClick={() => {
              haptic("light");
              setSheetOpen(true);
            }}
          >
            <span className="nav-disc">
              <Settings strokeWidth={1.6} />
            </span>
            <span className="nav-label">Settings</span>
          </button>
        </div>
      </nav>
      )}

      <ProSheet />

      {sheetOpen ? (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Your details"
        >
          {/* The backdrop is its own control, so a tap anywhere outside the
              sheet closes it, and so does Escape. */}
          <button
            type="button"
            aria-label="Close your details"
            className="absolute inset-0 bg-black/35"
            onClick={() => setSheetOpen(false)}
          />
          <div className="relative w-full max-w-[480px] rounded-t-[26px] border-t border-[var(--border)] bg-[var(--surface)] px-6 pb-[calc(var(--safe-bottom)+18px)] pt-3">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border)]" />
            <div className="mb-3 flex items-center justify-between">
              <h2 className="serif t-title">Your details</h2>
              <button type="button" aria-label="Close" onClick={() => setSheetOpen(false)}>
                <X className="h-5 w-5 text-[var(--muted)]" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
              <span className="t-meta font-semibold text-[var(--text)]">Seeker rank</span>
              <span className="t-meta text-[var(--muted)]">
                {rank.rank.name} · {progress.xp} XP
                {rank.next ? ` · next at ${rank.next.at}` : ""}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
              <span className="block h-full rounded-full bg-[var(--badge-yes-text)]" style={{ width: `${Math.round(rank.progress * 100)}%` }} />
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
              <span className="t-meta font-semibold text-[var(--text)]">AstroVerse Pro</span>
              {isPro ? (
                <span className="t-meta text-[var(--muted)]">Unlocked</span>
              ) : (
                <button
                  type="button"
                  className="chip"
                  onClick={() => {
                    setSheetOpen(false);
                    openPaywall("settings");
                  }}
                >
                  {pro.status === "unavailable" ? "Not set up" : `Unlock · ${pro.price} Stars`}
                </button>
              )}
            </div>

            {pro.admin ? (
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                <span className="t-meta font-semibold text-[var(--text)]">Owner numbers</span>
                <button
                  type="button"
                  className="chip"
                  onClick={() => {
                    setSheetOpen(false);
                    window.location.assign("/admin/stats");
                  }}
                >
                  Open
                </button>
              </div>
            ) : null}

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
              <span className="t-meta font-semibold text-[var(--text)]">Reading theme</span>
              <ThemeChoice />
            </div>

            {app.profile ? (
              <div className="mb-3 space-y-1.5 border-t border-[var(--border)] pt-3 t-secondary text-[var(--text-soft)]">
                <p className="font-semibold text-[var(--text)]">
                  {tg.user?.first_name ? tg.user.first_name : "You"}
                  {tg.user?.username ? ` · @${tg.user.username}` : ""}
                </p>
                <p>
                  {new Date(`${app.profile.date}T00:00:00`).toLocaleDateString(undefined, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}{" "}
                  · {app.profile.timeUnknown ? "time unknown" : app.profile.time} ·{" "}
                  {placeLabelFor(app.profile)}
                </p>
              </div>
            ) : null}

            <div className="space-y-2">
              <button type="button" className="btn btn-secondary" onClick={() => { setSheetOpen(false); setStep("birth"); }}>
                {app.profile ? "Edit birth details" : "Add birth details"}
              </button>
              {app.profile ? (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setSheetOpen(false);
                      setStep("kundli");
                    }}
                  >
                    See my full kundli
                  </button>
                  <button
                    type="button"
                    className="btn btn-destructive"
                    onClick={() => {
                      resetProfile();
                      setSheetOpen(false);
                      setStep("landing");
                      setTopic(null);
                      setReading(null);
                    }}
                  >
                    Delete my details from this device
                  </button>
                </>
              ) : null}
              {tg.available ? (
                <button type="button" className="btn btn-subtle" onClick={closeMiniApp}>
                  Close AstroVerse
                </button>
              ) : null}
            </div>

          </div>
        </div>
      ) : null}
    </div>
  );
}

/** The two theme chips in the settings sheet. They read the theme themselves, so the sheet
 *  and the page behind it are not re-rendered when one of them is tapped. */
function ThemeChoice() {
  const theme = useTheme();
  return (
    <span className="flex gap-1.5">
      {(["light", "dark"] as const).map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => {
            setTheme(option);
            haptic("light");
          }}
          aria-pressed={theme === option}
          className={`chip ${theme === option ? "chip-active" : ""}`}
        >
          {option === "light" ? "Paper" : "Night"}
        </button>
      ))}
    </span>
  );
}

function birthSummary(app: ReturnType<typeof useApp>, _today: string): string {
  if (!app.profile) return "Add your birth details.";
  const date = new Date(app.profile.date).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const time = app.profile.timeUnknown ? "time unknown" : app.profile.time;
  return `${date} · ${time} · ${placeLabelFor(app.profile)}.`;
}
