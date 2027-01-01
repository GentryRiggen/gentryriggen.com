import type { BufferGeometry } from "three";
import { KINDS } from "@/lib/floodgate/things";
import {
  FIND_IDS,
  THING_IDS,
  type Goal,
  type ThingId,
} from "@/lib/floodgate/types";
import {
  balloonUp,
  cabin,
  find,
  gate,
  goal,
  kiteUp,
  sails,
  thing,
  wheel,
  type Part,
} from "..";

const DRAWN: Record<Goal["drawn"], true> = {
  wheel: true,
  fountain: true,
  pond: true,
  field: true,
  oasis: true,
  moat: true,
  lamp: true,
  steps: true,
  rockpool: true,
};

/** These are as high as what moves on them. */
const MOVES: Partial<Record<ThingId, () => Part>> = {
  bigwheel: wheel,
  kite: kiteUp,
  balloon: balloonUp,
};
function topOf(kind: ThingId, still: number): number {
  const part = MOVES[kind]?.();
  if (!part) return still;
  part.g.computeBoundingBox();
  return Math.max(still, part.at[1] + part.g.boundingBox!.max.y);
}

/** One material draws them all: the same four lists, and only real numbers. */
function check(g: BufferGeometry): void {
  expect(Object.keys(g.attributes).sort()).toEqual([
    "color",
    "lit",
    "normal",
    "position",
  ]);
  for (const name of ["position", "normal", "color", "lit"])
    expect(g.getAttribute(name).array.every((x) => Number.isFinite(x))).toBe(
      true
    );
}

test.each(THING_IDS)("%s stands on the ground at its size", (kind) => {
  const g = thing(kind);
  check(g);
  const { min, max } = g.boundingBox!;
  const { r, h } = KINDS[kind];
  // Eaves, leaves and ropes may reach past what the water rules count.
  expect(Math.max(max.x, max.z, -min.x, -min.z) / r).toBeGreaterThan(0.6);
  expect(Math.max(max.x, max.z, -min.x, -min.z) / r).toBeLessThan(1.6);
  expect(topOf(kind, max.y) / h).toBeGreaterThan(0.7);
  expect(topOf(kind, max.y) / h).toBeLessThan(1.4);
  expect(min.y).toBeLessThan(0.1);
});

test.each(FIND_IDS)("%s lies round its middle", (id) => {
  const g = find(id);
  check(g);
  const { min, max } = g.boundingBox!;
  expect(Math.max(max.x, max.z)).toBeCloseTo(-Math.min(min.x, min.z), 1);
  expect(Math.max(max.x, max.z)).toBeLessThan(1.05);
  expect(max.y).toBeCloseTo(-min.y, 1);
});

test("what moves on a thing is whole", () => {
  for (const { g } of [sails(), wheel(), cabin(), kiteUp(), balloonUp()])
    check(g);
});

test("goals and the gate are whole", () => {
  for (const drawn of Object.keys(DRAWN) as Goal["drawn"][]) {
    const { still, moving } = goal(drawn);
    check(still);
    if (moving) check(moving);
  }
  check(gate().still);
  check(gate().door);
});
