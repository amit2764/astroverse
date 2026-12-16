"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

interface TelegramContextValue {
  isTelegram: boolean;
  firstName: string;
}

const TelegramContext = createContext<TelegramContextValue>({
  isTelegram: false,
  firstName: "Explorer",
});

export function useTelegram() {
  return useContext(TelegramContext);
}

export function TelegramProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<TelegramContextValue>({
    isTelegram: false,
    firstName: "Explorer",
  });

  useEffect(() => {
    type WebApp = {
      ready: () => void;
      expand: () => void;
      initData?: string;
      initDataUnsafe?: { user?: { first_name?: string } };
    };
    const read = () => (window as unknown as { Telegram?: { WebApp?: WebApp } }).Telegram?.WebApp;

    // The SDK loads after the first paint, so it may not be here on mount. The
    // app works without it and binds to it the moment it arrives.
    let tries = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const bind = (wa: WebApp) => {
      try {
        wa.ready();
        wa.expand();
      } catch {
        // A client that rejects these calls must not blank the app.
      }
      const firstName = wa.initDataUnsafe?.user?.first_name || "Explorer";
      setState({ isTelegram: true, firstName });

      if (wa.initData) {
        fetch("/api/auth/telegram", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ initData: wa.initData }),
        }).catch(() => {});
      }
    };

    const attempt = () => {
      const wa = read();
      if (wa) {
        bind(wa);
        return;
      }
      tries += 1;
      if (tries < 40) timer = setTimeout(attempt, 150);
    };
    attempt();

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, []);

  return (
    <TelegramContext.Provider value={state}>
      {children}
    </TelegramContext.Provider>
  );
}
