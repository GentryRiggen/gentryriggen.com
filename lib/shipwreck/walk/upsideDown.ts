import type { ShipSpec } from "../ships/types";
import type { BodyPose } from "../sim/track";
import { deckZAt } from "../places";
import { shipToEarth } from "./slope";
import type { WalkerState } from "./step";
import {
  WALK_KNEE_DEPTH_M,
  type UpsideDownWalk,
  type V2,
  type WalkMap,
} from "./types";

/**
 * Walking a room upside down (1.28; README "Upside down"). She floats keel
 * up, so her up is the world's down. The walker is stood in her frame turned
 * over about her length (roll + 180°, y and z flipped): there the glass floor
 * at the dome's foot is an ordinary upright floor, and the walk rules (the
 * slope's drift, the walls, the water over the feet, the eyes along "up")
 * all work unchanged. Only the walker's own numbers live in the turned
 * frame; the scene draws her as she is, so the room's floor, tables and
 * chairs hang overhead for free.
 */

/** Her whole piece must have her keel this far out of the sea (m). */
const KEEL_OUT_M = 0.5;

/** The pose of her frame turned over: the walker's own pose. */
export function turnedPose(pose: BodyPose, out: BodyPose): BodyPose {
  out.part = pose.part;
  out.x = pose.x;
  out.y = pose.y;
  out.z = pose.z;
  out.pitch = pose.pitch;
  out.yaw = pose.yaw;
  out.roll = pose.roll + Math.PI;
  return out;
}

/** A walker's state between her frame and the turned one (it is its own inverse). */
export function turnState<T extends Pick<WalkerState, "y" | "yaw">>(w: T): T {
  return { ...w, y: -w.y, yaw: -w.yaw };
}

/**
 * How far she is from upright (degrees, 0..180) for a list that may have
 * rolled past a turn (the sim's roll is unwrapped: 288° is 72° over the
 * other way).
 */
export function heelFromUpright(listDeg: number): number {
  const d = ((listDeg % 360) + 360) % 360;
  return d > 180 ? 360 - d : d;
}

/** The glass floor's height in her frame (ship z, m). */
export function glassZ(
  ud: UpsideDownWalk,
  spec: Pick<ShipSpec, "decks" | "sheerZ">
): number {
  return deckZAt(ud.deck, ud.centre[0], spec) + ud.glassRaiseM;
}

/** The `area` a Places request carries to stand the walker in the turned room. */
export const upsideDownPlaceArea = (room: string): string =>
  `${room}:upside-down`;

const cache = new WeakMap<WalkMap, WalkMap>();

/**
 * The map the turned walker walks on: the one area, the glass floor (a
 * polygon, every edge a wall; the room's id so the scene draws that room),
 * its floor the glass plane seen from the turned frame (`-glassZ`).
 */
export function turnedMap(map: WalkMap, spec: ShipSpec): WalkMap | null {
  const ud = map.upsideDown;
  if (!ud) return null;
  const hit = cache.get(map);
  if (hit) return hit;
  const outline: V2[] = Array.from({ length: ud.sides }, (_, i) => {
    const a = (i * 2 * Math.PI) / ud.sides;
    return [
      ud.centre[0] + ud.radiusM * Math.cos(a),
      ud.radiusM * Math.sin(a),
    ] as V2;
  });
  const floor = deckZAt(ud.deck, ud.centre[0], spec);
  const out: WalkMap = {
    ship: map.ship,
    areas: [
      {
        id: ud.room,
        deck: ud.deck,
        raiseM: -glassZ(ud, spec) - floor,
        outline,
        wallEdges: outline.map((_, i) => i),
        kind: "capsized",
      },
    ],
    blockers: [],
    stairs: [],
    spawn: { area: ud.room, at: ud.start, yaw: ud.startYaw },
    eyesShipUp: true,
    heelFeel: true,
  };
  cache.set(map, out);
  return out;
}

/** Where the walker starts, in the turned frame. */
export function upsideDownStart(
  ud: UpsideDownWalk,
  part: WalkerState["part"] = "whole"
): WalkerState {
  return {
    part,
    area: ud.room,
    x: ud.start[0],
    y: ud.start[1],
    yaw: ud.startYaw,
  };
}

// --- The room's water (a ruling) ---------------------------------------------------

/**
 * How deep the water stands over the glass floor (m; negative: that far
 * under it) `t` shown seconds into the run: a ruling, not the sim's box fill
 * (her real night floods that box by 18 s). An air pocket stays trapped in
 * the ballroom and the sea creeps up through the dome's seals along
 * `waterRise` (straight lines between its points, from `settledAtS`; held at
 * its ends). The same whichever spots a What if smashes.
 */
export function waterOverGlassM(ud: UpsideDownWalk, t: number): number {
  const pts = ud.waterRise.points;
  const s = t - ud.waterRise.settledAtS;
  if (s <= pts[0].afterS) return pts[0].overGlassM;
  for (let i = 1; i < pts.length; i += 1) {
    if (s <= pts[i].afterS) {
      const a = pts[i - 1];
      const b = pts[i];
      const u = (s - a.afterS) / (b.afterS - a.afterS);
      return a.overGlassM + (b.overGlassM - a.overGlassM) * u;
    }
  }
  return pts[pts.length - 1].overGlassM;
}

/**
 * The water's surface radius (m) `overCrownM` up from the dome's crown:
 * across the bowl at that height, then the drum's (the dome's foot radius).
 * 0 when dry.
 */
export function waterRadiusM(ud: UpsideDownWalk, overCrownM: number): number {
  const { a, rise } = ud.dome;
  if (!(overCrownM > 0)) return 0;
  const k = Math.min(1, overCrownM / rise);
  return a * Math.sqrt(Math.max(0, 1 - (1 - k) * (1 - k)));
}

/**
 * The earth z of the room's water surface, flat in the sea's frame, at
 * shown time `t`. In the turned walker's `StepContext.waterZ`.
 */
export function roomWaterEarthZ(
  ud: UpsideDownWalk,
  spec: Pick<ShipSpec, "decks" | "sheerZ">,
  pose: BodyPose,
  t: number
): number {
  // Over the glass floor, along her own down (the world's up).
  const z = glassZ(ud, spec) - waterOverGlassM(ud, t);
  return shipToEarth(pose, [ud.centre[0], 0, z])[2];
}

/** The frame the gate reads (a `SimFrame`'s part). */
export interface GateFrame {
  t?: number;
  listDeg?: number;
  bodies: readonly BodyPose[];
}

/**
 * Whether she still holds the room up for a walker already in it: she
 * floats keel up (her angle from upright `opensAtHeelDeg` or more, her
 * keel out of the sea) and is unbroken. False for a map without the data.
 * The water ends a walk by itself (it reaches the waist).
 */
export function upsideDownHolds(
  map: WalkMap,
  frame: GateFrame,
  broken: boolean
): boolean {
  const ud = map.upsideDown;
  if (!ud || broken) return false;
  if (heelFromUpright(frame.listDeg ?? 0) < ud.opensAtHeelDeg) return false;
  const pose = frame.bodies.find((b) => b.part === "whole");
  return !!pose && pose.z >= KEEL_OUT_M;
}

/**
 * Whether the room can be stood in now: `upsideDownHolds`, and the ruled
 * water no deeper over the glass floor than a knee.
 */
export function upsideDownOpen(
  map: WalkMap,
  _spec: Pick<ShipSpec, "decks" | "sheerZ">,
  frame: GateFrame,
  broken: boolean
): boolean {
  const ud = map.upsideDown;
  if (!ud || !upsideDownHolds(map, frame, broken)) return false;
  return waterOverGlassM(ud, frame.t ?? 0) <= WALK_KNEE_DEPTH_M;
}
