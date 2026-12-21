const KEY = "pigeon-game:v2";
const LEGACY_KEY = "pigeon-game:completed";

export type Result = { stars: 1 | 2 | 3; best: number };
export type Progress = Record<string, Result>;

export function loadProgress(): Progress {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Progress;
    }
    // Migrate the old "list of completed ids" format.
    const legacy = window.localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const ids = JSON.parse(legacy) as unknown;
      if (Array.isArray(ids)) {
        const migrated: Progress = {};
        for (const id of ids) if (typeof id === "string") migrated[id] = { stars: 1, best: 999 };
        return migrated;
      }
    }
  } catch {
    // fall through
  }
  return {};
}

function save(p: Progress) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Storage can be unavailable (private mode, quota): progress just won't persist.
  }
}

/** Records a run, keeping the best stars and best time. */
export function recordResult(id: string, stars: 1 | 2 | 3, seconds: number): Progress {
  const p = loadProgress();
  const prev = p[id];
  p[id] = {
    stars: Math.max(prev?.stars ?? 0, stars) as 1 | 2 | 3,
    best: Math.min(prev?.best ?? Infinity, seconds),
  };
  save(p);
  return p;
}

/** First level is always unlocked; the rest unlock once the previous one is completed. */
export function isUnlocked(index: number, progress: Progress, orderedIds: string[]): boolean {
  if (index === 0) return true;
  const prev = orderedIds[index - 1];
  return prev !== undefined && prev in progress;
}

export function resetProgress(): Progress {
  try {
    window.localStorage.removeItem("pigeon-game:achievements");
    window.localStorage.removeItem(KEY);
    window.localStorage.removeItem(LEGACY_KEY);
  } catch {
    // ignore
  }
  return {};
}
