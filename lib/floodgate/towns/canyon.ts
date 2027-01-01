import type { TownPlan } from "../types";

export const CANYON_TOWN: TownPlan = {
  at: { x: -7, z: 40, r: 9 },
  road: { x: -41, z: 63 },
  goals: {
    pool: {
      brings: "Shade, and a shop that sells hats.",
      things: [{ kind: "shop", x: -8.5, z: 51, yaw: 0.9, size: 1.15 }],
    },
    far: {
      brings: "Dates to sell. Market day.",
      things: [
        { kind: "stall", x: 6, z: 42.5, yaw: -1, size: 1.15 },
        { kind: "stall", x: 38, z: 36.5, yaw: -1, size: 1.1 },
      ],
    },
    shelf: {
      brings: "Water upstairs. Two new houses.",
      things: [
        { kind: "house", x: -15, z: 51, yaw: 1, size: 1.15 },
        { kind: "house", x: -12, z: 57, yaw: 0.9, size: 1.15 },
      ],
    },
    mine: {
      brings: "Miners are hungry. The bakery opens.",
      things: [{ kind: "bakery", x: -4.5, z: 56, yaw: -0.9, size: 1.15 }],
    },
    garden: {
      brings: "Tomatoes, under glass.",
      things: [{ kind: "greenhouse", x: -18.5, z: 57, yaw: 1, size: 1.1 }],
    },
  },
  finds: [
    {
      brings: "Something to show. The museum opens.",
      things: [{ kind: "museum", x: -37, z: 50, yaw: 1, size: 1.15 }],
    },
    {
      brings: "People come just to see it.",
      things: [
        { kind: "stall", x: -31, z: 47.5, yaw: 1, size: 1.1 },
        { kind: "picnic", x: -44.5, z: 35.5, yaw: 1 },
      ],
    },
    {
      brings: "The museum needs a bigger door.",
      things: [
        { kind: "picnic", x: -32.5, z: 54, yaw: 1 },
        { kind: "lamppost", x: -32.5, z: 50 },
      ],
    },
  ],
  ranks: [
    {
      brings: "The lamps are lit again.",
      things: [
        { kind: "lamppost", x: -3.5, z: 41 },
        { kind: "lamppost", x: -12, z: 48 },
        { kind: "lamppost", x: -5, z: 52 },
        { kind: "lamppost", x: 0, z: 41 },
        { kind: "washing", x: -18.5, z: 43.5, yaw: 1 },
        { kind: "washing", x: -23, z: 60, yaw: 1 },
        { kind: "tent", x: 21, z: 49, yaw: -1, size: 1.2 },
      ],
    },
    {
      brings: "Enough children for a school.",
      things: [{ kind: "school", x: -36, z: 58.5, yaw: 1, size: 1.1 }],
    },
    {
      brings: "A clock. Now they can be late.",
      things: [{ kind: "clocktower", x: -20.5, z: 52, yaw: 1, size: 1.15 }],
    },
    {
      brings: "They've built a big wheel.",
      things: [
        { kind: "bigwheel", x: -43.5, z: 55.5, yaw: 1, size: 1.2 },
        { kind: "lamppost", x: -38.5, z: 55 },
      ],
    },
    {
      brings: "Not one empty bed in town.",
      things: [
        { kind: "balloon", x: -29.5, z: 59.5, yaw: 1, size: 1.1 },
        { kind: "lamppost", x: -15, z: 55 },
        { kind: "house", x: -34.5, z: 43.5, yaw: 1, size: 1.15 },
      ],
    },
  ],
  wishes: [
    {
      id: "canyon-bath",
      ask: "A bathtub for the pool. Don't ask why.",
      thanks: "First bath since spring.",
      after: "pool",
      wants: {
        kind: "toy",
        toy: "bathtub",
        at: { x: 0.5, z: -17, r: 5 },
        isAfloat: true,
      },
      things: [{ kind: "picnic", x: 17.5, z: -12.5, yaw: -0.4 }],
    },
    {
      id: "canyon-swim",
      ask: "Dig us a swimming hole. It's hot.",
      thanks: "Everybody in.",
      wants: { kind: "fill", at: { x: 2, z: 52, r: 3.5 }, need: 0.9 },
      things: [{ kind: "slide", x: 1, z: 57.5, yaw: -1 }],
    },
    {
      id: "canyon-kite",
      ask: "Pile up a hill, for kites.",
      thanks: "There's always wind up there.",
      wants: { kind: "hill", at: { x: 25.5, z: 57.5, r: 4 }, need: 2.5 },
      things: [{ kind: "kite", x: 25.5, z: 57.5, yaw: -1, size: 1.2 }],
    },
    {
      id: "canyon-piano",
      ask: "It's too quiet. Drop us a piano.",
      thanks: "It still plays. Mostly.",
      wants: { kind: "toy", toy: "piano", at: { x: -7, z: 40, r: 3 } },
      things: [{ kind: "bandstand", x: -21, z: 37.5, yaw: 1, size: 1.1 }],
    },
    {
      id: "canyon-moat",
      ask: "Water all round the camp, please. Scorpions.",
      thanks: "The scorpions are furious.",
      wants: {
        kind: "ring",
        at: { x: 21, z: 49, r: 5.5 },
        inner: 3,
        need: 0.2,
      },
      things: [
        { kind: "picnic", x: 32, z: 43, yaw: -1 },
        { kind: "lamppost", x: 21, z: 42 },
      ],
    },
    {
      id: "canyon-dry",
      ask: "Let a big flood go by. Keep our feet dry.",
      thanks: "Dry socks. They've put up a statue.",
      wants: { kind: "dry", at: { x: -7, z: 40, r: 9 } },
      things: [{ kind: "statue", x: -5.5, z: 31.5, yaw: -0.2, size: 1.1 }],
    },
  ],
};
