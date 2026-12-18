import type { FactionId, Side } from "@/lib/hardpoint/battle/types";
import { Cost } from "../faction/CardParts";
import FactionEmblem from "../faction/FactionEmblem";
import { SIDE_NEON, factionCard } from "../faction/factionStyle";

interface CardBackProps {
  cost: number;
  /** Whose card it is. Null (a battle from before factions): a plain back. */
  faction?: FactionId | null;
  /** Whose card it is (a face-down card is theirs). */
  owner?: Side | null;
  className?: string;
}

/**
 * A face-down enemy mech: black, its faction's emblem in one thin line of
 * neon, and its cost where every card has it. The faction is public, so the
 * back gives nothing away.
 */
export default function CardBack({
  cost,
  faction = null,
  owner = "enemy",
  className = "",
}: CardBackProps) {
  const look = faction ?? "neutral";
  return (
    <div
      data-testid="hp-card-back"
      data-faction={faction ?? "none"}
      data-owner={owner ?? "none"}
      className={`relative flex h-full w-full items-center justify-center overflow-hidden rounded-[6px] border bg-[#0b1118] ${SIDE_NEON[look]} ${factionCard(look).frame} ${className}`}
    >
      {/* Its light leaking round whatever is under there. */}
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,var(--hp-neon)_0%,transparent_70%)] opacity-15"
      />
      <FactionEmblem
        faction={look}
        weight={0.45}
        className="relative h-[54%] max-h-24 w-auto"
      />
      <span className="absolute top-1.5 left-1.5 flex sm:top-2 sm:left-2">
        <Cost cost={cost} faction={look} size="board" />
      </span>
    </div>
  );
}
