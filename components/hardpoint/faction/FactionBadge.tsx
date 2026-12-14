import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { CardFaction } from "@/lib/hardpoint/battle/types";
import PrestigeMark from "../seasons/PrestigeMark";
import { DISPLAY } from "../styles";
import FactionEmblem from "./FactionEmblem";
import { factionStyle } from "./factionStyle";

interface FactionBadgeProps {
  faction: CardFaction;
  size?: "small" | "normal";
  /** The full name ("Brass Legion") instead of the short one ("Brass"). */
  isFull?: boolean;
  /** Your prestige marks with this faction (0.21.0), worn on the badge. */
  marks?: number;
  className?: string;
}

/** A faction's emblem and name in its colours; Neutral for shared cards. */
export default function FactionBadge({
  faction,
  size = "normal",
  isFull = false,
  marks = 0,
  className = "",
}: FactionBadgeProps) {
  const label =
    faction === "neutral"
      ? "Neutral"
      : isFull
        ? FACTIONS[faction].name
        : FACTIONS[faction].short;
  return (
    <span
      data-testid={`hp-faction-${faction}`}
      className={`${DISPLAY} inline-flex items-center gap-1 rounded-md border font-bold tracking-wide whitespace-nowrap uppercase ${
        size === "small"
          ? "px-1 text-[10px] leading-tight"
          : "px-1.5 py-0.5 text-xs leading-tight"
      } ${factionStyle(faction).chip} ${className}`}
    >
      <FactionEmblem
        faction={faction}
        className={size === "small" ? "size-2.5" : "size-3.5"}
      />
      {label}
      {marks > 0 && (
        <PrestigeMark marks={marks} size="small" className="-mr-0.5 ml-0.5" />
      )}
    </span>
  );
}
