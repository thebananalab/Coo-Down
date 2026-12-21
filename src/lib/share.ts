import { BACKGROUND_SRC } from "@/components/backgrounds";
import pigeonSrc from "@/assets/Pigeon_Isolation.png";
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
    return await new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
  } catch {
    return null;
  }
}

function gameUrl(): string {
  return new URL(import.meta.env.BASE_URL, window.location.href).href;
}

/**
 * Shares the result card where the platform supports it, otherwise copies the text.
 * Returns what actually happened so the UI can confirm.
 */
export async function shareRun(set: GameSet, run: Run, text: string): Promise<"shared" | "copied" | "failed"> {
  const url = gameUrl();
  try {
    const blob = await makeShareCard(set, run);
    if (blob && navigator.canShare) {
      const file = new File([blob], "coo-down.png", { type: "image/png" });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text: `${text} ${url}` });
        return "shared";
      }
    }
    if (navigator.share) {
      await navigator.share({ text, url });
      return "shared";
    }
    await navigator.clipboard.writeText(`${text} ${url}`);
    return "copied";
  } catch (e) {
    // The user dismissing the share sheet is not a failure.
    if (e instanceof DOMException && e.name === "AbortError") return "shared";
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      return "copied";
    } catch {
      return "failed";
    }
  }
}
