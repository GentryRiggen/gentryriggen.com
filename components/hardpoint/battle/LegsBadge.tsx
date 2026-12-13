import { DISPLAY } from "../styles";

interface BootIconProps {
  className?: string;
}

/** A small walking boot: Legs, and the slots a mech with Legs can step to. */
export function BootIcon({ className = "" }: BootIconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 12" className={className}>
      <path
        d="M3 0.5 H7.5 V6 L10.2 7.1 Q11.5 7.6 11.5 9 V10.5 H3 Z"
        className="fill-current"
      />
      <rect x={2} y={10.5} width={9.5} height={1.2} className="fill-current" />
    </svg>
  );
}

interface LegsBadgeProps {
  className?: string;
}

/**
 * "LEGS" between a card's stats: this mech (a Strider) may step one slot a
 * turn. Decorative: the card's label says it in words.
 */
export default function LegsBadge({ className = "" }: LegsBadgeProps) {
  return (
    <span
      aria-hidden="true"
      data-testid="hp-legs-badge"
      className={`${DISPLAY} inline-flex items-center gap-px rounded bg-[#0b2130] px-1 leading-tight font-bold tracking-wide whitespace-nowrap text-[#7dd3fc] ${className}`}
    >
      <BootIcon className="h-[0.95em] w-[0.95em]" />
      LEGS
    </span>
  );
}
