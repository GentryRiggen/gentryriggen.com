import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { DISPLAY } from "../styles";
import FactionEmblem from "./FactionEmblem";
import { factionStyle } from "./factionStyle";

interface TraitBadgeProps {
  faction: FactionId;
  /** Its panel is open: the badge shows underlined. */
  isOpen: boolean;
  onTap: () => void;
  testId: string;
  /** A tablet's: bigger type. */
  isBig?: boolean;
}

/**
 * A Walker's trait: its faction's emblem and the trait's name, in the
 * faction's neon, nothing round it. Tap to read the rule (the panel is
 * never forced open, and nothing about it pulses). The visible badge is
 * small; its tap area spills past it.
 */
export default function TraitBadge({
  faction,
  isOpen,
  onTap,
  testId,
  isBig = false,
}: TraitBadgeProps) {
  const info = FACTIONS[faction];
  return (
    <button
      type="button"
      data-testid={testId}
      data-faction={faction}
      aria-expanded={isOpen}
      aria-label={`${info.name}: ${info.traitName}. Read the rule.`}
      onClick={(event) => {
        event.stopPropagation();
        onTap();
      }}
      className={`${DISPLAY} relative inline-flex h-4 touch-manipulation items-center gap-1 rounded-[4px] leading-none font-semibold whitespace-nowrap underline-offset-4 after:absolute after:-inset-x-2 after:-inset-y-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${isBig ? "text-lg" : "text-[15px]"} ${factionStyle(faction).text} ${
        isOpen ? "underline" : ""
      }`}
    >
      <FactionEmblem
        faction={faction}
        className={isBig ? "size-4" : "size-3.5"}
      />
      {info.traitName}
    </button>
  );
}
