import { RANK, rankName, tierOf } from "@/lib/hardpoint/ranked/ranks";

interface RankBadgeProps {
  rank: number;
  className?: string;
  /** Read the rank's name to screen readers (off when it is written beside). */
  isLabelled?: boolean;
}

/**
 * One rank's drawing (viewBox 0 0 100 100). `left` parts are mirrored onto
 * the right. `neon` lines wear your faction's colour; `lit` shapes are the
 * few solid ones, in white.
 */
interface Insignia {
  /** The plate's outline. */
  frame: string;
  /** The plate is still bare steel (Recruit to Corporal). */
  isSteel?: boolean;
  /** A second line inside the plate. */
  inner?: string;
  neon?: readonly string[];
  left?: readonly string[];
  lit?: readonly string[];
  litLeft?: readonly string[];
  /** How far its light spreads: 0 (none) to 3. */
  light: 0 | 1 | 2 | 3;
}

const CHEVRON = (y: number, half = 14, rise = 11) =>
  `M${50 - half} ${y + rise} L50 ${y} L${50 + half} ${y + rise}`;

/** A tall blade of light, pointed at both ends. */
const BLADE = (x: number, top: number, foot: number, half: number) =>
  `M${x} ${top} L${x + half} ${top + half * 1.6} V${foot - half * 1.6} L${x} ${foot} L${x - half} ${foot - half * 1.6} V${top + half * 1.6} Z`;

/** A five-point star centred on (50, cy). */
function star(cy: number, r: number, cx = 50): string {
  return `${Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 === 0 ? r : r * 0.42;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const x = (cx + radius * Math.cos(angle)).toFixed(2);
    const y = (cy + radius * Math.sin(angle)).toFixed(2);
    return `${i === 0 ? "M" : "L"}${x} ${y}`;
  }).join(" ")} Z`;
}

/** Small and plain, then broad, then shouldered, then notched for a crown. */
const PLATE = {
  enlisted: "M50 20 L75 29 V54 L50 81 L25 54 V29 Z",
  lance: "M50 13 L80 23 V56 L50 88 L20 56 V23 Z",
  field: "M50 15 L61 21 H77 V56 L50 89 L23 56 V21 H39 Z",
  high: "M50 31 L60 25 H75 V58 L50 93 L25 58 V25 H40 Z",
} as const;

/** The fins behind the plate, like a Walker's: one more pair each rank. */
const FIN_TOP = "M18 52 L7 13 L18 33 Z";
const FIN_MID = "M18 62 L2 33 L15 48 Z";
const FIN_LOW = "M21 70 L4 52 L16 61 Z";

/**
 * Recruit to Warlord: a bare steel plate, then your faction's light a
 * stripe at a time, then fins, a crown, and at the top a Walker's face.
 */
const INSIGNIA: readonly Insignia[] = [
  // Recruit: the plate, and one point of light.
  {
    frame: PLATE.enlisted,
    isSteel: true,
    neon: ["M50 42 L56 49.5 L50 57 L44 49.5 Z"],
    light: 0,
  },
  // Private, Corporal: stripes.
  {
    frame: PLATE.enlisted,
    isSteel: true,
    neon: [CHEVRON(43, 13, 10)],
    light: 0,
  },
  {
    frame: PLATE.enlisted,
    isSteel: true,
    neon: [CHEVRON(36, 13, 10), CHEVRON(48, 13, 10)],
    light: 0,
  },
  // Sergeant: the plate itself lights.
  {
    frame: PLATE.lance,
    neon: [CHEVRON(31, 15, 11), CHEVRON(43, 15, 11), CHEVRON(55, 15, 11)],
    light: 1,
  },
  // Lieutenant: one blade of white light.
  {
    frame: PLATE.lance,
    inner: "M50 22 L72 30 V53 L50 77 L28 53 V30 Z",
    lit: [BLADE(50, 31, 66, 3.4)],
    light: 1,
  },
  // Captain: two blades, and the first fins.
  {
    frame: PLATE.field,
    inner: "M50 24 L58 28 H70 V53 L50 79 L30 53 V28 H42 Z",
    lit: [BLADE(44, 36, 63, 2.8), BLADE(56, 36, 63, 2.8)],
    left: [FIN_TOP],
    light: 1,
  },
  // Major: a star.
  {
    frame: PLATE.field,
    inner: "M50 24 L58 28 H70 V53 L50 79 L30 53 V28 H42 Z",
    lit: [star(49, 13)],
    left: [FIN_TOP, FIN_MID],
    light: 2,
  },
  // Colonel: the star over two stripes, every fin out.
  {
    frame: PLATE.field,
    lit: [star(39, 11.5)],
    neon: [CHEVRON(64, 15, -11), CHEVRON(74, 15, -11)],
    left: [FIN_TOP, FIN_MID, FIN_LOW],
    light: 2,
  },
  // General: a crown of blades on the plate, three stars.
  {
    frame: PLATE.high,
    inner: "M50 39 L62 32 H68 V56 L50 83 L32 56 V32 H38 Z",
    neon: ["M50 2 L55 24 L50 29 L45 24 Z"],
    lit: [star(50, 10), star(65, 4.5, 43), star(65, 4.5, 57)],
    left: ["M40 24 L31 7 L33 24 Z", FIN_TOP, FIN_MID, FIN_LOW],
    light: 3,
  },
  // Warlord: a Walker's face under a crown of blades.
  {
    frame:
      "M50 25 L64 22 L76 33 L72 60 L62 76 L50 95 L38 76 L28 60 L24 33 L36 22 Z",
    inner: "M50 34 L66 31 M50 34 L34 31 M50 34 V58",
    neon: ["M50 0 L56 17 L50 23 L44 17 Z", "M50 66 V84"],
    left: [
      "M41 19 L31 1 L33 20 Z",
      "M28 24 L14 5 L22 30 Z",
      "M20 40 L2 14 L20 31 Z",
      "M21 53 L0 32 L20 44 Z",
      "M25 65 L5 51 L23 57 Z",
      "M43 66 V76",
      "M36.5 62 V69",
    ],
    litLeft: ["M30 39 L46 49 L44.5 55 L33 50 Z"],
    light: 3,
  },
];

/** The soft light round the lines: thin layers, wider up the ranks. */
const GLOW: readonly (readonly number[])[] = [
  [],
  [3, 4.5, 6, 8],
  [3, 4.5, 6, 8, 10, 12],
  [3, 5, 7, 9, 11, 13.5, 16],
];

const MIRROR = "matrix(-1 0 0 1 100 0)";

interface LinesProps {
  once?: readonly string[];
  left?: readonly string[];
  strokeWidth: number;
  className: string;
  opacity?: number;
  /** The width is in screen pixels, whatever the badge's size. */
  isHairline?: boolean;
}

/** Lines drawn once, and left-hand ones drawn twice (the second mirrored). */
function Lines({
  once = [],
  left = [],
  strokeWidth,
  className,
  opacity,
  isHairline = false,
}: LinesProps) {
  const path = (d: string, transform?: string) => (
    <path
      key={`${d}${transform ?? ""}`}
      d={d}
      transform={transform}
      vectorEffect={isHairline ? "non-scaling-stroke" : undefined}
    />
  );
  return (
    <g
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth={strokeWidth}
      opacity={opacity}
      className={className}
    >
      {once.map((d) => path(d))}
      {left.map((d) => path(d))}
      {left.map((d) => path(d, MIRROR))}
    </g>
  );
}

const NEON = "stroke-[var(--hp-neon,#f2c14e)]";

/**
 * A rank's badge (0.26.0): neon line on black, in the colour of the
 * faction around it (`--hp-neon`). It gets taller, brighter and more
 * built with every rank. Each line is drawn twice, once to scale and once
 * a pixel and a bit wide, so a small badge keeps its lines.
 */
export default function RankBadge({
  rank,
  className = "",
  isLabelled = false,
}: RankBadgeProps) {
  const at = Math.min(Math.max(Math.round(rank), RANK.recruit), RANK.warlord);
  const look = INSIGNIA[at];
  const frame = [look.frame];
  const neon = look.neon ?? [];
  const left = look.left ?? [];
  const lit = look.lit ?? [];
  const litLeft = look.litLeft ?? [];
  const steel = look.isSteel ? "stroke-[#a9b4c2]" : NEON;
  return (
    <svg
      viewBox="0 0 100 100"
      data-testid={`hp-rank-badge-${rank}`}
      data-tier={tierOf(rank).id}
      className={`overflow-visible ${className}`}
      {...(isLabelled
        ? { role: "img", "aria-label": rankName(rank) }
        : { "aria-hidden": true })}
    >
      {GLOW[look.light].map((width) => (
        <Lines
          key={width}
          once={[...frame, ...neon]}
          left={left}
          strokeWidth={width}
          opacity={0.055}
          className={NEON}
        />
      ))}
      <path d={look.frame} className="fill-black" />
      {GLOW[look.light].map((width) => (
        <Lines
          key={width}
          once={lit}
          left={litLeft}
          strokeWidth={width}
          opacity={0.05}
          className="stroke-white"
        />
      ))}
      {look.inner && (
        <Lines
          once={[look.inner]}
          strokeWidth={1}
          opacity={0.45}
          className={NEON}
        />
      )}
      <Lines once={frame} strokeWidth={1.8} className={steel} />
      <Lines once={frame} strokeWidth={1.3} className={steel} isHairline />
      <Lines once={neon} left={left} strokeWidth={1.8} className={NEON} />
      <Lines
        once={neon}
        left={left}
        strokeWidth={1.3}
        className={NEON}
        isHairline
      />
      {/* The top ranks burn white-hot down the middle of their lines. */}
      {look.light === 3 && (
        <Lines
          once={[...frame, ...neon]}
          left={left}
          strokeWidth={0.6}
          opacity={0.75}
          className="stroke-white"
        />
      )}
      <g className="fill-white">
        {lit.map((d) => (
          <path key={d} d={d} />
        ))}
        {litLeft.map((d) => (
          <path key={d} d={d} />
        ))}
        {litLeft.map((d) => (
          <path key={`${d}-right`} d={d} transform={MIRROR} />
        ))}
      </g>
    </svg>
  );
}
