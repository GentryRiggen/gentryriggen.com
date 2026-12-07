import type { SimRunner } from "./run";
import type { SimTrack } from "./track";

/**
 * Ram mode's run (spec R19): two sims stepped together, the struck ship's
 * (the run's track, as every run has) and the rammer's (her crushed bow
 * flooding in the same sea). It is a `SimRunner` for the struck ship, so
 * playback, the timeline and the end card work as they do for any run;
 * `rammerTrack()` is the rammer's track, and the run is done only when
 * both are.
 *
 * Each `advance` steps whichever ship is behind first, half the budget
 * each (all of it to the one left once the other is done), so both tracks
 * grow together and `readyT()` (how far both are computed) keeps up with
 * the struck ship's.
 */
export interface RamRunner extends SimRunner {
  /** The rammer's track so far (complete once done). */
  rammerTrack(): SimTrack;
  /**
   * Shown time both tracks are computed to: the struck ship's last frame,
   * held back to the rammer's while hers is still computing (0 before
   * either has a frame).
   */
  readyT(): number;
}

function lastT(track: SimTrack): number {
  const f = track.frames;
  return f.length === 0 ? -Infinity : f[f.length - 1].t;
}

export function createRamRunner(
  target: SimRunner,
  rammer: SimRunner
): RamRunner {
  return {
    advance(budgetMs) {
      const a = !target.done;
      const b = !rammer.done;
      if (a && b) {
        const half = budgetMs / 2;
        if (lastT(target.track()) <= lastT(rammer.track())) {
          target.advance(half);
          rammer.advance(half);
        } else {
          rammer.advance(half);
          target.advance(half);
        }
      } else if (a) target.advance(budgetMs);
      else if (b) rammer.advance(budgetMs);
      return target.done && rammer.done;
    },
    get done() {
      return target.done && rammer.done;
    },
    progress() {
      return Math.min(target.progress(), rammer.progress());
    },
    track() {
      return target.track();
    },
    rammerTrack() {
      return rammer.track();
    },
    readyT() {
      const t = lastT(target.track());
      const ready = rammer.done ? t : Math.min(t, lastT(rammer.track()));
      // Nothing computed yet: the start (playback's own rule).
      return Number.isFinite(ready) ? ready : 0;
    },
  };
}
