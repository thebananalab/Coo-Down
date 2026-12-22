import { rand } from "./rng";
import type { Bird } from "./birds";
import type { Perch } from "./sets";
import { addLoad, clearLoad, kick, makeWire, stepWire, wireY, type Wire } from "./wire";

/**
 * The flock: how pigeons stand, fidget, hop, get scared and fly. Pure simulation, no drawing.
 * Units: 1 = 1% of the board width on both axes (the board is 100 x BOARD_H), seconds, y grows down.
 */
export const BOARD_H = (100 * 16) / 9;

export const POSE = { stand: 0, peck: 1, preen: 2, puffed: 3, toast: 4 } as const;

export type Mode = "wait" | "arrive" | "perch" | "hop" | "launch" | "fly" | "gone";

export type FlockBird = Bird & {
  mode: Mode;
  /** Feet position; while perched `fy` always lies on the perch line. */
  fx: number;
  fy: number;
  /** Height above the perch (little jumps) and its speed. */
  z: number;
  vz: number;
  vx: number;
  vy: number;
  rot: number;
  /** >0 squashed (landing, crouching), <0 stretched. */
  squash: number;
  vsquash: number;
  /** Shrinks as it flies away. */
  depth: number;
  drawPose: number;
  /** Seconds left flapping although it's on the perch. */
  flutter: number;
  hasToast: boolean;
  clock: number;
  /** Current move (arrival, hop, launch). */
  t: number;
  dur: number;
  fromX: number;
  fromY: number;
  toX: number;
  arc: number;
  /** Next idle action. */
  next: number;
  act: "none" | "peck" | "preen" | "walk";
  actT: number;
  rolls: number;
  dirX: number;
};

export type Particle = {
  type: "feather" | "toast";
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  life: number;
  phase: number;
  tone: "grey" | "white" | "gold";
};

export type Flock = {
  birds: FlockBird[];
  particles: Particle[];
  perches: Perch[];
  /** The cable of each perch, if it hangs from one. */
  wires: (Wire | null)[];
  finger: { x: number; y: number } | null;
  time: number;
};

const GRAVITY = 150;

export function makeWires(perches: Perch[]): (Wire | null)[] {
  return perches.map((p) => p.wire ? makeWire(p.wire.x0, p.wire.x1, p.wire.line.map((y) => (y * BOARD_H) / 100)) : null);
}

/** Height of a perch at x right now, in flock units. */
export function perchY(f: Pick<Flock, "perches" | "wires">, perch: number, x: number): number {
  const wire = f.wires[perch];
  return wire ? wireY(wire, x) : (f.perches[perch]!.y * BOARD_H) / 100;
}

/** How hard a pigeon pulls its cable down. */
const weight = (b: FlockBird) => 150 * b.size * (b.kind === "fat" ? 1.4 : 1);

function shove(f: Flock, b: FlockBird, speed: number) {
  const wire = f.wires[b.perch];
  if (wire) kick(wire, b.fx, speed);
}

/** Private, repeatable dice of each bird: the same level always behaves the same way. */
function roll(b: FlockBird): number {
  return rand(b.id * 97 + ++b.rolls * 13 + 3);
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
const groundY = (f: Flock, b: FlockBird, x = b.fx) => perchY(f, b.perch, x) + b.dy;

function restPose(b: FlockBird): number {
  return b.kind === "fat" ? POSE.puffed : b.hasToast ? POSE.toast : POSE.stand;
}

export function makeFlock(birds: Bird[], perches: Perch[], intro: "full" | "quick" | "none"): Flock {
  const flock: Flock = { birds: [], particles: [], perches, wires: makeWires(perches), finger: null, time: 0 };
  flock.birds = birds.map((bird) => {
    const b: FlockBird = {
      ...bird,
      mode: "perch",
      fx: bird.x,
      fy: 0,
      z: 0,
      vz: 0,
      vx: 0,
      vy: 0,
      rot: 0,
      squash: 0,
      vsquash: 0,
      depth: 1,
      drawPose: 0,
      flutter: 0,
      hasToast: bird.toast,
      clock: rand(bird.id + 5) * 10,
      t: 0,
      dur: 0,
      fromX: 0,
      fromY: 0,
      toX: bird.x,
      arc: 0,
      next: 0,
      act: "none",
      actT: 0,
      rolls: 0,
      dirX: 0,
    };
    b.fy = groundY(flock, b);
    b.drawPose = restPose(b);
    b.next = (b.kind === "nervous" ? 0.5 : 0.3) + roll(b) * 2.2;
    if (intro !== "none") {
      // Each perch's group swoops in together from one side.
      const side = bird.perch % 2 ? 1 : -1;
      const speed = intro === "quick" ? 0.45 : 1;
      b.mode = "wait";
      b.t = -(bird.perch * 0.14 + roll(b) * 0.4) * speed;
      b.dur = (0.75 + roll(b) * 0.35) * (intro === "quick" ? 0.6 : 1);
      b.fromX = side > 0 ? 112 + roll(b) * 25 : -12 - roll(b) * 25;
      b.fromY = b.fy - 25 - roll(b) * 45;
      b.fx = b.fromX;
    }
    return b;
  });
  return flock;
}

/** Can the player scare it right now? */
export function touchable(b: FlockBird): boolean {
  return b.mode === "perch" || b.mode === "hop";
}

/** The box a finger has to cross. White doves get a small one: only their body. */
export function hitBox(b: FlockBird, pad: number): { l: number; r: number; t: number; b: number } {
  const w = b.size * 0.52;
  const h = b.size * 0.56;
  const cy = b.fy - b.z - h / 2;
  const dove = b.kind === "decoy";
  const hw = dove ? w * 0.27 : w / 2 + pad;
  const hh = dove ? h * 0.27 : h / 2 + pad;
  return { l: b.fx - hw, r: b.fx + hw, t: cy - hh, b: cy + hh };
}

/** Birds crossed by a swipe segment, in the order the finger meets them. */
export function swept(f: Flock, x0: number, y0: number, x1: number, y1: number, pad: number): number[] {
  const hits: { id: number; at: number }[] = [];
  for (const b of f.birds) {
    if (!touchable(b)) continue;
    const box = hitBox(b, pad);
    let lo = 0;
    let hi = 1;
    for (const [p, d, min, max] of [
      [x0, x1 - x0, box.l, box.r],
      [y0, y1 - y0, box.t, box.b],
    ] as const) {
      if (d === 0) {
        if (p < min || p > max) hi = -1;
        continue;
      }
      const a = (min - p) / d;
      const c = (max - p) / d;
      lo = Math.max(lo, Math.min(a, c));
      hi = Math.min(hi, Math.max(a, c));
    }
    if (lo <= hi) hits.push({ id: b.id, at: lo });
  }
  return hits.sort((a, b) => a.at - b.at).map((h) => h.id);
}

function feathers(f: Flock, b: FlockBird, n: number) {
  for (let i = 0; i < n; i++)
    f.particles.push({
      type: "feather",
      x: b.fx + (roll(b) - 0.5) * b.size * 0.4,
      y: b.fy - b.z - b.size * (0.15 + roll(b) * 0.3),
      vx: (roll(b) - 0.5) * 34 + b.dirX * 14,
      vy: -8 - roll(b) * 22,
      rot: roll(b) * 6,
      vr: (roll(b) - 0.5) * 6,
      life: 1.3 + roll(b) * 0.7,
      phase: roll(b) * 6,
      tone: b.kind === "decoy" ? "white" : b.kind === "golden" ? "gold" : "grey",
    });
}

/** Neighbours notice: they jump a little and turn away from the commotion. */
function startle(f: Flock, source: FlockBird, radius: number) {
  for (const b of f.birds) {
    if (b === source || b.mode !== "perch" || b.perch !== source.perch) continue;
    const d = b.fx - source.fx;
    if (Math.abs(d) > radius || b.z > 0) continue;
    b.vz = 14 + roll(b) * 12;
    b.z = 0.01;
    b.flutter = 0.18;
    b.act = "none";
    b.face = d >= 0 ? 1 : -1;
    b.next = Math.max(b.next, 0.4);
  }
}

/** Scared away for good. `dirX` (-1..1) is where the swipe was going: they flee along with it. */
export function scare(f: Flock, id: number, dirX = 0) {
  const b = f.birds[id];
  if (!b || !touchable(b)) return;
  b.dirX = dirX;
  b.mode = "launch";
  b.t = 0;
  b.squash = Math.max(b.squash, 0.22);
  feathers(f, b, b.kind === "fat" ? 6 : 2 + Math.floor(roll(b) * 2));
  if (b.hasToast) {
    b.hasToast = false;
    f.particles.push({
      type: "toast",
      x: b.fx,
      y: b.fy - b.z - b.size * 0.35,
      vx: dirX * 10 + (roll(b) - 0.5) * 16,
      vy: -45,
      rot: -0.6,
      vr: 4 + roll(b) * 5,
      life: 3,
      phase: 0,
      tone: "gold",
    });
  }
  startle(f, b, 13);
}

/** Touched, but it stays: a fat pigeon's first swipe, or an indignant white dove. */
export function rattle(f: Flock, id: number, dirX = 0) {
  const b = f.birds[id];
  if (!b || !touchable(b)) return;
  b.vz = 34;
  b.z = Math.max(b.z, 0.01);
  b.flutter = 0.42;
  b.act = "none";
  b.dirX = dirX;
  if (dirX) b.face = dirX > 0 ? -1 : 1; // glares back at the finger
  feathers(f, b, 2);
}

/** Level cleared: the doves that were left alone fly off too. */
export function farewell(f: Flock) {
  for (const b of f.birds) {
    if (!touchable(b)) continue;
    b.dirX = roll(b) - 0.5;
    b.mode = "launch";
    b.t = -roll(b) * 0.35;
  }
}

function startHop(f: Flock, b: FlockBird) {
  const p = f.perches[b.perch]!;
  const reach = b.size * (0.55 + roll(b) * 0.7);
  let dir = roll(b) > 0.5 ? 1 : -1;
  let to = b.fx;
  for (let i = 0; i < 2; i++, dir = -dir) {
    to = clamp(b.fx + dir * reach, p.xStart, p.xEnd);
    const crowded = f.birds.some((o) => o.kind === "decoy" && o.perch === b.perch && Math.abs(o.fx - to) < 4.5);
    if (Math.abs(to - b.fx) > 3 && !crowded) break;
  }
  b.mode = "hop";
  b.t = 0;
  b.fromX = b.fx;
  b.toX = to;
  b.dur = 0.3 + Math.abs(to - b.fx) * 0.012;
  b.arc = 3 + Math.abs(to - b.fx) * 0.35;
  b.face = to >= b.fx ? 1 : -1;
  b.act = "none";
}

function idle(f: Flock, b: FlockBird, dt: number) {
  // A finger close by makes them stand up straight and look away.
  if (f.finger) {
    const dx = b.fx - f.finger.x;
    if (Math.hypot(dx, b.fy - b.size * 0.3 - f.finger.y) < 17) {
      b.act = "none";
      b.face = dx >= 0 ? 1 : -1;
      b.rot += ((dx >= 0 ? 0.13 : -0.13) - b.rot) * Math.min(1, dt * 14);
      b.next = Math.max(b.next, 0.25);
      b.drawPose = restPose(b);
      return;
    }
  }
  b.rot += -b.rot * Math.min(1, dt * 10);
  b.next -= dt;

  if (b.act === "peck") {
    b.actT -= dt;
    b.drawPose = b.actT % 0.34 > 0.15 ? POSE.peck : POSE.stand;
  } else if (b.act === "preen") {
    b.actT -= dt;
    b.drawPose = POSE.preen;
  } else if (b.act === "walk") {
    b.actT -= dt;
    const p = f.perches[b.perch]!;
    b.fx = clamp(b.fx + b.face * 5 * dt, Math.max(p.xStart, b.x - 1.6), Math.min(p.xEnd, b.x + 1.6));
    b.rot = Math.sin(b.actT * 26) * 0.07; // waddle
    b.drawPose = restPose(b);
  } else b.drawPose = restPose(b);
  if (b.act !== "none" && b.actT <= 0) {
    b.act = "none";
    b.next = 0.4 + roll(b) * 1.8;
  }
  if (b.act !== "none" || b.next > 0) return;

  if (b.kind === "nervous") {
    b.next = 0.5 + roll(b) * 1.3;
    startHop(f, b);
    return;
  }
  const r = roll(b);
  const plain = b.kind !== "fat" && !b.hasToast;
  if (r < 0.34) {
    b.face = b.face > 0 ? -1 : 1;
    b.next = 0.6 + roll(b) * 1.6;
  } else if (r < 0.58 || !plain) {
    b.act = "walk";
    b.actT = 0.3 + roll(b) * 0.4;
    if (roll(b) > 0.5) b.face = b.x > b.fx ? 1 : -1;
  } else if (r < 0.84) {
    b.act = "peck";
    b.actT = 0.34 * (2 + Math.floor(roll(b) * 3));
  } else {
    b.act = "preen";
    b.actT = 0.9 + roll(b) * 1.3;
  }
}

export function step(f: Flock, dt: number) {
  f.time += dt;
  f.wires.forEach((wire, i) => {
    if (!wire) return;
    clearLoad(wire);
    for (const b of f.birds)
      if (b.perch === i && b.z === 0 && (b.mode === "perch" || b.mode === "launch")) addLoad(wire, b.fx, weight(b));
    stepWire(wire, dt, f.time);
  });
  for (const b of f.birds) {
    if (b.mode === "gone") continue;
    b.clock += dt;
    b.flutter = Math.max(0, b.flutter - dt);
    // Squash is a damped spring, so landings wobble back into shape.
    b.vsquash += (-b.squash * 420 - b.vsquash * 22) * dt;
    b.squash = clamp(b.squash + b.vsquash * dt, -0.3, 0.4);

    switch (b.mode) {
      case "wait":
        b.t += dt;
        if (b.t >= 0) {
          b.mode = "arrive";
          b.t = 0;
        }
        break;
      case "arrive": {
        b.t += dt;
        const k = Math.min(1, b.t / b.dur);
        const ease = 1 - (1 - k) ** 2.2;
        const y1 = groundY(f, b, b.x);
        b.face = b.fromX < b.x ? 1 : -1;
        b.fx = b.fromX + (b.x - b.fromX) * ease;
        // Glides below its perch line's height, then flares up onto it.
        b.fy = b.fromY + (y1 - b.fromY) * ease;
        b.rot = b.face * (k < 0.7 ? 0.18 : -0.3 * (1 - k) * 3);
        if (k >= 1) {
          b.mode = "perch";
          b.fx = b.x;
          b.fy = y1;
          b.rot = 0;
          b.vsquash = 5;
          shove(f, b, 9);
        }
        break;
      }
      case "perch":
        if (b.z > 0) {
          b.z += b.vz * dt;
          b.vz -= GRAVITY * dt;
          if (b.z <= 0) {
            b.vsquash = b.kind === "fat" ? 9 : 4;
            b.z = 0;
            shove(f, b, b.kind === "fat" ? 26 : 8);
          }
          b.drawPose = restPose(b);
        } else idle(f, b, dt);
        b.fy = groundY(f, b);
        break;
      case "hop": {
        b.t += dt;
        const k = Math.min(1, b.t / b.dur);
        b.fx = b.fromX + (b.toX - b.fromX) * k;
        b.fy = groundY(f, b);
        b.z = b.arc * 4 * k * (1 - k);
        b.rot = b.face * 0.22 * (1 - 2 * k) * -1;
        if (k >= 1) {
          b.mode = "perch";
          b.z = 0;
          b.vz = 0;
          b.vsquash = 4;
          shove(f, b, 10);
        }
        break;
      }
      case "launch":
        b.t += dt;
        b.fy = groundY(f, b);
        if (b.t < 0) break;
        if (b.t >= 0.06) {
          b.mode = "fly";
          b.fy -= b.z;
          shove(f, b, b.kind === "fat" ? 34 : 18); // pushes off against the cable
          b.z = 0;
          b.act = "none";
          const spread = (roll(b) - 0.5) * 50;
          b.vx = b.dirX * 42 + spread;
          b.vy = -(62 + roll(b) * 42) * (b.kind === "fat" ? 0.72 : 1);
          b.face = b.vx >= 0 ? 1 : -1;
          b.squash = -0.16;
        }
        break;
      case "fly":
        b.vx += b.face * 26 * dt;
        b.vy -= (b.kind === "fat" ? 34 : 48) * dt;
        b.fx += b.vx * dt;
        // Every downstroke pushes the body up a bit.
        b.fy += (b.vy + Math.sin(b.clock * 34) * 16) * dt;
        b.depth = Math.max(0.5, b.depth - dt * 0.34);
        b.rot += (b.face * clamp(Math.abs(b.vx) / 220 - 0.12, -0.2, 0.35) - b.rot) * Math.min(1, dt * 6);
        if (b.fy < -5 || b.fx < -25 || b.fx > 125) b.mode = "gone";
        break;
    }
  }

  for (const p of f.particles) {
    p.life -= dt;
    p.phase += dt * 5;
    if (p.type === "feather") {
      // Light and draggy: quickly slows down, then see-saws to the ground.
      p.vx += (Math.sin(p.phase) * 16 - p.vx) * Math.min(1, dt * 3.2);
      p.vy += (15 - p.vy) * Math.min(1, dt * 3.2);
      p.rot = Math.sin(p.phase) * 0.8 + p.vr * 0.2;
    } else {
      p.vy += GRAVITY * dt;
      p.rot += p.vr * dt;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  if (f.particles.some((p) => p.life <= 0)) f.particles = f.particles.filter((p) => p.life > 0);
}

/** Uses the wings (drawn with the flap frames)? */
export function flapping(b: FlockBird): boolean {
  return b.mode === "arrive" || b.mode === "fly" || b.mode === "hop" || (b.flutter > 0 && b.z > 0);
}
