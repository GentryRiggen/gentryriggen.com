/** Red Canyon's six, easiest first. Every one has one idea in it. */
import { dam, lake } from "../lay";
import type { Dare } from "../types";

export const CANYON_DARES: readonly Dare[] = [
  {
    // A spade is no use here. A blast is, and a sweep after it.
    id: "canyon-1",
    valley: "canyon",
    name: "Knock knock",
    ask: "Rocks in the road. Wake the mine.",
    tools: ["dig", "boom"],
    gate: 1,
    wants: [{ kind: "goal", id: "mine" }],
    par: 2,
    look: { x: 22, z: -8, near: 0.5 },
  },
  {
    // Four stones like the corners of a house: he is in the middle.
    id: "canyon-2",
    valley: "canyon",
    name: "Room service",
    ask: "Someone sleeps down there. Dig in the right place.",
    tools: ["dig"],
    gate: 0,
    isGateFixed: true,
    wants: [{ kind: "find", id: "pharaoh" }],
    par: 1,
    look: { x: -21, z: 33, near: 0.42 },
  },
  {
    // Cut the bank and the river, duck and all, turns into town.
    id: "canyon-3",
    valley: "canyon",
    name: "Duck in town",
    ask: "The duck has shopping to do. Bring it to town.",
    land: (field) => {
      dam(
        field,
        [
          [6, 33],
          [16, 33],
        ],
        5.4,
        { of: "stone" }
      );
      // The town has walled itself in.
      dam(
        field,
        [
          [1, 19],
          [3.5, 29],
          [6, 33],
        ],
        6.8,
        { wide: 1.6 }
      );
    },
    things: [{ kind: "duck", x: 5, z: 17, yaw: 2.6, tag: "duck" }],
    tools: ["dig"],
    gate: 0,
    wants: [{ kind: "carry", tag: "duck", to: { x: -6, z: 40, r: 6 } }],
    par: 1,
    look: { x: 2, z: 32, near: 0.5 },
  },
  {
    // The harbor is lower than its rim, and the town is part of the rim.
    id: "canyon-4",
    valley: "canyon",
    name: "Dry feet",
    ask: "Fill the harbor. Keep the town dry.",
    land: (field) =>
      dam(
        field,
        [
          [-12, 56],
          [30, 54],
        ],
        6,
        { of: "stone" }
      ),
    things: [
      { kind: "rowboat", x: 14, z: 45, yaw: 0.4 },
      { kind: "rowboat", x: 11, z: 49, yaw: 1.2 },
    ],
    tools: ["pile"],
    gate: 0,
    wants: [{ kind: "fill", at: { x: 12.5, z: 46, r: 3 }, need: 2.2 }],
    mustnt: [{ kind: "wet", at: { x: -6, z: 40, r: 6 }, name: "town" }],
    par: 1,
    look: { x: 4, z: 42, near: 0.5 },
  },
  {
    // A blast throws what stands beside it.
    id: "canyon-5",
    valley: "canyon",
    name: "Piano practice",
    ask: "Get the piano into the pool. Gently, if you can.",
    things: [{ kind: "piano", x: -13.5, z: -20, yaw: 1.2, tag: "piano" }],
    tools: ["boom"],
    gate: 1,
    wants: [{ kind: "carry", tag: "piano", to: { x: 0, z: -18, r: 5.5 } }],
    par: 1,
    look: { x: -6, z: -18, near: 0.45 },
  },
  {
    // Up, and it runs out on both sides.
    id: "canyon-6",
    valley: "canyon",
    name: "Two for one",
    ask: "Wake the shelf and the mine. No digging.",
    land: (field) => {
      dam(
        field,
        [
          [-1, 4],
          [11, 4],
        ],
        11.3,
        { wide: 3 }
      );
      lake(field, 2, -10, 11);
    },
    tools: ["pile", "stone"],
    gate: 1,
    wants: [
      { kind: "goal", id: "shelf" },
      { kind: "goal", id: "mine" },
    ],
    par: 1,
    look: { x: 2, z: -6, near: 0.65 },
  },
];
