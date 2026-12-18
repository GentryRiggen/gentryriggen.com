import type { RefObject } from "react";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { type WalkerWho, pilotArt, stageArt } from "../art/art";
import Picture from "../art/Picture";
import type { EntryId } from "./arrivals";

interface WalkerStageProps {
  who: WalkerWho;
  /** How far a player's is rebuilt. */
  stage?: WalkerStageId;
  /** Pilot and grapple come from the right: yours. */
  isMirrored?: boolean;
  /** Where its live 3D is drawn (0.51.0, useWake.ts), over the pictures. */
  canvas?: RefObject<HTMLCanvasElement | null>;
  isLive?: boolean;
  /** How it turns up (0.54.0): only the rope has pictures. */
  entry?: EntryId;
  className?: string;
}

/**
 * One side of the matchup (0.28.0): a dark Walker, its pilot running in,
 * a grapple line to the chest, the zip up, and the power spreading out from
 * there. Two rendered pictures, a strip of ten pilot frames and a line, and
 * the live 3D over them once it is ready; the timing is
 * the `hp-board` block in globals.css and starts when an ancestor has
 * `hp-boarding`. Sized by its height.
 */
export default function WalkerStage({
  who,
  stage,
  isMirrored = false,
  canvas,
  isLive = false,
  entry = "rope",
  className = "",
}: WalkerStageProps) {
  const side = isMirrored ? "-scale-x-100" : "";
  const isRope = entry === "rope";
  return (
    <div
      aria-hidden="true"
      data-live={isLive}
      data-entry={entry}
      className={`${isRope ? "hp-board-shake" : ""} pointer-events-none aspect-[13/14] ${className}`}
    >
      {isRope && (
        <>
          <Picture
            src={stageArt(who, false, stage)}
            width={1040}
            height={1120}
            isPriority
            className="absolute inset-0 h-full w-full mix-blend-screen"
          />
          <Picture
            src={stageArt(who, true, stage)}
            width={1040}
            height={1120}
            isPriority
            className="hp-board-lit absolute inset-0 h-full w-full mix-blend-screen"
          />
        </>
      )}
      <canvas
        ref={canvas}
        className={`absolute inset-0 h-full w-full transition-opacity duration-200 ${
          isLive ? "" : "opacity-0"
        }`}
      />
      {isRope && (
        <>
          <div className={`absolute inset-0 ${side}`}>
            <svg
              viewBox="0 0 520 560"
              className="absolute inset-0 h-full w-full"
            >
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
        </>
      )}
    </div>
  );
}
