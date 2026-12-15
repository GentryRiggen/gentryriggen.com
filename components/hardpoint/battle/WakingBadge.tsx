import type { PartSize } from "../faction/CardParts";
import { DISPLAY } from "../styles";

interface WakingBadgeProps {
  size: PartSize;
  testId?: string;
}

const CHIP: Record<PartSize, string> = {
  hand: "px-1 py-px",
  board: "px-1 py-[2px] sm:py-[3px]",
  large: "px-1.5 py-1",
};

const ICON: Record<PartSize, string> = {
  hand: "size-[9px]",
  board: "size-[11px] sm:size-3.5",
  large: "size-4",
};

/**
 * The clock on a mech deployed this turn: it fires next turn (0.22.3: a
 * chip in the header where the cost was, the art dimmed under it, instead
 * of a badge across the art). A steady mark, never a pulse.
 */
export default function WakingBadge({ size, testId }: WakingBadgeProps) {
  return (
    <span
      data-testid={testId}
      title="Fires next turn"
      className={`${DISPLAY} inline-flex shrink-0 items-center rounded-[5px] border border-[#dfe6f2]/70 bg-[#0b141a] leading-none text-[#dfe6f2] shadow-[inset_0_1px_0_rgba(255,255,255,.06)] ${CHIP[size]}`}
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className={ICON[size]}>
        <circle
          cx={8}
          cy={8}
          r={6.3}
          strokeWidth={2}
          className="fill-none stroke-current"
        />
        <path
          d="M8 4.4 V8 L10.6 9.6"
          strokeWidth={1.9}
          strokeLinecap="round"
          className="fill-none stroke-current"
        />
      </svg>
      <span className="sr-only">Fires next turn</span>
    </span>
  );
}
