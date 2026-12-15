"use client";

import React, { useEffect, useState } from "react";
import { Compass, Heart, Moon, Settings, Sun, X } from "lucide-react";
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
  setClosingConfirmation,
  showBackButton,
} from "@/lib/telegram";
import { formatOffset } from "@/lib/astrology/geo";
import { SYSTEMS, getTopic, type SystemId, type SystemReading, type Topic } from "@/lib/systems/readings";
import { UniverseBackground } from "@/components/UniverseBackground";
import { BirthForm } from "@/components/BirthForm";
import { Landing } from "@/components/screens/Landing";
import { Systems } from "@/components/screens/Systems";
import { Result } from "@/components/screens/Result";
import { ChartScreen } from "@/components/screens/ChartScreen";
import { Learn } from "@/components/screens/Learn";
import { Today, type BirthPayload } from "@/components/screens/Today";
import { KundliScreen } from "@/components/screens/KundliScreen";
import { DeepDive } from "@/components/screens/DeepDive";
import { Match } from "@/components/screens/Match";
import { Banner, Spinner } from "@/components/ui";

type Step = "landing" | "birth" | "systems" | "result" | "chart" | "learn" | "today" | "kundli" | "match" | "deepdive";

/** The shell that ships in the HTML. It has to be readable on its own: if the
 *  bundle never runs, this is all a person sees. */
function Splash() {
  return (
    <div className="app-shell">
      <div className="screen px-5">
        <p className="eyebrow">AstroVerse</p>
        <h1 className="serif mt-2 text-[29px] leading-[1.15]">Your sky, read properly.</h1>
        <p className="mt-3 text-[17px] leading-[1.6] text-[var(--text-soft)]">
          A Western and Vedic astrology reader: the day&apos;s panchang, your kundli, muhurta dates,
          compatibility and sixteen ways to ask a question. Everything is computed from your birth
          details, and every reading says what it was read from and what it cannot answer.
        </p>
        <p className="mt-4 text-[15px] leading-[1.6] text-[var(--muted)]">
          Loading AstroVerse. If this line stays and nothing else appears, the app has not finished
          starting: open it again from the Telegram bot&apos;s menu button, or reload this page.
        </p>
        <noscript>
          <p className="mt-4 text-[15px] leading-[1.6] text-[var(--text)]">
            AstroVerse needs JavaScript to compute a chart. Turn JavaScript on for this page, then
            reload. Nothing about you is stored on the server: birth details stay on this device.
          </p>
        </noscript>
      </div>
    </div>
  );
}

export default function Page() {
  const app = useApp();
  const tg = useTelegramState();
  const [step, setStep] = useState<Step>("landing");
  const [topic, setTopic] = useState<Topic | null>(null);
  const [reading, setReading] = useState<SystemReading | null>(null);
  const [readingError, setReadingError] = useState<string | null>(null);
  const [readingFor, setReadingFor] = useState<SystemId | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [formDirty, setFormDirty] = useState(false);
  const [learnSystem, setLearnSystem] = useState<SystemId | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const look = new URLSearchParams(window.location.search).get("look");
    if (look === "b" || look === "a") document.documentElement.dataset.look = look;
    initTelegram();
    hydrate();
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem("astroverse.theme.v1");
    } catch {
      // Storage can be blocked inside a WebView; the app still has to open.
      stored = null;
    }
    const next = stored === "dark" ? "dark" : "light";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    document.documentElement.dataset.scheme = next;
  }, []);

  const chooseTheme = (next: "light" | "dark") => {
    haptic("light");
    setTheme(next);
    document.documentElement.dataset.theme = next;
    document.documentElement.dataset.scheme = next;
    try {
      window.localStorage.setItem("astroverse.theme.v1", next);
    } catch {
      // A blocked storage still leaves the choice in memory for this session.
    }
    const chrome = next === "dark" ? "#1f1712" : "#f7f2e8";
    try {
      const wa = (window as unknown as { Telegram?: { WebApp?: { setHeaderColor?: (c: string) => void; setBackgroundColor?: (c: string) => void } } }).Telegram?.WebApp;
      wa?.setHeaderColor?.(chrome);
      wa?.setBackgroundColor?.(chrome);
    } catch {
      // Older clients do not expose these.
    }
  };

  const view: Step | "splash" = !app.hydrated ? "splash" : step;

  useEffect(() => {
    if (view === "splash" || view === "landing") hideBackButton();
    else if (view === "birth") {
      showBackButton(() => {
        haptic("light");
        setStep(app.profile ? "systems" : "landing");
      });
    } else if (view === "result") {
      showBackButton(() => {
        haptic("light");
        setStep("systems");
      });
    } else if (view === "chart") {
      showBackButton(() => {
        haptic("light");
        setStep("systems");
      });
    } else if (view === "today" || view === "kundli" || view === "match") {
      showBackButton(() => {
        haptic("light");
        setStep("landing");
      });
    } else if (view === "deepdive") {
      showBackButton(() => {
        haptic("light");
        setStep("systems");
      });
    } else if (view === "learn") {
      showBackButton(() => {
        haptic("light");
        setStep(topic ? "systems" : "landing");
      });
    } else if (view === "systems") {
      showBackButton(() => {
        haptic("light");
        setStep("landing");
      });
    }
    setClosingConfirmation(view === "birth" && formDirty);
  }, [view, app.profile, formDirty]);

  function pickTopic(picked: Topic) {
    haptic("light");
    setTopic(picked);
    setReading(null);
    setReadingError(null);
    setStep(app.profile ? "systems" : "birth");
  }

  function handleSave(profile: BirthProfile) {
    haptic("success");
    saveProfile(profile);
    setFormDirty(false);
    setStep(topic ? "systems" : "landing");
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

    setReadingFor(system);
    setReadingError(null);
    setReading(null);
    setStep("result");
    try {
      const res = await fetch("/api/systems/reading", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          birth: {
            name: app.profile.name ?? null,
            birthDate: app.profile.date,
            birthTime: app.profile.timeUnknown ? null : app.profile.time,
            birthTimeUnknown: app.profile.timeUnknown,
            latitude: coords.latitude,
            longitude: coords.longitude,
            timeZone: coords.timeZone,
          },
          topic: topic.id,
          system,
        }),
      });
      const data = (await res.json()) as { reading?: SystemReading; error?: string };
      if (!res.ok || !data.reading) {
        setReadingError(data.error ?? "That reading did not come through.");
        return;
      }
      haptic("success");
      setReading(data.reading);
    } catch {
      setReadingError("Network problem while building the reading.");
    } finally {
      setReadingFor(null);
    }
  }

  if (view === "splash") return <Splash />;

  return (
    <div className="relative">
      <UniverseBackground />
      <div className="app-shell relative z-10">
        <div className="flex items-center justify-between px-5 pt-[calc(var(--safe-top)+10px)] pb-1">
          <button
            type="button"
            className="serif text-[17px] tracking-tight"
            onClick={() => {
              haptic("light");
              setStep("landing");
            }}
          >
            AstroVerse
          </button>
        </div>

        {view === "landing" ? (
          <Landing
            onPick={pickTopic}
            methods={SYSTEMS.filter((s) => !s.requiresName || Boolean(app.profile?.name)).length}
            hasProfile={Boolean(app.profile)}
            onEditBirth={() => setStep("birth")}
          />
        ) : null}

        {view === "birth" ? (
          <div className="screen px-5">
            <header className="mb-5">
              <p className="eyebrow">{topic ? topic.label : "Your details"}</p>
              <h1 className="serif mt-1 text-[30px] leading-tight">
                {app.profile ? "Your birth details" : "First, your birth."}
              </h1>
              <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
                Date, time and place. The time decides your rising sign and houses, and the place
                decides the sky above you.
              </p>
            </header>
            <BirthForm
              showName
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
            hasName={Boolean(app.profile?.name)}
            birthSummary={birthSummary(app, tg.todayIso)}
            onEditBirth={() => setStep("birth")}
            onOpen={(system) => void openSystem(system)}
            onDeepDive={() => setStep("deepdive")}
            onLearn={(system) => {
              setLearnSystem(system);
              setStep("learn");
            }}
            onBack={() => setStep("landing")}
          />
        ) : null}

        {view === "result" ? (
          <div className="screen px-5">
            {reading ? (
              <Result
                reading={reading}
                onBack={() => setStep("systems")}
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
                <p className="text-[12px] text-[var(--muted)]">
                  Computing the chart, then the reading.
                </p>
              </div>
            )}
          </div>
        ) : null}

        {view === "chart" ? <ChartScreen onSetup={() => setStep("birth")} /> : null}

        {view === "today" ? <Today birth={birthPayload} onKundli={() => setStep("kundli")} /> : null}

        {view === "deepdive" && topic ? (
          <DeepDive topic={topic} birth={birthPayload} onBack={() => setStep("systems")} />
        ) : null}

        {view === "match" ? <Match birth={birthPayload} onBack={() => setStep("landing")} /> : null}

        {view === "kundli" ? (
          <KundliScreen birth={birthPayload} onBack={() => setStep("landing")} />
        ) : null}

        {view === "learn" && learnSystem ? (
          <Learn system={learnSystem} onBack={() => setStep(topic ? "systems" : "landing")} />
        ) : null}
      </div>

      <nav className="nav" aria-label="Sections">
        <div className="nav-row">
          {[
            { key: "today", label: "Today", icon: Sun, go: () => setStep("today") },
            { key: "readings", label: "Readings", icon: Compass, go: () => setStep(topic ? "systems" : "landing") },
            { key: "kundli", label: "Kundli", icon: Moon, go: () => setStep("kundli") },
            { key: "match", label: "Match", icon: Heart, go: () => setStep("match") },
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
                <span className={`nav-disc${item.key === "readings" ? " nav-disc-lg" : ""}`}>
                  <Icon className={item.key === "readings" ? "h-6 w-6" : "h-5 w-5"} strokeWidth={1.6} />
                </span>
                <span className="nav-label">{item.label}</span>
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
              <Settings className="h-5 w-5" strokeWidth={1.6} />
            </span>
            <span className="nav-label">Settings</span>
          </button>
        </div>
      </nav>

      {sheetOpen ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/35" onClick={() => setSheetOpen(false)}>
          <div
            className="w-full max-w-[460px] rounded-t-[26px] border-t border-[var(--border)] bg-[var(--surface)] px-5 pb-[calc(var(--safe-bottom)+18px)] pt-3"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border)]" />
            <div className="mb-3 flex items-center justify-between">
              <h2 className="serif text-[20px]">Your details</h2>
              <button type="button" aria-label="Close" onClick={() => setSheetOpen(false)}>
                <X className="h-5 w-5 text-[var(--muted)]" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
              <span className="text-[13px] font-semibold text-[var(--text)]">Reading theme</span>
              <span className="flex gap-1.5">
                {(["light", "dark"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => chooseTheme(option)}
                    aria-pressed={theme === option}
                    className={`chip ${theme === option ? "chip-active" : ""}`}
                  >
                    {option === "light" ? "Paper" : "Night"}
                  </button>
                ))}
              </span>
            </div>

            <p className="mt-3 border-t border-[var(--border)] pt-3 text-[11px] tracking-[0.04em] text-[var(--muted)]">
              Build {process.env.NEXT_PUBLIC_BUILD_SHA ?? "local"} · {process.env.NEXT_PUBLIC_BUILD_TIME ?? ""}
            </p>

            {app.profile ? (
              <div className="mb-3 space-y-1.5 border-t border-[var(--border)] pt-3 text-[15px] text-[var(--text-soft)]">
                <p className="font-semibold text-[var(--text)]">
                  {tg.user?.first_name ? tg.user.first_name : "You"}
                  {tg.user?.username ? ` · @${tg.user.username}` : ""}
                </p>
                <p>
                  {app.profile.date} · {app.profile.timeUnknown ? "time unknown" : app.profile.time} ·{" "}
                  {placeLabelFor(app.profile)}
                </p>
                {app.resolved ? (
                  <p className="text-[var(--muted)]">
                    {formatOffset(app.resolved.offsetMinutes)} on that date
                  </p>
                ) : null}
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
                    className="btn btn-quiet"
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
                <button type="button" className="btn btn-quiet" onClick={closeMiniApp}>
                  Close AstroVerse
                </button>
              ) : null}
            </div>

            <p className="mt-3 text-center text-[11px] leading-relaxed text-[var(--muted)]">
              Birth details stay on this device. Readings are computed on the server and not stored.
            </p>
          </div>
        </div>
      ) : null}
    </div>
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
