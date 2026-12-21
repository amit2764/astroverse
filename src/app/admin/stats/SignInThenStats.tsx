"use client";

import { useEffect, useState } from "react";
import type { AdminStats } from "@/lib/admin/stats";
import { StatsSources, StatsTable, UsageBreakdown } from "./StatsTable";

/**
 * Inside Telegram the app signs in after the first paint, so the server render here has no
 * session yet. This waits for the sign-in the app is already doing, then asks the same
 * admin-only route for the numbers. Anyone who is not the owner gets nothing at all.
 */
export default function SignInThenStats() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [state, setState] = useState<"waiting" | "denied" | "error">("waiting");

  useEffect(() => {
    let cancelled = false;
    let tries = 0;

    const ask = async () => {
      tries += 1;
      try {
        const res = await fetch("/api/admin/overview", { cache: "no-store" });
        if (res.ok) {
          const body = (await res.json()) as { stats?: AdminStats };
          if (!cancelled && body.stats) {
            setStats(body.stats);
            return;
          }
        }
        if (res.status === 403 && tries < 12) {
          setTimeout(ask, 700);
          return;
        }
        if (!cancelled) setState(res.status === 403 ? "denied" : "error");
      } catch {
        if (!cancelled) setState("error");
      }
    };

    ask();
    return () => {
      cancelled = true;
    };
  }, []);

  if (stats) {
    return (
      <div className="app-shell">
        <div className="screen px-6 pb-16 pt-6">
          <h1 className="serif t-headline leading-[1.15]">Owner numbers</h1>
          <StatsTable stats={stats} />
          <UsageBreakdown stats={stats} />
          <StatsSources stats={stats} />
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <div className="screen px-6 pb-16 pt-6">
        <h1 className="serif t-headline leading-[1.15]">Owner numbers</h1>
        <p className="mt-4 t-body leading-[1.62] text-[var(--text-soft)]">
          {state === "denied"
            ? "This screen is for the app's owner. Open it from the bot on the owner's own Telegram account."
            : state === "error"
              ? "The numbers could not be read just now. Open this again in a moment."
              : "Signing you in..."}
        </p>
      </div>
    </div>
  );
}
