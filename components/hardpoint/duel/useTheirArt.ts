"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { DuelFoe } from "@/lib/hardpoint/duel/deck";
import { ownArtRevision, setTheirArt, subscribeOwnArt } from "../art/art";

/** Flicking through opponents draws nothing. */
const SETTLE_MS = 500;
/**
 * How many drawings have started and not finished: an old device out of
 * memory reloads the page part way. It isn't asked a fourth time.
 */
const MAX_TRIES = 3;
const TRIES_KEY = "hardpoint:duel-art-tries";

function startTry(): boolean {
  try {
    const tries = Number(window.localStorage.getItem(TRIES_KEY)) || 0;
    if (tries >= MAX_TRIES) return false;
    window.localStorage.setItem(TRIES_KEY, String(tries + 1));
  } catch {
    // No storage: draw, and don't count.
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

/** One at a time: each is a 3D scene of its own. */
let line: Promise<unknown> = Promise.resolve();

/**
 * Draws a duel opponent's Walker wearing their trophy (0.48.0), as their
 * shared deck says, for the opponent's card, the matchup and the battle.
 * Without a trophy, or without WebGL, the shipped pictures show. Only while
 * `isIdle`: never during a battle.
 */
export function useTheirArt(foe: DuelFoe | null, isIdle: boolean): void {
  useSyncExternalStore(subscribeOwnArt, ownArtRevision, () => 0);
  const faction = foe?.faction;
  const stage = foe?.stage;
  const trophy = foe?.trophy;

  useEffect(() => {
    if (!faction || !isIdle) return;
    setTheirArt([]);
    if (!stage || !trophy) return;
    let isWanted = true;
    const draw = async () => {
      if (!isWanted || !startTry()) return;
      try {
        const { drawTheirPictures } = await import("../hangar/drawOwn");
        const pictures = await drawTheirPictures({ faction, stage, trophy });
        if (isWanted) setTheirArt(pictures);
      } catch {
        // No WebGL, or offline: the shipped pictures do.
      } finally {
        endTry();
      }
    };
    const timer = window.setTimeout(() => {
      line = line.then(draw);
    }, SETTLE_MS);
    return () => {
      isWanted = false;
      window.clearTimeout(timer);
    };
  }, [faction, stage, trophy, isIdle]);
}
