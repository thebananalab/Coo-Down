import { rand, shuffle } from "./rng";
import type { GameSet, Kind, Perch } from "./sets";

/** Where and how each pigeon starts. How it behaves from there on lives in flock.ts. */
export type Bird = {
  id: number;
  kind: Kind;
  /** Swipes needed to scare it (2 for fat pigeons). */
  hp: number;
  /** Index of the perch it stands on; its feet never leave it while perched. */
  perch: number;
  /** Feet, in % of the board width. Always inside the perch. */
  x: number;
  /** Small offset from the perch line (flock units), only on flat roofs. */
  dy: number;
  size: number;
  /** 1 looks right, -1 looks left. */
  face: 1 | -1;
  toast: boolean;
};

const DECOY_ROOM = 2;

const KIND_ORDER: Kind[] = ["normal", "nervous", "fat", "golden", "decoy"];

/** Shares the birds out by perch length, so a short roof isn't as packed as a long one. */
function distribute(perches: Perch[], total: number): number[] {
  const len = perches.map((p) => p.xEnd - p.xStart);
  const sum = len.reduce((a, b) => a + b, 0);
  let given = 0;
  let acc = 0;
  return len.map((l) => {
    acc += l;
    const upTo = Math.round((total * acc) / sum);
    const n = upTo - given;
    given = upTo;
    return n;
  });
}

export function makeBirdsForSet(set: GameSet): Bird[] {
  const kinds: Kind[] = KIND_ORDER.flatMap((k) => Array<Kind>(set.mix[k] ?? 0).fill(k));
  const order = shuffle(kinds, set.seed * 13 + 5);
  const birds: Bird[] = [];
  let i = 0;
  distribute(set.perches, order.length).forEach((count, pi) => {
    const perch = set.perches[pi]!;
    const start = i;
    // White doves get extra elbow room, so their neighbours can be swiped without touching them.
    const room = (k: number) => (order[start + k] === "decoy" ? DECOY_ROOM : 1);
    const at = [0];
    for (let k = 1; k < count; k++) at.push(at[k - 1]! + (room(k - 1) + room(k)) / 2);
    const span = at[count - 1] ?? 0;
    for (let k = 0; k < count; k++, i++) {
      const t = span === 0 ? 0.5 : at[k]! / span;
      const kind = order[i]!;
      const kindScale = kind === "fat" ? 1.3 : kind === "golden" ? 1.05 : 1;
      const x = perch.xStart + t * (perch.xEnd - perch.xStart) + (rand(i + 1) - 0.5) * 2.6;
      birds.push({
        id: i,
        kind,
        hp: kind === "fat" ? 2 : 1,
        perch: pi,
        x: Math.min(Math.max(x, perch.xStart), perch.xEnd),
        dy: set.world === "tejados" ? (rand(i + 99) - 0.5) * 3 : 0,
        size: (16 + rand(i + 7) * 2.5) * set.scale * kindScale,
        face: rand(i + 33) > 0.5 ? 1 : -1,
        toast: kind === "normal" && rand(i + set.seed + 21) < 0.16,
      });
    }
  });
  return birds;
}
