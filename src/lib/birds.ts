import { rand, shuffle } from "./rng";
import type { GameSet, Kind, Perch } from "./sets";

export type Bird = {
  id: number;
  kind: Kind;
  /** Swipes needed to scare it (2 for fat pigeons). */
  hp: number;
  x: number;
  y: number;
  size: number;
  pose: number;
  flip: boolean;
  rot: number;
  dur: number;
  delay: number;
  /** Horizontal hop distance in own-widths for nervous birds (signed). */
  hop: number;
  hopDur: number;
  fx: string;
  fy: string;
  fr: string;
};

const DECOY_ROOM = 2;

const KIND_ORDER: Kind[] = ["normal", "nervous", "fat", "golden", "decoy"];

function distribute(perches: Perch[], total: number): { perch: Perch; count: number }[] {
  const base = Math.floor(total / perches.length);
  let remainder = total - base * perches.length;
  return perches.map((perch) => {
    const count = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder--;
    return { perch, count };
  });
}

export function makeBirdsForSet(set: GameSet): Bird[] {
  const kinds: Kind[] = KIND_ORDER.flatMap((k) => Array<Kind>(set.mix[k] ?? 0).fill(k));
  const order = shuffle(kinds, set.seed * 13 + 5);
  const groups = distribute(set.perches, order.length);
  const birds: Bird[] = [];
  let i = 0;
  for (const { perch, count } of groups) {
    const start = i;
    // White doves get extra elbow room, so their neighbours can be swiped without touching them.
    const room = (k: number) => (order[start + k] === "decoy" ? DECOY_ROOM : 1);
    const at = [0];
    for (let k = 1; k < count; k++) at.push(at[k - 1]! + (room(k - 1) + room(k)) / 2);
    const span = at[count - 1] ?? 0;
    for (let k = 0; k < count; k++) {
      const t = span === 0 ? 0.5 : at[k]! / span;
      const jx = (rand(i + 1) - 0.5) * 3.5;
      // Height of the perch line at this bird: linear between ends plus a parabolic sag.
      const lineY = perch.y + ((perch.yEnd ?? perch.y) - perch.y) * t + (perch.sag ?? 0) * 4 * t * (1 - t);
      const jy = (rand(i + 99) - 0.5) * 1.5;
      const kind = order[i]!;
      const kindScale = kind === "fat" ? 1.2 : kind === "golden" ? 1.05 : 1;
      const size = Math.round((14 + rand(i + 7) * 7) * set.scale * kindScale * 100) / 100;
      // x is the bird's horizontal *center* (GameBoard renders it with
      // translateX(-50%)), clamped so its own half-width never pushes it
      // past the board edge — several perches intentionally run close to
      // 90-96% (a wire/railing spanning near the full width), so this only
      // trims the rare extreme instead of bunching every end-of-perch bird
      // at one spot the way a left-edge clamp would.
      const half = size / 2;
      const x = Math.min(Math.max(perch.xStart + t * (perch.xEnd - perch.xStart) + jx, half + 1), 99 - half);
      birds.push({
        id: i,
        kind,
        hp: kind === "fat" ? 2 : 1,
        hop: kind === "nervous" ? (x < 50 ? 1 : -1) * (1.2 + rand(i + 17) * 0.9) : 0,
        hopDur: Math.round((2.2 + rand(i + 29) * 1.8) * 100) / 100,
        x: Math.round(x * 100) / 100,
        // Perch is the wire/roof-edge/railing line itself; sit the bird
        // just above it so its feet land on the perch.
        y: Math.round((lineY + jy - 7) * 100) / 100,
        size,
        pose: Math.floor(rand(i + 21) * 5),
        flip: rand(i + 33) > 0.5,
        rot: Math.round((rand(i + 45) * 10 - 5) * 100) / 100,
        dur: Math.round((1.1 + rand(i + 57) * 1.1) * 100) / 100,
        delay: Math.round(rand(i + 69) * 120) / 100,
        fx: `${Math.round((rand(i + 81) > 0.5 ? 1 : -1) * (60 + rand(i + 91) * 60))}vw`,
        fy: `${-Math.round(40 + rand(i + 103) * 70)}vh`,
        fr: `${Math.round((rand(i + 111) - 0.5) * 160)}deg`,
      });
      i++;
    }
  }
  return birds;
}
