import { BoxGeometry, BufferAttribute } from "three";
import {
  ball,
  beam,
  BRASS,
  CHROME,
  crisp,
  drum,
  fade,
  lathe,
  limb,
  metal,
  noise,
  patchy,
  sheet,
  smooth,
  type Tint,
} from "../models/kit";
import { button, mould, rounded, slab, soft, starShape, toy } from "./bits";

/** What stands about in crowds, waiting to be driven into. */

const RED = 0xd2201f;

/** Colours by height, with clean edges: the first whose top is above. */
const bands =
  (...rows: [top: number, color: number][]): Tint =>
  (c, _x, y) =>
    c.set((rows.find(([top]) => y < top) ?? rows[rows.length - 1])[1]);

export const pin = toy(
  "pin",
  (s) => {
    const line: [number, number][] = [
      [0, 0],
      [0.92, 0],
      [1.06, 0.14],
      [1.36, 1.3],
      [1.6, 2.7],
      [1.5, 3.9],
      [1.1, 5.1],
      [0.77, 6],
      [0.68, 6.5],
      [0.71, 6.72],
      [0.78, 7.05],
      [0.86, 7.27],
      [1, 7.8],
      [0.94, 8.4],
      [0.6, 8.85],
      [0, 9],
    ];
    s.add(
      crisp(lathe(line, 18, 0.9)),
      bands(
        [0.1, 0x8d8a80],
        [5.95, 0xf7f2e4],
        [6.45, RED],
        [6.7, 0xf7f2e4],
        [7, RED],
        [9, 0xf7f2e4]
      )
    );
  },
  { grain: 0.05 }
);

const WOOD = patchy(0xb27a3e, 0xd19a57, 1.3, 0.35);
const POST = patchy(0x8a5626, 0xa56c33, 1.3, 0.35);

export const crate = toy("crate", (s) => {
  s.add(drum(3, 3, 4.2, 4), 0x3a2412, [0, 2.5, 0], 1, [0, Math.PI / 4, 0]);
  // Four boards a side, across; the lid's and the floor's run along.
  for (let i = 0; i < 4; i += 1) {
    const at = (i - 1.5) * 1.02;
    const deep = i % 2 ? 4.62 : 4.54;
    s.add(new BoxGeometry(deep, 0.92, 4.2), WOOD, [0, 2.5 + at, 0]);
    s.add(new BoxGeometry(4.2, 0.9, deep - 0.03), WOOD, [0, 2.5 + at, 0]);
    s.add(new BoxGeometry(0.92, deep, 4.2), WOOD, [at, 2.5, 0]);
  }
  const o = 2.12;
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      s.add(soft(0.8, 5, 0.8, 0.12), POST, [a * 2.1, 2.5, b * 2.1]);
      s.add(soft(3.5, 0.72, 0.72, 0.1), POST, [0, 2.5 + a * o, b * o]);
      s.add(soft(0.72, 0.72, 3.5, 0.1), POST, [b * o, 2.5 + a * o, 0]);
    }
  for (const a of [0, 1, 2, 3])
    s.within([0, 2.5, 0], [0, (a * Math.PI) / 2, 0], () => {
      s.add(beam(5.4, 0.66, 0.3), POST, [0, 0, 2.3], 1, [0, 0, 0.785]);
    });
});

export const barrel = toy("barrel", (s) => {
  const out = (y: number) => 1.62 + 0.4 * (1 - ((y - 2.8) / 2.8) ** 2);
  const [dark, pale] = [0x8d4f22, 0xb87236];
  s.add(
    crisp(
      lathe(
        [
          [0, 0.3],
          [out(0) - 0.24, 0.3],
          [out(0) - 0.2, 0],
          [out(0), 0],
          ...[1.1, 2.2, 3.4, 4.5].map((y): [number, number] => [out(y), y]),
          [out(5.6), 5.6],
          [out(5.6) - 0.2, 5.6],
          [out(5.6) - 0.24, 5.3],
          [0, 5.3],
        ],
        16,
        0.7
      )
    ),
    (c, x, y, z) => {
      const i = Math.floor((Math.atan2(z, x) / Math.PI) * 8 + 8.01);
      const isLid = Math.hypot(x, z) < 1.3;
      c.set(dark).lerp(
        c.clone().set(pale),
        isLid ? 0.55 : noise(i * 3.7, 2, 5)
      );
      if (isLid)
        c.multiplyScalar(0.85 + 0.3 * noise(Math.floor(x * 1.6) * 3, 1, 1));
    }
  );
  const iron = metal(0x4c5a6b, 0.2);
  for (const [y, h] of [
    [0.34, 0.5],
    [1.5, 0.42],
    [4.1, 0.42],
    [5.26, 0.5],
  ])
    s.add(
      lathe(
        [
          [out(y - h / 2) - 0.02, y - h / 2],
          [out(y - h / 2) + 0.09, y - h / 2],
          [out(y + h / 2) + 0.09, y + h / 2],
          [out(y + h / 2) - 0.02, y + h / 2],
        ],
        16,
        0.6
      ),
      iron
    );
  // The bung.
  s.add(button(0.3, 0.09, 8), 0x3a1f0c, [out(2.8) - 0.02, 2.8, 0], 1, [
    0,
    0,
    -Math.PI / 2,
  ]);
});

export const cone = toy(
  "cone",
  (s) => {
    const ORANGE = 0xf2560c;
    s.add(soft(3, 0.36, 3, 0.14), 0x2a2c30, [0, 0.18, 0]);
    s.add(soft(2.6, 0.2, 2.6, 0.09), ORANGE, [0, 0.42, 0]);
    s.add(
      crisp(
        lathe(
          [
            [1.24, 0.48],
            [1.16, 0.62],
            [1.05, 1.02],
            [0.99, 1.04],
            [0.82, 1.72],
            [0.86, 1.75],
            [0.7, 2.34],
            [0.65, 2.36],
            [0.55, 2.74],
            [0.58, 2.77],
            [0.47, 3.18],
            [0.42, 3.2],
            [0.27, 3.86],
            [0.2, 4],
            [0.12, 3.96],
            [0.1, 3.6],
            [0, 3.6],
          ],
          18,
          0.9
        )
      ),
      bands(
        [1.03, ORANGE],
        [1.73, 0xf8f6ee],
        [2.35, ORANGE],
        [2.755, 0xf8f6ee],
        [9, ORANGE]
      )
    );
  },
  { grain: 0.05 }
);

const SPOTS: Record<number, [number, number][]> = {
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};
export const domino = toy(
  "domino",
  (s) => {
    s.add(
      soft(1.4, 12, 6.4, 0.24),
      patchy(0xf3e8cc, 0xfbf3df, 3, 0.4),
      [0, 6, 0]
    );
    for (const side of [-1, 1])
      s.within([0, 6, 0], [0, side > 0 ? 0 : Math.PI, 0], () => {
        s.add(soft(0.12, 0.22, 5.2, 0.05), 0x2b2320, [0.69, 0, 0]);
        s.add(button(0.42, 0.2, 10), BRASS, [0.68, 0, 0], 1, [
          0,
          0,
          -Math.PI / 2,
        ]);
        for (const [n, y] of [
          [5, 3],
          [3, -3],
        ])
          for (const [a, b] of SPOTS[n])
            s.add(
              button(0.62, 0.09, 12),
              0x1d1a1c,
              [0.69, y + b * 1.65, a * 1.75],
              1,
              [0, 0, -Math.PI / 2]
            );
      });
  },
  { grain: 0.05 }
);

export const tyre = toy("tyre", (s) => {
  const R = 2.55;
  s.add(
    crisp(
      lathe(
        [
          [1.5, 0.42],
          [1.62, 0.2],
          [1.86, 0.08],
          [1.98, 0.05],
          [2.22, 0.1],
          [R, 0.42],
          [R, 1.58],
          [2.22, 1.9],
          [1.98, 1.95],
          [1.86, 1.92],
          [1.62, 1.8],
          [1.5, 1.58],
          [1.42, 1],
          [1.5, 0.42],
        ],
        20,
        0.8
      )
    ),
    (c, x, _y, z) => {
      const r = Math.hypot(x, z);
      c.set(r > 1.96 && r < 2.24 ? 0xf0eadc : r < 1.52 ? 0x15161a : 0x26282d);
    }
  );
  for (let i = 0; i < 16; i += 1)
    for (const up of [-1, 1]) {
      const a = ((i + up / 4) / 16) * Math.PI * 2;
      s.within([0, 1 + up * 0.36, 0], [0, -a, 0], () =>
        s.add(new BoxGeometry(0.3, 0.86, 0.56), 0x3a3d44, [R - 0.03, 0, 0], 1, [
          up * 0.5,
          0,
          0,
        ])
      );
    }
});

export const gnome = toy(
  "gnome",
  (s) => {
    const [BLUE, SKIN, BEARD, HAT] = [0x2c66c0, 0xe39b74, 0xf4efe2, 0xc9201c];
    for (const z of [-1, 1])
      s.add(
        mould(ball(7, 4), (v) =>
          v.set(v.x * 0.86, Math.max(-0.4, v.y) * 0.6, v.z * 0.52)
        ),
        0x4a2c18,
        [0.24, 0.24, z * 0.56]
      );
    s.add(
      crisp(
        lathe(
          [
            [0, 0.42],
            [1.02, 0.42],
            [1.18, 1.18],
            [1.16, 1.42],
            [0.98, 2.1],
            [0.6, 2.62],
          ],
          12,
          0.9
        )
      ),
      bands([1.18, BLUE], [1.4, 0x2a1a10], [9, BLUE])
    );
    s.add(beam(0.16, 0.42, 0.5), BRASS, [1.16, 1.3, 0]);
    // A face like a potato, and a beard down to the belt.
    s.add(ball(9, 6), SKIN, [0.04, 3.05, 0], [0.8, 0.8, 0.8]);
    s.add(
      mould(ball(9, 6), (v) => {
        const down = Math.max(0, -v.y);
        v.set(
          v.x * (0.6 - 0.25 * down),
          v.y * (0.5 + 0.75 * down),
          v.z * (0.84 - 0.6 * down * down)
        );
      }),
      BEARD,
      [0.52, 2.56, 0]
    );
    for (const z of [-1, 1]) {
      s.add(ball(6, 4), 0xffffff, [0.72, 3.2, z * 0.27], [0.12, 0.16, 0.18]);
      s.add(ball(5, 3), 0x14100e, [0.82, 3.17, z * 0.24], [0.05, 0.09, 0.08]);
      // Not pleased.
      s.add(beam(0.3, 0.17, 0.56), BEARD, [0.8, 3.4, z * 0.32], 1, [
        z * -0.45,
        0,
        0,
      ]);
      s.add(ball(5, 4), SKIN, [0, 3.05, z * 0.82], [0.16, 0.24, 0.12]);
    }
    s.add(ball(7, 5), 0xe0704e, [0.94, 2.98, 0], [0.27, 0.23, 0.27]);
    // Arms folded, and staying folded.
    const arm = (z: number, up: number, out: number) => {
      s.add(
        limb(
          [
            [0, 2.3, z * 0.7],
            [0.1, 1.95, z * 1.2],
            [0.72, 1.62 + up, z * 1.14],
            [1.18 + out, 1.66 + up, z * 0.4],
            [1.14 + out, 1.78 + up, z * -0.42],
          ],
          [0.36, 0.25],
          6,
          6
        ),
        0x255aae
      );
      s.add(
        ball(6, 4),
        SKIN,
        [1.12 + out * 2, 1.82 + up, z * -0.62],
        [0.22, 0.24, 0.26]
      );
    };
    arm(1, 0.16, -0.02);
    arm(-1, -0.06, 0.1);
    s.add(
      mould(
        lathe(
          [
            [0.7, 3.5],
            [1.02, 3.44],
            [1.02, 3.62],
            [0.8, 3.8],
            [0.56, 4.4],
            [0.3, 5],
            [0, 5.4],
          ],
          12,
          0.9
        ),
        (v) => {
          const k = smooth(4, 5.4, v.y);
          v.x -= 0.6 * k + 0.1;
          v.y -= 0.24 * k - 0.12 * v.x * (1 - k);
        }
      ),
      HAT
    );
  },
  { cell: 0.24, grain: 0.08 }
);

export const flamingo = toy(
  "flamingo",
  (s) => {
    const [PINK, DEEP] = [0xf2578c, 0xd42a66];
    s.add(
      mould(ball(14, 9), (v) => {
        const back = Math.max(0, -v.x);
        v.set(
          v.x * 1.5 - 0.25 * back * back,
          v.y * (0.98 - 0.45 * back) + 0.5 * back * back,
          v.z * (0.84 - 0.5 * back)
        );
      }),
      fade(-0.8, DEEP, 0.4, PINK),
      [-0.15, 4.3, 0]
    );
    s.add(
      limb(
        [
          [0.9, 4.5, 0],
          [1.5, 5.1, 0],
          [1.15, 6, 0],
          [0.75, 6.8, 0],
          [1.05, 7.55, 0],
          [1.6, 7.5, 0],
        ],
        (u) => 0.24 + 0.26 * (1 - u) ** 3,
        13,
        7
      ),
      PINK
    );
    s.add(ball(9, 7), PINK, [1.52, 7.5, 0], [0.5, 0.4, 0.36]);
    s.add(
      crisp(
        limb(
          [
            [1.86, 7.5, 0],
            [2.18, 7.36, 0],
            [2.3, 7.08, 0],
            [2.24, 6.8, 0],
          ],
          (u) => 0.26 - 0.2 * u * u,
          4,
          7
        )
      ),
      (c, _x, y) => c.set(y < 7.16 ? 0x17151a : 0xf7e6cf)
    );
    for (const z of [-1, 1]) {
      s.add(ball(6, 4), 0xffffff, [1.66, 7.62, z * 0.3], [0.13, 0.14, 0.08]);
      s.add(ball(5, 3), 0x101014, [1.69, 7.62, z * 0.36], [0.07, 0.08, 0.05]);
      // Pressed-out plastic feathers.
      for (let i = 0; i < 2; i += 1)
        s.add(
          mould(ball(8, 5), (v) =>
            v.set(
              v.x * (0.95 - 0.12 * i),
              v.y * 0.3 + 0.24 * Math.max(0, -v.x) ** 2,
              v.z * 0.14
            )
          ),
          i % 2 ? PINK : 0xf77aa5,
          [-0.35 - 0.2 * i, 4.72 - i * 0.34, z * (0.76 - i * 0.02)],
          1,
          [z * -0.12, 0, 0]
        );
      s.add(
        limb(
          [
            [-0.1, 3.7, z * 0.26],
            [-0.1, 2, z * 0.3],
            [0.05, 0, z * 0.34],
          ],
          0.09,
          3,
          5
        ),
        metal(0x6b7178, 0.3)
      );
    }
  },
  { cell: 0.24, grain: 0.05, shade: [0.6, 0.3, 0.42] }
);

export const fridge = toy(
  "fridge",
  (s) => {
    const [MINT, PALE] = [0x3fb9c4, 0x55cbd4];
    s.add(slab(rounded(5, 8.6, 1.1), 3.3, 0.28, 3), MINT, [-0.35, 4.7, 0]);
    // Two doors, each a fat pillow, a dark line round them.
    s.add(slab(rounded(4.7, 8.3, 1), 0.2, 0, 1), 0x20302f, [1.33, 4.7, 0]);
    s.add(slab(rounded(4.86, 2.5, 0.9), 0.66, 0.26, 3), PALE, [1.66, 7.65, 0]);
    s.add(slab(rounded(4.86, 5.7, 0.9), 0.66, 0.26, 3), PALE, [1.66, 3.36, 0]);
    // Handles you could pull a lorry with.
    for (const [y, h] of [
      [7.45, 1.3],
      [4.9, 2.1],
    ]) {
      s.add(soft(0.3, h, 0.42, 0.12), CHROME, [2.3, y, 1.75]);
      for (const k of [-1, 1])
        s.add(beam(0.4, 0.3, 0.3), CHROME, [
          2.05,
          y + k * (h / 2 - 0.24),
          1.75,
        ]);
    }
    s.add(soft(0.14, 0.34, 1.7, 0.06), CHROME, [2.02, 7.9, -0.7]);
    // Magnets, and somebody's drawing of a fish.
    s.add(
      slab(starShape(0.55), 0.16, 0.05),
      0xffc52e,
      [2.06, 5.3, -1.2],
      1,
      [0.2, 0, 0]
    );
    s.add(button(0.36, 0.16, 8), 0xe23a2e, [2, 4.3, 0.5], 1, [
      0,
      0,
      -Math.PI / 2,
    ]);
    s.add(button(0.3, 0.16, 6), 0x2c62d0, [2, 2.2, 1.5], 1, [
      0,
      0,
      -Math.PI / 2,
    ]);
    s.within([2.02, 3.2, -0.5], [-0.09, 0, 0], () => {
      s.add(soft(0.06, 2, 1.7, 0.02), 0xfbf7ea);
      s.add(
        slab(
          [
            [-0.5, 0],
            [-0.1, 0.38],
            [0.3, 0.1],
            [0.62, 0.38],
            [0.62, -0.38],
            [0.3, -0.1],
            [-0.1, -0.38],
          ],
          0.05,
          0
        ),
        0xf07a1c,
        [0.05, -0.05, 0]
      );
    });
    // Its works, round the back.
    s.add(soft(0.3, 6.4, 3.8, 0.1), 0x39444a, [-2.02, 4.2, 0]);
    for (let i = 0; i < 5; i += 1)
      s.add(new BoxGeometry(0.14, 0.2, 3.3), 0x98a5ac, [-2.18, 2 + i * 1.1, 0]);
    for (const x of [-1.6, 1.1])
      for (const z of [-1.7, 1.7])
        s.add(drum(0.3, 0.36, 0.5, 6), 0x23282b, [x, 0.25, z]);
  },
  { cell: 0.3, grain: 0.05 }
);

export const jelly = toy(
  "jelly",
  (s) => {
    s.add(
      crisp(
        lathe(
          [
            [0, 0.1],
            [1.6, 0],
            [1.8, 0.16],
            [2.62, 0.34],
            [3, 0.56],
            [2.98, 0.66],
            [2.56, 0.5],
            [1.8, 0.4],
          ],
          20,
          0.9
        )
      ),
      (c, x, y, z) =>
        c.set(Math.hypot(x, z) > 2.6 && y > 0.45 ? 0x2f6fc4 : 0xf8f6f0)
    );
    // It has been driven past, and is still thinking about it.
    const lean = (y: number) => 0.06 * y * y * 0.4;
    const step = (v: number): [number, number] => {
      const line: [number, number][] = [
        [2.42, 0.42],
        [2.5, 0.9],
        [2.18, 2],
        [1.72, 2.3],
        [1.76, 2.7],
        [1.4, 3.62],
        [0.95, 3.95],
        [0.1, 3.9],
      ];
      return line[Math.round(v * 7)];
    };
    const N = 9;
    s.add(
      sheet(
        (u, v) => {
          const [r, y] = step(Math.min(1, Math.max(0, v)));
          const a = u * Math.PI * 2;
          const f = r * (1 + (v < 0.98 ? 0.075 : 0) * Math.cos(a * N));
          return [Math.cos(a) * f + lean(y), y, -Math.sin(a) * f];
        },
        N * 4,
        7,
        { thick: 0, isLoop: true, angle: 0.75 }
      ),
      (c, _x, y, _z, nx, ny) =>
        c
          .set(0xb80f2e)
          .lerp(
            c.clone().set(0xff5a5f),
            0.75 * smooth(0.2, 4, y) + 0.25 * smooth(0.5, 1, ny) + 0.12 * nx
          )
    );
    s.add(
      lathe(
        [
          [0.95, 0],
          [1.02, 0.2],
          [0.72, 0.42],
          [0.74, 0.56],
          [0.4, 0.8],
          [0, 0.95],
        ],
        10,
        1.2
      ),
      0xfff6e6,
      [lean(3.9), 3.8, 0]
    );
    s.add(ball(8, 6), 0x9c0a1c, [lean(3.9), 4.72, 0], 0.42);
    s.add(
      limb(
        [
          [lean(3.9), 5.02, 0],
          [0.2, 5.3, 0.1],
          [0, 5.5, 0.34],
        ],
        0.05,
        3,
        4
      ),
      0x4f7a2a
    );
  },
  { grain: 0.03, shade: [0.62, 0.3, 0.36] }
);

export const melon = toy(
  "melon",
  (s) => {
    const N = 24;
    const skin = (is: (i: number) => boolean) => {
      const g = sheet(
        (u, v) => {
          const up = (v - 0.5) * Math.PI;
          const edge = Math.round(u * N) % N;
          const a =
            u * Math.PI * 2 +
            0.075 * Math.sin(v * 21 + edge * 2.2) * Math.cos(up);
          const r = 2.5 * Math.cos(up);
          return [Math.cos(a) * r, 2.5 * Math.sin(up), -Math.sin(a) * r];
        },
        N,
        12,
        { thick: 0, isLoop: true, keep: (u) => is(Math.floor(u * N)) }
      );
      const at = g.getAttribute("position").array;
      const n = Float32Array.from(at, (x) => x / 2.5);
      return g.setAttribute("normal", new BufferAttribute(n, 3));
    };
    s.within([0, 2.5, 0], [0.35, 0, 1.05], () => {
      s.add(
        skin((i) => i % 3 === 0),
        0x1b4a1c
      );
      s.add(
        skin((i) => i % 3 === 1),
        0x7fb83f
      );
      s.add(
        skin((i) => i % 3 === 2),
        0x6aa636
      );
      s.add(button(0.5, 0.05, 9), 0xc8b56a, [0, 2.47, 0]);
      s.add(
        limb(
          [
            [0, 2.3, 0],
            [0.05, 2.5, 0.02],
            [0.35, 2.52, 0.1],
          ],
          [0.17, 0.12],
          3,
          5
        ),
        0x7a6230
      );
    });
  },
  { grain: 0.06, shade: [0.6, 0.6, 0.6] }
);
