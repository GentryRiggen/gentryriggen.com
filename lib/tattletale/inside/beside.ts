import { middleOf, offGaze, shownFrom } from "./sight";
import { partsOf, reachOf, tallOf } from "./solid";
import type { Gaze, Room, Thing } from "./types";
import { ARM, canStand, armTo, nearestTo, type Spot } from "./way";

/** Where somebody who seeks stands to look at something, and what they look at. */

/** As near as it is good to be. */
const NEAR = 0.95;
/** They stop so much short of where they were going, at the most. */
const SHORT = 0.15;
/** Room to stand beside something. */
const ELBOWS = 0.16;
/** So much of it has to show, or there is nothing to poke. */
const SHOWS = 0.45;

const gapOf = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);

/** Standing there would be standing in it: a lamp, or a chair. */
function isIn(room: Room, { kind, pose }: Thing, at: Spot): boolean {
  if (pose.y > 0.1 || tallOf(room, kind) < 0.5) return false;
  const { hx, hz } = reachOf(room, kind);
  return gapOf(pose, at) < Math.max(hx, hz) + ELBOWS;
}

/**
 * The nearest place to stand, in nothing: by that thing with a clear look at
 * it, or as near as can be to that bit of floor.
 */
export function standBy(
  room: Room,
  eye: Gaze,
  things: readonly Thing[],
  to: Thing | Spot
): Spot {
  const thing = "kind" in to ? to : null;
  const mid = "kind" in to ? middleOf(room, to) : to;
  const rest = things.filter((t) => t !== thing);
  const isFree = (at: Spot) => !rest.some((t) => isIn(room, t, at));
  const close = rest
    .filter((t) => gapOf(t.pose, mid) < NEAR * 1.6)
    .flatMap((t) => partsOf(room, t.kind, t.pose));
  const sees = (at: Spot) =>
    !thing ||
    shownFrom(room, { ...at, y: eye.y }, thing.kind, thing.pose, close) >=
      SHOWS;
  const here = { x: eye.x, z: eye.z };
  if (!thing && canStand(room, mid) && isFree(mid))
    return { x: mid.x, z: mid.z };
  if (thing && gapOf(mid, here) < ARM * 0.9 && isFree(here) && sees(here))
    return here;
  const all: { at: Spot; d: number }[] = [];
  const add = (at: Spot, more: number) => {
    if (canStand(room, at) && isFree(at))
      all.push({ at, d: gapOf(at, here) + more });
  };
  if (thing) {
    const { x, z } = nearestTo(room, thing.pose);
    add({ x, z }, 0);
  }
  for (let i = 0; i < 24; i += 1)
    for (const r of thing
      ? [NEAR * 0.7, NEAR, NEAR * 1.2, armTo(room, thing.pose) - SHORT]
      : [0.2, 0.45, 0.8]) {
      const a = (i / 24) * Math.PI * 2;
      add(
        { x: mid.x + Math.sin(a) * r, z: mid.z + Math.cos(a) * r },
        thing ? 0 : r * 3
      );
    }
  all.sort((a, b) => a.d - b.d);
  const best = all.find(({ at }) => sees(at)) ?? all[0];
  if (best) return best.at;
  // On the furniture, or the wall: as near to that as anybody gets.
  const { x, z } = nearestTo(room, mid);
  return { x, z };
}

/** How far off the middle of what they see it may be, in radians. */
const ASIDE = 0.34;

/**
 * What they look at, near enough to poke: whatever is nearest to the middle of
 * it all. Something tall is looked at all the way up.
 */
export function lookedAt(
  room: Room,
  eye: Gaze,
  things: readonly Thing[],
  lit: readonly number[] | null
): Thing | null {
  let best: Thing | null = null;
  let least = ASIDE;
  for (const t of things) {
    if (!lit?.includes(t.key)) continue;
    const mid = middleOf(room, t);
    const { across, gap } = offGaze(eye, mid);
    if (gap > armTo(room, t.pose)) continue;
    const half = tallOf(room, t.kind) * 0.4;
    const at = eye.y + gap * Math.tan(eye.tilt);
    const y = Math.max(mid.y - half, Math.min(mid.y + half, at));
    const { up } = offGaze(eye, { ...mid, y });
    const aside = Math.hypot(across, up * 0.8);
    if (aside >= least) continue;
    least = aside;
    best = t;
  }
  return best;
}
