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
    const wa = (window as unknown as { Telegram?: { WebApp?: {
      ready: () => void;
      expand: () => void;
      initData?: string;
      initDataUnsafe?: { user?: { first_name?: string } };
    } } }).Telegram?.WebApp;

    if (wa) {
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
    }
  }, []);

  return (
    <TelegramContext.Provider value={state}>
      {children}
    </TelegramContext.Provider>
  );
}
