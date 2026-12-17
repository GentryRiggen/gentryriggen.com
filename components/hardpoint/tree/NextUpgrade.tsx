import { cardDef } from "@/lib/hardpoint/battle/cards";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { type Trees, nextSpecial } from "@/lib/hardpoint/tree/tree";
import { MUTED } from "../menu/look";

interface NextUpgradeProps {
  faction: FactionId;
  /** Your Scrap (`save.scrap`). */
  scrap: number;
  trees: Trees;
  className?: string;
}

/**
 * The faction's next special card and how far off it is, in one line of
 * plain text, or nothing once it owns both. It states where you stand; it
 * never asks for anything (no nudges).
 */
export default function NextUpgrade({
  faction,
  scrap,
  trees,
  className = `text-sm leading-snug ${MUTED}`,
}: NextUpgradeProps) {
  const next = nextSpecial(scrap, trees, faction);
  if (!next) return null;
  const { name } = cardDef(next.id);
  return (
    <span
      data-testid="hp-next-upgrade"
      data-card={next.id}
      className={`tabular-nums ${className}`}
    >
      {next.isAffordable
        ? `You can buy ${name}`
        : `Next: ${name} · ${scrap} of ${next.cost} Scrap`}
    </span>
  );
}
