import type { FactionId } from "@/lib/hardpoint/battle/types";
import {
  HARDPOINTS,
  hardpointAt,
  reasonFor,
  takingRank,
} from "@/lib/hardpoint/ranked/hardpoints";
import { MUTED } from "../menu/look";

interface HardpointGoalProps {
  faction: FactionId;
  /** Your rank on `faction`'s ladder now. */
  rank: number;
  /**
   * What the last battle did to the ground: a promotion took this rank's
   * hardpoint, a demotion gave up the one above it. Plain: the goal ahead.
   */
  change?: "taken" | "lost" | null;
  /** Names only, no reason (under a promotion, where room is short). */
  isBrief?: boolean;
  className?: string;
}

/**
 * One or two quiet lines under a ranked result (0.78.0): the hardpoint you
 * just took or gave up, then the one you are taking next and why your
 * faction wants it. Words only; nothing moves.
 */
export default function HardpointGoal({
  faction,
  rank,
  change = null,
  isBrief = false,
  className = "",
}: HardpointGoalProps) {
  const next = takingRank({ rank });
  return (
    <div
      data-testid="hp-hardpoint-goal"
      data-change={change ?? "none"}
      className={`flex flex-col gap-0.5 text-sm leading-snug hp-big:text-base ${className}`}
    >
      {change === "taken" && (
        <p data-testid="hp-hardpoint-taken" className="text-white">
          Taken: <span className="font-semibold">{hardpointAt(rank).name}</span>
        </p>
      )}
      {change === "lost" && (
        <p data-testid="hp-hardpoint-lost" className="text-white">
          Given up:{" "}
          <span className="font-semibold">{hardpointAt(rank + 1).name}</span>
        </p>
      )}
      {next === null ? (
        <p className={MUTED}>All {HARDPOINTS.length} hardpoints held.</p>
      ) : (
        <p className={MUTED}>
          Taking{" "}
          <span className="text-[#eef2f7]">{hardpointAt(next).name}</span>
          {!isBrief && <> — {reasonFor(next, faction)}</>}
        </p>
      )}
    </div>
  );
}
