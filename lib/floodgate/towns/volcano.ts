import type { TownPlan } from "../types";

export const VOLCANO_TOWN: TownPlan = {
  at: { x: -2, z: 24, r: 11 },
  road: { x: 11, z: 36 },
  goals: {
    pond: {
      brings: "Fish. And a shop to sell them in.",
      things: [{ kind: "shop", x: -35.5, z: 31.5, yaw: 1 }],
    },
    fountain: {
      brings: "A square to sit in. Market day.",
      things: [
        { kind: "stall", x: -13.5, z: 39, yaw: 1, size: 0.95 },
        { kind: "stall", x: -17.5, z: 38.5, yaw: 1, size: 0.95 },
      ],
    },
    lamp: {
      brings: "Boats can find us. Two new houses.",
      things: [
        { kind: "house", x: 23.5, z: 32, yaw: -1, size: 1.3 },
        { kind: "house", x: 4, z: 33, yaw: -0.9, size: 1.3 },
      ],
    },
    steps: {
      brings: "A way up. The bakery opens.",
      things: [{ kind: "bakery", x: -8, z: 33, yaw: 0.9, size: 1.2 }],
    },
    field: {
      brings: "Ash grows good melons.",
      things: [{ kind: "greenhouse", x: -32.5, z: 10.5, yaw: 1, size: 1.1 }],
    },
  },
  finds: [
    {
      brings: "Something to show. The museum opens.",
      things: [{ kind: "museum", x: -44, z: -8, yaw: 0.9, size: 1.05 }],
    },
    {
      brings: "People come just to see it.",
      things: [
        { kind: "stall", x: -21, z: 36.5, yaw: 1 },
        { kind: "picnic", x: -19.5, z: 23.5, yaw: 1 },
      ],
    },
    {
      brings: "The museum needs a bigger door.",
      things: [
        { kind: "picnic", x: -34.5, z: 6, yaw: 1 },
        { kind: "lamppost", x: -32, z: 21 },
      ],
    },
  ],
  ranks: [
    {
      brings: "The lamps are lit again.",
      things: [
        { kind: "lamppost", x: -5.5, z: 22.5 },
        { kind: "lamppost", x: 0, z: 31 },
        { kind: "lamppost", x: -16, z: 31.5 },
        { kind: "lamppost", x: 25, z: 35.5 },
        { kind: "washing", x: -2.5, z: 34, yaw: 0.8 },
        { kind: "washing", x: -21, z: 31, yaw: 1 },
      ],
    },
    {
      brings: "Enough children for a school.",
      things: [{ kind: "school", x: 19, z: 14, yaw: -1 }],
    },
    {
      brings: "A clock. Now they can be late.",
      things: [{ kind: "clocktower", x: 8.5, z: 29, yaw: -1, size: 1.1 }],
    },
    {
      brings: "They've built a big wheel.",
      things: [
        { kind: "bigwheel", x: 21.5, z: 7, yaw: -0.9, size: 1.05 },
        { kind: "lamppost", x: 18, z: 10 },
      ],
    },
    {
      brings: "Not one empty bed on the island.",
      things: [
        { kind: "balloon", x: 28, z: 4.5, yaw: -1, size: 1.1 },
        { kind: "lamppost", x: 20, z: 33.5 },
        { kind: "lamppost", x: 5.5, z: 29.5 },
      ],
    },
  ],
  wishes: [
    {
      id: "volcano-boat",
      ask: "A rowboat for the pond, please.",
      thanks: "Round and round. They love it.",
      after: "pond",
      wants: {
        kind: "toy",
        toy: "rowboat",
        at: { x: -23.5, z: 13, r: 4.5 },
        isAfloat: true,
      },
      things: [{ kind: "picnic", x: -31, z: 17.5, yaw: 1 }],
    },
    {
      id: "volcano-swim",
      ask: "Dig us a swimming hole. Not too hot.",
      thanks: "Everybody in.",
      wants: { kind: "fill", at: { x: -16, z: 17, r: 3 }, need: 0.8 },
      things: [{ kind: "slide", x: -10.5, z: 19, yaw: 1 }],
    },
    {
      id: "volcano-kite",
      ask: "Pile up a hill, for kites.",
      thanks: "There's always wind up there.",
      wants: { kind: "hill", at: { x: -38, z: 25, r: 3.5 }, need: 2.5 },
      things: [{ kind: "kite", x: -38, z: 25, yaw: 1, size: 1.2 }],
    },
    {
      id: "volcano-gnome",
      ask: "The square needs a gnome. Everybody says so.",
      thanks: "He looks as if he's always been there.",
      wants: { kind: "toy", toy: "gnome", at: { x: -2, z: 22, r: 3 } },
      things: [
        { kind: "lamppost", x: -5, z: 24 },
        { kind: "picnic", x: 15, z: 10.5, yaw: -0.9 },
      ],
    },
    {
      id: "volcano-moat",
      ask: "Water all round the shed, in case of lava.",
      thanks: "Safest shed on the island.",
      wants: {
        kind: "ring",
        at: { x: -0.4, z: 14, r: 5.5 },
        inner: 3,
        need: 0.2,
      },
      things: [{ kind: "picnic", x: -14.5, z: 10, yaw: 0.7 }],
    },
    {
      id: "volcano-dry",
      ask: "Let a big flood go by. Keep our feet dry.",
      thanks: "Dry socks. They've put up a statue.",
      wants: { kind: "dry", at: { x: -2, z: 24, r: 11 } },
      things: [{ kind: "statue", x: -6, z: 20, yaw: 0.8, size: 1.1 }],
    },
  ],
};
