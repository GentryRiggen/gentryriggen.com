import { BoxGeometry, ConeGeometry, CylinderGeometry, Vector3 } from "three";
import { TOASTER } from "@/lib/tides-out/lands/kitchen/cook";
import { BOWL, bowlY, CAT_AT } from "@/lib/tides-out/lands/kitchen/bowl";
import { MUESLI, MUG, muesliY } from "@/lib/tides-out/lands/kitchen/place";
import { PLATE, plateY, CAKE } from "@/lib/tides-out/lands/kitchen/cook";
import { smooth } from "@/lib/tides-out/math";
import {
  fun,
  mould,
  patch,
  rounded,
  slab,
  soft,
  starShape,
  toy,
} from "../../toys/bits";
import {
  ball,
  beam,
  bend,
  CHROME,
  crisp,
  drum,
  fbm,
  hoop,
  lathe,
  limb,
  patchy,
  type At,
  type Tint,
} from "../../models/kit";

/** Everything on the table, as big as it is to a pea. */

const CHINA = 0xfbf7ee;
const BLUE = 0x2f6fc4;
/** Inside a bowl: not as white as the milk. */
const PALE = 0xb9d6f0;
const by =
  (...rows: [top: number, color: number][]): Tint =>
  (c, _x, y) =>
    c.set((rows.find(([top]) => y < top) ?? rows[rows.length - 1])[1]);

// ---- Toys, in their kitchen clothes: the same size and weight as ever

/** A plate for a pizza. */
export const plate = toy(
  "pizza",
  (s) => {
    s.add(
      crisp(
        lathe(
          [
            [0, 0.3],
            [2.4, 0.3],
            [2.4, 0],
            [2.7, 0],
            [2.8, 0.35],
            [4.4, 1.1],
            [4.5, 1.3],
            [4.2, 1.25],
            [2.9, 0.62],
            [0, 0.55],
          ],
          24,
          0.7
        )
      ),
      (c, x, _y, z) => {
        const r = Math.hypot(x, z);
        c.set(r > 3.5 && r < 4.15 ? BLUE : CHINA);
      }
    );
  },
  { grain: 0.03 }
);
/** Sugar, a lump of it. */
export const sugar = toy(
  "crate",
  (s) => {
    s.add(
      soft(5, 5, 5, 0.5, (v) =>
        v.multiplyScalar(
          1 + 0.03 * (fbm(v.x * 1.4, v.y * 1.4, v.z * 1.4) - 0.5)
        )
      ),
      patchy(0xffffff, 0xe6ecf2, 0.5, 0.4)
    );
  },
  { grain: 0.16 }
);
/** Peas, who can see you. */
export const pea = toy(
  "melon",
  (s) => {
    s.add(ball(14, 10), patchy(0x63b52e, 0x7fd044, 1.2, 0.4), [0, 0, 0], 2.5);
    s.add(ball(6, 4), 0x3f8a1c, [0, 2.4, 0], [0.4, 0.2, 0.4]);
    for (const z of [-1, 1]) {
      s.add(ball(8, 6), 0xffffff, [2.05, 0.6, z * 0.85], [0.55, 0.75, 0.65]);
      s.add(ball(6, 4), 0x14100e, [2.5, 0.6, z * 0.78], [0.2, 0.36, 0.32]);
    }
    s.add(
      limb(
        [
          [2.2, -0.5, -0.8],
          [2.42, -0.95, 0],
          [2.2, -0.5, 0.8],
        ],
        0.14,
        6,
        4
      ),
      0x234f10
    );
  },
  { grain: 0.04 }
);
/** A hoop of cereal. */
export const loop = toy(
  "tyre",
  (s) => {
    s.add(
      mould(hoop(1.8, 0.9, 18, 9), (v) =>
        v.multiplyScalar(1 + 0.09 * (fbm(v.x * 2, v.y * 2, v.z * 2) - 0.5))
      ),
      patchy(0xe0a040, 0xc97f28, 0.7, 0.4),
      [0, 0, 0],
      1,
      [Math.PI / 2, 0, 0]
    );
  },
  { grain: 0.2 }
);
/** A pot of marmalade, a pyramid of them. */
export const pot = toy(
  "barrel",
  (s) => {
    s.add(
      lathe(
        [
          [0, 0],
          [1.8, 0],
          [2.05, 0.3],
          [2.05, 3.6],
          [1.75, 4.1],
          [0, 4.1],
        ],
        14
      ),
      by([0.4, 0xf6a11e], [1, 0xf08a10], [9, 0xf6a11e])
    );
    s.add(drum(2.1, 2.1, 1.5, 14, 1, true), 0xfff6e6, [0, 1.9, 0]);
    s.add(ball(8, 5), 0xf08a10, [2.02, 1.9, 0], [0.12, 0.5, 0.5]);
    s.add(
      crisp(drum(2.1, 1.9, 1.1, 14)),
      (c, x, _y, z) => {
        const a = Math.floor((Math.atan2(z, x) / Math.PI) * 7 + 20);
        c.set(a % 2 ? 0xd6262b : 0xfff6e6);
      },
      [0, 4.6, 0]
    );
  },
  { grain: 0.04 }
);
/** A biscuit, standing up: over they go. */
export const biscuit = toy(
  "domino",
  (s) => {
    const face = (x: number, hex: number) =>
      s.add(
        slab(rounded(6.4, 12, 1.1), 0.55, 0.12),
        patchy(hex, 0xd99a4e, 1.2),
        [x, 6, 0]
      );
    face(-0.5, 0xc98338);
    face(0.5, 0xc98338);
    s.add(slab(rounded(5.7, 11.2, 0.9), 0.5, 0.05), 0xfff0cf, [0, 6, 0]);
    for (const x of [-0.8, 0.8])
      for (const [y, z] of [
        [2.4, -1.4],
        [2.4, 1.4],
        [9.6, -1.4],
        [9.6, 1.4],
        [6, 0],
      ])
        s.add(ball(6, 4), 0x9a5f24, [x, y, z], [0.12, 0.4, 0.4]);
  },
  { grain: 0.12 }
);

// ---- Big china

/** A bowl of its own shape: `y` at a radius, blue bands on the outside. */
const china = (
  y: (r: number) => number,
  rim: number,
  foot: number,
  low: number
) => {
  // From the foot up the outside, over the rim, and down the inside.
  const inside: [number, number][] = [];
  for (let i = 16; i >= 0; i -= 1) {
    const r = Math.max(0.001, (i / 16) * rim);
    inside.push([r, y(r)]);
  }
  const top = y(rim);
  return lathe(
    [
      [foot * 0.9, low],
      [foot, low],
      [rim * 0.72, low + (top - low) * 0.12],
      [rim * 0.93, low + (top - low) * 0.45],
      [rim + 1.2, top - 2.4],
      [rim + 1.6, top - 0.6],
      ...inside,
    ],
    56,
    0.7
  );
};
const banded =
  (rim: number, a: number, b: number): Tint =>
  (c, x, y, z, _nx, ny) => {
    const r = Math.hypot(x, z);
    c.set(CHINA);
    if (ny > 0.2) c.set(PALE);
    if (r > rim - 1.5 || (ny < 0.2 && y > a && y < b)) c.set(BLUE);
  };
export const muesliBowl = fun(
  (s) => {
    s.add(
      crisp(china(muesliY, MUESLI.r + 1, 20, 0)),
      banded(MUESLI.r, MUESLI.high * 0.45, MUESLI.high * 0.75)
    );
  },
  { cell: 5, grain: 0.02 }
);
/** Only its inside: from outside, where the camera sometimes is, it is not
 *  in the way. */
export const bigBowl = fun(
  (s) => {
    s.add(
      crisp(
        lathe(
          [
            [BOWL.rim + 1.6, BOWL.high - 0.8],
            ...Array.from({ length: 22 }, (_, i): [number, number] => {
              const r = Math.max(0.001, (1 - i / 21) * BOWL.rim);
              return [r, bowlY(r)];
            }),
          ],
          64,
          0.7
        )
      ),
      (c, x, _y, z) => {
        const r = Math.hypot(x, z);
        // Rings, to see how far down it goes.
        c.set(r > BOWL.rim - 6 || Math.floor(r / 5.62) % 5 === 3 ? BLUE : PALE);
      }
    );
  },
  { cell: 9, grain: 0.02 },
  true
);
export const bigPlate = fun(
  (s) => {
    s.add(
      crisp(
        lathe(
          [
            [PLATE.r - 14, 0],
            [PLATE.r + 2, 1.6],
            [PLATE.r + 3, 3.2],
            ...Array.from({ length: 21 }, (_, i): [number, number] => {
              const r = Math.max(0.001, (1 - i / 20) * PLATE.r);
              return [r, plateY(r) + 0.5];
            }),
          ],
          56,
          0.7
        )
      ),
      (c, x, _y, z) => {
        const r = Math.hypot(x, z);
        c.set(
          r > PLATE.r - 1 || (r > 42 && r < 47) || (r > 14 && r < 17)
            ? BLUE
            : CHINA
        );
      }
    );
  },
  { cell: 6, grain: 0.02 }
);

// ---- The toaster, and what comes out

export const toasterBody = fun(
  (s) => {
    const { long, wide, high } = TOASTER;
    const RED = 0xd8372f;
    s.add(soft(long - 1, high - 1.6, wide, 3.4), RED, [0, high / 2 + 0.6, 0]);
    s.add(soft(long - 3, 1.4, wide - 2, 0.6), CHROME, [0, high - 0.75, 0]);
    s.add(soft(long - 4, 1.4, wide - 3, 0.5), 0x2b2320, [0, 0.7, 0]);
    s.add(new BoxGeometry(long - 9, 0.2, 9.4), 0x140c0a, [0, high + 0.02, 0]);
    for (const z of [-7.8, 7.8])
      s.add(new BoxGeometry(long - 10, 0.2, 2.6), 0x140c0a, [
        0,
        high + 0.02,
        z,
      ]);
    // Chrome along both sides, and a dial.
    for (const z of [-1, 1]) {
      s.add(beam(long - 9, 0.9, 0.5), CHROME, [0, 4.4, z * (wide / 2 + 0.05)]);
      s.add(
        crisp(drum(2, 2, 0.8, 16)),
        CHROME,
        [9, 7.8, z * (wide / 2 + 0.2)],
        1,
        [Math.PI / 2, 0, 0]
      );
    }
    s.add(new BoxGeometry(0.4, 8, 1.6), 0x140c0a, [long / 2 - 0.4, 6.6, 0]);
  },
  { cell: 2, grain: 0.03 }
);
export const lever = fun(
  (s) => {
    s.add(soft(3, 1.7, 5.4, 0.6), 0x2b2320, [0, 0, 0]);
  },
  {},
  true
);
/** Standing on its crust? No: flat, and butter on top. */
export const toastSlice = fun(
  (s) => {
    const shape = rounded(13, 12, 2.6);
    s.add(slab(shape, 1.9, 0.25, 6), 0xa8662c, [0, 0, 0], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
    s.add(
      slab(rounded(11.8, 10.8, 2.2), 2.05, 0.1, 6),
      patchy(0xe0aa5c, 0xc98c40, 2.4, 0.4),
      [0, 0, 0],
      1,
      [0, 0, Math.PI / 2]
    );
    s.add(soft(5, 1, 5, 0.35), 0xffe169, [0, 1.35, 0], 1, [0, 0.4, 0]);
    s.add(ball(12, 5), 0xffd23a, [0.6, 1, 0.5], [4.6, 0.25, 4]);
  },
  { cell: 0.9, grain: 0.1 },
  true
);
// ---- Knives and cake

/** Edge down, its foot at y = 0; the blade runs across, handle at one end. */
export const knife = fun(
  (s) => {
    s.add(
      slab(
        [
          [-37, 0.6],
          [-34, 0],
          [36, 0],
          [36, 15],
          [-24, 15],
          [-33, 11],
          [-37, 5],
        ],
        1.3,
        0.45
      ),
      (c, _x, y) => c.set(y < 2.2 ? 0xf4fbff : 0x9db4c6)
    );
    s.add(soft(3.2, 7, 26, 1.3), 0xef4c8b, [0, 11, 49]);
    for (const z of [42, 49, 56])
      s.add(ball(8, 5), 0xffe27a, [0, 11, z], [1.85, 1.1, 1.1]);
    s.add(soft(2.6, 9, 3, 0.8), CHROME, [0, 10.5, 36.5]);
  },
  { cell: 2, grain: 0.02 },
  true
);

/** Half a silver cover: the other half is this one turned round. */
export const coverHalf = fun(
  (s) => {
    const line: [number, number][] = [];
    for (let i = 0; i <= 12; i += 1) {
      const a = (i / 12) * (Math.PI / 2);
      line.push([32 * Math.cos(a) + 0.01, 1.5 + 36 * Math.sin(a)]);
    }
    const g = lathe([[33.6, 0], [33.6, 1.4], ...line], 36, 0.9);
    s.add(
      bend(g, (v) => {
        if (v.z < 0) v.z *= 0.004;
      }),
      0xb9c8d4
    );
    s.add(ball(12, 8), 0xf2c14e, [0, 40, 1.4], [3, 3, 2.4]);
  },
  { cell: 5, grain: 0.02 }
);
export const carrotCake = fun(
  (s, glow) => {
    const { r, high } = CAKE;
    // The slice lies on its side at the front, and is the way up.
    s.add(
      crisp(drum(r, r, high - 2, 40, 5)),
      (c, x, y, z) => {
        const crumb = fbm(x * 0.4, y * 0.6, z * 0.4) > 0.62;
        c.set(Math.abs(y + 0.2) < 1.3 ? 0xfff3dc : crumb ? 0xe8842c : 0xb86f35);
      },
      [0, (high - 2) / 2, 0]
    );
    s.add(
      lathe(
        [
          [r + 0.9, high - 4.5],
          [r + 1.4, high - 2.4],
          [r + 0.6, high - 0.4],
          [r - 2, high],
          [0.01, high],
        ],
        40
      ),
      0xfff6e4
    );
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * Math.PI * 2;
      s.add(
        ball(6, 5),
        0xff8fb0,
        [
          Math.cos(a) * (r + 0.5),
          high - 4.4 - (i % 3),
          Math.sin(a) * (r + 0.5),
        ],
        [1.6, 2.6, 2.2]
      );
    }
    // Carrots made of icing, and candles.
    for (let i = 0; i < 8; i += 1) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      if (Math.cos(a) < -0.75) continue;
      const at: At = [Math.cos(a) * (r - 5), high + 0.6, Math.sin(a) * (r - 5)];
      s.stand(
        new ConeGeometry(1.2, 6, 9),
        0xf2771a,
        at,
        new Vector3(-Math.cos(a), 0.15, -Math.sin(a)).normalize()
      );
      s.add(
        ball(6, 4),
        0x4f9a34,
        [Math.cos(a) * (r - 1.6), high + 0.7, Math.sin(a) * (r - 1.6)],
        [1, 0.7, 1]
      );
    }
    for (let i = 0; i < 6; i += 1) {
      const a = ((i + 0.5) / 6) * Math.PI * 2;
      const at: At = [Math.cos(a) * 13, high + 3.4, Math.sin(a) * 13];
      s.add(drum(0.8, 0.8, 7, 8), [0xef4c8b, 0x2fb6d6, 0xffd23a][i % 3], at);
      glow.add(
        ball(6, 5),
        0xffd257,
        [at[0], at[1] + 5, at[2]],
        [0.7, 1.5, 0.7]
      );
    }
    // The way up: icing on top, cake down both sides.
    const N = CAKE.ramp;
    const w = CAKE.wide / 2 + 1;
    s.add(
      crisp(
        bend(new BoxGeometry(N, 2, w * 2, 12, 6, 12), (v) => {
          const u = v.x / N + 0.5;
          v.y = -0.4 + (high * u + 0.52) * ((v.y + 1) / 2);
          v.x -= r + N / 2 - 2;
        })
      ),
      (c, x, y, z, _nx, ny) => {
        const layer = Math.abs(y - high * 0.5 * smooth(-N, 0, x + r)) < 0.8;
        const crumb = fbm(x * 0.4, y * 0.6, z * 0.4) > 0.6;
        c.set(
          ny > 0.5 && Math.abs(z) > w - 2.6
            ? 0xff8fb0
            : ny > 0.5 || layer
              ? 0xfff6e4
              : crumb
                ? 0xe8842c
                : 0xb86f35
        );
      }
    );
  },
  { cell: 3, grain: 0.1 }
);

// ---- Breakfast

export const flake = fun(
  (s) => {
    s.add(
      bend(new CylinderGeometry(1, 0.94, 0.12, 14, 2), (v) => {
        const a = Math.atan2(v.z, v.x);
        const r = Math.hypot(v.x, v.z);
        const k = 1 + 0.12 * Math.sin(a * 5) + 0.09 * Math.sin(a * 8 + 1);
        v.x *= k;
        v.z *= k;
        v.y += 0.2 * r * r * (0.6 + 0.4 * Math.sin(a * 2)) - 0.03;
        v.y += 0.05 * Math.sin(v.x * 7) * Math.cos(v.z * 6);
      }),
      patchy(0xf0a92e, 0xd98216, 0.35, 0.4)
    );
  },
  { cell: 0.2, grain: 0.14 },
  true
);
export const straw = fun(
  (s) => {
    s.add(
      crisp(drum(6, 6, 260, 16, 26, true)),
      (c, x, y, z) => {
        const k = y / 26 + Math.atan2(z, x) / (Math.PI * 2);
        c.set((k - Math.floor(k)) * 2 > 1 ? 0xe23a3a : 0xffffff);
      },
      [0, 130, 0]
    );
    s.add(new CylinderGeometry(5.6, 5.6, 0.2, 16), 0x6a1616, [0, 1, 0]);
  },
  { cell: 9, grain: 0.02 },
  true
);

// ---- The egg and the chick

const shell = (from: number, to: number) => {
  const line: [number, number][] = [];
  for (let i = 0; i <= 14; i += 1) {
    const a = from + ((to - from) * i) / 14;
    const r = Math.sin(a) * 3;
    const y = -Math.cos(a) * (Math.cos(a) < 0 ? 4.3 : 3.2);
    line.push([Math.max(0.001, r), y + 3.2]);
  }
  return lathe(line, 20, 1.2);
};
const SHELL = patchy(0xfff3e2, 0xf6e0c6, 0.8, 0.45);
const crackAt = (a0: number, y: number, n: number, up: number) =>
  Array.from({ length: n }, (_, i): At => {
    const a = a0 + i * 0.24;
    const h = y + up * i + (i % 2 ? 0.55 : -0.45);
    const d = h - 3.2;
    const tall = d > 0 ? 4.3 : 3.2;
    const r = 3.04 * Math.sqrt(Math.max(0.02, 1 - (d / tall) ** 2));
    return [Math.cos(a) * r, h, Math.sin(a) * r];
  });
const eggWith = (cracks: number) =>
  fun(
    (s) => {
      s.add(shell(0.02, Math.PI - 0.02), SHELL);
      for (let k = 0; k < cracks; k += 1)
        for (const turn of [0, 2.1, 4.2]) {
          const line = crackAt(2.4 + turn + k * 1.1, 4.4 - k * 1.5, 8, 0.05);
          for (let i = 1; i < line.length; i += 1)
            s.strut(line[i - 1], line[i], 0.2, 0.2, 0x2b1d14);
        }
      // Somebody in there is looking out.
      if (cracks > 1) {
        s.add(ball(12, 8), 0x3a2412, [-2.62, 4, 0], [0.42, 1.15, 1.5]);
        s.add(ball(12, 8), 0xffd83c, [-2.72, 3.9, 0], [0.5, 1, 1.32]);
        for (const z of [-0.55, 0.55]) {
          s.add(ball(8, 6), 0x14100e, [-3.14, 4.15, z], [0.14, 0.3, 0.26]);
          s.add(ball(5, 4), 0xffffff, [-3.25, 4.28, z], [0.06, 0.1, 0.1]);
        }
        s.add(new ConeGeometry(0.26, 0.6, 6), 0xf28a1a, [-3.4, 3.7, 0], 1, [
          0,
          0,
          Math.PI / 2,
        ]);
      }
    },
    { cell: 0.5, grain: 0.05 }
  );
export const eggs = [eggWith(0), eggWith(1), eggWith(2)] as const;
export const chick = fun(
  (s) => {
    const FLUFF = patchy(0xffd83c, 0xffec8a, 0.9, 0.4);
    s.add(
      mould(ball(16, 12), (v) =>
        v.multiplyScalar(
          3.4 * (1 + 0.08 * (fbm(v.x * 5, v.y * 5, v.z * 5) - 0.5))
        )
      ),
      FLUFF,
      [0, 5, 0]
    );
    s.add(ball(14, 10), FLUFF, [1.4, 9, 0], 2.7);
    for (const z of [-1, 1]) {
      s.add(ball(8, 6), 0x14100e, [3.7, 9.6, z * 1.05], [0.35, 0.62, 0.5]);
      s.add(ball(5, 4), 0xffffff, [4, 9.9, z * 0.95], [0.12, 0.2, 0.18]);
      s.add(
        ball(9, 6),
        FLUFF,
        [-0.3, 5.4, z * 3.3],
        [1.9, 1.2, 0.7],
        [0.5 * z, 0, 0.3]
      );
      s.add(
        limb(
          [
            [0, 2.2, z * 1.2],
            [0.1, 0.3, z * 1.3],
          ],
          0.28,
          3,
          5
        ),
        0xf28a1a
      );
      s.add(soft(2.2, 0.4, 1.6, 0.15), 0xf28a1a, [0.6, 0.2, z * 1.3]);
    }
    s.add(new ConeGeometry(0.85, 1.9, 8), 0xf28a1a, [4.4, 8.9, 0], 1, [
      0,
      0,
      -Math.PI / 2,
    ]);
    // Its hat is the top of its egg.
    const hat = shell(Math.PI * 0.62, Math.PI - 0.02);
    s.add(hat, SHELL, [1, 6.7, 0], 1, [0, 0, -0.18]);
  },
  { cell: 0.7, grain: 0.05 }
);
export const halfShell = fun(
  (s) => {
    const g = shell(0.02, Math.PI * 0.5);
    s.add(g, SHELL);
    s.add(drum(2.7, 2.9, 0.3, 14), 0xf6d9a8, [0, 2.9, 0]);
  },
  { cell: 0.5 }
);

// ---- The pea

export const bigPea = fun(
  (s) => {
    s.add(
      mould(ball(30, 22), (v) =>
        v.multiplyScalar(
          17 * (1 + 0.012 * (fbm(v.x * 4, v.y * 4, v.z * 4) - 0.5))
        )
      ),
      patchy(0x5fb32a, 0x7ccb3f, 7, 0.45)
    );
    s.add(ball(8, 5), 0x3f8a1c, [0, 16.6, 0], [3, 1.2, 3]);
    for (const z of [-1, 1]) {
      s.add(ball(14, 10), 0xffffff, [14, 5, z * 5.6], [3.2, 4.8, 4.2]);
      s.add(ball(12, 8), 0x14100e, [16.6, 5, z * 5], [1.3, 2.7, 2.3]);
      s.add(ball(6, 5), 0xffffff, [17.8, 6.4, z * 4.4], [0.3, 0.8, 0.7]);
      s.add(ball(9, 6), 0xf59a8a, [14.6, -1.6, z * 8], [1.2, 1.6, 2]);
    }
    s.add(
      patch(
        (x, y, z, k) => [x * 17 * k, y * 17 * k, z * 17 * k],
        [1, -0.28, 0],
        0.32,
        (a) => 0.78 - 0.26 * Math.sin(a),
        18,
        0.02
      ),
      0x7a1f22
    );
    s.add(ball(10, 6), 0xf0707a, [15.9, -6.8, 0], [0.9, 1.3, 2.4]);
  },
  { cell: 2.4, grain: 0.03 },
  true
);

// ---- Cats

const heapY = (d: number, r: number, high: number) =>
  high * smooth(r, r * 0.12, d);
/** A furry hill, just the shape that is driven on. */
const hill = (r: number, high: number, sides = 40, rings = 14) =>
  lathe(
    Array.from({ length: rings + 1 }, (_, i): [number, number] => {
      const d = r * (1 - i / rings);
      return [Math.max(0.001, d), heapY(d, r, high) + (i ? 0.12 : -0.5)];
    }),
    sides,
    1.4
  );
const fur =
  (a: number, b: number, seed: number, wide: number): Tint =>
  (c, x, y, z) => {
    const wob = 3.2 * (fbm(x / 7 + seed, y / 7, z / 7) - 0.5);
    const k = Math.sin((x + wob * 2) / wide + seed);
    const hair = fbm(x * 0.9, y * 2.2, z * 0.5);
    c.set(k > 0.35 ? b : a);
    c.multiplyScalar(0.86 + 0.28 * hair);
  };
export const KITTEN_COATS = [
  [0xf2a65a, 0xd97828],
  [0xc9c4bd, 0x8f8a86],
  [0xfff0dc, 0xe8c398],
  [0x6b635e, 0x4a4340],
  [0xf5b56e, 0xe58a35],
] as const;
/** One kitten, curled round. Its head is to one side: `side`. */
export const kitten = (
  r: number,
  high: number,
  coat: readonly [number, number],
  side: number,
  seed: number
) =>
  fun(
    (s) => {
      const F = fur(coat[0], coat[1], seed, r / 9);
      s.add(hill(r, high), F);
      const hx = -r * 0.34;
      const hz = side * r * 0.78;
      s.add(ball(16, 12), F, [hx, 6.2, hz], [8, 6.8, 7.6]);
      for (const k of [-1, 1]) {
        s.add(
          new ConeGeometry(2.7, 5.4, 5),
          coat[1],
          [hx - 1 + k * 0.6, 13, hz + k * 4.4],
          1,
          [k * 0.22, 0, 0.1]
        );
        // Shut tight.
        s.add(
          limb(
            [
              [hx - 6.6, 7.4, hz + k * 1.6],
              [hx - 7.2, 6.8, hz + k * 2.9],
              [hx - 6, 7.4, hz + k * 4.3],
            ],
            0.24,
            5,
            4
          ),
          0x2b1d14
        );
        s.add(
          ball(8, 6),
          0xfff3e2,
          [hx - 6.7, 4.4, hz + k * 1.4],
          [1.9, 1.6, 1.8]
        );
      }
      s.add(ball(7, 5), 0xf0848c, [hx - 8.2, 5.4, hz], [0.8, 0.7, 0.9]);
      // And its tail round the front.
      s.add(
        limb(
          [
            [r * 0.7, 2.4, side * r * 0.5],
            [r * 0.95, 2, -side * r * 0.1],
            [r * 0.72, 2, -side * r * 0.72],
            [r * 0.1, 2, -side * r * 0.98],
          ],
          (u) => 2.6 - 0.7 * u,
          14,
          8
        ),
        (c, x, y, z) => {
          F(c, x, y, z, 0, 1, 0);
          if (x < r * 0.2) c.set(0xfff3e2);
        }
      );
    },
    { cell: 2.4, grain: 0.08 }
  );
/** The big one: `head` and `back` in their own places round her head. */
export const bigCat = fun(
  (s) => {
    const { head, back } = CAT_AT;
    const F = fur(0xf0a04e, 0xd2691e, 1.3, 5.4);
    s.add(hill(head.r, head.high, 56, 20), F);
    s.add(hill(back.r, back.high, 56, 20), F, [
      back.x - head.x,
      0,
      back.z - head.z,
    ]);
    // Ears.
    for (const k of [-1, 1]) {
      s.add(
        new ConeGeometry(9, 17, 5),
        0xd2691e,
        [0, 31, k * 22],
        [0.55, 1, 1],
        [k * 0.34, 0, 0]
      );
      s.add(
        new ConeGeometry(5.6, 11, 5),
        0xf5b0a8,
        [-2.6, 30, k * 21.4],
        [0.5, 1, 1],
        [k * 0.34, 0, 0]
      );
      // Paws, under her chin.
      s.add(ball(16, 10), 0xfff3e2, [-47, 4.6, k * 22], [13, 5.4, 9]);
      for (const t of [-1, 0, 1])
        s.add(ball(8, 6), 0xfff3e2, [-58, 4, k * 22 + t * 5], [4, 3.8, 3]);
      s.add(
        limb(
          [
            [-40, 6, k * 24],
            [-14, 9, k * 36],
            [10, 6, k * 40],
          ],
          8,
          8,
          9
        ),
        F
      );
      // Cheeks, and whiskers.
      s.add(ball(16, 12), 0xfff3e2, [-37, 9, k * 7.4], [11, 8, 9.5]);
      for (const t of [-1, 0, 1])
        s.add(
          limb(
            [
              [-44, 9 + t * 1.6, k * 13],
              [-50, 11 + t * 4, k * 28],
              [-48, 11 + t * 7, k * 44],
            ],
            (u) => 0.45 - 0.35 * u,
            8,
            4
          ),
          0xffffff
        );
    }
    s.add(ball(12, 8), 0xef7f88, [-48.6, 13.6, 0], [3.6, 3.1, 4.6]);
    // A cream blaze up between her eyes.
    s.add(
      bend(new BoxGeometry(34, 0.6, 12, 14, 1, 4), (v) => {
        const x = v.x - 25;
        const d = Math.hypot(x, v.z);
        v.z *= 0.55 + 0.45 * smooth(-8, -40, x);
        v.y = heapY(d, head.r, head.high) + (v.y > 0 ? 0.8 : -1);
        v.x = x;
      }),
      0xfff3e2
    );
    // The tail, all the way round to the front.
    s.add(
      limb(
        [
          [135, 8, 30],
          [120, 7, 70],
          [70, 6, 84],
          [10, 6, 66],
          [-26, 6, 56],
        ],
        (u) => 7.5 - 1.5 * u,
        26,
        10
      ),
      (c, x, y, z) => {
        F(c, x, y, z, 0, 1, 0);
        if (x < -8) c.set(0xfff3e2);
      }
    );
  },
  { cell: 5, grain: 0.08 }
);
/** A round of colour lying on a ball of 1, `t` radians across, `k` out. */
const spot = (t: number, k: number, thin = 1) =>
  mould(
    lathe(
      Array.from({ length: 9 }, (_, i): [number, number] => {
        const a = t * (1 - i / 8);
        return [Math.max(0.0001, Math.sin(a)), Math.cos(a)];
      }),
      32
    ),
    (v) => {
      const [y, z] = [v.x, v.z * thin];
      v.set(-k * Math.sqrt(Math.max(0, 1 - y * y - z * z)), y * k, z * k);
    }
  );
export const catEye = fun(
  (s) => {
    s.add(ball(28, 20), 0xf6f8e4);
    s.add(spot(0.98, 1.012), 0x4f8a1e);
    s.add(spot(0.86, 1.026), 0xa6e03c);
    s.add(spot(0.74, 1.04, 0.42), 0x0c0f0a);
    s.add(spot(0.17, 1.055), 0xffffff, [0.1, 0.36, 0.3]);
  },
  { cell: 0.3, grain: 0 },
  true
);
/** A line where the lid meets: what is seen of an eye that is shut. */
export const catLash = fun(
  (s) => {
    s.add(
      limb(
        [
          [0.2, 0.1, -1.1],
          [-0.5, -0.35, 0],
          [0.2, 0.1, 1.1],
        ],
        0.11,
        8,
        5
      ),
      0x3a1f10
    );
  },
  { cell: 0.3 },
  true
);

/** The paw that comes over the edge: its middle at 0, its arm along +x. */
export const pawArm = fun(
  (s) => {
    const F = fur(0xf0a04e, 0xd2691e, 0.4, 5);
    s.add(
      limb(
        [
          [2, 9, 0],
          [30, 20, 0],
          [90, 44, 0],
          [190, 66, 0],
        ],
        (u) => 10.5 + 5 * u,
        16,
        14
      ),
      F
    );
    s.add(ball(20, 14), 0xfff3e2, [0, 7.4, 0], [15, 7.4, 13]);
    // A white cuff, over where the arm ends.
    s.add(ball(18, 12), 0xfff3e2, [4, 10, 0], [13, 12.6, 12.6]);
    for (const z of [-8.4, -2.9, 2.9, 8.4]) {
      const out = Math.abs(z) > 5 ? -11 : -14;
      s.add(ball(12, 9), 0xfff3e2, [out, 5, z], [5.4, 5, 3.6]);
      s.add(ball(8, 6), 0xef7f88, [out - 2, 1.4, z], [2.6, 1.6, 2.2]);
    }
    s.add(ball(12, 8), 0xef7f88, [1, 1.4, 0], [6.4, 1.9, 6.4]);
  },
  { cell: 3, grain: 0.08 },
  true
);

// ---- The giant

/** Asleep, his chin on the table, looking (if he looked) down -x. */
export const giantHead = fun(
  (s) => {
    const SKIN = patchy(0xf2b48c, 0xe9a077, 16, 0.45);
    s.add(
      mould(ball(36, 26), (v) => {
        // Squashed where it rests, and wide in the cheek.
        const low = Math.max(0, -v.y);
        v.set(v.x * 44, v.y * (44 - 16 * low), v.z * (43 + 9 * low));
      }),
      SKIN,
      [0, 27, 0]
    );
    s.add(ball(18, 14), 0xf09a78, [-46, 27, 0], [13, 11.5, 12.5]);
    for (const k of [-1, 1]) {
      s.add(ball(12, 9), 0xe58c6a, [-45, 23, k * 9.5], [7, 6, 6]);
      s.add(ball(10, 8), 0x7a3a2a, [-50, 18.6, k * 5.4], [3, 2, 2.6]);
      s.add(ball(16, 10), 0xf08a78, [-34, 18, k * 28], [6, 9, 11]);
      // Eyes shut: a lid, and a line of lashes.
      s.add(ball(14, 10), 0xe9a077, [-36, 42, k * 16], [6.6, 6.4, 8.6]);
      s.add(
        limb(
          [
            [-40, 40.5, k * 8.4],
            [-43.4, 37.6, k * 16],
            [-38, 40, k * 24],
          ],
          0.75,
          8,
          5
        ),
        0x5a3020
      );
      // Eyebrows like hedges.
      s.add(
        limb(
          [
            [-47, 47.5, k * 7],
            [-49, 51.5, k * 17],
            [-41, 48.5, k * 28],
          ],
          (u) => 4 - 2 * u,
          10,
          7
        ),
        patchy(0xf4efe6, 0xcfc6ba, 2, 0.4)
      );
      s.add(ball(12, 9), SKIN, [2, 32, k * 46], [6, 11, 6]);
    }
    // His nightcap.
    s.add(
      crisp(
        mould(
          lathe(
            [
              [44, 0],
              [42, 13],
              [34, 27],
              [22, 41],
              [10, 53],
              [0.01, 60],
            ],
            32,
            1.2
          ),
          (v) => {
            const k = smooth(16, 60, v.y);
            v.z += 40 * k * k;
            v.y -= 17 * k * k;
            v.x += 7 * k;
          }
        )
      ),
      (c, _x, y) => c.set(Math.floor(y / 8.4) % 2 ? 0x2f6fc4 : 0xf4f0e6),
      [3, 55, 0]
    );
    s.add(
      hoop(43.5, 5, 36, 9),
      patchy(0xffffff, 0xe6e6ee, 3, 0.4),
      [3, 55.5, 0],
      1,
      [Math.PI / 2, 0, 0]
    );
    s.add(ball(14, 10), 0xffffff, [11, 98, 43], 8.5);
    // His hands, holding on to the table.
    for (const k of [-1, 1]) {
      const z = k > 0 ? 52 : -44;
      s.add(ball(16, 11), SKIN, [-34, 5, z], [12, 7.4, 15]);
      for (const f of [-1.5, -0.5, 0.5, 1.5]) {
        s.add(
          limb(
            [
              [-34, 9, z + f * 7],
              [-45, 8, z + f * 7.4],
              [-51, 3, z + f * 7.4],
            ],
            [4, 3.4],
            6,
            9
          ),
          SKIN
        );
        s.add(ball(8, 6), 0xffe0cc, [-52.6, 5, z + f * 7.4], [1.8, 1.5, 2.3]);
      }
      s.add(
        limb(
          [
            [-24, 6, z],
            [10, -14, z + k * 10],
            [50, -60, z + k * 16],
          ],
          12,
          8,
          10
        ),
        0x5f8fd0
      );
    }
  },
  { cell: 6, grain: 0.05 }
);
/** By itself, because it blows about. The middle of it is under his nose. */
export const moustache = fun(
  (s) => {
    for (const k of [-1, 1])
      for (let i = 0; i < 4; i += 1)
        s.add(
          limb(
            [
              [0, 1.5 - i, k * 1],
              [-4 + i, 0.5 - i * 1.6, k * 13],
              [-1 + i * 2, -5 - i * 1.4, k * 26],
              [5 + i, -1 - i * 2.2, k * (37 - i * 3)],
            ],
            (u) => 4.6 * Math.sin(Math.PI * (0.16 + 0.8 * u)) + 0.4,
            14,
            8
          ),
          patchy(0xfbf7ee, 0xd6cdbf, 2.4, 0.4)
        );
  },
  { cell: 3, grain: 0.1 },
  true
);

// ---- About the table

export const mug = fun(
  (s) => {
    const { r, high } = MUG;
    s.add(
      crisp(
        lathe(
          [
            [0, 0],
            [r * 0.86, 0],
            [r * 0.98, 2],
            [r, high],
            [r - 1.8, high],
            [r - 2, high - 5],
            [0, high - 5],
          ],
          32
        )
      ),
      (c, x, y, z) => {
        const isTea = y > high - 5.2 && Math.hypot(x, z) < r - 1.9;
        c.set(isTea ? 0xa8602a : y > 9 && y < 13 ? 0xf2c14e : 0x2f8f87);
      }
    );
    s.add(hoop(9, 2.4, 20, 8), 0x2f8f87, [0, high * 0.52, r + 4], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
    s.add(slab(starShape(5.5), 1, 0.2), 0xf2c14e, [r + 0.2, high * 0.68, 0]);
  },
  { cell: 4, grain: 0.03 }
);
export const shaker = fun(
  (s) => {
    s.add(
      lathe(
        [
          [0, 0],
          [9, 0],
          [9.4, 1],
          [7.4, 22],
          [0, 22],
        ],
        8,
        0.3
      ),
      patchy(0xf8fbff, 0xdfe9f2, 6, 0.4)
    );
    s.add(
      lathe(
        [
          [8, 21.5],
          [8, 25],
          [5.4, 29],
          [0.01, 30],
        ],
        20
      ),
      CHROME
    );
    for (let i = 0; i < 6; i += 1)
      s.add(
        ball(6, 4),
        0x1d2226,
        [Math.cos(i) * 2.6, 29.6, Math.sin(i) * 2.6],
        [0.6, 0.3, 0.6]
      );
  },
  { cell: 3, grain: 0.03 }
);
export const jamJar = fun(
  (s) => {
    s.add(
      lathe(
        [
          [0, 0],
          [8.4, 0],
          [9, 1.4],
          [9, 15],
          [7.6, 17.4],
          [0, 17.4],
        ],
        24
      ),
      patchy(0xc21a34, 0x9c0f28, 5, 0.4)
    );
    s.add(drum(9.15, 9.15, 7, 24, 1, true), 0xfff6e6, [0, 8, 0]);
    s.add(ball(12, 8), 0xe2304a, [-9.1, 8.2, 0], [0.5, 2.6, 2.4]);
    s.add(soft(0.7, 1, 3.4, 0.2), 0x4f9a34, [-9.3, 10.9, 0]);
    s.add(
      crisp(drum(8.6, 8.6, 3.4, 28)),
      (c, x, _y, z) => {
        const a = Math.floor((Math.atan2(z, x) / Math.PI) * 14 + 40);
        c.set(a % 2 ? 0xd6262b : 0xfff6e6);
      },
      [0, 19.2, 0]
    );
  },
  { cell: 3, grain: 0.04 }
);
/** The spoon that throws: its bowl at 0, its handle along -x. */
export const catapult = fun(
  (s) => {
    s.add(
      bend(ball(20, 12), (v) => {
        const r = Math.min(1, Math.hypot(v.x, v.z));
        v.set(
          v.x * 9.6,
          (v.y > 0 ? -1.7 * (1 - r * r) : v.y * 2.4) + 2.6,
          v.z * 7.2
        );
      }),
      CHROME
    );
    s.add(
      limb(
        [
          [-8.8, 2.7, 0],
          [-16, 3.4, 0],
          [-34, 6.6, 0],
          [-44, 7.4, 0],
        ],
        (u) => 1.1 + 1.5 * u * u,
        14,
        8
      ),
      CHROME
    );
  },
  { cell: 2, grain: 0.01 }
);
/** What it is balanced on. */
export const cork = fun((s) => {
  s.add(drum(3, 3, 9, 14), patchy(0xd9a566, 0xb98447, 1, 0.4), [0, 3, 0], 1, [
    Math.PI / 2,
    0,
    0,
  ]);
});
export const cerealBox = fun(
  (s) => {
    s.add(soft(12, 52, 36, 0.8), 0xf28a1a, [0, 26, 0]);
    s.add(soft(12.4, 9, 36.4, 0.5), 0x2f6fc4, [0, 47, 0]);
    s.add(soft(12.4, 6, 36.4, 0.5), 0x2f6fc4, [0, 3, 0]);
  },
  { cell: 5, grain: 0.02 }
);
