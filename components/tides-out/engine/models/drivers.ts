import { Color } from "three";
/** The four who were here first; the rest are in parts/. */
type DriverId = "duck" | "octopus" | "crab" | "diver";
import {
  ball,
  beam,
  bend,
  blob,
  BRASS,
  crease,
  drum,
  eye,
  fade,
  hoop,
  lathe,
  limb,
  noise,
  patchy,
  rope,
  Sculpt,
  smooth,
  strap,
  type At,
  type Model,
  type Tint,
} from "./kit";

/** Who sits in the buggy: the seat is at 0, the wheel about 1.6 ahead of it
 *  and 1.5 up. About 2.6 wide and 3.4 high. */

const soft = { cell: 0.16, grain: 0.1, shade: [0.42, 0.36, 0.4] as At };

/** Goggles pushed up on a forehead, or over the eyes. */
function goggles(
  s: Sculpt,
  at: At,
  size: number,
  apart: number,
  tilt = 0
): void {
  s.within(
    at,
    [0, 0, tilt],
    () => {
      for (const z of [-1, 1]) {
        s.add(hoop(0.3, 0.09, 14, 6), BRASS, [0, 0, z * apart], 1, [
          0,
          Math.PI / 2 - z * 0.25,
          0,
        ]);
        s.add(
          ball(10, 6),
          patchy(0x2f6f86, 0x9fdce6, 0.3),
          [-0.02, 0, z * apart],
          [0.12, 0.27, 0.27],
          [0, -z * 0.25, 0]
        );
      }
      s.add(beam(0.12, 0.12, apart * 0.8), BRASS);
    },
    size
  );
}

/** The duck: a bath toy that has seen some races. */
function duck(): Model {
  const s = new Sculpt();
  const YELLOW = fade(0, 0xe89a12, 2.6, 0xffd23c);
  s.add(
    crease(
      bend(ball(24, 16), (v) => {
        const tail = Math.max(0, -v.x - 0.35);
        v.set(
          v.x * 1.28,
          v.y * 0.92 + tail * tail * 1.9,
          v.z * (1.14 - 0.5 * tail)
        );
      }),
      1.3
    ),
    YELLOW,
    [-0.1, 0.78, 0]
  );
  s.add(
    ball(22, 16),
    fade(-0.8, 0xf0a818, 0.7, 0xffdc50),
    [0.42, 2.28, 0],
    [0.92, 0.88, 0.88]
  );
  // The bill: two halves, a bit open, always about to say something.
  for (const [y, tilt, size] of [
    [2.24, 0.12, 1],
    [2.02, -0.16, 0.82],
  ])
    s.add(
      crease(
        bend(ball(14, 8), (v) => {
          v.set(
            v.x * 0.62 + 0.3,
            v.y * 0.13 + 0.1 * v.x * v.x,
            v.z * (0.52 - 0.1 * v.x)
          );
        }),
        1.2
      ),
      fade(-0.2, 0xd8540c, 0.2, 0xff8a1e),
      [1.12, y, 0],
      size,
      [0, 0, tilt]
    );
  for (const z of [-1, 1]) {
    eye(s, [1.1, 2.56, z * 0.4], 0.2, [0, -z * 0.55, 0], 0xffffff);
    s.add(
      crease(
        bend(ball(14, 8), (v) => {
          v.set(
            v.x * 0.86 - 0.1,
            v.y * 0.5 + 0.3 * Math.max(0, -v.x) ** 2,
            v.z * 0.2
          );
        }),
        1.2
      ),
      fade(-0.4, 0xe09010, 0.5, 0xffc832),
      [-0.1, 1.05, z * 1.08],
      1,
      [z * 0.2, z * 0.16, 0]
    );
  }
  goggles(s, [0.98, 2.98, 0], 0.92, 0.36, 0.5);
  s.add(
    limb(
      [
        [0.86, 2.98, 0.62],
        [0.2, 2.86, 0.93],
        [-0.42, 2.7, 0],
        [0.2, 2.86, -0.93],
        [0.86, 2.98, -0.62],
      ],
      0.075,
      20,
      5
    ),
    0x5a3018
  );
  // A scarf, tied once, blowing.
  s.add(
    hoop(0.72, 0.17, 20, 7),
    0xd8301c,
    [0.28, 1.6, 0],
    [1, 1, 0.9],
    [Math.PI / 2, 0.16, 0]
  );
  s.add(
    strap(
      [
        [0, 0, 0],
        [-0.7, 0.24, 0.1],
        [-1.3, 0.05, -0.1],
        [-2, 0.32, 0.05],
      ],
      (u) => 0.18 + 0.1 * u,
      10,
      0.05,
      0.3
    ),
    (c, x) => c.set(Math.floor((x + 9) * 2.6) % 2 ? 0xf6ecd4 : 0xd8301c),
    [-0.4, 1.62, 0.2],
    1,
    [0.5, 0.2, 0]
  );
  return { body: s.done(soft) };
}

/** The octopus: one arm for each lever, and one on the horn. */
function octopus(): Model {
  const s = new Sculpt();
  const SKIN: Tint = (c, x, y, z) => {
    c.set(0xc8431f).lerp(
      PEACH,
      smooth(0.56, 0.72, noise(x * 2.4 + 3, y * 2.4, z * 2.4))
    );
  };
  // Its head, slumped back in the wind.
  s.add(
    crease(
      bend(ball(26, 20), (v) => {
        const up = Math.max(0, v.y);
        v.set(
          v.x * (1.02 - 0.1 * v.y) - 0.62 * up * up,
          v.y * 1.28,
          v.z * (1 - 0.06 * v.y)
        );
      }),
      1.3
    ),
    SKIN,
    [-0.1, 2.05, 0],
    [1.02, 1, 1.02]
  );
  s.add(blob(3, 4, 0.12), SKIN, [0.1, 1, 0], [0.98, 0.7, 1.05]);
  for (const z of [-1, 1]) {
    s.add(ball(12, 9), SKIN, [0.72, 1.88, z * 0.52], [0.42, 0.42, 0.42]);
    eye(s, [0.92, 1.92, z * 0.56], 0.33, [0, -z * 0.42, 0], 0xf4e2a4);
    s.add(beam(0.2, 0.13, 0.62), 0x8a2a12, [1.02, 2.3, z * 0.54], 1, [
      z * 0.42,
      0,
      0,
    ]);
  }
  s.add(drum(0.14, 0.24, 0.42, 10), 0xa83414, [1.02, 1.28, 0.1], 1, [
    0,
    0,
    -Math.PI / 2 - 0.2,
  ]);
  const arm = (pts: At[], r = 0.27) => {
    s.add(limb(pts, [r, 0.07], 14, 7), SKIN);
    for (let i = 1; i < pts.length; i += 1)
      s.add(
        ball(6, 4),
        0xf6c49a,
        [
          (pts[i][0] + pts[i - 1][0]) / 2,
          (pts[i][1] + pts[i - 1][1]) / 2 - 0.16 * r * 3,
          (pts[i][2] + pts[i - 1][2]) / 2,
        ],
        [0.12, 0.09, 0.12]
      );
  };
  for (const z of [-1, 1]) {
    // On the wheel, waving, over the side, and curled on the seat.
    arm([
      [0.5, 0.9, z * 0.6],
      [1.1, 0.85, z * 1.05],
      [1.62, 1.35, z * 0.75],
      [1.74, 1.72, z * 0.34],
      [1.6, 1.6, z * 0.14],
    ]);
    arm([
      [0.1, 0.7, z * 0.8],
      [0.5, 0.4, z * 1.4],
      [1.1, 0.25, z * 1.2],
      [1.3, 0.55, z * 0.95],
    ]);
    arm([
      [-0.4, 0.6, z * 0.7],
      [-0.7, 0.25, z * 1.2],
      [-1.3, 0.2, z * 1],
      [-1.4, 0.5, z * 0.6],
    ]);
  }
  arm([
    [-0.2, 0.9, 0.85],
    [-0.4, 1.5, 1.5],
    [-0.3, 2.5, 1.5],
    [-0.05, 3.05, 1.2],
    [0.2, 2.9, 1.1],
  ]);
  arm([
    [-0.1, 0.8, -0.85],
    [0, 1, -1.45],
    [0.6, 1.15, -1.5],
    [0.8, 0.85, -1.35],
  ]);
  // A cap, worn backwards.
  s.within([-0.36, 2.94, 0], [0, 0, 0.42], () => {
    s.add(
      lathe(
        [
          [0.86, -0.12],
          [0.88, 0.05],
          [0.72, 0.42],
          [0.3, 0.62],
          [0, 0.66],
        ],
        18,
        1
      ),
      (c, x, _y, z) =>
        c.set(
          Math.floor((Math.atan2(z, x) / Math.PI) * 4 + 8) % 2
            ? 0x178a92
            : 0xf6ecd4
        )
    );
    s.add(ball(14, 6), 0x178a92, [-0.95, -0.08, 0], [0.62, 0.08, 0.56]);
    s.add(ball(8, 6), 0xe2491c, [0, 0.68, 0], 0.12);
  });
  return { body: s.done(soft) };
}
const PEACH = new Color(0xf09a5c);

/** The crab: strapped in, both claws up. */
function crab(): Model {
  const s = new Sculpt();
  const RED = patchy(0xc02c14, 0xe8582a, 0.7, 0.3);
  s.add(
    crease(
      bend(ball(26, 16), (v) => {
        // Wide in front, with points along the edge of the shell.
        const a = Math.atan2(v.x, v.z);
        const edge = 1 - Math.abs(v.y);
        v.set(
          v.x * 0.98 + 0.12 * edge * Math.abs(Math.sin(a * 5)) * Math.sign(v.x),
          v.y * (v.y > 0 ? 0.72 : 0.42),
          v.z * 1.3 * (1 + 0.06 * edge * Math.abs(Math.sin(a * 6)))
        );
      }),
      1
    ),
    RED,
    [0, 1.28, 0],
    1,
    [0, 0, 0.42]
  );
  s.add(
    ball(16, 10),
    0xf4cf9e,
    [0.4, 0.92, 0],
    [0.72, 0.62, 0.98],
    [0, 0, 0.42]
  );
  for (const [x, y, z] of [
    [-0.25, 1.98, 0.5],
    [-0.4, 1.95, -0.35],
    [0.1, 2.05, -0.1],
  ])
    s.add(ball(8, 5), 0xf09a5c, [x, y, z], [0.2, 0.08, 0.2], [0, 0, 0.42]);
  // A moustache of feelers, and a very straight mouth.
  s.add(beam(0.1, 0.09, 0.6), 0x6a1a0c, [1.06, 1.2, 0], 1, [0, 0, 0.4]);
  for (const z of [-1, 1]) {
    s.add(
      limb(
        [
          [0.62, 1.8, z * 0.4],
          [0.72, 2.3, z * 0.48],
          [0.82, 2.62, z * 0.5],
        ],
        0.12,
        5,
        6
      ),
      RED
    );
    eye(s, [0.88, 2.86, z * 0.52], 0.34, [0, -z * 0.2, 0]);
    s.add(beam(0.13, 0.11, 0.62), 0x7a180c, [1.05, 3.18, z * 0.5], 1, [
      z * 0.35,
      0,
      0,
    ]);
    s.add(
      limb(
        [
          [1.05, 1.35, z * 0.2],
          [1.3, 1.42, z * 0.55],
          [1.35, 1.2, z * 0.85],
        ],
        0.045,
        5,
        4
      ),
      0xf09a5c
    );
    // Up go the claws.
    s.add(
      limb(
        [
          [0.4, 1.3, z * 1.1],
          [0.9, 1.3, z * 1.45],
          [1.1, 1.85, z * 1.3],
        ],
        [0.24, 0.2],
        7,
        7
      ),
      RED
    );
    for (let i = 0; i < 3; i += 1)
      s.add(
        limb(
          [
            [0.1 - i * 0.35, 0.85, z * 0.9],
            [0.2 - i * 0.4, 0.75, z * 1.35],
            [0.5 - i * 0.45, 0.15, z * 1.3],
          ],
          [0.15, 0.05],
          5,
          5
        ),
        RED
      );
  }
  claw(s, [1.18, 2.15, 1.28], 0.98, [0, 0.15, 1.05], RED);
  claw(s, [1.18, 2.1, -1.26], 0.72, [0, -0.2, 0.9], RED);
  // A harness with a brass buckle.
  for (const z of [-0.42, 0.42])
    s.add(
      limb(
        [
          [-0.8, 1.66, z],
          [0, 2.09, z],
          [0.55, 2.2, z],
          [1, 1.82, z],
          [1.04, 1.25, z * 0.8],
          [0.96, 0.8, z * 0.4],
        ],
        0.07,
        10,
        4
      ),
      0x20262a
    );
  s.add(beam(0.12, 0.3, 0.34), BRASS, [0.98, 0.82, 0], 1, [0, 0, 0.3]);
  return { body: s.done(soft) };
}

/** The diver: brass helmet, canvas suit, and nobody knows who. */
function diver(): Model {
  const s = new Sculpt();
  const CANVAS = patchy(0xa88a58, 0xcdb27c, 0.7, 0.3);
  const HELM = BRASS;
  s.add(blob(5, 4, 0.1), CANVAS, [-0.05, 0.85, 0], [0.82, 0.92, 0.92]);
  for (const z of [-1, 1]) {
    // Arms to the wheel, legs forward, lead boots.
    s.add(
      limb(
        [
          [-0.05, 1.35, z * 0.75],
          [0.45, 0.95, z * 1.2],
          [1.1, 1.05, z * 1],
          [1.5, 1.4, z * 0.62],
        ],
        [0.34, 0.24],
        9,
        8
      ),
      CANVAS
    );
    s.add(hoop(0.25, 0.075, 10, 5), 0x7a4a24, [1.28, 1.2, z * 0.82], 1, [
      0,
      z * 0.7 + Math.PI / 2,
      0.5,
    ]);
    s.add(blob(7, 2, 0.1), 0x4a3222, [1.62, 1.5, z * 0.55], [0.26, 0.22, 0.26]);
    s.add(
      limb(
        [
          [0, 0.35, z * 0.45],
          [0.9, 0.55, z * 0.62],
          [1.35, 0.1, z * 0.62],
        ],
        [0.4, 0.3],
        7,
        8
      ),
      CANVAS
    );
    s.add(
      blob(2, 3, 0.08),
      0x3e4246,
      [1.5, -0.02, z * 0.62],
      [0.42, 0.24, 0.3]
    );
  }
  // The collar and its bolts.
  s.add(
    lathe(
      [
        [1.02, -0.32],
        [1.02, -0.2],
        [0.8, 0.02],
        [0.66, 0.08],
        [0.66, 0.2],
        [0, 0.2],
      ],
      22
    ),
    HELM,
    [0, 1.72, 0],
    [0.95, 1, 1]
  );
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2;
    s.add(drum(0.075, 0.075, 0.14, 6), 0x7a5a24, [
      Math.cos(a) * 0.86,
      1.62,
      Math.sin(a) * 0.91,
    ]);
  }
  // The helmet: three windows with bars, and a light on top.
  s.add(ball(24, 18), HELM, [0, 2.52, 0], [0.84, 0.86, 0.84]);
  const window = (a: number, tilt: number, r: number) =>
    s.within([0, 2.55, 0], [0, a, tilt], () => {
      s.add(hoop(r, 0.09, 18, 6), HELM, [0.76, 0, 0], 1, [0, Math.PI / 2, 0]);
      s.add(
        ball(14, 8),
        patchy(0x123a46, 0x3f8a96, 0.4),
        [0.7, 0, 0],
        [0.12, r, r]
      );
      s.add(
        ball(6, 4),
        0xe8fbff,
        [0.82, r * 0.4, r * 0.35],
        [0.03, 0.09, 0.07]
      );
      for (const z of [-0.3, 0.3])
        s.add(beam(0.06, r * 1.8, 0.05), HELM, [0.88, 0, z * r]);
    });
  window(0, 0, 0.42);
  window(1.35, 0, 0.27);
  window(-1.35, 0, 0.27);
  s.add(hoop(0.3, 0.06, 12, 5), HELM, [-0.1, 3.36, 0], [1, 0.7, 1]);
  s.add(
    limb(
      [
        [-0.7, 2.8, 0.3],
        [-1.05, 2.9, 0.5],
        [-1.2, 2.2, 0.6],
        [-1.1, 1, 0.5],
        [-0.8, 0.5, 0.2],
      ],
      0.12,
      14,
      7
    ),
    (c, _x, y) => c.set(Math.sin(y * 22) > 0 ? 0x2a2e31 : 0x4a5054)
  );
  s.add(
    rope(
      [
        [0.62, 1.52, 0.6],
        [0.95, 1.05, 0.1],
        [0.65, 1.5, -0.55],
      ],
      0.05,
      12
    ),
    0xb0946a
  );
  // A weight like a heart, and a small fish that has moved in.
  s.add(blob(1, 3, 0.05), 0x565c60, [0.86, 1, 0.05], [0.16, 0.26, 0.24]);
  s.add(ball(10, 7), 0xf0701a, [0.74, 2.5, -0.1], [0.05, 0.1, 0.17]);
  return { body: s.done(soft) };
}

export const buildDriver: Record<DriverId, () => Model> = {
  duck,
  octopus,
  crab,
  diver,
};

/** A claw along +x, open, about 1 long. */
function claw(s: Sculpt, at: At, size: number, turn: At, paint: Tint) {
  s.within(
    at,
    turn,
    () => {
      s.add(blob(3, 3, 0.1), paint, [0, 0, 0], [0.42, 0.34, 0.26]);
      s.add(
        limb(
          [
            [0.15, 0.14, 0],
            [0.6, 0.34, 0],
            [1.05, 0.1, 0],
          ],
          (u) => 0.22 * (1 - u) + 0.03,
          6,
          6
        ),
        paint
      );
      s.add(
        limb(
          [
            [0.15, -0.14, 0],
            [0.55, -0.24, 0],
            [0.92, -0.02, 0],
          ],
          (u) => 0.16 * (1 - u) + 0.03,
          6,
          6
        ),
        paint
      );
      for (let i = 0; i < 3; i += 1)
        s.add(
          ball(5, 4),
          0xfbead0,
          [0.42 + i * 0.17, 0.17 - i * 0.03, 0],
          0.045
        );
    },
    size
  );
}
