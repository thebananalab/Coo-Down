// Shared helpers for the pixel-art level backdrops.
// Scenes are drawn in a 90x160 unit space (same 9:16 ratio as the board), so circles stay round.
// Perch data in sets.ts is in board percent: X()/Y() convert it.

export const X = (pct: number) => pct * 0.9;
export const Y = (pct: number) => pct * 1.6;

export function rand(seed: number) {
  const s = Math.sin(seed * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

/** Vertical sky made of hard-edged color bands (reads as pixel-art dithering-free gradient). */
export function SkyBands({ colors }: { colors: string[] }) {
  const h = 160 / colors.length;
  return (
    <>
      {colors.map((c, i) => (
        <rect key={i} x="0" y={i * h} width="90" height={h + 0.6} fill={c} />
      ))}
    </>
  );
}

export function Stars({
  count,
  maxY,
  color = "#fff3dd",
  seed = 1,
}: {
  count: number;
  maxY: number;
  color?: string;
  seed?: number;
}) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const x = Math.round(rand(seed + i * 3) * 88);
        const y = Math.round(rand(seed + i * 5 + 1) * maxY);
        const big = rand(seed + i * 7) > 0.8;
        return (
          <rect
            key={i}
            className="bg-twinkle"
            style={{ animationDelay: `${(rand(seed + i) * 4).toFixed(2)}s` }}
            x={x}
            y={y}
            width={big ? 1.2 : 0.7}
            height={big ? 1.2 : 0.7}
            fill={color}
          />
        );
      })}
    </>
  );
}

/** Chunky pixel cloud built from rects; drifts across the scene via .bg-cloud. */
export function Cloud({
  x,
  y,
  s = 1,
  color,
  shade,
  dur,
  delay,
}: {
  x: number;
  y: number;
  s?: number;
  color: string;
  shade: string;
  dur: number;
  delay: number;
}) {
  return (
    <g
      className="bg-cloud"
      style={{ animationDuration: `${dur}s`, animationDelay: `${delay}s` }}
      transform={`translate(${x} ${y}) scale(${s})`}
    >
      <rect x="4" y="5" width="22" height="3" fill={shade} />
      <rect x="2" y="3" width="24" height="3" fill={color} />
      <rect x="7" y="0" width="9" height="4" fill={color} />
      <rect x="14" y="-2" width="7" height="3" fill={color} />
      <rect x="4" y="2.5" width="22" height="1" fill={color} />
    </g>
  );
}
