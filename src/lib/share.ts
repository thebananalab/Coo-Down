import { BACKGROUND_SRC } from "@/components/backgrounds";
import pigeonSrc from "@/assets/Pigeon_Isolation.png";
import { makeWires } from "./flock";
import { drawWires } from "./flockArt";
import type { GameSet } from "./sets";

type Run = { stars: 1 | 2 | 3; seconds: number };

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** A 1080x1350 card with the level art, the result and the game's name. */
export async function makeShareCard(set: GameSet, run: Run): Promise<Blob | null> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  try {
    await document.fonts.load('48px "Press Start 2P"');
    const [bg, pigeon] = await Promise.all([loadImage(BACKGROUND_SRC[set.world]!), loadImage(pigeonSrc)]);
    ctx.imageSmoothingEnabled = false;
    // cover-fit the background
    const scale = Math.max(W / bg.width, H / bg.height);
    ctx.drawImage(bg, (W - bg.width * scale) / 2, (H - bg.height * scale) / 2, bg.width * scale, bg.height * scale);
    ctx.save();
    ctx.translate((W - bg.width * scale) / 2, (H - bg.height * scale) / 2);
    ctx.scale((bg.width * scale) / 100, (bg.width * scale) / 100);
    drawWires(ctx, makeWires(set.perches));
    ctx.restore();
    ctx.fillStyle = "rgba(20,10,60,0.55)";
    ctx.fillRect(0, 0, W, H);

    const pw = 640;
    const ph = (pigeon.height * pw) / pigeon.width;
    ctx.drawImage(pigeon, (W - pw) / 2, 330, pw, ph);

    ctx.textAlign = "center";
    ctx.fillStyle = "#f3b8ff";
    ctx.shadowColor = "#2a1a6e";
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 6;
    ctx.font = '84px "Press Start 2P", monospace';
    ctx.fillText("COO-DOWN", W / 2, 200);
    ctx.font = '120px sans-serif';
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillText("⭐".repeat(run.stars) + "☆".repeat(3 - run.stars), W / 2, 330 + ph + 160);
    ctx.fillStyle = "#ffffff";
    ctx.font = '84px "Press Start 2P", monospace';
    ctx.fillText(`${run.seconds.toFixed(1)}s`, W / 2, 330 + ph + 300);
    // Images get reposted without their caption, so the address goes on the card itself.
    ctx.fillStyle = "#f3b8ff";
    ctx.font = '30px "Press Start 2P", monospace';
    ctx.fillText(gameUrl().replace(/^https?:\/\//, "").replace(/\/$/, ""), W / 2, H - 60, W - 80);
    return await new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
  } catch {
    return null;
  }
}

const PUBLIC_URL = "https://thebananalab.github.io/Coo-Down/";

/** Public address of the game, without any challenge in it. */
export function gameUrl(): string {
  // Embedded (itch.io and other portals): our own address is an internal frame that can't be shared.
  if (window.self !== window.top) return PUBLIC_URL;
  return new URL(import.meta.env.BASE_URL, window.location.href).href;
}

export type ShareOutcome = "shared" | "copied" | "saved" | "manual" | "cancelled";

const cancelled = (e: unknown) => e instanceof DOMException && e.name === "AbortError";

/** Sends text + link: share sheet, else clipboard, else a box to copy it by hand (in-app browsers). */
export async function shareLink(text: string, url: string, manualLabel: string): Promise<ShareOutcome> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ text, url });
      return "shared";
    } catch (e) {
      if (cancelled(e)) return "cancelled";
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    return "copied";
  } catch {
    window.prompt(manualLabel, `${text} ${url}`);
    return "manual";
  }
}

/** Shares the ready-made card, or downloads it. The card must already exist: iOS only allows sharing right after the tap. */
export async function shareImage(card: Blob, text: string, url: string): Promise<ShareOutcome> {
  const file = new File([card], "coo-down.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: `${text} ${url}` });
      return "shared";
    } catch (e) {
      if (cancelled(e)) return "cancelled";
    }
  }
  const href = URL.createObjectURL(card);
  const a = document.createElement("a");
  a.href = href;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 10_000);
  return "saved";
}
