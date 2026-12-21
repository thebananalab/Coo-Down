import { useState } from "react";
import { getSettings, updateSettings, type Settings } from "@/lib/settings";
import { useT } from "@/lib/i18n";

const pixel = { fontFamily: "var(--font-pixel)" } as const;
const btn =
  "border-[0.4vmin] border-[var(--ink)] bg-[var(--mustard)] px-[3vmin] py-[1.8vmin] text-[clamp(10px,2vmin,13px)] leading-none text-[var(--ink)] shadow-[0.3vmin_0.3vmin_0_var(--ink)] active:translate-x-[0.3vmin] active:translate-y-[0.3vmin] active:shadow-none";

function Row({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  const t = useT();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className="flex w-full items-center justify-between border-[0.4vmin] border-[var(--ink)] bg-[var(--cream)] px-[3vmin] py-[2vmin] text-left"
    >
      <span className="text-[clamp(10px,2vmin,13px)] text-[var(--ink)]" style={pixel}>
        {label}
      </span>
      <span
        className={`text-[clamp(10px,2vmin,13px)] ${on ? "text-[var(--hot)]" : "text-[var(--ink)] opacity-50"}`}
        style={pixel}
      >
        {on ? t("on") : t("off")}
      </span>
    </button>
  );
}

export function SettingsPanel({ onClose, onReset }: { onClose: () => void; onReset: () => void }) {
  const t = useT();
  const [s, setS] = useState<Settings>(getSettings());
  const [confirming, setConfirming] = useState(false);
  const toggle = (k: "music" | "sfx" | "vibration") => setS(updateSettings({ [k]: !s[k] }));

  return (
    <div
      className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-[2.4vmin] bg-[var(--ink)] px-[10%]"
      role="dialog"
      aria-label={t("settings.title")}
    >
      <h2 className="mb-[1vmin] text-[clamp(16px,3.6vmin,24px)] text-[var(--mustard)]" style={pixel}>
        {t("settings.title")}
      </h2>
      <Row label={t("settings.music")} on={s.music} onToggle={() => toggle("music")} />
      <Row label={t("settings.sfx")} on={s.sfx} onToggle={() => toggle("sfx")} />
      <Row label={t("settings.vibration")} on={s.vibration} onToggle={() => toggle("vibration")} />
      <button
        type="button"
        onClick={() => setS(updateSettings({ lang: s.lang === "es" ? "en" : "es" }))}
        className="flex w-full items-center justify-between border-[0.4vmin] border-[var(--ink)] bg-[var(--cream)] px-[3vmin] py-[2vmin] text-left"
      >
        <span className="text-[clamp(10px,2vmin,13px)] text-[var(--ink)]" style={pixel}>
          {t("settings.language")}
        </span>
        <span className="text-[clamp(10px,2vmin,13px)] text-[var(--hot)]" style={pixel}>
          {s.lang === "es" ? "ES" : "EN"}
        </span>
      </button>
      <button
        type="button"
        onClick={() => {
          if (confirming) {
            onReset();
            setConfirming(false);
            onClose();
          } else setConfirming(true);
        }}
        className={`${btn} mt-[2vmin] w-full ${confirming ? "!bg-[var(--hot)] !text-[var(--cream)]" : ""}`}
        style={pixel}
      >
        {confirming ? t("settings.sure") : t("settings.reset")}
      </button>
      <button type="button" onClick={onClose} className={`${btn} w-full`} style={pixel}>
        {t("btn.close")}
      </button>
    </div>
  );
}
