import { Color } from "three";
import { buildDriver } from "../models/drivers";
import {
  ball,
  beam,
  bend,
  BRASS,
  crease,
  drum,
  eye,
  fade,
  hoop,
  lathe,
  limb,
  metal,
  noise,
  patchy,
  Sculpt,
  sheet,
  smooth,
  strap,
  type At,
  type Tint,
} from "../models/kit";
import { glowing, slab, solid } from "./finish";
import type { BuildWho, PartModel } from "./kinds";

/** Who drives: the first four, and four more the same size in the same seat.
 *  The seat is at 0, the steering wheel about 1.6 ahead of it and 1.5 up;
 *  about 2.6 wide and 3.4 high. */

const TAU = Math.PI * 2;
const soft = { cell: 0.16, grain: 0.1, shade: [0.42, 0.36, 0.4] as At };
const sides = (build: (side: 1 | -1) => void) => {
  build(1);
  build(-1);
};
/** A pointed tooth down from its root, `wide` across, flat side to +x. */
const tooth = (long: number, wide: number) =>
  solid(
    [
      [wide * 0.3, 0.04, wide / 2],
      [wide * 0.3, 0.04, -wide / 2],
      [-wide * 0.45, 0.04, 0],
      [0, -long, 0],
    ],
    [
      [0, 3, 1],
      [1, 3, 2],
      [2, 3, 0],
    ]
  );
const IVORY = 0xfff8e6;

/** Teeth round a mouth: from one corner over the front to the other. */
function bite(
  s: Sculpt,
  at: (k: number) => At,
  n: number,
  size: (k: number) => number,
  up: boolean
): void {
  for (let i = 0; i < n; i += 1) {
    const k = ((i + 0.5) / n) * 2 - 1;
    const [a, b] = [at(k - 0.04), at(k + 0.04)];
    const long = size(k);
    s.add(tooth(long, long * 0.72), IVORY, at(k), 1, [
      up ? Math.PI : 0,
      Math.atan2(b[0] - a[0], b[2] - a[2]) * (up ? -1 : 1),
      0,
    ]);
  }
}

/** A shark who learned to fly first. */
function shark(): PartModel {
  const s = new Sculpt();
  const BACK = 0x4f7288;
  const SKIN: Tint = (c, x, y, z, _nx, ny) =>
    c
      .set(BACK)
      .lerp(DEEP, 0.6 * smooth(0.4, 0.7, noise(x * 2.4, y * 2.4, z * 2.4)))
      .lerp(BELLY, smooth(-0.1, -0.42, ny));
  const HIDE = patchy(0x6e3f1e, 0x8f5a2e, 0.6, 0.3);

  // A flying jacket, zipped up, with its fleece.
  s.add(
    bend(ball(14, 10), (v) => {
      v.x *= 1 - 0.12 * v.y;
      v.z *= 1 - 0.16 * v.y;
    }),
    HIDE,
    [-0.15, 0.95, 0],
    [0.92, 1.05, 1.08]
  );
  s.add(
    crease(
      bend(hoop(0.68, 0.24, 13, 6).rotateX(Math.PI / 2), (v) => {
        const lump = 1 + 0.1 * noise(v.x * 5, v.y * 5, v.z * 5);
        v.set(v.x * lump, v.y * lump + 0.1 * v.x, v.z * lump);
      }),
      1.4
    ),
    0xf0e2c2,
    [0, 1.72, 0]
  );
  s.add(
    limb(
      [
        [0.72, 1.6, 0],
        [0.84, 1.1, 0],
        [0.74, 0.5, 0],
      ],
      0.05,
      2,
      4
    ),
    BRASS
  );
  s.add(
    hoop(0.9, 0.12, 16, 5),
    0x4a2a14,
    [-0.15, 0.32, 0],
    [0.92, 1.08, 1],
    [Math.PI / 2, 0, 0]
  );

  // The head: a long snout, and a jaw that is always pleased.
  s.within([0.06, 2.42, 0], [0, 0, 0.06], () => {
    s.add(
      crease(
        bend(ball(18, 11), (v) => {
          const f = Math.max(0, v.x);
          v.set(
            v.x * (v.x > 0 ? 1.5 : 0.92),
            v.y * (0.84 - 0.34 * f * f) + 0.1 * f,
            v.z * (0.9 - 0.24 * f * f)
          );
          if (v.y < -0.16) v.y = -0.16 + (v.y + 0.16) * 0.35;
        }),
        1.1
      ),
      SKIN
    );
    // Inside its mouth.
    s.add(ball(12, 6), 0x5a1420, [0.22, -0.4, 0], [0.95, 0.3, 0.68]);
    s.add(
      crease(
        bend(ball(16, 8), (v) => {
          const f = Math.max(0, v.x);
          v.set(
            v.x * 1.08,
            v.y * (v.y > 0 ? 0.1 : 0.42),
            v.z * (0.78 - 0.2 * f * f)
          );
        }),
        1
      ),
      (c, _x, _y, _z, _nx, ny) =>
        c.set(0xe6ecea).lerp(GUM, smooth(0.6, 0.9, ny)),
      [0.16, -0.72, 0],
      1,
      [0, 0, -0.14]
    );
    const lip =
      (long: number, wide: number, y: number, tilt: number) =>
      (k: number): At => {
        const a = k * 1.75;
        const x = Math.cos(a) * long;
        return [
          0.16 + x,
          y + tilt * x + 0.16 * Math.abs(k) ** 3,
          Math.sin(a) * wide,
        ];
      };
    bite(s, lip(1.12, 0.72, -0.22, 0.06), 15, () => 0.24, false);
    bite(s, lip(0.94, 0.68, -0.68, -0.14), 13, () => 0.2, true);
    sides((side) => {
      eye(s, [0.72, 0.28, side * 0.6], 0.19, [0, -side * 0.75, 0], 0xf6efd8);
      s.add(
        beam(0.42, 0.12, 0.2),
        DEEP.getHex(),
        [0.74, 0.43, side * 0.56],
        1,
        [0, -side * 0.62, -0.42]
      );
      s.add(
        ball(6, 4),
        0x1c2a34,
        [1.32, 0.12, side * 0.22],
        [0.06, 0.035, 0.05]
      );
      for (let i = 0; i < 2; i += 1)
        s.add(
          beam(0.05, 0.36, 0.06),
          0x243846,
          [-0.05 - i * 0.16, -0.24, side * (0.86 - i * 0.02)],
          1,
          [side * 0.25, 0, 0.18]
        );
    });
    // A leather flying cap: panels, a seam, flaps and a strap.
    s.add(
      sheet(
        (u, v) => {
          const a = u * TAU;
          const lift = v * 1.5;
          const [c, d] = [Math.cos(a), Math.sin(a)];
          const r = Math.cos(lift);
          const front = Math.max(0, c);
          return [
            -0.12 + c * r * (0.96 - 0.1 * front) - 0.05 * v,
            0.2 +
              0.24 * front * (1 - v) +
              Math.sin(lift) * 0.78 -
              0.32 * (1 - v) * Math.max(0, -c),
            -d * r * 0.98,
          ];
        },
        18,
        4,
        { thick: 0.08, isLoop: true, angle: 1 }
      ),
      HIDE
    );
    s.add(
      limb(
        [
          [0.52, 0.78, 0],
          [0.2, 0.92, 0],
          [-0.17, 0.96, 0],
          [-0.58, 0.82, 0],
          [-0.86, 0.58, 0],
          [-1.01, 0.22, 0],
          [-1.06, -0.1, 0],
        ],
        0.055,
        12,
        5
      ),
      0x4a2a14
    );
    sides((side) => {
      s.add(
        ball(10, 6),
        HIDE,
        [-0.34, -0.02, side * 0.94],
        [0.32, 0.46, 0.12],
        [side * 0.1, 0, 0.1]
      );
      s.add(drum(0.17, 0.15, 0.08, 10).rotateX(Math.PI / 2), BRASS, [
        -0.34,
        0.08,
        side * 1.05,
      ]);
      s.add(
        strap(
          [
            [-0.36, -0.36, side * 0.94],
            [-0.42, -0.75, side * 0.9],
            [-0.66, -0.98, side * 0.98],
          ],
          () => 0.07,
          5,
          0.03
        ),
        0x4a2a14
      );
    });
    goggles(s, [0.68, 0.74, 0], 0.86, 0.35, 0.72);
    s.add(
      limb(
        [
          [0.55, 0.76, 0.6],
          [0.1, 0.62, 0.8],
          [-0.62, 0.42, 0.78],
          [-1.04, 0.32, 0],
          [-0.62, 0.42, -0.78],
          [0.1, 0.62, -0.8],
          [0.55, 0.76, -0.6],
        ],
        0.08,
        14,
        4
      ),
      0x24180f
    );
  });

  sides((side) => {
    // Sleeves, fleece cuffs, and a fin on the wheel.
    s.add(
      limb(
        [
          [-0.1, 1.35, side * 0.82],
          [0.35, 0.95, side * 1.22],
          [0.95, 1.1, side * 1.05],
        ],
        [0.36, 0.27],
        6,
        7
      ),
      HIDE
    );
    s.add(hoop(0.26, 0.11, 9, 4), 0xf0e2c2, [0.98, 1.1, side * 1.04], 1, [
      0,
      Math.PI / 2 + side * 0.3,
      0,
    ]);
    s.add(
      crease(
        bend(ball(10, 6), (v) => {
          v.y *= 0.24;
          v.z *= 0.5 - 0.14 * v.x;
          v.y += 0.12 * v.x * v.x;
        }),
        1.2
      ),
      SKIN,
      [1.4, 1.42, side * 0.78],
      0.62,
      [side * 0.3, side * 0.65, 0.5]
    );
  });
  // The fin comes through the jacket, and the tail over the seat.
  s.add(
    crease(
      slab(
        [
          [0.5, 0],
          [0.2, 0.5],
          [-0.35, 0.95],
          [-0.62, 0.98],
          [-0.42, 0.55],
          [-0.4, 0],
        ],
        0.2,
        0.07
      ),
      0.8
    ),
    BACK,
    [-0.92, 1.32, 0],
    1,
    [0, 0, 0.75]
  );
  s.add(
    limb(
      [
        [-0.5, 0.5, 0],
        [-1.15, 0.42, 0],
        [-1.65, 0.8, 0],
      ],
      [0.5, 0.16],
      5,
      7
    ),
    SKIN
  );
  s.add(
    crease(
      slab(
        [
          [0.16, 0],
          [0.02, 0.5],
          [-0.42, 1.12],
          [-0.6, 1.1],
          [-0.42, 0.45],
          [-0.36, 0.05],
          [-0.6, -0.42],
          [-0.52, -0.56],
          [-0.1, -0.3],
        ],
        0.15,
        0.05
      ),
      0.8
    ),
    BACK,
    [-1.62, 0.78, 0],
    1,
    [0, 0, 0.12]
  );
  return { body: s.done(soft) };
}
const DEEP = new Color(0x35546a);
const BELLY = new Color(0xeef2ee);
const GUM = new Color(0xc85a6a);

/** Goggles pushed up on a forehead. */
function goggles(
  s: Sculpt,
  at: At,
  size: number,
  apart: number,
  tilt: number
): void {
  s.within(
    at,
    [0, 0, tilt],
    () => {
      sides((side) => {
        s.add(hoop(0.3, 0.09, 12, 4), BRASS, [0, 0, side * apart], 1, [
          0,
          Math.PI / 2 - side * 0.25,
          0,
        ]);
        s.add(
          ball(8, 5),
          patchy(0x2f6f86, 0x9fdce6, 0.3),
          [-0.02, 0, side * apart],
          [0.12, 0.27, 0.27],
          [0, -side * 0.25, 0]
        );
      });
      s.add(beam(0.12, 0.12, apart * 0.8), BRASS);
    },
    size
  );
}

/** Tin, 1957. The key is in the back. */
function robot(): PartModel {
  const s = new Sculpt();
  const TIN: Tint = (c, x, y, z, nx, ny, nz) => {
    metal(0x5fa7a4, 0.62)(c, x, y, z, nx, ny, nz);
    // Chipped along the corners.
    c.lerp(BARE, 0.75 * smooth(0.7, 0.78, noise(x * 5 + 2, y * 5, z * 5)));
  };
  const RED = metal(0xd0341c, 0.6);
  const STEEL = metal(0x7f8b93, 0.2);
  // The body: a tin box, rounded, with a skirt.
  const box = (h: number, w: number, d: number, r: number) =>
    crease(
      slab(rounded(h, w, r), d, 0.1)
        .rotateX(-Math.PI / 2)
        .rotateY(0),
      0.7
    );
  s.add(box(1.5, 1.86, 1.5, 0.3), TIN, [-0.1, 1.08, 0]);
  s.add(box(1.62, 1.98, 0.2, 0.32), RED, [-0.1, 0.36, 0]);
  s.add(box(1.4, 1.76, 0.18, 0.3), RED, [-0.1, 1.84, 0]);
  s.add(box(1.2, 1.4, 0.3, 0.3), STEEL, [-0.1, 0.2, 0]);
  // The panel: three dials, a row of lamps, a slot.
  s.add(beam(0.12, 1, 1.4, { worn: 0.3 }), 0xf0e2bc, [0.66, 1.16, 0]);
  for (const [z, turn] of [
    [-0.42, 0.8],
    [0, -0.5],
    [0.42, 2],
  ]) {
    s.within([0.73, 1.38, z], [0, 0, 0], () => {
      s.add(drum(0.18, 0.18, 0.07, 10).rotateZ(-Math.PI / 2), 0x23282b);
      s.add(drum(0.135, 0.135, 0.1, 10).rotateZ(-Math.PI / 2), 0xfdf6e0);
      s.add(beam(0.04, 0.13, 0.035), 0xd0341c, [0.055, 0.03, 0], 1, [
        turn,
        0,
        0,
      ]);
    });
  }
  for (let i = 0; i < 4; i += 1)
    s.add(beam(0.06, 0.05, 0.62), 0x3a4246, [0.72, 0.8 + i * 0.065, -0.24]);
  // The head turns on a collar.
  s.add(drum(0.42, 0.42, 0.2, 16), STEEL, [-0.05, 2.02, 0]);
  s.add(box(1.16, 1.42, 1, 0.3), TIN, [-0.05, 2.56, 0]);
  s.add(box(0.8, 1, 0.2, 0.28), RED, [-0.05, 3.1, 0]);
  s.add(beam(0.1, 0.42, 1.16, { worn: 0.4 }), 0x23282b, [0.54, 2.72, 0]);
  sides((side) => {
    s.add(hoop(0.18, 0.05, 12, 5), STEEL, [0.6, 2.72, side * 0.29], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
    // Ears.
    s.add(drum(0.24, 0.2, 0.16, 12).rotateX((side * Math.PI) / 2), RED, [
      -0.05,
      2.56,
      side * 0.78,
    ]);
    s.add(
      limb(
        [
          [-0.05, 2.56, side * 0.84],
          [-0.05, 2.62, side * 1.06],
          [-0.12, 3.1, side * 1.14],
        ],
        0.045,
        6,
        5
      ),
      STEEL
    );
  });
  // A grille for a mouth.
  s.add(beam(0.08, 0.3, 0.8, { worn: 0.3 }), 0x23282b, [0.52, 2.26, 0]);
  for (let i = 0; i < 6; i += 1)
    s.add(beam(0.06, 0.24, 0.05), STEEL, [0.57, 2.26, (i - 2.5) * 0.12]);
  s.add(drum(0.05, 0.04, 0.32, 6), STEEL, [-0.05, 3.28, 0]);

  const hose = (pts: At[], r: number, seg: number) =>
    s.add(
      limb(
        pts,
        (u) => r * (Math.round(u * seg) % 2 ? 1 : 0.72),
        seg,
        6,
        false,
        1.3
      ),
      STEEL
    );
  sides((side) => {
    s.add(drum(0.34, 0.26, 0.18, 14).rotateX((side * Math.PI) / 2), RED, [
      -0.1,
      1.5,
      side * 0.98,
    ]);
    hose(
      [
        [-0.1, 1.5, side * 1],
        [0.1, 1.2, side * 1.32],
        [0.7, 0.98, side * 1.24],
        [1.16, 1.3, side * 0.9],
      ],
      0.2,
      14
    );
    // Hands: a red cuff and a clamp round the wheel.
    s.within([1.2, 1.34, side * 0.86], [0, side * 0.55, 0.72], () => {
      s.add(
        turnedX(
          [
            [0.2, -0.1],
            [0.27, 0],
            [0.27, 0.16],
            [0.16, 0.24],
            [0, 0.24],
          ],
          12
        ),
        RED
      );
      for (const y of [1, -1])
        s.add(
          limb(
            [
              [0.18, y * 0.08, 0],
              [0.36, y * 0.25, 0],
              [0.58, y * 0.08, 0],
            ],
            0.075,
            6,
            6
          ),
          STEEL
        );
    });
    hose(
      [
        [0.3, 0.4, side * 0.5],
        [0.85, 0.52, side * 0.56],
        [1.25, 0.2, side * 0.56],
      ],
      0.23,
      10
    );
    s.add(beam(0.72, 0.3, 0.56, { worn: 0.35 }), RED, [1.5, 0.1, side * 0.56]);
  });
  // The key.
  s.add(drum(0.1, 0.1, 0.5, 8).rotateZ(Math.PI / 2), BRASS, [-1.05, 1.2, 0]);
  sides((side) =>
    s.add(
      hoop(0.27, 0.085, 12, 5),
      BRASS,
      [-1.34, 1.2, side * 0.3],
      [1, 1.15, 1],
      [0, Math.PI / 2, 0]
    )
  );
  s.add(beam(0.16, 0.2, 0.3), BRASS, [-1.32, 1.2, 0]);
  for (const y of [0.7, 1.64])
    for (const z of [-0.68, 0.68])
      s.add(ball(6, 4), STEEL, [-0.86, y, z], [0.05, 0.075, 0.075]);
  return {
    body: s.done(soft),
    glow: glowing((g) => {
      sides((side) => {
        g.add(
          ball(10, 6),
          (c, _x, y, z) =>
            c.set(0xfff6c0).lerp(EYES, smooth(0.04, 0.16, Math.hypot(y, z))),
          [0.6, 2.72, side * 0.29],
          [0.07, 0.165, 0.165]
        );
        g.add(ball(6, 4), 0xff5a30, [-0.12, 3.12, side * 1.14], 0.085);
      });
      g.add(ball(8, 6), 0xff5a30, [-0.05, 3.48, 0], 0.13);
      [0xff4a30, 0xffc22e, 0x5fe06a].forEach((x, i) =>
        g.add(ball(6, 4), x, [0.73, 0.98, 0.2 + i * 0.19], [0.05, 0.07, 0.07])
      );
    }),
  };
}
const BARE = new Color(0xb9c2c4);
const EYES = new Color(0xffa41e);
/** Turned round x: [radius, x], the back end first. */
const turnedX = (line: [number, number][], n = 14, angle = 0.6) =>
  lathe(line, n, angle).rotateZ(-Math.PI / 2);
/** A box's outline with round corners, anticlockwise. */
function rounded(w: number, h: number, r: number): [number, number][] {
  const p: [number, number][] = [];
  for (let q = 0; q < 4; q += 1)
    for (let i = 0; i <= 2; i += 1) {
      const a = (q + i / 2) * (Math.PI / 2);
      const [x, y] = [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ][q];
      p.push([
        x * (w / 2 - r) + Math.cos(a) * r,
        y * (h / 2 - r) + Math.sin(a) * r,
      ]);
    }
  return p;
}

/** A small step for a man, and a long way to the shops. */
function spaceman(): PartModel {
  const s = new Sculpt();
  const SUIT = patchy(0xd9dde0, 0xf7f7f2, 0.6, 0.3);
  const GREY = 0x8d979e;
  const ORANGE = 0xe8501c;
  s.add(ball(14, 10), SUIT, [-0.05, 0.95, 0], [0.86, 0.98, 0.96]);
  s.add(
    hoop(0.84, 0.08, 16, 4),
    GREY,
    [-0.05, 0.62, 0],
    [0.98, 1.08, 1],
    [Math.PI / 2, 0, 0]
  );
  // The neck ring, and the helmet locked on to it.
  s.add(
    lathe(
      [
        [0.78, -0.12],
        [0.82, 0],
        [0.8, 0.14],
        [0.7, 0.18],
      ],
      18
    ),
    metal(0xb9c4cb, 0.2),
    [0, 1.72, 0]
  );
  s.add(ball(18, 11), SUIT, [0, 2.5, 0], [0.98, 0.94, 0.98]);
  // The visor: a gold bubble in a rim, with the sea bed in it.
  s.add(
    crease(
      sheet(
        (u, v) => {
          const a = (0.5 - u) * 2.36;
          const b = (v - 0.5) * 1.34;
          const k = 1 + 0.05 * Math.cos(a * 1.2) * Math.cos(b * 2);
          const x = Math.abs((u - 0.5) * 2) ** 3;
          const y = b * (1 - 0.28 * x) + 0.02;
          return [
            Math.cos(a) * Math.cos(y) * 1.02 * k,
            Math.sin(y) * 0.98 * k,
            Math.sin(a) * Math.cos(y) * 1.02 * k,
          ];
        },
        14,
        8,
        { thick: 0, angle: 1 }
      ),
      1
    ),
    VISOR,
    [0, 2.5, 0]
  );
  const rim: At[] = Array.from({ length: 24 }, (_, i) => {
    const t = (i / 24) * TAU;
    const sq = (x: number) => Math.sign(x) * Math.abs(x) ** 0.6;
    const a = sq(Math.cos(t)) * 1.27;
    const y = sq(Math.sin(t)) * 0.72 * (1 - 0.28 * Math.abs(a / 1.27) ** 3);
    return [
      Math.cos(a) * Math.cos(y) * 1.0,
      2.5 + Math.sin(y) * 0.97,
      Math.sin(a) * Math.cos(y) * 1.0,
    ];
  });
  s.add(limb(rim, 0.1, 30, 5, true), GREY);
  // A glint.
  s.add(
    ball(8, 5),
    0xfffbe8,
    [0.83, 2.83, 0.44],
    [0.05, 0.06, 0.17],
    [0.5, -0.5, 0.35]
  );
  sides((side) => {
    s.add(drum(0.26, 0.22, 0.14, 14).rotateX((side * Math.PI) / 2), GREY, [
      -0.16,
      2.5,
      side * 0.98,
    ]);
    // Arms with bellows at the elbow, gloves on the wheel.
    s.add(
      limb(
        [
          [-0.05, 1.4, side * 0.74],
          [0.4, 1, side * 1.18],
          [1.05, 1.08, side * 1.02],
          [1.42, 1.36, side * 0.68],
        ],
        (u) =>
          0.33 -
          0.08 * u +
          (Math.abs(u - 0.45) < 0.16 ? 0.035 * Math.cos(u * 100) : 0),
        10,
        7
      ),
      SUIT
    );
    s.add(
      hoop(0.335, 0.07, 12, 4),
      ORANGE,
      [0.12, 1.2, side * 0.97],
      [1, 1, 1.4],
      [0, side * 0.9 + Math.PI / 2, 0.6]
    );
    s.add(hoop(0.25, 0.07, 10, 4), GREY, [1.24, 1.2, side * 0.86], 1, [
      0,
      side * 0.75 + Math.PI / 2,
      0.5,
    ]);
    s.add(ball(10, 6), 0x59626a, [1.56, 1.48, side * 0.58], [0.26, 0.22, 0.26]);
    s.add(
      limb(
        [
          [0.05, 0.4, side * 0.45],
          [0.85, 0.62, side * 0.6],
          [1.3, 0.2, side * 0.6],
        ],
        [0.4, 0.31],
        6,
        7
      ),
      SUIT
    );
    s.add(ball(10, 7), 0x59626a, [1.48, 0.06, side * 0.6], [0.46, 0.27, 0.32]);
    s.add(hoop(0.36, 0.07, 12, 4), ORANGE, [1.14, 0.36, side * 0.6], 1, [
      0,
      Math.PI / 2,
      0.8,
    ]);
  });
  // The box on the front, with things to press.
  s.add(
    beam(0.3, 0.5, 0.82, { worn: 0.25 }),
    0xb9c1c6,
    [0.8, 1.22, 0],
    1,
    [0, 0, 0.12]
  );
  [ORANGE, 0xf6c22e, 0x2f8fd0].forEach((x, i) =>
    s.add(ball(6, 4), x, [0.95, 1.32, (i - 1) * 0.23], [0.06, 0.08, 0.08])
  );
  s.add(beam(0.06, 0.1, 0.56), 0x23282b, [0.97, 1.1, 0]);
  // The pack, which is most of what the player sees: tanks, a stripe, hoses.
  s.add(beam(0.62, 1.5, 1.5, { worn: 0.22 }), 0xe4e6e4, [-1.06, 1.3, 0]);
  s.add(beam(0.66, 0.2, 1.53, { worn: 0.3 }), ORANGE, [-1.07, 1.62, 0]);
  s.add(beam(0.1, 0.42, 0.7, { worn: 0.3 }), GREY, [-1.37, 1.14, 0]);
  for (let i = 0; i < 4; i += 1)
    s.add(beam(0.06, 0.05, 0.56), 0x3a4246, [-1.42, 1 + i * 0.095, 0]);
  sides((side) => {
    s.add(
      lathe(
        [
          [0, -0.62],
          [0.17, -0.54],
          [0.2, -0.4],
          [0.2, 0.4],
          [0.14, 0.54],
          [0, 0.6],
        ],
        9,
        0.9
      ),
      metal(0xb9c4cb, 0.2),
      [-1.12, 1.22, side * 0.9]
    );
    s.add(drum(0.2, 0.12, 0.24, 10), 0x3a4246, [-1.1, 0.46, side * 0.46]);
    s.add(
      limb(
        [
          [-1, 2, side * 0.42],
          [-0.9, 2.32, side * 0.74],
          [-0.35, 2.12, side * 1.02],
          [0.2, 1.66, side * 0.9],
          [0.66, 1.34, side * 0.5],
        ],
        0.08,
        12,
        5
      ),
      (c, _x, y) => c.set(Math.sin(y * 40) > 0 ? 0x3a4246 : 0x59626a)
    );
  });
  s.add(drum(0.035, 0.03, 0.9, 5), GREY, [-1.2, 2.4, 0.56]);
  s.add(ball(8, 6), ORANGE, [-1.2, 2.88, 0.56], 0.09);
  return { body: s.done(soft) };
}
/** Gold, with a horizon in it. */
const VISOR: Tint = (c, _x, y, z) => {
  const h = y + 0.05 * Math.sin(z * 7);
  c.set(0x7a3c08)
    .lerp(AMBER, smooth(-0.5, -0.02, h))
    .lerp(LIGHT, smooth(0, 0.1, h) * smooth(0.8, 0.15, h));
};
const AMBER = new Color(0xe8920c);
const LIGHT = new Color(0xffd766);

/** Tiny arms, big plans. */
function dino(): PartModel {
  const s = new Sculpt();
  const HIDE: Tint = (c, x, y, z, nx, ny) => {
    c.set(0x5c8a34).lerp(
      MOSS,
      smooth(0.42, 0.62, noise(x * 1.8 + 4, y * 1.8, z * 1.8))
    );
    c.lerp(CREAM, smooth(0.35, 0.8, nx * 0.8 - ny * 0.6 + 0.1));
  };
  const SNOUT: Tint = (c, x, y, z, _nx, ny) => {
    c.set(0x5c8a34).lerp(
      MOSS,
      smooth(0.42, 0.62, noise(x * 1.8 + 4, y * 1.8, z * 1.8))
    );
    c.lerp(CREAM, smooth(-0.2, -0.7, ny));
  };
  // The body leans on the wheel, or the arms would never reach.
  s.add(
    limb(
      [
        [-0.35, 0.05, 0],
        [-0.35, 0.75, 0],
        [-0.12, 1.45, 0],
        [0.1, 2.1, 0],
      ],
      (u) => 1.02 - 0.42 * smooth(0.25, 1, u) - 0.3 * smooth(0.15, 0, u),
      8,
      12
    ),
    HIDE
  );
  s.within([0.16, 2.42, 0], [0, 0, 0.04], () => {
    s.add(ball(12, 8), SNOUT, [-0.05, 0.1, 0], [0.84, 0.72, 0.8]);
    // The top of the snout is a box with its corners rubbed off.
    s.add(
      crease(
        bend(ball(18, 10), (v) => {
          const sq = (x: number) => Math.sign(x) * Math.abs(x) ** 0.72;
          v.set(sq(v.x) * 0.86, sq(v.y) * 0.36, sq(v.z) * (0.6 - 0.06 * v.x));
          v.y += 0.07 * smooth(0.4, 0.8, v.x);
          if (v.y < -0.14) v.y = -0.14;
        }),
        0.9
      ),
      SNOUT,
      [0.78, 0.02, 0]
    );
    s.add(ball(12, 6), 0x6a1a22, [0.5, -0.24, 0], [0.86, 0.24, 0.5]);
    s.add(
      crease(
        bend(ball(16, 8), (v) => {
          const sq = (x: number) => Math.sign(x) * Math.abs(x) ** 0.75;
          v.set(sq(v.x) * 0.84, v.y * (v.y > 0 ? 0.08 : 0.26), sq(v.z) * 0.53);
        }),
        0.9
      ),
      (c, x, y, z, nx, ny, nz) => {
        SNOUT(c, x, y, z, nx, ny, nz);
        c.lerp(GUM, smooth(0.7, 0.95, ny));
      },
      [0.64, -0.5, 0],
      1,
      [0, 0, -0.16]
    );
    const mouth =
      (long: number, wide: number, y: number, tilt: number) =>
      (k: number): At => {
        // Down one side, across the front, and back.
        const a = k * 1.7;
        const sq = (x: number) => Math.sign(x) * Math.abs(x) ** 0.6;
        const x = sq(Math.cos(a)) * long;
        return [0.62 + x, y + tilt * x, sq(Math.sin(a)) * wide];
      };
    bite(
      s,
      mouth(0.88, 0.5, -0.1, 0),
      14,
      (k) => 0.2 + 0.09 * Math.abs(Math.sin(k * 9)),
      false
    );
    bite(s, mouth(0.76, 0.45, -0.44, -0.16), 12, () => 0.18, true);
    sides((side) => {
      s.add(ball(8, 5), 0x4c7429, [1.5, 0.36, side * 0.26], [0.17, 0.11, 0.13]);
      s.add(
        ball(6, 4),
        0x1a2410,
        [1.62, 0.38, side * 0.28],
        [0.06, 0.05, 0.05]
      );
      eye(s, [0.62, 0.42, side * 0.45], 0.21, [0, -side * 0.45, 0], 0xffd23c);
      s.add(beam(0.42, 0.13, 0.26), 0x3c5e22, [0.66, 0.63, side * 0.46], 1, [
        side * 0.2,
        -side * 0.3,
        -0.3,
      ]);
    });
    // A racing helmet, open at the front, with a stripe and a number.
    s.add(
      sheet(
        (u, v) => {
          const a = u * TAU;
          const c = Math.cos(a);
          const low = -0.5 + 1.12 * smooth(-0.1, 0.75, c);
          const t = low + (Math.PI / 2 - low) * v;
          const r = Math.cos(t);
          return [
            -0.14 + c * r * 1.02,
            0.18 + Math.sin(t) * 0.92,
            -Math.sin(a) * r * 1.04,
          ];
        },
        20,
        5,
        { thick: 0.1, isLoop: true, angle: 1 }
      ),
      0xd8301c
    );
    // The stripe: over the top from the brow to the neck.
    for (const [half, out, hex] of [
      [0.24, 0.012, 0x1c2226],
      [0.15, 0.03, 0xfaf4e4],
    ])
      s.add(
        sheet(
          (u, v) => {
            const t = 0.66 + v * 2.86;
            return [
              -0.14 + Math.cos(t) * (1.02 + out),
              0.18 + Math.sin(t) * (0.92 + out),
              (0.5 - u) * 2 * half * (1 - 0.1 * v),
            ];
          },
          1,
          12,
          { thick: 0, angle: 1 }
        ),
        hex
      );
    // Its peak, and a round number on each side.
    s.add(
      sheet(
        (u, v) => {
          const a = (0.5 - u) * 1.9;
          return [
            -0.14 + Math.cos(a) * (0.76 + 0.42 * v),
            0.8 + 0.03 * v - 0.14 * a * a,
            Math.sin(a) * (0.8 + 0.12 * v),
          ];
        },
        10,
        2,
        { thick: 0.08, angle: 0.8 }
      ),
      0x1c2226
    );
    sides((side) =>
      s.within(
        [-0.28, 0.42, side * 1.0],
        [side * (Math.PI / 2 - 0.24), 0, 0],
        () => {
          s.add(drum(0.34, 0.33, 0.1, 16), 0xfaf4e4);
          s.add(beam(0.1, 0.14, 0.36), 0x1c2226, [0, 0.02, 0]);
        }
      )
    );
    // The strap under its chin.
    s.add(
      limb(
        [
          [0.02, 0.05, 0.95],
          [0.12, -0.45, 0.7],
          [0.16, -0.66, 0],
          [0.12, -0.45, -0.7],
          [0.02, 0.05, -0.95],
        ],
        0.06,
        10,
        4
      ),
      0x1c2226
    );
  });
  sides((side) => {
    // The arms. They reach. Just.
    s.add(
      limb(
        [
          [0.35, 1.5, side * 0.46],
          [0.8, 1.22, side * 0.62],
          [1.3, 1.45, side * 0.46],
        ],
        [0.17, 0.1],
        8,
        7
      ),
      0x5c8a34
    );
    for (const [dy, dz] of [
      [0.1, 0.09],
      [-0.03, -0.1],
    ])
      s.add(
        limb(
          [
            [1.27, 1.44, side * 0.46],
            [1.46, 1.52 + dy, side * (0.46 + dz)],
            [1.6, 1.43 + dy, side * (0.46 + dz)],
          ],
          [0.075, 0.03],
          3,
          4
        ),
        0xf0e2bc
      );
    // Legs like a chicken's, if the chicken was four tons.
    s.add(
      crease(
        bend(ball(10, 7), (v) => {
          v.y *= 1 - 0.2 * v.x;
        }),
        1.2
      ),
      HIDE,
      [0.05, 0.5, side * 0.82],
      [0.78, 0.52, 0.42]
    );
    s.add(
      limb(
        [
          [0.6, 0.5, side * 0.88],
          [1.05, 0.52, side * 0.9],
          [1.3, 0.12, side * 0.9],
        ],
        [0.3, 0.17],
        6,
        7
      ),
      0x5c8a34
    );
    for (const z of [-0.18, 0, 0.18]) {
      s.add(
        ball(6, 4),
        0x5c8a34,
        [1.48, 0.1, side * 0.9 + z],
        [0.27, 0.12, 0.1]
      );
      s.add(drum(0.07, 0.005, 0.2, 5).rotateZ(-Math.PI / 2), 0xf0e2bc, [
        1.78,
        0.07,
        side * 0.9 + z * 1.15,
      ]);
    }
  });
  // The tail, over the back of the seat, and plates down its spine.
  s.add(
    limb(
      [
        [-0.5, 0.45, 0],
        [-1.2, 0.55, 0.06],
        [-1.75, 1.1, 0.2],
        [-2, 1.75, 0.3],
        [-1.8, 2.15, 0.3],
      ],
      [0.62, 0.05],
      9,
      7
    ),
    HIDE_BACK
  );
  for (const [x, y, z, size, turn] of [
    [-0.62, 1.95, 0, 0.3, 0.6],
    [-0.98, 1.5, 0, 0.36, 0.85],
    [-1.25, 1.1, 0.04, 0.34, 0.5],
    [-1.5, 1.32, 0.12, 0.27, -0.2],
    [-1.72, 1.62, 0.21, 0.2, -0.6],
  ])
    s.add(
      crease(
        slab(
          [
            [size, -0.1],
            [size * 0.35, size * 0.9],
            [-size * 0.5, size * 1.25],
            [-size * 0.8, -0.1],
          ],
          0.14,
          0.045
        ),
        0.6
      ),
      fade(0, 0xc8501c, 0.4, 0xf08c2a),
      [x, y, z],
      1,
      [0, 0, turn]
    );
  return { body: s.done(soft) };
}
const MOSS = new Color(0x3d6a26);
const CREAM = new Color(0xe6dc9e);
const HIDE_BACK: Tint = (c, x, y, z, _nx, ny) =>
  c
    .set(0x5c8a34)
    .lerp(MOSS, smooth(0.35, 0.5, noise(x * 2.2 + 4, y * 2.2, z * 2.2)))
    .lerp(CREAM, smooth(-0.3, -0.8, ny));

export const buildWho: BuildWho = {
  ...buildDriver,
  shark,
  robot,
  spaceman,
  dino,
};
