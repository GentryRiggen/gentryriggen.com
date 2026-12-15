import type { PartSize } from "../faction/CardParts";

interface WakingBadgeProps {
  size: PartSize;
  testId?: string;
}

const ICON: Record<PartSize, string> = {
  hand: "size-4",
  board: "size-[17px] sm:size-[22px]",
  large: "size-6",
};

/**
 * The clock on a mech deployed this turn, where its cost was: it fires next
 * turn. The art dims under it. A steady mark, never a pulse.
 */
export default function WakingBadge({ size, testId }: WakingBadgeProps) {
  return (
    <span
      data-testid={testId}
      title="Fires next turn"
      className="inline-flex shrink-0 text-white"
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className={ICON[size]}>
        <circle
          cx={8}
          cy={8}
          r={6.8}
          strokeWidth={1.5}
          className="fill-none stroke-current"
        />
        <path
          d="M8 4.2 V8 L10.6 9.6"
          strokeWidth={1.5}
          strokeLinecap="round"
          className="fill-none stroke-current"
        />
      </svg>
      <span className="sr-only">Fires next turn</span>
    </span>
  );
}
