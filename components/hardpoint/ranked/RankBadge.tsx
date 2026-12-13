import { RANK, rankName } from "@/lib/hardpoint/ranked/ranks";

interface RankBadgeProps {
  rank: number;
  className?: string;
  /** Read the rank's name to screen readers (off when it is written beside). */
  isLabelled?: boolean;
}

interface Tone {
  plate: string;
  rim: string;
  mark: string;
}

/**
 * Enlisted ranks in steel, officers in sky, the high command in amber, the
 * Warlord in red and gold.
 */
function toneOf(rank: number): Tone {
  if (rank === RANK.warlord) {
    return { plate: "#3b0d0d", rim: "#f87171", mark: "#ffc145" };
  }
  if (rank >= RANK.major) {
    return { plate: "#2a2210", rim: "#ffc145", mark: "#ffc145" };
  }
  if (rank >= RANK.lieutenant) {
    return { plate: "#10263a", rim: "#7dd3fc", mark: "#7dd3fc" };
  }
  return { plate: "#1f2a36", rim: "#94a3b8", mark: "#e6edf0" };
}

/** A five-point star centred on (cx, cy). */
function starPoints(cx: number, cy: number, r: number): string {
  return Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 === 0 ? r : r * 0.42;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    return `${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");
}

/** A chevron, point down, its top edge at `y`. */
function Chevron({ y, color }: { y: number; color: string }) {
  return (
    <polygon
      points={`14,${y} 32,${y + 9} 50,${y} 50,${y + 6} 32,${y + 15} 14,${y + 6}`}
      fill={color}
    />
  );
}

/** What is on the plate: chevrons, bars, stars or the Warlord's crown. */
function Insignia({ rank, color }: { rank: number; color: string }) {
  if (rank <= RANK.sergeant) {
    const count = Math.min(rank + 1, 3);
    const top = rank === RANK.sergeant ? 11 : 27 - count * 5;
    return (
      <g>
        {Array.from({ length: count }, (_, i) => (
          <Chevron key={i} y={top + i * 9} color={color} />
        ))}
        {rank === RANK.sergeant && (
          // The rocker under a sergeant's chevrons.
          <path
            d="M15 47 Q32 57 49 47"
            fill="none"
            stroke={color}
            strokeWidth={5}
          />
        )}
      </g>
    );
  }
  if (rank <= RANK.captain) {
    const bars = rank === RANK.lieutenant ? [25] : [19, 32];
    return (
      <g>
        {bars.map((y) => (
          <rect
            key={y}
            x={18}
            y={y}
            width={28}
            height={8}
            rx={1}
            fill={color}
          />
        ))}
      </g>
    );
  }
  if (rank <= RANK.general) {
    const stars =
      rank === RANK.major
        ? [[32, 30, 12]]
        : rank === RANK.colonel
          ? [
              [22, 30, 9],
              [42, 30, 9],
            ]
          : [
              [32, 21, 8.5],
              [20, 38, 8.5],
              [44, 38, 8.5],
            ];
    return (
      <g>
        {stars.map(([x, y, r]) => (
          <polygon
            key={`${x}-${y}`}
            points={starPoints(x, y, r)}
            fill={color}
          />
        ))}
      </g>
    );
  }
  // Warlord: a horned crown over a star.
  return (
    <g>
      <path d="M14 30 C8 22 9 12 15 7 C14 15 17 21 22 24 Z" fill="#e6edf0" />
      <path d="M50 30 C56 22 55 12 49 7 C50 15 47 21 42 24 Z" fill="#e6edf0" />
      <polygon
        points="18,34 18,20 25,27 32,15 39,27 46,20 46,34"
        fill={color}
      />
      <rect x={18} y={34} width={28} height={4} fill={color} />
      <polygon points={starPoints(32, 46, 7.5)} fill={color} />
    </g>
  );
}

/**
 * A rank's badge: a flat shield plate with its insignia (chevrons for the
 * enlisted, bars and stars for officers, a horned crown for the Warlord).
 */
export default function RankBadge({
  rank,
  className = "",
  isLabelled = false,
}: RankBadgeProps) {
  const tone = toneOf(rank);
  return (
    <svg
      viewBox="0 0 64 64"
      data-testid={`hp-rank-badge-${rank}`}
      className={className}
      {...(isLabelled
        ? { role: "img", "aria-label": rankName(rank) }
        : { "aria-hidden": true })}
    >
      <path
        d="M32 2 L59 12 V34 C59 48 47 57 32 62 C17 57 5 48 5 34 V12 Z"
        fill={tone.plate}
        stroke={tone.rim}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d="M32 7 L54 15 V34 C54 45 44 52 32 57 C20 52 10 45 10 34 V15 Z"
        fill="none"
        stroke={tone.rim}
        strokeOpacity={0.35}
        strokeWidth={1.5}
      />
      <Insignia rank={rank} color={tone.mark} />
    </svg>
  );
}
