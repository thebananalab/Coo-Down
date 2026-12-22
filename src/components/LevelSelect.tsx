import { useState } from "react";
import { SETS, WORLDS, WORLD_ACCENT } from "@/lib/sets";
import { isUnlocked, type Progress } from "@/lib/progress";
import { dailyId, dailyNumber, dailyStreak, dateKey } from "@/lib/daily";
import { useT } from "@/lib/i18n";
import { SettingsPanel } from "./SettingsPanel";
import { AchievementsPanel } from "./AchievementsPanel";

const pixel = { fontFamily: "var(--font-pixel)" } as const;
const corner =
  "z-10 border-[0.4vmin] border-[var(--ink)] bg-[var(--mustard)] px-[2vmin] py-[1.2vmin] text-[clamp(14px,3vmin,20px)] leading-none shadow-[0.3vmin_0.3vmin_0_var(--ink)] active:translate-x-[0.3vmin] active:translate-y-[0.3vmin] active:shadow-none";

function Stars({ n }: { n: number }) {
  return (
    <span className="text-[clamp(10px,2.2vmin,15px)] leading-none">
      {"⭐".repeat(n)}
      <span className="opacity-30 grayscale">{"⭐".repeat(3 - n)}</span>
    </span>
  );
}

export function LevelSelect({
  progress,
  onPick,
  onReset,
}: {
  progress: Progress;
  onPick: (id: string) => void;
  onReset: () => void;
}) {
  const t = useT();
  const [panel, setPanel] = useState<"settings" | "achievements" | null>(null);
  const orderedIds = SETS.map((s) => s.id);
  const today = dateKey();
  const dailyDone = progress[dailyId(today)];
  const streak = dailyStreak(progress, today);

  return (
    <div className="relative flex aspect-[9/16] w-full flex-col items-center gap-[3vmin] overflow-y-auto overscroll-contain bg-[var(--ink)] px-[7%] py-[6%] text-center"
      style={{ width: "min(100vw, calc(100dvh * 9 / 16))" }}
    >
      <div className="absolute top-[2%] right-[4%] flex gap-[1.6vmin]">
        <button type="button" aria-label={t("aria.achievements")} onClick={() => setPanel("achievements")} className={corner}>
          🏆
        </button>
        <button type="button" aria-label={t("aria.settings")} onClick={() => setPanel("settings")} className={corner}>
          ⚙️
        </button>
      </div>
      {panel === "settings" && <SettingsPanel onClose={() => setPanel(null)} onReset={onReset} />}
      {panel === "achievements" && <AchievementsPanel onClose={() => setPanel(null)} />}

      <h1
        className="mt-[5vmin] text-[clamp(20px,5vmin,32px)] leading-tight text-[var(--mustard)] drop-shadow-[0.3vmin_0.3vmin_0_var(--ink)]"
        style={pixel}
      >
        {t("app.title")}
      </h1>
      <p className="text-[clamp(12px,2.2vmin,15px)] text-[var(--cream)]" style={{ fontFamily: "var(--font-body)" }}>
        {t("menu.sub")}
      </p>

      {/* Daily challenge */}
      <button
        type="button"
        onClick={() => onPick(dailyId(today))}
        className="relative w-full border-[0.6vmin] border-[var(--ink)] bg-[var(--hot)] px-[5%] py-[3.5vmin] text-left shadow-[0.9vmin_0.9vmin_0_var(--clay)] active:translate-x-[0.4vmin] active:translate-y-[0.4vmin]"
      >
        <p className="text-[clamp(13px,2.8vmin,18px)] leading-none text-[var(--cream)] drop-shadow-[0.2vmin_0.2vmin_0_var(--ink)]" style={pixel}>
          📅 {t("daily.title")} #{dailyNumber(today)}
        </p>
        <p className="mt-[1.5vmin] text-[clamp(11px,2vmin,14px)] text-[var(--cream)]" style={{ fontFamily: "var(--font-body)" }}>
          {dailyDone ? t("daily.done") : t("daily.sub")}
          {streak > 0 && <span className="ml-2 font-semibold">{t("daily.streak", { n: streak })}</span>}
        </p>
        {dailyDone && (
          <span className="absolute top-[10%] right-[4%]">
            <Stars n={dailyDone.stars} />
          </span>
        )}
      </button>

      {WORLDS.map((world) => {
        const levels = SETS.filter((s) => s.world === world);
        const earned = levels.reduce((n, s) => n + (progress[s.id]?.stars ?? 0), 0);
        return (
          <section key={world} className="w-full">
            <div className="mb-[1.6vmin] flex items-baseline justify-between">
              <h2 className="text-[clamp(11px,2.4vmin,16px)] text-[var(--cream)]" style={pixel}>
                {t(`world.${world}`)}
              </h2>
              <span className="text-[clamp(9px,1.8vmin,12px)] text-[var(--mustard)]" style={pixel}>
                ⭐ {earned}/{levels.length * 3}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-[2.4vmin]">
              {levels.map((set) => {
                const index = orderedIds.indexOf(set.id);
                const unlocked = isUnlocked(index, progress, orderedIds);
                const result = progress[set.id];
                return (
                  <button
                    key={set.id}
                    type="button"
                    disabled={!unlocked}
                    aria-label={t("level.n", { n: set.n })}
                    onClick={() => onPick(set.id)}
                    className="flex aspect-square flex-col items-center justify-center gap-[1vmin] border-[0.5vmin] border-[var(--ink)] shadow-[0.7vmin_0.7vmin_0_var(--clay)] transition-transform enabled:active:translate-x-[0.4vmin] enabled:active:translate-y-[0.4vmin] disabled:opacity-45"
                    style={{ background: WORLD_ACCENT[world] }}
                  >
                    <span className="text-[clamp(16px,3.6vmin,24px)] leading-none text-[var(--cream)] drop-shadow-[0.2vmin_0.2vmin_0_var(--ink)]" style={pixel}>
                      {unlocked ? set.n : "🔒"}
                    </span>
                    {result && <Stars n={result.stars} />}
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
