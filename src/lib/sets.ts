import { hashString } from "./rng";

/**
 * A line birds stand on, in board percent. `y` is the height at xStart; `yEnd` (default `y`)
 * the height at xEnd, and `sag` extra drop at the middle (for hanging cables).
 */
export type Perch = { y: number; xStart: number; xEnd: number; yEnd?: number; sag?: number };

export type World = "cables" | "tejados" | "balcones";

/**
 * normal  - a plain pigeon.
 * nervous - hops along its perch, so it has to be caught.
 * fat     - needs two separate swipes.
 * golden  - a regular pigeon that also shaves time off your run.
 * decoy   - a white dove: leave it alone (touching it adds time).
 */
export type Kind = "normal" | "nervous" | "fat" | "decoy" | "golden";
export type Mix = Partial<Record<Kind, number>>;

export type GameSet = {
  id: string;
  world: World;
  /** Level number inside its world (1-based). */
  n: number;
  perches: Perch[];
  mix: Mix;
  /** Multiplier on pigeon size; <1 makes them harder to hit. */
  scale: number;
  /** i18n keys of the one-line tips shown when the level starts. */
  tips?: string[];
  /** Seed for the (deterministic) arrangement of pigeon kinds. */
  seed: number;
  daily?: boolean;
};

export const PERCH_PRESETS: Record<World, Perch[]> = {
  cables: [
    { y: 28.3, xStart: 12, xEnd: 90, yEnd: 33.6, sag: 4.3 },
    { y: 54.7, xStart: 12, xEnd: 90, sag: 4.2 },
  ],
  tejados: [
    { y: 39, xStart: 13, xEnd: 43 },
    { y: 59.5, xStart: 5, xEnd: 73 },
    { y: 77.5, xStart: 59, xEnd: 95 },
  ],
  balcones: [
    { y: 23.7, xStart: 12, xEnd: 88 },
    { y: 44.4, xStart: 12, xEnd: 88 },
    { y: 64.9, xStart: 12, xEnd: 88 },
  ],
};

export const WORLDS: World[] = ["cables", "tejados", "balcones"];

export const WORLD_ACCENT: Record<World, string> = {
  cables: "var(--dusk-sky-bottom)",
  tejados: "var(--night-sky-bottom)",
  balcones: "var(--facade)",
};

/** Four levels per world; each world introduces the same mechanics in the same order. */
const LEVEL_DEFS: { mix: Mix; scale: number; tips?: string[] }[] = [
  { mix: { normal: 16 }, scale: 1 },
  { mix: { normal: 14, nervous: 6 }, scale: 0.95, tips: ["tip.nervous"] },
  { mix: { normal: 12, fat: 4, decoy: 2 }, scale: 0.9, tips: ["tip.fat", "tip.decoy"] },
  { mix: { normal: 12, nervous: 6, fat: 4, golden: 2, decoy: 3 }, scale: 0.82, tips: ["tip.golden"] },
];

export const SETS: GameSet[] = WORLDS.flatMap((world, wi) =>
  LEVEL_DEFS.map((def, li) => ({
    id: `${world}-${li + 1}`,
    world,
    n: li + 1,
    perches: PERCH_PRESETS[world],
    mix: def.mix,
    scale: def.scale,
    ...(def.tips ? { tips: def.tips } : {}),
    seed: wi * 10 + li + 1,
  })),
);

export function getSet(id: string): GameSet | undefined {
  return SETS.find((s) => s.id === id);
}

/** Birds the player must clear (decoys stay put). */
export function requiredCount(mix: Mix): number {
  return (mix.normal ?? 0) + (mix.nervous ?? 0) + (mix.fat ?? 0) + (mix.golden ?? 0);
}

export function decoyCount(mix: Mix): number {
  return mix.decoy ?? 0;
}

export function totalBirds(mix: Mix): number {
  return requiredCount(mix) + decoyCount(mix);
}

/** Time cost/bonus (seconds) applied to a run. */
export const DECOY_PENALTY = 3;
export const GOLDEN_BONUS = 1.5;

/** Rough effort of a level, used to derive the star thresholds. */
function effort(mix: Mix): number {
  return (
    (mix.normal ?? 0) + (mix.golden ?? 0) + (mix.nervous ?? 0) * 1.4 + (mix.fat ?? 0) * 1.7
  );
}

/** Seconds to finish for 3 stars / 2 stars (anything slower is 1 star). */
export function parTimes(set: Pick<GameSet, "mix">): { three: number; two: number } {
  const n = effort(set.mix);
  return { three: Math.ceil(n * 0.3) + 2, two: Math.ceil(n * 0.6) + 4 };
}

export function starsFor(set: Pick<GameSet, "mix">, seconds: number): 1 | 2 | 3 {
  const { three, two } = parTimes(set);
  return seconds <= three ? 3 : seconds <= two ? 2 : 1;
}

export function setSeed(id: string): number {
  return hashString(id);
}
