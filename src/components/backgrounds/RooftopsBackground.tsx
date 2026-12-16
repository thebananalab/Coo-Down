import { SkyBands, Stars, X, Y, rand } from "./scene";

const SKY = [
  "#0b0827", "#100c33", "#160f3d", "#1c1448", "#231953", "#2b1e5e",
  "#33236a", "#3c2975", "#463080", "#51388a",
];

// Matches the three perches in sets.ts: top edge of each rooftop (board %).
const BUILDINGS = [
  { x0: 4, x1: 36, y: 42, shade: "#1d1745" },
  { x0: 32, x1: 68, y: 58, shade: "#241c52" },
  { x0: 62, x1: 96, y: 74, shade: "#2b2260" },
];

function FarCity() {
  const blocks: { x: number; w: number; h: number }[] = [];
  let x = -2;
  let i = 0;
  while (x < 90) {
    const w = 5 + Math.round(rand(70 + i) * 8);
    blocks.push({ x, w, h: 12 + Math.round(rand(110 + i) * 30) });
    x += w;
    i++;
  }
  return (
    <g>
      {blocks.map((b, bi) => (
        <g key={bi}>
          <rect x={b.x} y={125 - b.h} width={b.w} height={b.h + 40} fill="#33286c" />
          {Array.from({ length: Math.floor(b.h / 4) }, (_, r) =>
            Array.from({ length: Math.floor(b.w / 2.6) }, (_, c) =>
              rand(bi * 13 + r * 5 + c) > 0.78 ? (
                <rect key={`${r}-${c}`} x={b.x + 1 + c * 2.6} y={125 - b.h + 2 + r * 4} width="1" height="1.3" fill="#ffd36b" opacity="0.6" />
              ) : null,
            ),
          )}
        </g>
      ))}
    </g>
  );
}

export function RooftopsBackground() {
  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 90 160"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <SkyBands colors={SKY} />
      <Stars count={42} maxY={92} seed={9} />

      {/* Moon, glow + craters */}
      <circle cx="68" cy="30" r="17" fill="#f6e6ff" opacity="0.07" />
      <circle cx="68" cy="30" r="13" fill="#f6e6ff" opacity="0.12" />
      <circle cx="68" cy="30" r="9" fill="#f7eaff" />
      <circle cx="65" cy="27" r="1.8" fill="#dcc8ee" />
      <circle cx="71" cy="33" r="1.3" fill="#dcc8ee" />
      <circle cx="70" cy="26" r="0.9" fill="#dcc8ee" />

      <FarCity />
      {/* Haze between layers */}
      <rect x="0" y="112" width="90" height="48" fill="#51388a" opacity="0.22" />

      {BUILDINGS.map((b, bi) => {
        const x0 = X(b.x0);
        const x1 = X(b.x1);
        const top = Y(b.y);
        const w = x1 - x0;
        const cols = Math.max(3, Math.floor(w / 6.5));
        const rows = Math.floor((160 - top - 6) / 9);
        return (
          <g key={bi}>
            <rect x={x0} y={top} width={w} height={160 - top} fill={b.shade} />
            {/* roof lip + shadow under it */}
            <rect x={x0 - 0.8} y={top - 1.2} width={w + 1.6} height="2.2" fill="#0f0a2a" />
            <rect x={x0} y={top + 1} width={w} height="1" fill="#120c30" opacity="0.7" />
            {/* side shading */}
            <rect x={x1 - 2} y={top} width="2" height={160 - top} fill="#000" opacity="0.16" />

            {/* windows */}
            {Array.from({ length: rows }, (_, r) =>
              Array.from({ length: cols }, (_, c) => {
                const wx = x0 + 2 + c * ((w - 4) / cols);
                const wy = top + 5 + r * 9;
                const lit = rand(bi * 101 + r * 11 + c * 3) > 0.55;
                const flick = lit && rand(bi * 57 + r + c * 9) > 0.8;
                return (
                  <g key={`${r}-${c}`}>
                    <rect x={wx - 0.4} y={wy - 0.4} width="3.8" height="4.8" fill="#0f0a2a" />
                    <rect
                      className={flick ? "bg-flicker" : undefined}
                      style={flick ? { animationDelay: `${(rand(r * 9 + c) * 6).toFixed(1)}s` } : undefined}
                      x={wx}
                      y={wy}
                      width="3"
                      height="4"
                      fill={lit ? "#ffd36b" : "#2f2a63"}
                    />
                    {lit && <rect x={wx} y={wy + 2} width="3" height="0.8" fill="#e59a3c" />}
                  </g>
                );
              }),
            )}

            {/* little extras that stay clear of the birds' perch line */}
            {bi === 0 && (
              <>
                <rect x={x0 + 2} y={top + 24} width="9" height="3" fill="#ff5fa2" opacity="0.9" className="bg-flicker" />
                <rect x={x0 + 3} y={top + 25} width="7" height="1" fill="#ffd6ea" />
              </>
            )}
            {bi === 1 && <rect x={x0 + w / 2} y={top + 12} width="0.6" height="3" fill="#0f0a2a" />}
          </g>
        );
      })}

      {/* Antennas / chimneys peeking behind the birds */}
      <g fill="#0f0a2a">
        <rect x={X(30)} y={Y(42) - 9} width="0.7" height="9" />
        <rect x={X(28.5)} y={Y(42) - 7} width="3.5" height="0.6" />
        <rect x={X(63)} y={Y(58) - 8} width="4" height="8" />
        <rect x={X(62.5)} y={Y(58) - 9} width="5" height="1.4" />
        <rect x={X(90)} y={Y(74) - 10} width="0.7" height="10" />
        <rect x={X(88.6)} y={Y(74) - 8} width="3.6" height="0.6" />
        <rect x={X(88.9)} y={Y(74) - 5} width="3" height="0.6" />
      </g>

      {/* Street glow at the bottom */}
      <rect x="0" y="148" width="90" height="12" fill="#ff8f5a" opacity="0.1" />
    </svg>
  );
}
