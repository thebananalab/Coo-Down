import { describe, expect, it } from "vitest";
import { SETS, starsFor, parTimes, totalBirds, requiredCount } from "../sets";
import { makeBirdsForSet } from "../birds";
import { makeDaily, dailyStreak, dailyId, dateKey } from "../daily";
import { isUnlocked } from "../progress";
import { shuffle } from "../rng";

describe("levels", () => {
  it("has 12 levels with unique ids", () => {
    expect(SETS).toHaveLength(12);
    expect(new Set(SETS.map((s) => s.id)).size).toBe(12);
  });
  it("spawns exactly the birds the mix declares", () => {
    for (const s of SETS) expect(makeBirdsForSet(s)).toHaveLength(totalBirds(s.mix));
  });
  it("is deterministic", () => {
    const s = SETS[3]!;
    expect(makeBirdsForSet(s)).toEqual(makeBirdsForSet(s));
  });
  it("needs at least one non-decoy bird", () => {
    for (const s of SETS) expect(requiredCount(s.mix)).toBeGreaterThan(0);
  });
});

describe("stars", () => {
  it("rewards speed", () => {
    const s = SETS[0]!;
    const p = parTimes(s);
    expect(p.three).toBeLessThan(p.two);
    expect(starsFor(s, 1)).toBe(3);
    expect(starsFor(s, p.two + 1)).toBe(1);
  });
});

describe("daily", () => {
  it("same date → same level, different date → differs", () => {
    expect(makeDaily("2026-01-05")).toEqual(makeDaily("2026-01-05"));
    expect(makeDaily("2026-01-05")).not.toEqual(makeDaily("2026-01-06"));
  });
  it("counts consecutive-day streak", () => {
    const p = {
      [dailyId("2026-01-03")]: { stars: 1 as const, best: 9 },
      [dailyId("2026-01-04")]: { stars: 2 as const, best: 9 },
      [dailyId("2026-01-05")]: { stars: 3 as const, best: 9 },
    };
    expect(dailyStreak(p, "2026-01-05")).toBe(3);
    expect(dailyStreak(p, "2026-01-07")).toBe(0);
    expect(dateKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});

describe("progress & rng", () => {
  it("unlocks linearly", () => {
    const ids = SETS.map((s) => s.id);
    expect(isUnlocked(0, {}, ids)).toBe(true);
    expect(isUnlocked(1, {}, ids)).toBe(false);
    expect(isUnlocked(1, { [ids[0]!]: { stars: 1, best: 5 } }, ids)).toBe(true);
  });
  it("shuffle is a stable permutation", () => {
    const a = shuffle([1, 2, 3, 4, 5], 7);
    expect([...a].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(shuffle([1, 2, 3, 4, 5], 7)).toEqual(a);
  });
});
