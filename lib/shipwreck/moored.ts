import type { ShipSpec } from "./ships/types";
import type { SimRunner } from "./sim/run";
import type { SimTrack } from "./sim/track";

/**
 * A ship moored at a pier (the fire at Pier 88: a story with hoses) stays
 * beside it on screen. The sim lets every floating ship drift slowly to
 * port (`DRIFT_MPS`, 2 cm/s: about 870 m over the Normandie's twelve hours)
 * and surge a little; at the pier that would carry her out into the
 * Hudson, away from the pier, the fireboats and the hoses' arcs. Her
 * mooring lines are not modelled (R3), so the playback holds her earth x
 * and y where she started, every part by the same offset (a part's place
 * against the others is kept). Her z, list, trim and water are the sim's,
 * untouched: on a flat floor where she lies along the slip changes nothing
 * the physics sees. A look only, until the sim moors her itself.
 */
export function isMooredAtPier(spec: Pick<ShipSpec, "hoses">): boolean {
  return !!spec.hoses && spec.hoses.length > 0;
}

/** Holds each new frame's bodies at the first frame's earth x, y. */
export function holdAtPier(track: SimTrack, from: number): number {
  const frames = track.frames;
  if (frames.length === 0) return 0;
  const first = frames[0].bodies[0];
  for (let i = from; i < frames.length; i += 1) {
    const bodies = frames[i].bodies;
    if (bodies.length === 0) continue;
    const dx = bodies[0].x - first.x;
    const dy = bodies[0].y - first.y;
    if (dx === 0 && dy === 0) continue;
    for (const b of bodies) {
      b.x -= dx;
      b.y -= dy;
    }
  }
  return frames.length;
}

/** `inner`, its track held at the pier (`holdAtPier`) as it grows. */
export function mooredRunner(inner: SimRunner): SimRunner {
  let held = 0;
  let last: SimTrack | null = null;
  return {
    advance: (budgetMs) => inner.advance(budgetMs),
    get done() {
      return inner.done;
    },
    progress: () => inner.progress(),
    track() {
      const t = inner.track();
      // A new run's track starts again from its first frame.
      if (t !== last && last !== null && t.frames !== last.frames) held = 0;
      last = t;
      held = holdAtPier(t, held);
      return t;
    },
  };
}
