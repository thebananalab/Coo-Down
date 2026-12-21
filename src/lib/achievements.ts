import { dailyStreak, isDailyId } from "./daily";
import type { Progress } from "./progress";
import { SETS, WORLDS } from "./sets";

const KEY = "pigeon-game:achievements";

export type RunInfo = { stars: 1 | 2 | 3; seconds: number; maxCombo: number; perfect: boolean };

export type Achievement = {
  id: string;
  /** Called after each finished run, with the updated progress. */
  check: (ctx: { progress: Progress; run: RunInfo }) => boolean;
};

export function totalStars(progress: Progress): number {
  return Object.entries(progress).reduce((n, [id, r]) => (isDailyId(id) ? n : n + r.stars), 0);
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first", check: () => true },
  { id: "combo10", check: ({ run }) => run.maxCombo >= 10 },
  { id: "perfect", check: ({ run }) => run.perfect && run.stars === 3 },
  {
    id: "world",
    check: ({ progress }) =>
      WORLDS.some((w) => SETS.filter((s) => s.world === w).every((s) => s.id in progress)),
  },
  { id: "stars", check: ({ progress }) => totalStars(progress) >= 20 },
  { id: "streak3", check: ({ progress }) => dailyStreak(progress) >= 3 },
];

export function loadUnlocked(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

/** Returns the ids unlocked by this run (already saved). */
export function evaluateAchievements(progress: Progress, run: RunInfo): string[] {
  const have = new Set(loadUnlocked());
  const fresh = ACHIEVEMENTS.filter((a) => !have.has(a.id) && a.check({ progress, run })).map((a) => a.id);
  if (fresh.length) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify([...have, ...fresh]));
    } catch {
      // ignore
    }
  }
  return fresh;
}

export function resetAchievements() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
