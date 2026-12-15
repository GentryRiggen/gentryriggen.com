"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Action, BattleState } from "@/lib/hardpoint/battle/types";
import type { Commander } from "@/lib/hardpoint/commander/commanders";
import { type Tell, tellFor } from "@/lib/hardpoint/commander/tells";

/** How fast the enemy's turn is going. */
export type TellPace = "normal" | "quick" | "fast";

/**
 * Milliseconds: `beat` is the pause before the card lands, `move` how long
 * the movement takes (it settles as the card lands). Keep `move` in step
 * with the durations in ./TellFrame.tsx.
 */
export const TELL_MS: Readonly<
  Record<TellPace, { beat: number; move: number }>
> = {
  normal: { beat: 800, move: 1000 },
  quick: { beat: 500, move: 640 },
  fast: { beat: 320, move: 380 },
};

export interface ShownTell extends Tell {
  pace: TellPace;
}

/**
 * The commander's tells (0.28.0), one before each card that gives them
 * away. `before` starts one for the move about to be made and says how
 * long to hold that move; 0 when there is none, or it already showed.
 */
export function useTell(commander: Commander | null, isOn: boolean) {
  const [tell, setTell] = useState<ShownTell | null>(null);
  const timer = useRef(0);
  /** The moment last shown: speeding up mid-tell doesn't show it again. */
  const last = useRef("");

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const before = useCallback(
    (state: BattleState, move: Action, pace: TellPace): number => {
      const found = commander && isOn ? tellFor(commander, state, move) : null;
      if (!found) return 0;
      const moment = `${state.round}:${move.type === "deploy" ? move.card : "end"}`;
      if (last.current === moment) return 0;
      last.current = moment;
      setTell({ ...found, pace });
      window.clearTimeout(timer.current);
      // A fake's second movement comes after the first, a little shorter.
      timer.current = window.setTimeout(
        () => setTell(null),
        TELL_MS[pace].move * (found.flourish ? 1.7 : 1)
      );
      return TELL_MS[pace].beat;
    },
    [commander, isOn]
  );

  /** The page hid: drop it, to show again when the turn goes on. */
  const clear = useCallback(() => {
    window.clearTimeout(timer.current);
    last.current = "";
    setTell(null);
  }, []);

  return { tell, before, clear };
}
