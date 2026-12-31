/** Dry Creek's six, easiest first. Every one has one idea in it. */
import { dam, lake, trench, type Way } from "../lay";
import type { Dare, Field } from "../types";

/** Across the gorge, wall to wall. */
const GORGE: Way = [
  [-3, -9],
  [11, -9],
];

/** The bowl as a lake, up to `level`, behind an earth dam in the gorge. */
const lakeInTheBowl = (field: Field, level: number, top: number): void => {
  dam(field, GORGE, top, { wide: 2 });
  lake(field, 4, -18, level);
};

/** From the bend straight to the front edge: the way, how low and how wide. */
const OLD_BED: readonly (readonly [Way, number, number])[] = [
  [
    [
      [7, 32],
      [5, 42],
    ],
    3.2,
    3,
  ],
  [
    [
      [5, 42],
      [4, 52],
    ],
    2.6,
    3.5,
  ],
  [
    [
      [4, 52],
      [3, 66],
    ],
    1.6,
    4,
  ],
];

export const CREEK_DARES: readonly Dare[] = [
  {
    // The ditch is dug from both ends: join them.
    id: "creek-1",
    valley: "creek",
    name: "Mind the gap",
    ask: "Somebody stopped digging. Finish the ditch.",
    land: (field) =>
      trench(
        field,
        [
          [0, 7],
          [3.5, 7.8],
        ],
        6.1
      ),
    tools: ["dig"],
    gate: 1,
    wants: [{ kind: "goal", id: "fountain" }],
    par: 1,
    look: { x: 12, z: 10, near: 0.45 },
  },
  {
    // A lake, a dam, a duck. Blow the dam and it rides to the sea. The wave
    // goes straight on at the river's last bend, so an old bed takes it from
    // there: on the flat it would leave the duck behind.
    id: "creek-2",
    valley: "creek",
    name: "Duck and cover",
    ask: "Get the duck off the map.",
    land: (field) => {
      lakeInTheBowl(field, 13.3, 14.4);
      OLD_BED.forEach(([way, floor, wide]) =>
        trench(field, way, floor, { wide })
      );
    },
    things: [{ kind: "duck", x: 3, z: -17, yaw: 0.4, tag: "duck" }],
    tools: ["boom"],
    gate: 0,
    isGateFixed: true,
    wants: [{ kind: "carry", tag: "duck", to: "edge" }],
    mark: { x: -4, z: 61 },
    par: 1,
    look: { x: 3, z: -6, near: 0.6 },
  },
  {
    // Nothing but the lever: the tank has to fill first.
    id: "creek-3",
    valley: "creek",
    name: "Hands off",
    ask: "Break the dam. The gate is all you get.",
    land: (field) => dam(field, GORGE, 15.6, { wide: 4 }),
    tools: [],
    gate: 0,
    tank: 0.4,
    wants: [{ kind: "burst" }],
    mark: { x: 4, z: -9 },
    par: 0,
    look: { x: 3, z: -14, near: 0.6 },
  },
  {
    // The barn stands in the old channel: lead the water round it.
    id: "creek-4",
    valley: "creek",
    name: "Barn in the way",
    ask: "Fill the pond. Keep the barn dry.",
    land: (field) => lakeInTheBowl(field, 13.4, 15.4),
    things: [{ kind: "barn", x: -41, z: -1, yaw: 0.2, size: 1.1 }],
    tools: ["dig", "pile"],
    gate: 0,
    wants: [{ kind: "fill", at: { x: -38.5, z: 11, r: 4 }, need: 0.6 }],
    mustnt: [{ kind: "wet", at: { x: -41, z: -1, r: 2.6 }, name: "barn" }],
    par: 2,
    look: { x: -27, z: -3, near: 0.48 },
  },
  {
    // Over the rim: raise the lake and the tub goes out by the dip.
    id: "creek-5",
    valley: "creek",
    name: "Bath time",
    ask: "Float the bathtub down to the pond.",
    land: (field) => lakeInTheBowl(field, 13.1, 13.2),
    things: [{ kind: "bathtub", x: -23.5, z: -21, yaw: 0.7, tag: "tub" }],
    tools: ["pile", "stone"],
    gate: 1,
    isGateFixed: true,
    wants: [{ kind: "carry", tag: "tub", to: { x: -38.5, z: 11, r: 5 } }],
    par: 1,
    look: { x: -16, z: -8, near: 0.6 },
  },
  {
    // Stop the river at the bridge and it all goes through the lane.
    id: "creek-6",
    valley: "creek",
    name: "The big flush",
    ask: "Three outhouses, one river. Send them off.",
    things: [
      { kind: "outhouse", x: 14, z: 24.8, yaw: 0.3 },
      { kind: "outhouse", x: 17.2, z: 26, yaw: 0.1 },
      { kind: "outhouse", x: 20.4, z: 27.2, yaw: -0.1 },
    ],
    tools: ["pile", "stone"],
    gate: 1,
    wants: [{ kind: "afloat", of: "outhouse", n: 3 }],
    mark: { x: 17.2, z: 26 },
    par: 1,
    look: { x: 16, z: 28, near: 0.45 },
  },
];
