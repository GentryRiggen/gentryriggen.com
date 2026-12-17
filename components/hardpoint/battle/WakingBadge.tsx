import type { PartSize } from "../faction/CardParts";

interface WakingBadgeProps {
  /** next: set this turn, fires next turn; fired: it has had its turn. */
  kind?: "next" | "fired";
  size: PartSize;
  testId?: string;
}

const ICON: Record<PartSize, string> = {
  hand: "size-4",
  board: "size-[17px] sm:size-[22px]",
  large: "size-6",
};

const LABEL = { next: "Fires next turn", fired: "Already fired" } as const;

/**
 * Where a mech's cost was, when it can't act: a clock if it was set this
 * turn, a tick if it has fired. The card dims round it. A steady mark, never
 * a pulse.
 */
export default function WakingBadge({
  kind = "next",
  size,
  testId,
}: WakingBadgeProps) {
  return (
    <span
      data-testid={testId}
      title={LABEL[kind]}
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
          d={
            kind === "next"
              ? "M8 4.2 V8 L10.6 9.6"
              : "M4.9 8.2 L7.2 10.5 L11.2 5.8"
          }
          strokeWidth={1.5}
          strokeLinecap="round"
          className="fill-none stroke-current"
        />
      </svg>
      <span className="sr-only">{LABEL[kind]}</span>
    </span>
  );
}
