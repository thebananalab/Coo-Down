import { ACHIEVEMENTS, loadUnlocked } from "@/lib/achievements";
import { useT } from "@/lib/i18n";

const pixel = { fontFamily: "var(--font-pixel)" } as const;

export function AchievementsPanel({ onClose }: { onClose: () => void }) {
  const t = useT();
  const unlocked = new Set(loadUnlocked());
  return (
    <div
      className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-[2vmin] bg-[var(--ink)] px-[8%]"
      role="dialog"
      aria-label={t("ach.title")}
    >
      <h2 className="mb-[1vmin] text-[clamp(16px,3.6vmin,24px)] text-[var(--mustard)]" style={pixel}>
        {t("ach.title")} {unlocked.size}/{ACHIEVEMENTS.length}
      </h2>
      {ACHIEVEMENTS.map((a) => {
        const on = unlocked.has(a.id);
        return (
          <div
            key={a.id}
            className={`flex w-full items-center gap-[3vmin] border-[0.4vmin] border-[var(--ink)] bg-[var(--cream)] px-[3vmin] py-[1.8vmin] ${on ? "" : "opacity-50"}`}
          >
            <span className="text-[clamp(18px,4vmin,28px)]">{on ? "🏆" : "🔒"}</span>
            <span className="flex flex-col gap-[0.8vmin] text-left">
              <span className="text-[clamp(9px,1.9vmin,12px)] text-[var(--ink)]" style={pixel}>
                {t(`ach.${a.id}.name`)}
              </span>
              <span className="text-[clamp(10px,1.9vmin,13px)] text-[var(--ink)]/80" style={{ fontFamily: "var(--font-body)" }}>
                {t(`ach.${a.id}.desc`)}
              </span>
            </span>
          </div>
        );
      })}
      <button
        type="button"
        onClick={onClose}
        className="mt-[1vmin] w-full border-[0.4vmin] border-[var(--ink)] bg-[var(--mustard)] px-[3vmin] py-[1.8vmin] text-[clamp(10px,2vmin,13px)] leading-none text-[var(--ink)] shadow-[0.3vmin_0.3vmin_0_var(--ink)]"
        style={pixel}
      >
        {t("btn.close")}
      </button>
    </div>
  );
}
