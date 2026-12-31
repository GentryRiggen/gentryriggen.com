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
import * as toys from "./toys";

/**
 * Everything that stands, floats or lies buried, made once and kept. All of it
 * wears its colours on its corners, so one material draws the lot. Fronts face
 * +z and long things lie along x when nothing is turned.
 */
export type { Alive, GateModel, GoalModel };

const { HUB, SAILS, SAIL_TOP, ...built } = buildings;
const THINGS: Record<ThingId, () => BufferGeometry> = {
  ...built,
  ...grown,
  ...toys,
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
/** The windmill's sails, and where they turn, as big as the mill is drawn. */
export const sails = () =>
  once("sails", () => {
    const k = KINDS.windmill.h / SAIL_TOP;
    const g = SAILS().scale(k, k, k);
    return { g, at: HUB.map((n) => n * k) as [number, number, number] };
  });
export const gate = (): GateModel => once("gate", buildGate);
