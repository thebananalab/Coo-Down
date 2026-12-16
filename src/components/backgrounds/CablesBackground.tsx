import { Cloud, SkyBands, Stars, X, Y, rand } from "./scene";

const SKY = [
  "#2b1a6b", "#35207a", "#432884", "#553190", "#6a3b97", "#80479b",
  "#96559d", "#ab649c", "#c0759a", "#d4878f", "#e49b8c", "#efab87",
];

// Matches the two wires' perches in sets.ts (board %): y 32 and y 56, sagging 4% at the middle.
const WIRES = [
  { y: 32, x0: 4, x1: 96 },
  { y: 56, x0: 10, x1: 90 },
];

function Skyline({ base, color, lit, seed, minH, maxH }: { base: number; color: string; lit: string; seed: number; minH: number; maxH: number }) {
  const blocks: { x: number; w: number; h: number }[] = [];
  let x = -2;
  let i = 0;
  while (x < 90) {
    const w = 6 + Math.round(rand(seed + i) * 8);
    blocks.push({ x, w, h: minH + Math.round(rand(seed + i + 40) * (maxH - minH)) });
    x += w;
    i++;
  }
  return (
    <g>
      {blocks.map((b, bi) => (
        <g key={bi}>
          <rect x={b.x} y={base - b.h} width={b.w} height={b.h + 2} fill={color} />
          {rand(seed + bi + 90) > 0.55 && (
            <rect x={b.x + b.w / 2 - 0.4} y={base - b.h - 4} width="0.8" height="4" fill={color} />
          )}
          {Array.from({ length: Math.floor(b.h / 5) }, (_, r) =>
            Array.from({ length: Math.floor(b.w / 3) }, (_, c) =>
              rand(seed + bi * 31 + r * 7 + c) > 0.7 ? (
                <rect key={`${r}-${c}`} x={b.x + 1.2 + c * 3} y={base - b.h + 2 + r * 5} width="1.2" height="1.6" fill={lit} opacity="0.85" />
              ) : null,
            ),
          )}
        </g>
      ))}
    </g>
  );
}

export function CablesBackground() {
  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 90 160"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <SkyBands colors={SKY} />
      <Stars count={22} maxY={46} seed={3} />

      {/* Sun with stepped halo */}
      <circle cx="64" cy="58" r="22" fill="#ffd1a0" opacity="0.12" />
      <circle cx="64" cy="58" r="16" fill="#ffd1a0" opacity="0.2" />
      <circle cx="64" cy="58" r="11" fill="#ffe3b8" />
      <circle cx="64" cy="58" r="11" fill="none" stroke="#fff3d6" strokeWidth="1" />

      <Cloud x={-30} y={30} color="#c98ab6" shade="#a96fa6" dur={95} delay={-20} />
      <Cloud x={-30} y={82} s={1.3} color="#e6a1a3" shade="#cf8896" dur={130} delay={-85} />
      <Cloud x={-30} y={18} s={0.8} color="#a874b0" shade="#8d5ea6" dur={110} delay={-60} />

      {/* Distant city */}
      <Skyline base={140} color="#6b3a82" lit="#ffd27a" seed={11} minH={10} maxH={26} />
      <Skyline base={152} color="#3d1f63" lit="#ffc24d" seed={5} minH={10} maxH={30} />
      <rect x="0" y="148" width="90" height="12" fill="#2a1450" />

      {/* Poles */}
      {[3.5, 85.5].map((px) => (
        <g key={px}>
          <rect x={px} y="28" width="1.6" height="132" fill="#1b0f33" />
          <rect x={px + 1.6} y="28" width="0.5" height="132" fill="#2e1b52" />
          <rect x={px - 3.2} y="26" width="8" height="1.6" fill="#1b0f33" />
          <rect x={px - 2.2} y="23.6" width="1" height="2.4" fill="#6bd1c1" />
          <rect x={px + 2.8} y="23.6" width="1" height="2.4" fill="#6bd1c1" />
          <rect x={px - 2.4} y="60" width="6.4" height="1.2" fill="#1b0f33" />
          <rect x={px - 1.6} y="58" width="1" height="2" fill="#6bd1c1" />
          <rect x={px + 2.2} y="58" width="1" height="2" fill="#6bd1c1" />
        </g>
      ))}

      {/* Wires (sag matches the perch curve) */}
      {WIRES.map((w) => (
        <path
          key={w.y}
          d={`M ${X(w.x0)} ${Y(w.y) + 1} Q ${X(50)} ${Y(w.y + 4)} ${X(w.x1)} ${Y(w.y) + 1}`}
          stroke="#150b29"
          strokeWidth="0.7"
          fill="none"
          shapeRendering="auto"
        />
      ))}
      {/* Decorative far wire */}
      <path d="M 5 37 Q 45 46 85 38" stroke="#4a2a7a" strokeWidth="0.4" fill="none" shapeRendering="auto" />
    </svg>
  );
}
