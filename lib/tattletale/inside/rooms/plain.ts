import type { Indoor } from "../sizes";
import type { Box, Ground, Pose, Room, Surface } from "../types";

/**
 * The living room and the hall, as plain as can be: boxes to play in while
 * the two real looks are made. They bring a room like this one and a drawing
 * of it, and nothing in the rules changes.
 */

const PI = Math.PI;
/** Facing +x, -x and -z. */
const RIGHT = PI / 2;
const LEFT = -PI / 2;
const BACK = PI;

const solids: Box[] = [];
const shelves: Surface[] = [];

const box = (
  id: string,
  [x0, x1]: readonly [number, number],
  [y0, y1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  more: Partial<Box> = {}
) => solids.push({ id, x0, x1, y0, y1, z0, z1, ...more });

const level = (
  id: string,
  ground: Ground,
  [x0, x1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  y: number,
  face?: number
) => shelves.push({ id, ground, x0, x1, z0, z1, y, face });

// The wall between the two rooms, with the doorway in it.
const W = 0.06;
box("wall-back", [-W, W], [0, 2.7], [0, 2], { isWall: true });
box("wall-front", [-W, W], [0, 2.7], [3.1, 5], { isWall: true });
box("wall-over", [-W, W], [2.1, 2.7], [2, 3.1], { isWall: true });

level("floor", "floor", [-3, 6], [0, 5], 0);

// A bookcase against the far wall.
const BOARDS = [0.06, 0.54, 1.02, 1.5];
box("case-left", [0.45, 0.48], [0, 1.99], [0, 0.34], { look: "oak" });
box("case-right", [2.02, 2.05], [0, 1.99], [0, 0.34], { look: "oak" });
box("case-back", [0.48, 2.02], [0, 1.99], [0, 0.02], { look: "back" });
box("case-top", [0.48, 2.02], [1.96, 1.99], [0.02, 0.34], { look: "oak" });
BOARDS.forEach((y, i) => {
  box(`case-${i}`, [0.48, 2.02], [i ? y - 0.03 : 0, y], [0.02, 0.34], {
    look: "oak",
  });
  level(`case-${i}`, "shelf", [0.48, 2.02], [0.02, 0.34], y, 0);
});

// A sideboard under the pictures.
box("sideboard", [2.75, 4.35], [0, 0.82], [0, 0.44], { look: "walnut" });
level("sideboard", "table", [2.75, 4.35], [0, 0.44], 0.82, 0);

// By the window, a small table.
box("side-top", [5.4, 5.94], [0.54, 0.58], [0.12, 0.66], { look: "oak" });
box("side-leg", [5.63, 5.71], [0, 0.54], [0.35, 0.43], { look: "oak" });
level("side", "table", [5.4, 5.94], [0.12, 0.66], 0.58, LEFT);

// The sofa has its back to you, with room to walk round behind it.
box("sofa-seat", [2.45, 4.35], [0.08, 0.44], [3.1, 3.72], { look: "sofa" });
box("sofa-back", [2.45, 4.35], [0.08, 0.9], [3.72, 3.94], { look: "sofa" });
box("sofa-left", [2.27, 2.45], [0.08, 0.66], [3.1, 3.94], { look: "sofa" });
box("sofa-right", [4.35, 4.53], [0.08, 0.66], [3.1, 3.94], { look: "sofa" });
level("sofa", "seat", [2.45, 4.35], [3.12, 3.72], 0.44, BACK);

// And a low table in front of it.
box("low-top", [2.85, 3.95], [0.38, 0.42], [1.95, 2.5], { look: "oak" });
for (const [i, x, z] of [
  [0, 2.9, 2],
  [1, 3.9, 2],
  [2, 2.9, 2.45],
  [3, 3.9, 2.45],
])
  box(`low-leg-${i}`, [x - 0.03, x + 0.03], [0, 0.38], [z - 0.03, z + 0.03], {
    look: "oak",
  });
level("low", "table", [2.85, 3.95], [1.95, 2.5], 0.42);

// An armchair by the window wall.
box("arm-seat", [5.02, 5.6], [0.08, 0.42], [1.5, 2.06], { look: "chair" });
box("arm-back", [5.6, 5.84], [0.08, 0.98], [1.34, 2.22], { look: "chair" });
box("arm-near", [5.02, 5.6], [0.08, 0.62], [2.06, 2.22], { look: "chair" });
box("arm-far", [5.02, 5.6], [0.08, 0.62], [1.34, 1.5], { look: "chair" });
level("armchair", "seat", [5.04, 5.6], [1.5, 2.06], 0.42, LEFT);

// The hall: a narrow table, and a bench to pull your boots on.
box("hall-top", [-2.2, -1.1], [0.74, 0.78], [0.02, 0.36], { look: "walnut" });
for (const [i, x] of [-2.16, -1.14].entries())
  box(`hall-leg-${i}`, [x - 0.03, x + 0.03], [0, 0.74], [0.04, 0.34], {
    look: "walnut",
  });
level("hall", "table", [-2.2, -1.1], [0.02, 0.36], 0.78, 0);
box("bench", [-2.98, -2.58], [0.38, 0.44], [3.35, 4.75], { look: "walnut" });
for (const [i, z] of [3.42, 4.68].entries())
  box(`bench-leg-${i}`, [-2.94, -2.62], [0, 0.38], [z - 0.03, z + 0.03], {
    look: "walnut",
  });
level("bench", "seat", [-2.98, -2.58], [3.35, 4.75], 0.44, RIGHT);

const at = (
  kind: Indoor,
  on: string,
  x: number,
  z: number,
  turn = 0
): { kind: Indoor; pose: Pose } => ({
  kind,
  pose: { x, z, y: shelves.find((s) => s.id === on)!.y, turn, on },
});

export const PLAIN: Room = {
  id: "plain",
  bounds: { x0: -3, x1: 6, y0: 0, y1: 2.7, z0: 0, z1: 5 },
  solids,
  shelves,
  things: [
    at("books", "case-0", 0.72, 0.17),
    at("wool", "case-0", 1.74, 0.215, 0.3),
    at("books", "case-1", 1.02, 0.17, 0.06),
    at("clock", "case-1", 1.8, 0.16),
    at("vase", "case-2", 0.66, 0.18),
    at("books", "case-2", 1.5, 0.16, -0.05),
    at("teddy", "case-0", 1.26, 0.15),
    at("duck", "case-3", 1.72, 0.2, 0.2),
    at("books", "case-3", 0.74, 0.16),
    at("teapot", "sideboard", 3.02, 0.23, 0.12),
    at("vase", "sideboard", 3.42, 0.2),
    at("gramophone", "sideboard", 4.08, 0.19),
    at("globe", "side", 5.68, 0.38, LEFT),
    at("teapot", "low", 3.12, 2.24, 2.6),
    at("cushion", "sofa", 2.74, 3.57, BACK),
    at("cushion", "sofa", 4.07, 3.57, BACK),
    at("teddy", "armchair", 5.44, 1.78, LEFT),
    at("lamp", "floor", 4.95, 3.55),
    at("plant", "floor", 0.3, 4.66),
    at("plant", "floor", 5.66, 4.6),
    at("chair", "floor", 2.38, 0.34),
    at("cello", "floor", 4.72, 0.24),
    at("stool", "floor", 5.14, 0.5),
    at("horse", "floor", 1.15, 4.42, 2.3),
    at("hatstand", "floor", -0.4, 0.34),
    at("umbrellas", "floor", -0.82, 0.24),
    at("boots", "floor", -2.72, 3.86, RIGHT),
    at("vase", "hall", -1.36, 0.19),
    at("clock", "hall", -1.72, 0.17),
    at("pumpkin", "floor", -2.72, 2.96),
    at("broom", "floor", -2.84, 0.5, RIGHT),
    at("plant", "floor", -0.36, 4.62),
  ],
  lights: [
    { x: 3.3, y: 2.3, z: 2.3, color: "#ffc98a", power: 34, isSpot: true },
    { x: 4.95, y: 1.34, z: 3.55, color: "#ffb56b", power: 3.2 },
    { x: -1.5, y: 2.2, z: 2.3, color: "#ffd3a0", power: 9 },
  ],
  stops: [
    { id: "door", x: 0.55, z: 2.55, looks: [1.1, 2.4, 0.5] },
    { id: "books", x: 1.5, z: 1.35, looks: [BACK, 2.3, -2.5] },
    { id: "sideboard", x: 3.5, z: 1.3, looks: [BACK, 2.3, -2.5] },
    { id: "window", x: 4.6, z: 1.2, looks: [1.9, 0.9, 2.7] },
    { id: "sofa", x: 4.75, z: 2.75, looks: [-1.9, -1, 0.5] },
    { id: "behind", x: 3.4, z: 4.5, looks: [LEFT, RIGHT, BACK] },
    { id: "corner", x: 1.5, z: 3.9, looks: [-0.7, RIGHT, BACK] },
    { id: "hall", x: -1.3, z: 2.4, looks: [BACK, -2.5, 2.6, -0.8, 0.5] },
    { id: "bench", x: -1.7, z: 3.9, looks: [LEFT, -0.6, 0.6] },
    { id: "coats", x: -1.3, z: 1.2, looks: [BACK, 2.3, -2.3] },
  ],
  spies: [
    { id: "door", x: 0.3, y: 1.45, z: 2.55 },
    { id: "middle", x: 3.7, y: 1.45, z: 1.55 },
    { id: "front", x: 3.4, y: 1.45, z: 4.7 },
    { id: "hall", x: -0.5, y: 1.45, z: 2.55 },
    { id: "hall-front", x: -1.5, y: 1.45, z: 4.5 },
  ],
  door: { x: -2.3, z: 2.5, turn: RIGHT },
  start: { x: 1.85, y: 0, z: 1.9, turn: 0, on: "floor" },
  model: "plain",
};
