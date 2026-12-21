import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlapDove, PixelDove } from "./PixelDove";
import { BACKGROUNDS } from "./backgrounds";
import { makeBirdsForSet } from "@/lib/birds";
import { parTimes, starsFor, type GameSet } from "@/lib/sets";
import type { Result } from "@/lib/progress";
import { playFanfare, playFlap, startMusic } from "@/lib/audio";
import { getSettings, hasSeenTutorial, markTutorialSeen, updateSettings } from "@/lib/settings";

const COMBO_WINDOW_MS = 650;
const HIT_PADDING_PX = 10; // forgiving hitbox: fat fingers, small pigeons

type Puff = { id: number; x: number; y: number; label?: string | undefined };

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
  hasNext,
  onFinish,
  onReplay,
  onNext,
  onExit,
}: {
  set: GameSet;
  best?: Result | undefined;
  hasNext: boolean;
  onFinish: (stars: 1 | 2 | 3, seconds: number) => void;
  onReplay: () => void;
  onNext: () => void;
  onExit: () => void;
}) {
  const birds = useMemo(() => makeBirdsForSet(set), [set]);
  const par = useMemo(() => parTimes(set), [set]);
  const Background = BACKGROUNDS[set.bg];

  const [scaredCount, setScaredCount] = useState(0);
  const [scared, setScared] = useState<Set<number>>(() => new Set());
  const [puffs, setPuffs] = useState<Puff[]>([]);
  const [muted, setMutedState] = useState(() => getSettings().muted);
  const [showTutorial, setShowTutorial] = useState(() => !hasSeenTutorial());
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<{ stars: 1 | 2 | 3; seconds: number; maxCombo: number } | null>(null);

  const scaredRef = useRef<Set<number>>(new Set());
  const birdEls = useRef<Map<number, HTMLDivElement>>(new Map());
  const boardRef = useRef<HTMLDivElement>(null);
  const fingerRef = useRef<HTMLDivElement>(null);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const startedAt = useRef<number | null>(null);
  const puffId = useRef(0);
  const combo = useRef({ n: 0, t: 0, max: 0 });

  const done = result !== null;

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

  const scare = useCallback(
    (id: number) => {
      const bird = birds[id];
      if (!bird || scaredRef.current.has(id)) return;
      scaredRef.current.add(id);

      const now = performance.now();
      if (startedAt.current === null) startedAt.current = now;
      const c = combo.current;
      c.n = now - c.t <= COMBO_WINDOW_MS ? c.n + 1 : 1;
      c.t = now;
      c.max = Math.max(c.max, c.n);

      if (!hasSeenTutorial()) markTutorialSeen();
      setShowTutorial(false);
      setScared(new Set(scaredRef.current));
      setScaredCount(scaredRef.current.size);
      playFlap();
      vibrate(c.n >= 3 ? 18 : 10);

      const pid = puffId.current++;
      setPuffs((prev) => [...prev, { id: pid, x: bird.x, y: bird.y, label: c.n >= 2 ? `x${c.n}` : undefined }]);
      setTimeout(() => setPuffs((p) => p.filter((x) => x.id !== pid)), 700);

      if (scaredRef.current.size >= birds.length) {
        const seconds = (now - (startedAt.current ?? now)) / 1000;
        const stars = starsFor(set, seconds);
        setElapsed(seconds);
        setResult({ stars, seconds, maxCombo: c.max });
        onFinish(stars, seconds);
        playFanfare();
        vibrate([40, 40, 80]);
      }
    },
    [birds, set, onFinish],
  );

  /** Hit-test a swipe segment (not just the endpoint) so fast flicks can't skip over birds. */
  const sweep = (x0: number, y0: number, x1: number, y1: number) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8));
    for (const [id, el] of birdEls.current) {
      if (scaredRef.current.has(id)) continue;
      const r = el.getBoundingClientRect();
      const l = r.left - HIT_PADDING_PX;
      const rt = r.right + HIT_PADDING_PX;
      const t = r.top - HIT_PADDING_PX;
      const b = r.bottom + HIT_PADDING_PX;
      for (let s = 0; s <= steps; s++) {
        const px = x0 + ((x1 - x0) * s) / steps;
        const py = y0 + ((y1 - y0) * s) / steps;
        if (px >= l && px <= rt && py >= t && py <= b) {
          scare(id);
          break;
        }
      }
    }
  };

  const moveFinger = (x: number, y: number, visible: boolean) => {
    const f = fingerRef.current;
    const board = boardRef.current;
    if (!f || !board) return;
    const r = board.getBoundingClientRect();
    f.style.transform = `translate(${x - r.left}px, ${y - r.top}px) translate(-50%, -50%)`;
    f.style.opacity = visible ? "1" : "0";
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

  const liveStars = starsFor(set, elapsed);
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
          aria-label="Volver al mapa"
        >
          ←
        </button>
        <div className="flex flex-col items-center gap-[0.6vmin]">
          <p className="text-[clamp(11px,2.2vmin,15px)] leading-none text-[var(--ink)]" style={pixel}>
            {scaredCount}/{birds.length} · {elapsed.toFixed(1)}s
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
          aria-label={muted ? "Activar sonido" : "Silenciar sonido"}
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
          Desliza para espantarlas
          <br />
          <span className="opacity-80">
            ⭐⭐⭐ en {par.three}s · ⭐⭐ en {par.two}s
          </span>
          {best && best.best < 900 && (
            <>
              <br />
              <span className="opacity-80">Tu récord: {best.best.toFixed(1)}s</span>
            </>
          )}
        </p>
      )}

      {birds.map((b) => {
        const gone = scared.has(b.id);
        return (
          <div
            key={b.id}
            ref={(el) => {
              if (el) birdEls.current.set(b.id, el);
              else birdEls.current.delete(b.id);
            }}
            className={`pointer-events-none absolute z-10 ${gone ? "animate-shoo" : ""}`}
            style={
              {
                left: `${b.x}%`,
                top: `${b.y}%`,
                width: `${b.size}%`,
                // b.x is the bird's horizontal center; shift via margin rather than
                // transform so it doesn't fight the shoo/rotate animation transform.
                marginLeft: `${-b.size / 2}%`,
                "--rot": `${b.rot}deg`,
                "--fx": b.fx,
                "--fy": b.fy,
                "--fr": b.fr,
                transform: `rotate(${b.rot}deg)`,
              } as React.CSSProperties
            }
          >
            <div
              className={gone ? "" : "animate-idle"}
              style={{ ["--dur" as string]: `${b.dur}s`, animationDelay: `${b.delay}s` }}
            >
              {gone ? (
                // The flap strip faces right: mirror it when the bird flies off to the left.
                <FlapDove flip={parseFloat(b.fx) < 0} className="w-full" />
              ) : (
                <PixelDove pose={b.pose} flip={b.flip} className="w-full" />
              )}
            </div>
          </div>
        );
      })}

      {puffs.map((p) => (
        <div
          key={p.id}
          className="pointer-events-none absolute z-10 ml-[-4%] h-[8%] w-[8%]"
          style={{ left: `${p.x}%`, top: `${p.y}%` }}
        >
          <div
            className="animate-puff h-full w-full rounded-full"
            style={{ background: "radial-gradient(circle, var(--sand) 0 40%, transparent 70%)" }}
          />
          {p.label && (
            <span
              className="animate-combo absolute -top-[60%] left-1/2 -translate-x-1/2 text-[clamp(12px,2.8vmin,20px)] whitespace-nowrap text-[var(--mustard)] drop-shadow-[0.25vmin_0.25vmin_0_var(--ink)]"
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

      {done && result && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-[3vmin] bg-[var(--ink)]/80 px-6 text-center">
          <p
            className="animate-reveal text-[clamp(20px,5vmin,34px)] leading-none text-[var(--mustard)] drop-shadow-[0.3vmin_0.3vmin_0_var(--ink)]"
            style={pixel}
          >
            ¡Nivel completado!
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
            {result.seconds.toFixed(1)}s
            {best && result.seconds <= best.best + 0.001 && <span className="text-[var(--mustard)]"> ¡récord!</span>}
            <br />
            Mejor combo: x{result.maxCombo}
          </p>
          <div className="mt-[2vmin] flex w-full max-w-[70%] flex-col gap-[2vmin]">
            {hasNext && (
              <button type="button" onClick={onNext} className={`${btn} py-[clamp(8px,1.8vmin,14px)]`} style={pixel}>
                Siguiente ▶
              </button>
            )}
            <button type="button" onClick={onReplay} className={`${btn} py-[clamp(8px,1.8vmin,14px)]`} style={pixel}>
              {result.stars < 3 ? "Mejorar ↻" : "Repetir ↻"}
            </button>
            <button type="button" onClick={onExit} className={`${btn} py-[clamp(8px,1.8vmin,14px)]`} style={pixel}>
              Mapa
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
