import type { OrderId } from "@/lib/hardpoint/battle/types";

interface OrderArtProps {
  order: OrderId;
  className?: string;
}

/** Orders are drawn in the light parts of a dark card: the opposite of a mech. */
const INK = "fill-[#ffc145]";
const LINE = "fill-none stroke-[#ffc145] [stroke-linecap:round]";
const SKY = "fill-[#7dd3fc]";

/** A radar sweep over a lane: rings, a beam and one blip found. */
function Scan() {
  return (
    <>
      <g className={LINE}>
        <path d="M14 40 A18 18 0 0 1 50 40" strokeWidth={2.5} />
        <path d="M21 40 A11 11 0 0 1 43 40" strokeWidth={2.5} />
      </g>
      <path d="M32 40 L45 15 L50 26 Z" className={`${INK} opacity-60`} />
      <line
        x1={32}
        y1={40}
        x2={45}
        y2={15}
        strokeWidth={3}
        className="stroke-[#ffc145] [stroke-linecap:round]"
      />
      <rect x={10} y={40} width={44} height={3} rx={1} className={INK} />
      <circle cx={24} cy={23} r={3.5} className={SKY} />
    </>
  );
}

/** A lightning bolt bursting out of a ring. */
function Emp() {
  return (
    <>
      <circle cx={32} cy={24} r={17} strokeWidth={2.5} className={LINE} />
      <g className="fill-none stroke-[#7dd3fc] [stroke-linecap:round]">
        <path d="M9 10 l4 4" strokeWidth={2.5} />
        <path d="M55 10 l-4 4" strokeWidth={2.5} />
        <path d="M9 38 l4 -4" strokeWidth={2.5} />
        <path d="M55 38 l-4 -4" strokeWidth={2.5} />
      </g>
      <path d="M35 6 L23 27 H31 L28 42 L42 19 H33 Z" className={INK} />
    </>
  );
}

/** A wrench across a plate, with a plus. */
function FieldRepair() {
  return (
    <>
      <path
        d="M15 37 L33 19 A8 8 0 0 1 43 8 L38 14 L41 17 L47 12 A8 8 0 0 1 36 23 L18 41 Z"
        className={INK}
      />
      <rect x={42} y={30} width={4} height={14} rx={1} className={SKY} />
      <rect x={37} y={35} width={14} height={4} rx={1} className={SKY} />
    </>
  );
}

/** A charged cell with a stack of chevrons. */
function Overcharge() {
  return (
    <>
      <rect
        x={14}
        y={14}
        width={28}
        height={22}
        rx={3}
        strokeWidth={2.5}
        className={LINE}
      />
      <rect x={42} y={20} width={4} height={10} rx={1} className={INK} />
      <rect x={18} y={18} width={6} height={14} className={INK} />
      <rect x={26} y={18} width={6} height={14} className={INK} />
      <rect
        x={34}
        y={18}
        width={4}
        height={14}
        className={`${INK} opacity-50`}
      />
      <g className="fill-none stroke-[#7dd3fc] [stroke-linecap:round] [stroke-linejoin:round]">
        <path d="M50 18 l4 -4 l4 4" strokeWidth={2.5} />
        <path d="M50 26 l4 -4 l4 4" strokeWidth={2.5} />
      </g>
    </>
  );
}

/** Three shells coming down on a lane. */
function Barrage() {
  const shells = [18, 32, 46];
  return (
    <>
      {shells.map((x, i) => (
        <g key={x} transform={`translate(${x} ${i === 1 ? 4 : 10})`}>
          <line
            x1={0}
            y1={-8}
            x2={0}
            y2={2}
            strokeWidth={1.5}
            className="stroke-[#7dd3fc] [stroke-dasharray:2_2]"
          />
          <path d="M-3.5 2 H3.5 V12 L0 17 L-3.5 12 Z" className={INK} />
        </g>
      ))}
      <path
        d="M8 44 L14 36 L19 41 L26 33 L32 40 L38 33 L45 41 L50 36 L56 44 Z"
        className={`${INK} opacity-70`}
      />
    </>
  );
}

/** A flare arcing up and bursting over a dark field. */
function Flare() {
  return (
    <>
      <path
        d="M14 44 Q22 18 36 14"
        strokeWidth={2}
        className="fill-none stroke-[#7dd3fc] [stroke-dasharray:3_3] [stroke-linecap:round]"
      />
      <circle cx={38} cy={13} r={5} className={INK} />
      <g className={LINE}>
        <line x1={38} y1={2} x2={38} y2={5} strokeWidth={2} />
        <line x1={49} y1={13} x2={46} y2={13} strokeWidth={2} />
        <line x1={27} y1={13} x2={30} y2={13} strokeWidth={2} />
        <line x1={46} y1={5} x2={44} y2={7} strokeWidth={2} />
        <line x1={30} y1={5} x2={32} y2={7} strokeWidth={2} />
      </g>
      <path d="M26 44 L38 22 L50 44 Z" className={`${INK} opacity-30`} />
      <rect x={8} y={44} width={48} height={3} rx={1} className={INK} />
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

/** A flat order icon, in the same 64x48 box as the mech art. */
export default function OrderArt({ order, className = "" }: OrderArtProps) {
  const Art = ART[order];
  return (
    <svg viewBox="0 0 64 48" aria-hidden="true" className={className}>
      <Art />
    </svg>
  );
}
