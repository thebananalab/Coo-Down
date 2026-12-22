import { hashString } from "./rng";

/**
 * A line birds stand on between xStart and xEnd, in board percent: flat at height `y`, or a cable
 * hanging from x0 to x1 whose `line` lists its height at evenly spaced points.
 */
export type Perch = {
  y: number;
  xStart: number;
  xEnd: number;
  wire?: { x0: number; x1: number; line: number[] };
};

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
    // Traced from the original artwork; the cables themselves are drawn by flockArt.ts so they can swing.
    {
      y: 28.3,
      xStart: 15,
      xEnd: 89,
      wire: {
        x0: 12.22,
        x1: 92.96,
        line: [23.54, 26.15, 28.23, 29.9, 31.27, 32.29, 33.02, 33.63, 34.15, 34.6, 34.99, 35.27, 35.53, 35.62, 35.62, 35.62, 35.61, 35.43, 35.23, 35.12, 34.86, 34.59, 34.32, 34.06, 33.96],
      },
    },
    {
      y: 54.7,
      xStart: 13,
      xEnd: 89,
      wire: {
        x0: 8.52,
        x1: 92.96,
        line: [52.71, 53.84, 54.96, 55.83, 56.59, 57.2, 57.71, 58.11, 58.42, 58.61, 58.86, 58.96, 58.96, 58.96, 58.93, 58.71, 58.51, 58.25, 57.89, 57.42, 56.78, 56.02, 55.24, 54.24, 53.54],
      },
    },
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
