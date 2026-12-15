import { NEON_TEXT } from "../faction/factionStyle";
import { DISPLAY } from "../styles";

interface StatusBadgeProps {
  kind: "jammed" | "charged" | "shielded" | "rigged";
  /** Overcharge: the extra attack. */
  amount?: number;
  testId?: string;
}

/**
 * A steady word across the card for an order's lasting effect on a mech:
 * Jammed (an EMP, until the end of its owner's next turn) or +2 attack (an
 * Overcharge, for its next shot this turn) or Shielded (Hold the Line, until
 * the next hit; 0.34.0) or Rigged (yours only to see, 0.39.0). State, never a pulse.
 */
export default function StatusBadge({
  kind,
  amount,
  testId,
}: StatusBadgeProps) {
  return (
    <span
      data-testid={testId}
      className={`${DISPLAY} pointer-events-none absolute inset-x-px top-[54%] z-10 -translate-y-1/2 bg-black/85 [@media(max-height:700px)]:top-[46%] py-[3px] text-center text-[14px] leading-none font-semibold whitespace-nowrap sm:text-[17px] ${
        kind === "charged" ? NEON_TEXT : "text-white"
      }`}
    >
      {kind === "charged"
        ? `+${amount ?? 0} attack`
        : kind === "jammed"
          ? "Jammed"
          : kind === "rigged"
            ? "Rigged"
            : "Shielded"}
    </span>
  );
}
