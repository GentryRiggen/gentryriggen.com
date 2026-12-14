import { cardDef } from "@/lib/hardpoint/battle/cards";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { factionGuides } from "@/lib/hardpoint/guide";
import { DISPLAY } from "../styles";
import FactionEmblem from "./FactionEmblem";
import { factionStyle } from "./factionStyle";

interface TraitPanelProps {
  faction: FactionId;
  /** Hang below the Walker bar (theirs) or above it (yours). */
  placement: "below" | "above";
  testId: string;
}

/** A faction's own cards' names, cheapest first ("Bulwark, Mortar, ..."). */
function cardNames(faction: FactionId): string {
  const guide = factionGuides().find((g) => g.id === faction);
  return (guide?.cards ?? []).map((id) => cardDef(id).name).join(", ");
}

/**
 * What a trait badge opens: the faction, its trait in one line and its
 * own cards. It hangs off the Walker bar and never takes a tap, so the
 * board under it still plays; any tap elsewhere closes it.
 */
export default function TraitPanel({
  faction,
  placement,
  testId,
}: TraitPanelProps) {
  const info = FACTIONS[faction];
  const tone = factionStyle(faction);
  return (
    <div
      role="status"
      data-testid={testId}
      className={`hp-pop pointer-events-none absolute z-40 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border-2 bg-[#0b0f14]/95 text-left shadow-[0_10px_30px_rgba(0,0,0,.6)] ${tone.border} ${
        placement === "below"
          ? "top-full left-0 mt-2 origin-top-left"
          : "bottom-full left-0 mb-2 origin-bottom-left"
      }`}
    >
      <p
        className={`${DISPLAY} flex items-center gap-1.5 px-2.5 py-1 text-sm font-bold tracking-wide uppercase ${tone.header} ${tone.text}`}
      >
        <FactionEmblem faction={faction} className="size-4" />
        {info.name}
      </p>
      <div className="flex flex-col gap-1 px-2.5 py-2 text-xs leading-snug text-[#e6edf0]/90">
        <p>
          <span className={`${DISPLAY} font-bold ${tone.text}`}>
            {info.traitName}:
          </span>{" "}
          {info.traitRule}
        </p>
        <p className="text-[#e6edf0]/70">
          <span className="font-semibold text-[#e6edf0]/85">Cards:</span>{" "}
          {cardNames(faction)}, and Neutral cards.
        </p>
      </div>
    </div>
  );
}
