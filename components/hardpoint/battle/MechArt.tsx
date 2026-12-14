import type { UnitId } from "@/lib/hardpoint/battle/types";

interface MechArtProps {
  unit: UnitId;
  className?: string;
}

/**
 * Every mech in its faction's design language (0.14.0), in profile facing
 * right, in a 64x48 box with the ground at y 46. Flat tones (a lit face, a
 * mid and a shade) under one crisp outline per faction, so it reads at a
 * hand card's 70px and stays light on a full board.
 *
 * - Brass Legion: squat, wide, riveted oxblood plate over a gunmetal
 *   lower hull and feet (0.19.1, a second tone), brass trim and heraldic
 *   shields.
 * - Red Rattlers: lean hot-rods in rust and black: exposed chrome pistons,
 *   exhaust stacks, hazard stripes, welded asymmetric plates.
 * - The Quiet: tall, thin, faceted slate with no visible joints and one
 *   cold teal line.
 * - Overwatch: clean white institutional panels, lens clusters, masts and
 *   dishes in signal blue and amber.
 * - Neutral: plain gunmetal that sits in any deck.
 *
 * A faction's main tones read CSS variables (`--hp-paint-mid`, `-shade`,
 * `-lit`, `-trim`, `-trim-lit`, `-glow`) with the faction's own colours
 * as the fallback, so a paint from the faction tree (0.17.0) is a palette
 * swap set on a parent (components/hardpoint/tree/looks.ts). Neutral
 * reads none: it stays gunmetal under any paint.
 */

/* ---- Brass Legion ---- */
const BR = {
  ink: "stroke-[#14060a]",
  plate: "fill-[var(--hp-paint-mid,#6e1f2b)]",
  shade: "fill-[var(--hp-paint-shade,#471119)]",
  lit: "fill-[var(--hp-paint-lit,#8f2e3c)]",
  brass: "fill-[var(--hp-paint-trim,#c9a24a)]",
  brassLit: "fill-[var(--hp-paint-trim-lit,#efd38a)]",
  iron: "fill-[#2b2226]",
  ironLit: "fill-[#4a3d42]",
  /** The second tone: gunmetal lower hull and feet, under any paint. */
  steel: "fill-[#615b5e]",
  steelDark: "fill-[#3f393c]",
  glow: "fill-[#ffd27a]",
} as const;

/* ---- Red Rattlers ---- */
const RR = {
  ink: "stroke-[#0d0806]",
  rust: "fill-[var(--hp-paint-mid,#a8401a)]",
  rustDark: "fill-[var(--hp-paint-shade,#6b2610)]",
  rustLit: "fill-[var(--hp-paint-lit,#d0622b)]",
  black: "fill-[#1d1815]",
  blackLit: "fill-[#352c27]",
  chrome: "fill-[#d3d8dc]",
  chromeDark: "fill-[#80888f]",
  hazard: "fill-[var(--hp-paint-trim,#f08a1c)]",
  glow: "fill-[#ffc46b]",
  flame: "fill-[#f97316]",
} as const;

/* ---- The Quiet ---- */
const QT = {
  ink: "stroke-[#040708]",
  body: "fill-[var(--hp-paint-mid,#2b383e)]",
  dark: "fill-[var(--hp-paint-shade,#161e22)]",
  facet: "fill-[var(--hp-paint-lit,#3e4f56)]",
  void: "fill-[#0b1013]",
  teal: "fill-[var(--hp-paint-glow,#5eead4)]",
  line: "stroke-[var(--hp-paint-glow,#2dd4bf)]",
} as const;

/* ---- Overwatch ---- */
const OW = {
  ink: "stroke-[#0a111b]",
  panel: "fill-[var(--hp-paint-mid,#dde4ec)]",
  shade: "fill-[var(--hp-paint-shade,#a3b1c1)]",
  lit: "fill-[var(--hp-paint-lit,#f7f9fb)]",
  dark: "fill-[#3a4757]",
  joint: "fill-[#1f2935]",
  blue: "fill-[var(--hp-paint-trim,#2f6fea)]",
  amber: "fill-[#f59e0b]",
  lens: "fill-[#0c1520]",
} as const;

/* ---- Neutral ---- */
const NT = {
  ink: "stroke-[#0b0f14]",
  mid: "fill-[#5b6672]",
  dark: "fill-[#39424c]",
  lit: "fill-[#7d8996]",
  joint: "fill-[#20272e]",
  visor: "fill-[#f5b041]",
} as const;

/** No outline: glows, seams and small marks. */
const BARE = "stroke-none";

interface InkProps {
  ink: string;
  children: React.ReactNode;
}

/** One crisp outline round everything inside. */
function Ink({ ink, children }: InkProps) {
  return (
    <g strokeWidth={0.6} strokeLinejoin="round" className={ink}>
      {children}
    </g>
  );
}

interface RivetsProps {
  at: readonly (readonly [number, number])[];
  className: string;
  r?: number;
}

function Rivets({ at, className, r = 0.7 }: RivetsProps) {
  return (
    <g className={BARE}>
      {at.map(([cx, cy]) => (
        <circle
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r={r}
          className={className}
        />
      ))}
    </g>
  );
}

interface HazardProps {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A hazard strip: orange with black slants. */
function Hazard({ x, y, w, h }: HazardProps) {
  const slants: number[] = [];
  for (let sx = x - h; sx < x + w; sx += h * 1.6) slants.push(sx);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} className={RR.hazard} />
      <g className={BARE}>
        {slants.map((sx) => (
          <path
            key={sx}
            d={`M${Math.max(x, sx)} ${y + h} L${Math.min(x + w, sx + h * 0.8)} ${y + h} L${Math.min(x + w, sx + h * 1.6)} ${y} L${Math.max(x, sx + h * 0.8)} ${y} Z`}
            className={RR.black}
          />
        ))}
      </g>
    </g>
  );
}

interface LimbProps {
  points: string;
  width: number;
  className: string;
}

/** A leg or strut drawn as a thick stroke with its own outline. */
function Limb({ points, width, className }: LimbProps) {
  return (
    <>
      <polyline
        points={points}
        strokeWidth={width + 1.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="fill-none stroke-black/80"
      />
      <polyline
        points={points}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`fill-none ${className}`}
      />
    </>
  );
}

/* ================= Brass Legion ================= */

/** A slab of riveted plate behind a tower shield wearing the crest. */
function Bulwark() {
  return (
    <Ink ink={BR.ink}>
      <rect x={16} y={33} width={8} height={10} className={BR.iron} />
      <rect x={29} y={33} width={8} height={10} className={BR.iron} />
      <path d="M12 47 V43 Q12 41 15 41 H25 L27 47 Z" className={BR.steelDark} />
      <path d="M26 47 V43 Q26 41 29 41 H39 L41 47 Z" className={BR.steel} />
      <rect x={12} y={45} width={15} height={1.6} className={BR.brass} />
      <rect x={26} y={45} width={15} height={1.6} className={BR.brass} />
      <rect x={14} y={30} width={25} height={5} className={BR.iron} />
      <path d="M10 15 L15 9 H35 L40 15 V32 H10 Z" className={BR.plate} />
      <path d="M15 9 H35 L38 13 H12 Z" className={BR.lit} />
      <rect x={10} y={15} width={4} height={17} className={BR.shade} />
      <rect x={14} y={24.2} width={26} height={7.8} className={BR.steel} />
      <rect x={10} y={22} width={30} height={2.2} className={BR.brass} />
      <Rivets
        at={[
          [17, 28],
          [23, 28],
          [29, 28],
          [35, 28],
        ]}
        className={BR.brassLit}
      />
      <path d="M20 9 L22 4 H30 L32 9 Z" className={BR.iron} />
      <rect
        x={25}
        y={5.6}
        width={6}
        height={1.3}
        className={`${BR.glow} ${BARE}`}
      />
      <path d="M7 13 Q7 8 13 8 H21 V19 H7 Z" className={BR.lit} />
      <path d="M7 18 H21" strokeWidth={1.2} className="stroke-[#c9a24a]" />
      <path
        d="M39 3 H57 V28 Q57 37 48 44 Q39 37 39 28 Z"
        className={BR.brass}
      />
      <path
        d="M41.5 5.5 H54.5 V28 Q54.5 35.5 48 41 Q41.5 35.5 41.5 28 Z"
        className={BR.plate}
      />
      <path
        d="M48 5.5 V41 Q41.5 35.5 41.5 28 V5.5 Z"
        className={`${BR.shade} ${BARE}`}
      />
      <path
        d="M42.5 25 L48 19.5 L53.5 25 V28.5 L48 23 L42.5 28.5 Z"
        className={BR.brassLit}
      />
      <circle cx={48} cy={12} r={2.4} className={BR.brass} />
      <circle cx={48} cy={12} r={1} className={`${BR.plate} ${BARE}`} />
      <Rivets
        at={[
          [40.3, 8],
          [55.7, 8],
          [40.3, 17],
          [55.7, 17],
          [40.6, 27],
          [55.4, 27],
        ]}
        className={BR.glow}
        r={0.55}
      />
    </Ink>
  );
}

/** A squat armoured tub on stubby legs, a fat brass-banded tube aimed high. */
function Mortar() {
  return (
    <Ink ink={BR.ink}>
      {[11, 26, 41].map((x) => (
        <g key={x}>
          <rect x={x + 1} y={35} width={6} height={8} className={BR.iron} />
          <path
            d={`M${x - 1} 47 V44 Q${x - 1} 42 ${x + 2} 42 H${x + 7} L${x + 10} 47 Z`}
            className={BR.steel}
          />
        </g>
      ))}
      <g transform="rotate(-52 31 21)">
        <rect
          x={29}
          y={15}
          width={22}
          height={11}
          rx={1}
          className={BR.plate}
        />
        <rect
          x={29}
          y={15}
          width={22}
          height={3}
          className={`${BR.lit} ${BARE}`}
        />
        <rect x={35} y={14.5} width={2.2} height={12} className={BR.brass} />
        <rect x={42} y={14.5} width={2.2} height={12} className={BR.brass} />
        <rect x={49} y={13} width={4} height={15} rx={1} className={BR.brass} />
        <rect
          x={52}
          y={15}
          width={1.4}
          height={11}
          className={`${BR.iron} ${BARE}`}
        />
      </g>
      <path d="M6 27 L11 20 H51 L56 27 V37 H6 Z" className={BR.plate} />
      <path d="M11 20 H51 L54 24 H8 Z" className={BR.lit} />
      <rect x={6} y={27} width={4} height={10} className={BR.shade} />
      <rect x={10} y={32} width={46} height={5} className={BR.steel} />
      <rect x={6} y={30} width={50} height={2} className={BR.brass} />
      <Rivets
        at={[
          [13, 34.5],
          [21, 34.5],
          [29, 34.5],
          [37, 34.5],
          [45, 34.5],
        ]}
        className={BR.brassLit}
      />
      <circle cx={31} cy={21} r={4.5} className={BR.ironLit} />
      <circle cx={31} cy={21} r={1.8} className={BR.brass} />
      <rect x={13} y={14} width={8} height={6} rx={1} className={BR.iron} />
      <rect
        x={15}
        y={15.8}
        width={5}
        height={1.4}
        className={`${BR.glow} ${BARE}`}
      />
      <path d="M44 26 h6 v3 l-3 2 l-3 -2 z" className={BR.brassLit} />
    </Ink>
  );
}

/** A siege walker on four stout legs, twin long barrels with brass brakes. */
function Artillery() {
  return (
    <Ink ink={BR.ink}>
      {[9, 19, 36, 46].map((x, i) => (
        <g key={x}>
          <rect
            x={x + 1}
            y={33}
            width={6}
            height={10}
            className={i % 3 === 0 ? BR.iron : BR.ironLit}
          />
          <path
            d={`M${x - 1} 47 V44 Q${x - 1} 42 ${x + 2} 42 H${x + 7} L${x + 10} 47 Z`}
            className={i % 3 === 0 ? BR.steelDark : BR.steel}
          />
        </g>
      ))}
      <g transform="rotate(-24 34 16)">
        <rect x={34} y={12} width={27} height={3} className={BR.ironLit} />
        <rect x={34} y={16.5} width={25} height={3} className={BR.iron} />
        <rect
          x={58}
          y={10.6}
          width={5}
          height={5.8}
          rx={0.6}
          className={BR.brass}
        />
        <rect
          x={56}
          y={15.1}
          width={5}
          height={5.8}
          rx={0.6}
          className={BR.brass}
        />
        <rect
          x={33}
          y={10}
          width={10}
          height={11.5}
          rx={1}
          className={BR.plate}
        />
        <rect x={39.5} y={10} width={1.6} height={11.5} className={BR.brass} />
      </g>
      <path d="M5 25 L10 19 H53 L58 25 V35 H5 Z" className={BR.plate} />
      <path d="M10 19 H53 L56 22.5 H7 Z" className={BR.lit} />
      <rect x={5} y={29} width={53} height={6} className={BR.steel} />
      <rect x={5} y={31.5} width={53} height={3.5} className={BR.steelDark} />
      <rect x={5} y={27} width={53} height={2} className={BR.brass} />
      <path d="M17 19 L21 10 H37 L41 19 Z" className={BR.plate} />
      <path d="M21 10 H37 L38.5 13 H19.7 Z" className={BR.lit} />
      <rect
        x={23}
        y={14}
        width={8}
        height={1.5}
        className={`${BR.glow} ${BARE}`}
      />
      <path
        d="M9 21.5 h7 v5 q0 3 -3.5 4.5 q-3.5 -1.5 -3.5 -4.5 z"
        className={BR.brass}
      />
      <path
        d="M12.5 21.5 v9.5"
        strokeWidth={0.9}
        className="stroke-[#5a1621]"
      />
      <Rivets
        at={[
          [20, 24],
          [28, 24],
          [36, 24],
          [44, 24],
          [52, 24],
        ]}
        className={BR.brassLit}
      />
    </Ink>
  );
}

/** A pointed gothic window: an iron arch with a lit slit inside. */
function Lancet({ x, y }: { x: number; y: number }) {
  return (
    <>
      <path
        d={`M${x} ${y + 6} V${y + 2.4} Q${x} ${y} ${x + 1.6} ${y - 0.8} Q${x + 3.2} ${y} ${x + 3.2} ${y + 2.4} V${y + 6} Z`}
        className={BR.iron}
      />
      <path
        d={`M${x + 1} ${y + 5.4} V${y + 2.6} Q${x + 1} ${y + 1.2} ${x + 1.6} ${y + 0.8} Q${x + 2.2} ${y + 1.2} ${x + 2.2} ${y + 2.6} V${y + 5.4} Z`}
        className={`${BR.glow} ${BARE} opacity-80`}
      />
    </>
  );
}

/**
 * The Cathedral (Arsenal): a walking fortress-church on six stout legs.
 * Flying buttresses climb from pinnacled piers to a belfry and spire, and
 * a brass rose window is its lens. The biggest thing on the board.
 */
function Cathedral() {
  return (
    <Ink ink={BR.ink}>
      {[4, 13, 22, 33, 42, 51].map((x, i) => (
        <g key={x}>
          <rect
            x={x + 1.5}
            y={35}
            width={6}
            height={8}
            className={i % 2 ? BR.ironLit : BR.iron}
          />
          <path
            d={`M${x - 0.5} 47 V44 Q${x - 0.5} 42 ${x + 2.5} 42 H${x + 7.5} L${x + 10} 47 Z`}
            className={i % 2 ? BR.steel : BR.steelDark}
          />
        </g>
      ))}
      {/* The piers, each topped by a brass-tipped pinnacle. */}
      <path d="M4 21 V9 L6.5 1.6 L9 9 V21 Z" className={BR.plate} />
      <path d="M4 21 V9 L6.5 1.6 V21 Z" className={`${BR.shade} ${BARE}`} />
      <path d="M53 21 V9 L55.5 1.6 L58 9 V21 Z" className={BR.plate} />
      <path d="M53 21 V9 L55.5 1.6 V21 Z" className={`${BR.shade} ${BARE}`} />
      <rect x={3.4} y={8.4} width={6.2} height={1.4} className={BR.brass} />
      <rect x={52.4} y={8.4} width={6.2} height={1.4} className={BR.brass} />
      <circle cx={6.5} cy={1.6} r={0.8} className={BR.brassLit} />
      <circle cx={55.5} cy={1.6} r={0.8} className={BR.brassLit} />
      {/* Flying buttresses: an arm from each pier to the tower. */}
      <path d="M8.6 11 L25.5 10 V13.6 Q15.6 13.6 9 19 Z" className={BR.shade} />
      <path
        d="M53.4 11 L36.5 10 V13.6 Q46.4 13.6 53 19 Z"
        className={BR.plate}
      />
      <path d="M8.6 11 L25.5 10 V11.3 L9 12.3 Z" className={BR.brass} />
      <path d="M53.4 11 L36.5 10 V11.3 L53 12.3 Z" className={BR.brass} />
      {/* The belfry, its bell, and a tall spire. */}
      <rect x={25} y={9} width={12} height={11} className={BR.plate} />
      <rect x={25} y={9} width={2.8} height={11} className={BR.shade} />
      <path
        d="M28.4 18.6 V13.6 Q28.4 11.2 31 10.6 Q33.6 11.2 33.6 13.6 V18.6 Z"
        className={BR.iron}
      />
      <path
        d="M29.5 17.4 Q29.5 13.6 31 13.2 Q32.5 13.6 32.5 17.4 Z"
        className={BR.brass}
      />
      <rect
        x={29.1}
        y={17.2}
        width={3.8}
        height={0.9}
        className={BR.brassLit}
      />
      <path d="M26.4 9.4 L31 0.2 L35.6 9.4 Z" className={BR.iron} />
      <path d="M31 0.2 L35.6 9.4 H31 Z" className={`${BR.ironLit} ${BARE}`} />
      <path d="M24.2 9.6 L25.4 5.6 L26.6 9.6 Z" className={BR.iron} />
      <path d="M35.4 9.6 L36.6 5.6 L37.8 9.6 Z" className={BR.iron} />
      <rect x={24} y={8.4} width={14} height={1.4} className={BR.brass} />
      <rect x={29.6} y={4.6} width={2.8} height={0.9} className={BR.brass} />
      {/* The nave: the long hull under it all. */}
      <path d="M2 25 L7 19.5 H55 L60 25 V37 H2 Z" className={BR.plate} />
      <path d="M7 19.5 H55 L57.6 22.4 H4.4 Z" className={BR.lit} />
      <rect x={2} y={25} width={4} height={12} className={BR.shade} />
      <rect x={6} y={31.2} width={54} height={5.8} className={BR.steel} />
      <rect
        x={6}
        y={34.2}
        width={54}
        height={2.8}
        className={`${BR.steelDark} ${BARE}`}
      />
      <rect x={2} y={29.4} width={58} height={2} className={BR.brass} />
      <Lancet x={9} y={23} />
      <Lancet x={15} y={23} />
      <Lancet x={21} y={23} />
      <Lancet x={27} y={23} />
      <Rivets
        at={[
          [10, 33.6],
          [17, 33.6],
          [24, 33.6],
          [31, 33.6],
          [38, 33.6],
        ]}
        className={BR.brassLit}
      />
      {/* Twin short guns under the window. */}
      <rect x={56} y={31.6} width={7} height={1.8} className={BR.iron} />
      <rect x={56} y={34.2} width={6} height={1.8} className={BR.ironLit} />
      <rect x={61.4} y={31.2} width={1.8} height={2.6} className={BR.brass} />
      {/* The rose window: the lens. */}
      <circle cx={45} cy={25.5} r={6.6} className={BR.brass} />
      <circle cx={45} cy={25.5} r={5} className={BR.iron} />
      <circle
        cx={45}
        cy={25.5}
        r={4.3}
        className={`${BR.glow} ${BARE} opacity-90`}
      />
      <g strokeWidth={0.7} className="stroke-[#2b2226]">
        <path d="M45 21.2 V29.8 M40.7 25.5 H49.3 M42 22.5 L48 28.5 M48 22.5 L42 28.5" />
      </g>
      <circle cx={45} cy={25.5} r={1.4} className={BR.brass} />
      <Rivets
        at={[
          [45, 19.6],
          [50.9, 25.5],
          [45, 31.4],
          [39.1, 25.5],
        ]}
        className={BR.brassLit}
        r={0.5}
      />
    </Ink>
  );
}

/* ================= Red Rattlers ================= */

/**
 * The Wrecker (Arsenal): a hot-rod demolition walker on long pistoned
 * legs, three raked stacks spitting flame, a crane boom swinging a
 * studded wrecking ball out front.
 */
function Wrecker() {
  return (
    <Ink ink={RR.ink}>
      <g className={BARE}>
        <path
          d="M44 20 Q45 30 52 36"
          strokeWidth={1}
          className="fill-none stroke-[#ea580c]/55"
        />
        <path
          d="M41 23 Q42.5 31 47.5 36.5"
          strokeWidth={0.8}
          className="fill-none stroke-[#ea580c]/35"
        />
      </g>
      <Limb points="33,24 42,32 38,44" width={3} className="stroke-[#352c27]" />
      <Limb
        points="22,24 13,33 18,44"
        width={3.6}
        className="stroke-[#1d1815]"
      />
      <path
        d="M35 25 L41 30.5"
        strokeWidth={1.1}
        className="stroke-[#d3d8dc]"
      />
      <path
        d="M21 25.5 L14.5 32"
        strokeWidth={1.1}
        className="stroke-[#d3d8dc]"
      />
      <circle cx={42} cy={32} r={2.2} className={RR.chrome} />
      <circle cx={13} cy={33} r={2.5} className={RR.chrome} />
      <circle cx={13} cy={33} r={0.8} className={`${RR.black} ${BARE}`} />
      <path d="M34 47 L37 43 H42 L46 47 Z" className={RR.blackLit} />
      <path d="M13 47 L16 43 H21 L25 47 Z" className={RR.black} />
      {[
        [-26, 8, 0],
        [-18, 12.4, 1],
        [-10, 16.8, 2],
      ].map(([deg, x, i]) => (
        <g key={x} transform={`rotate(${deg} ${x + 1.5} 12)`}>
          <rect
            x={x}
            y={i * 0.8}
            width={3}
            height={12 - i * 0.8}
            className={RR.chrome}
          />
          <rect
            x={x}
            y={i * 0.8}
            width={3}
            height={1.8}
            className={RR.chromeDark}
          />
          <path
            d={`M${x + 0.2} ${i * 0.8} q0.8 -2.8 1.3 -0.4 q0.6 -2.2 1.3 0.4 z`}
            className={`${RR.flame} ${BARE}`}
          />
        </g>
      ))}
      {/* The crane boom and its chain. */}
      <Limb points="36,12 55,4" width={2.6} className="stroke-[#1d1815]" />
      <Hazard x={41} y={7.4} w={9} h={1.8} />
      <circle cx={55} cy={4.4} r={1.9} className={RR.chrome} />
      <g className={BARE}>
        {[8, 11, 14, 17, 20].map((y) => (
          <rect
            key={y}
            x={y % 2 ? 54.6 : 54.1}
            y={y - 1.2}
            width={y % 2 ? 0.9 : 1.9}
            height={2.4}
            rx={0.5}
            className={y % 2 ? RR.chromeDark : RR.chrome}
          />
        ))}
      </g>
      {/* The hot-rod body. */}
      <path
        d="M10 15 L16 9 H34 L44 13 L45 21 L40 25.5 H15 L10 21 Z"
        className={RR.rust}
      />
      <path d="M16 9 H34 L38.6 11 H14 Z" className={RR.rustLit} />
      <path d="M10 21 L15 25.5 H40 L42.4 23 H12 Z" className={RR.rustDark} />
      <path d="M24 10.6 H32 L30.5 15.4 H23 Z" className={RR.blackLit} />
      <rect
        x={27.5}
        y={12}
        width={3.4}
        height={1.2}
        className={`${RR.glow} ${BARE}`}
      />
      <Hazard x={13} y={18.6} w={20} h={2.4} />
      <rect x={38} y={13.6} width={6.4} height={8} className={RR.black} />
      <g strokeWidth={0.7} className="stroke-[#d3d8dc]">
        <path d="M39.4 14.4 V20.8 M41.1 14.4 V20.8 M42.8 14.4 V20.8" />
      </g>
      <Rivets
        at={[
          [17, 12],
          [21, 12],
          [36, 17.5],
        ]}
        className={RR.chrome}
        r={0.5}
      />
      {/* The ball. */}
      <circle cx={55} cy={28} r={7} className={RR.black} />
      <path
        d="M49.6 25.6 A6 6 0 0 1 56 21.4 A7.6 7.6 0 0 0 51.2 26.6 Z"
        className={`${RR.chromeDark} ${BARE}`}
      />
      <path
        d="M49 28 A6 6 0 0 0 61 28"
        strokeWidth={1.4}
        className="fill-none stroke-[#f08a1c]"
      />
      <rect x={53.4} y={19.6} width={3.2} height={2.4} className={RR.chrome} />
      <Rivets
        at={[
          [52, 32.4],
          [55, 33.4],
          [58, 32.4],
          [58.8, 24.6],
        ]}
        className={RR.chrome}
        r={0.6}
      />
    </Ink>
  );
}

/** A light chicken-walker: reverse knees, chrome pistons, twin stacks. */
function Scout() {
  return (
    <Ink ink={RR.ink}>
      <Limb points="34,24 27,34 33,44" width={3} className="stroke-[#352c27]" />
      <Limb
        points="29,24 22,34 28,44"
        width={3.4}
        className="stroke-[#1d1815]"
      />
      <path d="M24 34 L30 25" strokeWidth={1} className="stroke-[#d3d8dc]" />
      <path d="M25 47 L28 43 H32 L36 47 Z" className={RR.blackLit} />
      <path d="M20 47 L23 43 H27 L31 47 Z" className={RR.black} />
      <circle cx={22} cy={34} r={1.6} className={RR.chrome} />
      <g transform="rotate(-14 22 12)">
        <rect x={20} y={2} width={2.8} height={10} className={RR.chrome} />
        <rect x={20} y={2} width={2.8} height={1.6} className={RR.chromeDark} />
      </g>
      <g transform="rotate(-8 26 12)">
        <rect x={24.6} y={3.5} width={2.6} height={9} className={RR.chrome} />
        <rect
          x={24.6}
          y={3.5}
          width={2.6}
          height={1.6}
          className={RR.chromeDark}
        />
      </g>
      <path
        d="M18.6 2 q1 -2.6 2.2 -0.2 q0.6 -1.6 1.2 0.4 z"
        className={`${RR.flame} ${BARE}`}
      />
      <path d="M17 19 L23 11 H39 L48 16 L46 24 H21 Z" className={RR.rust} />
      <path d="M23 11 H39 L43 13.4 H21.2 Z" className={RR.rustLit} />
      <path d="M17 19 L21 24 H46 L46.8 21.5 H19 Z" className={RR.rustDark} />
      <path d="M27 11 H34 V16 H27 Z" className={RR.blackLit} />
      <Rivets
        at={[
          [28.2, 12.2],
          [32.8, 12.2],
          [28.2, 14.8],
          [32.8, 14.8],
        ]}
        className={RR.chrome}
        r={0.5}
      />
      <Hazard x={22} y={18} w={12} h={2.2} />
      <path
        d="M39 13.4 L45.5 16.8 L40 17.5 Z"
        className={`${RR.glow} ${BARE}`}
      />
      <rect x={42} y={21} width={16} height={2.4} className={RR.black} />
      <rect x={56} y={20.3} width={3.4} height={3.8} className={RR.chrome} />
    </Ink>
  );
}

/** Long legs mid-stride with exposed pistons; a hot-rod body, big stacks. */
function Strider() {
  return (
    <Ink ink={RR.ink}>
      <g className={BARE}>
        <path d="M2 37 H11" strokeWidth={1} className="stroke-[#ea580c]/60" />
        <path d="M5 41 H13" strokeWidth={1} className="stroke-[#ea580c]/40" />
      </g>
      <Limb points="35,21 45,30 41,44" width={3} className="stroke-[#352c27]" />
      <Limb
        points="27,21 17,31 22,44"
        width={3.4}
        className="stroke-[#1d1815]"
      />
      <path
        d="M37 22 L44 28.5"
        strokeWidth={1.1}
        className="stroke-[#d3d8dc]"
      />
      <path
        d="M26 22.5 L18.5 30"
        strokeWidth={1.1}
        className="stroke-[#d3d8dc]"
      />
      <circle cx={45} cy={30} r={2.2} className={RR.chrome} />
      <circle cx={17} cy={31} r={2.4} className={RR.chrome} />
      <circle cx={17} cy={31} r={0.8} className={`${RR.black} ${BARE}`} />
      <path d="M37 47 L40 43 H45 L49 47 Z" className={RR.blackLit} />
      <path d="M17 47 L20 43 H25 L29 47 Z" className={RR.black} />
      <g transform="rotate(-18 20 10)">
        <rect x={17.5} y={0} width={3.2} height={11} className={RR.chrome} />
        <rect
          x={17.5}
          y={0}
          width={3.2}
          height={1.8}
          className={RR.chromeDark}
        />
      </g>
      <g transform="rotate(-10 24 10)">
        <rect x={22.4} y={1.5} width={3} height={10} className={RR.chrome} />
        <rect
          x={22.4}
          y={1.5}
          width={3}
          height={1.8}
          className={RR.chromeDark}
        />
      </g>
      <path
        d="M18 11 L24 7 H40 L47 12 V19 L41 23 H22 L18 18 Z"
        className={RR.rust}
      />
      <path d="M24 7 H40 L43 9 H21 Z" className={RR.rustLit} />
      <path d="M18 18 L22 23 H41 L44 21 H20 Z" className={RR.rustDark} />
      <path d="M29 9 L37 9 L35 15 L27 15 Z" className={RR.blackLit} />
      <Hazard x={20} y={16.5} w={14} h={2.2} />
      <path
        d="M40 9.5 L46 12.5 L40.5 13.5 Z"
        className={`${RR.glow} ${BARE}`}
      />
      <rect x={44} y={15} width={12} height={3.2} className={RR.black} />
      <rect x={54} y={14.4} width={3.4} height={4.4} className={RR.chrome} />
    </Ink>
  );
}

/** A hunched brawler with a long chrome rail-lance and a striped power pack. */
function Lancer() {
  return (
    <Ink ink={RR.ink}>
      <Limb
        points="27,26 22,36 27,44"
        width={3.2}
        className="stroke-[#352c27]"
      />
      <Limb
        points="33,26 38,36 34,44"
        width={3.6}
        className="stroke-[#1d1815]"
      />
      <path d="M34 27 L37.5 35" strokeWidth={1} className="stroke-[#d3d8dc]" />
      <path d="M23 47 L26 43 H30 L33 47 Z" className={RR.blackLit} />
      <path d="M31 47 L34 43 H38 L42 47 Z" className={RR.black} />
      <rect x={11} y={10} width={10} height={14} rx={1} className={RR.black} />
      <Hazard x={11} y={12} w={10} h={2} />
      <Hazard x={11} y={19} w={10} h={2} />
      <g transform="rotate(-12 13 10)">
        <rect x={12} y={1} width={2.6} height={9} className={RR.chrome} />
      </g>
      <path d="M20 13 L26 8 H37 L41 13 V27 H23 L20 22 Z" className={RR.rust} />
      <path d="M26 8 H37 L39 10.5 H23.5 Z" className={RR.rustLit} />
      <path d="M20 22 L23 27 H41 V24.5 H21.5 Z" className={RR.rustDark} />
      <path d="M33 3 H40 L41.5 8.5 H32 Z" className={RR.black} />
      <rect
        x={36}
        y={4.8}
        width={4.5}
        height={1.4}
        className={`${RR.glow} ${BARE}`}
      />
      <rect x={29} y={15} width={33} height={3.2} className={RR.chrome} />
      <rect x={29} y={18.2} width={26} height={2} className={RR.black} />
      {[37, 43, 49].map((x) => (
        <rect
          key={x}
          x={x}
          y={13.6}
          width={1.8}
          height={7}
          className={RR.rustLit}
        />
      ))}
      <path d="M62 15 L64 16.6 L62 18.2 Z" className={RR.chromeDark} />
      <circle cx={31} cy={19} r={3} className={RR.rustDark} />
    </Ink>
  );
}

/* ================= The Quiet ================= */

/** Crouched and faceted on blade legs, a long thin needle gun. */
function Stalker() {
  return (
    <>
      <g
        strokeWidth={1}
        strokeLinecap="round"
        className={`fill-none ${QT.line} opacity-30`}
      >
        <path d="M3 18 H11" strokeDasharray="2 2" />
        <path d="M1 23 H10" strokeDasharray="3 2" />
        <path d="M4 28 H12" strokeDasharray="2 3" />
      </g>
      <Ink ink={QT.ink}>
        <path
          d="M21 24 L15 35 L20 47 H17.5 L12 35 L18 23 Z"
          className={QT.dark}
        />
        <path
          d="M30 25 L35 35 L31 47 H29 L32 35 L27 26 Z"
          className={QT.void}
        />
        <path
          d="M39 23 L47 33 L43 47 H40.5 L43.5 34 L35 25 Z"
          className={QT.dark}
        />
        <path
          d="M12 20 L30 13 L46 15 L52 20 L44 26 L18 27 Z"
          className={QT.body}
        />
        <path d="M30 13 L46 15 L41 19 L22 18.5 Z" className={QT.facet} />
        <path d="M18 27 L44 26 L41 22.5 L20 23 Z" className={QT.dark} />
        <path d="M46 15 L55 18.5 L52 20.5 Z" className={QT.facet} />
        <path d="M44 21.5 L63 19.8 V20.8 L44 23.6 Z" className={QT.void} />
      </Ink>
      <path d="M21 21.2 L45 20" strokeWidth={0.7} className={QT.line} />
      <circle cx={52} cy={18.6} r={0.9} className={QT.teal} />
    </>
  );
}

/** Tall and thin under a pointed cowl, armoured skirts hiding the joints. */
function Shade() {
  return (
    <>
      <Ink ink={QT.ink}>
        <path d="M26.5 31 L28.5 47 H25 L24 32 Z" className={QT.void} />
        <path d="M35 31 L38.5 47 H35 L33 32 Z" className={QT.dark} />
        <path d="M22.5 22 H41.5 L40 34 L32 36.5 L24 34 Z" className={QT.dark} />
        <path d="M32 22 V36.5 L24 34 L22.5 22 Z" className={QT.void} />
        <path d="M24 9 L32 5 L40 9 L42 23 H22 Z" className={QT.body} />
        <path d="M24 9 L32 5 V23 H22 Z" className={QT.facet} />
        <path d="M40 9 L47.5 6 L45 17.5 L41 15.5 Z" className={QT.facet} />
        <path d="M24 9 L16.5 6 L19 17.5 L23 15.5 Z" className={QT.dark} />
        <path d="M27 9 L32 0 L37 9 L35.5 12.5 H28.5 Z" className={QT.void} />
        <path d="M41 18.5 L61 16.8 V18 L41 20.8 Z" className={QT.void} />
      </Ink>
      <rect x={29} y={9.3} width={6} height={0.9} className={QT.teal} />
      <path
        d="M32 13.5 V35.5"
        strokeWidth={0.6}
        className={`${QT.line} opacity-70`}
      />
    </>
  );
}

/** Scanlines across the Stalker's hull, each [y, from, to]. */
const HOLO_SCAN: readonly (readonly [number, number, number])[] = [
  [15, 25, 46],
  [17, 20, 48],
  [19, 15, 50],
  [21, 13.5, 50],
  [23, 15, 47],
  [25, 17, 44],
];

/**
 * A Holo Decoy: a Stalker that isn't there. Its shape in teal scanlines
 * with a ghost split off it, thrown up by a little emitter on the ground.
 */
function Decoy() {
  const hull = "M12 20 L30 13 L46 15 L52 20 L44 26 L18 27 Z";
  return (
    <>
      <path d="M28 45.5 H36 L50 14 H14 Z" className="fill-[#5eead4]/[.06]" />
      <g className="hp-holo">
        <path
          d={hull}
          transform="translate(-2 0.6)"
          strokeWidth={0.6}
          className="fill-none stroke-[#5eead4]/30"
        />
        <path d={hull} className="fill-[#2dd4bf]/[.14]" />
        <g strokeWidth={0.55} className="stroke-[#5eead4]/60">
          {HOLO_SCAN.map(([y, from, to]) => (
            <path key={y} d={`M${from} ${y} H${to}`} />
          ))}
        </g>
        <g
          strokeWidth={0.9}
          strokeLinejoin="round"
          strokeLinecap="round"
          className="fill-none stroke-[#5eead4]"
        >
          <path d={hull} />
          <path d="M46 15 L55 18.5 L52 20.5" />
          <path
            d="M21 25 L15 35 L19 44 M30 26 L34 35 L30 44 M39 24 L46 33 L42 44"
            strokeDasharray="2.2 1.6"
          />
          <path d="M48 21.5 L62 20" strokeDasharray="3 1.6" />
        </g>
      </g>
      <Ink ink={QT.ink}>
        <path d="M26 47 L28 44 H36 L38 47 Z" className={QT.dark} />
      </Ink>
      <rect x={29.5} y={43.6} width={5} height={0.9} className={QT.teal} />
    </>
  );
}

/**
 * The Wraith (Arsenal): a gaunt thing under a tattered shroud that thins
 * to nothing behind it, stooped under a hood with one cold eye and a
 * long blade arm. Almost no teal: the eye and the blade's edge.
 */
function Wraith() {
  return (
    <>
      <g className={BARE}>
        <path
          d="M19 15 L6 17.5 L11 19.4 L2 22.6 L18.6 22 Z"
          className={`${QT.dark} opacity-50`}
        />
        <path
          d="M19 23 L8 28 L12.6 29 L4 33.6 L20 30 Z"
          className={`${QT.void} opacity-40`}
        />
        <path
          d="M20 31 L11 37 L15 37.4 L9 41.6 L21.4 36 Z"
          className={`${QT.dark} opacity-25`}
        />
      </g>
      <Ink ink={QT.ink}>
        <path
          d="M27 33 L23 40.5 L26 47 H24 L20.6 40.5 L25 32 Z"
          className={QT.void}
        />
        <path
          d="M36 33 L40.5 40 L37.5 47 H35.6 L38.4 40 L33.6 34 Z"
          className={QT.dark}
        />
        {/* The shroud, ragged at the hem. */}
        <path
          d="M18 15 L29 9 L41 11 L45.5 20 L44 36 L41.5 31.5 L39 38.5 L36.4 32.6 L33.4 39.6 L30.6 33 L27.6 38 L24.8 31.8 L21.6 35.6 L19.6 25 Z"
          className={QT.body}
        />
        <path
          d="M18 15 L29 9 L30 33 L27.6 38 L24.8 31.8 L21.6 35.6 L19.6 25 Z"
          className={QT.dark}
        />
        <path
          d="M36 12 L41 11 L45.5 20 L44 36 L41.5 31.5 L39.6 22 Z"
          className={QT.facet}
        />
        {/* Shoulder spurs. */}
        <path d="M22 13 L13.5 7.6 L19.4 16 Z" className={QT.void} />
        {/* The blade arm. */}
        <path
          d="M42 21 L57 27.6 L63.4 27.2 L57.6 29.4 L41.6 24.4 Z"
          className={QT.void}
        />
        {/* The hood, stooped forward. */}
        <path
          d="M33 5.6 L41 2.4 L50 8.4 L52.6 14.4 L46.4 17.4 L38 16 L33.4 10.4 Z"
          className={QT.dark}
        />
        <path d="M41 2.4 L50 8.4 L45 9.6 L37 6.6 Z" className={QT.facet} />
        <path
          d="M43.4 10.4 L51 11.6 L51.4 14.4 L46.4 16.2 L42.4 14.6 Z"
          className={QT.void}
        />
      </Ink>
      <path
        d="M44 23.4 L57.6 28.6"
        strokeWidth={0.5}
        className={`${QT.line} opacity-70`}
      />
      <path
        d="M30 11 V31"
        strokeWidth={0.5}
        className={`${QT.line} opacity-25`}
      />
      <circle cx={48.4} cy={12.9} r={2.3} className="fill-[#5eead4]/20" />
      <circle cx={48.4} cy={12.9} r={1.05} className={QT.teal} />
    </>
  );
}

/* ================= Overwatch ================= */

/**
 * The Hunter-Killer (Arsenal): a lean hovering gunship with no legs, a
 * big targeting lens up front, a long rail gun slung under it, held up
 * on two blue thrust wash.
 */
function HunterKiller() {
  return (
    <>
      <g className={BARE}>
        <path d="M15 31 H22 L20.6 40 H16.4 Z" className="fill-[#60a5fa]/30" />
        <path d="M31 31 H37 L35.8 38.5 H32.2 Z" className="fill-[#60a5fa]/25" />
      </g>
      <g
        strokeWidth={0.8}
        strokeDasharray="1.4 1.6"
        strokeLinecap="round"
        className="fill-none stroke-[#93c5fd]/70"
      >
        <path d="M18.5 32 V42 M34 32 V40" />
      </g>
      <Ink ink={OW.ink}>
        {/* Tail fins. */}
        <path d="M9 19 L2.5 12 H6 L14 17 Z" className={OW.shade} />
        <path d="M10 24 L4 30 H7.4 L15 25.6 Z" className={OW.dark} />
        {/* Mast. */}
        <rect x={22.6} y={5} width={1.4} height={9} className={OW.dark} />
        <rect x={20.6} y={8} width={5.4} height={1} className={OW.dark} />
        {/* Thruster pods. */}
        <rect
          x={14}
          y={26}
          width={9}
          height={5.4}
          rx={1.4}
          className={OW.dark}
        />
        <rect
          x={30}
          y={26}
          width={8}
          height={5}
          rx={1.4}
          className={OW.joint}
        />
        {/* The hull. */}
        <path
          d="M7 20 L15 12.4 H39 L48 16 L51 21 L45 27 H13 Z"
          className={OW.panel}
        />
        <path d="M15 12.4 H39 L43 14 H13.4 Z" className={OW.lit} />
        <path d="M9.6 24.6 L13 27 H45 L47.2 24.6 Z" className={OW.shade} />
        <rect
          x={13}
          y={19.4}
          width={24}
          height={1.4}
          className={`${OW.blue} ${BARE}`}
        />
        <path
          d="M16 22.4 l1.6 1.2 l-1.6 1.2 M19 22.4 l1.6 1.2 l-1.6 1.2"
          strokeWidth={0.7}
          className="fill-none stroke-[#f59e0b]"
        />
        {/* The rail gun: two rails with the charge between. */}
        <rect x={26} y={27} width={38} height={1.3} className={OW.joint} />
        <rect x={26} y={30.2} width={36} height={1.3} className={OW.joint} />
        <rect
          x={30}
          y={28.3}
          width={33}
          height={1.9}
          className="fill-[#3b82f6]/55 stroke-none"
        />
        <rect
          x={23}
          y={26.4}
          width={10}
          height={5.6}
          rx={0.8}
          className={OW.dark}
        />
        <rect x={45} y={26.6} width={2} height={5.2} className={OW.shade} />
        <rect x={55} y={26.6} width={2} height={5.2} className={OW.shade} />
        {/* The lens cluster. */}
        <circle cx={45} cy={19.6} r={4.2} className={OW.dark} />
        <circle cx={45.4} cy={19.6} r={3.2} className={OW.lens} />
        <circle cx={40} cy={16.4} r={1.3} className={OW.lens} />
      </Ink>
      <circle cx={45.6} cy={19.6} r={1.5} className={OW.amber} />
      <circle cx={46.2} cy={18.9} r={0.45} className="fill-white/80" />
      <circle cx={23.3} cy={4.8} r={1} className={OW.amber} />
    </>
  );
}

/** A slim walker under a big dish: an antenna mast, a lens cluster. */
function Spotter() {
  return (
    <>
      <g
        strokeWidth={1.1}
        strokeLinecap="round"
        className="fill-none stroke-[#60a5fa]"
      >
        <path d="M50 8 q3.4 4 0 8" />
        <path d="M54.5 5 q5.6 7 0 14" opacity={0.6} />
      </g>
      <Ink ink={OW.ink}>
        <Limb
          points="34,31 30,38 34,44"
          width={2.4}
          className="stroke-[#3a4757]"
        />
        <Limb
          points="27,31 23,38 27,44"
          width={2.6}
          className="stroke-[#1f2935]"
        />
        <path d="M30 47 L32 44 H37 L39 47 Z" className={OW.dark} />
        <path d="M22 47 L24 44 H29 L31 47 Z" className={OW.joint} />
        <rect x={27.5} y={11} width={2.6} height={12} className={OW.dark} />
        <path d="M18 22 H40 Q44 22 44 26 V31 H18 Z" className={OW.panel} />
        <path d="M18 22 H40 Q42.5 22 43.4 24 H18 Z" className={OW.lit} />
        <rect x={18} y={29} width={26} height={2} className={OW.shade} />
        <rect
          x={18}
          y={26.4}
          width={20}
          height={1.4}
          className={`${OW.blue} ${BARE}`}
        />
        <circle cx={41} cy={26.5} r={3.2} className={OW.lens} />
        <circle cx={41} cy={26.5} r={1.4} className={`${OW.amber} ${BARE}`} />
        <circle cx={37} cy={24.6} r={1.3} className={OW.lens} />
        <g transform="rotate(-24 27 9)">
          <ellipse cx={27} cy={9} rx={12} ry={4.4} className={OW.panel} />
          <ellipse cx={27} cy={8} rx={10} ry={2.8} className={OW.shade} />
          <path d="M27 8 V2" strokeWidth={0.8} className="stroke-[#3a4757]" />
        </g>
        <circle cx={29.4} cy={1.8} r={1.2} className={OW.amber} />
        <path d="M31 12 L40 3" strokeWidth={0.9} className="stroke-[#3a4757]" />
      </Ink>
      <circle cx={40} cy={3} r={1} className={OW.amber} />
    </>
  );
}

interface DroneProps {
  x: number;
  y: number;
}

/** A small quad drone, its light blue. */
function Drone({ x, y }: DroneProps) {
  return (
    <g>
      <rect
        x={x - 5}
        y={y - 1.6}
        width={3.4}
        height={0.9}
        className={OW.dark}
      />
      <rect
        x={x + 1.6}
        y={y - 1.6}
        width={3.4}
        height={0.9}
        className={OW.dark}
      />
      <rect
        x={x - 3.4}
        y={y - 0.8}
        width={6.8}
        height={2.6}
        rx={1}
        className={OW.panel}
      />
      <circle
        cx={x + 2}
        cy={y + 0.5}
        r={0.7}
        className={`${OW.blue} ${BARE}`}
      />
    </g>
  );
}

/** A boxy hangar walker, its bay door lit, three drones away ahead. */
function DroneBay() {
  return (
    <>
      <path
        d="M39 26 Q46 20 49 12 M39 30 Q50 26 58 21 M40 32 Q45 31 49 30"
        strokeWidth={0.7}
        strokeDasharray="1.5 1.8"
        className="fill-none stroke-[#60a5fa]/60"
      />
      <Ink ink={OW.ink}>
        {[7, 15, 26, 34].map((x, i) => (
          <g key={x}>
            <rect
              x={x}
              y={36}
              width={4}
              height={8}
              className={i % 2 ? OW.dark : OW.joint}
            />
            <path
              d={`M${x - 1.5} 47 L${x - 0.5} 43.5 H${x + 4.5} L${x + 5.5} 47 Z`}
              className={OW.dark}
            />
          </g>
        ))}
        <path d="M3 24 L9 16 H35 L41 23 V37 H3 Z" className={OW.panel} />
        <path d="M9 16 H35 L38 19.5 H6.4 Z" className={OW.lit} />
        <rect x={3} y={33.5} width={38} height={3.5} className={OW.shade} />
        <rect x={30} y={23.5} width={9.5} height={10} className={OW.lens} />
        <rect
          x={31.2}
          y={25}
          width={1.4}
          height={7}
          className={`${OW.blue} ${BARE}`}
        />
        <rect
          x={5}
          y={26}
          width={22}
          height={1.6}
          className={`${OW.blue} ${BARE}`}
        />
        <path
          d="M7 29.5 l2 1.5 l-2 1.5 M10 29.5 l2 1.5 l-2 1.5"
          strokeWidth={0.8}
          className="fill-none stroke-[#f59e0b]"
        />
        <rect x={14} y={9} width={1.4} height={7} className={OW.dark} />
        <rect
          x={19}
          y={12.5}
          width={7}
          height={3.5}
          rx={1}
          className={OW.dark}
        />
        <Drone x={49} y={11} />
        <Drone x={58} y={20} />
        <Drone x={50} y={29} />
      </Ink>
      <circle cx={14.7} cy={8.6} r={1.1} className={OW.amber} />
    </>
  );
}

/** A light sentry post on legs: a tall mast, a lens head, a long rifle. */
function Picket() {
  return (
    <>
      <Ink ink={OW.ink}>
        <Limb
          points="34,29 37,37 34,44"
          width={2.2}
          className="stroke-[#3a4757]"
        />
        <Limb
          points="28,29 25,37 28,44"
          width={2.4}
          className="stroke-[#1f2935]"
        />
        <path d="M31 47 L32.5 44 H37 L38.5 47 Z" className={OW.dark} />
        <path d="M23 47 L24.5 44 H29 L30.5 47 Z" className={OW.joint} />
        <rect x={25.6} y={1} width={1.4} height={11} className={OW.dark} />
        <rect x={23.5} y={4} width={5.6} height={1} className={OW.dark} />
        <path d="M23 15 H38 V29 H23 Z" className={OW.panel} />
        <rect x={23} y={15} width={15} height={2.4} className={OW.lit} />
        <rect x={23} y={26} width={15} height={3} className={OW.shade} />
        <rect
          x={23}
          y={21}
          width={15}
          height={1.4}
          className={`${OW.blue} ${BARE}`}
        />
        <rect x={25} y={9.5} width={12} height={6} rx={2} className={OW.dark} />
        <circle cx={34.5} cy={12.5} r={2.2} className={OW.lens} />
        <circle cx={34.5} cy={12.5} r={0.9} className={`${OW.amber} ${BARE}`} />
        <rect x={36} y={21.6} width={27} height={1.6} className={OW.joint} />
        <rect
          x={40}
          y={19.2}
          width={8}
          height={2.2}
          rx={0.6}
          className={OW.dark}
        />
        <rect x={34} y={20} width={5} height={5} className={OW.shade} />
      </Ink>
      <circle cx={26.3} cy={0.9} r={1} className={OW.amber} />
    </>
  );
}

/* ================= Neutral ================= */

/** A heavy frame with big fists: plain gunmetal, the line's bruiser. */
function Brawler() {
  return (
    <Ink ink={NT.ink}>
      <rect x={22} y={30} width={7} height={13} className={NT.dark} />
      <rect x={35} y={30} width={7} height={13} className={NT.dark} />
      <rect x={21} y={33} width={9} height={4} rx={1} className={NT.mid} />
      <rect x={34} y={33} width={9} height={4} rx={1} className={NT.mid} />
      <path d="M18 47 V44 Q18 42 21 42 H29 L31 47 Z" className={NT.mid} />
      <path d="M33 47 V44 Q33 42 36 42 H44 L46 47 Z" className={NT.mid} />
      <path d="M17 12 L21 7 H43 L47 12 V31 H17 Z" className={NT.mid} />
      <path d="M21 7 H43 L45.4 10 H18.6 Z" className={NT.lit} />
      <rect x={17} y={12} width={4} height={19} className={NT.dark} />
      <g strokeWidth={0.9} className="stroke-[#20272e]">
        <path d="M27 20 H37 M27 23 H37 M27 26 H37" />
      </g>
      <path d="M26 3 H38 L39 8 H25 Z" className={NT.dark} />
      <rect
        x={28}
        y={4.6}
        width={8}
        height={1.5}
        className={`${NT.visor} ${BARE}`}
      />
      <rect x={6} y={9} width={12} height={12} rx={3} className={NT.lit} />
      <rect x={46} y={9} width={12} height={12} rx={3} className={NT.mid} />
      <rect x={7} y={20} width={9} height={10} className={NT.dark} />
      <rect x={48} y={20} width={9} height={10} className={NT.dark} />
      <rect x={5} y={29} width={13} height={10} rx={2} className={NT.mid} />
      <rect x={46} y={29} width={13} height={10} rx={2} className={NT.lit} />
      <path
        d="M5 33 H18 M46 33 H59"
        strokeWidth={0.8}
        className="stroke-[#20272e]"
      />
    </Ink>
  );
}

/** A plain foot soldier of a mech with a rifle: cheap and everywhere. */
function Militia() {
  return (
    <Ink ink={NT.ink}>
      <rect x={24} y={30} width={6} height={13} className={NT.dark} />
      <rect x={34} y={30} width={6} height={13} className={NT.joint} />
      <path d="M21 47 V44.5 Q21 43 23 43 H30 L32 47 Z" className={NT.mid} />
      <path d="M32 47 V44.5 Q32 43 34 43 H41 L43 47 Z" className={NT.dark} />
      <path
        d="M21 16 Q21 14 23 14 H41 Q43 14 43 16 V31 H21 Z"
        className={NT.mid}
      />
      <rect x={21} y={14} width={22} height={3} rx={1.5} className={NT.lit} />
      <rect x={21} y={17} width={3.5} height={14} className={NT.dark} />
      <rect x={27} y={8} width={10} height={7} rx={1.2} className={NT.dark} />
      <rect
        x={31}
        y={10}
        width={5.4}
        height={1.6}
        className={`${NT.visor} ${BARE}`}
      />
      <rect x={38} y={20} width={21} height={2.6} className={NT.joint} />
      <rect x={45} y={22.6} width={3} height={4.4} className={NT.joint} />
      <rect x={35} y={18} width={6.5} height={7} rx={1} className={NT.lit} />
    </Ink>
  );
}

const ART: Record<UnitId, () => React.JSX.Element> = {
  scout: Scout,
  decoy: Decoy,
  brawler: Brawler,
  lancer: Lancer,
  artillery: Artillery,
  stalker: Stalker,
  dronebay: DroneBay,
  spotter: Spotter,
  strider: Strider,
  militia: Militia,
  bulwark: Bulwark,
  mortar: Mortar,
  shade: Shade,
  picket: Picket,
  cathedral: Cathedral,
  wrecker: Wrecker,
  wraith: Wraith,
  hunterKiller: HunterKiller,
};

/** A mech in its faction's look, in profile, facing right. */
export default function MechArt({ unit, className = "" }: MechArtProps) {
  const Art = ART[unit];
  return (
    <svg viewBox="0 0 64 48" aria-hidden="true" className={className}>
      <ellipse cx={32} cy={46.8} rx={23} ry={1.4} className="fill-black/45" />
      <Art />
    </svg>
  );
}
