import standSrc from "@/assets/Pigeon_Isolation.png";
import peckSrc from "@/assets/Pigeon_Floating_Edit.png";
import preenSrc from "@/assets/Pigeon_Preening.png";
import puffedSrc from "@/assets/Pigeon_Display.png";
import toastSrc from "@/assets/Image_Style_Transfer.png";
import flapSrc from "@/assets/pigeon_flap_strip.png";
import { flapping, type Flock, type FlockBird, type Particle } from "./flock";
import { wireY, type Wire } from "./wire";

type Tone = "grey" | "white" | "gold";

/**
 * Sprites in POSE order. `ax`/`ay`: where the feet are inside the picture (0..1), which is the point
 * that sits on the perch; `faces`: side it looks to; `scale`: evens out the pigeon's size between pictures.
 */
const POSES = [
  { src: standSrc, ax: 0.55, ay: 0.85, faces: 1, scale: 1.1 },
  { src: peckSrc, ax: 0.54, ay: 0.91, faces: -1, scale: 1 },
  { src: preenSrc, ax: 0.62, ay: 0.98, faces: 1, scale: 0.88 },
  { src: puffedSrc, ax: 0.56, ay: 0.985, faces: 1, scale: 0.88 },
  { src: toastSrc, ax: 0.57, ay: 0.835, faces: -1, scale: 1.1 },
];
const FLAP = { frames: 18, ax: 0.5, ay: 0.98, scale: 1 };

type Sheet = Record<Tone, HTMLCanvasElement>;
export type Art = { poses: Sheet[]; flap: Sheet };

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Recoloured copies are painted once here: per-frame canvas filters are slow and missing in older Safari. */
function sheet(img: HTMLImageElement, width: number): Sheet {
  const make = (tone: Tone) => {
    const c = document.createElement("canvas");
    c.width = width;
    c.height = Math.round((img.height * width) / img.width);
    const ctx = c.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, c.width, c.height);
    if (tone === "grey") return c;
    const data = ctx.getImageData(0, 0, c.width, c.height);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const l = (d[i]! * 0.3 + d[i + 1]! * 0.59 + d[i + 2]! * 0.11) / 255;
      if (tone === "white") {
        const v = 95 + Math.min(1, l * 1.7) * 160;
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = Math.min(255, v + 10);
      } else {
        d[i] = Math.min(255, 90 + l * 260);
        d[i + 1] = Math.min(240, 35 + l * 250);
        d[i + 2] = Math.min(150, l * 120);
      }
    }
    ctx.putImageData(data, 0, 0);
    return c;
  };
  return { grey: make("grey"), white: make("white"), gold: make("gold") };
}

let art: Promise<Art> | null = null;

/** Loaded once and reused by every level. */
export function loadArt(): Promise<Art> {
  art ??= (async () => {
    const [flap, ...poses] = await Promise.all([load(flapSrc), ...POSES.map((p) => load(p.src))]);
    return { poses: poses.map((p) => sheet(p, 210)), flap: sheet(flap!, flap!.width) };
  })().catch((e: unknown) => {
    art = null; // let the next level retry
    throw e;
  });
  return art;
}

const toneOf = (b: FlockBird): Tone => (b.kind === "decoy" ? "white" : b.kind === "golden" ? "gold" : "grey");

function drawBird(ctx: CanvasRenderingContext2D, art: Art, b: FlockBird) {
  const wings = flapping(b);
  const pose = POSES[b.drawPose]!;
  const a = wings ? FLAP : pose;
  const w = b.size * a.scale * b.depth;
  const breath = b.mode === "perch" && b.act === "none" ? Math.sin(b.clock * 3.2) * 0.014 : 0;
  ctx.save();
  ctx.translate(b.fx, b.fy - b.z);
  ctx.rotate(b.rot);
  ctx.scale(b.face * (wings ? 1 : pose.faces) * (1 + b.squash * 0.6), 1 - b.squash + breath);
  if (b.kind === "golden" || b.kind === "decoy") {
    ctx.shadowColor = b.kind === "golden" ? "#ffd24d" : "rgba(255,255,255,.9)";
    ctx.shadowBlur = 8;
  }
  const tone = toneOf(b);
  if (wings) {
    const img = art.flap[tone];
    const fw = img.width / FLAP.frames;
    const frame = 2 + (Math.floor(b.clock * 21) % 14); // 2..15: the frames with open wings
    const h = (w * img.height) / fw;
    ctx.drawImage(img, frame * fw, 0, fw, img.height, -w * a.ax, -h * a.ay, w, h);
  } else {
    const img = art.poses[b.drawPose]![tone];
    const h = (w * img.height) / img.width;
    ctx.drawImage(img, -w * a.ax, -h * a.ay, w, h);
  }
  ctx.restore();
}

const FEATHER: Record<Tone, [string, string]> = {
  grey: ["#c3cdf5", "#6c7bc4"],
  white: ["#ffffff", "#c9cbe0"],
  gold: ["#ffe27a", "#d98a1c"],
};

// Little pixel pictures: one character per pixel.
const FEATHER_PX = ["..aa.", ".aab.", "aab..", "ab...", "b...."];
const TOAST_PX = [".cccc.", "cddddc", "cd..dc", "cd..dc", "cddddc", "cccccc"];

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle) {
  const rows = p.type === "toast" ? TOAST_PX : FEATHER_PX;
  const px = p.type === "toast" ? 1.15 : 0.52;
  const [light, dark] = FEATHER[p.tone];
  const color: Record<string, string> = { a: light, b: dark, c: "#b8692c", d: "#ffd99a" };
  ctx.save();
  ctx.globalAlpha = Math.min(1, p.life * 2.5);
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const c = color[row[x]!];
      if (!c) continue;
      ctx.fillStyle = c;
      ctx.fillRect((x - row.length / 2) * px, (y - rows.length / 2) * px, px * 1.05, px * 1.05);
    }
  });
  ctx.restore();
}

const WIRE_PX = 100 / 135; // one pixel of the background art
const WIRE_COLOR = "#070031"; // the art's outline colour under the background's dark veil

/** Cables, on the same pixel grid as the background they were painted in. */
export function drawWires(ctx: CanvasRenderingContext2D, wires: (Wire | null)[]) {
  ctx.fillStyle = WIRE_COLOR;
  for (const w of wires) {
    if (!w) continue;
    const from = Math.floor(w.x0 / WIRE_PX);
    const to = Math.floor(w.x1 / WIRE_PX);
    let prev: number | null = null;
    for (let c = from; c <= to; c++) {
      const r = Math.floor(wireY(w, (c + 0.5) * WIRE_PX) / WIRE_PX);
      // On steep stretches a column spans several rows, so the line never breaks.
      const top = prev === null ? r : r > prev ? Math.min(prev + 1, r) : r;
      const bottom = prev === null ? r : r < prev ? Math.max(prev - 1, r) : r;
      ctx.fillRect(c * WIRE_PX, top * WIRE_PX, WIRE_PX * 1.03, (bottom - top + 1) * WIRE_PX * 1.03);
      prev = r;
    }
  }
}

/** `ctx` must already be scaled so that 1 unit = 1% of the board width. */
export function drawFlock(ctx: CanvasRenderingContext2D, art: Art, f: Flock, shadows: boolean) {
  drawWires(ctx, f.wires);
  const flying = (b: FlockBird) => b.mode === "fly" || b.mode === "arrive";
  const visible = f.birds.filter((b) => b.mode !== "gone" && b.mode !== "wait");
  if (shadows) {
    ctx.fillStyle = "rgba(30,12,80,.38)";
    for (const b of visible) {
      if (flying(b)) continue;
      const k = Math.max(0.35, 1 - b.z / 14);
      ctx.beginPath();
      ctx.ellipse(b.fx, b.fy, b.size * 0.2 * k, b.size * 0.045 * k, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Farther feet first, doves over the pigeons next to them, anything in the air on top.
  const layer = (b: FlockBird) => (flying(b) ? 1e4 : 0) + b.perch * 1e3 + (b.kind === "decoy" ? 500 : 0) + b.dy;
  for (const b of visible.sort((a, c) => layer(a) - layer(c))) drawBird(ctx, art, b);
  for (const p of f.particles) drawParticle(ctx, p);
}
