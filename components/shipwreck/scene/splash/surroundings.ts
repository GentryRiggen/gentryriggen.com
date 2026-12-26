import type { SplashOptions } from "@/lib/shipwreck/people/splash";
import { wharfFaceY } from "@/lib/shipwreck/moored";
import {
  createRammerPose,
  rammerBowX,
  rammerPose,
  type RammerTarget,
} from "@/lib/shipwreck/ram/motion";
import { getShip } from "@/lib/shipwreck/ships";
import {
  storyIdOf,
  type Opening,
  type ShipSpec,
} from "@/lib/shipwreck/ships/types";
import { buildHull } from "@/lib/shipwreck/sim/geometry";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import { groundZ } from "../giglio";
import { rammerOfRun } from "../rammerTarget";

/**
 * What else is in the water round her, for the people in it: the ship that
 * struck her, the wharf she lies at, and the island's shore. Undefined for
 * the open sea.
 */
export function surroundingsOf(
  spec: ShipSpec,
  track: SimTrack,
  openings: readonly Opening[]
): SplashOptions["isBlocked"] {
  const checks: NonNullable<SplashOptions["isBlocked"]>[] = [];
  const target: RammerTarget = {
    x: 0,
    y: 0,
    heading: 0,
    speedMs: 0,
    halfBreadthM: 0,
  };
  const rammer = rammerOfRun(spec, buildHull(spec), openings, track, target);
  if (rammer) {
    const pose = createRammerPose();
    const own = rammer.kind === "hawke" ? null : getShip(rammer.kind);
    const half = (own?.beam ?? 19) / 2;
    const ahead = rammerBowX(rammer);
    const astern = own ? -own.stations[0].x : ahead;
    checks.push((x, y, t, margin) => {
      rammerPose(rammer, t, target, pose);
      const c = Math.cos(pose.heading);
      const s = Math.sin(pose.heading);
      const u = c * (x - pose.x) + s * (y - pose.y);
      const v = -s * (x - pose.x) + c * (y - pose.y);
      return (
        u < ahead + margin &&
        u > -astern - margin &&
        Math.abs(v) < half + margin
      );
    });
  }
  const face = wharfFaceY(spec);
  if (face !== null) {
    const b = track.frames[0].bodies[0];
    const c = Math.cos(b.yaw);
    const s = Math.sin(b.yaw);
    checks.push((x, y, _t, margin) => {
      const v = -s * (x - b.x) + c * (y - b.y);
      return face > 0 ? v > face - margin : v < face + margin;
    });
  }
  if (storyIdOf(spec) === "concordia")
    checks.push((x, y, _t, margin) => {
      const m = Math.max(2, margin);
      for (const [dx, dy] of [
        [0, 0],
        [m, 0],
        [-m, 0],
        [0, m],
        [0, -m],
      ])
        if (groundZ(x + dx, y + dy) > -0.8) return true;
      return false;
    });
  if (checks.length === 0) return undefined;
  return (x, y, t, margin) => checks.some((f) => f(x, y, t, margin));
}
