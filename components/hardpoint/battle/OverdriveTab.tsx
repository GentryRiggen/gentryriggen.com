import { OVERDRIVES } from "@/lib/hardpoint/battle/overdrive";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { NEON_FILL } from "../faction/factionStyle";
import { DISPLAY } from "../styles";

interface OverdriveTabProps {
  faction: FactionId;
  isOpen: boolean;
  isBig: boolean;
  onTap: () => void;
}

/**
 * Their Overdrive while it is ready (0.29.0): a lit tab under their
 * hull, beside their trait. Tap it to read the rule; its tap area spills past it.
 */
export default function OverdriveTab({
  faction,
  isOpen,
  isBig,
  onTap,
}: OverdriveTabProps) {
  const { name } = OVERDRIVES[faction];
  return (
    <button
      type="button"
      data-testid="hp-overdrive-enemy"
      aria-pressed={isOpen}
      aria-label={`Their Overdrive, ${name}, is ready. Read the rule.`}
      onClick={(event) => {
        event.stopPropagation();
        onTap();
      }}
      className={`${DISPLAY} relative inline-flex touch-manipulation items-center rounded-[2px] px-1.5 leading-none font-bold whitespace-nowrap text-black after:absolute after:-inset-x-1 after:-inset-y-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
        isBig ? "h-6 text-lg" : "h-[18px] text-[15px]"
      } ${isOpen ? "bg-white" : NEON_FILL}`}
    >
      {name}
    </button>
  );
}
