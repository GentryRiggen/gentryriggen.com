/** Hot Rock Island's six, easiest first. Every one has one idea in it. */
import { dam, lake } from "../lay";
import { N, worldOf } from "../grid";
import { STUFF, type Dare, type Field, type Mustnt } from "../types";
import type { Stop } from "../valleys/shaping";
import { gully, lavaIn, lavaTo } from "./hot";

/** The crater and the hollow full, as if the gate had been open a while. */
function running(field: Field): void {
  lavaTo(field, 3, -26, 8, 20.2);
  lavaIn(
    field,
    [
      [9, -20],
      [14, -16],
      [18.5, -11],
      [22, -6],
    ],
    2.4,
    1
  );
  lavaTo(field, 23, -4, 6, 9);
}

/** A bank along the stream, so that a flood leaves the village alone. */
const dryVillage = (field: Field): void =>
  dam(
    field,
    [
      [-19, 9],
      [-18.5, 16],
      [-20, 23],
    ],
    6.6,
    { wide: 1.4, of: "stone" }
  );

/** Somebody's old lava has nearly filled the water before the light. */
function roadHalfDone(field: Field): void {
  running(field);
  dryVillage(field);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const far = Math.hypot(worldOf(i) - 38, worldOf(j) - 31);
      const at = j * N + i;
      const top = -1 - Math.max(0, far - 6) * 0.8;
      if (field.ground[at] >= top) continue;
      field.ground[at] = top;
      field.stuff[at] = STUFF.basalt;
      field.hard[at] = 1;
    }
}

/** Out of the hollow and down to the village: lower than the way to the sea. */
const TO_THE_HUTS: readonly Stop[] = [
  [22, -4, 8, 3, 3],
  [15, 1, 7.2, 2, 2.6],
  [10, 8, 6, 2, 2.6],
  [6, 14, 4.6, 2, 3],
  [2, 20, 3.4, 2.4, 3],
];
/** The chute with its plug gone. */
const DOWN_THE_CHUTE: readonly Stop[] = [
  [-2, -24, 18.8, 2.2, 2],
  [-9, -19, 17, 2.2, 3],
];
const HUTS: Mustnt = {
  kind: "wet",
  of: "lava",
  at: { x: 2.6, z: 20.6, r: 3 },
  name: "huts",
};
/** Where it does no harm: on its way to the sea. */
const AWAY = {
  kind: "fill",
  of: "lava",
  at: { x: 37, z: -5, r: 2 },
  need: 0.4,
} as const;

const toTheHuts = (field: Field): void => {
  gully(field, TO_THE_HUTS);
  running(field);
  lavaIn(
    field,
    [
      [20, -3],
      [16, 0],
    ],
    2,
    1
  );
};

export const VOLCANO_DARES: readonly Dare[] = [
  {
    // One wall across the gully, and it goes the old way to the sea.
    id: "volcano-1",
    valley: "volcano",
    name: "Mind the huts",
    ask: "Lava's coming to the village. Turn it away.",
    land: toTheHuts,
    tools: ["pile", "stone"],
    gate: 1,
    isGateFixed: true,
    wants: [AWAY],
    mustnt: [HUTS],
    par: 1,
    look: { x: 14, z: 4, near: 0.55 },
  },
  {
    // The stream is right there.
    id: "volcano-2",
    valley: "volcano",
    name: "Put it out",
    ask: "The fountain's full of lava. Fetch some water.",
    land: (field) => lavaTo(field, -8, 14, 5, 6.3),
    tools: ["dig"],
    gate: 1,
    wants: [{ kind: "goal", id: "fountain" }],
    par: 1,
    look: { x: -14, z: 12, near: 0.45 },
  },
  {
    // The plug holds the lava back; the stream makes a stair of it.
    id: "volcano-3",
    valley: "volcano",
    name: "Mend the steps",
    ask: "Lava makes good steps. Let some out.",
    land: (field) => {
      running(field);
      dryVillage(field);
    },
    tools: ["boom"],
    gate: 2,
    wants: [{ kind: "goal", id: "steps" }],
    par: 1,
    look: { x: -14, z: -14, near: 0.55 },
  },
  {
    // No spade: stop the way it goes, and it takes the other one.
    id: "volcano-4",
    valley: "volcano",
    name: "Road to the light",
    ask: "Light the lamp. You'll want a road.",
    land: roadHalfDone,
    tools: ["pile", "stone"],
    gate: 2,
    wants: [{ kind: "goal", id: "lamp" }],
    par: 1,
    look: { x: 24, z: 10, near: 0.58 },
  },
  {
    // Let the lake go: the lava turns to stone where they meet.
    id: "volcano-5",
    valley: "volcano",
    name: "Cold shower",
    ask: "Save the bridge. You've got a lake.",
    land: (field) => {
      running(field);
      gully(field, DOWN_THE_CHUTE);
      lavaIn(
        field,
        [
          [-3, -23],
          [-9, -19],
          [-15, -13],
          [-21, -7],
        ],
        2,
        1
      );
      dam(
        field,
        [
          [-37, -18],
          [-28, -18],
        ],
        17,
        { wide: 4 }
      );
      lake(field, -31, -27, 14);
    },
    tools: ["dig"],
    gate: 1,
    isGateFixed: true,
    wants: [
      { kind: "goal", id: "steps" },
      { kind: "goal", id: "pond" },
    ],
    mustnt: [
      {
        kind: "wet",
        of: "lava",
        at: { x: -26, z: 24, r: 2.6 },
        name: "bridge",
      },
    ],
    par: 1,
    look: { x: -27, z: 2, near: 0.6 },
  },
  {
    // One blast, one cut.
    id: "volcano-6",
    valley: "volcano",
    name: "Two jobs",
    ask: "Light the lamp and mend the steps.",
    land: roadHalfDone,
    tools: ["dig", "boom"],
    gate: 2,
    wants: [
      { kind: "goal", id: "lamp" },
      { kind: "goal", id: "steps" },
    ],
    par: 2,
    look: { x: 8, z: 0, near: 0.8 },
  },
];
