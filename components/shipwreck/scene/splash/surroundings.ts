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
import { lakeScaleFor } from "@/lib/shipwreck/ships/quarry";
import { LEXINGTON_TIMES } from "@/lib/shipwreck/ships/lexington";
import {
  ALONGSIDE_GONE_S,
  ALONGSIDE_IN_S,
  ESCORT_LENGTH_M,
  ESCORTS,
} from "../coralMoments";
import { bankY } from "../arabia/riverMesh";
import { footprintOf, jumpPoolOf } from "../enduranceIce";
import { groundZ } from "../giglio";
import { SHORE_Z, VESTAL } from "../pearlMesh";
import { shoreNear } from "../quarryLayout";
import { rammerOfRun } from "../rammerTarget";

/** Whether a point is within `margin` of a box about the origin. */
function isInBox(
  x: number,
  z: number,
  halfX: number,
  halfZ: number,
  margin: number
): boolean {
  return Math.abs(x) < halfX + margin && Math.abs(z) < halfZ + margin;
}

/** The quarry's shore, grown to fit the ship in it (a look at it is slow, so
 *  each metre of the lake is worked out once). */
function quarryShore(spec: ShipSpec): NonNullable<SplashOptions["isBlocked"]> {
  const scale = lakeScaleFor(spec, getShip("winterhaven"));
  const known = new Map<number, number>();
  return (x, y, _t, margin) => {
    const i = Math.round(x / scale);
    const k = Math.round(-y / scale);
    const key = (i + 2000) * 4000 + k + 2000;
    let inland = known.get(key);
    if (inland === undefined) {
      inland = shoreNear(i, k).inland * scale;
      known.set(key, inland);
    }
    return inland > -margin - scale;
  };
}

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
  const story = storyIdOf(spec);
  // The Missouri's banks.
  if (story === "arabia") {
    const k = spec.lbp / getShip("arabia").lbp;
    checks.push(
      (x, y, _t, margin) =>
        y > (bankY(1, x / k) - 3) * k - margin ||
        y < (bankY(-1, x / k) + 3) * k + margin
    );
  }
  if (story === "winterhaven") checks.push(quarryShore(spec));
  if (story === "arizona") {
    // Ford Island's quay to starboard, her two mooring quays, and the
    // Vestal alongside to port.
    const quays = spec.beam / 2 + 13;
    const vestal = -(spec.beam / 2 + VESTAL.gap + VESTAL.beam / 2);
    checks.push((x, y, _t, margin) => {
      const z = -y;
      return (
        z > SHORE_Z - margin ||
        isInBox(x + 60, z - quays, 5, 5, margin) ||
        isInBox(x - 55, z - quays, 5, 5, margin) ||
        isInBox(
          x - (VESTAL.x0 + VESTAL.x1) / 2,
          z - vestal,
          (VESTAL.x1 - VESTAL.x0) / 2,
          VESTAL.beam / 2,
          margin
        )
      );
    });
  }
  const abandon = track.events.find((e) => e.kind === "boat-lowered")?.t;
  if (spec.airstrike && abandon !== undefined) {
    // The destroyers alongside, and their ways in and off again.
    const { frames } = track;
    const b = (frames.find((f) => f.t >= abandon) ?? frames[0]).bodies[0];
    const c = Math.cos(b.yaw);
    const s = Math.sin(b.yaw);
    const from = abandon - ALONGSIDE_IN_S;
    const to = LEXINGTON_TIMES.captainOff + ALONGSIDE_GONE_S;
    checks.push((x, y, t, margin) => {
      if (t < from || t > to) return false;
      const u = c * (x - b.x) + s * (y - b.y);
      const v = -s * (x - b.x) + c * (y - b.y);
      return ESCORTS.some(
        ({ kind, alongside }) =>
          alongside !== undefined &&
          v * alongside[1] > 0 &&
          Math.abs(v) > Math.abs(alongside[1]) - 8 - margin &&
          Math.abs(u - alongside[0]) < ESCORT_LENGTH_M[kind] / 2 + margin
      );
    });
  }
  if (story === "endurance") {
    // Open water only in the pool that opens for them, off her port side.
    const pool = jumpPoolOf(footprintOf(spec), spec.iceLetsGo === true);
    checks.push((x, y, _t, margin) => {
      const u = (x - pool.x) / (pool.a * 0.9 - margin);
      const v = (-y - pool.z) / (pool.b * 0.9 - margin);
      return u * u + v * v > 1;
    });
  }
  if (story === "concordia")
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
