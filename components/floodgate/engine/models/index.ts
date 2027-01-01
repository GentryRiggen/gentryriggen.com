import type { BufferGeometry } from "three";
import { KINDS } from "@/lib/floodgate/things";
import type { FindId, Goal, ThingId } from "@/lib/floodgate/types";
import { mammoth, trex, whale } from "./bones";
import { ALIVE, type Alive } from "./alive";
import * as buildings from "./buildings";
import * as finds from "./finds";
import { buildGate, type GateModel } from "./gate";
import { GOALS, type GoalModel } from "./goals";
import * as grown from "./nature";
import * as town from "./town";
import * as toys from "./toys";

/**
 * Everything that stands, floats or lies buried, made once and kept. All of it
 * wears its colours on its corners, so one material draws the lot. Fronts face
 * +z and long things lie along x when nothing is turned.
 */
export type { Alive, GateModel, GoalModel };

const { HUB, SAILS, SAIL_TOP, ...built } = buildings;
const {
  WHEEL,
  WHEEL_TOP,
  WHEEL_HUB,
  WHEEL_R,
  CABIN,
  CABINS,
  KITE,
  KITE_TOP,
  KITE_AT,
  BALLOON,
  BALLOON_TOP,
  ...towns
} = town;
const THINGS: Record<ThingId, () => BufferGeometry> = {
  ...built,
  ...grown,
  ...toys,
  ...towns,
};
/** These are as long as the water rules say; the rest are as tall. */
const LONG: ReadonlySet<ThingId> = new Set([
  "bridge",
  "fence",
  "jetty",
  "rowboat",
  "canoe",
  "log",
  "sandcastle",
  "castle",
  "bathtub",
]);
const FINDS: Record<FindId, () => BufferGeometry> = {
  trex,
  mammoth,
  whale,
  ...finds,
};

const kept = new Map<string, unknown>();
function once<T>(key: string, build: () => T): T {
  if (!kept.has(key)) kept.set(key, build());
  return kept.get(key) as T;
}

function sized(kind: ThingId): BufferGeometry {
  const g = THINGS[kind]();
  const { r, h } = KINDS[kind];
  const b = g.boundingBox!;
  const k = LONG.has(kind)
    ? r / Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z)
    : h / b.max.y;
  g.scale(k, k, k);
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/** Its foot at y = 0, though walls go on a little below it. */
export const thing = (kind: ThingId): BufferGeometry =>
  once(kind, () => sized(kind));
/** Its middle at the origin, about 1 from there to its sides. */
export const find = (id: FindId): BufferGeometry =>
  once(`find:${id}`, FINDS[id]);
export const goal = (drawn: Goal["drawn"]): GoalModel =>
  once(`goal:${drawn}`, GOALS[drawn]);
/** What comes to it once it is awake. */
export const alive = (drawn: Goal["drawn"]): Alive =>
  once(`alive:${drawn}`, ALIVE[drawn]);
/** What moves on a thing that stands still, and where it is hung: as big as
 *  the thing is drawn. */
export interface Part {
  readonly g: BufferGeometry;
  readonly at: readonly [number, number, number];
}
const part = (
  key: string,
  kind: ThingId,
  top: number,
  build: () => BufferGeometry,
  at: readonly [number, number, number]
): Part =>
  once(key, () => {
    const k = KINDS[kind].h / top;
    return { g: build().scale(k, k, k), at: [at[0] * k, at[1] * k, at[2] * k] };
  });
export const sails = () => part("sails", "windmill", SAIL_TOP, SAILS, HUB);
export const wheel = () =>
  part("wheel", "bigwheel", WHEEL_TOP, WHEEL, WHEEL_HUB);
export const CABIN_COUNT = CABINS;
/** Hangs from the rim: `r` from the hub, `n` of them. */
export const cabin = () => ({
  ...part("cabin", "bigwheel", WHEEL_TOP, CABIN, WHEEL_HUB),
  r: (WHEEL_R * KINDS.bigwheel.h) / WHEEL_TOP,
  n: CABINS,
});
export const kiteUp = () => part("kiteUp", "kite", KITE_TOP, KITE, KITE_AT);
export const balloonUp = () =>
  part("balloonUp", "balloon", BALLOON_TOP, BALLOON, [0, 0, 0]);
export const gate = (): GateModel => once("gate", buildGate);
