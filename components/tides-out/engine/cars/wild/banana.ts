import { Vector3 } from "three";
import {
  ball,
  CHROME,
  fbm,
  IRON,
  lathe,
  limb,
  patchy,
  sheet,
  smooth,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { star } from "../road/kit";
import { keyed, Spine } from "./dragon";
import { BACKWARDS, both, bowl, CarSculpt, guard, steer } from "./shape";

/** Peeled as far as the driver, and not one bit further. */

/** Where the peel stops and the fruit goes on. */
const SPLIT = 0.6;
const FRUIT = 0xf7e7b4;
const PITH = patchy(0xfaeebf, 0xefdc9c, 1.2);
const line: [number, number][] = [
  [-5.5, 6.5],
  [-5.05, 5.5],
  [-4.2, 4.2],
  [-2.6, 3.15],
  [-0.4, 2.8],
  [1.9, 3],
  [4, 3.8],
  [5.7, 5.1],
];
const PEEL = new Spine(
  line,
  keyed([
    [0, 0.3],
    [0.1, 0.3],
    [0.2, 0.78],
    [0.36, 1.36],
    [0.52, 1.5],
    [0.7, 1.45],
    [1, 1],
  ])
);
const FLESH = new Spine(
  line,
  keyed([
    [0, 1],
    [0.5, 1.32],
    [0.72, 1.26],
    [0.88, 0.95],
    [0.96, 0.6],
    [0.995, 0.2],
    [1, 0.05],
  ])
);
const WHEELS = [
  { x: 3.1, z: 2.7, r: 1.25, w: 1, isFront: true },
  { x: -2.8, z: 2.9, r: 1.55, w: 1.25, isFront: false },
];
/** Five sides, softly. */
const ridge = (a: number) =>
  0.1 * Math.cos(5 * (a - Math.PI / 2)) * (1 + 0.3 * Math.cos(10 * a));

function build(): CarModel {
  const s = new CarSculpt();

  // The peel that is still on, its stalk, and the banana.
  const full = [0, Math.PI * 2] as const;
  s.coat(
    PEEL.skin(
      [0.1, SPLIT],
      full,
      16,
      30,
      (u, a) => ridge(a) * smooth(0.1, 0.25, u)
    ),
    "main"
  );
  s.coat(
    PEEL.skin([0.012, 0.115], full, 5, 12, (u) => (0.06 - u) * 0.8),
    "trim"
  );
  s.add(
    lathe(
      [
        [0.36, -0.12],
        [0.4, 0.02],
        [0.24, 0.1],
        [0, 0.04],
      ],
      10
    ),
    patchy(0x3a2412, 0x6a4a24, 0.2),
    PEEL.on(0.012, 0, -0.34).map((x, i) => (i === 2 ? 0 : x)) as At,
    1,
    [0, 0, PEEL.lean(0.01) + Math.PI / 2]
  );
  s.add(
    FLESH.skin(
      [SPLIT - 0.05, 1],
      full,
      14,
      20,
      (u, a) => 0.035 * Math.cos(3 * a) * (1 - u)
    ),
    (c, x, y, z) => {
      const k = fbm(x * 0.7, y * 4, z * 4);
      c.set(FRUIT).multiplyScalar(0.94 + 0.12 * k);
    }
  );
  // The little dark end of it.
  s.add(ball(8, 5), 0x4a2e16, [5.68, 5.08, 0], [0.16, 0.2, 0.2], [0, 0, 0.6]);

  /** One strip of peel, folded back from `u0` at `a0` round the banana:
   *  yellow outside, pith within. */
  const strip = (
    u0: number,
    a0: number,
    wide: number,
    path: (t: number) => [on: number, out: number],
    rows = 9,
    droop = 0,
    twist = 0
  ) => {
    const from = PEEL.on(u0, a0, -0.02);
    const out = PEEL.out(u0, a0);
    const lean = PEEL.lean(u0);
    const on = new Vector3(Math.cos(lean), Math.sin(lean), 0);
    const side = new Vector3().crossVectors(out, on);
    const at = (t: number, v: number): Vector3 => {
      const [a, b] = path(t);
      const k = 2 * v - 1;
      // Broad, then drawn to a ragged point.
      const w = wide * (1 - t ** 2.2) ** 0.7;
      return new Vector3(...from)
        .addScaledVector(on, a)
        .addScaledVector(out, b)
        .addScaledVector(side, k * w * Math.cos(twist * t))
        .addScaledVector(on, -k * w * Math.sin(twist * t))
        .add(new Vector3(0, -droop * t * t, 0));
    };
    const n = new Vector3();
    const [p, q] = [new Vector3(), new Vector3()];
    const skin = (inner: number) => (u: number, v: number) => {
      const t = Math.max(0, u * 0.995);
      const c = at(t, v);
      // Which way its outside faces.
      p.copy(at(Math.min(1, t + 0.01), v)).sub(at(Math.max(0, t - 0.01), v));
      q.copy(at(t, v + 0.01)).sub(at(t, v - 0.01));
      n.crossVectors(p, q).normalize();
      // Still as round as what it came off, near the root.
      const cup = 0.36 * (2 * v - 1) ** 2 * (1 - 0.6 * t);
      c.addScaledVector(n, inner - cup);
      return [c.x, c.y, c.z] as At;
    };
    s.coat(sheet(skin(0), rows, 6, { thick: 0.09, angle: 1.2 }), "main");
    // The inside, the other way up.
    s.add(
      sheet((u, v) => skin(-0.13)(u, 1 - v), rows, 6, {
        thick: 0,
        angle: 1.2,
      }),
      PITH
    );
  };
  // Two big ones for wings, two under the nose, one up behind for a spoiler.
  both((z) => {
    const a = z > 0 ? 0.3 : Math.PI - 0.3;
    strip(
      SPLIT - 0.01,
      a,
      1.02,
      (t) => [
        0.9 * Math.sin(Math.PI * Math.min(1, t * 1.4)) - 2.1 * t ** 1.8,
        2.85 * Math.max(0, t) ** 0.8,
      ],
      12,
      0.15,
      z * 1.05
    );
    const b = z > 0 ? -0.95 : Math.PI + 0.95;
    strip(
      SPLIT - 0.01,
      b,
      0.85,
      (t) => [1.5 * t - 1.1 * t * t, 0.75 * t ** 1.2],
      6,
      -0.35
    );
  });
  strip(
    0.36,
    Math.PI / 2,
    0.88,
    (t) => [
      0.55 * Math.sin(Math.PI * Math.min(1, t * 1.3)) - 1.75 * t ** 2,
      1.9 * Math.sin((Math.PI / 2) * Math.min(1, t * 1.2)),
    ],
    9
  );

  // Freckles: it is ready to eat.
  for (let i = 0; i < 26; i += 1) {
    const u = 0.16 + 0.42 * ((i * 0.618) % 1);
    const a = -0.6 + (Math.PI + 1.2) * ((i * 0.377 + 0.13) % 1);
    if (u > 0.4 && Math.abs(a - Math.PI / 2) < 1) continue;
    const r = 0.05 + 0.09 * ((i * 0.29) % 1);
    s.stand(
      ball(6, 2),
      0x7a4a18,
      PEEL.on(u, a, ridge(a) * smooth(0.1, 0.25, u)),
      PEEL.out(u, a),
      [r * 1.7, 0.025, r]
    );
  }
  // The sticker everybody puts on their little brother.
  both((z) => {
    const [u, a] = [0.255, z > 0 ? 0.32 : Math.PI - 0.32];
    const p = (du: number, da: number) =>
      new Vector3(...PEEL.on(u + du, a + da, ridge(a) - 0.03));
    const e = 0.02;
    // The peel narrows towards the stalk, and the sticker lies flat on it.
    const out = p(e, 0)
      .sub(p(-e, 0))
      .cross(p(0, e).sub(p(0, -e)))
      .normalize();
    const at: At = [p(0, 0).x, p(0, 0).y, p(0, 0).z];
    const disc = (r: number, h: number) =>
      lathe(
        [
          [r, -0.16],
          [r, h],
          [0, h + 0.02],
        ],
        18
      );
    s.stand(disc(0.6, 0.05), 0xf6f2e6, at, out, [1.2, 1, 1]);
    s.stand(disc(0.52, 0.075), 0x1558b0, at, out, [1.2, 1, 1]);
    s.stand(
      star(0.36, 0.05).rotateX(-Math.PI / 2),
      0xffd21c,
      [at[0] + out.x * 0.085, at[1] + out.y * 0.085, at[2] + out.z * 0.085],
      out
    );
  });

  // Where you sit: a hole with a padded edge.
  const rim = Array.from({ length: 14 }, (_, i): At => {
    const t = (i / 14) * Math.PI * 2;
    const x = -0.35 + Math.cos(t) * 1.32;
    const z = Math.sin(t) * 1.06;
    return [x, 4.33 - 0.5 * z * z * 0.62 + 0.03 * (x + 0.35), z];
  });
  s.coat(limb(rim, 0.17, 24, 7, true), "trim");
  s.add(
    sheet(
      (u, v) => {
        const t = -u * Math.PI * 2;
        const x = Math.cos(t) * 1.3 * v;
        const z = Math.sin(t) * 1.04 * v;
        return [x - 0.35, 4.37 - 0.31 * z * z, z];
      },
      18,
      3,
      { thick: 0, isLoop: true }
    ),
    0x3a2412
  );
  steer(s, [0.95, 5.35, 0], 0.52, 0.5);

  // Underneath.
  both((z) => {
    s.strut([-3.4, 1.5, z * 0.75], [3.7, 1.6, z * 0.75], 0.3, 0.28, IRON);
    for (const x of [-2.4, 0.2, 2.4])
      s.strut([x, 1.5, z * 0.75], [x, 2.3, z * 0.7], 0.3, 0.2, IRON);
    for (const w of WHEELS) {
      const inner = w.z - w.w / 2;
      s.add(
        limb(
          [
            [w.x, w.r, 0],
            [w.x, w.r, z * inner],
          ],
          0.16,
          1,
          8
        ),
        CHROME
      );
      s.strut(
        [w.x - 0.1, w.r + 0.1, z * (inner - 0.2)],
        [w.x - 0.3, 3, z * 0.95],
        0.2,
        0.22,
        CHROME
      );
      s.coat(guard(w.r + 0.3, w.w + 0.26, 0.4, 2.75, 8), "trim", [
        w.x,
        w.r,
        z * w.z,
      ]);
      s.strut(
        [w.x, w.r * 2 + 0.2, z * w.z],
        [w.x, w.r * 2 + 0.1, z * 1],
        0.12,
        0.22,
        IRON
      );
    }
    bowl(s, [4.55, 2.6, z * 1.35], 0.42);
    s.strut([3.7, 1.7, z * 0.75], [4.4, 2.5, z * 1.3], 0.18, 0.18, CHROME);
    s.add(
      limb(
        [
          [-0.6, 1.55, z * 1.05],
          [-2.4, 1.5, z * 1.25],
          [-4, 1.75, z * 1],
          [-4.75, 2.35, z * 0.95],
        ],
        0.24,
        8,
        8
      ),
      CHROME
    );
    s.add(
      lathe(
        [
          [0.24, -0.1],
          [0.38, 0.24],
          [0.35, 0.32],
          [0, 0.02],
        ],
        12
      ),
      CHROME,
      [-4.76, 2.36, z * 0.95],
      1,
      [0, 0, BACKWARDS[2] - 0.62]
    );
  });
  s.add(
    limb(
      [
        [3.6, 1.55, -2],
        [4.5, 1.65, -1.35],
        [4.75, 1.68, 0],
        [4.5, 1.65, 1.35],
        [3.6, 1.55, 2],
      ],
      0.2,
      12,
      7
    ),
    CHROME
  );
  both((z) =>
    s.strut([3.6, 1.6, z * 0.75], [4.6, 1.68, z * 0.75], 0.2, 0.22, IRON)
  );
  return { body: s.car() };
}

export const banana: CarSpec = {
  id: "banana",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: [-0.45, 4.08, 0], size: 0.95 },
  roof: [3.6, 4.85, 0],
  back: [-3.6, 4.65, 0],
  nose: [5.45, 4.4, 0],
  lamps: [1, -1].map((z) => ({ at: [4.55, 2.6, z * 1.35] as At, r: 0.42 })),
  pipes: [
    [-5.05, 2.6, 0.95],
    [-5.05, 2.6, -0.95],
  ],
};
