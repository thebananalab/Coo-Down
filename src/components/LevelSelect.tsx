import { useState } from "react";
import { SETS } from "@/lib/sets";
import { SettingsPanel } from "./SettingsPanel";
import { isUnlocked, type Progress } from "@/lib/progress";

export function LevelSelect({
  progress,
  onPick,
  onReset,
}: {
  progress: Progress;
  onPick: (id: string) => void;
  onReset: () => void;
}) {
  const [showSettings, setShowSettings] = useState(false);
  const orderedIds = SETS.map((s) => s.id);

  return (
    <div className="relative flex aspect-[9/16] h-[100dvh] max-h-[100dvh] w-full max-w-[min(100vw,calc(100dvh*9/16))] flex-col items-center gap-[4vmin] overflow-y-auto overscroll-contain bg-[var(--ink)] px-[8%] py-[8%] text-center">
      <button
        type="button"
        aria-label="Ajustes"
        onClick={() => setShowSettings(true)}
        className="absolute top-[2.5%] right-[5%] z-10 border-[0.4vmin] border-[var(--ink)] bg-[var(--mustard)] px-[2vmin] py-[1.2vmin] text-[clamp(14px,3vmin,20px)] leading-none shadow-[0.3vmin_0.3vmin_0_var(--ink)] active:translate-x-[0.3vmin] active:translate-y-[0.3vmin] active:shadow-none"
      >
        ⚙️
      </button>
      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} onReset={onReset} />}
      <h1
        className="text-[clamp(20px,5vmin,32px)] leading-tight text-[var(--mustard)] drop-shadow-[0.3vmin_0.3vmin_0_var(--ink)]"
        style={{ fontFamily: "var(--font-pixel)" }}
      >
        Espanta Palomas
      </h1>
      <p
        className="text-[clamp(12px,2.2vmin,15px)] text-[var(--cream)]"
        style={{ fontFamily: "var(--font-body)" }}
      >
        Desliza el dedo sobre las palomas. ¡Cuanto más rápido, más estrellas!
      </p>

      <div className="flex w-full flex-1 flex-col justify-start gap-[3vmin] pb-[4vmin]">
        {SETS.map((set, i) => {
          const unlocked = isUnlocked(i, progress, orderedIds);
          const result = progress[set.id];
          return (
            <button
              key={set.id}
              type="button"
              disabled={!unlocked}
              onClick={() => onPick(set.id)}
              className="relative border-[0.6vmin] border-[var(--ink)] px-[6%] py-[5%] text-left shadow-[0.9vmin_0.9vmin_0_var(--clay)] transition-transform enabled:active:translate-x-[0.4vmin] enabled:active:translate-y-[0.4vmin] disabled:opacity-50"
              style={{ background: set.accent }}
            >
              <p
                className="text-[clamp(14px,3vmin,19px)] leading-none text-[var(--cream)] drop-shadow-[0.2vmin_0.2vmin_0_var(--ink)]"
                style={{ fontFamily: "var(--font-pixel)" }}
              >
                {unlocked ? set.name : "🔒 ???"}
              </p>
              <p
                className="mt-[1.5vmin] text-[clamp(11px,2vmin,14px)] text-[var(--cream)] opacity-90"
                style={{ fontFamily: "var(--font-body)" }}
              >
                {unlocked ? set.subtitle : "Completa el set anterior"}
              </p>
              {result && (
                <span className="absolute top-[4%] right-[4%] text-right text-[clamp(14px,3vmin,20px)] leading-tight">
                  {"⭐".repeat(result.stars)}
                  <span className="opacity-40 grayscale">{"⭐".repeat(3 - result.stars)}</span>
                  {result.best < 900 && (
                    <span
                      className="block text-[clamp(9px,1.6vmin,11px)] text-[var(--cream)]"
                      style={{ fontFamily: "var(--font-pixel)" }}
                    >
                      {result.best.toFixed(1)}s
                    </span>
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
