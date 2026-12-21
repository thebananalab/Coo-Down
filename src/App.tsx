import { useMemo, useState } from "react";
import { LevelSelect } from "./components/LevelSelect";
import { GameBoard } from "./components/GameBoard";
import { SETS, getSet } from "./lib/sets";
import { loadProgress, recordResult, resetProgress, type Progress } from "./lib/progress";

export default function App() {
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [run, setRun] = useState(0);
  const activeSet = useMemo(() => (activeId ? getSet(activeId) : undefined), [activeId]);

  if (activeSet) {
    const idx = SETS.findIndex((s) => s.id === activeSet.id);
    const next = SETS[idx + 1];
    return (
      <main className="flex min-h-[100dvh] w-full items-center justify-center bg-[var(--ink)]">
        <GameBoard
          key={`${activeSet.id}:${run}`}
          set={activeSet}
          best={progress[activeSet.id]}
          hasNext={!!next}
          onExit={() => setActiveId(null)}
          onFinish={(stars, seconds) => setProgress(recordResult(activeSet.id, stars, seconds))}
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
      <LevelSelect progress={progress} onPick={setActiveId} onReset={() => setProgress(resetProgress())} />
    </main>
  );
}
