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
  /** "android", "ios", "tdesktop", "web", "unknown" in a plain browser. */
  platform?: string;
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
  /** Opens a payment invoice. The callback reports "paid", "cancelled", "failed" or "pending". */
  openInvoice?: (url: string, callback?: (status: string) => void) => void;
  /** Asks the client for the whole window. Desktop clients that support it hand the mini
   *  app the full pane instead of a narrow column; older clients simply do not have it. */
  requestFullscreen?: () => void;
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

function applyTheme() {
  if (typeof document === "undefined") return;
  // AstroVerse has one palette, the dark bronze one, and it does not follow the
  // client's theme: a light Telegram client would otherwise recolour every card
  // and break the contrast this design depends on. The client chrome is told to
  // match instead, below. Layout, safe areas and haptics still follow Telegram.
  // The reading theme decides the scheme; paper is the default.
  document.documentElement.dataset.scheme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  const root = document.documentElement;
  root.style.removeProperty("--bg");
  root.style.removeProperty("--surface");
  root.style.removeProperty("--surface-2");
  root.style.removeProperty("--text");
  root.style.removeProperty("--text-soft");
  root.style.removeProperty("--muted");
  root.style.removeProperty("--border");
  root.style.removeProperty("--accent");
  root.style.removeProperty("--on-accent");
  root.style.removeProperty("--danger");
  root.style.removeProperty("--bg-grad");
}

const CHROME_BG = "#f5efe6";
const CHROME_BG_DARK = "#1f1712";

/** Tell the Telegram client what colour its header and backdrop should be, so
 *  the frame around the mini app matches the app instead of the client theme. */
function applyChrome(app: WebApp | null) {
  try {
    const ground = document.documentElement.dataset.theme === "dark" ? CHROME_BG_DARK : CHROME_BG;
    app?.setHeaderColor?.(ground);
    app?.setBackgroundColor?.(ground);
  } catch {
    // Older clients do not expose these; the CSS ground still covers the app.
  }
  if (typeof document !== "undefined") {
    document.documentElement.style.setProperty(
      "color-scheme",
      document.documentElement.dataset.theme === "dark" ? "dark" : "light",
    );
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", CHROME_BG);
  }
}

/**
 * Telegram fires `viewportChanged` while the page scrolls, as its own chrome collapses. Writing a
 * custom property on every one of those events is a layout write during the scroll, and a write
 * that changes a value the header is sized from is a scroll the app is fighting. So: only the
 * stable height is used, and a value is written only when it actually differs.
 */
function applyViewport(app: WebApp | null) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const write = (name: string, value: string) => {
    if (root.style.getPropertyValue(name) === value) return;
    root.style.setProperty(name, value);
  };
  const height = app?.viewportStableHeight;
  if (height && height > 200) write("--app-height", `${height}px`);
  const top = app?.contentSafeAreaInset?.top ?? app?.safeAreaInset?.top ?? 0;
  const bottom = app?.contentSafeAreaInset?.bottom ?? app?.safeAreaInset?.bottom ?? 0;
  if (top) write("--safe-top", `${top}px`);
  if (bottom) write("--safe-bottom", `${bottom}px`);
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

/** Every Telegram WebApp call goes through here: on iOS a rejected value can
 *  throw, and an exception during mount leaves the whole app blank. */
function safeCall(fn: () => void) {
  try {
    fn();
  } catch {
    // A client that rejects this call must not take the app down with it.
  }
}

export function initTelegram() {
  if (initialised || typeof window === "undefined") return;
  initialised = true;

  const app = getWebApp();
  wa = app;
  emit({
    ...snapshot,
    available: Boolean(app),
    scheme: "light",
    user: app?.initDataUnsafe?.user ?? null,
    todayIso: new Date().toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long",
    }),
  });

  applyTheme();
  applyChrome(app);
  applyViewport(app);

  if (app) {
    const ground = document.documentElement.dataset.theme === "dark" ? CHROME_BG_DARK : CHROME_BG;
    safeCall(() => app.ready());
    safeCall(() => app.expand());
    safeCall(() => app.setHeaderColor?.(ground));
    safeCall(() => app.setBackgroundColor?.(ground));
    safeCall(() => app.disableVerticalSwipes?.());
    // On a desktop client the mini app opens in a pane, not the window. Ask for the whole
    // of it where the client has the call, and carry on where it does not: this is an
    // improvement, never a requirement.
    safeCall(() => app.requestFullscreen?.());
    safeCall(() => app.onEvent?.("themeChanged", () => applyTheme()));
    safeCall(() => app.onEvent?.("viewportChanged", () => applyViewport(app)));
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

export function haptic(style: "light" | "medium" | "success" | "warning" | "selectionChanged" = "light") {
  const fb = wa?.HapticFeedback;
  if (!fb) return;
  if (style === "success" || style === "warning") fb.notificationOccurred(style);
  else if (style === "selectionChanged") fb.selectionChanged?.();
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

/** The signed blob that proves who is using the mini app, or null outside the client. */
export function telegramInitData(): string | null {
  const app = wa ?? getWebApp();
  return app?.initData && app.initData.length > 0 ? app.initData : null;
}

/** Telegram's own payment sheet. A client too old to have it is told so through the same
 *  callback the sheet would have used. */
export function openInvoiceLink(url: string, callback: (status: string) => void) {
  const app = wa ?? getWebApp();
  if (!app?.openInvoice) {
    callback("unsupported");
    return;
  }
  safeCall(() => app.openInvoice?.(url, callback));
}

export function isInTelegram(): boolean {
  // The client object can be there without initTelegram having been called, which is how
  // the app runs: ask the window when the cached handle is empty.
  return Boolean(wa ?? getWebApp());
}

/**
 * Whether this really is the Telegram client, rather than a browser that happens to have
 * loaded telegram-web-app.js. That script defines window.Telegram.WebApp everywhere and its
 * BackButton is a no-op outside the client, so the object existing proves nothing: a browser
 * was left with no way back off a screen whose own back control had been hidden. The client
 * itself sets initData, and reports a platform; a plain browser reports "unknown" and no data.
 */
export function isTelegramClient(): boolean {
  const app = wa ?? getWebApp();
  if (!app) return false;
  if (app.initData && app.initData.length > 0) return true;
  const platform = (app.platform || "").toLowerCase();
  return platform !== "" && platform !== "unknown";
}
