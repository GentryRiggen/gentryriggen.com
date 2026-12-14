import type { OrderId } from "@/lib/hardpoint/battle/types";

interface OrderArtProps {
  order: OrderId;
  className?: string;
}

/**
 * Each order drawn in its faction's colours (0.14.0), in the same 64x48 box
 * as the mech art: Barrage in brass and oxblood, Overcharge in rust and
 * chrome, EMP in slate and teal, Scan in white, blue and amber, and the
 * Neutral orders (Field Repair, Flare) in gunmetal with an amber light.
 */

const INK = "stroke-[#0b0f14]";
const BARE = "stroke-none";

/** Brass: three shells coming down on a lane, the far line burning. */
function Barrage() {
  const shells: readonly (readonly [number, number])[] = [
    [18, 6],
    [32, 2],
    [46, 7],
  ];
  return (
    <>
      <g
        strokeWidth={0.9}
        strokeDasharray="1.6 1.8"
        className="stroke-[#e8c872]/45"
      >
        {shells.map(([x, y]) => (
          <path key={x} d={`M${x - 5} ${y - 6} L${x} ${y + 2}`} />
        ))}
      </g>
      <g strokeWidth={0.6} strokeLinejoin="round" className="stroke-[#14060a]">
        {shells.map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(-28)`}>
            <path d="M-3 0 H3 V10 L0 15 L-3 10 Z" className="fill-[#c9a24a]" />
            <rect
              x={-3}
              y={0}
              width={6}
              height={2.4}
              className="fill-[#6e1f2b]"
            />
            <rect
              x={-3}
              y={6}
              width={6}
              height={1.4}
              className="fill-[#6e1f2b]"
            />
            <path
              d="M0 2.4 V12"
              strokeWidth={0.8}
              className="stroke-[#efd38a]/70"
            />
          </g>
        ))}
      </g>
      <path
        d="M6 44 L11 36 L15 40 L20 31 L25 39 L31 33 L36 40 L42 30 L47 38 L52 34 L58 44 Z"
        className="fill-[#c9a24a]/80"
      />
      <path
        d="M14 44 L18 38 L22 41 L27 36 L32 41 L38 37 L44 41 L50 44 Z"
        className="fill-[#ffd27a]"
      />
      <rect
        x={4}
        y={44}
        width={56}
        height={2.4}
        rx={0.6}
        className="fill-[#471119]"
      />
    </>
  );
}

/** Rattlers: a rust power cell, chrome caps, a hazard band, charge spilling out. */
function Overcharge() {
  return (
    <>
      <g strokeWidth={0.6} strokeLinejoin="round" className="stroke-[#0d0806]">
        <rect
          x={13}
          y={10}
          width={30}
          height={30}
          rx={3}
          className="fill-[#a8401a]"
        />
        <rect
          x={13}
          y={10}
          width={30}
          height={5}
          rx={2}
          className="fill-[#d3d8dc]"
        />
        <rect
          x={13}
          y={35}
          width={30}
          height={5}
          rx={2}
          className="fill-[#80888f]"
        />
        <rect
          x={22}
          y={6}
          width={12}
          height={4}
          rx={1}
          className="fill-[#d3d8dc]"
        />
        <rect
          x={17}
          y={18}
          width={22}
          height={14}
          rx={1}
          className="fill-[#1d1815]"
        />
        {[19.5, 26.5, 33.5].map((x, i) => (
          <rect
            key={x}
            x={x}
            y={20}
            width={4}
            height={10}
            className={i < 2 ? "fill-[#f97316]" : "fill-[#f97316]/30"}
          />
        ))}
      </g>
      <path d="M13 15 V35" strokeWidth={1.2} className="stroke-[#d0622b]" />
      <g
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="fill-none stroke-[#ffc46b]"
      >
        <path d="M45 26 L50 21 L48 26 L54 21" />
        <path d="M46 34 L51 31 L50 35 L56 31" opacity={0.6} />
      </g>
      <g className={BARE}>
        {[15, 21, 27, 33, 39].map((x) => (
          <path
            key={x}
            d={`M${x} 40 h3 l-2 3 h-3 z`}
            className="fill-[#f08a1c]"
          />
        ))}
      </g>
    </>
  );
}

/** The Quiet: a faceted core throwing out one cold pulse. */
function Emp() {
  return (
    <>
      <circle
        cx={32}
        cy={24}
        r={20}
        strokeWidth={0.8}
        strokeDasharray="2 3"
        className="fill-none stroke-[#5eead4]/45"
      />
      <circle
        cx={32}
        cy={24}
        r={14.5}
        strokeWidth={1.6}
        className="fill-none stroke-[#2dd4bf]"
      />
      <circle
        cx={32}
        cy={24}
        r={14.5}
        strokeWidth={5}
        className="fill-none stroke-[#2dd4bf]/15"
      />
      <g strokeWidth={0.6} strokeLinejoin="round" className="stroke-[#040708]">
        <path d="M32 11 L41 24 L32 37 L23 24 Z" className="fill-[#2b383e]" />
        <path d="M32 11 L23 24 L32 37 Z" className="fill-[#3e4f56]" />
        <path d="M32 18 L36 24 L32 30 L28 24 Z" className="fill-[#0b1013]" />
      </g>
      <path
        d="M28.5 24 H35.5"
        strokeWidth={1}
        strokeLinecap="round"
        className="stroke-[#5eead4]"
      />
      <g
        strokeWidth={1.3}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="fill-none stroke-[#5eead4]"
      >
        <path d="M8 12 l3 2 l-1 2 l3 2" />
        <path d="M56 12 l-3 2 l1 2 l-3 2" />
        <path d="M9 38 l3 -2 l-1 -2 l3 -2" />
        <path d="M55 38 l-3 -2 l1 -2 l-3 -2" />
      </g>
    </>
  );
}

/** Overwatch: a radar scope, its sweep and one contact. */
function Scan() {
  return (
    <>
      <circle cx={32} cy={24} r={19} className="fill-[#dde4ec]" />
      <circle
        cx={32}
        cy={24}
        r={19}
        strokeWidth={0.6}
        className={`fill-none ${INK}`}
      />
      <circle cx={32} cy={24} r={16} className="fill-[#0c1520]" />
      <g strokeWidth={0.7} className="fill-none stroke-[#3b82f6]/70">
        <circle cx={32} cy={24} r={11} />
        <circle cx={32} cy={24} r={6} />
        <path d="M16 24 H48 M32 8 V40" />
      </g>
      <path
        d="M32 24 L44.5 14 A16 16 0 0 1 48 24 Z"
        className="fill-[#3b82f6]/55"
      />
      <path
        d="M32 24 L44.5 14"
        strokeWidth={1.2}
        className="stroke-[#93c5fd]"
      />
      <circle cx={24} cy={17} r={2.2} className="fill-[#f59e0b]" />
      <circle
        cx={24}
        cy={17}
        r={4}
        strokeWidth={0.7}
        className="fill-none stroke-[#f59e0b]/60"
      />
      {[
        [32, 5],
        [51, 24],
        [32, 43],
        [13, 24],
      ].map(([x, y]) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r={0.9}
          className="fill-[#3a4757]"
        />
      ))}
    </>
  );
}

/** Neutral: a heavy wrench over a hex bolt, a weld spark where it bites. */
function FieldRepair() {
  return (
    <>
      <g strokeWidth={0.6} strokeLinejoin="round" className={INK}>
        <path
          d="M22 10 L34 3 L46 10 V24 L34 31 L22 24 Z"
          className="fill-[#39424c]"
        />
        <path d="M22 10 L34 3 L46 10 L34 17 Z" className="fill-[#5b6672]" />
        <circle cx={34} cy={17} r={4.5} className="fill-[#20272e]" />
        <path
          d="M12 44 L31 25 A8 8 0 0 1 41 13.5 L36 18.5 L38.8 21.3 L43.8 16.3 A8 8 0 0 1 32.4 26.4 L13.4 45.4 Z"
          className="fill-[#d7dde3]"
        />
        <path
          d="M12 44 L31 25 L32.4 26.4 L13.4 45.4 Z"
          className="fill-[#94a3b8]"
        />
      </g>
      <g strokeWidth={1.2} strokeLinecap="round" className="stroke-[#f5b041]">
        <path d="M48 26 l4 -2.5 M49 30 l5 0.5 M47 33.5 l3.4 3" />
      </g>
      <circle cx={45.5} cy={29.5} r={2} className="fill-[#ffd27a]" />
    </>
  );
}

/**
 * Neutral: a parachute flare hanging over a dark field, its light falling
 * on a mech that thought it was hidden.
 */
function Flare() {
  return (
    <>
      <path d="M33 15 L52 46 H12 Z" className="fill-[#f5b041]/[.13]" />
      <path d="M33 15 L45 46 H20 Z" className="fill-[#f5b041]/[.12]" />
      <g strokeWidth={0.5} className="stroke-[#94a3b8]/80">
        <path d="M23 8 L32.5 14.5 M33 3 V14.5 M43 8 L33.5 14.5" />
      </g>
      <path
        d="M22 8.5 Q33 -3 44 8.5 Q38.5 6.2 33 8.5 Q27.5 6.2 22 8.5 Z"
        strokeWidth={0.6}
        strokeLinejoin="round"
        className={`fill-[#cbd5e1] ${INK}`}
      />
      <circle cx={33} cy={16} r={6} className="fill-[#ffd27a]/25" />
      <circle cx={33} cy={16} r={3.2} className="fill-[#ffe7a8]" />
      <circle cx={33} cy={16} r={1.6} className="fill-white" />
      <g strokeWidth={0.6} strokeLinejoin="round" className={INK}>
        <rect
          x={26}
          y={35}
          width={13}
          height={8}
          rx={1}
          className="fill-[#39424c]"
        />
        <rect
          x={28.5}
          y={31}
          width={7}
          height={4.4}
          rx={0.8}
          className="fill-[#39424c]"
        />
        <rect x={38} y={37} width={9} height={1.8} className="fill-[#20272e]" />
        <rect x={27} y={43} width={4} height={3} className="fill-[#20272e]" />
        <rect x={34} y={43} width={4} height={3} className="fill-[#20272e]" />
      </g>
      <path
        d="M26 35.4 H39 M28.5 31.4 H35.5"
        strokeWidth={0.9}
        className="stroke-[#f5b041]"
      />
      <rect
        x={6}
        y={46}
        width={52}
        height={1.4}
        rx={0.6}
        className="fill-[#5b6672]"
      />
    </>
  );
}

const ART: Record<OrderId, () => React.JSX.Element> = {
  scan: Scan,
  emp: Emp,
  fieldRepair: FieldRepair,
  overcharge: Overcharge,
  barrage: Barrage,
  flare: Flare,
};

/** An order's icon, in the same 64x48 box as the mech art. */
export default function OrderArt({ order, className = "" }: OrderArtProps) {
  const Art = ART[order];
  return (
    <svg viewBox="0 0 64 48" aria-hidden="true" className={className}>
      <Art />
    </svg>
  );
}
