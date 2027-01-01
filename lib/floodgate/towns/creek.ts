import type { TownPlan } from "../types";

export const CREEK_TOWN: TownPlan = {
  at: { x: 27, z: 20, r: 17 },
  road: { x: 63, z: 24 },
  goals: {
    mill: {
      brings: "Flour again. The bakery opens.",
      things: [{ kind: "bakery", x: 41, z: 19, yaw: -1, size: 1.2 }],
    },
    fountain: {
      brings: "A square to sit in. Market day.",
      things: [
        { kind: "stall", x: 34.5, z: 23.5, yaw: -1, size: 1.2 },
        { kind: "stall", x: 31.5, z: 3, yaw: -0.3, size: 1.2 },
      ],
    },
    pond: {
      brings: "Fish. And a shop to sell them in.",
      things: [
        { kind: "shop", x: -28, z: 7.5, yaw: 1, size: 1.2 },
        { kind: "picnic", x: -30.5, z: 20, yaw: 1 },
      ],
    },
    pumpkins: {
      brings: "Pumpkins for everybody.",
      things: [
        { kind: "greenhouse", x: 55.5, z: 3, yaw: -1, size: 1.2 },
        { kind: "stall", x: 42, z: -4, yaw: -0.6, size: 1.1 },
      ],
    },
    sawmill: {
      brings: "Planks. Two new houses.",
      things: [
        { kind: "house", x: 46, z: 15, yaw: -1, size: 1.15 },
        { kind: "house", x: 52, z: 17, yaw: -1, size: 1.15 },
      ],
    },
  },
  finds: [
    {
      brings: "Something to show. The museum opens.",
      things: [{ kind: "museum", x: 50, z: 26, yaw: -1, size: 1.2 }],
    },
    {
      brings: "People come just to see it.",
      things: [
        { kind: "picnic", x: 44.5, z: 29.5, yaw: -1 },
        { kind: "lamppost", x: 44.5, z: 23.5 },
      ],
    },
    {
      brings: "The museum needs a bigger door.",
      things: [
        { kind: "stall", x: 47.5, z: 20, yaw: -1, size: 1.1 },
        { kind: "lamppost", x: 50, z: 30.5 },
      ],
    },
  ],
  ranks: [
    {
      brings: "The lamps are lit again.",
      things: [
        { kind: "lamppost", x: 30, z: 17 },
        { kind: "lamppost", x: 30, z: 7.5 },
        { kind: "lamppost", x: 33, z: 33.5 },
        { kind: "lamppost", x: 15.5, z: 30 },
        { kind: "washing", x: 38, z: 28, yaw: -1 },
        { kind: "washing", x: 34, z: 38.5, yaw: -1 },
      ],
    },
    {
      brings: "Enough children for a school.",
      things: [{ kind: "school", x: 58, z: 28, yaw: -1, size: 1.15 }],
    },
    {
      brings: "A clock. Now they can be late.",
      things: [{ kind: "clocktower", x: 42, z: 25, yaw: -1, size: 1.15 }],
    },
    {
      brings: "They've built a big wheel.",
      things: [
        { kind: "bigwheel", x: 53, z: 34.5, yaw: -1, size: 1.2 },
        { kind: "lamppost", x: 48, z: 33 },
      ],
    },
    {
      brings: "Not one empty bed in town.",
      things: [
        { kind: "balloon", x: 46.5, z: 39.5, yaw: -1, size: 1.2 },
        { kind: "house", x: 58, z: 20, yaw: -1, size: 1.15 },
        { kind: "lamppost", x: 55, z: 22 },
        { kind: "lamppost", x: 40, z: 31 },
      ],
    },
  ],
  wishes: [
    {
      id: "creek-duck",
      ask: "The pond would like a duck.",
      thanks: "The duck has settled in.",
      after: "pond",
      wants: {
        kind: "toy",
        toy: "duck",
        at: { x: -38.5, z: 11, r: 5 },
        isAfloat: true,
      },
      things: [{ kind: "picnic", x: -34, z: 18, yaw: 1 }],
    },
    {
      id: "creek-swim",
      ask: "Dig us a swimming hole.",
      thanks: "Everybody in.",
      wants: { kind: "fill", at: { x: -14, z: 46, r: 3.5 }, need: 0.9 },
      things: [
        { kind: "slide", x: -20, z: 44, yaw: 1, size: 1.1 },
        { kind: "picnic", x: -19.5, z: 49, yaw: 1 },
      ],
    },
    {
      id: "creek-kite",
      ask: "Pile up a hill, for kites.",
      thanks: "There's always wind up there.",
      wants: { kind: "hill", at: { x: 36, z: 45, r: 4 }, need: 2.5 },
      things: [{ kind: "kite", x: 35.5, z: 44.5, yaw: -1, size: 1.2 }],
    },
    {
      id: "creek-moat",
      ask: "The windmill wants a moat. All the way round.",
      thanks: "Nobody will steal the windmill now.",
      wants: {
        kind: "ring",
        at: { x: 19, z: 18.5, r: 6 },
        inner: 3.5,
        need: 0.2,
      },
      things: [
        { kind: "picnic", x: 27.5, z: 18, yaw: -0.2 },
        { kind: "lamppost", x: 12, z: 18 },
      ],
    },
    {
      id: "creek-piano",
      ask: "Drop a piano on the green. Gently.",
      thanks: "It still plays. Mostly.",
      wants: { kind: "toy", toy: "piano", at: { x: 24, z: 20, r: 3 } },
      things: [{ kind: "bandstand", x: 41, z: 36, yaw: -1, size: 1.15 }],
    },
    {
      id: "creek-dry",
      ask: "Let a big flood go by. Keep our feet dry.",
      thanks: "Dry socks. They've put up a statue.",
      wants: { kind: "dry", at: { x: 25, z: 31, r: 9 } },
      things: [{ kind: "statue", x: 30.5, z: 25, yaw: -0.9, size: 1.1 }],
    },
  ],
};
