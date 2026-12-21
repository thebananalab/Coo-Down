import { useEffect, useMemo, useState } from "react";
import { LevelSelect } from "./components/LevelSelect";
import { GameBoard } from "./components/GameBoard";
import { SETS, getSet, type GameSet } from "./lib/sets";
import { loadProgress, recordResult, resetProgress, type Progress } from "./lib/progress";
import { DAILY_PREFIX, isDailyId, makeDaily } from "./lib/daily";
import { evaluateAchievements } from "./lib/achievements";
import { useT } from "./lib/i18n";

function resolveSet(id: string | null): GameSet | undefined {
  if (!id) return undefined;
  return isDailyId(id) ? makeDaily(id.slice(DAILY_PREFIX.length)) : getSet(id);
}

export default function App() {
  const t = useT();
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [run, setRun] = useState(0);
  const [toast, setToast] = useState<string[]>([]);
  const activeSet = useMemo(() => resolveSet(activeId), [activeId]);

  useEffect(() => {
    if (!toast.length) return;
    const timer = setTimeout(() => setToast([]), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const toastView = toast.length > 0 && (
    <div
      className="pointer-events-none fixed inset-x-0 top-[3%] z-50 flex flex-col items-center gap-2"
      role="status"
    >
      {toast.map((id) => (
        <div
          key={id}
          className="animate-reveal border-[0.4vmin] border-[var(--ink)] bg-[var(--mustard)] px-4 py-2 text-[12px] text-[var(--ink)] shadow-[0.3vmin_0.3vmin_0_var(--ink)]"
          style={{ fontFamily: "var(--font-pixel)" }}
        >
          🏆 {t(`ach.${id}.name`)}
        </div>
      ))}
    </div>
  );

  if (activeSet) {
    const idx = SETS.findIndex((s) => s.id === activeSet.id);
    const next = activeSet.daily ? undefined : SETS[idx + 1];
    return (
      <main className="flex min-h-[100dvh] w-full items-center justify-center bg-[var(--ink)]">
        {toastView}
        <GameBoard
          key={`${activeSet.id}:${run}`}
          set={activeSet}
          best={progress[activeSet.id]}
          hasNext={!!next}
          onExit={() => setActiveId(null)}
          onFinish={(stars, seconds, info) => {
            const updated = recordResult(activeSet.id, stars, seconds);
            setProgress(updated);
            const fresh = evaluateAchievements(updated, { stars, seconds, ...info });
            if (fresh.length) setToast(fresh);
          }}
          onReplay={() => setRun((r) => r + 1)}
          onNext={() => {
            if (next) {
              setActiveId(next.id);
              setRun((r) => r + 1);
            }
          }}
        />
      </main>
    );
  }

  return (
    <main className="flex min-h-[100dvh] w-full items-center justify-center bg-[var(--ink)]">
      {toastView}
      <LevelSelect progress={progress} onPick={setActiveId} onReset={() => setProgress(resetProgress())} />
    </main>
  );
}
