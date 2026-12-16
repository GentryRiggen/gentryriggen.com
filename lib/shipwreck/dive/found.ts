import type { V3 } from "./types";

/**
 * Finding things (ruling R21) and the sonar (R22). Pure. A find is found
 * once it has been within range (12 m, never more than the water's
 * visibility) and inside the searchlight's cone (20° of the look) for half
 * a second. Earth frame; yaw about z from earth x, pitch + up.
 */

/** The farthest a find is found from (m). */
export const FIND_RANGE_M = 12;
/** The searchlight cone's half angle (degrees). */
export const BEAM_HALF_ANGLE_DEG = 20;
/** How long a find must stay in the beam (s). */
export const FIND_HOLD_S = 0.5;

const COS_BEAM = Math.cos((BEAM_HALF_ANGLE_DEG * Math.PI) / 180);

/** The range finds are found from in this water (m): 12, or less in murk. */
export function findRange(visibilityM: number): number {
  if (!Number.isFinite(visibilityM)) return FIND_RANGE_M;
  return Math.max(0, Math.min(FIND_RANGE_M, visibilityM));
}

/** A find placed on this wreck (`findPosition`'s earth point). */
export interface FindTarget {
  id: string;
  pos: V3;
  /** Found only from in front of it: the way it faces (earth, unit). */
  faces?: V3;
}

/** Whether the eye is on the side of a find that it can be seen from. */
function isInFront(eye: V3, f: FindTarget): boolean {
  if (!f.faces) return true;
  return (
    (eye[0] - f.pos[0]) * f.faces[0] +
      (eye[1] - f.pos[1]) * f.faces[1] +
      (eye[2] - f.pos[2]) * f.faces[2] >
    0
  );
}

/** Whether p is within `range` of the eye and inside the beam's cone. */
export function inBeam(
  eye: V3,
  yaw: number,
  pitch: number,
  p: V3,
  range: number
): boolean {
  const dx = p[0] - eye[0];
  const dy = p[1] - eye[1];
  const dz = p[2] - eye[2];
  const d = Math.hypot(dx, dy, dz);
  if (!(d <= range)) return false;
  if (d < 1e-6) return true;
  const cp = Math.cos(pitch);
  const along =
    dx * cp * Math.cos(yaw) + dy * cp * Math.sin(yaw) + dz * Math.sin(pitch);
  return along / d >= COS_BEAM;
}

/** Which find the beam is holding, and for how long (mutable; one per dive). */
export interface FindTracker {
  id: string | null;
  heldS: number;
}

export function createFindTracker(): FindTracker {
  return { id: null, heldS: 0 };
}

/**
 * One frame of the finding rule: the beam holds the find it already held
 * while that stays in it, else the nearest unfound one in it. Returns the
 * id once it has been held FIND_HOLD_S (then lets go), else null. Leaving
 * the beam starts the count again; a found id is never returned.
 */
export function stepFinding(
  t: FindTracker,
  eye: V3,
  yaw: number,
  pitch: number,
  targets: readonly FindTarget[],
  found: ReadonlySet<string>,
  range: number,
  dt: number
): string | null {
  let keep = false;
  let nearest: string | null = null;
  let nearestD = Infinity;
  for (const f of targets) {
    if (found.has(f.id) || !inBeam(eye, yaw, pitch, f.pos, range)) continue;
    if (!isInFront(eye, f)) continue;
    if (f.id === t.id) keep = true;
    const d = Math.hypot(
      f.pos[0] - eye[0],
      f.pos[1] - eye[1],
      f.pos[2] - eye[2]
    );
    if (d < nearestD) {
      nearestD = d;
      nearest = f.id;
    }
  }
  if (!keep) {
    t.id = nearest;
    t.heldS = 0;
  }
  if (t.id === null) return null;
  t.heldS += Number.isFinite(dt) && dt > 0 ? dt : 0;
  if (t.heldS < FIND_HOLD_S - 1e-9) return null;
  const id = t.id;
  t.id = null;
  t.heldS = 0;
  return id;
}

/**
 * The sonar (R22): the nearest unfound find, how far it is and its earth
 * bearing (the yaw that faces it); null when everything is found.
 */
export function nearestUnfound(
  eye: V3,
  targets: readonly FindTarget[],
  found: ReadonlySet<string>
): { id: string; distanceM: number; bearing: number } | null {
  let best: FindTarget | null = null;
  let bestD = Infinity;
  for (const f of targets) {
    if (found.has(f.id)) continue;
    const d = Math.hypot(
      f.pos[0] - eye[0],
      f.pos[1] - eye[1],
      f.pos[2] - eye[2]
    );
    if (d < bestD) {
      bestD = d;
      best = f;
    }
  }
  if (!best) return null;
  return {
    id: best.id,
    distanceM: bestD,
    bearing: Math.atan2(best.pos[1] - eye[1], best.pos[0] - eye[0]),
  };
}
