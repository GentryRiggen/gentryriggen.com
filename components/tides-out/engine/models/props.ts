import { Color, Vector3, type BufferGeometry } from "three";
import type { PropId } from "@/lib/tides-out/landmarks";
import { BONES_PROPS } from "./far/bones";
import { CITY_PROPS } from "./far/city";
import { AIRPORT_PROPS } from "./far/airport";
import { CANYON_PROPS } from "./far/canyon";
import { CASTLE_PROPS } from "./far/castle";
import {
  ball,
  beam,
  bend,
  blob,
  BRASS,
  chain,
  crease,
  dice,
  drum,
  fade,
  fbm,
  heap,
  hoop,
  lathe,
  limb,
  noise,
  patchy,
  rock,
  rusty,
  Sculpt,
  sheet,
  smooth,
  strap,
  type At,
  type Model,
  type Tint,
} from "./kit";

/** Small things, drawn by the dozen: about 1 to 2 in radius at size 1. */

const fine = { cell: 0.22, grain: 0.3 };
const ICE_SHADE: At = [0.3, 0.52, 0.74];

/** A long leaf standing up, waving. */
export const blade = (tall: number, half: number, seed: number, seg = 9) =>
  strap(
    Array.from({ length: 6 }, (_, i): At => {
      const u = i / 5;
      return [
        tall * u * (0.05 + 0.1 * Math.sin(u * 5 + seed)),
        u * tall,
        0.08 * tall * Math.cos(u * 5 + seed * 2) * u,
      ];
    }),
    (u) => half * Math.sin(Math.PI * Math.min(0.98, 0.14 + u * 0.85)) ** 0.7,
    seg,
    half * 0.12,
    0.4
  );

/** A star lying down, one arm along +x, about 1 in reach. */
export function star(seed: number, around = 40, rings = 5): BufferGeometry {
  const g = ball(around, rings * 2);
  return crease(
    bend(g, (v) => {
      const a = Math.atan2(v.z, v.x);
      const out = Math.min(1, Math.hypot(v.x, v.z) * 1.0001);
      const arm = Math.abs(Math.cos(a * 2.5));
      const reach =
        0.28 +
        0.72 * arm ** 3.2 * (0.86 + 0.24 * noise(Math.round(a), seed, 1));
      const y = Math.max(-0.1, v.y);
      v.set(
        Math.cos(a) * out * reach,
        y * (0.3 - 0.14 * out) * (0.6 + 0.4 * arm),
        Math.sin(a) * out * reach
      );
    }),
    1.2
  );
}

/** A ribbed scallop, open side up, 1 across, its hinge at −x. */
export function scallop(): BufferGeometry {
  return sheet(
    (u, v) => {
      const a = (u - 0.5) * 2.5;
      const r = 0.12 + 0.88 * v;
      const rib = 0.045 * Math.cos(a * 17) * v;
      return [
        Math.cos(a) * r - 0.4,
        0.4 * v * v - 0.34 * Math.sqrt(Math.max(0, 1 - v)) + rib,
        -Math.sin(a) * r,
      ];
    },
    22,
    5,
    { thick: 0.05, angle: 1 }
  );
}

/** A whelk, its point along +x, about 1 long. */
export function whelk(): BufferGeometry {
  return limb(
    Array.from({ length: 22 }, (_, i): At => {
      const u = i / 21;
      const a = u * Math.PI * 6;
      const r = 0.34 * (1 - u) ** 1.2;
      return [u * 1.15 - 0.3, Math.cos(a) * r, Math.sin(a) * r];
    }),
    (u) => 0.3 * (1 - u) ** 1.1 + 0.02,
    40,
    6
  );
}

function kelp(): Model {
  const s = new Sculpt();
  const roll = dice(2);
  // Three stems, a leaf and its float at every joint.
  for (let i = 0; i < 3; i += 1) {
    const a = i * 2.1 + 0.4;
    const tall = [10, 8, 6.4][i];
    const lean = 0.05 + 0.06 * i;
    const at = (u: number): At => [
      Math.cos(a) * (0.3 + lean * tall * u) + 0.3 * Math.sin(u * 6 + i),
      u * tall - 0.2,
      Math.sin(a) * (0.3 + lean * tall * u) + 0.3 * Math.cos(u * 5 + i),
    ];
    s.add(
      limb([0, 0.25, 0.5, 0.75, 1].map(at), [0.15, 0.06], 7, 4),
      fade(0, 0x3c3a10, tall, 0x8a7a26)
    );
    const n = 5 + (2 - i);
    for (let k = 0; k <= n; k += 1) {
      const u = 0.16 + (0.84 * k) / n;
      const long = (2.7 - 1.3 * u) * (0.85 + 0.3 * roll());
      const [x, y, z] = at(u);
      const turn = k * 2.5 + i;
      s.within([x, y, z], [0, turn, 0], () => {
        s.add(
          strap(
            [
              [0, 0, 0],
              [long * 0.4, long * 0.42, 0],
              [long * 0.8, long * 0.5, 0.1],
              [long, long * 0.22, 0],
            ],
            (v) => 0.44 * Math.sin(Math.PI * Math.min(0.96, 0.1 + v * 0.86)),
            4,
            0.05,
            0.5
          ),
          fade(-0.5, 0x59601a, 1.4, [0xa8a236, 0x94982e, 0xb08a30][k % 3])
        );
        s.add(ball(5, 4), 0xc2a548, [0.12, 0.08, 0], [0.17, 0.24, 0.17]);
      });
    }
  }
  s.add(blob(4, 1, 0.6, 0.5), 0x4a3b1a, [0, 0, 0], [0.9, 0.4, 0.9]);
  return { body: s.done({ cell: 0.35, shade: [0.35, 0.35, 0.2] }) };
}

function fancoral(): Model {
  const s = new Sculpt();
  const roll = dice(5);
  const from = new Color(0x6d1f4d);
  const to = new Color(0xe2558b);
  // The net, two ways across each other, then the veins that hold it.
  const net = (u: number, v: number): At => {
    const a = (u - 0.5) * 2.7;
    const r = 0.5 + 3.3 * v * (0.84 + 0.3 * noise(u * 5, 2, 3));
    return [
      0.35 * Math.sin(u * 5) * v + 0.1,
      0.5 + Math.cos(a) * r,
      Math.sin(a) * r * 0.9,
    ];
  };
  for (const way of [-1, 1])
    for (let i = 0; i < 13; i += 1) {
      const u0 = 0.5 + (i / 12 - 0.5) * 1.3;
      const line: At[] = [];
      for (let k = 0; k <= 5; k += 1) {
        const v = 0.25 + k * 0.15;
        const u = u0 + way * (v - 0.6) * 0.42;
        if (u >= 0 && u <= 1) line.push(net(u, v));
      }
      if (line.length > 1)
        s.add(limb(line, 0.055, line.length * 2 - 2, 3), (c, _x, y) =>
          c.lerpColors(from, to, smooth(0.6, 3.6, y))
        );
    }
  const grow = (at: At, a: number, long: number, r: number, left: number) => {
    const u = Math.atan2(at[2], at[1]) / 2.7 + 0.5;
    const end: At = [
      0.35 * Math.sin(u * 5) * (at[1] / 4) + 0.06,
      at[1] + Math.cos(a) * long,
      at[2] + Math.sin(a) * long,
    ];
    s.add(limb([at, end], [r, r * 0.7], 1, 4), 0x8c1f5a);
    if (!left) return;
    for (const side of [-1, 1])
      grow(
        end,
        a * 0.95 + side * (0.34 + 0.16 * roll()),
        long * 0.86,
        r * 0.68,
        left - 1
      );
  };
  grow([0, -0.2, 0], 0, 1.05, 0.2, 3);
  s.add(rock(3, 2, 7), 0x7d6a55, [0, 0, 0], [0.7, 0.4, 0.8]);
  return {
    body: s.done({ cell: 0.18, grain: 0.2, shade: [0.35, 0.25, 0.35] }),
  };
}

function braincoral(): Model {
  const s = new Sculpt();
  // Its winding valleys, where a slow noise crosses the middle.
  const groove = (x: number, y: number, z: number) =>
    Math.abs(2 * ((noise(x * 2.3, y * 2.3, z * 2.3) * 3) % 1) - 1);
  const [a, b] = [new Color(0x4f6224), new Color(0xd9c763)];
  s.add(
    bend(blob(2, 8, 0.12, 0.9), (v) => {
      v.multiplyScalar(0.95 + 0.07 * smooth(0.1, 0.7, groove(v.x, v.y, v.z)));
    }),
    (c, x, y, z) =>
      c.lerpColors(
        a,
        b,
        smooth(0.1, 0.65, groove(x / 1.8, y / 1.45, z / 1.75))
      ),
    [0, 0.45, 0],
    [1.8, 1.45, 1.75]
  );
  return { body: s.done({ cell: 0.25, damp: 0.5 }) };
}

function tubesponge(): Model {
  const s = new Sculpt();
  const roll = dice(9);
  for (let i = 0; i < 6; i += 1) {
    const a = i * 2.4;
    const r = i ? 0.62 : 0;
    const tall = 2.2 + 1.7 * roll();
    const w = 0.42 + 0.14 * roll();
    s.add(
      bend(
        lathe(
          [
            [w * 0.7, -0.2],
            [w * 0.8, tall * 0.3],
            [w, tall * 0.7],
            [w * 1.06, tall],
            [w * 0.72, tall + 0.04],
            [w * 0.6, tall * 0.72],
            [0.02, tall * 0.7],
          ],
          9,
          1
        ),
        (v) => {
          const u = v.y / tall;
          v.x += 0.35 * u * u;
          v.multiplyScalar(1 + 0.05 * Math.sin(v.y * 5 + i));
        }
      ),
      (c, x, y, z) =>
        c
          .set(
            Math.hypot(x, z) < w * 0.8 && y > tall * 0.6 ? 0x4a1c4e : 0xc26a1d
          )
          .lerp(YELLOW, 0.75 * smooth(0, tall, y)),
      [Math.cos(a) * r, 0, Math.sin(a) * r],
      1,
      [0, -a, 0]
    );
  }
  return { body: s.done({ cell: 0.2 }) };
}
const YELLOW = new Color(0xf0b23a);

function starfish(): Model {
  const s = new Sculpt();
  s.add(star(2), patchy(0xd8481f, 0xf08a3c, 0.35), [0, 0.12, 0], [1.7, 2, 1.7]);
  // The knobs down each arm.
  for (let i = 0; i < 5; i += 1)
    for (let k = 0; k < 4; k += 1) {
      const a = (i / 5) * Math.PI * 2;
      const r = 0.2 + k * 0.36;
      s.add(
        ball(5, 3),
        0xffd9a0,
        [Math.cos(a) * r, 0.68 - k * 0.12, Math.sin(a) * r],
        0.09 - k * 0.012
      );
    }
  return { body: s.done({ cell: 0.15, grain: 0.2 }) };
}

function urchin(): Model {
  const s = new Sculpt();
  s.add(ball(10, 7), 0x2a1236, [0, 0.55, 0], [0.7, 0.6, 0.7]);
  for (let i = 0; i < 54; i += 1) {
    const y = 1 - (1.25 * (i + 0.5)) / 54;
    const a = i * 2.39996;
    const r = Math.sqrt(1 - y * y);
    const up = new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    s.stand(
      drum(0.055, 0.004, 1.15, 3).translate(0, 0.55, 0),
      fade(0.2, 0x3b1552, 1.1, 0xb878d8),
      [up.x * 0.5, 0.55 + up.y * 0.42, up.z * 0.5],
      up,
      1 + 0.25 * noise(i, 0, 0)
    );
  }
  return { body: s.done({ cell: 0.16, grain: 0.1, shade: [0.4, 0.3, 0.45] }) };
}

function stone(): Model {
  const s = new Sculpt();
  s.add(
    rock(4, 5, 12),
    patchy(0x6f6457, 0x8f8069, 0.5, 0.3),
    [0, 0.42, 0],
    [1.12, 0.98, 1.02]
  );
  s.barnacles(16, 2, 0.8, 0.13);
  s.weed(3, 5, 0.7, 0.8);
  return { body: s.done({ cell: 0.18, damp: 0.5, grain: 0.45 }) };
}

function slabrock(): Model {
  const s = new Sculpt();
  const paint = patchy(0x5c5a60, 0x7e7a78, 0.6, 0.3);
  s.add(rock(21, 4, 9), paint, [0, 0.2, 0], [1.75, 0.55, 1.5], [0, 0, 0.08]);
  s.add(
    rock(22, 4, 9),
    paint,
    [0.15, 0.85, 0.1],
    [1.4, 0.45, 1.25],
    [0.05, 1, -0.1]
  );
  s.add(
    rock(23, 3, 9),
    paint,
    [-0.2, 1.4, -0.1],
    [0.95, 0.4, 0.8],
    [0, 2, 0.16]
  );
  return { body: s.done({ cell: 0.2, damp: 0.5, grain: 0.45 }) };
}

function shells(): Model {
  const s = new Sculpt();
  const pink = fade(-0.3, 0xc8674e, 0.4, 0xf6d3b8);
  s.add(scallop(), pink, [0.5, 0.36, 0.3], 1, [0.2, 0.6, 0.45]);
  s.add(
    scallop(),
    fade(-0.3, 0x8c5a72, 0.4, 0xf0dbe0),
    [-0.8, 0.16, 0.6],
    0.7,
    [-0.15, 2.4, 0.1]
  );
  s.add(
    whelk(),
    (c, x, _y, z) =>
      c.set(Math.sin(x * 26 + z * 6) > 0.2 ? 0xa85b2c : 0xf0d9ae),
    [-0.2, 0.32, -0.7],
    1.2,
    [0, 0.8, -0.16]
  );
  s.add(ball(8, 6), 0xf7ece6, [0.2, 0.2, 1.1], 0.2);
  return { body: s.done({ cell: 0.13, grain: 0.2 }) };
}

const PLANKS = [0x8c6a42, 0x75573a, 0x9c7a50, 0x66492e];

function crate(): Model {
  const s = new Sculpt();
  const roll = dice(3);
  s.within([0, 1.12, 0], [0.1, 0.2, -0.14], () => {
    for (const [turn, gap] of [
      [[0, 0, 0], -1],
      [[Math.PI / 2, 0, 0], -1],
      [[-Math.PI / 2, 0, 0], 2],
      [[0, 0, Math.PI / 2], -1],
      [[0, 0, -Math.PI / 2], 1],
    ] as [At, number][])
      s.within([0, 0, 0], turn, () => {
        for (let i = 0; i < 4; i += 1)
          if (i !== gap)
            s.add(
              beam(2.2, 0.14, 0.5),
              PLANKS[Math.floor(roll() * 4)],
              [0, 1.1, -0.81 + i * 0.54],
              1,
              [0.05 * (roll() - 0.5), 0.05 * (roll() - 0.5), 0]
            );
      });
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        s.add(beam(2.5, 0.3, 0.3), 0x5e442b, [x * 1.1, 0, z * 1.1], 1, [
          0,
          0,
          Math.PI / 2,
        ]);
    for (const x of [-1, 1])
      s.add(beam(2.5, 0.26, 0.26), 0x5e442b, [x * 1.1, 1.16, 0], 1, [
        0,
        Math.PI / 2,
        0,
      ]);
  });
  s.add(heap(1.9, 1.6, 0.5, 3, 12), 0x9c7d52, [-0.6, 0, 0.3]);
  return { body: s.done(fine) };
}

function barrel(): Model {
  const s = new Sculpt();
  s.within([0, 1.18, 0], [0.12, 0.4, 0.2], () => {
    s.add(
      lathe(
        [
          [0.02, -1.2],
          [0.78, -1.2],
          [0.82, -1.3],
          [0.92, -1.3],
          [1.08, -0.5],
          [1.1, 0],
          [1.08, 0.5],
          [0.92, 1.3],
          [0.82, 1.3],
          [0.78, 1.16],
          [0.02, 1.16],
        ],
        16
      ),
      (c, x, _y, z) =>
        c.set(
          PLANKS[Math.abs(Math.round((Math.atan2(z, x) / Math.PI) * 8)) % 4]
        )
    );
    for (const [y, r] of [
      [-0.95, 1],
      [-0.42, 1.1],
      [0.42, 1.1],
      [0.95, 1],
    ])
      s.add(drum(r, r, 0.17, 16), rusty(0x5a6064, 0.7, 0.8), [0, y, 0]);
  });
  s.barnacles(12, 4, 1.4, 0.16);
  s.add(heap(1.8, 1.7, 0.5, 5, 12), 0x9c7d52, [0.4, 0, 0.1]);
  return { body: s.done(fine) };
}

function porthole(): Model {
  const s = new Sculpt();
  s.within([0, 0.5, 0], [0.42, 0.3, 0.1], () => {
    s.add(
      lathe(
        [
          [0.98, -0.12],
          [1.42, -0.12],
          [1.5, 0],
          [1.42, 0.14],
          [1.2, 0.2],
          [1.02, 0.12],
          [0.98, -0.12],
        ],
        22,
        0.8
      ),
      BRASS
    );
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      s.add(
        ball(6, 4),
        0x8c6a2a,
        [Math.cos(a) * 1.3, 0.16, Math.sin(a) * 1.3],
        [0.12, 0.1, 0.12]
      );
    }
    // The glass, cracked, a piece gone.
    s.add(
      sheet(
        (u, v) => [
          Math.cos(u * 6.283) * v * 1.02,
          0,
          -Math.sin(u * 6.283) * v * 1.02,
        ],
        11,
        3,
        {
          thick: 0.05,
          isLoop: true,
          keep: (u, v) => !(u > 0.55 && u < 0.8 && v > 0.3),
        }
      ),
      patchy(0x3f7d86, 0x9ed2d2, 0.5)
    );
    s.add(hoop(0.22, 0.08, 8, 5), BRASS, [1.6, 0.05, 0]);
  });
  s.add(heap(1.7, 1, 0.42, 2, 12), 0x9c7d52, [0, 0, -0.8]);
  return { body: s.done({ cell: 0.18, grain: 0.25 }) };
}

function chainpile(): Model {
  const s = new Sculpt();
  const coil: At[] = [];
  for (let i = 0; i <= 22; i += 1) {
    const a = i * 0.72;
    const r = 1.35 - 0.045 * i;
    coil.push([
      Math.cos(a) * r,
      0.12 + i * 0.045 + 0.08 * Math.sin(i * 1.7),
      Math.sin(a) * r,
    ]);
  }
  chain(s, coil, 1.05, rusty(0x50565a, 0.85, 0.7), 4, 7);
  return { body: s.done({ cell: 0.2 }) };
}

function rustplate(): Model {
  const s = new Sculpt();
  const at = (u: number, v: number): At => [
    (u - 0.5) * 3.4,
    1.9 * u * u + 0.3 * Math.sin(v * 5) * u,
    (0.5 - v) * 2.9 + 0.25 * Math.sin(u * 7),
  ];
  const isThere = (u: number, v: number) =>
    noise(u * 7, v * 5, 4) > 0.3 || (u > 0.15 && u < 0.65 && v < 0.8);
  s.add(
    sheet(at, 10, 7, { thick: 0.13, keep: isThere }),
    rusty(0x5f8088, 0.8, 0.9)
  );
  // A rib still riveted across it.
  for (const u of [0.35, 0.62])
    s.add(
      limb(
        [0.08, 0.35, 0.65, 0.92].map((v): At => {
          const [x, y, z] = at(u, v);
          return [x, y + 0.08, z];
        }),
        0.12,
        6,
        4
      ),
      rusty(0x4c5c60, 1, 0.8)
    );
  for (let i = 0; i < 12; i += 1) {
    const [x, y, z] = at(0.2 + (i % 6) * 0.11, i < 6 ? 0.12 : 0.55);
    s.add(ball(5, 3), 0x9a5a30, [x, y + 0.02, z], [0.1, 0.09, 0.1]);
  }
  s.add(heap(1.3, 1.7, 0.45, 4, 12), 0x8c7658, [-1.3, 0, 0]);
  return { body: s.done({ cell: 0.18 }) };
}

/** A six-sided basalt column with a worn rim, its foot at 0. */
export function column(tall: number, r: number, tilt = 0): BufferGeometry {
  return crease(
    bend(drum(r, r, tall, 6, 1).translate(0, tall / 2, 0), (v) => {
      if (v.y > tall / 2) v.y += v.x * tilt;
    }),
    0.3
  );
}
export const BASALT = patchy(0x4a464c, 0x6b6466, 1.2, 0.3);

function basalt(): Model {
  const s = new Sculpt();
  for (let i = 0; i < 9; i += 1) {
    const ring = i ? (i < 7 ? 1 : 2) : 0;
    const a = (i * Math.PI) / 3 + (ring === 2 ? 0.52 : 0);
    const d = ring === 2 ? 1.36 : ring * 0.8;
    const tall = [3.1, 2.2, 1.5, 2.6, 1.1, 1.8, 2.4, 0.7, 0.9][i];
    s.add(
      column(tall + 0.3, 0.46, 0.14 * Math.sin(i * 2.2)),
      (c, x, y, z) => {
        BASALT(c, x + i, y, z, 0, 0, 0);
        c.multiplyScalar(y > tall ? 1.5 : 1);
      },
      [Math.cos(a) * d, -0.3, Math.sin(a) * d],
      1,
      [0, 0.52, 0]
    );
  }
  return { body: s.done({ cell: 0.25, grain: 0.4 }) };
}

/** Lava's own light: white-yellow in the middle of it, red at the edge. */
export const LAVA: Tint = (c, x, y, z) => {
  const k = fbm(x * 1.4 + 4, y * 1.4, z * 1.4);
  c.lerpColors(HOT, WHITE_HOT, smooth(0.36, 0.68, k));
};
const HOT = new Color(0xd8300a);
const WHITE_HOT = new Color(0xffc23a);

function ember(): Model {
  const s = new Sculpt();
  const roll = dice(6);
  // Black crust in plates, with the fire showing between them.
  for (let i = 0; i < 9; i += 1) {
    const y = 0.95 - (i / 9) * 0.9;
    const a = i * 2.4;
    const r = Math.sqrt(1 - y * y);
    const up = new Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    s.stand(
      rock(i + 40, 2, 6),
      patchy(0x211c20, 0x3d3034, 0.4),
      [up.x * 0.78, up.y * 0.55, up.z * 0.78],
      up,
      [0.5 + 0.1 * roll(), 0.24, 0.46],
      roll() * 6
    );
  }
  const glow = new Sculpt().add(
    blob(3, 3, 0.2),
    LAVA,
    [0, 0.05, 0],
    [0.95, 0.68, 0.95]
  );
  return {
    body: s.done({ cell: 0.2, shade: [0.45, 0.2, 0.15] }),
    glow: glow.bare(),
  };
}

function sulphur(): Model {
  const s = new Sculpt();
  const roll = dice(8);
  s.add(
    blob(6, 4, 0.5, 0.5),
    patchy(0xb8861a, 0xe8d24a, 0.4),
    [0, 0, 0],
    [1.5, 0.6, 1.3]
  );
  for (let i = 0; i < 16; i += 1) {
    const a = i * 2.4;
    const r = 0.25 + 0.24 * Math.sqrt(i);
    const up = new Vector3(Math.cos(a) * r * 0.7, 1, Math.sin(a) * r * 0.7);
    s.stand(
      crease(drum(0.17, 0.02, 0.9 + 0.5 * roll(), 5).translate(0, 0.3, 0), 0.3),
      fade(0, 0xc08a10, 0.8, 0xfff07a),
      [Math.cos(a) * r, 0.42 - 0.1 * r, Math.sin(a) * r],
      up.normalize(),
      1,
      roll() * 6
    );
  }
  return { body: s.done({ cell: 0.16, shade: [0.5, 0.35, 0.15] }) };
}

/** A tall splinter of ice, its foot at 0. */
export function splinter(tall: number, r: number, seed: number) {
  return crease(
    bend(drum(r, r * 0.1, tall, 7, 4).translate(0, tall / 2, 0), (v) => {
      const k = 0.72 + 0.6 * noise(v.x * 3 + seed * 5, v.y * 1.1, v.z * 3);
      v.x = v.x * k + 0.12 * r * Math.sin(v.y * 1.3 + seed);
      v.z *= k;
    }),
    0.3
  );
}
/** Snow on what faces up, blue in the walls. */
export const ICE: Tint = (c, x, y, z, _nx, ny) => {
  c.lerpColors(BLUE, PALE, smooth(0.3, 0.7, fbm(x * 0.6, y * 0.22, z * 0.6)));
  c.lerp(SNOW, smooth(0.45, 0.8, ny));
};
const BLUE = new Color(0x4fa3c9);
const PALE = new Color(0xb4e0ee);
const SNOW = new Color(0xf6fbff);

function icespike(): Model {
  const s = new Sculpt();
  for (const [x, z, tall, r, lean] of [
    [0, 0, 4.4, 0.62, 0.05],
    [0.55, 0.42, 2.8, 0.42, 0.3],
    [-0.5, 0.35, 2.2, 0.4, -0.3],
    [0.1, -0.6, 1.7, 0.36, 0.1],
  ])
    s.add(splinter(tall, r, x + tall), ICE, [x, -0.2, z], 1, [
      z * 0.4,
      0,
      -lean,
    ]);
  s.add(heap(1.2, 1.1, 0.35, 1, 10), 0xeef6fb, [0, 0, 0]);
  return { body: s.done({ cell: 0.24, shade: ICE_SHADE, grain: 0.18 }) };
}

function iceblock(): Model {
  const s = new Sculpt();
  s.add(
    rock(31, 4, 9, 0.06),
    ICE,
    [0, 0.75, 0],
    [1.6, 1.35, 1.45],
    [0.1, 0, 0.12]
  );
  s.add(rock(32, 3, 8, 0.06), ICE, [1.15, 0.25, 0.75], [0.6, 0.5, 0.5]);
  return { body: s.done({ cell: 0.25, shade: ICE_SHADE, grain: 0.18 }) };
}

function snowdrift(): Model {
  const s = new Sculpt();
  // Steep on the side the wind blew to, with a lip.
  s.add(
    bend(heap(1.9, 1.35, 0.95, 7, 22), (v) => {
      v.x += Math.max(0, v.y) * 0.85;
    }),
    (c, _x, y) => c.lerpColors(PALE, SNOW, smooth(0, 0.5, y))
  );
  return { body: s.done({ cell: 0.2, shade: ICE_SHADE, grain: 0.12 }) };
}

function glowshroom(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  for (const [x, z, tall, r] of [
    [0, 0, 2.6, 1],
    [0.95, 0.5, 1.5, 0.62],
    [-0.75, 0.7, 1.1, 0.5],
    [-0.4, -0.85, 1.9, 0.7],
  ]) {
    const top: At = [x * 1.25, tall, z * 1.25];
    s.add(
      limb(
        [[x, -0.2, z], [x, tall * 0.5, z], top],
        [0.17 * r + 0.08, 0.12 * r],
        5,
        6
      ),
      fade(0, 0x24344a, tall, 0x86a8c0)
    );
    // A dark cap: the light is under it and in its spots.
    s.add(
      lathe(
        [
          [r * 0.98, -0.02],
          [r, 0.08],
          [r * 0.8, 0.42 * r],
          [r * 0.42, 0.64 * r],
          [0, 0.7 * r],
        ],
        13,
        1.4
      ),
      fade(0, 0x1e6f7c, 0.6 * r, 0x2b3f77),
      top
    );
    glow.add(
      lathe(
        [
          [0.1, 0.1],
          [r * 0.6, 0.1],
          [r * 0.97, 0],
        ].reverse() as [number, number][],
        13,
        1.4
      ),
      (c, px, _y, pz) =>
        c
          .set(0x7dffe0)
          .multiplyScalar(
            0.55 + 0.45 * Math.abs(Math.sin(Math.atan2(pz, px) * 13))
          ),
      top,
      [1, -1, 1]
    );
    for (let i = 0; i < 5; i += 1) {
      const a = i * 1.26 + x;
      glow.add(
        ball(5, 3),
        0xa8fff0,
        [
          top[0] + Math.cos(a) * r * 0.62,
          top[1] + 0.52 * r,
          top[2] + Math.sin(a) * r * 0.62,
        ],
        0.1 * r + 0.02
      );
    }
  }
  return {
    body: s.done({ cell: 0.2, shade: [0.35, 0.45, 0.6] }),
    glow: glow.bare(),
  };
}

function glowkelp(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  for (let i = 0; i < 5; i += 1) {
    const a = i * 2.4;
    const tall = 6 + 3 * noise(i * 1.3, 8, 0);
    const [x, z] = [Math.cos(a) * 0.6, Math.sin(a) * 0.6];
    s.add(blade(tall, 0.42, i * 2.3, 7), fade(0, 0x10283a, tall, 0x2f7f8c), [
      x,
      -0.2,
      z,
    ]);
    for (let k = 1; k < 5; k += 1) {
      const u = k / 5;
      glow.add(
        ball(6, 5),
        i % 2 ? 0x5effc8 : 0x66d8ff,
        [
          x + 0.09 * tall * Math.sin(u * 4 + i * 2.3) * u + 0.16,
          u * tall - 0.2,
          z + 0.07 * tall * Math.cos(u * 5 + i * 4.6) * u + 0.2,
        ],
        [0.15, 0.24, 0.15]
      );
    }
  }
  return {
    body: s.done({ cell: 0.35, shade: [0.4, 0.5, 0.6] }),
    glow: glow.bare(),
  };
}

export const BONE = patchy(0xb9a98a, 0xe9dfc6, 1.2, 0.35);

function bone(): Model {
  const s = new Sculpt();
  s.within([0, 0.4, 0.2], [0, 0.5, 0.16], () => {
    s.add(
      limb(
        [
          [-1.5, 0, 0],
          [-0.5, 0.1, 0],
          [0.6, 0.1, 0.05],
          [1.5, 0, 0],
        ],
        (u) => 0.24 + 0.2 * (2 * u - 1) ** 2,
        8,
        8
      ),
      BONE
    );
    for (const [x, z] of [
      [-1.6, 0.27],
      [-1.6, -0.27],
      [1.6, 0.25],
      [1.6, -0.25],
    ])
      s.add(blob(x + z, 2, 0.15), BONE, [x, 0, z], [0.42, 0.38, 0.38]);
  });
  // A rib standing out of the sand behind it.
  s.add(
    limb(
      [
        [-0.6, -0.3, -0.9],
        [-0.7, 1, -1],
        [-0.3, 2, -1.1],
        [0.5, 2.5, -1.1],
      ],
      [0.2, 0.07],
      8,
      6
    ),
    BONE
  );
  s.add(heap(1.6, 1, 0.3, 4, 10), 0x48505c, [-0.9, 0, 0.3]);
  return { body: s.done({ cell: 0.2, shade: [0.32, 0.27, 0.25] }) };
}

function tubeworm(): Model {
  const s = new Sculpt();
  const roll = dice(12);
  for (let i = 0; i < 8; i += 1) {
    const a = i * 2.4;
    const r = 0.22 + 0.3 * Math.sqrt(i);
    const tall = 1.8 + 1.9 * roll();
    const [c, z] = [Math.cos(a), Math.sin(a)];
    const top: At = [c * (r + 0.5), tall, z * (r + 0.5)];
    s.add(
      limb(
        [
          [c * r * 0.6, -0.2, z * r * 0.6],
          [c * (r + 0.1), tall * 0.5, z * (r + 0.1)],
          top,
        ],
        [0.19, 0.24],
        5,
        7
      ),
      (k, x, y, zz) =>
        k
          .set(Math.sin(y * 9) > 0.55 ? 0xa89c86 : 0xe8e0cc)
          .multiplyScalar(0.9 + 0.1 * noise(x, y, zz))
    );
    for (let k = 0; k < 5; k += 1) {
      const b = k * 1.26 + i;
      s.add(
        limb(
          [
            [0, -0.1, 0],
            [Math.cos(b) * 0.12, 0.3, Math.sin(b) * 0.12],
            [Math.cos(b) * 0.34, 0.62, Math.sin(b) * 0.34],
          ],
          [0.13, 0.04],
          2,
          4
        ),
        fade(0, 0x8c0f1a, 0.6, 0xf0442e),
        top
      );
    }
  }
  s.add(rock(9, 2, 7), 0x3a3334, [0, 0, 0], [1, 0.35, 1]);
  return { body: s.done({ cell: 0.18, shade: [0.35, 0.2, 0.25] }) };
}

export const buildProp: Record<PropId, () => Model> = {
  kelp,
  fancoral,
  braincoral,
  tubesponge,
  starfish,
  urchin,
  rock: stone,
  slabrock,
  shells,
  crate,
  barrel,
  porthole,
  chainpile,
  rustplate,
  basalt,
  ember,
  sulphur,
  icespike,
  iceblock,
  snowdrift,
  glowshroom,
  glowkelp,
  bone,
  tubeworm,
  ...BONES_PROPS,
  ...CITY_PROPS,
  ...AIRPORT_PROPS,
  ...CANYON_PROPS,
  ...CASTLE_PROPS,
};
