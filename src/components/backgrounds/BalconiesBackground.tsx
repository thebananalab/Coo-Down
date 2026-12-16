import { X, Y, rand } from "./scene";

// Matches the three railings in sets.ts (board %).
const RAILINGS = [
  { y: 26, xStart: 10, xEnd: 90 },
  { y: 50, xStart: 10, xEnd: 90 },
  { y: 74, xStart: 10, xEnd: 90 },
];
const SLOT_X = [10, 30, 50, 70, 90]; // door centers (board %)
const CURTAINS = ["#fff1dd", "#f7c6d9", "#cfe8ff"];
const SHUTTERS = ["#5f8a6b", "#6d86b8", "#b8655f"];

function Door({ cx, bottom, seed }: { cx: number; bottom: number; seed: number }) {
  const w = 9;
  const h = 26;
  const x = cx - w / 2;
  const y = bottom - h;
  const lit = rand(seed) > 0.5;
  const curtain = rand(seed + 1) > 0.45;
  const shutter = !curtain && rand(seed + 2) > 0.4;
  const sh = SHUTTERS[Math.floor(rand(seed + 3) * SHUTTERS.length)]!;
  const cu = CURTAINS[Math.floor(rand(seed + 4) * CURTAINS.length)]!;
  return (
    <g>
      <rect x={x - 1} y={y - 1.4} width={w + 2} height={h + 1.4} fill="#5a3b36" />
      <rect x={x - 1.6} y={y - 2.4} width={w + 3.2} height="1.4" fill="#ecd3b8" />
      <rect x={x} y={y} width={w} height={h} fill={lit ? "#ffd89a" : "#3a4a7a"} />
      {!lit && <rect x={x + 1} y={y + 2} width="2" height={h - 6} fill="#7f93c9" opacity="0.5" />}
      {lit && <rect x={x} y={y + h - 8} width={w} height="8" fill="#f0b36a" />}
      {/* glazing bars */}
      <rect x={x + w / 2 - 0.3} y={y} width="0.6" height={h} fill="#5a3b36" />
      <rect x={x} y={y + 8} width={w} height="0.6" fill="#5a3b36" />
      <rect x={x} y={y + 17} width={w} height="0.6" fill="#5a3b36" />
      {curtain && (
        <>
          <rect x={x} y={y} width="3" height={h - 3} fill={cu} opacity="0.9" />
          <rect x={x + w - 3} y={y} width="3" height={h - 3} fill={cu} opacity="0.9" />
        </>
      )}
      {shutter && (
        <>
          <rect x={x - 3.4} y={y - 1} width="3" height={h + 1} fill={sh} />
          <rect x={x + w + 0.4} y={y - 1} width="3" height={h + 1} fill={sh} />
          {[4, 9, 14, 19].map((o) => (
            <g key={o}>
              <rect x={x - 3.4} y={y + o} width="3" height="0.5" fill="#000" opacity="0.25" />
              <rect x={x + w + 0.4} y={y + o} width="3" height="0.5" fill="#000" opacity="0.25" />
            </g>
          ))}
        </>
      )}
    </g>
  );
}

function Pot({ x, y, seed }: { x: number; y: number; seed: number }) {
  const bloom = ["#ff6fa5", "#ffd24d", "#ff8a4d", "#c78bff"][Math.floor(rand(seed) * 4)]!;
  return (
    <g>
      <rect x={x} y={y - 3} width="4" height="3" fill="#b5543a" />
      <rect x={x - 0.4} y={y - 3.6} width="4.8" height="0.9" fill="#cf6a49" />
      <rect x={x + 0.4} y={y - 6} width="3.2" height="2.6" fill="#3f8f4f" />
      <rect x={x + 1.2} y={y - 7.2} width="1.6" height="1.6" fill="#57b265" />
      <rect x={x + 0.6} y={y - 6.8} width="1" height="1" fill={bloom} />
      <rect x={x + 2.6} y={y - 7.6} width="1" height="1" fill={bloom} />
    </g>
  );
}

export function BalconiesBackground() {
  const clothes = ["#e85d75", "#f2c14e", "#4fa3d9", "#f6f1e7", "#7cc17a", "#b47be0"];
  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 90 160"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <defs>
        <pattern id="facade-brick" width="8" height="4" patternUnits="userSpaceOnUse">
          <rect width="8" height="4" fill="#d6996f" />
          <rect y="3.6" width="8" height="0.4" fill="#c4825a" />
          <rect x="3.8" y="0" width="0.4" height="3.6" fill="#c4825a" opacity="0.55" />
        </pattern>
        <linearGradient id="facade-shade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.12" />
          <stop offset="0.15" stopColor="#000" stopOpacity="0" />
          <stop offset="0.9" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.14" />
        </linearGradient>
      </defs>

      <rect width="90" height="160" fill="url(#facade-brick)" />
      <rect width="90" height="160" fill="url(#facade-shade)" shapeRendering="auto" />

      {/* Cornice */}
      <rect x="0" y="11" width="90" height="3" fill="#b2573f" />
      <rect x="0" y="14" width="90" height="1.2" fill="#ecd3b8" />
      <rect x="0" y="15.2" width="90" height="1" fill="#000" opacity="0.18" />

      {/* Drainpipe */}
      <rect x="1.4" y="16" width="1.6" height="144" fill="#6b5a5a" />
      <rect x="2.6" y="16" width="0.4" height="144" fill="#8a7878" />
      {[34, 70, 108].map((py) => (
        <rect key={py} x="1" y={py} width="2.4" height="1" fill="#4a3c3c" />
      ))}

      {/* Floors */}
      {RAILINGS.map((r, ri) => {
        const slabY = Y(r.y + 2);
        const railTop = Y(r.y - 3);
        const x0 = X(r.xStart);
        const x1 = X(r.xEnd);
        return (
          <g key={r.y}>
            {SLOT_X.map((sx, si) => (
              <Door key={sx} cx={X(sx)} bottom={slabY} seed={ri * 17 + si * 5 + 3} />
            ))}
            {/* pots behind the railing */}
            {[18, 58, 78].map((px, pi) =>
              rand(ri * 9 + pi + 40) > 0.35 ? <Pot key={px} x={X(px)} y={slabY} seed={ri * 5 + pi} /> : null,
            )}

            {/* slab with shadow */}
            <rect x={x0 - 3} y={slabY} width={x1 - x0 + 6} height="3.6" fill="#ecd3b8" />
            <rect x={x0 - 3} y={slabY + 3.6} width={x1 - x0 + 6} height="1.4" fill="#000" opacity="0.25" />
            <rect x={x0 - 3} y={slabY} width={x1 - x0 + 6} height="0.7" fill="#fff" opacity="0.4" />

            {/* railing */}
            <rect x={x0} y={railTop} width={x1 - x0} height="1" fill="#2c2330" />
            <rect x={x0} y={railTop + 1} width={x1 - x0} height="0.4" fill="#fff" opacity="0.12" />
            {Array.from({ length: 21 }, (_, i) => (
              <rect key={i} x={x0 + (i * (x1 - x0 - 0.6)) / 20} y={railTop} width="0.6" height={slabY - railTop} fill="#2c2330" />
            ))}
          </g>
        );
      })}

      {/* Laundry line between floors 1 and 2 */}
      <path d="M 3 52 Q 45 58 87 52" stroke="#3a2c2c" strokeWidth="0.4" fill="none" shapeRendering="auto" />
      {clothes.map((c, i) => {
        const cx = 10 + i * 13;
        const cy = 52 + 6 * (1 - Math.pow((cx - 45) / 42, 2)) * 0.9 + 0.2;
        return (
          <g key={i} className="bg-sway" style={{ animationDelay: `${i * 0.35}s` }}>
            <rect x={cx} y={cy} width="4" height={i % 2 ? 6 : 4.5} fill={c} />
            <rect x={cx} y={cy} width="4" height="0.8" fill="#fff" opacity="0.3" />
          </g>
        );
      })}

      {/* Ground floor shop */}
      <rect x="0" y="126" width="90" height="34" fill="#8a5a4a" />
      <rect x="6" y="136" width="30" height="20" fill="#ffe0a8" />
      <rect x="6" y="136" width="30" height="20" fill="none" stroke="#3a2420" strokeWidth="1.2" />
      <rect x="20.7" y="136" width="0.7" height="20" fill="#3a2420" />
      <rect x="44" y="134" width="12" height="26" fill="#3a2420" />
      <rect x="45.5" y="136" width="9" height="22" fill="#6bb4a6" />
      <rect x="62" y="136" width="22" height="20" fill="#2f3f66" />
      <rect x="62" y="136" width="22" height="20" fill="none" stroke="#3a2420" strokeWidth="1.2" />
      <rect x="64" y="138" width="3" height="12" fill="#7f93c9" opacity="0.45" />
      {/* striped awning */}
      {Array.from({ length: 15 }, (_, i) => (
        <rect key={i} x={i * 6} y="127" width="6" height="7" fill={i % 2 ? "#f6efe2" : "#d8453d"} />
      ))}
      <rect x="0" y="134" width="90" height="1.4" fill="#000" opacity="0.25" />
      <rect x="0" y="158" width="90" height="2" fill="#2a1d1a" />
    </svg>
  );
}
