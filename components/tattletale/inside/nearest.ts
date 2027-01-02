import { middleOf, offGaze, shownFrom } from "@/lib/tattletale/inside/sight";
import type { Gaze, Room, Thing } from "@/lib/tattletale/inside/types";

/** Seconds between two of your steps that are kept. */
const EVERY = 0.2;
/** You looked that way, more or less, and it was there to be seen. */
const ASIDE = 0.55;

/**
 * Where you went while you looked, so that afterwards it can be said how near
 * you came. Nobody knows who it was before that, and this doesn't either.
 */
export class Nearest {
  private readonly went: Gaze[] = [];
  private late = EVERY;

  go(eye: Gaze, dt: number): void {
    this.late += dt;
    if (this.late < EVERY) return;
    this.late = 0;
    this.went.push({ ...eye });
  }

  /** Your eyes when you were nearest with it in front of you, or null. */
  to(room: Room, thing: Thing): { eye: Gaze; gap: number } | null {
    const mid = middleOf(room, thing);
    let best: { eye: Gaze; gap: number } | null = null;
    for (const eye of this.went) {
      const { across, up, gap } = offGaze(eye, mid);
      if (Math.abs(across) > ASIDE || Math.abs(up) > 0.7) continue;
      if (best && gap >= best.gap) continue;
      if (shownFrom(room, eye, thing.kind, thing.pose) < 0.3) continue;
      best = { eye, gap };
    }
    return best;
  }
}
