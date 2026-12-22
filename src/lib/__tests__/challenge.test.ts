import { describe, expect, it } from "vitest";
import { challengeUrl, parseChallenge } from "../challenge";
import { dailyNumber } from "../daily";

const now = new Date(2026, 11, 22, 12);

describe("challenge links", () => {
  it("round-trips level and time", () => {
    const url = challengeUrl("https://x.io/Coo-Down/?old=1#a", { id: "cables-4", seconds: 12.34 });
    expect(url).toBe("https://x.io/Coo-Down/?c=cables-4&t=12.3");
    expect(parseChallenge(new URL(url).search, now)).toEqual({ id: "cables-4", seconds: 12.3 });
  });
  it("accepts past, current and next-timezone dailies only", () => {
    for (const d of ["2026-12-21", "2026-12-22", "2026-12-23"])
      expect(parseChallenge(`?c=daily-${d}&t=9`, now)?.id).toBe(`daily-${d}`);
    for (const d of ["2026-12-24", "2026-02-31", "x", "2026-1-1"])
      expect(parseChallenge(`?c=daily-${d}&t=9`, now)).toBeNull();
  });
  it("ignores malformed links", () => {
    for (const q of ["", "?c=cables-4", "?c=nope-1&t=9", "?c=cables-1&t=abc", "?c=cables-1&t=0", "?c=cables-1&t=1e9"])
      expect(parseChallenge(q, now)).toBeNull();
  });
  it("numbers the dailies from launch day", () => {
    expect(dailyNumber("2026-12-21")).toBe(1);
    expect(dailyNumber("2027-01-01")).toBe(12);
  });
});
