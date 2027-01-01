import type { TownPlan } from "../types";

export const BEACH_TOWN: TownPlan = {
  at: { x: 2, z: -10, r: 8 },
  road: { x: 63, z: -12 },
  goals: {
    pond: {
      brings: "Shrimps. And a shop to sell them in.",
      things: [{ kind: "shop", x: -20, z: 3.5, yaw: 1, size: 1.2 }],
    },
    moat: {
      brings: "Everybody comes to see the castle.",
      things: [
        { kind: "stall", x: 21, z: 12, yaw: -1, size: 1.15 },
        { kind: "stall", x: 1, z: 7.5, yaw: 0.9, size: 1.15 },
      ],
    },
    mill: {
      brings: "Flour again. The bakery opens.",
      things: [{ kind: "bakery", x: 11, z: -3, yaw: -1, size: 1.25 }],
    },
    pool: {
      brings: "Crabs to look at. Two new houses.",
      things: [
        { kind: "house", x: 54, z: 7, yaw: -1, size: 1.35 },
        { kind: "house", x: 55, z: 15, yaw: -1, size: 1.35 },
      ],
    },
    field: {
      brings: "Salty carrots, under glass.",
      things: [{ kind: "greenhouse", x: -37.5, z: -13, yaw: 1, size: 1.15 }],
    },
  },
  finds: [
    {
      brings: "Something to show. The museum opens.",
      things: [{ kind: "museum", x: 40.5, z: -17, yaw: -1, size: 1.2 }],
    },
    {
      brings: "People come just to see it.",
      things: [
        { kind: "stall", x: 27, z: -10, yaw: -1, size: 1.15 },
        { kind: "picnic", x: 29.5, z: -6.5, yaw: -1 },
      ],
    },
    {
      brings: "The museum needs a bigger door.",
      things: [
        { kind: "picnic", x: 38, z: -11, yaw: -1 },
        { kind: "lamppost", x: 36, z: -17 },
      ],
    },
  ],
  ranks: [
    {
      brings: "The lamps are lit again.",
      things: [
        { kind: "lamppost", x: -3.5, z: -4 },
        { kind: "lamppost", x: 7.5, z: -5 },
        { kind: "lamppost", x: 13.5, z: -6 },
        { kind: "lamppost", x: 26.5, z: -13 },
        { kind: "washing", x: 13, z: -11, yaw: -1 },
        { kind: "washing", x: -11, z: -5.5, yaw: 1 },
      ],
    },
    {
      brings: "Enough children for a school.",
      things: [{ kind: "school", x: 48, z: -15, yaw: -1, size: 1.15 }],
    },
    {
      brings: "A clock. Now they can be late.",
      things: [{ kind: "clocktower", x: 12, z: -16.5, yaw: -1, size: 1.15 }],
    },
    {
      brings: "They've built a big wheel.",
      things: [
        { kind: "bigwheel", x: 52, z: -1, yaw: -1, size: 1.25 },
        { kind: "lamppost", x: 47.5, z: 1.5 },
      ],
    },
    {
      brings: "Not one empty bed by the sea.",
      things: [
        { kind: "balloon", x: 56, z: 23, yaw: -1, size: 1.2 },
        { kind: "lamppost", x: 52, z: 11 },
        { kind: "house", x: 47, z: 5.5, yaw: -1, size: 1.35 },
      ],
    },
  ],
  wishes: [
    {
      id: "beach-duck",
      ask: "The pond would like a duck.",
      thanks: "The duck has settled in.",
      after: "pond",
      wants: {
        kind: "toy",
        toy: "duck",
        at: { x: -28.5, z: 3, r: 4.5 },
        isAfloat: true,
      },
      things: [{ kind: "picnic", x: -21, z: -1.5, yaw: 1 }],
    },
    {
      id: "beach-paddle",
      ask: "Dig a paddling pool by the huts.",
      thanks: "Everybody in. Up to the knees.",
      wants: { kind: "fill", at: { x: -8, z: 13, r: 3.5 }, need: 0.6 },
      things: [
        { kind: "slide", x: -14, z: 11.5, yaw: 1 },
        { kind: "picnic", x: -2, z: 11, yaw: 0.9 },
      ],
    },
    {
      id: "beach-kite",
      ask: "Pile up a dune, for kites.",
      thanks: "There's always wind up there.",
      wants: { kind: "hill", at: { x: 21, z: -14, r: 4 }, need: 2.5 },
      things: [{ kind: "kite", x: 21, z: -13, yaw: -1, size: 1.2 }],
    },
    {
      id: "beach-piano",
      ask: "A piano on the sand. Why not.",
      thanks: "It still plays. Mostly.",
      wants: { kind: "toy", toy: "piano", at: { x: -1, z: 0, r: 3.5 } },
      things: [{ kind: "bandstand", x: -8, z: -1, yaw: 1, size: 1.1 }],
    },
    {
      id: "beach-moat",
      ask: "The tent wants a moat too.",
      thanks: "Proudest tent on the beach.",
      wants: {
        kind: "ring",
        at: { x: 20, z: -5, r: 5.5 },
        inner: 3,
        need: 0.2,
      },
      things: [
        { kind: "picnic", x: 27.5, z: -3, yaw: -1 },
        { kind: "lamppost", x: 14.5, z: -1 },
      ],
    },
    {
      id: "beach-dry",
      ask: "Let a big flood go by. Keep our feet dry.",
      thanks: "Dry socks. They've put up a statue.",
      wants: { kind: "dry", at: { x: 2, z: -10, r: 8 } },
      things: [{ kind: "statue", x: 4.5, z: -1, yaw: -0.9, size: 1.1 }],
    },
  ],
};
