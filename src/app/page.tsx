"use client";

import React, { useEffect, useState } from "react";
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
  setClosingConfirmation,
  showBackButton,
} from "@/lib/telegram";
import { formatOffset } from "@/lib/astrology/geo";
import { SYSTEMS, getTopic, type SystemId, type SystemReading, type Topic } from "@/lib/systems/catalog";
import dynamic from "next/dynamic";
const UniverseBackground = dynamic(() => import("@/components/UniverseBackground").then((m) => m.UniverseBackground), { ssr: false });
import { BirthForm } from "@/components/BirthForm";

import { Front } from "@/components/screens/Front";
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
const KundliScreen = dynamic(() => import("@/components/screens/KundliScreen").then((m) => m.KundliScreen));
const DeepDive = dynamic(() => import("@/components/screens/DeepDive").then((m) => m.DeepDive));
const Match = dynamic(() => import("@/components/screens/Match").then((m) => m.Match));
import { Banner, Spinner } from "@/components/ui";
import { ServiceWorker } from "@/components/ServiceWorker";

type Step = "front" | "landing" | "birth" | "systems" | "result" | "chart" | "learn" | "today" | "kundli" | "match" | "deepdive";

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
  const [step, setStep] = useState<Step>("front");
  const [todayPeriod, setTodayPeriod] = useState<"Daily" | "Weekly" | "Monthly" | "Yearly">("Daily");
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
    document.documentElement.style.setProperty("color-scheme", next);
  }, []);

  const chooseTheme = (next: "light" | "dark") => {
    haptic("light");
    setTheme(next);
    document.documentElement.dataset.theme = next;
    document.documentElement.dataset.scheme = next;
    document.documentElement.style.setProperty("color-scheme", next);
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

  // First open: the app asks for the birth details before it shows anything
  // else, because nothing on the landing page is real without them. It never
  // writes a profile by itself: the person has to submit the form.
  useEffect(() => {
    if (app.hydrated && !app.profile && step === "front") setStep("birth");
  }, [app.hydrated, app.profile, step]);

  useEffect(() => {
    if (view === "splash" || view === "landing" || view === "front") hideBackButton();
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
    setStep(topic ? "systems" : "front");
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
        <div className="prerender-frame">
          <div className="app-shell">
            <div className="screen px-6">
              <h1 id="pf-headline" className="serif t-headline leading-[1.15]" />
              <p id="pf-summary" className="t-body mt-2 text-[var(--text-soft)]" />
              <div className="period-row mt-6">
                {["Daily", "Weekly", "Monthly", "Yearly"].map((label, i) => (
                  <span key={label} className="period-box" data-on={i === 0}>{label}</span>
                ))}
              </div>
              <div id="pf-questions" className="qbox-list mt-5">
                {Array.from({ length: 7 }).map((_, i) => (
                  <div key={i} className="qbox-item">
                    <div className="qbox">
                      <span className="qbox-question" />
                      <span className="qbox-verdict" />
                    </div>
                  </div>
                ))}
              </div>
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
                    <span className={`nav-disc${key === "readings" ? " nav-disc-lg" : ""}`}>
                      <Icon className={key === "readings" ? "h-6 w-6" : "h-5 w-5"} strokeWidth={1.6} />
                    </span>
                    <span className="nav-label">{label}</span>
                  </span>
                ))}
              </div>
            </nav>
          </div>
        </div>
        {/* The stored reading is painted into the frame as the markup is parsed,
            so the first thing on screen is today's answer rather than a
            skeleton. The key carries the birth details, so a changed chart can
            never show the previous one's reading. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{
var p=JSON.parse(localStorage.getItem("astroverse.profile.v1")||"null");if(!p||!p.place)return;
var today=new Date().toISOString().slice(0,10);
var key=[today,p.date||"",p.time||"",Number(p.place.latitude).toFixed(4),Number(p.place.longitude).toFixed(4)].join("|");
var c=JSON.parse(localStorage.getItem("astroverse.day.v1")||"null");if(!c||c.key!==key)return;
var d0=c.data||{};var t=d0.today||{};var ds=d0.decisions||[];
var h=document.getElementById("pf-headline");if(h&&t.headline)h.textContent=t.headline;
var s=document.getElementById("pf-summary");if(s&&t.summary)s.textContent=t.summary;
var list=document.getElementById("pf-questions");
if(list&&ds.length){for(var i=0;i<list.children.length;i++){var row=list.children[i],d=ds[i];if(!d)continue;
var q=row.querySelector(".qbox-question"),v=row.querySelector(".qbox-verdict");
if(q)q.textContent=d.question;if(v)v.textContent=d.verdict;}}
}catch(e){}})();`,
          }}
        />
      </>
    );
  }

  return (
    <div className="relative">
      <UniverseBackground />
      <div className="app-shell relative z-10">
        <div className="px-6 pt-[calc(var(--safe-top)+8px)]" aria-hidden />

        {view === "front" ? (
          <Front
            birth={birthPayload}
            onPickQuestion={() => setStep("today")}
            onOpenPeriod={(period) => {
              setTodayPeriod(period);
              setStep("today");
            }}
            onSetup={() => setStep("birth")}
          />
        ) : null}

        {view === "landing" ? <Landing onPick={pickTopic} /> : null}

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
            hasName={Boolean(app.profile?.name)}
            onEditBirth={() => setStep("birth")}
            onOpen={(system) => void openSystem(system)}
            onDeepDive={() => setStep("deepdive")}
          />
        ) : null}

        {view === "result" ? (
          <div className="screen px-6">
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
              </div>
            )}
          </div>
        ) : null}

        {view === "chart" ? <ChartScreen onSetup={() => setStep("birth")} /> : null}

        {view === "today" ? <Today birth={birthPayload} period={todayPeriod} onKundli={() => setStep("kundli")} /> : null}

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

      <ServiceWorker />
      {view === "birth" && !app.profile ? null : (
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
      )}

      {sheetOpen ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/35" onClick={() => setSheetOpen(false)}>
          <div
            className="w-full max-w-[460px] rounded-t-[26px] border-t border-[var(--border)] bg-[var(--surface)] px-6 pb-[calc(var(--safe-bottom)+18px)] pt-3"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border)]" />
            <div className="mb-3 flex items-center justify-between">
              <h2 className="serif t-title">Your details</h2>
              <button type="button" aria-label="Close" onClick={() => setSheetOpen(false)}>
                <X className="h-5 w-5 text-[var(--muted)]" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
              <span className="t-meta font-semibold text-[var(--text)]">Reading theme</span>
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
