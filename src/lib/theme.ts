"use client";

import { useSyncExternalStore } from "react";

/** Paper and Night.
 *
 *  The theme is one attribute on the document and one small store, not a piece of page state.
 *  It used to live in the page component, so flipping it re-rendered every screen that was
 *  mounted and the tap waited for all of it. Here the attribute is written synchronously (the
 *  new colours paint with the tap) and only the control that shows the choice re-renders.
 */
export type Theme = "light" | "dark";

const KEY = "astroverse.theme.v1";
const listeners = new Set<() => void>();
let current: Theme = "light";

function readStored(): Theme {
  try {
    return window.localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    // Storage can be blocked inside a WebView; the app still has to open.
    return "light";
  }
}

/** Write the choice where the stylesheet reads it. Synchronous on purpose: this is the paint. */
function apply(next: Theme) {
  const root = document.documentElement;
  root.dataset.theme = next;
  root.dataset.scheme = next;
  root.style.setProperty("color-scheme", next);
}

/** Everything that is not the paint: the stored choice and the Telegram chrome. Both can be
 *  slow or missing inside a WebView, so neither is allowed to stand between the tap and the
 *  frame. */
function settle(next: Theme) {
  try {
    window.localStorage.setItem(KEY, next);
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
}

/** Called once on mount, before anything reads the theme. */
export function initTheme(): Theme {
  current = readStored();
  apply(current);
  return current;
}

export function getTheme(): Theme {
  return current;
}

export function subscribeTheme(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function setTheme(next: Theme): void {
  if (next === current) return;
  current = next;
  apply(next);
  listeners.forEach((listener) => listener());
  // The stored write and the bridge call run after the frame the tap asked for.
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => settle(next));
  else settle(next);
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribeTheme, getTheme, () => "light" as Theme);
}
