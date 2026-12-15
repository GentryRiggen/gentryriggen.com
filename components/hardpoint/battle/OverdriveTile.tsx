import { OVERDRIVES } from "@/lib/hardpoint/battle/overdrive";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { NEON_FILL } from "../faction/factionStyle";
import { DISPLAY } from "../styles";

interface OverdriveTileProps {
  faction: FactionId;
  /** Picked up: its rule is in the info line. */
  isSelected: boolean;
  /** One more tap uses it (a move that takes no target). */
  isArmed: boolean;
  isBig: boolean;
  onTap: () => void;
  /** The leader's face, filling the tile. */
  children: React.ReactNode;
}

/**
 * Your Overdrive while it is ready (0.30.0): your leader's portrait on the
 * Walker bar becomes a button, lit in your faction's neon, with the move's
 * name on a plate. It stays lit and still: it says what is, not what to do.
 * It covers the bar's own portrait, so the hull keeps its room.
 */
export default function OverdriveTile({
  faction,
  isSelected,
  isArmed,
  isBig,
  onTap,
  children,
}: OverdriveTileProps) {
  const { name } = OVERDRIVES[faction];
  return (
    <button
      type="button"
      data-testid="hp-overdrive"
      aria-pressed={isSelected}
      aria-label={`Your Overdrive, ${name}, is ready.${isArmed ? " Tap again to use it." : " Read the rule."}`}
      onClick={(event) => {
        event.stopPropagation();
        onTap();
      }}
      className={`absolute top-0 left-0 z-10 touch-manipulation overflow-hidden rounded-[4px] border bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
        isBig ? "size-14" : "size-11"
      } ${
        isSelected
          ? "border-white"
          : "border-[var(--hp-neon,#ffd400)] shadow-[0_0_12px_var(--hp-neon,#ffd400)]"
      }`}
    >
      {children}
      <span
        // safe-area-ok: pinned inside the tile, not the screen
        className={`${DISPLAY} absolute inset-x-0 bottom-0 text-center font-bold whitespace-nowrap text-black ${
          isBig
            ? "text-[15px] leading-4"
            : "text-[11px] leading-[13px] tracking-[-.01em]"
        } ${isSelected ? "bg-white" : NEON_FILL}`}
      >
        {isArmed ? "Use it" : name}
      </span>
    </button>
  );
}
