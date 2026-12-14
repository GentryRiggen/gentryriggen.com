import { DISPLAY } from "../styles";

interface StatusBadgeProps {
  kind: "jammed" | "charged";
  /** Overcharge: the extra attack. */
  amount?: number;
  testId?: string;
}

/**
 * A steady badge for an order's lasting effect on a mech: JAMMED (an EMP,
 * until the end of its owner's next turn) or +2 ATK (an Overcharge, for its
 * next shot this turn). State, never a pulse.
 */
export default function StatusBadge({
  kind,
  amount,
  testId,
}: StatusBadgeProps) {
  const isJammed = kind === "jammed";
  return (
    <span
      data-testid={testId}
      className={`pointer-events-none absolute top-[55%] left-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 rounded-full border-2 px-1.5 py-px whitespace-nowrap shadow-[0_2px_6px_rgba(0,0,0,.6)] ${
        isJammed
          ? "border-[#7dd3fc] bg-[#0b141a]/90 text-[#7dd3fc]"
          : "border-[#ffc145] bg-[#1a1408]/90 text-[#ffc145]"
      }`}
    >
      <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3">
        <path
          d="M7 0.5 L2 7 H5.5 L4.5 11.5 L10 4.5 H6.5 Z"
          className="fill-current"
        />
      </svg>
      <span
        className={`${DISPLAY} text-[9px] leading-none font-bold tracking-wide uppercase`}
      >
        {isJammed ? "Jammed" : `+${amount ?? 0} atk`}
      </span>
    </span>
  );
}
