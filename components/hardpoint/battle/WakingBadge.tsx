import { DISPLAY } from "../styles";

interface WakingBadgeProps {
  testId?: string;
}

/** The clock on a mech deployed this turn: it fires next turn. */
export default function WakingBadge({ testId }: WakingBadgeProps) {
  return (
    <span
      data-testid={testId}
      className="pointer-events-none absolute top-[40%] left-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 rounded-full border-2 border-[#7dd3fc] bg-[#0b141a]/90 px-1.5 py-px whitespace-nowrap shadow-[0_2px_6px_rgba(0,0,0,.6)]"
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5">
        <circle
          cx={8}
          cy={8}
          r={6.5}
          strokeWidth={2}
          className="fill-none stroke-[#7dd3fc]"
        />
        <path
          d="M8 4.5 V8 L10.5 9.5"
          strokeWidth={1.8}
          strokeLinecap="round"
          className="fill-none stroke-[#7dd3fc]"
        />
      </svg>
      <span
        className={`${DISPLAY} text-[9px] leading-none font-bold tracking-wide text-[#7dd3fc] uppercase`}
      >
        Next turn
      </span>
    </span>
  );
}
