"use client";

import { useEffect, useState } from "react";
import {
  stageSpec,
  type PlaybackState,
  type PlaybackStore,
} from "@/lib/shipwreck/playback";
import { getShip } from "@/lib/shipwreck/ships";
import {
  captionContext,
  captionEventsBetween,
  captionFor,
  storyClockText,
  runInCaption,
} from "@/lib/shipwreck/story";
import { captionDay } from "@/lib/shipwreck/felicity/moments";
import { storyDay } from "@/lib/shipwreck/ships/clockLapse";

/** How long a caption stays (wall ms). */
export const CAPTION_MS = 6500;
/** A seek captions only events this recent (shown s). */
export const CAPTION_RECENT_S = 90;

interface CaptionsProps {
  store: PlaybackStore;
  /**
   * Out of sight (a picker is open over it); its line keeps its own time
   * and shows again if it is still up when the picker closes.
   */
  hidden?: boolean;
}

/**
 * How many torpedoes are running in during the pre-roll: those that land
 * before it is over (the Carpathia's two at 9:15 AM, not her 10:50 one;
 * every one of the Lusitania's, a few seconds apart).
 */
export function runInCount(
  s: Pick<PlaybackState, "torpedoes" | "hits" | "minT">
): number {
  if (s.torpedoes.length === 0) return Math.max(1, s.hits.length);
  let n = 0;
  for (const h of s.torpedoes) if (h.t < -s.minT) n += 1;
  return Math.max(1, n);
}

/**
 * A calm line for each event as playback passes it, with the clock time
 * from the sim. Starts with the collision when mounted at the start of a
 * run (never a stale one later in the night), or with the torpedo's run-in
 * when the run starts before the hit; hides itself after a few seconds.
 */
export default function Captions({ store, hidden = false }: CaptionsProps) {
  const [text, setText] = useState<string | null>(() => {
    const s = store.getState();
    const ship = stageSpec(s);
    const hits = Math.max(1, s.hits.length);
    if (s.t < 0) {
      // The torpedo's run-in (the collision's caption comes at the hit).
      const run = runInCaption(ship, runInCount(s), s.t, s.waveRun?.variant);
      return run ? `${storyClockText(ship, s.t)} — ${run}` : null;
    }
    return s.t < CAPTION_RECENT_S
      ? captionFor({ kind: "collision", t: 0, realT: 0 }, ship, {
          hits,
          openings: s.openings,
          ...(s.waveRun ? { wave: s.waveRun } : {}),
          ...(s.fireRun ? { fire: s.fireRun } : {}),
        })
      : null;
  });

  useEffect(() => {
    return store.subscribe((s, prev) => {
      // Back before the hit (a new run, a replay, a scrub): the run-in.
      const hits = Math.max(1, s.hits.length);
      if (s.t < 0) {
        const ship = stageSpec(s);
        const say = (t: number) =>
          runInCaption(ship, runInCount(s), t, s.waveRun?.variant);
        const run = say(s.t);
        // A wave ship's run-in has two lines, and a collision ship's (the
        // Hawke turning in; the Storstad out of the fog): say the next as
        // it comes (or the right one after a seek).
        // The wind's run-in (the Vasa's) has three, and so has the
        // airstrike's (the Lexington's); the $1 Yacht's on her crane, two.
        const twoLines =
          ship.cause === "wave" ||
          ship.cause === "collision" ||
          ship.cause === "gust" ||
          ship.cause === "sandbar" ||
          ship.cause === "snag" ||
          ship.cause === "melt" ||
          ship.cause === "airstrike" ||
          ship.cause === "leaky";
        if (!(prev.t < 0) || (twoLines && run !== say(prev.t)))
          if (run) setText(`${storyClockText(ship, s.t)} — ${run}`);
        return;
      }
      if (!s.track || s.t < 0) return;
      // A seek (back, or a jump past what is recent): drop the caption and
      // show the latest event just before `s.t`, or none. Never a later one.
      const seek = s.t < prev.t || s.t - prev.t > CAPTION_RECENT_S;
      if (!(s.t > prev.t) && !seek) return;
      // The big ship coming for everybody (1.84), and everybody aboard.
      if (s.rescue) {
        const { from, to, ship } = s.rescue;
        const name = getShip(ship).name;
        const safeT = to - 9;
        const inIt = s.t >= from && s.t <= to;
        if (inIt && s.t >= safeT && (prev.t < safeT || prev.t > to)) {
          setText(`Everybody is safe aboard the ${name}!`);
          return;
        }
        if (inIt && s.t < safeT && (prev.t < from || prev.t >= safeT)) {
          setText(`The ${name} is here to save everybody!`);
          return;
        }
        if (inIt) return;
      }
      const from = seek ? s.t - CAPTION_RECENT_S : prev.t;
      const evs = captionEventsBetween(
        s.track,
        stageSpec(s),
        from,
        s.t,
        s.openings
      );
      for (let i = evs.length - 1; i >= 0; i -= 1) {
        // After a long seek, only what just happened.
        if (s.t - evs[i].t > CAPTION_RECENT_S) break;
        const c = captionFor(evs[i], stageSpec(s), {
          ...captionContext(s.track, evs[i].t, evs[i]),
          hits,
          openings: s.openings,
          ...(s.waveRun ? { wave: s.waveRun } : {}),
          ...(s.fireRun ? { fire: s.fireRun } : {}),
        });
        if (c) {
          setText(c);
          return;
        }
      }
      if (seek) setText(null);
      else
        // "Day 3: still on fire" goes when Day 4 comes (fast forward).
        setText((shown) => {
          const day = shown === null ? null : captionDay(shown);
          return day === null || day === storyDay(stageSpec(s), s.t)
            ? shown
            : null;
        });
    });
  }, [store]);

  useEffect(() => {
    if (!text) return;
    const id = setTimeout(() => setText(null), CAPTION_MS);
    return () => clearTimeout(id);
  }, [text]);

  return (
    <div
      className={`pointer-events-none relative z-10 h-0 ${hidden ? "invisible" : ""}`}
      aria-live="polite"
    >
      {text && (
        <p
          data-testid="shipwreck-caption"
          className="absolute left-1/2 top-2 w-[min(28rem,calc(100%-10rem))] -translate-x-1/2 rounded-2xl max-sm:left-4 max-sm:w-[calc(100%-7.75rem)] max-sm:translate-x-0 bg-slate-950/75 px-4 py-2 text-center text-base font-semibold text-slate-50 shadow-lg backdrop-blur-md sm:text-lg"
        >
          {text}
        </p>
      )}
    </div>
  );
}
