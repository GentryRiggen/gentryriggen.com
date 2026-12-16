import type { ShipSpec } from "../ships/types";
import { floorAt } from "../sim/seabed";
import { shipToEarth } from "../walk/slope";
import type { DiveStop, WreckLie } from "./lie";
import type { SubSolid } from "./sub";
import type { DiveSight, V3 } from "./types";

/**
 * A site's other sights (`DiveSite.sights`): big things the real place has
 * on its floor, drawn round her wreck for the sub to visit. They are the
 * place's, not hers: never finds, never counted or saved. Where each one
 * stands by her is ours. Pure; earth frame, as lie.ts.
 */

/** A sight as it stands by this wreck. */
export interface PlacedSight {
  sight: DiveSight;
  /** The middle of its foot on the floor (a buoy's: where it floats). */
  pos: V3;
  /** The way it points (rad about z, from earth x). */
  yaw: number;
  /** A buoy's line: the spot on her deck it is tied to. */
  tiedTo?: V3;
}

/** How near the sub must be (m, from its middle) to be told what it is. */
export const SIGHT_RANGE_M = 11;
/** …and how squarely it must look at it (cosine: within 40°). */
const SIGHT_COS = Math.cos((40 * Math.PI) / 180);
/** Going to one, the sub stops this far from its nearest side (m)… */
const STOP_OFF_M = 5;
/** …or this share of its length, so all of it is in the window. */
const STOP_OFF_SHARE = 0.75;

/** Her stem (ship x) and the way she points on the floor. */
function heading(lie: WreckLie, spec: ShipSpec) {
  const part = lie.parts[lie.parts.length - 1];
  if (!part) return null;
  const stemX = spec.stations[spec.stations.length - 1].x;
  const deck = shipToEarth(part.pose, [stemX, 0, spec.sheerZ(stemX)]);
  return { part, stemX, deck, yaw: part.pose.yaw };
}

/** Every sight of the site by this wreck, on the floor beside her. */
export function placeSights(
  sights: readonly DiveSight[] | undefined,
  lie: WreckLie,
  spec: ShipSpec
): PlacedSight[] {
  if (!sights || sights.length === 0) return [];
  const her = heading(lie, spec);
  if (!her) return [];
  const c = Math.cos(her.yaw);
  const s = Math.sin(her.yaw);
  const out: PlacedSight[] = [];
  for (const sight of sights) {
    if (sight.look === "buoy") {
      // Over her, and only over the ship it marks.
      if (sight.marks !== spec.id) continue;
      const x = her.stemX + sight.ahead;
      const tiedTo = shipToEarth(her.part.pose, [x, 0, spec.sheerZ(x)]);
      if (!(tiedTo[2] < -1)) continue;
      const pos: V3 = [
        tiedTo[0] - s * sight.side,
        tiedTo[1] + c * sight.side,
        0,
      ];
      out.push({ sight, pos, yaw: her.yaw + sight.turn, tiedTo });
      continue;
    }
    const side = sight.side + Math.sign(sight.side) * (spec.beam / 2);
    const x = her.deck[0] + c * sight.ahead - s * side;
    const y = her.deck[1] + s * sight.ahead + c * side;
    out.push({
      sight,
      pos: [x, y, floorAt(spec, x, y)],
      yaw: her.yaw + sight.turn,
    });
  }
  return out;
}

/** The middle of a sight, to look at (earth). */
export function sightMiddle(p: PlacedSight): V3 {
  return [p.pos[0], p.pos[1], p.pos[2] + p.sight.high / 2];
}

/** What the sub bumps into: each sight's box (a buoy is out of reach). */
export function sightSolids(placed: readonly PlacedSight[]): SubSolid[] {
  return placed
    .filter((p) => p.sight.look !== "buoy")
    .map((p) => ({
      x: p.pos[0],
      y: p.pos[1],
      z0: p.pos[2],
      z1: p.pos[2] + p.sight.high,
      halfLong: p.sight.long / 2,
      halfWide: p.sight.wide / 2,
      cos: Math.cos(p.yaw),
      sin: Math.sin(p.yaw),
    }));
}

/** The sight the sub is by and looking at (the nearest), or null. */
export function sightInView(
  eye: V3,
  yaw: number,
  pitch: number,
  placed: readonly PlacedSight[],
  visibilityM: number
): PlacedSight | null {
  const range = Math.min(SIGHT_RANGE_M, visibilityM);
  const cp = Math.cos(pitch);
  let best: PlacedSight | null = null;
  let bestD = Infinity;
  for (let i = 0; i < placed.length; i += 1) {
    const p = placed[i];
    const dx = p.pos[0] - eye[0];
    const dy = p.pos[1] - eye[1];
    const dz = p.pos[2] + p.sight.high / 2 - eye[2];
    const d = Math.hypot(dx, dy, dz);
    if (d > range || d >= bestD) continue;
    const along =
      dx * cp * Math.cos(yaw) + dy * cp * Math.sin(yaw) + dz * Math.sin(pitch);
    if (d > 1e-6 && along / d < SIGHT_COS) continue;
    best = p;
    bestD = d;
  }
  return best;
}

/**
 * Where the sub goes to see a sight: off the broad side away from her
 * wreck (its middle `her`), facing it, so she is behind it.
 */
export function sightStop(p: PlacedSight, her: V3): DiveStop {
  const nx = -Math.sin(p.yaw);
  const ny = Math.cos(p.yaw);
  const k = (her[0] - p.pos[0]) * nx + (her[1] - p.pos[1]) * ny >= 0 ? -1 : 1;
  const off =
    p.sight.wide / 2 + Math.max(STOP_OFF_M, p.sight.long * STOP_OFF_SHARE);
  const at = sightMiddle(p);
  const to: V3 = [
    p.pos[0] + nx * k * off,
    p.pos[1] + ny * k * off,
    Math.min(-2.5, p.pos[2] + Math.max(2.2, p.sight.high * 0.8)),
  ];
  return {
    to,
    yaw: Math.atan2(at[1] - to[1], at[0] - to[0]),
    pitch: Math.atan2(at[2] - to[2], off),
  };
}
