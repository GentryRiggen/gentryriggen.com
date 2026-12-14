import type { UnitId } from "@/lib/hardpoint/battle/types";

interface MechArtProps {
  unit: UnitId;
  className?: string;
}

const BODY = "fill-[#1a2028]";
const LEG = "fill-none stroke-[#1a2028] [stroke-linejoin:round]";
const VISOR = "fill-[#f59e0b]";

function Scout() {
  return (
    <>
      <polyline points="27,24 20,34 27,45" strokeWidth={4} className={LEG} />
      <polyline points="36,24 29,34 36,45" strokeWidth={4} className={LEG} />
      <rect x={22} y={44} width={9} height={3} rx={1} className={BODY} />
      <rect x={31} y={44} width={9} height={3} rx={1} className={BODY} />
      <path d="M18 12 h20 l8 7 v6 h-28 z" className={BODY} />
      <rect x={44} y={19} width={14} height={3} className={BODY} />
      <rect x={36} y={14} width={6} height={3} className={VISOR} />
    </>
  );
}

function Decoy() {
  return (
    <g className="fill-none stroke-[#0284c7] [stroke-dasharray:3_2]">
      <polyline points="27,24 20,34 27,45" strokeWidth={2} />
      <polyline points="36,24 29,34 36,45" strokeWidth={2} />
      <path d="M18 12 h20 l8 7 v6 h-28 z" strokeWidth={2} />
      <rect x={44} y={19} width={14} height={3} strokeWidth={1.5} />
    </g>
  );
}

function Brawler() {
  return (
    <>
      <rect x={21} y={30} width={8} height={14} className={BODY} />
      <rect x={35} y={30} width={8} height={14} className={BODY} />
      <rect x={18} y={43} width={13} height={4} rx={1} className={BODY} />
      <rect x={33} y={43} width={13} height={4} rx={1} className={BODY} />
      <rect x={17} y={8} width={30} height={23} rx={3} className={BODY} />
      <rect x={27} y={3} width={10} height={6} rx={1} className={BODY} />
      <rect x={29} y={5} width={6} height={2} className={VISOR} />
      <rect x={7} y={11} width={10} height={17} rx={3} className={BODY} />
      <rect x={47} y={11} width={10} height={17} rx={3} className={BODY} />
      <rect x={5} y={27} width={14} height={10} rx={2} className={BODY} />
      <rect x={45} y={27} width={14} height={10} rx={2} className={BODY} />
    </>
  );
}

function Lancer() {
  return (
    <>
      <polyline points="28,26 23,36 28,45" strokeWidth={3} className={LEG} />
      <polyline points="35,26 40,36 35,45" strokeWidth={3} className={LEG} />
      <rect x={16} y={11} width={7} height={11} rx={1} className={BODY} />
      <path d="M22 10 h14 l5 8 v8 h-19 z" className={BODY} />
      <rect x={36} y={15} width={27} height={3} className={BODY} />
      <rect x={58} y={13} width={4} height={7} className={BODY} />
      <rect x={33} y={12} width={5} height={3} className={VISOR} />
    </>
  );
}

function Artillery() {
  return (
    <>
      <rect
        x={30}
        y={9}
        width={26}
        height={4}
        transform="rotate(-28 30 11)"
        className={BODY}
      />
      <rect
        x={26}
        y={13}
        width={26}
        height={4}
        transform="rotate(-28 26 15)"
        className={BODY}
      />
      <rect x={20} y={13} width={22} height={10} rx={2} className={BODY} />
      <rect x={10} y={21} width={44} height={13} rx={3} className={BODY} />
      <rect x={23} y={16} width={6} height={3} className={VISOR} />
      {[12, 22, 36, 46].map((x) => (
        <rect key={x} x={x} y={33} width={6} height={11} className={BODY} />
      ))}
      <rect x={9} y={43} width={46} height={4} rx={1} className={BODY} />
    </>
  );
}

/** Low and crouched, a long blade-gun, a shimmer trailing off its back. */
function Stalker() {
  return (
    <>
      <g className="fill-none stroke-[#1a2028] [stroke-dasharray:3_3] [stroke-linecap:round]">
        <line x1={3} y1={17} x2={12} y2={17} strokeWidth={1.5} />
        <line x1={1} y1={22} x2={11} y2={22} strokeWidth={1.5} />
        <line x1={4} y1={27} x2={13} y2={27} strokeWidth={1.5} />
      </g>
      <polyline
        points="22,24 31,32 24,40 29,46"
        strokeWidth={3}
        className={LEG}
      />
      <polyline
        points="32,24 41,32 34,40 39,46"
        strokeWidth={3}
        className={LEG}
      />
      <path d="M14 20 L38 13 L50 18 L48 24 L17 27 Z" className={BODY} />
      <rect x={44} y={21} width={17} height={2} className={BODY} />
      <rect x={41} y={16} width={6} height={2} className={VISOR} />
    </>
  );
}

/** A squat hangar on stubby legs, its drones streaming out ahead. */
function DroneBay() {
  const drones: readonly [number, number][] = [
    [47, 13],
    [58, 21],
    [49, 30],
  ];
  return (
    <>
      <path d="M4 24 L10 16 H32 L38 24 V38 H4 Z" className={BODY} />
      <rect x={12} y={13} width={16} height={3} rx={1} className={BODY} />
      <rect x={30} y={27} width={6} height={3} className={VISOR} />
      {[7, 15, 25, 33].map((x) => (
        <rect key={x} x={x} y={37} width={4} height={7} className={BODY} />
      ))}
      <rect x={4} y={43} width={36} height={3} rx={1} className={BODY} />
      {drones.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x - 5} y={y} width={10} height={2} rx={1} className={BODY} />
          <rect
            x={x - 3}
            y={y + 2}
            width={6}
            height={4}
            rx={1.5}
            className={BODY}
          />
        </g>
      ))}
    </>
  );
}

/** A slim walker under a big sensor dish, signal arcs reaching out. */
function Spotter() {
  return (
    <>
      <polyline points="27,31 22,38 27,45" strokeWidth={3} className={LEG} />
      <polyline points="35,31 30,38 35,45" strokeWidth={3} className={LEG} />
      <rect x={22} y={44} width={8} height={3} rx={1} className={BODY} />
      <rect x={30} y={44} width={8} height={3} rx={1} className={BODY} />
      <rect x={20} y={23} width={22} height={9} rx={2} className={BODY} />
      <rect x={37} y={26} width={5} height={3} className={VISOR} />
      <rect x={28} y={13} width={3} height={11} className={BODY} />
      <path d="M14 8 Q22 24 42 12 Q27 15 14 8 Z" className={BODY} />
      <line
        x1={28}
        y1={14}
        x2={35}
        y2={4}
        strokeWidth={1.5}
        className="stroke-[#1a2028]"
      />
      <circle cx={35} cy={4} r={2.5} className={VISOR} />
      <g className="fill-none stroke-[#1a2028] [stroke-linecap:round]">
        <path d="M48 7 q4 4 0 8" strokeWidth={2} />
        <path d="M53 4 q6 7 0 14" strokeWidth={2} />
      </g>
    </>
  );
}

/** Long legs mid-stride, a light hull and a short gun: built to walk. */
function Strider() {
  return (
    <>
      <polyline points="26,22 16,32 22,45" strokeWidth={3.5} className={LEG} />
      <polyline points="34,22 44,30 40,45" strokeWidth={3.5} className={LEG} />
      <rect x={16} y={44} width={10} height={3} rx={1} className={BODY} />
      <rect x={36} y={44} width={10} height={3} rx={1} className={BODY} />
      <circle cx={16} cy={32} r={2.5} className={BODY} />
      <circle cx={44} cy={30} r={2.5} className={BODY} />
      <path d="M20 10 h18 l6 6 v7 h-24 z" className={BODY} />
      <rect x={42} y={17} width={16} height={3} className={BODY} />
      <rect x={34} y={12} width={6} height={3} className={VISOR} />
      <g className="fill-none stroke-[#1a2028] [stroke-linecap:round]">
        <line x1={4} y1={40} x2={12} y2={40} strokeWidth={1.5} />
        <line x1={6} y1={35} x2={12} y2={35} strokeWidth={1.5} />
      </g>
    </>
  );
}

/** A squat foot soldier of a mech with a rifle: cheap and plain. */
function Militia() {
  return (
    <>
      <rect x={24} y={30} width={6} height={14} className={BODY} />
      <rect x={34} y={30} width={6} height={14} className={BODY} />
      <rect x={22} y={43} width={9} height={4} rx={1} className={BODY} />
      <rect x={33} y={43} width={9} height={4} rx={1} className={BODY} />
      <rect x={21} y={14} width={22} height={17} rx={2} className={BODY} />
      <rect x={27} y={8} width={10} height={7} rx={1} className={BODY} />
      <rect x={31} y={10} width={5} height={2} className={VISOR} />
      <rect x={40} y={20} width={18} height={3} className={BODY} />
    </>
  );
}

/** A slab of plate on short legs, a big shield in front. */
function Bulwark() {
  return (
    <>
      <rect x={18} y={33} width={9} height={11} className={BODY} />
      <rect x={31} y={33} width={9} height={11} className={BODY} />
      <rect x={15} y={43} width={13} height={4} rx={1} className={BODY} />
      <rect x={30} y={43} width={13} height={4} rx={1} className={BODY} />
      <rect x={14} y={12} width={28} height={22} rx={2} className={BODY} />
      <rect x={24} y={8} width={9} height={5} className={BODY} />
      <rect x={34} y={14} width={5} height={3} className={VISOR} />
      <path d="M44 6 h10 v30 l-5 6 l-5 -6 z" className={BODY} />
    </>
  );
}

/** A squat tub on tracks, a fat short tube pointed high. */
function Mortar() {
  return (
    <>
      <rect x={10} y={38} width={40} height={8} rx={4} className={BODY} />
      <path d="M14 38 l4 -14 h22 l4 14 z" className={BODY} />
      <rect
        x={30}
        y={14}
        width={8}
        height={16}
        rx={1}
        transform="rotate(30 34 26)"
        className={BODY}
      />
      <rect x={20} y={27} width={6} height={3} className={VISOR} />
    </>
  );
}

/** A Brawler's frame in a hooded cloak, a dim visor. */
function Shade() {
  return (
    <>
      <rect x={22} y={32} width={7} height={12} className={BODY} />
      <rect x={35} y={32} width={7} height={12} className={BODY} />
      <rect x={19} y={43} width={12} height={4} rx={1} className={BODY} />
      <rect x={33} y={43} width={12} height={4} rx={1} className={BODY} />
      <path d="M32 3 L48 14 L50 34 H14 L16 14 Z" className={BODY} />
      <rect x={28} y={13} width={10} height={2} className="fill-[#5eead4]" />
      <rect x={48} y={20} width={12} height={3} className={BODY} />
    </>
  );
}

/** A light post on legs with a long thin rifle. */
function Picket() {
  return (
    <>
      <polyline points="28,28 24,37 28,45" strokeWidth={3} className={LEG} />
      <polyline points="34,28 38,37 34,45" strokeWidth={3} className={LEG} />
      <rect x={22} y={44} width={8} height={3} rx={1} className={BODY} />
      <rect x={32} y={44} width={8} height={3} rx={1} className={BODY} />
      <rect x={23} y={14} width={16} height={15} rx={2} className={BODY} />
      <rect x={33} y={17} width={5} height={3} className={VISOR} />
      <rect x={36} y={21} width={26} height={2} className={BODY} />
      <rect x={26} y={6} width={2} height={9} className={BODY} />
    </>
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
};

/** A flat mech silhouette in profile, facing right. */
export default function MechArt({ unit, className = "" }: MechArtProps) {
  const Art = ART[unit];
  return (
    <svg viewBox="0 0 64 48" aria-hidden="true" className={className}>
      <Art />
    </svg>
  );
}
