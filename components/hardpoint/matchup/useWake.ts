"use client";

import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import type { WalkerWho } from "../art/art";
import type { SoundName } from "../audio/sound";
import type { Entries } from "./arrivals";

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

/** Yours comes in a moment behind theirs. */
const SECOND_WAITS = 0.5;
/** An arrival has no picture to show: give it this long, then climb aboard. */
const PATIENCE_MS = 3200;
/** This device was too slow for one: not again until the game is reopened. */
const SLOW_KEY = "hardpoint:slow-entries";
const ROPES: Entries = { theirs: "rope", yours: "rope" };

function isKnownSlow(): boolean {
  try {
    return window.sessionStorage.getItem(SLOW_KEY) === "1";
  } catch {
    return false;
  }
}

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
  /** How each side comes in: the rope whenever the 3D can't. */
  entries: Entries;
  theirs: RefObject<HTMLCanvasElement | null>;
  yours: RefObject<HTMLCanvasElement | null>;
  isTheirsLive: boolean;
  areYoursLive: boolean;
  /** Both arrive at once, awake and ready (a tap, 0.64.0). */
  rush: () => void;
}

/**
 * Brings the matchup's Walkers to life in 3D (0.51.0) once boarding starts.
 * Without WebGL, with reduced motion, or until it is ready, nothing is live
 * and the pictures play the same moment. Any way in but the rope (0.54.0)
 * is only 3D: when that can't be had soon enough, it is the rope after all.
 */
export function useWake(
  theirs: Walker,
  yours: Walker,
  isReady: boolean,
  wanted: Entries,
  on: {
    move: (faction: FactionId) => void;
    sound: (name: SoundName) => void;
  }
): Wake {
  const isStill = usePrefersReducedMotion();
  const theirCanvas = useRef<HTMLCanvasElement>(null);
  const yourCanvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState({ theirs: false, yours: false });
  const [isRope, setIsRope] = useState(isKnownSlow);
  const latest = useRef({ theirs, yours, wanted, on });
  /** What rushes the 3D on, once it is open. */
  const rushing = useRef<(() => void) | null>(null);
  const isRushed = useRef(false);

  useEffect(() => {
    latest.current = { theirs, yours, wanted, on };
  });

  // The code comes down while the pictures do.
  useEffect(() => {
    if (!isStill) import("./wakeStage").catch(() => undefined);
  }, [isStill]);

  useEffect(() => {
    const [a, b] = [theirCanvas.current, yourCanvas.current];
    if (!isReady || isStill || !a || !b) return;
    const startedAt = performance.now();
    const entries = isKnownSlow() ? ROPES : latest.current.wanted;
    const isFilm = entries.theirs !== "rope" || entries.yours !== "rope";
    const lose = () => {
      setIsRope(true);
      setLive({ theirs: false, yours: false });
    };
    let isGone = false;
    let close = () => {};
    let timer = 0;
    const patience = window.setTimeout(() => {
      if (!isFilm) return;
      isGone = true;
      close();
      lose();
      try {
        window.sessionStorage.setItem(SLOW_KEY, "1");
      } catch {
        // It tries again next time.
      }
    }, PATIENCE_MS);
    let coming = 2;
    const arrive = (side: "theirs" | "yours") => () => {
      // Both here: nothing to wait for now.
      if (--coming === 0) window.clearTimeout(patience);
      setLive((was) => ({ ...was, [side]: true }));
    };
    const open = async () => {
      const { openWake } = await import("./wakeStage");
      if (isGone) return;
      if (!startTry()) return lose();
      timer = window.setTimeout(endTry, SAFE_MS);
      try {
        const wake = openWake({
          sides: [
            {
              ...latest.current.theirs,
              canvas: a,
              entry: entries.theirs,
              waits: 0,
              wakesAt: WAKES_AT.theirs,
              onLive: arrive("theirs"),
            },
            {
              ...latest.current.yours,
              canvas: b,
              entry: entries.yours,
              waits: SECOND_WAITS,
              wakesAt: WAKES_AT.yours,
              onLive: arrive("yours"),
            },
          ],
          startedAt,
          onMove: (faction) => latest.current.on.move(faction),
          onSound: (name) => latest.current.on.sound(name),
          onLost: lose,
        });
        close = wake.close;
        rushing.current = wake.rush;
        if (isRushed.current) wake.rush();
      } catch {
        // No WebGL: the pictures do. It didn't run out of memory.
        endTry();
        lose();
      }
    };
    open().catch(lose);
    return () => {
      isGone = true;
      rushing.current = null;
      window.clearTimeout(patience);
      if (timer) {
        window.clearTimeout(timer);
        endTry();
      }
      close();
    };
  }, [isReady, isStill]);

  const rush = useCallback(() => {
    isRushed.current = true;
    rushing.current?.();
  }, []);

  return {
    rush,
    entries: isRope || isStill ? ROPES : wanted,
    theirs: theirCanvas,
    yours: yourCanvas,
    isTheirsLive: live.theirs,
    areYoursLive: live.yours,
  };
}
