/** One way to grant each wish, with a few plain swipes. */
import type { Gate } from "../types";
import type { Line, Player } from "./player";

type Trick = (p: Player) => void;

const heap = (x: number, z: number): Trick => {
  const line: Line = [
    [x - 3, z - 1.5],
    [x + 3, z - 1.5],
    [x + 3, z + 1.5],
    [x - 3, z + 1.5],
    [x - 3, z],
    [x + 3, z],
  ];
  return (p) => {
    for (let i = 0; i < 4; i++) p.stroke("pile", line, 20);
  };
};
const pit = (p: Player, x: number, z: number, times = 3) => {
  for (let i = 0; i < times; i++)
    p.stroke(
      "dig",
      [
        [x - 2, z - 1.5],
        [x + 2, z - 1.5],
        [x + 2, z + 1.5],
        [x - 2, z + 1.5],
      ],
      20
    );
};
/** A ring round the middle, and a ditch to it from the water. */
const moat =
  (
    x: number,
    z: number,
    r: number,
    from: readonly [number, number],
    gate: Gate
  ): Trick =>
  (p) => {
    const ring: Line = Array.from({ length: 17 }, (_, i) => [
      x + Math.cos((i * Math.PI) / 8) * r,
      z + Math.sin((i * Math.PI) / 8) * r,
    ]);
    const far = Math.hypot(from[0] - x, from[1] - z);
    const to = [
      x + ((from[0] - x) * r) / far,
      z + ((from[1] - z) * r) / far,
    ] as const;
    for (let i = 0; i < 2; i++)
      p.stroke("dig", ring, 20).stroke("dig", [from, to], 20);
    if (gate === 2) p.wait(25);
    p.pull(gate);
  };

/** A wall round the houses by the river, then the whole tank. */
const wall =
  (x: number, z: number, r: number, times: number): Trick =>
  (p) => {
    p.pull(0);
    const ring: Line = Array.from({ length: 25 }, (_, i) => [
      x + Math.cos((i * Math.PI) / 12) * r,
      z + Math.sin((i * Math.PI) / 12) * r,
    ]);
    for (let i = 0; i < times; i++) p.stroke("pile", ring, 25);
    p.wait(20).pull(2);
  };

export const PLAY: Readonly<Record<string, Trick>> = {
  "creek-duck": (p) => {
    for (let i = 0; i < 3; i++)
      p.stroke("pile", [
        [-3, -9],
        [4, -9.5],
        [11, -9],
      ]);
    p.pull(1).wait(60).toy("duck", -38.5, 11);
  },
  "creek-swim": (p) => {
    pit(p, -14, 46);
    p.stroke("dig", [
      [-14, 46],
      [-7, 45],
    ])
      .stroke("dig", [
        [-14, 46],
        [-7, 45],
      ])
      .pull(1);
  },
  "creek-kite": heap(36, 45),
  "creek-moat": moat(19, 18.5, 4.8, [10, 19], 1),
  "creek-piano": (p) => p.toy("piano", 24, 20),
  "creek-dry": wall(25, 31, 10, 4),
  "canyon-bath": (p) => p.pull(1).wait(20).toy("bathtub", 0.5, -17),
  "canyon-swim": (p) => {
    pit(p, 2, 52);
    for (let i = 0; i < 2; i++)
      p.stroke("dig", [
        [2, 52],
        [10, 51],
      ]);
    p.pull(1);
  },
  "canyon-kite": heap(25.5, 57.5),
  "canyon-piano": (p) => p.toy("piano", -7, 40),
  "canyon-moat": moat(21, 49, 4.3, [12, 49], 1),
  "canyon-dry": wall(-7, 40, 10.5, 4),
  "volcano-boat": (p) => p.pull(1).wait(20).toy("rowboat", -23.5, 13),
  "volcano-swim": (p) => {
    pit(p, -16, 17);
    for (let i = 0; i < 2; i++)
      p.stroke("dig", [
        [-16, 17],
        [-23, 15],
      ]);
    p.pull(1);
  },
  "volcano-kite": heap(-38, 25),
  "volcano-gnome": (p) => p.toy("gnome", -2, 22),
  "volcano-moat": moat(-0.4, 14, 4.3, [-18, 18.5], 1),
  "volcano-dry": wall(-3, 24, 12.5, 8),
  "beach-duck": (p) => {
    pit(p, -28.5, 3);
    p.pull(1).wait(20).pull(0).wait(12).toy("duck", -28.5, 3);
  },
  "beach-paddle": (p) => {
    pit(p, -8, 13);
    p.pull(1);
  },
  "beach-kite": heap(21, -14),
  "beach-piano": (p) => p.toy("piano", -1, 0),
  "beach-moat": moat(20, -5, 4.3, [11, -7], 2),
  "beach-dry": wall(1.5, -11.5, 10, 5),
};
