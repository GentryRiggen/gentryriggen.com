import * as THREE from "three";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { play, type Key, type Pose } from "../../matchup/wakePoses";
import { makeWalker, type Walker } from "../actor";
import type { Script, Set3D, Shot } from "../stage";

/** Who falls. */
export interface Cast {
  who: string;
  stage?: WalkerStageId;
  trophy?: string | null;
}

export type Scene = (set: Set3D, cast: Cast) => Script;

export const V = (x: number, y: number, z: number) =>
  new THREE.Vector3(x, y, z);

/** All of it, from a little to one side. */
export const FULL: Shot = {
  at: [0, 6.4, 0],
  tall: 17.5,
  wide: 12.4,
  yaw: 0.32,
  pitch: 0.07,
};

/** Braced, as it stood when the last blow landed. */
export const BRACED: Partial<Pose> = {
  crouch: 0.2,
  lean: 0.06,
  right: [0.1, 0.14, 0.5],
  left: [0.1, 0.14, 0.5],
};

/** The last blow lands: thrown back, then swaying. Ends at 0.6. */
export const HIT: readonly Key[] = [
  [0, BRACED],
  [
    0.12,
    {
      lean: -0.28,
      nod: -0.3,
      crouch: 0.3,
      roll: 0.08,
      right: [-0.5, 0.5, 0.6],
      left: [-0.3, 0.7, 0.7],
    },
    "snap",
  ],
  [
    0.6,
    {
      lean: 0.1,
      nod: 0.25,
      crouch: 0.35,
      right: [0.1, 0.12, 0.2],
      left: [0.1, 0.12, 0.2],
    },
  ],
];

export const act = (keys: readonly Key[], t: number): Pose => play(keys, t);

/** A Walker on the set, sparking from its last blow. */
export function enter(
  set: Set3D,
  cast: Cast,
  options: { yaw?: number; isBrittle?: boolean } = {}
): Walker {
  const walker = makeWalker({ ...cast, yaw: 0.12, ...options });
  set.scene.add(walker.root);
  set.keep(walker);
  return walker;
}

/** The last blow itself, on the chest. */
export function lastBlow(set: Set3D, walker: Walker): void {
  const at = walker.where(walker.parts.waist, 2.2);
  at.z += 2.4;
  set.fx.burst(at, { fire: 12, smoke: 6, spark: 30, size: 0.55 });
  set.shake(0.6);
}

/** Its lights failing: on, off, quicker and quicker, until `out`. */
export const flicker = (t: number, from: number, out: number): number =>
  t < from
    ? 1
    : t >= out
      ? 0.03
      : Math.sin((t - from) ** 2 * 60 + t * 23) > -0.2
        ? 1
        : 0.12;

/** A part hits the ground: dust, sparks and a knock. */
export const thud =
  (set: Set3D, size: number) =>
  (at: THREE.Vector3): void => {
    set.fx.burst(V(at.x, 0.2, at.z), {
      dust: Math.round(14 * size),
      spark: Math.round(10 * size),
      size: 0.5 * size,
      isFlat: true,
    });
    set.shake(0.5 * size);
  };
