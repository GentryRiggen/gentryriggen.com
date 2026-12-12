import { Quaternion, Vector3 } from "three";
import { swungOutY } from "../model/titanicRecipe";
import type { BoatControls } from "../model/shipModel";

/**
 * A night's lifeboats lowered plumb from a listing ship (the Andrea
 * Doria's, spec R10; README "The Andrea Doria's night"). The night's
 * boats otherwise go straight down her side in her own frame
 * (`BoatControls.lower`), which on a ship lying over 20° and more would
 * take a low-side boat into her hull. Here, as the afternoon's boats
 * (`afternoonEffects.ts`, `hangBoats`), each swings out under its davit
 * heads and hangs from its falls plumb (earth-down), level with the sea
 * and turned with her heading, then goes down the falls to the sea: on her
 * low side the falls hang clear of her, the boats well out from her side.
 * The boat that is never lowered stays in its chocks (her high side's
 * eight, which could not be swung out). No allocation (scratch below).
 */

/** Her davit heads over the boat deck (m), as the afternoon's. */
export const PLUMB_HEAD_OVER_DECK_M = 4.0;

/** A boat on the sea a little under the surface (its keel), as the night's. */
const AFLOAT_Y = -0.35;

const head = new Vector3();
const stowed = new Vector3();
const down = new Vector3();
const world = new Vector3();
const fwd = new Vector3();
const qPart = new Quaternion();
const qInv = new Quaternion();
const qLevel = new Quaternion();
const q = new Quaternion();
const UP = new Vector3(0, 1, 0);
const IDENTITY = new Quaternion();

/**
 * Boat `i` swung out `swing` (0 in its chocks, 1 under its davit heads,
 * eased) and lowered `lower` (0 at the heads, 1 on the sea) of the way down
 * its falls, plumb from wherever its part now lies. Call after the part's
 * world matrix is up to date.
 */
export function hangPlumb(
  boats: BoatControls,
  i: number,
  swing: number,
  lower: number
): void {
  const info = boats.info(i);
  const holder = boats.holderOf(i);
  holder.getWorldQuaternion(qPart);
  qInv.copy(qPart).invert();
  // Earth-down and her heading, in the part's own three.js axes.
  down.set(0, -1, 0).applyQuaternion(qInv);
  fwd.set(1, 0, 0).applyQuaternion(qPart);
  const yaw = Math.atan2(-fwd.z, fwd.x);
  const headZ = info.deckZ + PLUMB_HEAD_OVER_DECK_M;
  head.set(info.x, headZ, -swungOutY(info));
  // Hanging under the heads, then down the falls to the sea.
  let fall = headZ - info.z;
  if (lower > 0) {
    world
      .copy(head)
      .addScaledVector(down, fall)
      .applyMatrix4(holder.matrixWorld);
    fall += Math.max(0, world.y - AFLOAT_Y) * Math.min(1, lower);
  }
  world.copy(head).addScaledVector(down, fall);
  // Swinging out from its chocks (eased).
  const u = Math.min(1, Math.max(0, swing));
  const e = u * u * (3 - 2 * u);
  stowed.set(info.x, info.z, -info.y);
  world.lerp(stowed, 1 - e);
  // Level with the sea once swung out; as stowed before.
  qLevel.setFromAxisAngle(UP, yaw);
  q.copy(qInv).multiply(qLevel);
  q.slerp(IDENTITY, 1 - e);
  boats.hang(i, world, q);
}

/**
 * Where a boat lowered plumb touches the sea (three.js x and z): under its
 * davit heads, from her pose at that moment (`toThree`: ship frame to
 * three.js world, as `shipToThree`).
 */
export function plumbLaunchXZ(
  info: Parameters<typeof swungOutY>[0] & {
    x: number;
    deckZ: number;
  },
  toThree: (p: [number, number, number]) => [number, number, number]
): [number, number] {
  const w = toThree([
    info.x,
    swungOutY(info),
    info.deckZ + PLUMB_HEAD_OVER_DECK_M,
  ]);
  return [w[0], w[2]];
}
