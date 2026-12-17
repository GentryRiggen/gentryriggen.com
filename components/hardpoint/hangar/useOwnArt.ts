"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  ART_VERSION,
  ownArtRevision,
  setOwnArt,
  subscribeOwnArt,
} from "../art/art";
import type { OwnPicture, OwnWalker } from "./drawOwn";
import { readLook, writeLook } from "./ownArtStore";

/** Raise it when the models change, so kept pictures are drawn again. */
const LOOK_VERSION = 2;

/**
 * How often drawing one look may start without finishing. An old device
 * that runs out of memory reloads the page: it isn't asked a fourth time.
 */
const MAX_TRIES = 3;
const TRIES_KEY = "hardpoint:art-tries";

function startTry(key: string): boolean {
  try {
    const [last, count] = (localStorage.getItem(TRIES_KEY) ?? "").split("#");
    const tries = last === key ? Number(count) || 0 : 0;
    if (tries >= MAX_TRIES) return false;
    localStorage.setItem(TRIES_KEY, `${key}#${tries + 1}`);
  } catch {
    // No storage: draw, and don't count.
  }
  return true;
}

function endTry() {
  try {
    localStorage.removeItem(TRIES_KEY);
  } catch {
    // Nothing to clear.
  }
}

/** One look is drawn at a time, and a finished one is always kept. */
let queue: Promise<unknown> = Promise.resolve();

async function picturesOf(
  key: string,
  walker: OwnWalker
): Promise<OwnPicture[] | null> {
  const kept = await readLook(key);
  if (kept) return kept;
  if (!startTry(key)) return null;
  try {
    const { drawOwnPictures } = await import("./drawOwn");
    const pictures = await drawOwnPictures(walker);
    await writeLook(key, pictures);
    return pictures;
  } catch {
    // No WebGL, or offline before the chunk was cached.
    return null;
  } finally {
    endTry();
  }
}

/**
 * Puts your Walker's trophy into every picture of it (0.43.0): the title,
 * the matchup and the battlefield. The pictures are drawn once on this
 * device, while `isIdle` (never during a battle or under the Hangar's own
 * 3D), then kept. Until they are ready the shipped ones show.
 */
export function useOwnArt(walker: OwnWalker | null, isIdle: boolean): void {
  useSyncExternalStore(subscribeOwnArt, ownArtRevision, () => 0);
  const faction = walker?.faction;
  const stage = walker?.stage;
  const trophy = walker?.trophy;
  const isHer = walker?.isHer ?? false;

  useEffect(() => {
    if (!faction || !stage || !trophy) {
      setOwnArt(null, []);
      return;
    }
    const key = `${ART_VERSION}.${LOOK_VERSION}-${faction}-${stage}-${trophy}${isHer ? "-her" : ""}`;
    if (!setOwnArt(key, null) || !isIdle) return;
    let isWanted = true;
    queue = queue.then(async () => {
      if (!isWanted) return;
      const pictures = await picturesOf(key, {
        faction,
        stage,
        trophy,
        isHer,
      });
      if (isWanted && pictures) setOwnArt(key, pictures);
    });
    return () => {
      isWanted = false;
    };
  }, [faction, stage, trophy, isHer, isIdle]);
}
