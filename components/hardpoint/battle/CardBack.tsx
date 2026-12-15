import type { FactionId, Side } from "@/lib/hardpoint/battle/types";
import { CostGem, FactionCrest } from "../faction/CardParts";
import { OWNER_RING, factionCard } from "../faction/factionStyle";
import { DISPLAY } from "../styles";

interface CardBackProps {
  cost: number;
  /**
   * Whose card it is (0.14.0): the back wears that faction's field, pattern
   * and crest. Null (a battle from before factions): the old hazard back.
   */
  faction?: FactionId | null;
  /** Whose card the outer ring says it is (a face-down card is theirs). */
  owner?: Side | null;
  className?: string;
}

/**
 * A face-down enemy mech: its faction's back and its cost. The faction is
 * public, so the back gives nothing away. Brass is a brass lattice on
 * oxblood, the Rattlers a hazard band on scorched plate, the Quiet faint
 * scanlines on slate, Overwatch a signal sash over a survey grid on navy.
 */
export default function CardBack({
  cost,
  faction = null,
  owner = "enemy",
  className = "",
}: CardBackProps) {
  const ring = owner ? OWNER_RING[owner] : "";
  if (!faction) {
    return (
      <div
        data-testid="hp-card-back"
        data-faction="none"
        className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-[4px] border border-[#b3123d] bg-[repeating-linear-gradient(45deg,#2a3440_0_9px,#1f2731_9px_18px)] ${className}`}
      >
        <span
          className={`${DISPLAY} text-3xl leading-none font-bold text-[#dfe6f2]/80`}
        >
          ?
        </span>
        <span
          className={`${DISPLAY} mt-1 rounded-[4px] bg-[#08090c] px-1.5 text-sm font-bold text-[#ffd400]`}
        >
          ⚡{cost}
        </span>
      </div>
    );
  }
  const look = factionCard(faction);
  return (
    <div
      data-testid="hp-card-back"
      data-faction={faction}
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-[4px] border ${look.frame} ${look.back} ${ring} ${className}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${look.backPattern}`}
      />
      {faction === "rattlers" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[42%] h-[16%] -translate-y-1/2 border-y border-black/60 bg-[repeating-linear-gradient(135deg,#ea580c_0_6px,#1c1714_6px_12px)] opacity-80"
        />
      )}
      {faction === "overwatch" && (
        // Institutional livery, not a sight: a signal-blue and white sash
        // across a survey grid, and the amber tick of their card faces.
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[40%] -right-1/4 -left-1/4 h-[22%] -translate-y-1/2 -rotate-[32deg] bg-[linear-gradient(transparent_0_8%,#1d4ed8_8%_40%,#e2e8f0_40%_52%,#3b82f6_52%_92%,transparent_92%)] opacity-60"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[9%] left-[12%] h-[3px] w-[24%] bg-[#ffd400]"
          />
        </>
      )}
      {faction === "quiet" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[15%] bottom-[15%] left-[18%] w-px bg-gradient-to-b from-transparent via-[#1dffb0]/80 to-transparent"
        />
      )}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-[3px] rounded-[5px] border ${look.backBorder} ${
          faction === "brass" ? "border-double border-[3px]" : ""
        }`}
      />
      <FactionCrest
        faction={faction}
        className="relative -mt-2 h-[46%] max-h-16 drop-shadow-[0_2px_4px_rgba(0,0,0,.6)]"
      />
      <span className="absolute inset-x-0 bottom-1.5 flex justify-center">
        <CostGem cost={cost} faction={faction} size="board" />
      </span>
    </div>
  );
}
