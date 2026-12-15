/**
 * Telegram Mini App bridge.
 *
 * Kept as a tiny external store so React can subscribe with useSyncExternalStore
 * instead of setting state inside an effect. Everything here is a no-op outside
 * Telegram, so the same build works in a normal browser tab.
 */

export interface TelegramUser {
  id?: number;
  first_name?: string;
  last_name?: string;
  username?: string;
}

export interface TelegramSnapshot {
  available: boolean;
  scheme: "light" | "dark";
  user: TelegramUser | null;
  auth: "idle" | "pending" | "ok" | "error" | "unconfigured";
  authMessage: string | null;
  todayIso: string;
}

interface ThemeParams {
  bg_color?: string;
  secondary_bg_color?: string;
  section_bg_color?: string;
  text_color?: string;
  hint_color?: string;
  subtitle_text_color?: string;
  link_color?: string;
  button_color?: string;
  button_text_color?: string;
  destructive_text_color?: string;
  section_separator_color?: string;
  header_bg_color?: string;
  accent_text_color?: string;
}

interface BackButton {
  isVisible: boolean;
  show: () => void;
  hide: () => void;
  onClick: (cb: () => void) => void;
  offClick: (cb: () => void) => void;
}

interface WebApp {
  initData?: string;
  initDataUnsafe?: { user?: TelegramUser };
  colorScheme?: "light" | "dark";
  themeParams?: ThemeParams;
  viewportStableHeight?: number;
  viewportHeight?: number;
  safeAreaInset?: { top?: number; bottom?: number };
  contentSafeAreaInset?: { top?: number; bottom?: number };
  ready: () => void;
  expand: () => void;
  close: () => void;
  onEvent?: (event: string, cb: () => void) => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  disableVerticalSwipes?: () => void;
  enableClosingConfirmation?: () => void;
  disableClosingConfirmation?: () => void;
  BackButton?: BackButton;
  HapticFeedback?: {
    impactOccurred: (style: "light" | "medium" | "heavy" | "rigid" | "soft") => void;
    notificationOccurred: (type: "error" | "success" | "warning") => void;
    selectionChanged: () => void;
  };
}

const listeners = new Set<() => void>();

export const SERVER_SNAPSHOT: TelegramSnapshot = {
  available: false,
  scheme: "light",
  user: null,
  auth: "idle",
  authMessage: null,
  todayIso: "",
};

let snapshot: TelegramSnapshot = SERVER_SNAPSHOT;
let initialised = false;
let wa: WebApp | null = null;
let currentBackHandler: (() => void) | null = null;

function emit(next: TelegramSnapshot) {
  snapshot = next;
  listeners.forEach((l) => l());
}

function getWebApp(): WebApp | null {
  if (typeof window === "undefined") return null;
  const candidate = (window as unknown as { Telegram?: { WebApp?: WebApp } }).Telegram?.WebApp;
  return candidate ?? null;
}

function applyTheme(app: WebApp | null) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const scheme =
    app?.colorScheme ?? (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  root.dataset.scheme = scheme;

  const t = app?.themeParams ?? {};
  const set = (name: string, value?: string) => {
    if (value) root.style.setProperty(name, value);
  };
  set("--bg", t.bg_color);
  set("--surface", t.secondary_bg_color || t.section_bg_color);
  set("--surface-2", t.section_bg_color);
  set("--text", t.text_color);
  set("--text-soft", t.subtitle_text_color || t.text_color);
  set("--muted", t.hint_color);
  set("--border", t.section_separator_color);
  set("--accent", t.button_color || t.link_color);
  set("--on-accent", t.button_text_color);
  set("--danger", t.destructive_text_color);

  if (t.bg_color) root.style.setProperty("--bg-grad", "none");
}

function applyViewport(app: WebApp | null) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const height = app?.viewportStableHeight ?? app?.viewportHeight;
  if (height && height > 200) root.style.setProperty("--app-height", `${height}px`);
  const top = app?.contentSafeAreaInset?.top ?? app?.safeAreaInset?.top ?? 0;
  const bottom = app?.contentSafeAreaInset?.bottom ?? app?.safeAreaInset?.bottom ?? 0;
  if (top) root.style.setProperty("--safe-top", `${top}px`);
  if (bottom) root.style.setProperty("--safe-bottom", `${bottom}px`);
}

async function authenticate(app: WebApp) {
  if (!app.initData) {
    emit({ ...snapshot, auth: "idle" });
    return;
  }
  emit({ ...snapshot, auth: "pending" });
  try {
    const res = await fetch("/api/auth/telegram", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initData: app.initData }),
    });
    if (res.ok) {
      emit({ ...snapshot, auth: "ok", authMessage: null });
      return;
    }
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    emit({
      ...snapshot,
      auth: res.status === 503 ? "unconfigured" : "error",
      authMessage: body.error ?? `Sign-in failed (${res.status})`,
    });
  } catch {
    emit({ ...snapshot, auth: "error", authMessage: "Could not reach the sign-in endpoint." });
  }
}

export function initTelegram() {
  if (initialised || typeof window === "undefined") return;
  initialised = true;

  const app = getWebApp();
  wa = app;
  const scheme: "light" | "dark" =
    app?.colorScheme ?? (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light");

  emit({
    ...snapshot,
    available: Boolean(app),
    scheme,
    user: app?.initDataUnsafe?.user ?? null,
    todayIso: new Date().toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long",
    }),
  });

  applyTheme(app);
  applyViewport(app);

  if (app) {
    app.ready();
    app.expand();
    app.setHeaderColor?.("secondary_bg_color");
    app.setBackgroundColor?.("bg_color");
    app.disableVerticalSwipes?.();
    app.onEvent?.("themeChanged", () => {
      applyTheme(app);
      emit({ ...snapshot, scheme: (app.colorScheme ?? "light") as "light" | "dark" });
    });
    app.onEvent?.("viewportChanged", () => applyViewport(app));
    void authenticate(app);
  }
}

export function subscribeTelegram(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function getTelegramSnapshot(): TelegramSnapshot {
  return snapshot;
}

export function haptic(style: "light" | "medium" | "success" | "warning" = "light") {
  const fb = wa?.HapticFeedback;
  if (!fb) return;
  if (style === "success" || style === "warning") fb.notificationOccurred(style);
  else fb.impactOccurred(style);
}

export function showBackButton(handler: () => void) {
  const button = wa?.BackButton;
  if (!button) return;
  if (currentBackHandler) button.offClick(currentBackHandler);
  currentBackHandler = handler;
  button.onClick(handler);
  if (!button.isVisible) button.show();
}

export function hideBackButton() {
  const button = wa?.BackButton;
  if (!button) return;
  if (currentBackHandler) {
    button.offClick(currentBackHandler);
    currentBackHandler = null;
  }
  if (button.isVisible) button.hide();
}

export function setClosingConfirmation(enabled: boolean) {
  if (enabled) wa?.enableClosingConfirmation?.();
  else wa?.disableClosingConfirmation?.();
}

export function closeMiniApp() {
  wa?.close();
}

export function isInTelegram(): boolean {
  return Boolean(wa);
}
