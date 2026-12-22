/**
 * A hanging cable: a string of points tied at both ends that sags under weight and rings when it's let go.
 * Same units as flock.ts (1 = 1% of the board width).
 */
export type Wire = {
  x0: number;
  x1: number;
  /** Height of the empty cable at each point. */
  rest: number[];
  /** How far each point is from there now (+ = down) and its speed. */
  d: number[];
  v: number[];
  /** Weight on each point, rebuilt on every step. */
  load: number[];
};

const TENSION = 100_000; // how fast a wave runs along it: about two swings per second
const STIFFNESS = 40;
const DAMPING = 1.7;
const SUBSTEP = 1 / 240; // small enough for the wave above to stay stable

export function makeWire(x0: number, x1: number, rest: number[]): Wire {
  const zeros = () => rest.map(() => 0);
  return { x0, x1, rest, d: zeros(), v: zeros(), load: zeros() };
}

/** Which two points surround x, and how much of the second one. */
function locate(w: Wire, x: number): [number, number] {
  const n = w.rest.length - 1;
  const p = Math.min(Math.max(((x - w.x0) / (w.x1 - w.x0)) * n, 0), n - 1e-9);
  const i = Math.floor(p);
  return [i, p - i];
}

export function wireY(w: Wire, x: number): number {
  const [i, k] = locate(w, x);
  return (w.rest[i]! + w.d[i]!) * (1 - k) + (w.rest[i + 1]! + w.d[i + 1]!) * k;
}

export function clearLoad(w: Wire) {
  w.load.fill(0);
}

export function addLoad(w: Wire, x: number, weight: number) {
  const [i, k] = locate(w, x);
  w.load[i]! += weight * (1 - k);
  w.load[i + 1]! += weight * k;
}

/** A sudden shove (+ = down) at x, spread over the nearby points. */
export function kick(w: Wire, x: number, speed: number) {
  const n = w.rest.length - 1;
  const at = ((x - w.x0) / (w.x1 - w.x0)) * n;
  for (let i = 1; i < n; i++) w.v[i]! += speed * Math.exp(-((i - at) ** 2) / 2.5);
}

export function stepWire(w: Wire, dt: number, time: number) {
  const n = w.rest.length - 1;
  const dx = (w.x1 - w.x0) / n;
  const c = TENSION / (dx * dx);
  for (let left = dt; left > 1e-9; left -= SUBSTEP) {
    const h = Math.min(left, SUBSTEP);
    for (let i = 1; i < n; i++) {
      const pull = c * (w.d[i - 1]! - 2 * w.d[i]! + w.d[i + 1]!);
      const wind = Math.sin(time * 1.3 + w.rest[0]! + i * 0.12) * 14;
      w.v[i]! += (pull - STIFFNESS * w.d[i]! - DAMPING * w.v[i]! + w.load[i]! / dx + wind) * h;
    }
    for (let i = 1; i < n; i++) w.d[i]! += w.v[i]! * h;
  }
}
