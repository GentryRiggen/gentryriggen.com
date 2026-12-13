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

const ART: Record<UnitId, () => React.JSX.Element> = {
  scout: Scout,
  decoy: Decoy,
  brawler: Brawler,
  lancer: Lancer,
  artillery: Artillery,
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
