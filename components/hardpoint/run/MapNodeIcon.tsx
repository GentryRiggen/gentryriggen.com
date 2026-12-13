import type { NodeKind } from "@/lib/hardpoint/run/map";

interface MapNodeIconProps {
  kind: Exclude<NodeKind, "battle" | "elite" | "boss">;
  className?: string;
}

/** Flat amber ink with sky-blue accents, like the module icons. */
const INK = "fill-[#ffc145]";
const LINE = "fill-none stroke-[#ffc145] [stroke-linecap:round]";
const SKY = "fill-[#7dd3fc]";
const SKY_LINE = "fill-none stroke-[#7dd3fc] [stroke-linecap:round]";

/** A wrench over a gear: the depot. */
function Depot() {
  return (
    <>
      <circle cx={16} cy={16} r={9} strokeWidth={3} className={SKY_LINE} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <rect
          key={deg}
          x={14.5}
          y={3.5}
          width={3}
          height={4}
          rx={0.8}
          transform={`rotate(${deg} 16 16)`}
          className={SKY}
        />
      ))}
      <path
        d="M9 25 L19.5 14.5 M21.5 8.5 a4.5 4.5 0 1 0 2 6 l-2.6 -0.6 l-1.1 -2.2 l1.2 -2.6 Z"
        strokeWidth={3.2}
        className={LINE}
      />
    </>
  );
}

/** A strapped crate: the supply cache. */
function Cache() {
  return (
    <>
      <rect x={5} y={9} width={22} height={17} rx={2} className={INK} />
      <path
        d="M5 15 H27 M16 9 V26"
        strokeWidth={2.2}
        className="fill-none stroke-[#7c4204]"
      />
      <path d="M8 9 L11 5 H21 L24 9" strokeWidth={2.2} className={SKY_LINE} />
      <circle cx={16} cy={15} r={2.4} className={SKY} />
    </>
  );
}

/** A radio mast with a signal and a question: an event. */
function EventIcon() {
  return (
    <>
      <path
        d="M16 13 L10 28 M16 13 L22 28 M12 23 H20"
        strokeWidth={2.4}
        className={LINE}
      />
      <circle cx={16} cy={11} r={2.6} className={INK} />
      <path
        d="M10.5 6.5 a7.5 7.5 0 0 0 0 9 M21.5 6.5 a7.5 7.5 0 0 1 0 9"
        strokeWidth={2.2}
        className={SKY_LINE}
      />
      <path
        d="M6.5 3.5 a12 12 0 0 0 0 15 M25.5 3.5 a12 12 0 0 1 0 15"
        strokeWidth={2}
        className={`${SKY_LINE} opacity-60`}
      />
    </>
  );
}

/**
 * The icon for a map node with no commander on it: depot, supply cache or
 * event. Fights show the commander's portrait instead.
 */
export default function MapNodeIcon({
  kind,
  className = "",
}: MapNodeIconProps) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      {kind === "depot" ? (
        <Depot />
      ) : kind === "cache" ? (
        <Cache />
      ) : (
        <EventIcon />
      )}
    </svg>
  );
}
