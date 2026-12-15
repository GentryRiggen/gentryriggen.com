import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { pilotArt, stageArt } from "../art/art";
import Picture from "../art/Picture";

interface WalkerStageProps {
  who: CommanderId | `you-${FactionId}`;
  /** How far yours is rebuilt. */
  stage?: WalkerStageId;
  /** Pilot and grapple come from the right: yours. */
  isMirrored?: boolean;
  className?: string;
}

/**
 * One side of the matchup (0.28.0): a dark Walker, its pilot running in,
 * a grapple line to the chest, the zip up, and the lights coming on. Two
 * rendered pictures, a strip of ten pilot frames and a line; the timing is
 * the `hp-board` block in globals.css and starts when an ancestor has
 * `hp-boarding`. Sized by its height.
 */
export default function WalkerStage({
  who,
  stage,
  isMirrored = false,
  className = "",
}: WalkerStageProps) {
  const side = isMirrored ? "-scale-x-100" : "";
  return (
    <div
      aria-hidden="true"
      className={`hp-board-shake pointer-events-none aspect-[13/14] ${className}`}
    >
      <Picture
        src={stageArt(who, false, stage)}
        width={1040}
        height={1120}
        isPriority
        className="absolute inset-0 h-full w-full"
      />
      <Picture
        src={stageArt(who, true, stage)}
        width={1040}
        height={1120}
        isPriority
        className="hp-board-lit absolute inset-0 h-full w-full"
      />
      <div className={`absolute inset-0 ${side}`}>
        <svg viewBox="0 0 520 560" className="absolute inset-0 h-full w-full">
          <path
            d="M 128 432 L 262 214"
            pathLength={1}
            className="hp-board-rope fill-none stroke-white stroke-2"
          />
        </svg>
        <div className="hp-board-pilot absolute top-[69%] left-[13%] aspect-[10/13] w-[22.2%]">
          <div className="absolute inset-0 overflow-hidden">
            <Picture
              src={pilotArt(who)}
              width={2000}
              height={260}
              isPriority
              className="hp-board-frames absolute top-0 left-0 h-full w-[1000%] max-w-none"
            />
          </div>
        </div>
      </div>
      <div className="hp-board-flash absolute top-[38.5%] left-1/2 size-[26%] rounded-full bg-[radial-gradient(circle,#fff_0%,rgba(255,255,255,.5)_18%,rgba(255,255,255,.12)_40%,transparent_68%)]" />
    </div>
  );
}
