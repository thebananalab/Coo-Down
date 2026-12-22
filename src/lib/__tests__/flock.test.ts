import { describe, expect, it } from "vitest";
import { makeBirdsForSet } from "../birds";
import { makeDaily } from "../daily";
import { farewell, hitBox, makeFlock, perchY, rattle, scare, step, swept, touchable } from "../flock";
import { SETS } from "../sets";

const DT = 1 / 120;
const LEVELS = [...SETS, ...Array.from({ length: 12 }, (_, i) => makeDaily(`2027-01-${String(i + 10)}`))];

describe("flock", () => {
  it("perched pigeons never leave their perch, however long they fidget", () => {
    for (const set of LEVELS) {
      const f = makeFlock(makeBirdsForSet(set), set.perches, "full");
      for (let i = 0; i < 40 * 120; i++) {
        step(f, DT);
        if (i === 600) f.birds.forEach((b) => b.kind !== "decoy" && rattle(f, b.id, 1));
        for (const b of f.birds) {
          if (!touchable(b)) continue;
          const p = set.perches[b.perch]!;
          if (b.fx < p.xStart - 1e-6 || b.fx > p.xEnd + 1e-6) throw new Error(`${set.id} bird ${b.id} at ${b.fx}`);
          if (Math.abs(b.fy - perchY(f, b.perch, b.fx) - b.dy) > 1e-6) throw new Error(`${set.id} bird ${b.id} floats`);
        }
      }
      expect(f.birds.every(touchable)).toBe(true);
    }
  });

  it("cables sag under the flock, swing when it leaves and settle back", () => {
    for (const set of LEVELS.filter((s) => s.world === "cables")) {
      const f = makeFlock(makeBirdsForSet(set), set.perches, "none");
      const wires = f.wires.map((w) => w!);
      const peak = () => Math.max(...wires.flatMap((w) => w.d.map(Math.abs)));
      for (let t = 0; t < 4; t += DT) step(f, DT);
      const loaded = wires.map((w) => Math.max(...w.d));
      for (const s of loaded) {
        expect(s).toBeGreaterThan(0.8);
        expect(s).toBeLessThan(4);
      }
      f.birds.forEach((b) => scare(f, b.id, 1));
      let up = 0;
      let worst = 0;
      for (let t = 0; t < 1; t += DT) {
        step(f, DT);
        up = Math.min(up, ...wires.flatMap((w) => w.d));
        worst = Math.max(worst, peak());
      }
      expect(up).toBeLessThan(-0.4); // springs above its resting line
      expect(worst).toBeLessThan(7);
      for (let t = 0; t < 5; t += DT) step(f, DT);
      expect(peak()).toBeLessThan(0.25); // only the breeze is left
      // Slow phones run bigger steps: still stable.
      for (let i = 0; i < 400; i++) step(f, 0.025);
      expect(peak()).toBeLessThan(0.25);
    }
  });

  it("the whole flock has landed within two seconds, faster on replays", () => {
    for (const [intro, limit] of [["full", 2], ["quick", 1.1]] as const) {
      const f = makeFlock(makeBirdsForSet(SETS[11]!), SETS[11]!.perches, intro);
      for (let t = 0; t < limit; t += DT) step(f, DT);
      expect(f.birds.every(touchable)).toBe(true);
    }
  });

  it("scared pigeons leave the board and only once", () => {
    const f = makeFlock(makeBirdsForSet(SETS[0]!), SETS[0]!.perches, "none");
    f.birds.forEach((b) => scare(f, b.id, 1));
    expect(f.birds.some(touchable)).toBe(false);
    for (let t = 0; t < 4; t += DT) step(f, DT);
    expect(f.birds.every((b) => b.mode === "gone")).toBe(true);
    expect(f.particles).toHaveLength(0);
  });

  it("every pigeon can be reached without touching a dove", () => {
    for (const set of LEVELS) {
      const f = makeFlock(makeBirdsForSet(set), set.perches, "none");
      for (const b of f.birds.filter((x) => x.kind !== "decoy")) {
        const box = hitBox(b, 2.5);
        let free = false;
        for (let x = box.l; x <= box.r && !free; x += 0.3)
          for (let y = box.t; y <= box.b && !free; y += 0.3)
            free = swept(f, x, y, x, y, 2.5).every((id) => f.birds[id]!.kind !== "decoy");
        expect(free, `${set.id} bird ${b.id}`).toBe(true);
      }
    }
  });

  it("a fast flick hits everything in between, in order", () => {
    const f = makeFlock(makeBirdsForSet(SETS[8]!), SETS[8]!.perches, "none");
    const y = f.birds[0]!.fy - 4;
    const ids = swept(f, 0, y, 100, y, 1);
    expect(ids).toEqual(f.birds.filter((b) => b.perch === 0).map((b) => b.id).sort((a, b) => f.birds[a]!.fx - f.birds[b]!.fx));
    expect(swept(f, 0, 0, 100, 0, 1)).toEqual([]);
  });

  it("doves leave too when the level is over", () => {
    const f = makeFlock(makeBirdsForSet(SETS[3]!), SETS[3]!.perches, "none");
    farewell(f);
    for (let t = 0; t < 4; t += DT) step(f, DT);
    expect(f.birds.every((b) => b.mode === "gone")).toBe(true);
  });
});
