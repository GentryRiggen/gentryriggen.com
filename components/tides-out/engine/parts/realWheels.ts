import { BufferAttribute, BufferGeometry } from "three";
import {
  bend,
  crease,
  drum,
  lathe,
  smooth,
  type At,
  type Sculpt,
  type Tint,
} from "../models/kit";
import { PAINT, part } from "./finish";
import type { PartModel } from "./kinds";

/**
 * Wheels off real cars: tyres with sidewalls, and proper rims with a dish, a
 * brake disc behind them and nuts. As in wheels.ts: the axle along z, radius
 * 1, 1 wide, the outside at +z (the car turns the far ones round), and lit
 * by how deep a place is, never from above.
 */

const RUBBER = 0x1d2022;
const TAU = Math.PI * 2;
const finish = {
  isTurning: true,
  cell: 0.06,
  grain: 0.03,
  shade: [0.36, 0.34, 0.36] as At,
};

type Line = readonly (readonly [r: number, z: number])[];
const turned = (line: Line, n: number, angle = 0.55) =>
  lathe(line, n, angle).rotateX(Math.PI / 2);

/** Bare metal: brighter the more it looks out, darker the deeper it is. */
const alloy =
  (hex: number, deep = 0.2): Tint =>
  (c, _x, _y, z, nx, ny, nz) =>
    c
      .set(hex)
      .multiplyScalar(
        (0.42 + 0.5 * smooth(-0.1, 0.95, nz) + 0.1 * Math.abs(nx * ny)) *
          (0.62 + 0.38 * smooth(deep - 0.25, deep + 0.2, z))
      );

const SILVER = 0xdfe5ea;
const GUN = 0x5a626a;

function trued(build: (s: Sculpt) => void) {
  return bend(part(build, finish), (v) => {
    const far = Math.hypot(v.x, v.y);
    if (far > 1) v.set(v.x / far, v.y / far, v.z);
    v.z = Math.max(-0.515, Math.min(0.515, v.z));
  });
}

/** A tyre whose hole is `rim` across, with a crisp shoulder and a groove or
 *  two; `band` is the colour of a ring on its wall. */
function tyre(s: Sculpt, rim: number, n = 28, grooves = 1, band?: number) {
  const wall = (rim + 1) / 2;
  const line: [number, number][] = [
    [rim - 0.02, -0.4],
    [rim + 0.03, -0.47],
    [wall, -0.5],
    [0.955, -0.45],
    [0.995, -0.36],
  ];
  for (let i = 0; i < grooves; i += 1) {
    const z = grooves === 1 ? 0 : -0.14 + 0.28 * (i / (grooves - 1));
    line.push(
      [1, z - 0.035],
      [0.965, z - 0.025],
      [0.965, z + 0.025],
      [1, z + 0.035]
    );
  }
  line.push(
    [0.995, 0.36],
    [0.955, 0.45],
    [wall, 0.5],
    [rim + 0.03, 0.47],
    [rim - 0.02, 0.4]
  );
  s.add(turned(line, n, 0.6), RUBBER);
  if (band)
    s.add(
      turned(
        [
          [wall + 0.04, 0.485],
          [wall + 0.03, 0.512],
          [rim + 0.05, 0.505],
          [rim + 0.04, 0.475],
        ],
        n
      ),
      band
    );
  // The far side is only ever seen underneath.
  s.add(
    turned(
      [
        [rim, -0.4],
        [rim - 0.05, -0.3],
        [0, -0.3],
      ],
      14
    ),
    0x15171a
  );
}

/** The rim's lip and the barrel behind it, down to `floor`. */
function barrel(
  s: Sculpt,
  rim: number,
  floor: number,
  paint: Tint,
  lip = 0.05
) {
  s.add(
    turned(
      [
        [rim + 0.012, 0.42],
        [rim + 0.012, 0.475],
        [rim - 0.012, 0.49],
        [rim - lip, 0.47],
        [rim - lip - 0.02, 0.4],
        [rim - lip - 0.035, floor],
      ],
      30,
      0.5
    ),
    paint
  );
  // The dark behind, and the brake in it.
  s.add(
    turned(
      [
        [rim - lip - 0.03, floor],
        [0, floor - 0.005],
      ],
      20
    ),
    0x0e1012
  );
  s.add(
    turned(
      [
        [rim * 0.74, floor],
        [rim * 0.74, floor + 0.05],
        [rim * 0.36, floor + 0.055],
        [rim * 0.34, floor],
      ],
      22,
      0.5
    ),
    (c, x, y, z, nx, ny, nz) => c.set(0x8a9299).multiplyScalar(0.4 + 0.45 * nz)
  );
}

/** A spoke from the hub to the rim: a ridge, wide `w0` in and `w1` out. */
function spoke(
  r0: number,
  r1: number,
  w0: number,
  w1: number,
  z0: number,
  z1: number,
  thick = 0.1,
  lean = 0
) {
  const p: number[] = [];
  const N = 3;
  for (let i = 0; i <= N; i += 1) {
    const u = i / N;
    const r = r0 + (r1 - r0) * u;
    const w = (w0 + (w1 - w0) * u) / 2;
    const z = z0 + (z1 - z0) * u ** 1.6;
    const y = lean * u;
    p.push(
      r,
      y - w,
      z - 0.02,
      r,
      y - w * 0.55,
      z,
      r,
      y + w * 0.55,
      z,
      r,
      y + w,
      z - 0.02
    );
    p.push(r, y + w * 0.9, z - thick, r, y - w * 0.9, z - thick);
  }
  const ix: number[] = [];
  for (let i = 0; i < N; i += 1)
    for (const k of [0, 1, 2, 3, 5]) {
      const [a, b] = [i * 6 + k, i * 6 + ((k + 1) % 6)];
      ix.push(a, a + 6, b + 6, a, b + 6, b);
    }
  return mesh(p, ix);
}
function mesh(p: number[], ix: number[]) {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setIndex(ix);
  return crease(g, 0.4);
}
function hub(s: Sculpt, r: number, z: number, paint: number | Tint, nuts = 5) {
  s.add(
    turned(
      [
        [r, z - 0.12],
        [r, z],
        [r * 0.86, z + 0.02],
        [r * 0.4, z + 0.02],
        [r * 0.36, z + 0.045],
        [0, z + 0.05],
      ],
      16,
      0.5
    ),
    paint
  );
  for (let i = 0; i < nuts; i += 1) {
    const a = ((i + 0.5) / nuts) * TAU;
    s.add(drum(0.028, 0.024, 0.04, 6).rotateX(Math.PI / 2), 0x2a2e32, [
      Math.cos(a) * r * 0.66,
      Math.sin(a) * r * 0.66,
      z + 0.03,
    ]);
  }
}
const each = (s: Sculpt, n: number, build: (i: number) => void, from = 0) => {
  for (let i = 0; i < n; i += 1)
    s.within([0, 0, 0], [0, 0, from + (i / n) * TAU], () => build(i));
};

/** Five split spokes in a big thin rim. */
export function alloyWheel(): PartModel {
  return {
    body: trued((s) => {
      const metal = alloy(SILVER, 0.36);
      tyre(s, 0.77);
      barrel(s, 0.77, 0.02, alloy(SILVER, 0.3), 0.035);
      each(s, 5, () => {
        for (const y of [-1, 1])
          s.within([0, 0, 0], [0, 0, y * 0.13], () =>
            s.add(
              spoke(0.1, 0.75, 0.13, 0.085, 0.36, 0.43, 0.13, y * 0.03),
              metal
            )
          );
      });
      hub(s, 0.17, 0.39, metal);
    }),
  };
}

/** Many thin crossed spokes. */
export function meshWheel(): PartModel {
  return {
    body: trued((s) => {
      const metal = alloy(0xe9e4d8, 0.34);
      tyre(s, 0.72);
      barrel(s, 0.72, 0.04, alloy(SILVER, 0.3), 0.05);
      each(s, 10, () => {
        for (const y of [-1, 1])
          s.add(
            spoke(0.13, 0.69, 0.055, 0.05, 0.36, 0.41, 0.08, y * 0.21),
            metal
          );
      });
      hub(s, 0.17, 0.38, metal, 4);
    }),
  };
}

/** A deep polished lip and five thick dark spokes at the bottom of it. */
export function dishWheel(): PartModel {
  return {
    body: trued((s) => {
      const metal = alloy(GUN, 0.12);
      tyre(s, 0.7);
      barrel(s, 0.7, -0.06, alloy(0xf2f6f9, 0.05), 0.05);
      each(s, 5, () =>
        s.add(spoke(0.1, 0.64, 0.24, 0.17, 0.2, 0.12, 0.16), metal)
      );
      hub(s, 0.2, 0.22, alloy(0xf2f6f9, 0.2));
    }),
  };
}

/** Knobbly, with a small steel rim held on by a ring of bolts. */
export function trailWheel(): PartModel {
  return {
    body: trued((s) => {
      const RIM = 0.56;
      s.add(
        turned(
          [
            [RIM - 0.02, -0.38],
            [RIM + 0.04, -0.46],
            [0.76, -0.49],
            [0.91, -0.42],
            [0.93, -0.3],
            [0.93, 0.3],
            [0.91, 0.42],
            [0.76, 0.49],
            [RIM + 0.04, 0.46],
            [RIM - 0.02, 0.38],
          ],
          22,
          0.5
        ),
        RUBBER
      );
      s.add(
        turned(
          [
            [RIM, -0.4],
            [0, -0.3],
          ],
          14
        ),
        0x15171a
      );
      // Blocks round the edge, and staggered down the middle.
      each(s, 15, (i) => {
        for (const z of [-1, 1])
          s.add(
            block3(0.85, 1, 0.2, 0.24, z * 0.38, 0.05, z),
            RUBBER,
            [0, 0, 0],
            1,
            [0, 0, z * 0.08 + (i % 2) * 0.03]
          );
        s.add(
          block3(0.9, 1, 0.19, 0.2, i % 2 ? 0.12 : -0.12, 0.02, 0),
          RUBBER,
          [0, 0, 0],
          1,
          [0, 0, 0.2]
        );
      });
      const metal = alloy(0x3b4147, 0.2);
      barrel(s, RIM, 0.02, metal, 0.12);
      // The ring takes the second paint.
      s.add(
        turned(
          [
            [RIM + 0.015, 0.45],
            [RIM + 0.01, 0.5],
            [RIM - 0.1, 0.5],
            [RIM - 0.11, 0.45],
          ],
          26
        ),
        PAINT.trim
      );
      each(s, 8, () =>
        s.add(drum(0.024, 0.02, 0.03, 6).rotateX(Math.PI / 2), 0xb8c0c6, [
          RIM - 0.045,
          0,
          0.505,
        ])
      );
      each(s, 6, () =>
        s.add(spoke(0.1, 0.46, 0.2, 0.15, 0.3, 0.24, 0.14), metal)
      );
      hub(s, 0.16, 0.33, alloy(0xb8c0c6, 0.3), 6);
    }),
  };
}
/** A block of tread from r0 to r1, `long` round and `wide` across. */
function block3(
  r0: number,
  r1: number,
  long: number,
  wide: number,
  z: number,
  taper: number,
  out: number
) {
  const p: number[] = [];
  for (const [r, k] of [
    [r0, 0],
    [r1, taper],
  ])
    for (const [y, w] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const half = long / 2 - k * 0.5;
      const far = Math.max(-0.5, Math.min(0.5, z + (w * wide) / 2 - k * out));
      p.push(Math.sqrt(r * r - half * half), y * half, far);
    }
  return mesh(
    p,
    [
      4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3,
      0, 4, 3, 4, 7,
    ]
  );
}

/** Chrome wires, a knock-off nut and a white band. */
export function wireWheel(): PartModel {
  return {
    body: trued((s) => {
      const chrome = alloy(0xf4f8fb, 0.2);
      tyre(s, 0.68, 28, 1, 0xf1eee4);
      barrel(s, 0.68, -0.04, chrome, 0.05);
      each(s, 18, (i) => {
        const y = i % 2 ? 1 : -1;
        s.add(
          spoke(
            0.12,
            0.64,
            0.045,
            0.04,
            i % 4 < 2 ? 0.34 : 0.2,
            0.22,
            0.03,
            y * 0.16
          ),
          chrome
        );
      });
      s.add(
        turned(
          [
            [0.13, -0.02],
            [0.13, 0.32],
            [0.15, 0.36],
            [0.11, 0.41],
            [0.05, 0.45],
            [0, 0.455],
          ],
          16
        ),
        chrome
      );
      for (const a of [0, Math.PI / 2])
        s.add(
          spoke(-0.2, 0.2, 0.05, 0.05, 0.42, 0.42, 0.05),
          chrome,
          [0, 0, 0],
          1,
          [0, 0, a]
        );
    }),
  };
}
