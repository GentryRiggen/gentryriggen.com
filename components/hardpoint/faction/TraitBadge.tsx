import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { DISPLAY } from "../styles";
import FactionEmblem from "./FactionEmblem";
import { factionStyle } from "./factionStyle";

interface TraitBadgeProps {
  faction: FactionId;
  /** Its panel is open: the badge shows pressed. */
  isOpen: boolean;
  onTap: () => void;
  testId: string;
}

/**
 * A Walker's trait: its faction's emblem and the trait's name, in the
 * faction's colours. Tap to read the rule (the panel is never forced open,
 * and nothing about it pulses). The visible badge is small; its tap area
 * spills past it.
 */
export default function TraitBadge({
  faction,
  isOpen,
  onTap,
  testId,
}: TraitBadgeProps) {
  const info = FACTIONS[faction];
  const tone = factionStyle(faction);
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
      className={`${DISPLAY} relative inline-flex h-4 touch-manipulation items-center gap-0.5 rounded border px-1 text-[9px] leading-none font-bold tracking-wide whitespace-nowrap uppercase shadow-[0_2px_6px_rgba(0,0,0,.5)] after:absolute after:-inset-x-1.5 after:-inset-y-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7dd3fc] sm:text-[10px] ${tone.chip} ${
        isOpen ? `ring-2 ${tone.ring}` : ""
      }`}
    >
      <FactionEmblem faction={faction} className="size-2.5" />
      {info.traitName}
    </button>
  );
}
