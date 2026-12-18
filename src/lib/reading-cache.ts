"use client";

/** A small on-device cache for the answers the server has already given.
 *
 *  Every reading, kundli and match on this app is computed on the server, so the only thing
 *  a second visit has to wait for is the round trip. Keeping the answer here means a method
 *  pill or a tab opened before opens from memory, and the round trip happens again only when
 *  the day it belongs to has turned over.
 *
 *  Two rules keep it honest: an entry expires at the next local midnight (a reading is built
 *  from today's transits, so yesterday's answer is not today's), and nothing here is allowed
 *  to throw. A blocked or full store just means the next visit asks the server again.
 */

const PREFIX = "astroverse.answer.v1.";
const INDEX_KEY = "astroverse.answer.index.v1";
/** Roughly 60 answers or 2.5 MB, whichever comes first. A reading is a few kilobytes. */
const MAX_ENTRIES = 60;
const MAX_CHARS = 2_500_000;

type Entry<T> = { v: T; t: number };

const memory = new Map<string, Entry<unknown>>();

/**
 * Whose answers these are.
 *
 * A reading is cached under the profile, the question and the method - not under the person
 * who asked. On one browser that is a leak: the next Telegram account to open the app can
 * read what the last one cached, including a paid reading. Every key carries the account it
 * was written for, and a change of account drops everything the previous one left.
 */
let owner: string | null = null;

/** Who the store was last written for, kept on the device: a reload clears this module's
 *  memory but not the device, so the account that wrote the entries has to survive a reload
 *  for the next account to be told the store is not theirs. */
const OWNER_KEY = "astroverse.cache.owner.v1";

export function setCacheOwner(id: string | number | null): void {
  const next = id === null || id === "" ? "anon" : String(id);
  if (owner === next) return;
  let previous = owner;
  if (previous === null && typeof window !== "undefined") {
    try {
      previous = window.localStorage.getItem(OWNER_KEY);
    } catch {
      previous = null;
    }
  }
  if (previous && previous !== next) clearCache();
  owner = next;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(OWNER_KEY, next);
  } catch {
    // A blocked store just means the next account is told nothing; the keys still differ.
  }
}

/** The account the on-device answers belong to, or "anon" when none is proven. */
export function getCacheOwner(): string {
  return owner ?? "anon";
}

/** Drop every cached answer, on the device and in memory. */
export function clearCache(): void {
  memory.clear();
  if (typeof window === "undefined") return;
  for (const key of readIndex()) drop(key);
  try {
    window.localStorage.removeItem(INDEX_KEY);
  } catch {
    // A blocked store has nothing to clear.
  }
}

/** A stable, short key: the same account, profile, question and method always hash the same. */
export function cacheKey(parts: unknown[]): string {
  const text = JSON.stringify([owner ?? "anon", ...parts]);
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  return PREFIX + (hash >>> 0).toString(36) + "." + text.length.toString(36);
}

/** Midnight tonight, local time: the moment today's answer stops being today's answer. */
export function endOfDay(now: Date = new Date()): number {
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  return end.getTime();
}

function readIndex(): string[] {
  try {
    const raw = window.localStorage.getItem(INDEX_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((k): k is string => typeof k === "string") : [];
  } catch {
    return [];
  }
}

function writeIndex(keys: string[]) {
  try {
    window.localStorage.setItem(INDEX_KEY, JSON.stringify(keys.slice(-MAX_ENTRIES)));
  } catch {
    // The index is an optimisation; losing it only costs a stale entry that never gets read.
  }
}

function drop(key: string) {
  memory.delete(key);
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Nothing to do: the entry is already unreachable through the index.
  }
}

/** Evict the oldest half. Called only when the store refused a write. */
function prune(keys: string[]) {
  const doomed = keys.slice(0, Math.ceil(keys.length / 2));
  for (const key of doomed) drop(key);
  return keys.slice(doomed.length);
}

export function readCached<T>(key: string): T | null {
  const held = memory.get(key);
  if (held) {
    if (held.t > Date.now()) return held.v as T;
    drop(key);
    return null;
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const entry = JSON.parse(raw) as Entry<T>;
    if (!entry || typeof entry.t !== "number") return null;
    if (entry.t <= Date.now()) {
      drop(key);
      return null;
    }
    memory.set(key, entry as Entry<unknown>);
    return entry.v;
  } catch {
    return null;
  }
}

export function writeCached<T>(key: string, value: T, expiresAt: number = endOfDay()): void {
  const entry: Entry<T> = { v: value, t: expiresAt };
  memory.set(key, entry as Entry<unknown>);
  if (typeof window === "undefined") return;
  let keys = readIndex();
  try {
    const raw = JSON.stringify(entry);
    if (raw.length > MAX_CHARS) return;
    window.localStorage.setItem(key, raw);
    if (!keys.includes(key)) keys = [...keys, key];
    writeIndex(keys);
  } catch {
    // Full or blocked: make room once and try once more, then let it go.
    keys = prune(keys);
    try {
      window.localStorage.setItem(key, JSON.stringify(entry));
      keys = [...keys, key];
      writeIndex(keys);
    } catch {
      writeIndex(keys);
    }
  }
}
