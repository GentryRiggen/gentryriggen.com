"use client";

import { useEffect, useState } from "react";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { type WalkerWho, stageArt } from "../art/art";

/** Give slow pictures this long, then start anyway. */
const PATIENCE_MS = 900;

/**
 * True once both sides' pictures are in (or after a moment without them),
 * so no Walker or pilot arrives before its pictures have.
 */
export function useBoarding(
  theirs: WalkerWho,
  yours: WalkerWho,
  stage?: WalkerStageId,
  /** Another player's, in a duel (0.48.0). */
  theirStage?: WalkerStageId,
  /** The showdown's two pilots (0.80.0), theirs and yours. */
  theirPilot?: string,
  yourPilot?: string
): boolean {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let isLive = true;
    const start = () => {
      if (isLive) setIsReady(true);
    };
    const timer = window.setTimeout(start, PATIENCE_MS);
    const loads = [
      stageArt(theirs, false, theirStage),
      stageArt(theirs, true, theirStage),
      stageArt(yours, false, stage),
      stageArt(yours, true, stage),
      ...[theirPilot, yourPilot].filter((src): src is string => !!src),
    ].map(
      (src) =>
        new Promise<void>((resolve) => {
          const img = new window.Image();
          img.onload = img.onerror = () => resolve();
          img.src = src;
        })
    );
    void Promise.all(loads).then(start);
    return () => {
      isLive = false;
      window.clearTimeout(timer);
    };
  }, [theirs, yours, stage, theirStage, theirPilot, yourPilot]);

  return isReady;
}
