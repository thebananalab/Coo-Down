import { DAILY_PREFIX, dateKey, isDailyId } from "./daily";
import { getSet } from "./sets";

/** "Beat my time" link: the level a friend played and the time they made. */
export type Challenge = { id: string; seconds: number };

/** Times are shown, shared and compared with one decimal, so what you see is what counts. */
export function roundTime(seconds: number): number {
  return Math.round(seconds * 10) / 10;
}

function validDaily(id: string, now: Date): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(id.slice(DAILY_PREFIX.length));
  if (!m) return false;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (dailyDate(id) !== dateKey(d)) return false; // e.g. 2026-02-31
  // A friend in a time zone ahead of ours may already be on tomorrow's level.
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return d <= tomorrow;
}

function dailyDate(id: string): string {
  return id.slice(DAILY_PREFIX.length);
}

/** Reads `?c=<level>&t=<seconds>`; anything malformed is ignored. */
export function parseChallenge(search: string, now: Date = new Date()): Challenge | null {
  const q = new URLSearchParams(search);
  const id = q.get("c");
  const seconds = Number(q.get("t"));
  if (!id || !Number.isFinite(seconds) || seconds < 0.5 || seconds > 999) return null;
  if (isDailyId(id) ? !validDaily(id, now) : !getSet(id)) return null;
  return { id, seconds: roundTime(seconds) };
}

export function challengeUrl(base: string, c: Challenge): string {
  const url = new URL(base);
  url.search = "";
  url.hash = "";
  url.searchParams.set("c", c.id);
  url.searchParams.set("t", roundTime(c.seconds).toFixed(1));
  return url.href;
}
