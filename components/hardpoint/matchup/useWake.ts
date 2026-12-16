"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import type { WalkerWho } from "../art/art";

/** When each side's pilot is aboard, in seconds (`--hp-wake` too). */
export const WAKES_AT = { theirs: 1.84, yours: 2.2 } as const;

/**
 * How many matchups have started their 3D and not got through it: an old
 * device out of memory reloads the page part way. After two it keeps to
 * the pictures.
 */
const MAX_TRIES = 2;
const TRIES_KEY = "hardpoint:wake-tries";
/** Alive this long means it can take it. */
const SAFE_MS = 4000;

function startTry(): boolean {
  try {
    const tries = Number(window.localStorage.getItem(TRIES_KEY)) || 0;
    if (tries >= MAX_TRIES) return false;
    window.localStorage.setItem(TRIES_KEY, String(tries + 1));
  } catch {
    // No storage: go ahead, and don't count.
  }
  return true;
}

function endTry() {
  try {
    window.localStorage.removeItem(TRIES_KEY);
  } catch {
    // Nothing to clear.
  }
}

interface Walker {
  who: WalkerWho;
  stage?: WalkerStageId;
  trophy?: CommanderId | null;
}

interface Wake {
  theirs: RefObject<HTMLCanvasElement | null>;
  yours: RefObject<HTMLCanvasElement | null>;
  isTheirsLive: boolean;
  areYoursLive: boolean;
}

/**
 * Brings the matchup's Walkers to life in 3D (0.51.0) once boarding starts.
 * Without WebGL, with reduced motion, or until it is ready, nothing is live
 * and the pictures play the same moment.
 */
export function useWake(
  theirs: Walker,
  yours: Walker,
  isReady: boolean,
  onMove: (faction: FactionId) => void
): Wake {
  const isStill = usePrefersReducedMotion();
  const theirCanvas = useRef<HTMLCanvasElement>(null);
  const yourCanvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState({ theirs: false, yours: false });
  const latest = useRef({ theirs, yours, onMove });

  useEffect(() => {
    latest.current = { theirs, yours, onMove };
  });

  // The code comes down while the pictures do.
  useEffect(() => {
    if (!isStill) import("./wakeStage").catch(() => undefined);
  }, [isStill]);

  useEffect(() => {
    const [a, b] = [theirCanvas.current, yourCanvas.current];
    if (!isReady || isStill || !a || !b) return;
    const startedAt = performance.now();
    let isGone = false;
    let close = () => {};
    let timer = 0;
    const open = async () => {
      const { openWake } = await import("./wakeStage");
      if (isGone || !startTry()) return;
      timer = window.setTimeout(endTry, SAFE_MS);
      try {
        close = openWake({
          sides: [
            {
              ...latest.current.theirs,
              canvas: a,
              wakesAt: WAKES_AT.theirs,
              onLive: () => setLive((was) => ({ ...was, theirs: true })),
            },
            {
              ...latest.current.yours,
              canvas: b,
              wakesAt: WAKES_AT.yours,
              onLive: () => setLive((was) => ({ ...was, yours: true })),
            },
          ],
          startedAt,
          onMove: (faction) => latest.current.onMove(faction),
          onLost: () => setLive({ theirs: false, yours: false }),
        });
      } catch {
        // No WebGL: the pictures do. It didn't run out of memory.
        endTry();
      }
    };
    open().catch(() => undefined);
    return () => {
      isGone = true;
      if (timer) {
        window.clearTimeout(timer);
        endTry();
      }
      close();
    };
  }, [isReady, isStill]);

  return {
    theirs: theirCanvas,
    yours: yourCanvas,
    isTheirsLive: live.theirs,
    areYoursLive: live.yours,
  };
}
