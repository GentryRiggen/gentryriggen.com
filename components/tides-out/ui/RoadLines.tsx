import { OPEN_EDGE } from "@/lib/tides-out/regions";
import { ROAD, theRoad } from "@/lib/tides-out/road";

interface RoadLinesProps {
  className?: string;
}

/** How far across the map's picture a place is, 0 to 100 (Atlas has the same). */
const across = (v: number) => 50 + (v / (OPEN_EDGE + 70)) * 50;
/** The road's width, on the same scale: a little more, to be seen. */
const WIDE = (ROAD.wide / (OPEN_EDGE + 70)) * 50 * 1.15;

let drawn: string | null = null;
/** Every way as one path, made once. */
function lines(): string {
  drawn ??= theRoad()
    .ways.map((w) => {
      const at = (i: number) =>
        `${across(w.at[i * 2]).toFixed(2)} ${across(w.at[i * 2 + 1]).toFixed(2)}`;
      let d = `M${at(0)}`;
      for (let i = 3; i < w.n - 1; i += 3) d += `L${at(i)}`;
      return `${d}L${at(w.n - 1)}${w.isLoop ? "Z" : ""}`;
    })
    .join("");
  return drawn;
}

/** The sand road, drawn over the map's picture: lay it exactly over that. */
export default function RoadLines({ className = "" }: RoadLinesProps) {
  const d = lines();
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      data-testid="road-lines"
      className={`pointer-events-none ${className}`}
    >
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path
          d={d}
          stroke="#5b3b22"
          strokeOpacity="0.6"
          strokeWidth={WIDE * 1.55}
        />
        <path d={d} stroke="#fff3dc" strokeWidth={WIDE} />
        <path
          d={d}
          stroke="#c9995f"
          strokeWidth={WIDE * 0.16}
          strokeDasharray={`${WIDE * 0.9} ${WIDE * 0.9}`}
        />
      </g>
    </svg>
  );
}
