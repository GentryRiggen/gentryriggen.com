import type { BufferGeometry } from "three";
import {
  ball,
  beam,
  chain,
  drum,
  hoop,
  limb,
  mossy,
  rusty,
  Sculpt,
  smooth,
  type At,
  type Tint,
} from "@/components/tides-out/engine/models/kit";
import {
  bar,
  BRASS,
  cone,
  DARK_TIMBER,
  finish,
  pieces,
  slab,
  stones,
} from "./kit";

/**
 * The floodgate: two stone towers, and between them a great iron-bound door
 * that a wheel and its cogs haul up. It faces +z; the river comes out that way.
 */

const PI = Math.PI;

export interface GateModel {
  still: BufferGeometry;
  /** Where it is when shut: raise it by up to `lift`. */
  door: BufferGeometry;
  lift: number;
}

const LIFT = 4.4;
const DECK = 8.7;
const STONE = pieces(0xb7a88a, 0x94866c, 0x857f74);
/** Green and dark as far up as the river has been. */
const LOW: Tint = (c, x, y, z, nx, ny, nz) => {
  mossy(STONE, 0x5c7a3c, 0.3, 1.6)(c, x, y, z, nx, ny, nz);
  c.multiplyScalar(0.72 + 0.28 * smooth(3, 6.5, y));
};
const IRON = rusty(0x5a6c72, 0.45, 1.6);

/** A cog on its side, facing +z: `n` teeth round it. */
function cog(
  s: Sculpt,
  at: At,
  r: number,
  n: number,
  paint: Tint,
  spin = 0
): void {
  s.within(at, [0, 0, spin], () => {
    s.add(hoop(r * 0.86, r * 0.13, 24, 5), paint, [0, 0, 0], [1, 1, 1.5]);
    s.add(drum(r * 0.26, r * 0.26, 0.5, 12), paint, [0, 0, 0], 1, [
      PI / 2,
      0,
      0,
    ]);
    for (let i = 0; i < 5; i += 1)
      s.within([0, 0, 0], [0, 0, (i * PI * 2) / 5], () =>
        s.add(slab(r * 0.7, r * 0.15, 0.16), paint, [r * 0.45, 0, 0])
      );
    for (let i = 0; i < n; i += 1)
      s.within([0, 0, 0], [0, 0, (i * PI * 2) / n], () =>
        s.add(
          beam(r * 0.24, r * 0.17, 0.3, {
            taper: (u) => 1.1 - 0.4 * u,
            worn: 0.1,
          }),
          paint,
          [r * 1.05, 0, 0]
        )
      );
  });
}

function still(): BufferGeometry {
  const s = new Sculpt();
  for (const x of [-1, 1]) {
    s.within([x * 4.65, 0, 0], [0, 0, 0], () => {
      const foot = -6;
      // The tower, a little narrower as it goes up, on a broad base.
      for (let i = 0; i < 4; i += 1)
        s.within([0, 0, 0], [0, (i * PI) / 2, 0], () => {
          const [wide, out] = i % 2 ? [3.0, 1.3] : [2.6, 1.5];
          s.add(
            stones(wide, 9 - foot, {
              rows: 15,
              n: 3,
              seed: i + x * 7 + 9,
              proud: 0.1,
              vary: 0.34,
            }),
            LOW,
            [0, foot, out],
            1,
            [-0.0, 0, 0]
          );
          s.add(
            stones(wide + 0.7, 2 - foot, {
              rows: 7,
              n: 3,
              seed: i + x + 40,
              proud: 0.12,
              vary: 0.34,
            }),
            LOW,
            [0, foot, out + 0.3]
          );
          for (const [y, k] of [
            [2.05, 0.75],
            [8.55, 0.3],
          ])
            s.add(beam(wide + k, 0.34, 0.45, { worn: 0.25 }), STONE, [
              0,
              y,
              out + k / 2 - 0.2,
            ]);
        });
      s.add(slab(3.0, 0.3, 3.4), STONE, [0, DECK + 0.2, 0]);
      // Its crown: four corner stones, then a tiled cap with a lantern on it.
      for (const [cx, cz] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        s.add(beam(0.7, 0.75, 0.7, { worn: 0.15 }), STONE, [
          cx * 1.1,
          DECK + 0.7,
          cz * 1.3,
        ]);
      s.add(slab(1.7, 0.9, 2.0), STONE, [0, DECK + 0.75, 0]);
      s.add(
        cone(1.3, 1.35, {
          rows: 5,
          n: 16,
          vary: 0.4,
          seed: x + 3,
          thick: 0.1,
          isSquare: true,
        }),
        pieces(0x3f7f78, 0x2f655f, 0x6a9a7c),
        [0, DECK + 1.15, 0],
        [1, 1, 1.16]
      );
      s.add(ball(9, 7), BRASS, [0, DECK + 2.62, 0], 0.24);
      bar(s, [0, DECK + 2.7, 0], [0, DECK + 3.3, 0], 0.08, 0.08, BRASS);
      // A slit window, and a lamp on a bracket.
      s.add(beam(1.5, 0.62, 0.3, { worn: 0.2 }), STONE, [0, 6.0, 1.62], 1, [
        0,
        0,
        PI / 2,
      ]);
      s.add(
        slab(0.26, 1.1, 0.12),
        (c, _x, y) =>
          c.set(0x2a1a10).lerp(c.clone().set(0xffb648), smooth(0.5, -0.5, y)),
        [0, 6.0, 1.76]
      );
      s.add(
        limb(
          [
            [0, 4.5, 1.4],
            [0, 4.62, 1.85],
            [0, 4.4, 2.1],
          ],
          0.06,
          6,
          5
        ),
        0x2c3436
      );
      s.within([0, 3.9, 2.1], [0, 0, 0], () => {
        s.add(drum(0.2, 0.24, 0.42, 6), 0xffc85a, [0, 0, 0]);
        s.add(cone(0.36, 0.26, { rows: 1, n: 6 }), 0x2c3436, [0, 0.2, 0]);
        s.add(drum(0.24, 0.24, 0.06, 6), 0x2c3436, [0, -0.23, 0]);
        for (let i = 0; i < 6; i += 1)
          s.add(slab(0.035, 0.44, 0.035), 0x2c3436, [
            Math.sin((i * PI) / 3) * 0.24,
            0,
            Math.cos((i * PI) / 3) * 0.24,
          ]);
      });
      // The iron groove the door runs in.
      for (const z of [-0.42, 0.42])
        s.add(slab(0.4, 14.4, 0.16), IRON, [-x * 1.42, 1.4, z]);
    });
  }
  // The sill the door shuts on.
  s.add(beam(7.4, 0.9, 1.9, { worn: 0.15 }), LOW, [0, -1.75, 0]);
  s.add(slab(7.4, 4, 1.4), LOW, [0, -4, 0]);
  // The iron deck across the top: two girders, laced, with a planked walk.
  for (const z of [-0.95, 0.95]) {
    for (const y of [DECK - 0.55, DECK + 0.25])
      s.add(slab(7.4, 0.2, 0.3), IRON, [0, y, z]);
    const n = 8;
    for (let i = 0; i < n; i += 1) {
      const [a, b] = [-3.4 + (6.8 * i) / n, -3.4 + (6.8 * (i + 1)) / n];
      const [lo, hi] = [DECK - 0.5, DECK + 0.2];
      bar(
        s,
        [a, i % 2 ? hi : lo, z],
        [b, i % 2 ? lo : hi, z],
        0.13,
        0.13,
        IRON
      );
      s.add(
        ball(5, 3),
        0xa8987c,
        [a, DECK + 0.25, z + Math.sign(z) * 0.17],
        0.07
      );
    }
  }
  for (let i = 0; i < 19; i += 1)
    s.add(slab(0.33, 0.1, 2.3), pieces(0x9a7044, 0x7c5733, 0xa3977f), [
      -3.24 + i * 0.36,
      DECK + 0.41,
      0,
    ]);
  for (const z of [-1.1]) {
    for (let i = 0; i < 6; i += 1)
      s.add(slab(0.08, 0.95, 0.08), IRON, [-3 + i * 1.2, DECK + 0.9, z]);
    for (const y of [0.85, 1.35])
      s.add(slab(6.4, 0.07, 0.07), IRON, [0, DECK + y, z]);
  }
  // The works: a frame, an axle, two great cogs, small ones, and the wheel.
  const axle = DECK + 1.75;
  for (const x of [-2.35, 2.35]) {
    for (const z of [-0.6, 0.6])
      bar(s, [x, DECK + 0.4, z], [x, axle + 0.2, z * 0.25], 0.26, 0.22, IRON);
    s.add(beam(0.5, 0.36, 0.7, { worn: 0.2 }), IRON, [x, axle, 0]);
  }
  s.add(drum(0.15, 0.15, 5.3, 9), 0x7d776c, [0, axle, 0], 1, [0, 0, PI / 2]);
  for (const x of [-1.5, 1.5]) {
    s.add(drum(0.42, 0.42, 0.8, 14), DARK_TIMBER, [x, axle, 0], 1, [
      0,
      0,
      PI / 2,
    ]);
    for (let i = 0; i < 4; i += 1)
      s.add(
        hoop(0.45, 0.075, 12, 4),
        0x8a8274,
        [x - 0.27 + i * 0.18, axle, 0],
        1,
        [0, PI / 2, 0]
      );
  }
  // Chains down to the door. They hang where its boards are, so that it hides
  // more of them the higher it comes: they look wound up.
  for (const x of [-1.5, 1.5])
    chain(
      s,
      [
        [x, axle - 0.3, 0],
        [x, 6.5, 0],
        [x, 4.4, 0],
      ],
      0.36,
      0x6f675c,
      4,
      7
    );
  const brassy = pieces(0xd39a35, 0xb67c24, 0x9a7a3c);
  cog(s, [-1.05, axle + 0.05, 1.05], 1.2, 18, brassy);
  cog(s, [0.62, axle - 0.52, 1.05], 0.6, 10, IRON, 0.3);
  s.add(drum(0.12, 0.12, 1.5, 8), 0x7d776c, [-1.05, axle + 0.05, 0.6], 1, [
    PI / 2,
    0,
    0,
  ]);
  s.add(drum(0.1, 0.1, 1.5, 8), 0x7d776c, [0.62, axle - 0.52, 0.6], 1, [
    PI / 2,
    0,
    0,
  ]);
  // The hand wheel: red, eight spokes with handles, like a ship's.
  s.within([1.35, axle + 0.3, 1.35], [0, 0, 0.2], () => {
    const red = pieces(0xc8351f, 0xa92a18, 0xd0532f);
    s.add(hoop(1.0, 0.11, 28, 7), red);
    s.add(drum(0.24, 0.24, 0.34, 10), BRASS, [0, 0, 0], 1, [PI / 2, 0, 0]);
    for (let i = 0; i < 8; i += 1)
      s.within([0, 0, 0], [0, 0, (i * PI) / 4], () => {
        s.add(slab(0.95, 0.12, 0.1), red, [0.52, 0, 0]);
        s.add(
          limb(
            [
              [1.0, 0, 0],
              [1.2, 0, 0],
              [1.4, 0, 0],
            ],
            (u) => 0.055 + 0.035 * Math.sin(u * PI),
            4,
            6
          ),
          brassy
        );
      });
  });
  s.add(drum(0.1, 0.1, 1.5, 8), 0x7d776c, [1.35, axle + 0.3, 0.6], 1, [
    PI / 2,
    0,
    0,
  ]);
  bar(s, [1.35, DECK + 0.4, 0.95], [1.35, axle + 0.3, 0.95], 0.24, 0.2, IRON);
  bar(s, [-1.05, DECK + 0.4, 0.72], [-1.05, axle, 0.72], 0.24, 0.2, IRON);
  return finish(s, { cell: 0.42, grain: 0.26, shade: [0.4, 0.34, 0.32] });
}

function door(): BufferGeometry {
  const s = new Sculpt();
  // Raised while it is built, so that its foot is not shaded as buried.
  const up = 2;
  s.within([0, up, 0], [0, 0, 0], () => {
    const [w, y0, y1] = [6.5, -1.3, 4.1];
    const n = 11;
    const planks: Tint = (c, x, y, z, nx, ny, nz) => {
      pieces(0x7a5432, 0x5f3f26, 0x75694e)(c, x * 0.2, y * 0.6, z, nx, ny, nz);
      c.lerp(c.clone().set(0x3f4f30), 0.35 * smooth(0.6, -1.4, y));
    };
    for (let i = 0; i < n; i += 1)
      s.within([((i + 0.5) / n - 0.5) * w, 0, 0], [0, 0, 0], () =>
        s.add(
          beam(y1 - y0, w / n - 0.02, 0.36 + 0.05 * (i % 2), {
            worn: 0.1,
            seg: 3,
          }),
          (c, x, y, z, nx, ny, nz) => planks(c, i * 7, x, z + i, nx, ny, nz),
          [0, (y0 + y1) / 2, 0],
          1,
          [0, 0, PI / 2]
        )
      );
    for (const z of [-1, 1]) {
      for (const y of [y0 + 0.3, 0.5, 2.15, y1 - 0.25]) {
        s.add(beam(w, 0.42, 0.18, { worn: 0.12 }), IRON, [0, y, z * 0.26]);
        for (let i = 0; i < 9; i += 1)
          s.add(
            ball(6, 4),
            0x9a8f7c,
            [-2.9 + i * 0.725, y, z * 0.36],
            [0.1, 0.1, 0.07]
          );
      }
      // Braces to the middle, and a boss like a shield.
      for (const x of [-1, 1]) {
        bar(
          s,
          [x * 3.0, y0 + 0.45, z * 0.28],
          [x * 0.25, 2.0, z * 0.28],
          0.3,
          0.14,
          IRON
        );
        s.add(slab(0.3, y1 - y0, 0.16), IRON, [
          x * 3.08,
          (y0 + y1) / 2,
          z * 0.27,
        ]);
      }
      s.add(drum(0.72, 0.66, 0.2, 18), IRON, [0, 2.15, z * 0.4], 1, [
        (z * PI) / 2,
        0,
        0,
      ]);
      s.add(hoop(0.56, 0.08, 20, 5), BRASS, [0, 2.15, z * 0.5]);
      // Three waves cut in brass.
      for (let i = 0; i < 3; i += 1)
        s.add(
          limb(
            Array.from({ length: 7 }, (_, k): At => [
              (k - 3) * 0.13,
              2.36 - i * 0.2 + (k % 2 ? 0.06 : -0.04),
              z * 0.52,
            ]),
            0.042,
            12,
            4
          ),
          BRASS
        );
    }
    for (const x of [-1.5, 1.5])
      s.add(hoop(0.26, 0.09, 12, 5), IRON, [x, y1 + 0.16, 0]);
  });
  return finish(s, {
    cell: 0.3,
    grain: 0.24,
    shade: [0.42, 0.35, 0.3],
    drop: up,
  });
}

export const buildGate = (): GateModel => ({
  still: still(),
  door: door(),
  lift: LIFT,
});
