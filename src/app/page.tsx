"use client";

import React, { useEffect, useState } from "react";
import { Compass, Heart, Layers, MessageCircle, Settings, Sparkles, X } from "lucide-react";
import { useApp, useTelegramState } from "@/lib/hooks";
import {
  hydrate,
  resetProfile,
  saveProfile,
  calculateChart,
  placeLabelFor,
  updateSystem,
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
import { BirthForm } from "@/components/BirthForm";
import { Today, type TabId } from "@/components/screens/Today";
import { ChartScreen } from "@/components/screens/ChartScreen";
import { TarotScreen } from "@/components/screens/TarotScreen";
import { MatchScreen } from "@/components/screens/MatchScreen";
import { AskScreen } from "@/components/screens/AskScreen";

const TABS: Array<{ id: TabId; label: string; Icon: typeof Compass }> = [
  { id: "today", label: "Today", Icon: Sparkles },
  { id: "chart", label: "Chart", Icon: Compass },
  { id: "tarot", label: "Tarot", Icon: Layers },
  { id: "match", label: "Match", Icon: Heart },
  { id: "ask", label: "Ask", Icon: MessageCircle },
];

function Splash() {
  return (
    <div className="app-shell items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="relative flex h-24 w-24 items-center justify-center">
          <div className="orbit absolute inset-0 rounded-full border border-dashed border-[var(--border)]" />
          <div className="h-14 w-14 rounded-full bg-[var(--surface-2)]" />
        </div>
        <p className="eyebrow">AstroVerse</p>
      </div>
    </div>
  );
}

export default function Page() {
  const app = useApp();
  const tg = useTelegramState();
  const [step, setStep] = useState<"welcome" | "setup" | "app">("welcome");
  const [tab, setTab] = useState<TabId>("today");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [formDirty, setFormDirty] = useState(false);

  useEffect(() => {
    initTelegram();
    hydrate();
  }, []);

  const editingExisting = Boolean(app.profile) && step === "setup";
  const view: "splash" | "welcome" | "setup" | "app" = !app.hydrated
    ? "splash"
    : step === "setup"
      ? "setup"
      : app.profile
        ? "app"
        : "welcome";

  useEffect(() => {
    if (view === "app" && tab !== "today") {
      showBackButton(() => {
        haptic("light");
        setTab("today");
      });
    } else if (view === "setup" && app.profile) {
      showBackButton(() => {
        haptic("light");
        setStep("app");
      });
    } else {
      hideBackButton();
    }
    setClosingConfirmation(view === "setup" && formDirty);
  }, [view, tab, app.profile, formDirty]);

  function goSetup() {
    haptic("medium");
    setStep("setup");
    setSheetOpen(false);
  }

  function handleSave(profile: BirthProfile) {
    haptic("success");
    saveProfile(profile);
    setStep("app");
    setTab("today");
    setFormDirty(false);
  }

  if (view === "splash") return <Splash />;

  if (view === "welcome") {
    return (
      <div className="app-shell px-6">
        <div className="screen flex flex-col justify-between">
          <div className="flex items-center justify-between pt-2">
            <span className="eyebrow">AstroVerse</span>
            <span className="eyebrow">{tg.todayIso || "Today"}</span>
          </div>

          <div className="flex flex-col items-center py-10 text-center">
            <div className="relative mb-8 flex h-40 w-40 items-center justify-center">
              <div className="orbit absolute inset-0 rounded-full border border-dashed border-[var(--border)]" />
              <div className="absolute inset-6 rounded-full bg-[var(--surface-2)]" />
              <div className="relative h-20 w-20 rounded-full bg-[linear-gradient(160deg,var(--accent-soft),var(--surface))] shadow-[0_20px_60px_-30px_var(--accent)]" />
            </div>
            <h1 className="serif text-[36px] leading-[1.1]">The sky has a story for you.</h1>
            <p className="mt-3 max-w-[300px] text-[14px] leading-relaxed text-[var(--muted)]">
              Your chart, today&apos;s transits, tarot and one place to ask questions about it.
            </p>
          </div>

          <div className="space-y-3 pb-2">
            <button type="button" className="btn btn-primary" onClick={goSetup}>
              Set up my chart
            </button>
            <p className="text-center text-[11.5px] leading-relaxed text-[var(--muted)]">
              Date, time and place. About twenty seconds, and it stays on this device.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (view === "setup") {
    return (
      <div className="app-shell px-5">
        <div className="screen">
          <header className="mb-5">
            <p className="eyebrow">{editingExisting ? "Edit" : "The beginning"}</p>
            <h1 className="serif mt-1 text-[30px] leading-tight">
              {editingExisting ? "Your birth details" : "It starts with your birth."}
            </h1>
            <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
              The time and place decide your Ascendant and houses, which is where most of the reading comes from.
            </p>
          </header>

          <BirthForm
            submitLabel={editingExisting ? "Save and recalculate" : "See my chart"}
            busy={app.chartStatus === "loading"}
            initial={app.profile ?? undefined}
            onDirtyChange={setFormDirty}
            onSubmit={handleSave}
          />

          {editingExisting ? (
            <button
              type="button"
              className="btn btn-quiet mt-2"
              onClick={() => {
                setStep("app");
                setFormDirty(false);
              }}
            >
              Cancel
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <div className="flex items-center justify-between px-5 pt-[calc(var(--safe-top)+10px)] pb-1">
        <button
          type="button"
          className="serif text-[17px] tracking-tight"
          onClick={() => {
            haptic("light");
            setTab("today");
          }}
        >
          AstroVerse
        </button>
        <button
          type="button"
          aria-label="Settings"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]"
          onClick={() => {
            haptic("light");
            setSheetOpen(true);
          }}
        >
          <Settings className="h-4 w-4" strokeWidth={1.7} />
        </button>
      </div>

      {tab === "today" ? <Today onNavigate={setTab} onSetup={goSetup} /> : null}
      {tab === "chart" ? <ChartScreen onSetup={goSetup} /> : null}
      {tab === "tarot" ? <TarotScreen /> : null}
      {tab === "match" ? <MatchScreen onSetup={goSetup} /> : null}
      {tab === "ask" ? <AskScreen onSetup={goSetup} /> : null}

      <nav className="tabbar">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            className={`tab ${tab === id ? "tab-active" : ""}`}
            aria-current={tab === id}
            onClick={() => {
              haptic("light");
              setTab(id);
            }}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={tab === id ? 2.1 : 1.7} />
            {label}
          </button>
        ))}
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

            {app.profile ? (
              <div className="card-flat mb-3 space-y-1.5 p-3.5 text-[12.5px] text-[var(--text-soft)]">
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
                    {app.resolved.timeZone ? ` · ${app.resolved.timeZone}` : ""}
                  </p>
                ) : null}
                <p className="text-[var(--muted)]">
                  {app.profile.system === "vedic" ? "Vedic (sidereal)" : "Western (tropical)"} ·{" "}
                  {app.chart?.ascendantSign ? `${app.chart.ascendantSign} rising` : "no rising sign"}
                </p>
              </div>
            ) : null}

            <div className="space-y-2">
              <button type="button" className="btn btn-secondary" onClick={goSetup}>
                {app.profile ? "Edit birth details" : "Add birth details"}
              </button>
              {app.profile ? (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      updateSystem(app.profile?.system === "vedic" ? "western" : "vedic");
                      haptic("light");
                    }}
                  >
                    Switch to {app.profile.system === "vedic" ? "Western" : "Vedic"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      void calculateChart();
                      haptic("light");
                    }}
                  >
                    Recalculate my chart
                  </button>
                  <button
                    type="button"
                    className="btn btn-quiet"
                    onClick={() => {
                      resetProfile();
                      setSheetOpen(false);
                      setStep("welcome");
                      setTab("today");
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
              {tg.auth === "unconfigured"
                ? "Telegram sign-in is not configured on this deployment, so the app runs without an account."
                : tg.auth === "error"
                  ? tg.authMessage ?? "Telegram sign-in failed."
                  : "Birth details stay on this device. Nothing is stored on a server."}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
