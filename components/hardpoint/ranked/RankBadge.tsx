import { useId } from "react";
import {
  RANK,
  type RankTierId,
  rankName,
  tierOf,
} from "@/lib/hardpoint/ranked/ranks";

interface RankBadgeProps {
  rank: number;
  className?: string;
  /** Read the rank's name to screen readers (off when it is written beside). */
  isLabelled?: boolean;
}

/** A metal, light to dark: a gradient's three stops. */
interface Metal {
  hi: string;
  mid: string;
  lo: string;
}

const STEEL: Metal = { hi: "#f1f4f6", mid: "#a7b2bb", lo: "#535e68" };
const BRONZE: Metal = { hi: "#f6c493", mid: "#b8692f", lo: "#5a2d10" };
const BRASS: Metal = { hi: "#fcebab", mid: "#d4a640", lo: "#76520f" };
const GOLD: Metal = { hi: "#fff6cf", mid: "#ffc145", lo: "#985a06" };
const DARK_GOLD: Metal = { hi: "#f7d98a", mid: "#c18a2a", lo: "#4f3208" };

const EMBER = "#ff6a1f";

/** How a rank's badge is made: its plate, rim, marks and finish. */
interface Look {
  /** The plate, top to bottom. */
  plate: readonly [string, string];
  rim: Metal;
  mark: Metal;
  /** The dark edge stamped round every mark. */
  edge: string;
  /** A static diagonal sheen across the plate (the top bands). */
  hasSheen: boolean;
  /** A soft halo behind the plate, or none. */
  halo: string | null;
}

/**
 * Steel for the enlisted, bronze then brass for the lance leaders, gold on
 * navy for field command, black and gold for high command, and embers for
 * the Warlord.
 */
function lookOf(rank: number): Look {
  const base = { edge: "#000000", hasSheen: false, halo: null };
  if (rank === RANK.warlord) {
    return {
      plate: ["#2c1410", "#050303"],
      rim: DARK_GOLD,
      mark: DARK_GOLD,
      edge: "#050303",
      hasSheen: true,
      halo: EMBER,
    };
  }
  if (rank === RANK.general) {
    return {
      plate: ["#241b1d", "#060405"],
      rim: DARK_GOLD,
      mark: GOLD,
      edge: "#060405",
      hasSheen: true,
      halo: "#ffc145",
    };
  }
  if (rank >= RANK.captain) {
    return {
      ...base,
      plate: ["#1f3044", "#09111a"],
      rim: GOLD,
      mark: GOLD,
      edge: "#061019",
      hasSheen: true,
    };
  }
  if (rank === RANK.lieutenant) {
    return { ...base, plate: ["#3b2f1a", "#130e06"], rim: BRASS, mark: BRASS };
  }
  if (rank === RANK.sergeant) {
    return {
      ...base,
      plate: ["#3b2a1e", "#140d08"],
      rim: BRONZE,
      mark: BRONZE,
    };
  }
  return { ...base, plate: ["#3d464f", "#161b20"], rim: STEEL, mark: STEEL };
}

/**
 * Each band's plate (viewBox 0 0 100 100): a plain heater shield, then
 * chamfered armour, then a crowned point, then a spiked crest.
 */
const PLATE: Readonly<Record<RankTierId, string>> = {
  enlisted: "M50 6 L86 17 V50 C86 72 71 85 50 94 C29 85 14 72 14 50 V17 Z",
  lance: "M32 6 H68 L86 18 V51 C86 73 71 86 50 95 C29 86 14 73 14 51 V18 Z",
  field:
    "M50 3 L61 11 L86 13 V50 C86 73 71 86 50 96 C29 86 14 73 14 50 V13 L39 11 Z",
  high: "M50 1 L58 10 L74 5 L83 16 V50 C83 73 68 86 50 96 C32 86 17 73 17 50 V16 L26 5 L42 10 Z",
};

/** The plate shrunk about its middle: the bevel line inside the rim. */
const BEVEL = "translate(50 52) scale(0.84) translate(-50 -52)";

/** Mirrors a left-hand part onto the right. */
const MIRROR = "matrix(-1 0 0 1 100 0)";

/** A five-point star centred on (cx, cy). */
function starPoints(cx: number, cy: number, r: number): string {
  return Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 === 0 ? r : r * 0.42;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    return `${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`;
  }).join(" ");
}

/** A chevron pointing up, its tip at (50, y). */
function chevronPoints(y: number, half = 23, rise = 12, thick = 8): string {
  return [
    [50 - half, y + rise],
    [50, y],
    [50 + half, y + rise],
    [50 + half, y + rise + thick],
    [50, y + thick],
    [50 - half, y + rise + thick],
  ]
    .map(([x, py]) => `${x},${py}`)
    .join(" ");
}

interface Leaf {
  cx: number;
  cy: number;
  angle: number;
}

/**
 * The left branch of a laurel: pairs of leaves along a curve from the
 * foot of the plate up its left side. Worked out once, so the server and
 * the browser draw the same numbers.
 */
function laurelLeaves(
  from: readonly [number, number],
  bend: readonly [number, number],
  to: readonly [number, number],
  count: number
): Leaf[] {
  const leaves: Leaf[] = [];
  for (let i = 0; i < count; i++) {
    const t = 0.14 + (i * 0.84) / count;
    const u = 1 - t;
    const x = u * u * from[0] + 2 * u * t * bend[0] + t * t * to[0];
    const y = u * u * from[1] + 2 * u * t * bend[1] + t * t * to[1];
    const dx = 2 * u * (bend[0] - from[0]) + 2 * t * (to[0] - bend[0]);
    const dy = 2 * u * (bend[1] - from[1]) + 2 * t * (to[1] - bend[1]);
    const along = (Math.atan2(dy, dx) * 180) / Math.PI;
    for (const side of [-1, 1]) {
      const angle = along + side * 40;
      const rad = (angle * Math.PI) / 180;
      leaves.push({
        cx: Number((x + Math.cos(rad) * 4).toFixed(2)),
        cy: Number((y + Math.sin(rad) * 4).toFixed(2)),
        angle: Number(angle.toFixed(1)),
      });
    }
  }
  return leaves;
}

interface LaurelShape {
  stem: string;
  leaves: Leaf[];
}

function laurel(
  from: readonly [number, number],
  bend: readonly [number, number],
  to: readonly [number, number],
  count: number
): LaurelShape {
  return {
    stem: `M${from[0]} ${from[1]} Q${bend[0]} ${bend[1]} ${to[0]} ${to[1]}`,
    leaves: laurelLeaves(from, bend, to, count),
  };
}

/** A tall laurel (field command) and a low one under wings or a helm. */
const LAUREL_TALL = laurel([47, 86], [20, 80], [21, 44], 6);
const LAUREL_LOW = laurel([47, 88], [22, 86], [20, 60], 5);
const LAUREL_HIGH = laurel([47, 87], [25, 84], [24, 60], 5);

interface PartProps {
  fill: string;
  edge: string;
}

/** Both branches of a laurel, meeting at the foot. */
function Laurel({ shape, fill, edge }: PartProps & { shape: LaurelShape }) {
  const branch = (
    <>
      <path
        d={shape.stem}
        fill="none"
        stroke={edge}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <path
        d={shape.stem}
        fill="none"
        stroke={fill}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      {shape.leaves.map((leaf) => (
        <ellipse
          key={`${leaf.cx}-${leaf.cy}`}
          cx={leaf.cx}
          cy={leaf.cy}
          rx={5.4}
          ry={2.3}
          transform={`rotate(${leaf.angle} ${leaf.cx} ${leaf.cy})`}
          fill={fill}
          stroke={edge}
          strokeWidth={0.8}
        />
      ))}
    </>
  );
  return (
    <g>
      {branch}
      <g transform={MIRROR}>{branch}</g>
    </g>
  );
}

/**
 * A feathered wing on the left, its shoulder at the middle of the plate:
 * four flight feathers, then the notches between them.
 */
const WING =
  "M47 40 C37 30 23 24 8 22 C12 27 15 29 18 30 C14 32 11 35 10 37 C14 38 18 39 21 39 C18 42 16 45 15 47 C19 47 24 46 27 46 C26 49 25 52 25 55 C30 52 36 51 40 51 L47 47 Z";

/** The quills inside the wing. */
const WING_QUILLS = "M18 30 L40 42 M21 39 L41 45 M27 46 L42 48";

function Wings({ fill, edge, transform }: PartProps & { transform?: string }) {
  const wing = (
    <>
      <path
        d={WING}
        fill={fill}
        stroke={edge}
        strokeWidth={1.3}
        strokeLinejoin="round"
      />
      <path
        d={WING_QUILLS}
        stroke={edge}
        strokeOpacity={0.55}
        strokeWidth={1}
        fill="none"
      />
    </>
  );
  return (
    <g transform={transform}>
      {wing}
      <g transform={MIRROR}>{wing}</g>
    </g>
  );
}

/** Colonel's wings, folded in to sit on the plate. */
const WINGS_ON_PLATE = "translate(50 42) scale(0.82) translate(-50 -40)";
/** High command's wings, spread wide behind the plate. */
const WINGS_BEHIND = "translate(50 44) scale(1.18) translate(-50 -38)";

function Rivets({
  at,
  fill,
  edge,
}: PartProps & { at: readonly (readonly [number, number])[] }) {
  return (
    <g>
      {at.map(([cx, cy]) => (
        <circle
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r={2.6}
          fill={fill}
          stroke={edge}
          strokeWidth={0.9}
        />
      ))}
    </g>
  );
}

/** A heavy bar with studs at the ends and a groove down its middle. */
function Bar({
  y,
  x = 26,
  width = 48,
  fill,
  edge,
}: PartProps & {
  y: number;
  x?: number;
  width?: number;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={11}
        rx={1.5}
        fill={fill}
        stroke={edge}
        strokeWidth={1.4}
      />
      <line
        x1={x + 7}
        y1={y + 5.5}
        x2={x + width - 7}
        y2={y + 5.5}
        stroke={edge}
        strokeOpacity={0.45}
        strokeWidth={1.2}
      />
      <circle cx={x + 3.6} cy={y + 5.5} r={1.6} fill={edge} opacity={0.6} />
      <circle
        cx={x + width - 3.6}
        cy={y + 5.5}
        r={1.6}
        fill={edge}
        opacity={0.6}
      />
    </g>
  );
}

function Star({
  cx,
  cy,
  r,
  fill,
  edge,
}: PartProps & { cx: number; cy: number; r: number }) {
  return (
    <polygon
      points={starPoints(cx, cy, r)}
      fill={fill}
      stroke={edge}
      strokeWidth={1.2}
      strokeLinejoin="round"
    />
  );
}

/** The chevrons of the enlisted and the sergeant, top first. */
function Chevrons({
  tops,
  half,
  rise,
  thick,
  fill,
  edge,
}: PartProps & {
  tops: readonly number[];
  half?: number;
  rise?: number;
  thick?: number;
}) {
  return (
    <g>
      {tops.map((y) => (
        <polygon
          key={y}
          points={chevronPoints(y, half, rise, thick)}
          fill={fill}
          stroke={edge}
          strokeWidth={1.4}
          strokeLinejoin="miter"
        />
      ))}
    </g>
  );
}

/** The Warlord's crest: a horned war-helm with a burning visor. */
function WarlordCrest({ fill, edge, ember }: PartProps & { ember: string }) {
  const horn = (
    <path
      d="M38 34 C27 32 19 23 17 7 C24 19 31 23 41 27 Z"
      fill={fill}
      stroke={edge}
      strokeWidth={1.2}
      strokeLinejoin="round"
    />
  );
  return (
    <g>
      {horn}
      <g transform={MIRROR}>{horn}</g>
      <path
        d="M50 21 L62 26 L68 39 V56 L61 64 L58 76 L50 82 L42 76 L39 64 L32 56 V39 L38 26 Z"
        fill={fill}
        stroke={edge}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      {/* The ridge, the brow, the cheek plates and the grille. */}
      <path
        d="M50 22 V42 M32 39 L44 42 H56 L68 39 M39 64 L46 60 M61 64 L54 60 M46 66 V74 M50 66 V76 M54 66 V74"
        stroke={edge}
        strokeWidth={1.3}
        strokeOpacity={0.65}
        fill="none"
      />
      {/* A scowling visor, burning. */}
      <path d="M34 45 L50 51 L66 45 L64 52 L50 59 L36 52 Z" fill={edge} />
      <path
        d="M37 47.5 L50 52.5 L63 47.5 L62 51 L50 56.5 L38 51 Z"
        fill={ember}
      />
    </g>
  );
}

/** What is on the plate: chevrons, bars, stars, wings or the crest. */
function Insignia({
  rank,
  fill,
  edge,
  ember,
}: PartProps & { rank: number; ember: string }) {
  switch (rank) {
    case RANK.recruit:
      return (
        <g>
          <Rivets
            at={[
              [26, 24],
              [74, 24],
            ]}
            fill={fill}
            edge={edge}
          />
          <Chevrons tops={[38]} half={24} fill={fill} edge={edge} />
        </g>
      );
    case RANK.private:
      return (
        <g>
          <Rivets
            at={[
              [26, 24],
              [74, 24],
            ]}
            fill={fill}
            edge={edge}
          />
          <Chevrons tops={[31, 46]} fill={fill} edge={edge} />
        </g>
      );
    case RANK.corporal:
      return (
        <g>
          <Rivets
            at={[
              [26, 24],
              [74, 24],
              [36, 81],
              [64, 81],
            ]}
            fill={fill}
            edge={edge}
          />
          <Chevrons tops={[24, 38, 52]} half={22} fill={fill} edge={edge} />
        </g>
      );
    case RANK.sergeant:
      return (
        <g>
          <Rivets
            at={[
              [24, 24],
              [76, 24],
            ]}
            fill={fill}
            edge={edge}
          />
          <Chevrons
            tops={[17, 29, 41]}
            half={22}
            rise={11}
            thick={7}
            fill={fill}
            edge={edge}
          />
          {/* The rocker under a sergeant's chevrons. */}
          <path
            d="M28 66 Q50 82 72 66"
            fill="none"
            stroke={edge}
            strokeWidth={9.6}
          />
          <path
            d="M28 66 Q50 82 72 66"
            fill="none"
            stroke={fill}
            strokeWidth={7}
          />
        </g>
      );
    case RANK.lieutenant:
      return (
        <g>
          <Rivets
            at={[
              [24, 24],
              [76, 24],
              [36, 82],
              [64, 82],
            ]}
            fill={fill}
            edge={edge}
          />
          {/* A lance head over two bars. */}
          <polygon
            points="50,12 58,27 50,35 42,27"
            fill={fill}
            stroke={edge}
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
          <path d="M50 14 V33" stroke={edge} strokeWidth={1.2} />
          <Bar y={41} fill={fill} edge={edge} />
          <Bar y={57} fill={fill} edge={edge} />
        </g>
      );
    case RANK.captain:
      return (
        <g>
          <Laurel shape={LAUREL_TALL} fill={fill} edge={edge} />
          <Bar y={27} x={31} width={38} fill={fill} edge={edge} />
          <Bar y={43} x={31} width={38} fill={fill} edge={edge} />
          <Star cx={50} cy={67} r={6} fill={fill} edge={edge} />
        </g>
      );
    case RANK.major:
      return (
        <g>
          <Laurel shape={LAUREL_TALL} fill={fill} edge={edge} />
          <Star cx={50} cy={45} r={20} fill={fill} edge={edge} />
        </g>
      );
    case RANK.colonel:
      return (
        <g>
          <Laurel shape={LAUREL_LOW} fill={fill} edge={edge} />
          <Wings fill={fill} edge={edge} transform={WINGS_ON_PLATE} />
          <Star cx={50} cy={38} r={12} fill={fill} edge={edge} />
          <Star cx={50} cy={66} r={7} fill={fill} edge={edge} />
        </g>
      );
    case RANK.general:
      return (
        <g>
          <Laurel shape={LAUREL_HIGH} fill={fill} edge={edge} />
          <Star cx={50} cy={30} r={13} fill={fill} edge={edge} />
          <Star cx={33} cy={48} r={10} fill={fill} edge={edge} />
          <Star cx={67} cy={48} r={10} fill={fill} edge={edge} />
          <Star cx={50} cy={67} r={6.5} fill={fill} edge={edge} />
        </g>
      );
    default:
      return <WarlordCrest fill={fill} edge={edge} ember={ember} />;
  }
}

/**
 * A rank's badge (0.24.2), more precious as the ranks climb: stamped steel
 * chevrons for the enlisted, bronze and brass for the lance leaders, gold
 * bars, stars, laurels and wings for field command, black and gold with
 * great wings for high command, and the Warlord's burning crest. Static:
 * the sheen and the halo never move.
 */
export default function RankBadge({
  rank,
  className = "",
  isLabelled = false,
}: RankBadgeProps) {
  // Gradient ids must be unique per badge (several share a screen).
  const uid = `hp-rb${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const look = lookOf(rank);
  const tier = tierOf(rank).id;
  const plate = PLATE[tier];
  const ids = {
    plate: `${uid}-plate`,
    rim: `${uid}-rim`,
    mark: `${uid}-mark`,
    sheen: `${uid}-sheen`,
    halo: `${uid}-halo`,
    ember: `${uid}-ember`,
  };
  const markFill = `url(#${ids.mark})`;
  const rimFill = `url(#${ids.rim})`;
  const isWarlord = rank === RANK.warlord;

  return (
    <svg
      viewBox="0 0 100 100"
      data-testid={`hp-rank-badge-${rank}`}
      data-tier={tier}
      className={className}
      {...(isLabelled
        ? { role: "img", "aria-label": rankName(rank) }
        : { "aria-hidden": true })}
    >
      <defs>
        <linearGradient id={ids.plate} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={look.plate[0]} />
          <stop offset="1" stopColor={look.plate[1]} />
        </linearGradient>
        <linearGradient id={ids.rim} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={look.rim.hi} />
          <stop offset="0.5" stopColor={look.rim.mid} />
          <stop offset="1" stopColor={look.rim.lo} />
        </linearGradient>
        <linearGradient id={ids.mark} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={look.mark.hi} />
          <stop offset="0.55" stopColor={look.mark.mid} />
          <stop offset="1" stopColor={look.mark.lo} />
        </linearGradient>
        {look.hasSheen && (
          <linearGradient id={ids.sheen} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0.3" stopColor="#ffffff" stopOpacity={0} />
            <stop offset="0.42" stopColor="#ffffff" stopOpacity={0.2} />
            <stop offset="0.5" stopColor="#ffffff" stopOpacity={0} />
          </linearGradient>
        )}
        {look.halo && (
          <radialGradient id={ids.halo} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0.55" stopColor={look.halo} stopOpacity={0.5} />
            <stop offset="1" stopColor={look.halo} stopOpacity={0} />
          </radialGradient>
        )}
        {isWarlord && (
          <radialGradient id={ids.ember} cx="0.5" cy="0.56" r="0.45">
            <stop offset="0" stopColor={EMBER} stopOpacity={0.7} />
            <stop offset="1" stopColor={EMBER} stopOpacity={0} />
          </radialGradient>
        )}
      </defs>

      {look.halo && (
        <circle cx={50} cy={50} r={50} fill={`url(#${ids.halo})`} />
      )}
      {tier === "high" && (
        <Wings
          fill={isWarlord ? markFill : rimFill}
          edge={look.edge}
          transform={WINGS_BEHIND}
        />
      )}
      <path
        d={plate}
        fill={`url(#${ids.plate})`}
        stroke={look.edge}
        strokeWidth={7}
        strokeLinejoin="round"
      />
      <path
        d={plate}
        fill="none"
        stroke={rimFill}
        strokeWidth={4.5}
        strokeLinejoin="round"
      />
      <path
        d={plate}
        transform={BEVEL}
        fill="none"
        stroke={isWarlord ? EMBER : look.rim.mid}
        strokeOpacity={isWarlord ? 0.75 : 0.4}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      {isWarlord && (
        <path d={plate} transform={BEVEL} fill={`url(#${ids.ember})`} />
      )}
      <Insignia rank={rank} fill={markFill} edge={look.edge} ember={EMBER} />
      {look.hasSheen && <path d={plate} fill={`url(#${ids.sheen})`} />}
    </svg>
  );
}
