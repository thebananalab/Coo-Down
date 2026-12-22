import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BACKGROUNDS } from "./backgrounds";
import { makeBirdsForSet } from "@/lib/birds";
import { BOARD_H, farewell, makeFlock, rattle, scare, step, swept, type Flock } from "@/lib/flock";
import { drawFlock, loadArt, type Art } from "@/lib/flockArt";
import { DECOY_PENALTY, GOLDEN_BONUS, parTimes, requiredCount, starsFor, type GameSet } from "@/lib/sets";
import type { Result } from "@/lib/progress";
import { playBuzz, playCoin, playCoo, playFanfare, playFlap, playThud, startMusic } from "@/lib/audio";
import { track } from "@/lib/analytics";
import { useT } from "@/lib/i18n";
import { gameUrl, makeShareCard, shareImage, shareLink, type ShareOutcome } from "@/lib/share";
import { challengeUrl, roundTime, type Challenge } from "@/lib/challenge";
import { DAILY_PREFIX, dailyNumber } from "@/lib/daily";
import { getSettings, hasSeenTutorial, markTutorialSeen, updateSettings } from "@/lib/settings";

const COMBO_WINDOW_MS = 650;
const HIT_PADDING_PX = 10; // forgiving hitbox: fat fingers, small pigeons

type Puff = { id: number; x: number; y: number; label?: string | undefined; tone?: "good" | "bad" | "gold" | undefined };

const TONE: Record<NonNullable<Puff["tone"]>, string> = {
  good: "text-[var(--mustard)]",
  bad: "text-[#ff5a6e]",
  gold: "text-[#ffd24d]",
};

const pixel = { fontFamily: "var(--font-pixel)" } as const;
const btn =
  "pointer-events-auto border-[0.4vmin] border-[var(--ink)] bg-[var(--mustard)] px-[clamp(8px,1.8vmin,14px)] py-[clamp(4px,1vmin,8px)] text-[clamp(11px,2vmin,14px)] leading-none text-[var(--ink)] shadow-[0.3vmin_0.3vmin_0_var(--ink)] active:translate-x-[0.3vmin] active:translate-y-[0.3vmin] active:shadow-none";

function vibrate(pattern: number | number[]) {
  if (!getSettings().vibration) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // unsupported (iOS Safari): silently skip
  }
}

export function GameBoard({
  set,
  best,
  challenge,
  quick = false,
  hasNext,
  onFinish,
  onReplay,
  onNext,
  onExit,
}: {
  set: GameSet;
  best?: Result | undefined;
  /** Time to beat, when the level was opened from a friend's link. */
  challenge?: Challenge | null | undefined;
  /** Replaying: the flock comes back faster. */
  quick?: boolean;
  hasNext: boolean;
  onFinish: (stars: 1 | 2 | 3, seconds: number, info: { maxCombo: number; perfect: boolean }) => void;
  onReplay: () => void;
  onNext: () => void;
  onExit: () => void;
}) {
  const t = useT();
  const birds = useMemo(() => makeBirdsForSet(set), [set]);
  const par = useMemo(() => parTimes(set), [set]);
  const required = useMemo(() => requiredCount(set.mix), [set]);
  const decoys = set.mix.decoy ?? 0;
  // Links and the daily can be someone's very first level: explain every special pigeon in it.
  const tips = useMemo(
    () =>
      challenge || set.daily
        ? (["decoy", "fat", "golden"] as const).filter((k) => set.mix[k]).map((k) => `tip.${k}`)
        : (set.tips ?? []),
    [challenge, set],
  );
  const Background = BACKGROUNDS[set.world];

  const [scaredCount, setScaredCount] = useState(0);
  const [puffs, setPuffs] = useState<Puff[]>([]);
  const [muted, setMutedState] = useState(() => getSettings().muted);
  const [showTutorial, setShowTutorial] = useState(() => !hasSeenTutorial());
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<{
    stars: 1 | 2 | 3;
    seconds: number;
    maxCombo: number;
    perfect: boolean;
  } | null>(null);
  const [adjust, setAdjust] = useState(0);
  const [shareMsg, setShareMsg] = useState<{ on: "link" | "image"; text: string } | null>(null);
  const [card, setCard] = useState<Blob | null>(null);

  const scaredRef = useRef<Set<number>>(new Set());
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [showResult, setShowResult] = useState(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const fingerRef = useRef<HTMLDivElement>(null);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const startedAt = useRef<number | null>(null);
  const puffId = useRef(0);
  const adjustRef = useRef(0);
  const perfectRef = useRef(true);
  const hpRef = useRef<Map<number, number>>(new Map());
  const lastHitRef = useRef<Map<number, number>>(new Map());
  const combo = useRef({ n: 0, t: 0, max: 0 });

  const done = result !== null;

  const [flock] = useState<Flock>(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return makeFlock(birds, set.perches, calm ? "none" : quick ? "quick" : "full");
  });

  // The flock runs and is painted outside React, once per screen refresh.
  useEffect(() => {
    if (import.meta.env.DEV) (window as unknown as { __flock: Flock }).__flock = flock;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let art: Art | null = null;
    loadArt().then((a) => (art = a), () => {});
    let frame = 0;
    let last = performance.now();
    let coo = 2.5;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!art) return;
      // Two small steps keep fast moves smooth on slow phones.
      step(flock, dt / 2);
      step(flock, dt / 2);
      coo -= dt;
      if (coo <= 0) {
        coo = 3 + Math.random() * 5;
        if (flock.birds.some((b) => b.mode === "perch")) playCoo();
      }
      const w = Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2));
      const h = Math.round((w * BOARD_H) / 100);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.setTransform(w / 100, 0, 0, w / 100, 0, 0);
      drawFlock(ctx, art, flock, set.world === "tejados");
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [flock, set.world]);

  // Let the last pigeons fly off before covering the scene with the result.
  useEffect(() => {
    if (!result) return;
    farewell(flock);
    const timer = setTimeout(() => setShowResult(true), 850);
    return () => clearTimeout(timer);
  }, [result, flock]);

  // Draw the share card as soon as there is a result, so it is ready when the button is tapped.
  useEffect(() => {
    if (!result) return;
    let live = true;
    void makeShareCard(set, result).then((b) => {
      if (live) setCard(b);
    });
    return () => {
      live = false;
    };
  }, [result, set]);

  const share = async (on: "link" | "image") => {
    if (!result) return;
    const text = t(set.daily ? "share.daily" : "share.text", {
      n: required,
      t: roundTime(result.seconds).toFixed(1),
      stars: "⭐".repeat(result.stars),
      d: set.daily ? dailyNumber(set.id.slice(DAILY_PREFIX.length)) : 0,
    });
    const url = challengeUrl(gameUrl(), { id: set.id, seconds: result.seconds });
    let outcome: ShareOutcome;
    if (on === "link") outcome = await shareLink(text, url, t("share.manual"));
    else if (card) outcome = await shareImage(card, text, url);
    else return;
    if (outcome !== "cancelled") track(challenge ? "reto_devuelto" : "reto_enviado");
    const msg = outcome === "copied" ? t("btn.copied") : outcome === "saved" ? t("btn.saved") : null;
    if (msg) {
      setShareMsg({ on, text: msg });
      setTimeout(() => setShareMsg(null), 1800);
    }
  };

  // Live timer (only ticks once the first touch happened and until the level is cleared).
  useEffect(() => {
    if (done) return;
    const iv = setInterval(() => {
      if (startedAt.current !== null) setElapsed((performance.now() - startedAt.current) / 1000);
    }, 100);
    return () => clearInterval(iv);
  }, [done]);

  // Pause the clock while the app is in the background so switching apps doesn't cost stars.
  const pausedAt = useRef<number | null>(null);
  useEffect(() => {
    const onVis = () => {
      if (startedAt.current === null) return;
      if (document.hidden) pausedAt.current = performance.now();
      else if (pausedAt.current !== null) {
        startedAt.current += performance.now() - pausedAt.current;
        pausedAt.current = null;
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  /** Floating label over a bird. */
  const addPuff = useCallback(
    (id: number, label: string | undefined, tone?: Puff["tone"]) => {
      const b = flock.birds[id];
      if (!label || !b) return;
      const pid = puffId.current++;
      const y = ((b.fy - b.z - b.size * 0.6) / BOARD_H) * 100;
      setPuffs((prev) => [...prev, { id: pid, x: Math.min(Math.max(b.fx, 8), 92), y, label, tone }]);
      setTimeout(() => setPuffs((p) => p.filter((x) => x.id !== pid)), 800);
    },
    [flock],
  );

  /** A swipe touched a bird. What happens depends on its kind. */
  const hit = useCallback(
    (id: number, dirX: number) => {
      const bird = birds[id];
      if (!bird || scaredRef.current.has(id)) return;
      const now = performance.now();
      const gap = bird.kind === "decoy" ? 700 : 300;
      if (now - (lastHitRef.current.get(id) ?? -1e9) < gap) return;
      lastHitRef.current.set(id, now);

      if (startedAt.current === null) startedAt.current = now;
      if (!hasSeenTutorial()) markTutorialSeen();
      setShowTutorial(false);
      const c = combo.current;

      // White dove: leave it alone.
      if (bird.kind === "decoy") {
        perfectRef.current = false;
        c.n = 0;
        adjustRef.current += DECOY_PENALTY;
        setAdjust(adjustRef.current);
        rattle(flock, id, dirX);
        addPuff(id, `+${DECOY_PENALTY}s`, "bad");
        playBuzz();
        vibrate(40);
        return;
      }

      // Fat pigeon: first swipe only rattles it.
      const left = (hpRef.current.get(id) ?? bird.hp) - 1;
      hpRef.current.set(id, left);
      if (left > 0) {
        rattle(flock, id, dirX);
        addPuff(id, "!", "good");
        playThud();
        vibrate(16);
        return;
      }

      scaredRef.current.add(id);
      c.n = now - c.t <= COMBO_WINDOW_MS ? c.n + 1 : 1;
      c.t = now;
      c.max = Math.max(c.max, c.n);

      let label = c.n >= 2 ? `x${c.n}` : undefined;
      let tone: Puff["tone"] = "good";
      if (bird.kind === "golden") {
        adjustRef.current -= GOLDEN_BONUS;
        setAdjust(adjustRef.current);
        label = `-${GOLDEN_BONUS}s`;
        tone = "gold";
        playCoin();
      } else {
        playFlap();
      }

      setScaredCount(scaredRef.current.size);
      vibrate(c.n >= 3 ? 18 : 10);
      addPuff(id, label, tone);
      scare(flock, id, dirX);

      if (scaredRef.current.size >= required) {
        const raw = (now - (startedAt.current ?? now)) / 1000;
        const seconds = Math.max(0.5, raw + adjustRef.current);
        const stars = starsFor(set, seconds);
        setElapsed(seconds - adjustRef.current);
        setResult({ stars, seconds, maxCombo: c.max, perfect: perfectRef.current });
        onFinish(stars, seconds, { maxCombo: c.max, perfect: perfectRef.current });
        playFanfare();
        vibrate([40, 40, 80]);
      }
    },
    [birds, set, required, onFinish, addPuff, flock],
  );

  /** Hit-test the whole swipe segment (not just the endpoint) so fast flicks can't skip over birds. */
  const sweep = (x0: number, y0: number, x1: number, y1: number) => {
    const r = boardRef.current?.getBoundingClientRect();
    if (!r) return;
    const u = 100 / r.width;
    const len = Math.hypot(x1 - x0, y1 - y0);
    const dirX = len > 1 ? (x1 - x0) / len : 0;
    const ids = swept(flock, (x0 - r.left) * u, (y0 - r.top) * u, (x1 - r.left) * u, (y1 - r.top) * u, HIT_PADDING_PX * u);
    for (const id of ids) hit(id, dirX);
  };

  const moveFinger = (x: number, y: number, visible: boolean) => {
    const f = fingerRef.current;
    const board = boardRef.current;
    if (!f || !board) return;
    const r = board.getBoundingClientRect();
    f.style.transform = `translate(${x - r.left}px, ${y - r.top}px) translate(-50%, -50%)`;
    f.style.opacity = visible ? "1" : "0";
    flock.finger = visible ? { x: ((x - r.left) * 100) / r.width, y: ((y - r.top) * 100) / r.width } : null;
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (done) return;
    startMusic();
    lastPoint.current = { x: e.clientX, y: e.clientY };
    moveFinger(e.clientX, e.clientY, true);
    sweep(e.clientX, e.clientY, e.clientX, e.clientY);
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (done || !lastPoint.current) return;
    // Mouse: only while a button is held. Touch/pen: a move only fires while in contact.
    if (e.pointerType === "mouse" && e.buttons === 0) {
      lastPoint.current = null;
      moveFinger(e.clientX, e.clientY, false);
      return;
    }
    // Coalesced events keep the path smooth on fast swipes.
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [];
    const pts = events.length ? events : [e.nativeEvent];
    for (const p of pts) {
      const prev = lastPoint.current;
      if (!prev) break;
      sweep(prev.x, prev.y, p.clientX, p.clientY);
      lastPoint.current = { x: p.clientX, y: p.clientY };
    }
    moveFinger(e.clientX, e.clientY, true);
  };

  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    lastPoint.current = null;
    moveFinger(e.clientX, e.clientY, false);
  };

  // Seconds faster than the friend (negative: slower).
  const versus = challenge && result ? roundTime(challenge.seconds - roundTime(result.seconds)) : 0;
  const shownTime = Math.max(0, elapsed + adjust);
  const liveStars = starsFor(set, shownTime);
  const stars = result?.stars ?? liveStars;

  return (
    <div
      ref={boardRef}
      className="relative aspect-[9/16] overflow-hidden select-none"
      style={{
        // Always an exact 9:16 board (letterboxed on other screens) so the artwork lines up with the perches.
        width: "min(100vw, calc(100dvh * 9 / 16))",
        touchAction: "none",
        WebkitTouchCallout: "none",
        WebkitUserSelect: "none",
      }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={onUp}
      onContextMenu={(e) => e.preventDefault()}
    >
      {Background ? <Background /> : null}

      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-20 flex h-[9%] items-center justify-between gap-2 border-b-[0.4vmin] border-[var(--ink)] bg-[var(--cream)]/90 px-3"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onExit}
          className={btn}
          style={pixel}
          aria-label={t("aria.back")}
        >
          ←
        </button>
        <div className="flex flex-col items-center gap-[0.6vmin]">
          <p className="text-[clamp(11px,2.2vmin,15px)] leading-none text-[var(--ink)]" style={pixel}>
            {scaredCount}/{required} · {shownTime.toFixed(1)}s
          </p>
          <p className="text-[clamp(11px,2.2vmin,15px)] leading-none" aria-label={`${stars} estrellas`}>
            {[1, 2, 3].map((n) => (
              <span key={n} className={n <= stars ? "" : "opacity-25 grayscale"}>
                ⭐
              </span>
            ))}
          </p>
        </div>
        <button
          type="button"
          aria-label={muted ? t("aria.unmute") : t("aria.mute")}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => {
            startMusic();
            const next = !muted;
            setMutedState(next);
            updateSettings({ muted: next });
          }}
          className={btn}
          style={pixel}
        >
          {muted ? "🔇" : "🔊"}
        </button>
      </div>

      {showTutorial && !done && (
        <div
          className="animate-hand pointer-events-none absolute z-20 text-[clamp(30px,8vmin,56px)] leading-none drop-shadow-[0.3vmin_0.3vmin_0_var(--ink)]"
          style={
            {
              top: `${set.perches[0]!.y + 1}%`,
              "--x0": `${set.perches[0]!.xStart}%`,
              "--x1": `${set.perches[0]!.xEnd}%`,
            } as React.CSSProperties
          }
          aria-hidden="true"
        >
          👆
        </div>
      )}

      {startedAt.current === null && !done && (
        <p
          className="animate-reveal pointer-events-none absolute inset-x-0 bottom-[4%] z-20 bg-[var(--ink)]/70 px-6 py-[1.6vmin] text-center text-[clamp(10px,2vmin,13px)] leading-relaxed text-[var(--cream)] drop-shadow-[0.2vmin_0.2vmin_0_var(--ink)]"
          style={pixel}
        >
          {challenge && (
            <span className="mb-[1vmin] block text-[clamp(12px,2.8vmin,18px)] text-[var(--mustard)]">
              {t("vs.target", { t: challenge.seconds.toFixed(1) })}
            </span>
          )}
          {t("hint.swipe")}
          <br />
          <span className="opacity-80">{t("hint.stars", { a: par.three, b: par.two })}</span>
          {tips.map((k) => (
            <span key={k} className="block text-[1.15em] leading-snug text-[var(--mustard)]" style={{ fontFamily: "var(--font-body)" }}>
              {t(k)}
            </span>
          ))}
          {best && best.best < 900 && (
            <>
              <br />
              <span className="opacity-80">{t("hint.best", { t: best.best.toFixed(1) })}</span>
            </>
          )}
        </p>
      )}

      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-10 h-full w-full" aria-hidden="true" />

      {puffs.map((p) => (
        <div
          key={p.id}
          className="pointer-events-none absolute z-10 ml-[-4%] h-[8%] w-[8%]"
          style={{ left: `${p.x}%`, top: `${p.y}%` }}
        >
          {p.label && (
            <span
              className={`animate-combo absolute -top-[60%] left-1/2 -translate-x-1/2 text-[clamp(12px,2.8vmin,20px)] whitespace-nowrap drop-shadow-[0.25vmin_0.25vmin_0_var(--ink)] ${TONE[p.tone ?? "good"]}`}
              style={pixel}
            >
              {p.label}
            </span>
          )}
        </div>
      ))}

      <div
        ref={fingerRef}
        className="pointer-events-none absolute top-0 left-0 z-20 h-[7vmin] w-[7vmin] rounded-full border-[0.5vmin] border-[var(--cream)]/70 bg-[var(--cream)]/20 opacity-0 transition-opacity duration-150"
      />

      {showResult && result && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-[3vmin] bg-[var(--ink)]/80 px-6 text-center">
          <p
            className="animate-reveal text-[clamp(20px,5vmin,34px)] leading-none text-[var(--mustard)] drop-shadow-[0.3vmin_0.3vmin_0_var(--ink)]"
            style={pixel}
          >
            {t("done.title")}
          </p>
          <div className="flex gap-[2vmin]">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`animate-star-pop text-[clamp(26px,6vmin,40px)] ${n <= result.stars ? "" : "opacity-25 grayscale"}`}
                style={{ animationDelay: `${n * 0.15}s` }}
              >
                ⭐
              </span>
            ))}
          </div>
          <p className="text-[clamp(11px,2.2vmin,15px)] leading-relaxed text-[var(--cream)]" style={pixel}>
            {roundTime(result.seconds).toFixed(1)}s
            {best && result.seconds <= best.best + 0.001 && (
              <span className="text-[var(--mustard)]"> {t("done.best")}</span>
            )}
            <br />
            {t("done.combo", { n: result.maxCombo })}
            {set.daily && (
              <>
                <br />
                {t("daily.tomorrow")}
              </>
            )}
            {result.perfect && decoys > 0 && (
              <>
                <br />
                <span className="text-[var(--mustard)]">{t("done.perfect")}</span>
              </>
            )}
          </p>
          {challenge && (
            <p
              className="animate-reveal bg-[var(--hot)] px-4 py-2 text-[clamp(12px,2.6vmin,17px)] leading-relaxed text-[var(--cream)]"
              style={pixel}
            >
              {versus > 0
                ? t("vs.win", { d: versus.toFixed(1) })
                : versus < 0
                  ? t("vs.lose", { d: (-versus).toFixed(1) })
                  : t("vs.tie")}
            </p>
          )}
          <div className="mt-[2vmin] flex w-full max-w-[70%] flex-col gap-[2vmin]">
            {hasNext && (
              <button type="button" onClick={onNext} className={`${btn} py-[clamp(8px,1.8vmin,14px)]`} style={pixel}>
                {t("btn.next")}
              </button>
            )}
            <button type="button" onClick={onReplay} className={`${btn} py-[clamp(8px,1.8vmin,14px)]`} style={pixel}>
              {result.stars < 3 ? t("btn.retry") : t("btn.again")}
            </button>
            <button
              type="button"
              onClick={() => void share("link")}
              className={`${btn} !bg-[var(--hot)] !text-[var(--cream)] py-[clamp(10px,2.2vmin,16px)]`}
              style={pixel}
            >
              {shareMsg?.on === "link" ? shareMsg.text : t(challenge ? "btn.rematch" : "btn.challenge")}
            </button>
            <div className="grid grid-cols-2 gap-[2vmin]">
              <button
                type="button"
                disabled={!card}
                onClick={() => void share("image")}
                className={`${btn} py-[clamp(8px,1.8vmin,14px)] disabled:opacity-50`}
                style={pixel}
              >
                {shareMsg?.on === "image" ? shareMsg.text : t("btn.image")}
              </button>
              <button type="button" onClick={onExit} className={`${btn} py-[clamp(8px,1.8vmin,14px)]`} style={pixel}>
                {t("btn.map")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
