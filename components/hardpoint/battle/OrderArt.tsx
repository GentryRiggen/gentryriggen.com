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

/* ================= The Arsenal (0.22.0) ================= */

interface TowerShieldProps {
  x: number;
  y: number;
  scale: number;
  /** A back-rank shield: darker, so the front one stands out. */
  isBack?: boolean;
}

/** A brass-rimmed tower shield wearing the Legion's chevron. */
function TowerShield({ x, y, scale, isBack = false }: TowerShieldProps) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path
        d="M-9 0 H9 V25 Q9 34 0 41 Q-9 34 -9 25 Z"
        className={isBack ? "fill-[#9c7a34]" : "fill-[#c9a24a]"}
      />
      <path
        d="M-6.5 2.5 H6.5 V25 Q6.5 32.5 0 38 Q-6.5 32.5 -6.5 25 Z"
        className={isBack ? "fill-[#4f1620]" : "fill-[#6e1f2b]"}
      />
      <path
        d="M0 2.5 V38 Q-6.5 32.5 -6.5 25 V2.5 Z"
        className={`${BARE} ${isBack ? "fill-[#33090f]" : "fill-[#471119]"}`}
      />
      <path
        d="M-5.5 22 L0 16.5 L5.5 22 V25.5 L0 20 L-5.5 25.5 Z"
        className={isBack ? "fill-[#c9a24a]" : "fill-[#efd38a]"}
      />
      <circle cx={0} cy={9} r={2.4} className="fill-[#c9a24a]" />
      <circle cx={0} cy={9} r={1} className={`${BARE} fill-[#6e1f2b]`} />
    </g>
  );
}

/**
 * Brass, Hold the Line: a shield wall, the front shield taking a round
 * on its face and throwing it off in sparks.
 */
function HoldTheLine() {
  return (
    <>
      <rect
        x={4}
        y={44}
        width={56}
        height={2.4}
        rx={0.6}
        className="fill-[#471119]"
      />
      <g strokeLinejoin="round" className="stroke-[#14060a]" strokeWidth={0.7}>
        <TowerShield x={15} y={7} scale={0.86} isBack />
        <TowerShield x={49} y={7} scale={0.86} isBack />
        <TowerShield x={32} y={3} scale={1} />
      </g>
      <path
        d="M62 1 L44 10.6"
        strokeWidth={1.1}
        strokeDasharray="2 1.6"
        strokeLinecap="round"
        className="stroke-[#efd38a]/55"
      />
      <g strokeWidth={1.1} strokeLinecap="round" className="stroke-[#ffd27a]">
        <path d="M41 9 L45 3.4 M42.6 11.6 L49 9.6 M41.4 14.4 L46.6 17.6 M37.6 8 L36.8 2.6" />
      </g>
      <path
        d="M39.6 6.4 L40.8 9.6 L44 10.4 L40.8 11.4 L39.6 14.6 L38.4 11.4 L35.2 10.4 L38.4 9.6 Z"
        className="fill-[#ffd27a]"
      />
      <circle cx={39.6} cy={10.4} r={1.4} className="fill-white" />
    </>
  );
}

/**
 * Rattlers, All-In: a bank of three throttles slammed to the stops, the
 * gauges pegged and charge arcing off every grip.
 */
function AllIn() {
  const levers: readonly number[] = [20, 32, 44];
  return (
    <>
      <g
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="fill-none stroke-[#ffc46b]"
      >
        <path d="M27 9 L24 4.6 L28.4 5.4 L25 0.6" />
        <path d="M40 8.6 L38.4 3.6 L42.6 5 L41 0.4" />
        <path d="M56 13 L59 8.6 L55 8.6 L59.6 3.6" />
      </g>
      <g className={BARE}>
        {levers.map((x) => (
          <path
            key={x}
            d={`M${x - 3} 18 Q${x - 1} 24 ${x + 2} 26`}
            strokeWidth={1}
            className="fill-none stroke-[#ea580c]/50"
          />
        ))}
      </g>
      <g strokeWidth={0.6} strokeLinejoin="round" className="stroke-[#0d0806]">
        <path d="M6 33 L10 27 H54 L58 33 V45 H6 Z" className="fill-[#1d1815]" />
        <path d="M10 27 H54 L56 30 H8 Z" className="fill-[#352c27]" />
        <rect
          x={13}
          y={27.6}
          width={38}
          height={2.4}
          rx={0.6}
          className="fill-[#0d0806]"
        />
        {levers.map((x) => (
          <g key={x}>
            <rect
              x={x + 4.4}
              y={26.6}
              width={2.2}
              height={3.2}
              className="fill-[#80888f]"
            />
            <path
              d={`M${x} 29 L${x + 9.6} 15.4`}
              strokeWidth={3.4}
              strokeLinecap="round"
              className="stroke-[#0d0806]"
            />
            <path
              d={`M${x} 29 L${x + 9.6} 15.4`}
              strokeWidth={2}
              strokeLinecap="round"
              className="stroke-[#d3d8dc]"
            />
            <circle cx={x + 10} cy={14.4} r={3.4} className="fill-[#a8401a]" />
            <path
              d={`M${x + 7.4} 13.4 A2.8 2.8 0 0 1 ${x + 11} 11.4`}
              strokeWidth={1}
              strokeLinecap="round"
              className="fill-none stroke-[#d0622b]"
            />
            <circle cx={x} cy={29} r={1.6} className="fill-[#80888f]" />
          </g>
        ))}
        {[15, 49].map((x) => (
          <g key={x}>
            <circle cx={x} cy={36} r={3.4} className="fill-[#d3d8dc]" />
            <circle cx={x} cy={36} r={2.6} className="fill-[#1d1815]" />
          </g>
        ))}
      </g>
      {[15, 49].map((x) => (
        <g key={x}>
          <path
            d={`M${x + 1.3} 33.75 A2.6 2.6 0 0 1 ${x + 2.6} 36 L${x} 36 Z`}
            className="fill-[#dc2626]"
          />
          <path
            d={`M${x} 36 L${x + 2.2} 34.4`}
            strokeWidth={0.8}
            strokeLinecap="round"
            className="stroke-[#ffc46b]"
          />
        </g>
      ))}
      <g className={BARE}>
        {[8, 14, 20, 26, 32, 38, 44, 50].map((x) => (
          <path
            key={x}
            d={`M${x} 41 h3 l-2 3 h-3 z`}
            className="fill-[#f08a1c]"
          />
        ))}
      </g>
      <rect
        x={22}
        y={34}
        width={20}
        height={4}
        rx={0.6}
        className="fill-[#0d0806]"
      />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect
          key={i}
          x={23 + i * 3.8}
          y={35}
          width={3}
          height={2}
          className={i < 4 ? "fill-[#f97316]" : "fill-[#dc2626]"}
        />
      ))}
    </>
  );
}

/** Each enemy slot's x in the Blackout: the lane's front and back. */
const BLACKOUT_SLOTS: readonly number[] = [4, 34];

/** The shroud's ragged hem, left to right. */
const BLACKOUT_HEM =
  "L61 17 L57 21.4 L53.4 18 L49 22.4 L45 18.6 L41 22 L37.4 18.2 L33 22.6 L29 18.8 L25 22 L21 18.2 L17 21.8 L13 18.4 L9 22.2 L5.6 18.4 L3 20";

/**
 * The Quiet, Blackout: a shroud dropped over a whole lane, the Quiet's
 * slit diamond on it. Both mechs under it gone dark, visors dead, static
 * where their light was. 0.22.3 lifted it: the mechs are lit plate under
 * the shroud's shadow and the hem edge is bright, so it reads on a phone
 * without losing the night.
 */
function Blackout() {
  return (
    <>
      {BLACKOUT_SLOTS.map((x) => (
        <rect
          key={x}
          x={x}
          y={3}
          width={26}
          height={43}
          rx={2}
          strokeWidth={0.8}
          strokeDasharray="2 1.6"
          className="fill-[#5eead4]/[.06] stroke-[#5eead4]/55"
        />
      ))}
      <g strokeWidth={0.6} strokeLinejoin="round" className={INK}>
        {BLACKOUT_SLOTS.map((x) => (
          <g key={x}>
            <rect
              x={x + 7.6}
              y={36}
              width={4}
              height={8}
              className="fill-[#5d6874]"
            />
            <rect
              x={x + 14.4}
              y={36}
              width={4}
              height={8}
              className="fill-[#5d6874]"
            />
            <path
              d={`M${x + 4} 27 Q${x + 4} 25 ${x + 6} 25 H${x + 20} Q${x + 22} 25 ${x + 22} 27 V37 H${x + 4} Z`}
              className="fill-[#7b8794]"
            />
            <path
              d={`M${x + 13} 25.4 V36.6`}
              className="fill-none stroke-[#5d6874]"
            />
            <rect
              x={x + 4}
              y={25}
              width={18}
              height={2.4}
              rx={1}
              className="fill-[#a3afbb]"
            />
            <rect
              x={x + 7}
              y={15}
              width={12}
              height={10}
              rx={1.4}
              className="fill-[#7b8794]"
            />
            <rect
              x={x + 9}
              y={20}
              width={8}
              height={2.4}
              className="fill-[#0b1013]"
            />
          </g>
        ))}
      </g>
      {/* The shroud's shadow falling on the mechs' shoulders. */}
      <path
        d={`M62 12 ${BLACKOUT_HEM} L3 26 H61 Z`}
        className="fill-[#05080a]/45"
      />
      {/* The shroud coming down, its hem ragged and cold-edged. */}
      <path
        d={`M2 1 H62 V12 ${BLACKOUT_HEM} Z`}
        strokeWidth={0.6}
        strokeLinejoin="round"
        className={`fill-[#101b1f] ${INK}`}
      />
      <g strokeWidth={1} strokeLinecap="round" className="stroke-[#2f4a50]">
        <path d="M8 2 V17.6 M16 2 V17 M48 2 V17.4 M56 2 V16.6" />
      </g>
      {/* The Quiet's slit diamond, stitched on the shroud. */}
      <path
        d="M32 3.2 L37.6 9.6 L32 16 L26.4 9.6 Z"
        strokeWidth={0.9}
        strokeLinejoin="round"
        className="fill-[#1c262b] stroke-[#5eead4]/80"
      />
      <path
        d="M28.8 9.6 H35.2"
        strokeWidth={1.2}
        strokeLinecap="round"
        className="stroke-[#2dd4bf]"
      />
      <path
        d={`M62 12 ${BLACKOUT_HEM}`}
        strokeWidth={1.1}
        strokeLinejoin="round"
        className="fill-none stroke-[#5eead4]"
      />
      {/* Static where the lane's light was. */}
      <g strokeWidth={0.8} className="stroke-[#99f6e4]/75">
        <path d="M4 24 H8 M24 24 H33 M44 24 H47" />
        <path d="M5 30 H16 M21 30 H39 M45 30 H60" />
        <path d="M8 31.8 H12 M27 31.8 H34 M50 31.8 H57" />
        <path d="M4 40 H8 M19 40 H22 M40 40 H44 M58 40 H60" />
      </g>
    </>
  );
}

/**
 * Overwatch, Orbital Lance: a satellite on its orbit line, one narrow
 * beam straight down into a locked reticle.
 */
function OrbitalLance() {
  return (
    <>
      <path
        d="M-2 11 Q32 -1 66 11"
        strokeWidth={0.6}
        strokeDasharray="1.6 1.8"
        className="fill-none stroke-[#93c5fd]/45"
      />
      <path d="M29.2 10 H34.8 L35.6 41 H28.4 Z" className="fill-[#3b82f6]/25" />
      <path d="M31 10 H33 V41 H31 Z" className="fill-[#93c5fd]" />
      <path d="M31.6 10 H32.4 V41 H31.6 Z" className="fill-white" />
      <g strokeWidth={0.6} strokeLinejoin="round" className={INK}>
        {[-1, 1].map((dir) => (
          <g key={dir}>
            <rect
              x={dir < 0 ? 22.4 : 38}
              y={4.6}
              width={3.6}
              height={0.9}
              className="fill-[#3a4757]"
            />
            <rect
              x={dir < 0 ? 9 : 41.4}
              y={2.4}
              width={13.6}
              height={5.4}
              className="fill-[#1e3a5f]"
            />
          </g>
        ))}
        <rect
          x={26}
          y={1.4}
          width={12}
          height={7.6}
          rx={1}
          className="fill-[#dde4ec]"
        />
        <rect
          x={26}
          y={1.4}
          width={12}
          height={2}
          rx={1}
          className="fill-[#f7f9fb]"
        />
        <path d="M29 9 H35 L34 11 H30 Z" className="fill-[#3a4757]" />
      </g>
      <g strokeWidth={0.5} className="stroke-[#60a5fa]/80">
        <path d="M12.4 2.4 V7.8 M15.8 2.4 V7.8 M19.2 2.4 V7.8 M44.8 2.4 V7.8 M48.2 2.4 V7.8 M51.6 2.4 V7.8 M9 5.1 H22.6 M41.4 5.1 H55" />
      </g>
      <rect x={26} y={5.4} width={12} height={1} className="fill-[#2f6fea]" />
      <circle cx={36} cy={3} r={0.8} className="fill-[#f59e0b]" />
      {/* The target: a mech under the reticle, the beam striking home. */}
      <g strokeWidth={0.6} strokeLinejoin="round" className={INK}>
        <rect
          x={25}
          y={36}
          width={14}
          height={7}
          rx={1}
          className="fill-[#39424c]"
        />
        <rect
          x={27.5}
          y={32.6}
          width={7}
          height={4}
          rx={0.8}
          className="fill-[#39424c]"
        />
        <rect x={26} y={43} width={4} height={3} className="fill-[#20272e]" />
        <rect x={34} y={43} width={4} height={3} className="fill-[#20272e]" />
      </g>
      <circle cx={32} cy={37} r={5} className="fill-[#93c5fd]/35" />
      <circle cx={32} cy={37} r={2.6} className="fill-[#e0f2fe]" />
      <circle cx={32} cy={37} r={1.2} className="fill-white" />
      <g
        strokeWidth={1}
        strokeLinecap="round"
        className="fill-none stroke-[#f59e0b]"
      >
        <circle cx={32} cy={37} r={8.4} />
        <path d="M32 26.4 V29 M32 45 V47.6 M21.4 37 H24 M40 37 H42.6" />
      </g>
      <g strokeWidth={1} className="fill-none stroke-[#f59e0b]/70">
        <path d="M17 26 V23 H20 M47 26 V23 H44 M17 44 V47 H20 M47 44 V47 H44" />
      </g>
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
  holdTheLine: HoldTheLine,
  allIn: AllIn,
  blackout: Blackout,
  orbitalLance: OrbitalLance,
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
