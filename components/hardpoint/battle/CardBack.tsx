import type { FactionId } from "@/lib/hardpoint/battle/types";
import FactionEmblem from "../faction/FactionEmblem";
import { factionStyle } from "../faction/factionStyle";
import { DISPLAY } from "../styles";

interface CardBackProps {
  cost: number;
  /**
   * Whose card it is (0.14.0): the back wears that faction's colours and
   * emblem. Null (a battle from before factions): the old hazard back.
   */
  faction?: FactionId | null;
  className?: string;
}

/**
 * A cloaked enemy mech: its faction's back, a question mark and its cost.
 * The faction is public, so the back gives nothing away. A placeholder
 * look: the art pass redraws the backs.
 */
export default function CardBack({
  cost,
  faction = null,
  className = "",
}: CardBackProps) {
  const back = faction
    ? factionStyle(faction).back
    : "border-[#b91c1c] bg-[repeating-linear-gradient(45deg,#2a3440_0_9px,#1f2731_9px_18px)]";
  return (
    <div
      data-testid="hp-card-back"
      data-faction={faction ?? "none"}
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-xl border-2 ${back} ${className}`}
    >
      {faction && (
        <FactionEmblem
          faction={faction}
          className="absolute top-1 left-1 size-3.5 opacity-80"
        />
      )}
      <span
        className={`${DISPLAY} text-3xl leading-none font-bold text-[#7dd3fc]/80`}
      >
        ?
      </span>
      <span
        className={`${DISPLAY} mt-1 rounded-md bg-[#1a2028] px-1.5 text-sm font-bold text-[#ffc145]`}
      >
        ⚡{cost}
      </span>
    </div>
  );
}
