import { DISPLAY } from "../styles";
import type { LinkBurst } from "./fx";

/** A chain heats up as it grows: white, yellow, orange, then magenta. */
const HEAT = [
  { color: "#ffffff", fill: "fill-white", glow: "stroke-[#0b0f14]" },
  { color: "#ffe14d", fill: "fill-[#ffe14d]", glow: "stroke-[#0b0f14]" },
  { color: "#ff8a1f", fill: "fill-[#ff8a1f]", glow: "stroke-[#0b0f14]" },
  { color: "#ff2e88", fill: "fill-[#ff2e88]", glow: "stroke-[#0b0f14]" },
];

const heatOf = (count: number) =>
  HEAT[Math.min(HEAT.length, Math.max(1, count)) - 1];

export function linkColor(count: number): string {
  return heatOf(count).color;
}

/** Both words by chain length; they only get loud once it is a chain. */
const NAME_SIZE = ["text-[19px]", "text-[25px]", "text-[30px]", "text-[34px]"];
const COUNT_SIZE = ["", "text-[40px]", "text-[52px]", "text-[64px]"];

/** Keeps the words on the board, whichever edge the hit was near. */
const EDGE_X = 92;
const TOP_Y = 120;
/** How far above the hit they sit, clear of the damage number. */
const LIFT_Y = 42;

interface ChainBurstProps {
  burst: LinkBurst;
}

/**
 * A chain's link, named beside the place it paid off: "BREACH ×3". Drawn in
 * SVG so it can sit anywhere on the board; a hit at the very top (their
 * Walker) is named under it.
 */
export default function ChainBurst({ burst }: ChainBurstProps) {
  const { width } = burst;
  const heat = heatOf(burst.count);
  const size = Math.min(NAME_SIZE.length, burst.count) - 1;
  const edge = EDGE_X + size * 14;
  const x =
    width > edge * 2
      ? Math.min(width - edge, Math.max(edge, burst.x))
      : burst.x;
  const y = Math.max(TOP_Y, burst.y - LIFT_Y);
  return (
    // safe-area-ok: a word over the board, nothing touchable
    <svg
      aria-hidden="true"
      data-testid="hp-link"
      data-count={burst.count}
      className="pointer-events-none absolute inset-0 z-40 h-full w-full overflow-visible"
    >
      <g className="hp-link">
        <text
          x={x}
          y={y}
          textAnchor="middle"
          className={`${DISPLAY} ${heat.fill} ${heat.glow} ${NAME_SIZE[size]} font-black tracking-wide uppercase italic [paint-order:stroke] [stroke-linejoin:round] [stroke-width:7px]`}
        >
          {burst.name}
          {burst.count >= 2 && (
            <tspan dx={8} className={`fill-white ${COUNT_SIZE[size]}`}>
              ×{burst.count}
            </tspan>
          )}
        </text>
      </g>
    </svg>
  );
}
