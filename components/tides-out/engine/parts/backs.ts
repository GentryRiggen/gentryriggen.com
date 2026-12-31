import { CatmullRomCurve3, Color, Vector3, type BufferGeometry } from "three";
import {
  ball,
  beam,
  bend,
  BRASS,
  CHROME,
  crease,
  dice,
  drum,
  hoop,
  lathe,
  limb,
  metal,
  plain,
  sheet,
  smooth,
  type At,
  type Sculpt,
  type Tint,
} from "../models/kit";
import { glowing, PAINT, part, slab, solid } from "./finish";
import type { BuildBack, PartModel } from "./kinds";

/** What goes on the back of a car: it stands at 0, 0, 0 and the car's nose is
 *  along +x. The player sees all of them from behind and above. */

const TAU = Math.PI * 2;
const finish = { cell: 0.3, grain: 0.1, shade: [0.4, 0.36, 0.4] as At };
const DARK = metal(0x33383d, 0.5);
const STEEL = metal(0x6f7b84, 0.2);

const sides = (build: (side: 1 | -1) => void) => {
  build(1);
  build(-1);
};
/** A plate bolted down, `long` by `wide`. */
function foot(s: Sculpt, at: At, long: number, wide: number): void {
  s.within(at, [0, 0, 0], () => {
    s.add(beam(long, 0.22, wide, { worn: 0.3 }), DARK, [0, 0.06, 0]);
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        s.add(drum(0.11, 0.09, 0.14, 6), CHROME, [
          x * (long / 2 - 0.2),
          0.22,
          z * (wide / 2 - 0.2),
        ]);
  });
}

/** The section of a wing that pushes a car down, 1 long, its front at +x. */
const AEROFOIL: [number, number][] = [
  [0.5, 0.02],
  [0.47, 0.075],
  [0.38, 0.1],
  [0.2, 0.09],
  [0, 0.075],
  [-0.25, 0.1],
  [-0.48, 0.2],
  [-0.5, 0.17],
  [-0.27, 0.02],
  [0, -0.06],
  [0.22, -0.085],
  [0.42, -0.05],
];
const aerofoil = (chord: number, span: number) =>
  crease(
    slab(
      AEROFOIL.map(([x, y]) => [x * chord, y * chord] as const),
      span
    ),
    0.6
  );

/** A racing spoiler. */
function wing(): PartModel {
  return {
    body: part((s) => {
      sides((side) => {
        foot(s, [0.35, 0, side * 1.5], 1.7, 0.75);
        // Swan necks: they hold it from in front and above.
        s.add(
          crease(
            slab(
              [
                [1, 0.1],
                [0.85, 0.9],
                [0.5, 1.7],
                [0.55, 2.02],
                [-0.55, 2.14],
                [-0.5, 1.9],
                [-0.2, 1.5],
                [0.05, 0.8],
                [-0.2, 0.1],
              ],
              0.24,
              0.06
            ),
            0.5
          ),
          DARK,
          [0, 0, side * 1.5]
        );
        s.add(drum(0.17, 0.17, 0.34, 12).rotateX(Math.PI / 2), CHROME, [
          0.5,
          1.12,
          side * 1.5,
        ]);
        // End plates.
        s.add(
          crease(
            slab(
              [
                [1.05, 1.75],
                [1.15, 2.35],
                [0.8, 2.75],
                [-1.55, 3.15],
                [-1.75, 2.95],
                [-1.6, 1.95],
                [-1.1, 1.6],
              ],
              0.16,
              0.05
            ),
            0.5
          ),
          PAINT.trim,
          [0, 0, side * 3.3]
        );
      });
      s.add(aerofoil(1.9, 6.5), PAINT.main, [-0.1, 2.15, 0], 1, [0, 0, -0.1]);
      s.add(aerofoil(0.8, 6.5), PAINT.main, [-1.2, 2.72, 0], 1, [0, 0, -0.5]);
      s.add(beam(0.16, 0.34, 1.1), DARK, [-1.02, 2.2, 0]);
    }, finish),
    // The rain light.
    glow: glowing((s) =>
      s.add(beam(0.06, 0.2, 0.86), 0xff2a1c, [-1.12, 2.2, 0])
    ),
  };
}

/** Far too much wing. */
function bigwing(): PartModel {
  return {
    body: part((s) => {
      sides((side) => {
        foot(s, [0.1, 0, side * 1.7], 2.6, 0.9);
        for (const [x0, x1] of [
          [1, 0.55],
          [-0.8, -0.75],
        ])
          s.strut([x0, 0.1, side * 1.7], [x1, 4.6, side * 2], 0.42, 0.2, DARK);
        s.strut(
          [-0.75, 0.5, side * 1.72],
          [0.6, 2.3, side * 1.85],
          0.13,
          0.13,
          CHROME
        );
        // End plates as big as doors, with a round window.
        s.add(
          crease(
            slab(
              [
                [1.5, 1.9],
                [1.75, 2.4],
                [1.5, 4.7],
                [1.05, 5.2],
                [-1.7, 5.75],
                [-2.05, 5.5],
                [-1.9, 3.2],
                [-1.5, 1.9],
                [-1.1, 1.6],
                [1.1, 1.6],
              ],
              0.22,
              0.07
            ),
            0.5
          ),
          PAINT.trim,
          [0, 0, side * 4.4]
        );
        s.within([-0.1, 3.4, side * 4.52], [(side * Math.PI) / 2, 0, 0], () => {
          s.add(drum(0.92, 0.86, 0.14, 22), 0xf8efdc);
          s.add(star(0.74, 0.32, 0.12), PAINT.main, [0, 0.1, 0]);
        });
        // Wires, pulled tight.
        s.strut(
          [-0.75, 4.35, side * 2],
          [-1.1, 2.6, side * 4.3],
          0.07,
          0.07,
          CHROME
        );
        s.strut(
          [0.6, 4.35, side * 2],
          [0.9, 2.6, side * 4.3],
          0.07,
          0.07,
          CHROME
        );
      });
      s.add(aerofoil(2.7, 8.7), PAINT.main, [0, 2.35, 0], 1, [0, 0, -0.06]);
      s.add(aerofoil(2.7, 8.7), PAINT.main, [-0.15, 4.5, 0], 1, [0, 0, -0.1]);
      s.add(aerofoil(1.05, 8.7), PAINT.main, [-1.55, 5.2, 0], 1, [0, 0, -0.55]);
      // Two rams that tip it.
      sides((side) => {
        s.strut(
          [-0.2, 2.5, side * 0.7],
          [-0.6, 3.6, side * 0.7],
          0.3,
          0.3,
          DARK,
          { worn: 0.3 }
        );
        s.strut(
          [-0.6, 3.6, side * 0.7],
          [-0.95, 4.72, side * 0.7],
          0.16,
          0.16,
          CHROME
        );
      });
    }, finish),
    glow: glowing((s) =>
      s.add(beam(0.08, 0.16, 5.2), 0xff2a1c, [-1.36, 2.9, 0])
    ),
  };
}
/** A flat star facing +y. */
function star(out: number, waist: number, deep: number): BufferGeometry {
  return slab(
    Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * TAU;
      const r = i % 2 ? waist : out;
      return [Math.cos(a) * r, Math.sin(a) * r] as const;
    }),
    deep,
    0.03
  ).rotateX(-Math.PI / 2);
}

/** The one you see before you see the shark. */
function fin(): PartModel {
  const HIGH = 4.7;
  /** Its front and back edge at `v` of the way up. */
  const front = (v: number) => -2.2 + 4.6 * Math.sqrt(1 - v ** 1.7);
  const rear = (v: number) =>
    -1.85 - 0.4 * v + 1.25 * Math.sin(Math.PI * v ** 0.85) ** 1.3;
  /** How far up each row is; close together where it once lost a bite. */
  const low = [
    0.02, 0.1, 0.2, 0.3, 0.38, 0.43, 0.445, 0.49, 0.535, 0.55, 0.62, 0.7, 0.76,
  ];
  const high = [0.76, 0.82, 0.88, 0.93, 0.965, 0.988, 1];
  const bite = (v: number) => (v > 0.44 && v < 0.54 ? 0.42 : 0);
  const skin = (rows: number[]) =>
    crease(
      sheet(
        (u, w) => {
          const f = Math.min(1 - 1e-7, Math.max(0, w)) * (rows.length - 1);
          const i = Math.floor(f);
          const v = rows[i] + (rows[i + 1] - rows[i]) * (f - i);
          const a = u * TAU;
          const [x1, x0] = [front(v), rear(v)];
          // Round in front, thin behind.
          const k = (1 + Math.cos(a)) / 2;
          const thick =
            0.62 * (1 - 0.8 * v) * Math.sin(Math.PI * k ** 1.5) ** 0.85;
          return [
            Math.max(x0 + (x1 - x0) * k, x0 + bite(rows[Math.round(f)])),
            v * HIGH,
            -Math.sign(Math.sin(a)) * thick,
          ];
        },
        18,
        rows.length - 1,
        { thick: 0, isLoop: true }
      ),
      0.65
    );
  return {
    body: part((s) => {
      s.add(skin(low), PAINT.main);
      s.add(skin(high), PAINT.trim);
      // A rubber skirt and a row of rivets: it bolts on.
      s.add(
        bend(hoop(1, 0.16, 30, 7).rotateX(Math.PI / 2), (v) => {
          v.x = v.x * 2.12 + 0.28;
          v.z *= 0.74;
          v.y = v.y * 1.1 + 0.12;
        }),
        0x24282b
      );
      s.add(
        crease(
          bend(drum(1, 0.94, 0.2, 28), (v) => {
            v.x = v.x * 2.55 + 0.28;
            v.z *= 1.12;
          }),
          0.7
        ),
        DARK,
        [0, 0.02, 0]
      );
      for (let i = 0; i < 12; i += 1) {
        const a = ((i + 0.5) / 12) * TAU;
        s.add(
          ball(6, 4),
          CHROME,
          [Math.cos(a) * 2.3 + 0.28, 0.12, Math.sin(a) * 0.96],
          [0.1, 0.08, 0.1]
        );
      }
    }, finish),
  };
}

/** Wings off something that lives by a pond: fine gold veins, and the light
 *  coming through them (so what is between the veins is drawn unlit). */
function fairy(): PartModel {
  const [A, B, C] = [0x7fd6c6, 0xa594e6, 0xf2a0c4].map((x) => new Color(x));
  type Wing = (u: number, v: number) => At;
  /** One wing along +z from its root, `long`, `wide` at the widest; v goes
   *  from the front edge to the back one, and the tip is round. */
  const shape =
    (long: number, wide: number, sweep: number): Wing =>
    (u, v) => {
      const w =
        wide *
        (0.1 + 0.9 * smooth(0, 0.62, u) ** 0.8) *
        Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.68) / 0.32) ** 2.4));
      return [
        -sweep * u * u - w * (v - 0.22),
        0.4 * Math.sin(u * 2.6) - 0.16 * w * (v - 0.4) ** 2,
        u * long,
      ];
    };
  const BIG = shape(7.4, 2.7, 1.2);
  const SMALL = shape(5.6, 2.5, 1.5);
  const CROSS = [
    [0.24, 0, 0.45],
    [0.36, 0.6, 1],
    [0.42, 0, 0.42],
    [0.53, 0.35, 0.65],
    [0.6, 0.62, 1],
    [0.64, 0, 0.4],
    [0.75, 0.33, 0.68],
    [0.8, 0.65, 1],
    [0.84, 0, 0.35],
  ];
  const skin = (s: Sculpt, at: Wing) =>
    s.add(
      crease(
        sheet((u, v) => at(u * 0.995, v), 14, 6, { thick: 0.04 }),
        0.9
      ),
      (c, x, _y, z) => {
        const u = z / at(1, 0)[2];
        c.copy(A)
          .lerp(B, smooth(0.15, 0.55, u))
          .lerp(C, smooth(0.6, 1, u))
          .lerp(PEARL, 0.5 + 0.28 * Math.sin(x * 2.6 + z * 1.3));
      }
    );
  const veins = (s: Sculpt, at: Wing) => {
    const vein = (
      v0: number,
      v1: number,
      u0: number,
      u1: number,
      r: number,
      seg: number
    ) =>
      s.add(
        limb(
          Array.from({ length: seg }, (_, i): At => {
            const k = i / (seg - 1);
            const p = at(u0 + (u1 - u0) * k, v0 + (v1 - v0) * k);
            return [p[0], p[1] + 0.02, p[2]];
          }),
          (u) => r * (1 - 0.6 * u),
          seg - 1,
          4
        ),
        BRASS
      );
    vein(0, 0, 0, 0.985, 0.15, 10);
    vein(0.5, 0.32, 0.02, 0.97, 0.085, 8);
    vein(0.6, 0.66, 0.02, 0.96, 0.085, 8);
    vein(1, 1, 0.08, 0.985, 0.08, 10);
    for (const [u, v0, v1] of CROSS) vein(v0, v1, u, u + 0.05, 0.075, 3);
    // The dark spot a dragonfly has near each tip.
    const p = at(0.86, 0.08);
    s.add(ball(8, 5), 0x2f6684, p, [0.17, 0.1, 0.5], [0, -0.3, 0]);
  };
  const four = (s: Sculpt, build: (s: Sculpt, at: Wing) => void) =>
    sides((side) =>
      s.within(
        [0, 0, 0],
        [0, 0, 0],
        () => {
          s.within([0.25, 1.4, 0.25], [-0.72, -0.1, 0.3], () => build(s, BIG));
          s.within([-0.3, 1.05, 0.25], [-0.26, -0.4, 0.22], () =>
            build(s, SMALL)
          );
        },
        [1, 1, side]
      )
    );
  return {
    body: part(
      (s) => {
        foot(s, [0, 0, 0], 2.6, 1.3);
        s.add(
          lathe(
            [
              [0.62, 0],
              [0.56, 0.35],
              [0.36, 0.6],
              [0.34, 1.1],
              [0.48, 1.35],
              [0.3, 1.62],
              [0, 1.7],
            ],
            16
          ),
          BRASS,
          [0, 0.1, 0]
        );
        four(s, veins);
        sides((side) => {
          s.add(ball(12, 8), BRASS, [0.2, 1.42, side * 0.36], 0.28);
          s.add(ball(12, 8), BRASS, [-0.32, 1.08, side * 0.38], 0.26);
        });
      },
      { ...finish, grain: 0.04 }
    ),
    glow: glowing((s) => four(s, skin)),
  };
}
const PEARL = new Color(0xe8fbf4);

/** Two engines off something that is now missing them. */
function jet(): PartModel {
  const Y = 1.95;
  const Z = 1.5;
  /** Turned round x: [radius, x], the back end first. */
  const turned = (line: [number, number][], n = 24, angle = 0.5) =>
    lathe(line, n, angle).rotateZ(-Math.PI / 2);
  return {
    body: part((s) => {
      sides((side) => {
        foot(s, [0.9, 0, side * 0.95], 0.9, 0.9);
        foot(s, [-0.9, 0, side * 0.95], 0.9, 0.9);
        for (const x of [0.9, -0.9]) {
          s.add(
            limb(
              [
                [x, 0.1, side * 0.95],
                [x, 0.6, side * 1.05],
                [x, 1.1, side * 1.4],
              ],
              0.17,
              6,
              8
            ),
            STEEL
          );
        }
        s.within([0, Y, side * Z], [0, 0, 0], () => {
          s.add(
            turned(
              [
                [0.8, -1.95],
                [0.93, -1.4],
                [1.06, -0.4],
                [1.16, 0.9],
              ],
              24,
              0.9
            ),
            PAINT.main
          );
          s.add(
            turned(
              [
                [1.14, 0.86],
                [1.2, 0.92],
                [1.22, 1.24],
                [1.17, 1.3],
              ],
              24
            ),
            PAINT.trim
          );
          s.add(
            turned(
              [
                [1.18, 1.26],
                [1.2, 1.6],
                [1.17, 1.9],
              ],
              24,
              0.9
            ),
            PAINT.main
          );
          // The lip, the throat, the fan and its cone.
          s.add(
            turned(
              [
                [1.15, 1.84],
                [1.23, 1.96],
                [1.2, 2.18],
                [1.02, 2.24],
                [0.92, 2.14],
                [0.9, 1.9],
                [0.86, 1.5],
              ],
              24,
              0.9
            ),
            CHROME
          );
          s.add(
            turned(
              [
                [0.88, 1.52],
                [0, 1.5],
              ],
              18
            ),
            0x14171a
          );
          for (let i = 0; i < 12; i += 1)
            s.within([1.62, 0, 0], [(i / 12) * TAU, 0, 0], () =>
              s.add(beam(0.05, 0.62, 0.3), STEEL, [0, 0.52, 0], 1, [0, 0.7, 0])
            );
          s.add(
            turned(
              [
                [0.32, 1.52],
                [0.29, 1.8],
                [0.17, 2.08],
                [0, 2.2],
              ],
              14,
              1
            ),
            (c, x, y, z) =>
              c.set(
                Math.sin(Math.atan2(z, y) + x * 6) > 0.55 ? 0xf4f0e4 : 0x23272b
              )
          );
          // The hot end: saw teeth all round, and it is lit inside.
          s.add(
            crease(
              sheet(
                (u, v) => {
                  const a = -u * TAU;
                  const saw = Math.abs(((((u * 9) % 1) + 1) % 1) - 0.5) * 2;
                  const r = 0.86 - 0.2 * v;
                  return [
                    -1.86 - v * (0.62 + 0.36 * saw),
                    Math.cos(a) * r,
                    Math.sin(a) * r,
                  ];
                },
                36,
                3,
                { thick: 0.07, isLoop: true }
              ),
              0.6
            ),
            BURNT
          );
          s.add(
            turned(
              [
                [0.8, -2.0],
                [0.93, -1.94],
                [0.93, -1.72],
                [0.88, -1.66],
              ],
              24
            ),
            DARK
          );
          s.add(
            crease(
              slab(
                [
                  [0.35, 0.95],
                  [-0.75, 2.05],
                  [-1.5, 2.15],
                  [-1.35, 0.8],
                ],
                0.16,
                0.05
              ),
              0.5
            ),
            PAINT.trim,
            [0, 0, 0],
            1,
            [side * 0.35, 0, 0]
          );
        });
      });
      s.add(beam(2.6, 0.34, 0.5), DARK, [0, 1.75, 0]);
      for (const x of [0.8, -0.8])
        s.add(drum(0.13, 0.13, 0.5, 8), CHROME, [x, 1.75, 0]);
    }, finish),
    glow: glowing((s) =>
      sides((side) =>
        s.within([0, Y, side * Z], [0, 0, 0], () => {
          // The fire is a cup: hottest at the bottom of it.
          s.add(
            sheet(
              (u, v) => {
                const a = u * TAU;
                const r = 0.76 - 0.13 * v;
                return [-1.95 - v * 0.6, Math.cos(a) * r, Math.sin(a) * r];
              },
              18,
              3,
              { thick: 0, isLoop: true }
            ),
            (c, x) => c.set(0xffb23c).lerp(EMBER, smooth(-2.05, -2.5, x))
          );
          s.add(
            turned(
              [
                [0, -2],
                [0.4, -1.98],
                [0.76, -1.95],
              ],
              18
            ),
            (c, _x, y, z) =>
              c.set(0xfffbe0).lerp(HOT, smooth(0.15, 0.8, Math.hypot(y, z)))
          );
          s.add(
            turned(
              [
                [0, -2.95],
                [0.15, -2.6],
                [0.3, -2],
              ],
              12
            ),
            0xa8ecff
          );
        })
      )
    ),
  };
}
const HOT = new Color(0xffa02a);
const EMBER = new Color(0xc8320c);
const BURNT: Tint = (c, x, y, z, nx, ny, nz) => {
  STEEL(c, x, y, z, nx, ny, nz);
  c.lerp(HEAT, 0.55 * smooth(-2.1, -2.6, x));
};
const HEAT = new Color(0x4a3a78);

/** Out of a swamp boat. */
function propeller(): PartModel {
  const R = 3.1;
  const Y = 3.5;
  const wire = 0xc9ced0;
  return {
    body: part((s) => {
      sides((side) => {
        foot(s, [0.7, 0, side * 1.7], 1.1, 0.8);
        foot(s, [-0.9, 0, side * 1.7], 1.1, 0.8);
        // Legs to the cage, and an A to the engine.
        s.add(
          limb(
            [
              [-0.9, 0.1, side * 1.7],
              [-0.8, 0.5, side * 1.75],
              [-0.55, 1.1, side * 1.95],
            ],
            0.14,
            6,
            7
          ),
          PAINT.trim
        );
        s.strut(
          [0.7, 0.1, side * 1.7],
          [0.7, 3, side * 0.35],
          0.22,
          0.22,
          PAINT.trim
        );
        s.strut(
          [-0.9, 0.2, side * 1.7],
          [0.6, 2.6, side * 0.5],
          0.14,
          0.14,
          STEEL
        );
      });
      // The cage: two hoops, spokes and rings on both faces.
      s.within([0, Y, 0], [0, 0, 0], () => {
        for (const x of [0.45, -0.95])
          s.add(hoop(R, 0.13, 32, 6), PAINT.main, [x, 0, 0], 1, [
            0,
            Math.PI / 2,
            0,
          ]);
        for (let i = 0; i < 12; i += 1) {
          const a = (i / 12) * TAU;
          const [c, d] = [Math.cos(a), Math.sin(a)];
          s.strut(
            [0.45, c * R, d * R],
            [-0.95, c * R, d * R],
            0.09,
            0.09,
            wire
          );
          s.add(
            limb(
              [
                [-0.95, c * R, d * R],
                [-1.25, c * R * 0.62, d * R * 0.62],
                [-1.38, c * 0.4, d * 0.4],
              ],
              0.04,
              5,
              4
            ),
            wire
          );
        }
        for (const [r, x] of [
          [2.45, -1.13],
          [1.75, -1.27],
          [1.05, -1.35],
        ])
          s.add(hoop(r, 0.04, 24, 4), wire, [x, 0, 0], 1, [0, Math.PI / 2, 0]);
        s.add(drum(0.46, 0.4, 0.12, 16), PAINT.trim, [-1.4, 0, 0], 1, [
          0,
          0,
          Math.PI / 2,
        ]);
        // The engine: a case, six cylinders in a star, and the shaft.
        s.add(drum(0.62, 0.62, 1, 14), DARK, [0.95, 0, 0], 1, [
          0,
          0,
          Math.PI / 2,
        ]);
        for (let i = 0; i < 6; i += 1)
          s.within([1, 0, 0], [((i + 0.5) / 6) * TAU, 0, 0], () => {
            for (let k = 0; k < 3; k += 1)
              s.add(drum(0.34, 0.34, 0.1, 10), STEEL, [0, 0.72 + k * 0.17, 0]);
            s.add(drum(0.26, 0.26, 0.6, 8), 0x2a2e31, [0, 0.8, 0]);
            s.add(drum(0.28, 0.2, 0.2, 8), PAINT.trim, [0, 1.24, 0]);
          });
        s.add(drum(0.14, 0.14, 1, 8), CHROME, [0, 0, 0], 1, [
          0,
          0,
          Math.PI / 2,
        ]);
      });
    }, finish),
    spin: {
      at: [-0.35, Y, 0],
      body: part(
        (s) => {
          s.add(
            lathe(
              [
                [0.42, -0.25],
                [0.44, 0.1],
                [0.3, 0.42],
                [0, 0.6],
              ],
              14,
              0.9
            ).rotateZ(Math.PI / 2),
            CREAM_RED
          );
          for (let i = 0; i < 3; i += 1)
            s.within([0, 0, 0], [(i / 3) * TAU, 0, 0], () => {
              const at =
                (from: number, to: number) =>
                (u: number, w: number): At => {
                  const v = from + (to - from) * w;
                  const a = u * TAU;
                  const half =
                    0.42 *
                    (0.5 + 0.5 * smooth(0, 0.4, v)) *
                    Math.sqrt(1 - Math.max(0, (v - 0.8) / 0.205) ** 2);
                  const [p, q] = [Math.cos(a) * half, -Math.sin(a) * 0.07];
                  const twist = 1.05 - 0.75 * v;
                  return [
                    p * Math.sin(twist) + q * Math.cos(twist),
                    0.3 + v * 2.45,
                    p * Math.cos(twist) - q * Math.sin(twist),
                  ];
                };
              const blade = (from: number, to: number, n: number) =>
                crease(
                  sheet(at(from, to), 10, n, { thick: 0, isLoop: true }),
                  1
                );
              s.add(blade(0, 0.78, 6), 0x9c5a28);
              s.add(blade(0.78, 1, 4), 0xffc72e);
            });
        },
        { ...finish, isTurning: true }
      ),
    },
  };
}
const CREAM_RED = plain(0xf4e8cc);

/** Nine of them, tied to a cleat: it has not taken off yet. */
function balloons(): PartModel {
  const roll = dice(12);
  const list: { at: At; r: number; paint: number }[] = [
    [0, 8, 0, 1.12, PAINT.main],
    [-0.5, 6.9, 1.75, 1.15, 0xffc72e],
    [0.3, 7, -1.85, 1.1, 0x1f8fe0],
    [-1.75, 7.2, -0.3, 1.1, PAINT.trim],
    [1.6, 6.8, 0.4, 1.12, 0xf0402c],
    [-1.3, 5.1, 1.25, 1.1, PAINT.main],
    [-1.2, 5.05, -1.35, 1.12, 0x35b45a],
    [0.95, 4.95, 1.4, 1.08, PAINT.trim],
    [0.9, 5, -1.1, 1.1, 0xff7ab0],
  ].map(([x, y, z, r, paint]) => ({ at: [x, y, z], r, paint }));
  return {
    body: part(
      (s) => {
        foot(s, [0, 0, 0], 1.7, 1.2);
        s.add(drum(0.2, 0.16, 0.5, 10), BRASS, [0, 0.35, 0]);
        s.add(
          limb(
            [
              [-0.62, 0.78, 0],
              [-0.3, 0.6, 0],
              [0.3, 0.6, 0],
              [0.62, 0.78, 0],
            ],
            0.13,
            8,
            8
          ),
          BRASS
        );
        for (const y of [0.52, 0.64, 0.76])
          s.add(hoop(0.2, 0.055, 12, 5), 0xf2ead2, [0, y, 0], 1, [
            Math.PI / 2 + 0.15,
            0,
            0,
          ]);
        for (const { at, r, paint } of list) {
          // Each leans away from the string, which is where it pulls.
          const pull = new Vector3(at[0], at[1] - 0.6, at[2]).normalize();
          pull.lerp(new Vector3(0, 1, 0), 0.35).normalize();
          s.stand(
            bend(ball(14, 10), (v) => {
              const low = Math.max(0, -v.y);
              const k = 1 - 0.24 * low * low;
              v.set(v.x * k, v.y * (v.y < 0 ? 1.22 : 1.04), v.z * k);
            }),
            paint,
            at,
            pull,
            r
          );
          const neck: At = [
            at[0] - pull.x * r * 1.26,
            at[1] - pull.y * r * 1.26,
            at[2] - pull.z * r * 1.26,
          ];
          s.stand(drum(0.17, 0.05, 0.2, 7), paint, neck, pull);
          const bow = 0.3 * (roll() - 0.5);
          s.add(
            limb(
              [
                [0, 0.75, 0],
                [at[0] * 0.18 + bow, 1.9, at[2] * 0.18 - bow],
                [neck[0] * 0.62, neck[1] * 0.62 + 0.4, neck[2] * 0.62],
                neck,
              ],
              0.035,
              8,
              4
            ),
            0xf2ead2
          );
          // A window's light on each.
          const shine = new Vector3(-0.45, 0.62, 0.5).normalize();
          s.stand(
            ball(8, 4),
            0xffffff,
            [
              at[0] + shine.x * r * 0.985,
              at[1] + shine.y * r * 0.985,
              at[2] + shine.z * r * 0.985,
            ],
            shine,
            [0.24, 0.03, 0.15]
          );
        }
      },
      { ...finish, cell: 0.4 }
    ),
  };
}

/** It belongs to something with a lot of teeth at the other end. */
function tail(): PartModel {
  const curve = new CatmullRomCurve3(
    (
      [
        [1.1, 1.1, 0],
        [-0.6, 1.05, 0],
        [-2.3, 0.8, 0.2],
        [-3.9, 1.1, 0.5],
        [-5.1, 2.4, 0.4],
        [-5.3, 4.1, -0.1],
        [-4.5, 5.2, -0.6],
        [-3.5, 5.1, -0.9],
      ] as At[]
    ).map((p) => new Vector3(...p))
  );
  const thick = (u: number) => 1.4 * (1 - u) ** 0.8 + 0.06;
  const Z = new Vector3(0, 0, 1);
  /** Where it is at u, `a` round it from its back (0), `r` out. */
  const spot = (u: number, a: number, r: number) => {
    const k = Math.min(1, Math.max(0, u));
    const t = curve.getTangentAt(k);
    const up = new Vector3().crossVectors(t, Z).normalize();
    const out = new Vector3()
      .crossVectors(up, t)
      .multiplyScalar(-Math.sin(a))
      .addScaledVector(up, Math.cos(a));
    return { at: curve.getPointAt(k).addScaledVector(out, r), out, t };
  };
  const xyz = (v: Vector3): At => [v.x, v.y, v.z];
  /** Rings of hide, each tucked under the one before it. */
  const RINGS = 15;
  const ring = (u: number) => {
    const f = u * RINGS;
    return 1 + 0.07 * (Math.ceil(f - 1e-6) - f);
  };
  return {
    body: part((s) => {
      s.add(
        crease(
          sheet(
            (u, v) => {
              // Pairs of rows, so each ring ends in a step.
              const a = u * TAU;
              const flat = 1 - 0.1 * Math.max(0, -Math.cos(a));
              return xyz(spot(v, a, thick(v) * ring(v) * flat).at);
            },
            16,
            RINGS * 3,
            { thick: 0, isLoop: true }
          ),
          0.5
        ),
        PAINT.main
      );
      s.add(ball(16, 10), PAINT.main, [1.1, 1.1, 0], [0.9, 1.4, 1.4]);
      // Belly plates.
      const PLATES = 13;
      for (let i = 0; i < PLATES; i += 1) {
        const [u0, u1] = [0.06 + i * 0.068, 0.06 + (i + 1.12) * 0.068];
        s.add(
          sheet(
            (u, v) => {
              const w = u0 + (u1 - u0) * v;
              const a = Math.PI + (u - 0.5) * 1.75;
              const r =
                thick(w) *
                0.9 *
                (1.2 - 0.09 * v - 0.3 * (2 * u - 1) ** 4 * 0.5);
              return xyz(spot(w, a, r).at);
            },
            6,
            2,
            { thick: 0.1, angle: 0.5 }
          ),
          PAINT.trim
        );
      }
      // Two rows of spikes that become one.
      const spike = (u: number, a: number, size: number) => {
        const p = spot(u, a, thick(u) * 0.95);
        const lean = p.out.clone().addScaledVector(p.t, 0.45).normalize();
        const side = new Vector3().crossVectors(p.t, lean).normalize();
        const m = new Vector3().crossVectors(lean, side).normalize();
        const base = (x: number, z: number): At =>
          xyz(
            p.at
              .clone()
              .addScaledVector(m, x * size)
              .addScaledVector(side, z * size)
          );
        const tip = xyz(p.at.clone().addScaledVector(lean, 1.25 * size));
        const c = [
          base(-0.55, 0),
          base(0, 0.2),
          base(0.5, 0),
          base(0, -0.2),
          tip,
        ];
        s.add(
          solid(c, [
            [0, 1, 4],
            [1, 2, 4],
            [2, 3, 4],
            [3, 0, 4],
          ]),
          PAINT.trim
        );
      };
      for (let i = 0; i < 6; i += 1)
        for (const side of [1, -1])
          spike(0.1 + i * 0.075, side * (0.62 - i * 0.09), 0.95 - 0.05 * i);
      for (let i = 0; i < 6; i += 1) spike(0.56 + i * 0.07, 0, 0.78 - 0.1 * i);
    }, finish),
  };
}

/** A lip across the boot, flicked up. */
function ducktail(): PartModel {
  return {
    body: part((s) => {
      s.add(
        sheet(
          (u, v) => {
            const z = (u - 0.5) * 2;
            const k = 1 - 0.32 * z * z;
            return [
              0.5 - 1.75 * v + 0.5 * z * z * v,
              -0.12 + (0.12 + 0.95 * Math.max(0, v) ** 1.8) * k,
              z * (2.25 + 0.12 * v),
            ];
          },
          14,
          6,
          { thick: 0.15, angle: 0.7 }
        ),
        PAINT.main
      );
      // What it stands on.
      s.add(
        crease(
          slab(
            [
              [0.3, -0.35],
              [0.2, 0],
              [-1.05, 0.6],
              [-1.15, 0.5],
              [-0.8, -0.35],
            ],
            3.9,
            0.1
          ),
          0.5
        ),
        PAINT.trim
      );
    }, finish),
    glow: glowing((s) =>
      s.add(beam(0.05, 0.14, 1.5), 0xff2a1c, [-1.28, 0.72, 0])
    ),
  };
}

/** One long carbon blade on swan necks, as they have at Le Mans. */
function gtwing(): PartModel {
  return {
    body: part(
      (s) => {
        sides((side) => {
          s.add(
            crease(
              slab(
                [
                  [0.75, -0.3],
                  [0.62, 1.1],
                  [0.15, 2.35],
                  [-0.35, 2.5],
                  [-0.72, 2.32],
                  [-0.4, 2.16],
                  [-0.05, 1.95],
                  [0.2, 1.1],
                  [0.1, -0.3],
                ],
                0.13,
                0.03
              ),
              0.5
            ),
            PAINT.carbon,
            [0, 0, side * 1.15]
          );
          s.add(beam(1.1, 0.12, 0.42), PAINT.chrome, [0.42, 0.02, side * 1.15]);
          s.add(
            crease(
              slab(
                [
                  [0.55, 1.5],
                  [0.62, 2.05],
                  [0.3, 2.42],
                  [-1.35, 2.62],
                  [-1.5, 2.45],
                  [-1.4, 1.5],
                ],
                0.1,
                0.03
              ),
              0.5
            ),
            PAINT.trim,
            [0, 0, side * 3.25]
          );
        });
        s.add(
          aerofoil(1.55, 6.4),
          PAINT.carbon,
          [-0.4, 2.05, 0],
          1,
          [0, 0, -0.16]
        );
      },
      { ...finish, isShop: true, grain: 0 }
    ),
  };
}

/** A dragster's: way up, way back, and as wide as it is tall. */
function dragwing(): PartModel {
  return {
    body: part(
      (s) => {
        sides((side) => {
          s.strut(
            [0.4, -0.3, side * 1],
            [-1.3, 4, side * 1.25],
            0.2,
            0.2,
            PAINT.chrome
          );
          s.strut(
            [-0.9, -0.3, side * 1],
            [-2.3, 3.9, side * 1.25],
            0.16,
            0.16,
            PAINT.chrome
          );
          s.strut(
            [-0.75, 0.6, side * 1.02],
            [-1.15, 3.4, side * 1.2],
            0.09,
            0.09,
            PAINT.chrome
          );
          s.add(
            crease(
              slab(
                [
                  [-0.4, 3.45],
                  [-0.5, 4.5],
                  [-2.9, 5.15],
                  [-3.15, 4.95],
                  [-2.9, 3.45],
                ],
                0.14,
                0.04
              ),
              0.5
            ),
            PAINT.trim,
            [0, 0, side * 2.75]
          );
        });
        s.strut([-0.45, 1.8, -1.1], [-0.45, 1.8, 1.1], 0.1, 0.1, PAINT.chrome);
        s.add(aerofoil(1.9, 5.4), PAINT.main, [-1.5, 4.05, 0], 1, [0, 0, -0.2]);
        s.add(
          aerofoil(0.8, 5.4),
          PAINT.main,
          [-2.55, 4.72, 0],
          1,
          [0, 0, -0.6]
        );
      },
      { ...finish, isShop: true, grain: 0 }
    ),
  };
}

export const buildBack: BuildBack = {
  wing,
  bigwing,
  fin,
  fairy,
  jet,
  propeller,
  balloons,
  tail,
  ducktail,
  gtwing,
  dragwing,
};
