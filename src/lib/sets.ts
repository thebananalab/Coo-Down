/**
 * A line birds stand on, in board percent. `y` is the height at xStart; `yEnd` (default `y`)
 * the height at xEnd, and `sag` extra drop at the middle (for hanging cables).
 */
export type Perch = { y: number; xStart: number; xEnd: number; yEnd?: number; sag?: number };

export type GameSet = {
  id: string;
  name: string;
  subtitle: string;
  perches: Perch[];
  totalPigeons: number;
  /** CSS color var used to accent this set's card and HUD. */
  accent: string;
  /** Which background scene to draw (several levels can share one). */
  bg: string;
  /** Multiplier on pigeon size; <1 makes them harder to hit. */
  scale: number;
};

/** Seconds to finish for 3 stars / 2 stars (anything slower is 1 star). */
export function parTimes(set: GameSet): { three: number; two: number } {
  const n = set.totalPigeons;
  return { three: Math.ceil(n * 0.7) + 3, two: Math.ceil(n * 1.4) + 5 };
}

export function starsFor(set: GameSet, seconds: number): 1 | 2 | 3 {
  const { three, two } = parTimes(set);
  return seconds <= three ? 3 : seconds <= two ? 2 : 1;
}

export const SETS: GameSet[] = [
  {
    id: "cables",
    name: "Cables de luz",
    subtitle: "Palomas en fila sobre el cableado",
    perches: [
      { y: 28.3, xStart: 12, xEnd: 90, yEnd: 33.6, sag: 4.3 },
      { y: 54.7, xStart: 12, xEnd: 90, sag: 4.2 },
    ],
    totalPigeons: 16,
    accent: "var(--dusk-sky-bottom)",
    bg: "cables",
    scale: 1,
  },
  {
    id: "tejados",
    name: "Tejados",
    subtitle: "Toda la azotea es suya",
    perches: [
      { y: 39, xStart: 6, xEnd: 44 },
      { y: 59.5, xStart: 6, xEnd: 76 },
      { y: 77, xStart: 52, xEnd: 95 },
    ],
    totalPigeons: 18,
    accent: "var(--night-sky-bottom)",
    bg: "tejados",
    scale: 1,
  },
  {
    id: "balcones",
    name: "Balcones",
    subtitle: "Ocupando cada barandilla",
    perches: [
      { y: 24.5, xStart: 12, xEnd: 88 },
      { y: 44.8, xStart: 12, xEnd: 88 },
      { y: 65.2, xStart: 12, xEnd: 88 },
    ],
    totalPigeons: 18,
    accent: "var(--facade)",
    bg: "balcones",
    scale: 1,
  },
  {
    id: "cables-2",
    name: "Cables: hora punta",
    subtitle: "Más palomas, más pequeñas",
    perches: [
      { y: 28.3, xStart: 12, xEnd: 90, yEnd: 33.6, sag: 4.3 },
      { y: 54.7, xStart: 12, xEnd: 90, sag: 4.2 },
    ],
    totalPigeons: 26,
    accent: "var(--dusk-sky-bottom)",
    bg: "cables",
    scale: 0.82,
  },
  {
    id: "tejados-2",
    name: "Tejados: noche cerrada",
    subtitle: "Se camuflan en la oscuridad",
    perches: [
      { y: 39, xStart: 6, xEnd: 44 },
      { y: 59.5, xStart: 6, xEnd: 76 },
      { y: 77, xStart: 52, xEnd: 95 },
    ],
    totalPigeons: 30,
    accent: "var(--night-sky-bottom)",
    bg: "tejados",
    scale: 0.8,
  },
  {
    id: "balcones-2",
    name: "Balcones: plaga",
    subtitle: "El reto final",
    perches: [
      { y: 24.5, xStart: 12, xEnd: 88 },
      { y: 44.8, xStart: 12, xEnd: 88 },
      { y: 65.2, xStart: 12, xEnd: 88 },
    ],
    totalPigeons: 36,
    accent: "var(--facade)",
    bg: "balcones",
    scale: 0.72,
  },
];

export function getSet(id: string): GameSet | undefined {
  return SETS.find((s) => s.id === id);
}
