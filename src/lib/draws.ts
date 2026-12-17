/**
 * The draws that have to stick.
 *
 * Tarot, Runes, I Ching and the Celtic cross are random draws. If the screen redraws
 * them every time it opens, the reading a person is looking at changes under them, and
 * the consensus count at the top of the comparison screen moves with it. That is worse
 * than useless in an app whose claim is a considered reading.
 *
 * So a draw is made once per question and kept: the seed that produced it is stored on
 * the device with the date it was drawn, and the same seed always reproduces the same
 * cards. The draw only changes when the person asks for another one.
 */

export type DrawKind = "tarot" | "runes" | "iching" | "celtic" | "yesno";

const KEY = "astroverse.draws.v1";

export interface StoredDraw {
  seed: number;
  /** ISO date the draw was made, so a reading can say how old its cards are. */
  at: string;
}

type Store = Record<string, Partial<Record<DrawKind, StoredDraw>>>;

function readStore(): Store {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Store) : {};
  } catch {
    return {};
  }
}

function writeStore(store: Store): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    // A full or blocked store must not break the reading: the draw still renders for
    // this visit, it just cannot be remembered.
  }
}

/** A small, well-spread generator, so one stored number reproduces one draw exactly. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function newSeed(): number {
  const cryptoObj = typeof crypto !== "undefined" ? crypto : null;
  if (cryptoObj && typeof cryptoObj.getRandomValues === "function") {
    const buffer = new Uint32Array(1);
    cryptoObj.getRandomValues(buffer);
    return buffer[0] >>> 0;
  }
  return Math.floor(Math.random() * 0xffffffff) >>> 0;
}

/** The seed this question's draw was made with, making one and keeping it the first time. */
export function drawSeed(topicId: string, kind: DrawKind, now: Date = new Date()): number {
  const store = readStore();
  const existing = store[topicId]?.[kind];
  if (existing && Number.isFinite(existing.seed)) return existing.seed;
  const seed = newSeed();
  store[topicId] = { ...(store[topicId] ?? {}), [kind]: { seed, at: now.toISOString() } };
  writeStore(store);
  return seed;
}

/** When this question's draw was made, for a reading that wants to say so. */
export function drawMadeAt(topicId: string, kind: DrawKind): string | null {
  return readStore()[topicId]?.[kind]?.at ?? null;
}

/** A deliberate redraw: forget the stored draw so the next read makes a new one. */
export function clearDraw(topicId: string, kind: DrawKind): void {
  const store = readStore();
  if (!store[topicId]?.[kind]) return;
  delete store[topicId][kind];
  writeStore(store);
}

/** Which kind of draw a system makes, or null when it makes none. */
export function drawKindOf(system: string): DrawKind | null {
  if (system === "tarot") return "tarot";
  if (system === "runes") return "runes";
  if (system === "iching") return "iching";
  if (system === "celtic") return "celtic";
  if (system === "yesno") return "yesno";
  return null;
}
