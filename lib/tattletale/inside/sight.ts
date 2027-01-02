import { wrap } from "./place";
import { bodyOf, isClear, partsOf, type Turned } from "./solid";
import type { Gaze, KindId, Pose, Room, Thing } from "./types";

/** What can be seen from there, and how much of it. */

/**
 * Half of what one sees, across and up and down, in radians. The picture
 * through a seeker's eyes is never narrower than this, so nothing is ever lit
 * that they can't see.
 */
export const HALF_WIDE = 0.6;
export const HALF_TALL = 0.5;

/** A few places on it: down the middle, and out to its sides. */
function dotsOf(room: Room, kind: KindId, pose: Pose) {
  const cos = Math.cos(pose.turn);
  const sin = Math.sin(pose.turn);
  const body = bodyOf(room, kind);
  const out: { x: number; y: number; z: number }[] = [];
  for (const k of [0, 0.5, 1]) {
    const [y0, y1, x0, x1, z0, z1] =
      body[Math.round(k * (body.length - 1))] ?? body[0];
    const y = pose.y + (k === 0 ? y0 * 0.4 + y1 * 0.6 : (y0 + y1) / 2);
    const mx = (x0 + x1) / 2;
    const mz = (z0 + z1) / 2;
    for (const [fx, fz] of [
      [0, 0],
      [-0.8, 0],
      [0.8, 0],
      [0, 0.8],
      [0, -0.8],
    ]) {
      const x = mx + (fx * (x1 - x0)) / 2;
      const z = mz + (fz * (z1 - z0)) / 2;
      out.push({
        x: pose.x + x * cos + z * sin,
        y,
        z: pose.z - x * sin + z * cos,
      });
    }
  }
  return out;
}

/** 0 to 1: how much of it is in the open from there, whichever way you face. */
export function shownFrom(
  room: Room,
  eye: { x: number; y: number; z: number },
  kind: KindId,
  pose: Pose,
  others: readonly Turned[] = []
): number {
  const dots = dotsOf(room, kind, pose);
  return dots.filter((d) => isClear(room, eye, d, others)).length / dots.length;
}

/** How far off the middle of what you see, in radians: across, and up. */
export function offGaze(
  eye: Gaze,
  at: { x: number; y: number; z: number }
): { across: number; up: number; gap: number } {
  const dx = at.x - eye.x;
  const dz = at.z - eye.z;
  const gap = Math.hypot(dx, dz);
  return {
    across: wrap(Math.atan2(dx, dz) - eye.turn),
    up: Math.atan2(at.y - eye.y, gap) - eye.tilt,
    gap,
  };
}

export const middleOf = (room: Room, t: { kind: KindId; pose: Pose }) => {
  const b = bodyOf(room, t.kind);
  return { ...t.pose, y: t.pose.y + b[b.length - 1][1] / 2 };
};

/** Every thing in front of those eyes that nothing hides. */
export function inSight(
  room: Room,
  things: readonly Thing[],
  eye: Gaze
): { thing: Thing; shown: number; across: number; up: number; gap: number }[] {
  const out = [];
  const near = things
    .map((thing) => ({ thing, ...offGaze(eye, middleOf(room, thing)) }))
    .filter(
      (n) => Math.abs(n.across) < HALF_WIDE && Math.abs(n.up) < HALF_TALL
    );
  for (const n of near) {
    // Only what is about as near, and about that way, could be before it.
    const others = near.flatMap((o) =>
      o === n ||
      o.gap > n.gap + 0.5 ||
      (o.gap > 1 && Math.abs(o.across - n.across) > 1 / o.gap)
        ? []
        : partsOf(room, o.thing.kind, o.thing.pose)
    );
    const shown = shownFrom(room, eye, n.thing.kind, n.thing.pose, others);
    if (shown > 0.1) out.push({ ...n, shown });
  }
  return out;
}
