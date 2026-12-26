import { rammerHitXFor } from "@/lib/shipwreck/ram/hit";
import {
  RAM_DEPTH_M,
  sideHalfBreadth,
  type RammerTarget,
} from "@/lib/shipwreck/ram/motion";
import type { RammerSpec } from "@/lib/shipwreck/ram/types";
import type { Opening, ShipSpec } from "@/lib/shipwreck/ships/types";
import { hullHalfBreadth, type HullModel } from "@/lib/shipwreck/sim/geometry";
import type { SimTrack } from "@/lib/shipwreck/sim/track";

/**
 * This run's rammer, with its own hit point (a What if's), and the ship she
 * struck at the blow, written into `target`: what `rammerPose` needs to say
 * where she is at any time.
 */
export function rammerOfRun(
  spec: ShipSpec,
  hull: HullModel,
  openings: readonly Opening[],
  track: SimTrack,
  target: RammerTarget
): RammerSpec | null {
  const { rammer } = spec;
  if (!rammer || track.frames.length === 0) return null;
  const rooms: string[] = [];
  for (const o of openings)
    if (!rooms.includes(o.compartmentId)) rooms.push(o.compartmentId);
  const hitX = rammerHitXFor(spec, rooms);
  const b = track.frames[0].bodies[0];
  target.x = b.x;
  target.y = b.y;
  target.heading = b.yaw;
  target.speedMs = spec.headway?.startMs ?? 0;
  // Her side at the ram's depth there (her keel is `b.z` under the sea).
  target.halfBreadthM = sideHalfBreadth(
    hullHalfBreadth(hull, hitX, -RAM_DEPTH_M - b.z)
  );
  return hitX === rammer.hitX ? rammer : { ...rammer, hitX };
}
