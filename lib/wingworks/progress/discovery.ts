// Discovery stars: a first landing on each other island, and a first
// flyby of each landmark. Pure: the caller keeps the found list.
import { add, qRotate } from "../math";
import type { FlightEvent, FlightState } from "../sim/flight";
import type { Landmark, World } from "../world/world";
import type { JobId } from "../jobs/jobs";
import { LANDMARK_TOP } from "../world/landmarkSizes";

export type DiscoveryId =
  | "land-palm"
  | "land-orchard"
  | "land-ridge"
  | "lighthouse"
  | "wreck"
  | "windmill"
  | "waterfall";

export const DISCOVERY_IDS: readonly DiscoveryId[] = [
  "land-palm",
  "land-orchard",
  "land-ridge",
  "lighthouse",
  "wreck",
  "windmill",
  "waterfall",
];

/** Found: the plane's centre of mass this close (m, along the ground)... */
export const FIND_RADIUS = 160;
/** ...and less than this far (m) above the landmark's top. */
export const FIND_ABOVE = 150;

/** How tall each landmark stands over its base, m, as it is drawn. */
const TOP: Partial<Record<Landmark["kind"], number>> = LANDMARK_TOP;

const FLYBYS = ["lighthouse", "wreck", "windmill", "waterfall"] as const;

const LANDINGS: Record<string, DiscoveryId> = {
  palm: "land-palm",
  orchard: "land-orchard",
  ridge: "land-ridge",
};

/** What this step newly finds (never what `have` already holds). */
export function discoveriesFrom(
  events: FlightEvent[],
  s: FlightState,
  world: World,
  have: ReadonlySet<DiscoveryId>
): DiscoveryId[] {
  const out: DiscoveryId[] = [];
  const add1 = (id: DiscoveryId) => {
    if (!have.has(id) && !out.includes(id)) out.push(id);
  };
  for (const e of events) {
    if (e.type !== "landed" || e.where !== "runway") continue;
    const port = world.airports.find((a) => a.runway === e.runway);
    const id = port ? LANDINGS[port.id] : undefined;
    if (id) add1(id);
  }
  if (s.phase === "flying") {
    const c = add(s.pos, qRotate(s.rot, s.mp.com));
    for (const l of world.landmarks) {
      const id = (FLYBYS as readonly string[]).includes(l.kind)
        ? (l.kind as DiscoveryId)
        : null;
      if (!id) continue;
      const top = l.pos.y + (TOP[l.kind] ?? 0) * l.scale;
      if (c.y - top >= FIND_ABOVE) continue;
      if (Math.hypot(c.x - l.pos.x, c.z - l.pos.z) <= FIND_RADIUS) add1(id);
    }
  }
  return out;
}

/** Job stars plus discoveries: what opens parts. */
export function totalStars(
  jobStars: Partial<Record<JobId, number>>,
  found: readonly DiscoveryId[]
): number {
  let n = new Set(found).size;
  for (const v of Object.values(jobStars)) n += v ?? 0;
  return n;
}
