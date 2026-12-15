"use client";

import { useSyncExternalStore } from "react";
import { getAppSnapshot, SERVER_SNAPSHOT, subscribeApp } from "@/lib/store";
import { getTelegramSnapshot, SERVER_SNAPSHOT as TG_SERVER, subscribeTelegram } from "@/lib/telegram";

export function useApp() {
  return useSyncExternalStore(subscribeApp, getAppSnapshot, () => SERVER_SNAPSHOT);
}

export function useTelegramState() {
  return useSyncExternalStore(subscribeTelegram, getTelegramSnapshot, () => TG_SERVER);
}
