import { beforeEach, describe, expect, it } from "vitest";
import {
  EMPTY,
  RANKS,
  XP,
  alignmentOf,
  awardXp,
  claimDay,
  claimedToday,
  dayKey,
  loadProgress,
  rankOf,
  saveProgress,
} from "@/lib/progress";

const memory = new Map<string, string>();
beforeEach(() => {
  memory.clear();
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => void memory.set(key, value),
    },
  };
});

const at = (iso: string) => new Date(`${iso}T09:00:00`);

describe("the daily loop", () => {
  it("claims once a day and cannot be double-tapped for XP", () => {
    const first = claimDay(EMPTY, at("2026-12-17"));
    expect(first.gained).toBe(XP.dailySky);
    const second = claimDay(first.state, at("2026-12-17"));
    expect(second.gained).toBe(0);
    expect(second.state.xp).toBe(XP.dailySky);
    expect(claimedToday(second.state, at("2026-12-17"))).toBe(true);
  });

  it("carries a streak across consecutive days and restarts it after a gap", () => {
    let state = claimDay(EMPTY, at("2026-12-17")).state;
    state = claimDay(state, at("2026-12-18")).state;
    expect(state.streak).toBe(2);
    state = claimDay(state, at("2026-12-20")).state;
    expect(state.streak).toBe(1);
  });

  it("pays the seven-day bonus once, on the seventh day", () => {
    let state = EMPTY;
    const gains: number[] = [];
    for (let day = 11; day <= 17; day += 1) {
      const result = claimDay(state, at(`2026-12-${day}`));
      state = result.state;
      gains.push(result.gained);
    }
    expect(gains.slice(0, 6)).toEqual(Array(6).fill(XP.dailySky));
    expect(gains[6]).toBe(XP.dailySky + XP.sevenDayStreak);
  });

  it("pays the other three rules once a day each", () => {
    let state = EMPTY;
    state = awardXp(state, "threeMethods", at("2026-12-17"));
    state = awardXp(state, "threeMethods", at("2026-12-17"));
    expect(state.xp).toBe(XP.threeMethods);
    state = awardXp(state, "match", at("2026-12-17"));
    expect(state.xp).toBe(XP.threeMethods + XP.match);
    state = awardXp(state, "threeMethods", at("2026-12-18"));
    expect(state.xp).toBe(XP.threeMethods * 2 + XP.match);
  });

  it("keeps the alignment meter inside 0 and 100 and moves it with the loop", () => {
    expect(alignmentOf(EMPTY, at("2026-12-17"))).toBe(0);
    const state = claimDay(EMPTY, at("2026-12-17")).state;
    const after = alignmentOf(state, at("2026-12-17"));
    expect(after).toBeGreaterThan(0);
    expect(after).toBeLessThanOrEqual(100);
    let full = EMPTY;
    for (let day = 11; day <= 17; day += 1) full = claimDay(full, at(`2026-12-${day}`)).state;
    expect(alignmentOf(full, at("2026-12-17"))).toBeLessThanOrEqual(100);
  });

  it("survives a reload, because it is the device store", () => {
    const state = claimDay(EMPTY, at("2026-12-17")).state;
    saveProgress(state);
    expect(loadProgress().streak).toBe(1);
    expect(loadProgress().xp).toBe(XP.dailySky);
  });

  it("names the four ranks his brief gives", () => {
    expect(RANKS.map((rank) => rank.name)).toEqual(["Seeker", "Observer", "Adept", "Guide"]);
    expect(rankOf(0).rank.name).toBe("Seeker");
    expect(rankOf(160).rank.name).toBe("Observer");
    expect(rankOf(1000).next).toBeNull();
    expect(dayKey(at("2026-12-17"))).toBe("2026-12-17");
  });
});
