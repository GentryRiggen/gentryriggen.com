import {
  CatmullRomCurve3,
  Color,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from "three";
import {
  ball,
  beam,
  bend,
  BRASS,
  crease,
  drum,
  hoop,
  lathe,
  limb,
  metal,
  noise,
  sheet,
  smooth,
  type At,
  type Sculpt,
  type Tint,
} from "../models/kit";
import { glowing, PAINT, part, slab } from "./finish";
import type { BuildNose, PartModel } from "./kinds";

/** What bolts on the front of a car: its mount is at 0, 0, 0 and it sticks
 *  out along +x, about 6 wide. */

const TAU = Math.PI * 2;
const finish = { cell: 0.25, grain: 0.1, shade: [0.38, 0.34, 0.38] as At };
/** Brighter than the kit's: it has to shine on the front of a car. */
const CHROME = metal(0xb4c3cd);
const DARK = metal(0x33383d, 0.5);
const STEEL = metal(0x77848d, 0.15);

const sides = (build: (side: 1 | -1) => void) => {
  build(1);
  build(-1);
};
/** Turned round x: [radius, x], the back end first. */
const turned = (line: [number, number][], n = 20, angle = 0.55) =>
  lathe(line, n, angle).rotateZ(-Math.PI / 2);
/** A bolt sticking out along +x. */
const bolt = (r = 0.12, h = 0.14) =>
  drum(r, r * 0.86, h, 6).rotateZ(-Math.PI / 2);

/** Chrome, for a truck that means it, with two spot lamps. */
function bullbar(): PartModel {
  const lamps: At[] = [
    [1.05, 2.3, 1.3],
    [1.05, 2.3, -1.3],
  ];
  return {
    body: part((s) => {
      // The big hoop: up one side, over, and down the other.
      s.add(
        limb(
          [
            [0.5, -1.35, 2.2],
            [0.95, -0.95, 2.85],
            [0.95, 0.3, 2.95],
            [0.95, 1.15, 2.7],
            [0.95, 1.5, 2],
            [0.95, 1.55, 0],
            [0.95, 1.5, -2],
            [0.95, 1.15, -2.7],
            [0.95, 0.3, -2.95],
            [0.95, -0.95, -2.85],
            [0.5, -1.35, -2.2],
          ],
          0.2,
          44,
          9
        ),
        CHROME
      );
      // A lower bar pushed forward, and the bars between.
      s.add(
        limb(
          [
            [0.9, -0.62, 2.88],
            [1.35, -0.6, 2],
            [1.5, -0.6, 0],
            [1.35, -0.6, -2],
            [0.9, -0.62, -2.88],
          ],
          0.19,
          22,
          9
        ),
        CHROME
      );
      sides((side) => {
        s.add(
          limb(
            [
              [0.95, 1.5, side * 0.78],
              [1.3, 0.6, side * 0.74],
              [1.46, -0.6, side * 0.7],
              [1.1, -1.2, side * 0.68],
              [0, -1.25, side * 0.68],
            ],
            0.17,
            16,
            8
          ),
          CHROME
        );
        s.add(beam(1, 0.42, 0.34), DARK, [0.45, -0.1, side * 1.75]);
        s.add(beam(0.2, 1.2, 0.95), DARK, [0.02, -0.1, side * 1.75]);
        for (const y of [-0.5, 0.3])
          for (const z of [-0.3, 0.3])
            s.add(bolt(), CHROME, [0.17, y, side * 1.75 + z]);
        s.strut(
          [0.9, -0.1, side * 1.75],
          [0.95, -0.1, side * 2.9],
          0.2,
          0.2,
          CHROME
        );
      });
      // A skid plate, with holes to save weight.
      s.add(
        crease(
          slab(
            [
              [-2.05, -0.55],
              [2.05, -0.55],
              [1.75, 0.5],
              [-1.75, 0.5],
            ],
            0.16,
            0.05
          ).rotateY(Math.PI / 2),
          0.5
        ),
        PAINT.trim,
        [1.08, -1.32, 0],
        1,
        [0, 0, -0.5]
      );
      for (const at of lamps)
        s.within(at, [0, 0, 0.04], () => {
          s.add(
            turned(
              [
                [0, -0.62],
                [0.3, -0.56],
                [0.55, -0.3],
                [0.66, 0.05],
                [0.7, 0.12],
                [0.7, 0.3],
                [0.6, 0.34],
                [0.55, 0.2],
              ],
              20,
              0.7
            ),
            CHROME
          );
          s.add(drum(0.13, 0.13, 0.4, 8), DARK, [-0.1, -0.68, 0]);
          // The backs are what the player sees: a painted band and a knob.
          s.add(
            turned(
              [
                [0.6, -0.26],
                [0.66, -0.22],
                [0.7, -0.02],
                [0.66, 0.02],
              ],
              20
            ),
            PAINT.trim
          );
          s.add(
            drum(0.16, 0.13, 0.16, 8).rotateZ(Math.PI / 2),
            DARK,
            [-0.64, 0, 0]
          );
        });
    }, finish),
    glow: glowing((s) => {
      for (const at of lamps)
        s.within(at, [0, 0, 0.04], () => {
          s.add(
            turned(
              [
                [0.57, 0.22],
                [0.4, 0.3],
                [0, 0.34],
              ],
              18
            ),
            (c, _x, y, z) =>
              c.set(0xfffdf0).lerp(AMBER, smooth(0.25, 0.6, Math.hypot(y, z)))
          );
        });
    }),
  };
}
const AMBER = new Color(0xffcf6a);

/** A bulldozer's blade. */
function plough(): PartModel {
  const HALF = 3.25;
  /** Its face at `v` of the way up: hollow, so sand rolls over. */
  const face = (v: number): [x: number, y: number] => [
    1.05 + 0.85 * (2 * v - 0.9) ** 2,
    -1.75 + 3.15 * v,
  ];
  const strip = (
    v0: number,
    v1: number,
    half: number,
    out: number,
    thick = 0.2
  ) =>
    sheet(
      (u, v) => {
        const [x, y] = face(v0 + (v1 - v0) * v);
        // The ends come forward a little.
        const z = (0.5 - u) * 2 * half;
        return [x + out + 0.45 * smooth(1.9, HALF, Math.abs(z)), y, z];
      },
      14,
      Math.max(1, Math.round((v1 - v0) * 10)),
      { thick, angle: 0.5 }
    );
  return {
    body: part((s) => {
      s.add(strip(0.12, 0.9, HALF, 0), PAINT.main);
      s.add(strip(0.88, 1, HALF + 0.06, 0.06, 0.34), PAINT.trim);
      // The cutting edge, worn bright, and its bolts.
      s.add(
        strip(-0.02, 0.15, HALF + 0.06, 0.07, 0.34),
        (c, x, y, z, a, b, d) => {
          STEEL(c, x, y, z, a, b, d);
          c.lerp(EARTH, 0.7 * smooth(0.45, 0.7, noise(z * 1.7, y * 3, 2)));
        }
      );
      for (let i = 0; i < 9; i += 1) {
        const z = (i / 8 - 0.5) * 5.9;
        const [x, y] = face(0.09);
        s.add(
          bolt(0.13, 0.12),
          DARK,
          [x + 0.1 + 0.45 * smooth(1.9, HALF, Math.abs(z)), y, z],
          1,
          [0, 0, 0.5]
        );
      }
      sides((side) => {
        // Cheeks.
        s.add(
          crease(
            slab(
              [
                [2.3, -1.7],
                [2.25, -1.2],
                [1.75, -0.2],
                [1.9, 0.6],
                [2.55, 1.45],
                [1.5, 1.4],
                [1.1, 0.2],
                [1.25, -1.6],
              ],
              0.2,
              0.05
            ),
            0.5
          ),
          PAINT.trim,
          [0, 0, side * (HALF + 0.06)]
        );
        // Push arms and rams, from the car to the back of the blade.
        s.strut(
          [-0.1, -0.7, side * 1.9],
          [1.02, -0.9, side * 1.9],
          0.5,
          0.36,
          DARK
        );
        s.strut(
          [-0.1, 0.55, side * 1.3],
          [0.6, 0.45, side * 1.3],
          0.42,
          0.42,
          PAINT.trim,
          { worn: 0.3 }
        );
        s.strut(
          [0.5, 0.46, side * 1.3],
          [0.86, 0.4, side * 1.3],
          0.22,
          0.22,
          CHROME,
          { worn: 0.3 }
        );
        // Ribs up its back.
        for (const z of [0.55, 1.6, 2.6])
          s.add(
            crease(
              slab(
                [
                  ...[0.1, 0.3, 0.45, 0.6, 0.8].map((v) => {
                    const [x, y] = face(v);
                    return [x - 0.19 + 0.45 * smooth(1.9, HALF, z), y] as const;
                  }),
                  [0.95, 0.75],
                  [0.7, 0],
                  [0.7, -0.6],
                  [1, -1.4],
                ],
                0.16
              ),
              0.5
            ),
            DARK,
            [0, 0, side * z]
          );
      });
      s.add(beam(0.25, 1.9, 4.4), DARK, [0, -0.1, 0]);
    }, finish),
  };
}
const EARTH = new Color(0x8a6238);

/** A tooth from its root at 0, 0, 0 along +y, hooked towards +x. */
function fang(long: number, wide: number, hook: number): BufferGeometry {
  return limb(
    [
      [0, -0.12 * long, 0],
      [0.02, 0.35 * long, 0],
      [hook * long, long, 0],
    ],
    (u) => wide * (1 - u) ** 0.8 + 0.015,
    5,
    7,
    false,
    0.75
  );
}
const IVORY: Tint = (c, _x, y) =>
  c.set(0xc99a4a).lerp(ENAMEL, smooth(-0.05, 0.4, y));
const ENAMEL = new Color(0xfff6dc);

/** Whatever this car was before, it bit. */
function teeth(): PartModel {
  /** Round the front, from one corner of the mouth to the other. */
  const arc = (k: number, more = 0): At => {
    const a = k * 1.45;
    return [
      (2.05 + more) * Math.cos(a) ** 0.9 - 0.1,
      0,
      (2.95 + more) * Math.sin(a),
    ];
  };
  const jaw = (s: Sculpt, up: 1 | -1) => {
    // Gums: swollen between the teeth.
    s.add(
      limb(
        Array.from({ length: 13 }, (_, i) => arc(i / 6 - 1)),
        (u) =>
          0.42 *
          (0.7 + 0.3 * Math.sin(Math.PI * u)) *
          (1 + 0.09 * Math.cos(u * TAU * 9)),
        34,
        7
      ),
      patchGum
    );
    // The lip over them, which is bodywork.
    s.add(
      sheet(
        (u, v) => {
          const k = 1 - 2 * u;
          const w = Math.max(0, v);
          const p = arc(k * 1.02, 0.64 - 1.5 * w ** 2.4);
          return [p[0], -0.16 + 0.95 * Math.sin(w * 1.55), p[2]];
        },
        24,
        6,
        { thick: 0.16, angle: 0.7 }
      ),
      PAINT.main
    );
    const n = up > 0 ? 9 : 8;
    for (let i = 0; i < n; i += 1) {
      const k = (i - (n - 1) / 2) / (n / 2 + 0.05);
      const p = arc(k, 0.06);
      const isBig = up > 0 ? i === 2 || i === 6 : i === 1 || i === 6;
      const long = isBig ? 1.55 : 0.85 + 0.25 * ((i * 0.618) % 1);
      s.add(
        fang(long, isBig ? 0.36 : 0.3, 0.12),
        IVORY,
        [p[0], -0.2, p[2]],
        1,
        // Down, and turned to face out.
        [Math.PI, k * 1.3, 0]
      );
    }
  };
  return {
    body: part((s) => {
      s.within([0, 0.95, 0], [0, 0, 0.16], () => jaw(s, 1));
      s.within([0, -0.95, 0], [Math.PI, 0, -0.12], () => jaw(s, -1));
      // Its throat, and its tongue.
      s.add(
        crease(
          bend(ball(18, 10), (v) => {
            v.x = Math.max(-0.02, v.x);
          }),
          0.8
        ),
        (c, x) => c.set(0x2a0608).lerp(THROAT, smooth(0.2, 1, x)),
        [-0.1, 0, 0],
        [0.9, 1.15, 2.7]
      );
      s.add(
        sheet(
          (u, v) => {
            const w = (0.5 - u) * 2;
            const half =
              0.95 * Math.sqrt(1 - Math.max(0, (v - 0.55) / 0.5) ** 2);
            return [
              0.5 + v * 2.75,
              -0.55 -
                1.5 * Math.max(0, v) ** 3.2 +
                0.42 * Math.sin(v * 2.4) +
                0.14 * w * w,
              w * half * (0.75 + 0.35 * v) + 0.35 * v * v,
            ];
          },
          8,
          12,
          { thick: 0.2, angle: 1 }
        ),
        (c, _x, _y, z) =>
          c.set(0xe8506a).lerp(GROOVE, smooth(0.22, 0, Math.abs(z - 0.12)))
      );
      // Hinges.
      sides((side) => {
        s.add(drum(0.72, 0.72, 0.4, 16).rotateX(Math.PI / 2), DARK, [
          0.05,
          0,
          side * 2.95,
        ]);
        s.add(drum(0.36, 0.3, 0.56, 8).rotateX(Math.PI / 2), CHROME, [
          0.05,
          0,
          side * 2.95,
        ]);
      });
    }, finish),
  };
}
const patchGum: Tint = (c, x, y, z) =>
  c.set(0xb83246).lerp(GUM, noise(x * 3, y * 3, z * 3));
const GUM = new Color(0xe2707a);
const THROAT = new Color(0x7a1420);
const GROOVE = new Color(0xa82844);

/** Longhorns, off the wall of a ranch. */
function horns(): PartModel {
  return {
    body: part((s) => {
      sides((side) => {
        const pts: At[] = [
          [0.75, 0.1, side * 0.55],
          [0.85, 0.2, side * 1.5],
          [0.95, 0.12, side * 2.7],
          [1.15, 0.35, side * 3.8],
          [1.5, 1.2, side * 4.6],
          [1.75, 2.35, side * 4.75],
        ];
        s.add(
          limb(
            pts,
            (u) =>
              (0.5 * (1 - u) ** 0.62 + 0.03) *
              (1 + (u < 0.3 ? 0.05 * Math.sin(u * 130) : 0)),
            34,
            12
          ),
          (c, x, y, z) => {
            const k = Math.abs(z) / 4.75 + Math.max(0, y - 0.3) * 0.16;
            c.set(0xb89a6c)
              .lerp(BONE, smooth(0.12, 0.4, k))
              .lerp(TIP, smooth(0.86, 1.12, k));
            c.multiplyScalar(0.88 + 0.24 * noise(z * 0.8, y * 6, x * 6));
          }
        );
        // Brass where they leave the leather, and a cord round it.
        s.add(hoop(0.52, 0.11, 18, 7), BRASS, [0.8, 0.15, side * 1.02], 1, [
          side * -0.1,
          -side * 0.1,
          0,
        ]);
      });
      // The boss: padded leather, laced up the middle.
      s.add(
        crease(
          bend(ball(20, 12), (v) => {
            v.z *= 1 + 0.2 * v.z * v.z;
            const dent = 0.1 * smooth(0.14, 0, Math.abs(v.z));
            v.x *= 1 - dent;
            v.y *= 1 - dent;
          }),
          1.1
        ),
        (c, x, y, z) =>
          c
            .set(0x7a4420)
            .lerp(WORN, 0.7 * smooth(0.4, 0.75, noise(x * 3, y * 3, z * 3))),
        [0.72, 0.12, 0],
        [0.72, 0.74, 0.95]
      );
      s.add(beam(0.7, 1.1, 1.5, { worn: 0.2 }), DARK, [0.12, 0.05, 0]);
      sides((side) => {
        for (const y of [-0.3, 0.45])
          s.add(bolt(0.13, 0.12), BRASS, [0.5, y, side * 0.68]);
      });
      for (let i = 0; i < 4; i += 1)
        for (const a of [-0.7, 0.7])
          s.within([0.72, 0.12, 0], [0, 0, 0.95 - i * 0.2], () =>
            s.add(beam(0.07, 0.07, 0.42), 0xf0dcae, [0.67, 0, 0], 1, [a, 0, 0])
          );
      // The sheriff will want that back.
      s.within([1.38, -0.12, 0], [0, 0, -0.22], () => {
        s.add(
          slab(
            Array.from({ length: 10 }, (_, i) => {
              const a = (i / 10) * TAU + Math.PI / 2;
              const r = i % 2 ? 0.24 : 0.52;
              return [Math.cos(a) * r, Math.sin(a) * r] as const;
            }),
            0.14,
            0.05
          ).rotateY(Math.PI / 2),
          PAINT.trim
        );
        for (let i = 0; i < 5; i += 1) {
          const a = (i / 5) * TAU + Math.PI / 2;
          s.add(
            ball(7, 5),
            BRASS,
            [0, Math.sin(a) * 0.53, Math.cos(a) * 0.53],
            0.09
          );
        }
      });
    }, finish),
  };
}
const BONE = new Color(0xf6ead0);
const TIP = new Color(0x2e2420);
const WORN = new Color(0xb87a42);

/** For going through things instead of round them. */
function drill(): PartModel {
  const LONG = 4.6;
  const TURNS = 5;
  /** Radius at v (0 the back, 1 the point), and u round it. */
  const flute = (u: number, v: number) => {
    const phase = v * TURNS - u;
    const f = phase - Math.floor(phase);
    const saw = f < 0.8 ? f / 0.8 : (1 - f) / 0.2;
    const r = 2.05 * (1 - v) ** 0.86;
    return { r: r * (0.76 + 0.24 * saw) + 0.02, saw };
  };
  return {
    body: part((s) => {
      s.add(
        turned(
          [
            [0, -0.5],
            [1.5, -0.5],
            [1.75, -0.3],
            [1.85, 0.1],
            [1.85, 0.2],
          ],
          28,
          0.6
        ),
        DARK
      );
      s.add(
        turned(
          [
            [1.8, 0.05],
            [2.25, 0.12],
            [2.35, 0.25],
            [2.35, 0.85],
            [2.25, 0.98],
            [1.7, 1],
          ],
          28,
          0.6
        ),
        PAINT.main
      );
      for (let i = 0; i < 10; i += 1)
        s.within([0, 0, 0], [((i + 0.5) / 10) * TAU, 0, 0], () => {
          s.add(bolt(0.13, 0.14), CHROME, [1.04, 2.02, 0]);
          s.add(beam(0.4, 0.14, 0.7), PAINT.trim, [0.55, 2.36, 0]);
        });
      sides((side) => {
        s.strut(
          [-0.35, -0.75, side * 1.2],
          [0.3, -0.75, side * 1.75],
          0.5,
          0.3,
          DARK
        );
      });
    }, finish),
    spin: {
      at: [1, 0, 0],
      body: part(
        (s) => {
          s.add(
            sheet(
              (u, v) => {
                const k = Math.min(1, Math.max(0, v));
                const { r } = flute(u, k);
                const a = u * TAU;
                return [k * LONG, Math.cos(a) * r, Math.sin(a) * r];
              },
              24,
              44,
              { thick: 0, isLoop: true, angle: 0.7 }
            ),
            (c, x, y, z) => {
              const u = Math.atan2(z, y) / TAU;
              const { saw } = flute(u - Math.floor(u), x / LONG);
              c.set(0x4a545c)
                .lerp(SHARP, smooth(0.35, 1, saw))
                .multiplyScalar(0.9 + 0.25 * noise(x * 5, u * 9, 1));
            }
          );
          s.add(
            turned(
              [
                [0, -0.1],
                [1.9, -0.1],
                [1.9, 0.05],
              ],
              24
            ),
            DARK
          );
        },
        { ...finish, cell: 0.16, isTurning: true }
      ),
    },
  };
}
const SHARP = new Color(0xe4ecf0);

/** Waxed every morning. */
function moustache(): PartModel {
  const hair = [0x4a2412, 0x6a3618, 0x7e4520, 0x5a2c14, 0x8e5226];
  return {
    body: part((s) => {
      sides((side) => {
        const curve = new CatmullRomCurve3(
          (
            [
              [0.72, 0.42, 0.02],
              [1, 0.2, 0.75],
              [0.98, -0.42, 1.75],
              [0.85, -0.62, 2.7],
              [0.75, -0.1, 3.45],
              [0.72, 0.75, 3.6],
              [0.74, 1.3, 3.05],
              [0.78, 1.1, 2.5],
              [0.82, 0.68, 2.62],
              [0.84, 0.72, 2.92],
            ] as At[]
          ).map(([x, y, z]) => new Vector3(x, y, z * side))
        );
        const thick = (u: number) =>
          0.72 * Math.min(1, 0.62 + u * 3.2) * (1 - u) ** 0.85 + 0.035;
        const at = (u: number, a: number, k: number): At => {
          const p = curve.getPointAt(u);
          const t = curve.getTangentAt(u);
          const q = new Quaternion().setFromUnitVectors(
            new Vector3(0, 0, side),
            t
          );
          const r = thick(u) * k;
          const o = new Vector3(
            Math.cos(a) * r * 0.8,
            Math.sin(a) * r,
            0
          ).applyQuaternion(q);
          return [p.x + o.x, p.y + o.y, p.z + o.z];
        };
        // Locks of hair laid round each other, all coming to one point.
        const LOCKS = 8;
        for (let i = 0; i < LOCKS; i += 1) {
          const a0 = (i / LOCKS) * TAU;
          s.add(
            limb(
              Array.from({ length: 13 }, (_, j) => {
                const u = j / 12;
                return at(u, a0 + side * u * 2.2, 0.62);
              }),
              (u) => thick(u) * (0.44 + (i % 2) * 0.05),
              20,
              6
            ),
            hair[(i * 2) % 5]
          );
        }
      });
      // The parting, and a brass clip that holds it on.
      s.add(ball(12, 8), 0x3a1c0e, [0.72, 0.34, 0], [0.42, 0.44, 0.3]);
      s.add(beam(0.7, 0.5, 1.7, { worn: 0.25 }), DARK, [0.18, 0.1, 0]);
      sides((side) =>
        s.add(bolt(0.13, 0.12), BRASS, [0.57, 0.22, side * 0.62])
      );
    }, finish),
  };
}

/** It comes in peace, mostly. */
function glove(): PartModel {
  return {
    body: part((s) => {
      // The scissors: crossed straps, a pin at every corner.
      s.add(beam(0.24, 2.5, 1.7), DARK, [0, 0, 0]);
      s.add(beam(0.24, 0.34, 2.1), PAINT.trim, [0.06, 1.12, 0]);
      s.add(beam(0.24, 0.34, 2.1), PAINT.trim, [0.06, -1.12, 0]);
      const N = 3;
      const step = 0.92;
      const HIGH = 0.82;
      sides((side) => {
        for (let i = 0; i < N; i += 1) {
          const [x0, x1] = [0.15 + i * step, 0.15 + (i + 1) * step];
          s.strut(
            [x0, -HIGH, side * 0.42],
            [x1, HIGH, side * 0.42],
            0.24,
            0.1,
            STEEL
          );
          s.strut(
            [x0, HIGH, side * 0.55],
            [x1, -HIGH, side * 0.55],
            0.24,
            0.1,
            STEEL
          );
        }
      });
      for (let i = 0; i <= N; i += 1)
        for (const y of [HIGH, -HIGH])
          s.add(drum(0.13, 0.13, 1.4, 8).rotateX(Math.PI / 2), BRASS, [
            0.15 + i * step,
            y,
            0,
          ]);
      for (let i = 0; i < N; i += 1)
        s.add(drum(0.11, 0.11, 1.36, 8).rotateX(Math.PI / 2), BRASS, [
          0.15 + (i + 0.5) * step,
          0,
          0,
        ]);
      s.within([2.9, 0, 0], [0, 0, 0], () => {
        s.add(beam(0.26, 2, 1.5), DARK, [0.05, 0, 0]);
        // The cuff, with a stripe and its laces.
        s.add(
          turned(
            [
              [0.86, 0.1],
              [1.02, 0.14],
              [1.06, 0.3],
              [0.98, 0.7],
              [0.94, 1.05],
            ],
            22,
            0.9
          ),
          0xf6efe0
        );
        s.add(
          turned(
            [
              [1.05, 0.3],
              [1.1, 0.36],
              [1.06, 0.58],
              [1, 0.62],
            ],
            22
          ),
          PAINT.trim
        );
        // The fist.
        s.add(
          crease(
            bend(ball(24, 18), (v) => {
              const front = smooth(-0.5, 0.7, v.x);
              v.y *= 0.92 + 0.22 * front;
              v.z *= 0.86 + 0.2 * front;
              // Fingers folded under, so there is a crease across.
              const fold =
                0.1 *
                smooth(0.2, 0, Math.abs(v.y + 0.62)) *
                smooth(0.35, 0.8, v.x);
              v.multiplyScalar(1 - fold);
              v.x = Math.sign(v.x) * Math.abs(v.x) ** 0.86;
            }),
            1.2
          ),
          LEATHER,
          [2.05, 0.08, 0],
          [1.42, 1.38, 1.42]
        );
        // The thumb, laid along the side.
        s.add(
          limb(
            [
              [0.95, 0.35, 1.02],
              [1.5, 0.62, 1.5],
              [2.25, 0.55, 1.6],
              [2.85, 0.2, 1.36],
            ],
            (u) => 0.38 + 0.12 * Math.sin(u * 3),
            12,
            10
          ),
          LEATHER
        );
        s.add(ball(10, 8), LEATHER, [2.85, 0.2, 1.36], 0.395);
        s.add(
          hoop(0.42, 0.045, 16, 5),
          0x8a1010,
          [1.35, 0.5, 1.36],
          1,
          [0.35, 0.7, 0]
        );
        for (let i = 0; i < 4; i += 1)
          for (const a of [-0.6, 0.6])
            s.add(
              beam(0.07, 0.08, 0.62),
              0xffffff,
              [0.5 + i * 0.24, 1.05 - (i === 3 ? -0.06 : i * 0.02), 0],
              1,
              [0, a, 0]
            );
      });
    }, finish),
  };
}
const LEATHER: Tint = (c, x, y, z, _nx, ny) =>
  c
    .set(0xc8161a)
    .lerp(SHINE, 0.55 * smooth(0.45, 0.95, ny))
    .multiplyScalar(0.9 + 0.2 * noise(x * 2, y * 2, z * 2));
const SHINE = new Color(0xff5a48);

export const buildNose: BuildNose = {
  bullbar,
  plough,
  teeth,
  horns,
  drill,
  moustache,
  glove,
};
