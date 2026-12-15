import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import FactionEmblem from "../faction/FactionEmblem";
import { factionStyle } from "../faction/factionStyle";

interface FactionNameProps {
  faction: FactionId;
  /** "Brass Legion" instead of "Brass". */
  isFull?: boolean;
  className?: string;
}

/** A faction's emblem and name in its neon, with no box round them. */
export default function FactionName({
  faction,
  isFull = false,
  className = "text-sm",
}: FactionNameProps) {
  return (
    <span
      data-testid={`hp-faction-${faction}`}
      className={`inline-flex min-w-0 items-center gap-1.5 font-medium whitespace-nowrap ${factionStyle(faction).text} ${className}`}
    >
      <FactionEmblem faction={faction} className="size-[1em]" />
      {isFull ? FACTIONS[faction].name : FACTIONS[faction].short}
    </span>
  );
}
