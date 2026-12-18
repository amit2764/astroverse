/**
 * The daily loop's state: streak, XP, Seeker Rank and the alignment meter.
 *
 * Everything here is derived from what the person actually did and is kept on the
 * device, the same way the stored draws are. Nothing is bought, nothing is spent, and
 * there is one currency: XP. The numbers are the ones in his brief and are named here
 * once so no screen can invent a second set.
 */

export const XP = {
  /** Opening the sky for the day. */
  dailySky: 10,
  /** Three or more methods read on one question. */
  threeMethods: 20,
  /** A Match read. */
  match: 25,
  /** A seventh consecutive day. */
  sevenDayStreak: 50,
} as const;

export type XpEvent = keyof typeof XP;

export interface ProgressState {
  /** Consecutive days claimed, ending at lastClaimedOn. */
  streak: number;
  /** The local date (YYYY-MM-DD) of the last claim. */
  lastClaimedOn: string | null;
  xp: number;
  /** The days already claimed, newest last, capped at 30. */
  claimedDays: string[];
  /** How many distinct methods have been opened on the current question. */
  methodsOpened: number;
  /** The match pairs already paid today, as "<pair>:<day>", so a second ask for the
   *  same pair on the same day pays nothing. Kept apart from claimedDays, which holds
   *  real dates and is read by the streak and the alignment meter. */
  matchAwards: string[];
}

const KEY = "astroverse.progress.v1";

export const EMPTY: ProgressState = { streak: 0, lastClaimedOn: null, xp: 0, claimedDays: [], methodsOpened: 0, matchAwards: [] };

/** A local calendar day, which is the unit the streak counts in. */
export function dayKey(now: Date): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function previousDay(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - 1);
  return dayKey(date);
}

export function loadProgress(): ProgressState {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      streak: Number(parsed.streak ?? 0),
      lastClaimedOn: parsed.lastClaimedOn ?? null,
      xp: Number(parsed.xp ?? 0),
      claimedDays: Array.isArray(parsed.claimedDays) ? parsed.claimedDays.slice(-30) : [],
      methodsOpened: Number(parsed.methodsOpened ?? 0),
      matchAwards: Array.isArray(parsed.matchAwards) ? parsed.matchAwards.map(String).slice(-60) : [],
    };
  } catch {
    return EMPTY;
  }
}

export function saveProgress(state: ProgressState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // A blocked store must not break the day: the loop still works for this visit.
  }
}

/** Whether today's claim has already been made. */
export function claimedToday(state: ProgressState, now: Date): boolean {
  return state.lastClaimedOn === dayKey(now);
}

export interface ClaimResult {
  state: ProgressState;
  gained: number;
  /** Set when the claim completed a seventh consecutive day. */
  streakBonus: number;
}

/**
 * Claiming the day: the streak continues from yesterday or starts again at one, the
 * daily XP lands once, and the seventh day pays its bonus once. Claiming twice on the
 * same day changes nothing, so a double tap cannot mint XP.
 */
export function claimDay(state: ProgressState, now: Date): ClaimResult {
  const today = dayKey(now);
  if (state.lastClaimedOn === today) return { state, gained: 0, streakBonus: 0 };
  const continues = state.lastClaimedOn === previousDay(today);
  const streak = continues ? state.streak + 1 : 1;
  const streakBonus = streak % 7 === 0 ? XP.sevenDayStreak : 0;
  const gained = XP.dailySky + streakBonus;
  const next: ProgressState = {
    ...state,
    streak,
    lastClaimedOn: today,
    xp: state.xp + gained,
    claimedDays: [...state.claimedDays, today].slice(-30),
  };
  saveProgress(next);
  return { state: next, gained, streakBonus };
}

/** XP for something that is not the daily claim. Paid once per day per kind. A match is
 *  not one of these: it is paid per pair through awardMatchXp, so the pair is the unit. */
export function awardXp(
  state: ProgressState,
  event: Exclude<XpEvent, "dailySky" | "sevenDayStreak" | "match">,
  now: Date
): ProgressState {
  const marker = `${event}:${dayKey(now)}`;
  if (state.claimedDays.includes(marker)) return state;
  const next: ProgressState = {
    ...state,
    xp: state.xp + XP[event],
    claimedDays: [...state.claimedDays, marker].slice(-30),
  };
  saveProgress(next);
  return next;
}

/** A short, stable key for a pair of charts: the same two charts are the same key on
 *  every ask, whichever system was chosen, and two different partners never collide. */
export function pairKey(you: unknown, them: unknown): string {
  const text = `${JSON.stringify(you)}|${JSON.stringify(them)}`;
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) hash = ((hash << 5) + hash + text.charCodeAt(i)) >>> 0;
  return hash.toString(36);
}

/**
 * XP for asking a match: paid the first time a pair is submitted on a day, and never
 * again for that pair that day. The submit is the ask, so a re-render, a tab switch or
 * a back navigation cannot earn it, and asking the same pair again earns nothing.
 */
export function awardMatchXp(state: ProgressState, pair: string, now: Date): ProgressState {
  const marker = `${pair}:${dayKey(now)}`;
  if (state.matchAwards.includes(marker)) return state;
  const next: ProgressState = {
    ...state,
    xp: state.xp + XP.match,
    matchAwards: [...state.matchAwards, marker].slice(-60),
  };
  saveProgress(next);
  return next;
}

/**
 * The alignment meter, out of 100. Three things it can honestly measure from what is
 * stored: how much of the last week was claimed, how long the streak is (capped at the
 * seven days the bonus is built on), and how much XP has been earned (capped at 500).
 */
export function alignmentOf(state: ProgressState, now: Date): number {
  const today = dayKey(now);
  const recent = new Set<string>();
  let cursor = today;
  for (let i = 0; i < 7; i += 1) {
    recent.add(cursor);
    cursor = previousDay(cursor);
  }
  const claimed = state.claimedDays.filter((day) => recent.has(day)).length;
  const weekPart = (claimed / 7) * 35;
  const streakPart = (Math.min(state.streak, 7) / 7) * 35;
  const xpPart = (Math.min(state.xp, 500) / 500) * 30;
  return Math.round(weekPart + streakPart + xpPart);
}

export interface Rank {
  name: string;
  /** XP at which the rank begins. */
  at: number;
}

/** Seeker Rank: the four names his brief gives, at the XP they arrive. */
export const RANKS: Rank[] = [
  { name: "Seeker", at: 0 },
  { name: "Observer", at: 150 },
  { name: "Adept", at: 400 },
  { name: "Guide", at: 900 },
];

export function rankOf(xp: number): { rank: Rank; next: Rank | null; progress: number } {
  let current = RANKS[0];
  for (const rank of RANKS) if (xp >= rank.at) current = rank;
  const next = RANKS.find((rank) => rank.at > xp) ?? null;
  const span = next ? next.at - current.at : 1;
  const progress = next ? Math.min(1, (xp - current.at) / span) : 1;
  return { rank: current, next, progress };
}
