import { rand, hashString } from "./rng";
import { PERCH_PRESETS, WORLDS, type GameSet, type Mix } from "./sets";
import type { Progress } from "./progress";

export const DAILY_PREFIX = "daily-";

/** Local calendar date as YYYY-MM-DD (everyone sees the same challenge on the same day). */
export function dateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function dailyId(date: string): string {
  return `${DAILY_PREFIX}${date}`;
}

export function isDailyId(id: string): boolean {
  return id.startsWith(DAILY_PREFIX);
}

/** Day 1 of the daily challenge; share texts say "#12" like other daily games do. */
const FIRST_DAY = Date.UTC(2026, 11, 21);

export function dailyNumber(date: string): number {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - FIRST_DAY) / 86_400_000) + 1;
}

/** The same date always yields the same level. */
export function makeDaily(date: string): GameSet {
  const seed = hashString(date);
  const world = WORLDS[Math.floor(rand(seed + 1) * WORLDS.length)]!;
  const total = 22 + Math.floor(rand(seed + 2) * 12); // 22..33
  const nervous = Math.floor(total * (0.1 + rand(seed + 3) * 0.2));
  const fat = Math.floor(total * (0.05 + rand(seed + 4) * 0.15));
  const golden = 1 + Math.floor(rand(seed + 5) * 3);
  const decoy = 2 + Math.floor(rand(seed + 6) * 4);
  const normal = total - nervous - fat - golden;
  const mix: Mix = { normal, nervous, fat, golden, decoy };
  return {
    id: dailyId(date),
    world,
    n: 0,
    perches: PERCH_PRESETS[world],
    mix,
    scale: Math.round((0.78 + rand(seed + 7) * 0.14) * 100) / 100,
    seed: seed % 997,
    daily: true,
    tips: ["tip.daily"],
  };
}

function addDays(date: string, delta: number): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return dateKey(new Date(y, m - 1, d + delta));
}

/**
 * Consecutive days with a completed daily challenge, counting back from today.
 * Today not being played yet doesn't break a streak that reached yesterday.
 */
export function dailyStreak(progress: Progress, today: string = dateKey()): number {
  let day = dailyId(today) in progress ? today : addDays(today, -1);
  let n = 0;
  while (dailyId(day) in progress) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}
