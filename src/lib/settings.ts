import { setMuted, setMusicEnabled, setSfxEnabled } from "./audio";

const KEY = "pigeon-game:settings";
const TUTORIAL_KEY = "pigeon-game:tutorial-seen";

export type Settings = { muted: boolean; music: boolean; sfx: boolean; vibration: boolean };

const DEFAULTS: Settings = { muted: false, music: true, sfx: true, vibration: true };

function load(): Settings {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    // ignore: fall back to defaults
  }
  return { ...DEFAULTS };
}

let current: Settings = typeof window === "undefined" ? { ...DEFAULTS } : load();

function apply(s: Settings) {
  setMuted(s.muted);
  setMusicEnabled(s.music);
  setSfxEnabled(s.sfx);
}

/** Call once at startup so saved audio preferences are in place before the first sound. */
export function initSettings() {
  apply(current);
}

export function getSettings(): Settings {
  return current;
}

export function updateSettings(patch: Partial<Settings>): Settings {
  current = { ...current, ...patch };
  apply(current);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // storage unavailable: preference lasts for this session only
  }
  return current;
}

export function hasSeenTutorial(): boolean {
  try {
    return window.localStorage.getItem(TUTORIAL_KEY) === "1";
  } catch {
    return true;
  }
}

export function markTutorialSeen() {
  try {
    window.localStorage.setItem(TUTORIAL_KEY, "1");
  } catch {
    // ignore
  }
}
