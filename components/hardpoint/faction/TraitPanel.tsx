import { cardDef } from "@/lib/hardpoint/battle/cards";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import {
  OVERDRIVES,
  type OverdriveStatus,
} from "@/lib/hardpoint/battle/overdrive";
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
  /** Where its Overdrive stands; left out (or off) when it has none. */
  overdrive?: OverdriveStatus;
  /** The hull it wakes at; left out, "half hull". */
  overdriveAt?: number;
}

function overdriveWords(status: OverdriveStatus, at?: number): string {
  switch (status) {
    case "off":
      return "";
    case "waiting":
      return `Once a battle, at ${at === undefined ? "half" : at} hull or less.`;
    case "ready":
      return "Ready now.";
    case "used":
      return "Used this battle.";
  }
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
  overdrive = "off",
  overdriveAt,
}: TraitPanelProps) {
  const info = FACTIONS[faction];
  const tone = factionStyle(faction);
  return (
    <div
      role="status"
      data-testid={testId}
      className={`hp-pop pointer-events-none absolute z-40 w-72 max-w-[calc(100vw-2rem)] rounded-[6px] border bg-[#0a1017]/75 p-3 text-left ${tone.border} ${
        placement === "below"
          ? "top-full left-0 mt-2 origin-top-left"
          : "bottom-full left-0 mb-2 origin-bottom-left"
      }`}
    >
      <p
        className={`${DISPLAY} flex items-center gap-2 text-xl leading-none font-bold text-white`}
      >
        <FactionEmblem faction={faction} className="size-4" />
        {info.name}
      </p>
      <div className="mt-2 flex flex-col gap-1.5 text-[13px] leading-snug text-[#eef2f7]">
        <p>
          <span className={`font-semibold ${tone.text}`}>
            {info.traitName}:
          </span>{" "}
          {info.traitRule}
        </p>
        {overdrive !== "off" && (
          <p>
            <span className={`font-semibold ${tone.text}`}>
              {OVERDRIVES[faction].name}:
            </span>{" "}
            {OVERDRIVES[faction].rule} {overdriveWords(overdrive, overdriveAt)}
          </p>
        )}
        <p className="text-[#a9b4c2]">
          Cards: {cardNames(faction)}, and Neutral cards.
        </p>
      </div>
    </div>
  );
}
