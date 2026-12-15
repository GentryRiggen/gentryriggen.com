import { NEON_TEXT } from "../faction/factionStyle";
import { DISPLAY } from "../styles";

interface StatusBadgeProps {
  kind: "jammed" | "charged";
  /** Overcharge: the extra attack. */
  amount?: number;
  testId?: string;
}

/**
 * A steady word across the card for an order's lasting effect on a mech:
 * Jammed (an EMP, until the end of its owner's next turn) or +2 attack (an
 * Overcharge, for its next shot this turn). State, never a pulse.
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
      className={`${DISPLAY} pointer-events-none absolute inset-x-px top-[54%] z-10 -translate-y-1/2 bg-black/85 [@media(max-height:700px)]:top-[46%] py-[3px] text-center text-[14px] leading-none font-semibold whitespace-nowrap sm:text-[17px] ${
        isJammed ? "text-white" : NEON_TEXT
      }`}
    >
      {isJammed ? "Jammed" : `+${amount ?? 0} attack`}
    </span>
  );
}
