import {
  isComing,
  isSwelling,
  type Quiet,
  type Touch,
  wobbleAt,
} from "./quiet";
import { next, type Rng } from "./rng";
import type { Command, Round } from "./types";

/** One finger, as quick and as sure as somebody is. */
export interface Finger {
  /** Seconds from seeing it to doing it. */
  lag: number;
  /** How often it doesn't see something at all, 0 to 1. */
  misses: number;
}

/** Someone of eight or so, someone of six, and a grown-up at their best. */
export const QUICK: Finger = { lag: 0.22, misses: 0.03 };
export const SURE: Finger = { lag: 0.34, misses: 0.08 };
export const SMALL: Finger = { lag: 0.5, misses: 0.16 };
/** Never touches it. */
export const NONE: Finger = { lag: 99, misses: 1 };

/** What this finger does in that game, just now. */
export function fingerOn(
  f: Finger,
  rng: Rng
): (q: Quiet) => Omit<Touch, "caught"> & { caught: number | null } {
  let game: Quiet | null = null;
  let blind: boolean[] = [];
  return (q) => {
    if (q !== game) {
      game = q;
      blind = Array.from({ length: 12 }, () => next(rng) < f.misses);
    }
    const seen = q.t - f.lag;
    const out: Touch = { isDown: false, lean: 0, caught: null };
    if (seen < 0) return out;
    if (q.id === "breathe") {
      const turn = q.turns.filter((t) => t <= seen).length;
      // What it didn't see, it goes on as it was.
      out.isDown = blind[turn] ? turn % 2 === 0 : isSwelling(q, seen);
    } else if (q.id === "balance") {
      const far = blind[Math.floor(seen)] ? 0 : 1;
      // An eye runs ahead of what moves smoothly, half of the way.
      const ahead = wobbleAt(q, q.t - f.lag / 2);
      out.lean = Math.max(-1, Math.min(1, -ahead * far));
    } else if (q.id === "titters") {
      const i = q.all.findIndex(
        (b, n) => !b.went && !blind[n] && seen >= b.at && q.t < b.at + b.life
      );
      out.caught = i < 0 ? null : i;
    } else out.isDown = !blind[0] && isComing(q, seen);
    return out;
  };
}

/** The same as commands, for a round. */
export function quietly(f: Finger): (r: Round, rng: Rng) => Command[] {
  let hand: ReturnType<typeof fingerOn> | null = null;
  return (r, rng) => {
    const q = r.kid.quiet;
    if (!q) return r.kid.touch.isDown ? [{ do: "hold", isOn: false }] : [];
    hand = hand ?? fingerOn(f, rng);
    const { isDown, lean, caught } = hand(q);
    const out: Command[] = [];
    if (isDown !== r.kid.touch.isDown) out.push({ do: "hold", isOn: isDown });
    if (lean !== r.kid.touch.lean) out.push({ do: "lean", to: lean });
    if (caught !== null) out.push({ do: "catch", i: caught });
    return out;
  };
}
