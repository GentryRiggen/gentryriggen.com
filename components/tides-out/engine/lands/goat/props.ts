import { Color, ConeGeometry } from "three";
import { TURN } from "@/lib/tides-out/math";
import {
  ball,
  beam,
  blob,
  crisp,
  drum,
  hoop,
  lathe,
  limb,
  metal,
  noise,
  rock,
  GOLD,
  type Sculpt,
  type Tint,
} from "../../models/kit";
import { cord, fun, slab as flat, soft } from "../../toys/bits";
import { plainGnome, weld } from "../gear";
import type { LandModel } from "../types";
import { snowy, yetiBody } from "./animals";
import { pillar } from "./village";

/** What the levels on Goat Mountain are about. */

const SNOW = 0xf6faff;
const SHADE = 0xc6d9ee;
const PACKED = 0xe9f2ff;
const RED = 0xd8331f;
const COAL = 0x1e2026;
const ROCK = 0x5f6b7e;
const ICE = 0x8fd4f2;
const PALE = new Color(0xeefaff);

// --------------------------------------------------------------- snow joke

/** One across its middle, 1 in radius. Bits of hillside in it, to see it
 *  go round by. */
export const snowball = fun(
  (s) => {
    s.add(blob(5, 4, 0.13, 0.5), (c, x, y, z) => {
      const k = noise(x * 3.1 + 4, y * 3.1, z * 3.1);
      c.set(k > 0.56 ? SHADE : PACKED);
    });
    for (let i = 0; i < 15; i += 1) {
      const y = 1 - (2 * (i + 0.5)) / 15;
      const a = i * 2.4;
      const r = Math.sqrt(1 - y * y);
      s.within(
        [Math.cos(a) * r * 0.95, y * 0.95, Math.sin(a) * r * 0.95],
        [a, i, i * 2],
        () =>
          s.add(
            i % 3 ? new ConeGeometry(0.05, 0.3, 5) : rock(i, 1),
            i % 3 ? 0x1f5a41 : ROCK,
            [0, 0, 0],
            i % 3 ? 1 : 0.075
          )
      );
    }
  },
  { cell: 0.12, grain: 0, shade: [1, 1, 1] },
  true
);
export const snowman = fun(
  (s) => {
    s.add(blob(1, 3, 0.08), SNOW, [0, 1.9, 0], 2.3);
    s.add(blob(2, 3, 0.08), SNOW, [0, 5, 0], 1.65);
    s.add(blob(3, 3, 0.08), SNOW, [0, 7.4, 0], 1.25);
    s.add(new ConeGeometry(0.28, 1.7, 7), 0xf47a1a, [1.9, 7.4, 0], 1, [
      0,
      0,
      -Math.PI / 2,
    ]);
    for (const z of [-0.42, 0.42]) s.add(ball(6, 5), COAL, [1.1, 7.8, z], 0.19);
    // Not smiling, not frowning.
    s.add(soft(0.2, 0.14, 0.9, 0.05), COAL, [1.15, 6.9, 0]);
    for (const y of [5.6, 4.9, 4.2])
      s.add(ball(6, 5), COAL, [1.62, y, 0], 0.18);
    s.add(drum(1.75, 1.75, 0.22, 14), COAL, [0, 8.45, 0]);
    s.add(drum(1.05, 1.15, 1.7, 14), COAL, [0, 9.3, 0]);
    s.add(drum(1.13, 1.13, 0.4, 14), RED, [0, 8.8, 0]);
    for (const z of [-1, 1])
      s.add(
        limb(
          [
            [0, 5.4, z * 1.4],
            [0.3, 6, z * 3],
            [0.2, 7.2, z * 3.9],
          ],
          [0.16, 0.07],
          7,
          5
        ),
        0x5a3b28
      );
  },
  { cell: 0.7, grain: 0.04 }
);
export const iceblock = fun(
  (s) => {
    const ice: Tint = (c, x, y, z) => {
      const k = noise(x * 0.35, y * 0.2 + 3, z * 0.35);
      c.set(ICE).lerp(PALE, 0.75 * k ** 1.4 + 0.02 * y);
    };
    s.add(soft(5, 12, 11.2, 0.8), ice, [0, 5.6, 0]);
    s.add(soft(4.4, 8.4, 5.4, 0.7), ice, [0.2, 15.4, -2.8]);
    s.add(soft(4.4, 9.6, 5.4, 0.7), ice, [-0.1, 15.8, 2.8]);
    s.add(blob(2, 2), SNOW, [0, 20.3, 2.8], [2.5, 1, 2.9]);
    s.add(blob(4, 2), SNOW, [0, 19.4, -2.8], [2.5, 0.9, 2.9]);
  },
  { cell: 0.9, grain: 0.02 }
);

// ------------------------------------------------------------------ signs

const post = (s: Sculpt, y: number) => {
  s.add(drum(0.34, 0.3, y, 7), 0x7d5a3c, [-0.45, y / 2, 0]);
  s.add(blob(3, 1), SNOW, [-0.4, 0, 0], [1.2, 0.6, 1.2]);
};
/** Round, with a rim: things you must, or must not. */
const round = (s: Sculpt, y: number, r: number, rim: number, face: number) => {
  const disc = (k: number, deep: number) =>
    drum(k, k, deep, 26).rotateZ(Math.PI / 2);
  s.add(disc(r, 0.5), rim, [0, y, 0]);
  s.add(disc(r * 0.8, 0.1), face, [0.27, y, 0]);
  s.add(blob(7, 2), SNOW, [0, y + r - 0.1, 0], [0.6, 0.4, r * 0.62]);
};
const trumpet = (s: Sculpt, y: number, k: number) =>
  s.within(
    [0.36, y, 0],
    [0, 0, 0],
    () => {
      s.add(soft(0.14, 0.85, 0.95, 0.05), COAL, [0, 0, 0.95]);
      s.add(
        flat(
          [
            [-0.7, -0.35],
            [1.0, -1.15],
            [1.0, 1.15],
            [-0.7, 0.35],
          ],
          0.14,
          0.03
        ),
        COAL
      );
    },
    k
  );
/** Not a sound. */
export const shhsign = fun((s) => {
  post(s, 8);
  round(s, 7.4, 2.9, RED, 0xfffaf0);
  trumpet(s, 7.4, 1.15);
  s.within([0.5, 7.4, 0], [0.785, 0, 0], () =>
    s.add(soft(0.16, 0.6, 5, 0.06), RED)
  );
});
/** Go on. */
export const honksign = fun((s) => {
  post(s, 8);
  round(s, 7.4, 3, 0xfffaf0, 0x1c6fc4);
  s.within([0.1, 0, 0], [0, 0, 0], () => {
    s.within([0, 7.4, 0], [0, 0, 0], () =>
      s.add(
        flat(
          [
            [-0.6, -0.4],
            [0.7, -1.3],
            [0.7, 1.3],
            [-0.6, 0.4],
          ],
          0.14,
          0.03
        ),
        0xffffff,
        [0.32, 0, 0.35]
      )
    );
    s.add(soft(0.14, 0.9, 0.8, 0.05), 0xffffff, [0.32, 7.4, 1.35]);
    for (const r of [0.55, 1.05])
      s.add(
        hoop(r, 0.13, 10, 5, 1.7)
          .rotateZ(-0.85)
          .rotateY(Math.PI / 2),
        0xffffff,
        [0.36, 7.4, -0.5]
      );
  });
});
/** Goats, for the next while. */
export const goatsign = fun((s) => {
  post(s, 8);
  s.within([0, 7.6, 0], [Math.PI / 4, 0, 0], () => {
    s.add(soft(0.5, 4.8, 4.8, 0.2), COAL);
    s.add(soft(0.2, 4.3, 4.3, 0.06), 0xffc81e, [0.25, 0, 0]);
  });
  s.within([0.4, 7.5, 0], [0, 0, 0], () => {
    s.add(soft(0.14, 1.1, 2, 0.05), COAL);
    for (const z of [-0.8, -0.45, 0.45, 0.8])
      s.add(soft(0.14, 1, 0.24, 0.04), COAL, [0, -0.95, z]);
    s.add(soft(0.14, 0.75, 1, 0.05), COAL, [0, 0.75, -1.2]);
    s.add(soft(0.14, 0.9, 0.24, 0.05), COAL, [0, 1.35, -0.75], 1, [0.5, 0, 0]);
    s.add(soft(0.14, 0.7, 0.2, 0.05), COAL, [0, 0.1, -1.45]);
  });
  s.add(blob(7, 2), SNOW, [0, 10.8, 0], [0.6, 0.5, 1]);
});
/** No more road. */
export const endsign = fun((s) => {
  post(s, 8);
  round(s, 7.4, 3, RED, RED);
  s.add(soft(0.16, 1.1, 4.2, 0.06), 0xffffff, [0.36, 7.4, 0]);
});

// -------------------------------------------------------------------- shhh

export const crag = fun(
  (s) => {
    s.add(rock(4, 4), snowy(ROCK, 0.5), [0, 7, 0], [6.6, 14, 6.4]);
    s.add(rock(9, 3), snowy(0x6b778b, 0.5), [2.4, 3, 4], [4.6, 7, 4.2]);
    s.add(blob(2, 2), SNOW, [-0.4, 19.6, 0], [3.2, 1.7, 3]);
  },
  { cell: 1, grain: 0.1 }
);
/** A nightcap, big enough. */
export const nightcap = fun(
  (s) => {
    s.add(
      crisp(
        limb(
          [
            [0, 0, 0],
            [-0.4, 3.4, 0],
            [0.8, 6.2, 1.2],
            [3.6, 6.6, 3.4],
            [5.4, 3.8, 5],
          ],
          (u) => 4.1 * (1 - u) ** 0.8 + 0.35,
          18,
          16
        )
      ),
      (c, x, y, z) =>
        c.set(
          Math.floor((y - x * 0.6 - z * 0.9 + 30) / 1.6) % 2 ? RED : 0xfff6e6
        )
    );
    s.add(hoop(4, 0.95, 24, 8).rotateX(Math.PI / 2), 0xfff6e6, [0, 0.3, 0]);
    s.add(blob(6, 3, 0.3, 0.3), 0xfff6e6, [5.7, 2.9, 5.2], 1.35);
  },
  { cell: 0.6, grain: 0.08 }
);
export const bathtub = (): LandModel => {
  const tub = fun(
    (s) => {
      s.add(
        lathe(
          [
            [0, 0.9],
            [2.2, 1],
            [3, 2],
            [3.35, 4],
            [3.7, 4.2],
            [3.7, 4.5],
            [3.2, 4.5],
            [3, 4],
          ],
          26
        ),
        0xffffff,
        [0, 0, 0],
        [1.5, 1, 1]
      );
      s.add(drum(3.1, 3.1, 0.2, 22), 0x7fd0f0, [0, 3.9, 0], [1.5, 1, 1]);
      for (const [x, z, r] of [
        [-2, 1, 1],
        [-1, -1.4, 0.9],
        [1.9, 1.3, 1.1],
        [2.7, -0.6, 0.9],
        [0.6, 1.9, 0.7],
      ])
        s.add(ball(9, 7), SNOW, [x, 4.2, z], r);
      for (const x of [-2.6, 2.6])
        for (const z of [-1.5, 1.5])
          s.add(ball(8, 6), GOLD, [x, 0.6, z], [0.5, 0.7, 0.5]);
      s.add(
        limb(
          [
            [-4.9, 4, 0],
            [-4.9, 5.8, 0],
            [-4, 6, 0],
            [-3.8, 5.4, 0],
          ],
          0.24,
          8,
          6
        ),
        metal(0x8b9aa5)
      );
    },
    { cell: 0.6 }
  )().body;
  return { body: weld([tub, plainGnome().body.translate(0.4, 1.6, 0)]) };
};
/** A tea tray. */
export const sledge = fun((s) => {
  s.add(
    lathe(
      [
        [0, 0.1],
        [3, 0.1],
        [3.7, 0.75],
        [3.9, 0.7],
        [3.1, -0.2],
        [0, -0.2],
      ],
      26
    ),
    0x1f9d94
  );
});

// ----------------------------------------------------------------- not yeti

export const cave = fun(
  (s) => {
    for (let i = 0; i <= 8; i += 1) {
      const a = (i / 8) * Math.PI;
      const r = 13 + 2 * Math.sin(i * 5);
      s.add(
        rock(i + 3, 3),
        snowy(i % 2 ? ROCK : 0x6b778b, 0.5),
        [-3 + Math.sin(i * 3), Math.sin(a) * r * 1.15, Math.cos(a) * r],
        [7, 6.6, 6]
      );
    }
    s.add(ball(18, 12), 0x141a26, [-7, 5, 0], [5, 12.5, 11.5]);
    s.add(blob(2, 3), SNOW, [-5, 20, 0], [9, 4, 12]);
    // He has a doormat, and a letterbox.
    s.add(soft(4.6, 0.3, 7, 0.1), 0xb98550, [4.4, 0.7, 0]);
    s.add(drum(0.3, 0.3, 4.4, 7), 0x7d5a3c, [6, 2.2, 10]);
    s.add(soft(3, 1.9, 2, 0.5), RED, [6, 5, 10]);
  },
  { cell: 1.2, grain: 0.1 }
);

// -------------------------------------------------------------------- echo

const LINE = 25;
/** Somebody's washing, out since the autumn. */
export const icearch = fun(
  (s) => {
    for (const x of [-31, 31])
      for (const z of [-1, 1]) {
        s.add(drum(0.7, 0.55, 34, 8), 0x7d5a3c, [x, 11, z * 6.2]);
        s.add(ball(8, 6), SNOW, [x, 28.2, z * 6.2], [1.1, 0.7, 1.1]);
      }
    for (const x of [-31, 31])
      s.add(beam(0.7, 0.7, 15), 0x7d5a3c, [x, 26.6, 0]);
    for (const z of [-6.2, 6.2])
      cord(s, [-31, LINE + 1.2, z], [31, LINE + 1.2, z], 0.24, 0xe9eef5);
    // Long johns, frozen stiff.
    for (const [x, hue] of [
      [-14, RED],
      [6, 0xf2b11e],
      [20, 0x1f9d94],
    ] as const)
      s.within([x, LINE + 1, 0], [0, 0, 0.1], () => {
        s.add(soft(3.4, 2.4, 0.7, 0.3), hue, [0, -1.4, -6.2]);
        for (const k of [-1, 1])
          s.add(soft(1.4, 4.4, 0.7, 0.3), hue, [k * 0.95, -4.3, -6.2]);
      });
  },
  { cell: 0.8, grain: 0.05 },
  true
);
const WET: Tint = (c, x, y, z) => {
  c.set(0x4fb0e4).lerp(PALE, 0.35 + 0.6 * noise(x * 0.7, y * 0.22, z * 0.7));
  if (y > -1.5) c.set(SNOW);
};
/** Flat on top, and pointed underneath. */
export const icicle = fun(
  (s) => {
    s.add(
      lathe(
        [
          [0, -24],
          [0.7, -20],
          [1.7, -14],
          [2.6, -9],
          [3.7, -5],
          [5.4, -2.4],
          [6.4, -1.2],
          [6.4, 0],
          [0, 0.05],
        ],
        9,
        0.4
      ),
      WET
    );
    for (const [x, z, k] of [
      [3.6, 2, 0.5],
      [-3, 2.8, 0.42],
      [0.6, -4, 0.46],
    ])
      s.add(
        new ConeGeometry(1.7, 15 * k * 1.6, 7),
        WET,
        [x, -7 * k - 2.4, z],
        1,
        [Math.PI, 0, 0]
      );
  },
  { cell: 0.9, grain: 0.02 },
  true
);
/** It has a face. It would rather not discuss it. */
export const mountain = fun(
  (s) => {
    const face: Tint = (c, x, y, z, _nx, ny) => {
      const k = noise(x * 0.05, y * 0.05, z * 0.05);
      const line = 14 + 46 * k;
      c.set(k > 0.5 ? 0x5a677c : 0x6d7a90);
      if (y > line || ny > 0.62) c.set(SNOW);
    };
    s.add(rock(21, 5, 18, 0.24), face, [0, 62, 0], [74, 104, 82]);
    s.add(rock(8, 4), face, [-14, 40, 62], [48, 74, 44]);
    s.add(rock(12, 4), face, [-10, 34, -64], [50, 66, 42]);
    // Its mouth, its nose, and two eyes under heavy snow.
    s.within([58, 98, 0], [0, 0, 0.1], () => {
      s.add(rock(3, 3), 0x6d7a90, [-9, 2, 0], [20, 34, 34]);
      s.add(ball(22, 14), 0x10141d, [6, -6, 0], [7, 9.5, 13]);
      s.add(
        hoop(11, 2.4, 24, 7),
        0x4c5870,
        [8, -6, 0],
        [1, 0.9, 1.2],
        [0, Math.PI / 2, 0]
      );
      s.add(rock(5, 3), snowy(0x7b88a0, 0.4), [10, 10, 0], [7, 8, 5.6]);
      for (const z of [-1, 1]) {
        s.add(ball(14, 10), 0xfffaf0, [9, 18, z * 12], [4, 5, 5.4]);
        s.add(ball(9, 7), COAL, [12.6, 17.4, z * 11], [1, 2.3, 2.2]);
        s.within([10.5, 23, z * 13], [z * 0.16, 0, 0], () =>
          s.add(blob(z + 4, 3), SNOW, [0, 0, 0], [5.6, 3.1, 9])
        );
      }
      s.add(blob(9, 3), SNOW, [-6, 36, 0], [16, 13, 17]);
    });
  },
  { cell: 5, grain: 0.1 },
  true
);

// -------------------------------------------------------- peak performance

export const spire = fun(
  (s) => {
    s.add(rock(6, 4, 18, 0.2), snowy(ROCK, 0.5), [0, -34, 0], [11, 34, 10]);
    s.add(rock(7, 3), snowy(0x6b778b, 0.5), [4, -26, 3], [8, 17, 7]);
    s.add(blob(4, 3), SNOW, [0, -1.6, 0], [6, 1.9, 5.6]);
  },
  { cell: 1, grain: 0.1 },
  true
);
/** From a distance you would swear it was a mountain. */
export const hatpeak = fun(
  (s) => {
    s.add(blob(2, 3, 0.25, 0.3), 0xfff6e6, [0, -2.2, 0], 2.5);
    s.add(
      crisp(
        lathe(
          [
            [0, -4],
            [1.9, -4.6],
            [4.6, -10],
            [7.8, -17],
            [9.4, -23],
            [0, -23],
          ].reverse() as [number, number][],
          30,
          1
        )
      ),
      (c, x, y, z) => {
        const a = (Math.atan2(z, x) / TURN) * 22;
        const zig = Math.abs((((a % 1) + 1) % 1) - 0.5) * 2;
        // Knitted by somebody who liked mountains.
        const isSnow = y > -13.2 + 2.6 * zig * (Math.floor(a) % 2 ? 1 : 0.4);
        c.set(isSnow ? SNOW : Math.floor(y * 1.1) % 2 ? ROCK : 0x6b778b);
      }
    );
    s.add(hoop(9.1, 1.7, 30, 8).rotateX(Math.PI / 2), RED, [0, -23, 0]);
    // Asleep.
    s.add(ball(22, 14), 0xf2b48c, [0, -28, 0], [8.4, 8, 8.4]);
    s.add(ball(12, 9), 0xe8876c, [8.6, -28.6, 0], [2.4, 2.1, 2.3]);
    for (const z of [-1, 1]) {
      s.add(
        hoop(1.5, 0.3, 12, 5, Math.PI)
          .rotateX(Math.PI)
          .rotateY(Math.PI / 2),
        0x3a2420,
        [7.6, -26, z * 3.6]
      );
      s.add(ball(10, 7), 0xee9a7e, [6.6, -30, z * 4.6], [1.6, 1.4, 1.7]);
      s.add(blob(z + 5, 2), 0xfff6e6, [8.6, -31.4, z * 2.6], [1.7, 1.4, 3.2]);
    }
    s.add(blob(3, 3, 0.35), 0xfff6e6, [3, -38, 0], [8.4, 9.5, 8.4]);
    s.add(blob(8, 3, 0.3), SNOW, [0, -62, 0], [26, 24, 22]);
  },
  { cell: 0.9, grain: 0.06 },
  true
);
/** Two scoops of mountain. */
export const conepeak = fun(
  (s) => {
    const cream: Tint = (c, _x, y) => c.set(y > -9 ? 0xfffaf2 : 0xfff0da);
    for (let i = 0; i < 5; i += 1) {
      const u = i / 5;
      const r = 3 + 8.6 * u;
      s.add(
        hoop(r * 0.62, r * 0.5, 26, 10).rotateX(Math.PI / 2),
        cream,
        [0.3 * Math.sin(i * 2), -2.4 - i * 3.6, 0.3 * Math.cos(i * 2)],
        1,
        [0.08 * Math.sin(i * 3), 0, 0.08 * Math.cos(i * 3)]
      );
    }
    s.add(ball(14, 10), cream, [0, -2, 0], [3.4, 2, 3.4]);
    s.add(drum(9, 3, 17, 18), cream, [0, -11, 0]);
    // A chocolate log stuck in it, and sprinkles.
    s.within([-5.5, -7, -1], [0, 0, 0.5], () =>
      s.add(drum(1.4, 1.4, 11, 12), 0x5a2f1a, [0, 0, 0])
    );
    const HUES = [RED, 0x1f9d94, 0xf2b11e, 0x7a4fd0, 0xef4c8b];
    for (let i = 0; i < 34; i += 1) {
      const a = i * 2.4;
      const y = -4 - 14 * ((i * 0.618) % 1);
      const r = 3.8 + (-y - 3) * 0.6;
      s.add(
        soft(0.4, 1.3, 0.4, 0.15),
        HUES[i % 5],
        [Math.cos(a) * r, y, Math.sin(a) * r],
        1,
        [a, i, i * 2]
      );
    }
    s.add(
      crisp(
        lathe(
          [
            [0, -66],
            [1.4, -64],
            [5.6, -44],
            [11.4, -22],
            [12.6, -21],
            [12.6, -18.6],
            [0, -18.6],
          ],
          26,
          0.6
        )
      ),
      (c, x, y, z) => {
        const a = (Math.atan2(z, x) / TURN) * 13;
        const k = y * 0.24;
        const isLine =
          (((a + k) % 1) + 1) % 1 < 0.2 || (((a - k) % 1) + 1) % 1 < 0.2;
        c.set(isLine ? 0xa8622a : 0xe2a052);
      }
    );
  },
  { cell: 0.9, grain: 0.05 },
  true
);
/** Him again, on his evening off. */
export const bather = (): LandModel => {
  const him = yetiBody().body.translate(0, -24, 0);
  const tub = fun(
    (s) => {
      const Y = -13.5;
      s.add(
        crisp(drum(10.4, 11, 9, 24, 1, true)),
        (c, x, _y, z) =>
          c.set(
            Math.round((Math.atan2(z, x) / TURN) * 24) % 2 ? 0xa9683a : 0x8a4f28
          ),
        [0, Y - 4.4, 0]
      );
      for (const y of [-1.4, -7])
        s.add(hoop(10.9, 0.35, 28, 5).rotateX(Math.PI / 2), GOLD, [
          0,
          Y + y,
          0,
        ]);
      s.add(hoop(10.9, 0.7, 28, 6).rotateX(Math.PI / 2), 0x6a3a1c, [0, Y, 0]);
      s.add(drum(10.4, 10.4, 0.3, 24), 0x59c4e8, [0, Y - 1, 0]);
      for (let i = 0; i < 12; i += 1) {
        const a = i * 2.4;
        const r = 7 + 2.2 * ((i * 0.618) % 1);
        s.add(
          ball(9, 7),
          SNOW,
          [Math.cos(a) * r, Y - 0.6, Math.sin(a) * r],
          0.9 + 0.5 * ((i * 0.37) % 1)
        );
      }
      // Two fists on the side, and a duck.
      for (const z of [-1, 1])
        s.add(ball(12, 8), 0x5f8fc0, [9.4, Y + 0.7, z * 5.2], [1.7, 1.2, 1.5]);
      s.add(ball(10, 7), 0xffc81e, [6.8, Y + 0.4, -4.4], [1.4, 1, 1]);
      s.add(ball(9, 7), 0xffc81e, [7.6, Y + 1.7, -4.4], 0.75);
      s.add(ball(6, 4), 0xf2571a, [8.35, Y + 1.6, -4.4], [0.4, 0.15, 0.4]);
      pillar(s, 11, Y - 7, 54, 9);
    },
    { cell: 0.9, grain: 0.05 },
    true
  )().body;
  return { body: weld([him, tub]) };
};
/** Only a pole. */
export const flagpole = fun(
  (s) => {
    s.add(
      crisp(drum(0.9, 0.6, 60, 12, 20)),
      (c, _x, y) => c.set(Math.floor((y + 60) / 3) % 2 ? RED : 0xfffaf0),
      [0, -32, 0]
    );
    s.add(ball(16, 11), GOLD, [0, -1.9, 0], 2);
    s.add(
      flat(
        [
          [0, -2.6],
          [8.5, 0],
          [0, 2.6],
        ],
        0.4,
        0.1
      ).rotateY(-Math.PI / 2),
      0xf2b11e,
      [-0.4, -8, 0]
    );
  },
  { cell: 0.7 },
  true
);
/** A lump of snow on its way down. */
export const clod = fun(
  (s) => {
    s.add(blob(9, 2, 0.35, 0.6), (c, _x, y) => c.set(y < -0.2 ? SHADE : SNOW));
  },
  { cell: 0.3, shade: [0.7, 0.8, 0.95] },
  true
);
