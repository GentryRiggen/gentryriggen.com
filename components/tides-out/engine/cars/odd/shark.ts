import {
  ball,
  beam,
  CHROME,
  drum,
  fade,
  hoop,
  limb,
  Sculpt,
  smooth,
  type At,
} from "../../models/kit";
import type { CarSpec } from "../kinds";
import {
  arch,
  axles,
  bead,
  both,
  brim,
  DARK,
  facets,
  fin,
  finish,
  helm,
  Hull,
  inWell,
  loft,
  MAIN,
  pairs,
  RUBBER,
  soft,
  split,
  TRIM,
  well,
} from "./shape";

/** A great white on wheels. You ride behind its fin. */

const WHEELS = pairs([
  [1.7, 2.8, 1.4, 1.3],
  [-3.1, 2.7, 1.5, 1.45],
]);
const SEAT: At = [-1.6, 2.7, 0];
const WELL = { x: -1.55, rx: 1.7, rz: 1.42 };
const PALE = fade(0.6, 0xb9b2a4, 2.2, 0xf1ece0);
const GUM = 0xb23a44;
const THROAT = 0x3d0d14;
const TOOTH = 0xf7f3e4;

const BODY = new Hull([
  { x: -5.9, y: 3.15, up: 0.34, down: 0.32, w: 0.24 },
  { x: -5.0, y: 2.95, up: 0.6, down: 0.55, w: 0.55 },
  { x: -3.8, y: 2.65, up: 1.05, down: 1.0, w: 1.2 },
  { x: -1.8, y: 2.45, up: 1.35, down: 1.3, w: 1.85, q: 0.85 },
  { x: 0.4, y: 2.45, up: 1.7, down: 1.4, w: 2.05, q: 0.88 },
  { x: 2.0, y: 2.6, up: 1.7, down: 1.55, w: 2.0, q: 0.9 },
  { x: 3.0, y: 2.72, up: 1.5, down: 1.55, w: 1.82, q: 0.92 },
  // The roof of its mouth starts here.
  { x: 3.12, y: 2.72, up: 1.47, down: 0.2, w: 1.8, q: 0.92, p: 0.5 },
  { x: 4.4, y: 2.62, up: 1.2, down: 0.2, w: 1.45, q: 0.95, p: 0.6 },
  { x: 5.5, y: 2.78, up: 0.74, down: 0.28, w: 0.95 },
  { x: 6.15, y: 2.95, up: 0.36, down: 0.24, w: 0.46 },
  { x: 6.4, y: 3.0, up: 0.05, down: 0.05, w: 0.06 },
]);
/** Where the grey stops and the white starts: ragged, as on a real one. */
const waterline = (x: number) => {
  const r = BODY.rib(x);
  const wave = 0.16 * Math.sin(x * 2.4) + 0.1 * Math.sin(x * 5.1 + 1);
  return r.y + r.up * (x > 3 ? 0.13 : 0.02 + wave * smooth(3, 2, x));
};

/** The jaws from one corner (-1) round the front (0) to the other (1). */
const jaw = (t: number, front: number, wide: number): [number, number] => {
  const a = t * (Math.PI / 2);
  return [2.95 + (front - 2.95) * Math.cos(a) ** 0.8, Math.sin(a) * wide];
};
const upper = (t: number): At => {
  const [x, z] = jaw(t, 5.15, 1.66);
  const r = BODY.rib(Math.max(3.15, x));
  return [x, r.y - r.down * 0.9, z];
};
const lower = (t: number): At => {
  const [x, z] = jaw(t, 4.85, 1.72);
  return [x, 1.44 + 1.0 * Math.abs(t) ** 2.4, z];
};
const steps = (n: number) =>
  Array.from({ length: n + 1 }, (_, i) => (i / n) * 2 - 1);

function mouth(s: Sculpt): void {
  const N = 16;
  // The lower jaw: rim, chin, throat.
  s.add(
    loft(
      [
        [1, 0, 0.0],
        [1.06, -0.2, 0.06],
        [1.05, -0.45, 0],
        [0.86, -0.72, -0.25],
        [0.45, -0.85, -0.8],
      ].map(([k, down, out]) =>
        steps(N).map((t): At => {
          const [x, y, z] = lower(t);
          const corner = Math.abs(t) ** 2.4;
          return [
            2.6 + (x - 2.6 + out) * (0.35 + 0.65 * k),
            y + down * (1 + 0.9 * corner),
            z * k,
          ];
        })
      ),
      { angle: 1.2 }
    ),
    PALE
  );
  // Inside: a red floor, a black throat, and a roof.
  s.add(
    loft(
      [0, 0.35, 1].map((k) =>
        steps(N).map((t): At => {
          const [x, y, z] = lower(t);
          return [
            2.7 + (x - 2.7) * (1 - 0.8 * k),
            y - 0.32 * Math.min(1, k * 3),
            z * (1 - 0.8 * k),
          ];
        })
      ),
      { angle: 1.2, isFlipped: true }
    ),
    0x8a2430
  );
  s.add(ball(12, 8), THROAT, [3.05, 2.0, 0], [0.35, 0.75, 1.55]);
  s.add(ball(12, 6), 0x7a1f2a, [3.7, 2.44, 0], [1.35, 0.14, 1.35]);
  s.add(
    ball(10, 6),
    0xc4525c,
    [3.75, 1.32, 0],
    [0.85, 0.2, 0.55],
    [0, 0, 0.08]
  );
  // Gums, and teeth like a row of knives.
  for (const [edge, thick, y] of [
    [upper, 0.13, 0],
    [lower, 0.12, 0.02],
  ] as [(t: number) => At, number, number][])
    s.add(
      limb(
        steps(12).map((t): At => {
          const q = edge(t);
          return [q[0], q[1] + y, q[2]];
        }),
        thick,
        16,
        6
      ),
      GUM
    );
  const row = (
    edge: (t: number) => At,
    n: number,
    high: number,
    way: 1 | -1
  ) => {
    for (let i = 0; i < n; i += 1) {
      const t = (((i + 0.5) / n) * 2 - 1) * 0.93;
      const [x, y, z] = edge(t);
      const size = (1 - 0.5 * Math.abs(t) ** 2) * (i % 2 ? 0.88 : 1);
      const a = Math.atan2(
        edge(t + 0.02)[0] - edge(t - 0.02)[0],
        edge(t + 0.02)[2] - edge(t - 0.02)[2]
      );
      s.within([x, y, z], [0, a, 0], () =>
        s.add(
          drum(0.21, 0.012, high, 4),
          TOOTH,
          [0.03, way * high * 0.46 * size, 0],
          [0.42 * size, way * size, size],
          [0, 0, way * -0.14]
        )
      );
    }
  };
  row(upper, 13, 0.68, -1);
  row(lower, 12, 0.56, 1);
}

function build() {
  const s = new Sculpt();
  axles(s, WHEELS);
  const xs = [
    -5.9, -5.6, -5.2, -4.8, -4.3, -3.8, -3.3, -2.9, -2.5, -2.1, -1.7, -1.3,
    -0.9, -0.5, -0.1, 0.3, 0.7, 1.1, 1.5, 1.9, 2.3, 2.7, 3.0, 3.12, 3.5, 4.0,
    4.5, 5.0, 5.5, 5.9, 6.2, 6.35, 6.4,
  ];
  s.add(
    BODY.skin({
      round: 26,
      xs,
      line: waterline,
      keep: (x, y, z) =>
        y < 3 || !inWell(x, z, WELL.x, WELL.rx * 0.97, WELL.rz * 0.97),
    }),
    split(waterline, MAIN, PALE)
  );
  mouth(s);

  // Where you sit.
  const high = (x: number, z: number) => BODY.top(x, z);
  s.add(well(WELL.rx, WELL.rz, 1.35), RUBBER, [WELL.x, 3.55, 0]);
  s.add(brim(WELL.x, WELL.rx, WELL.rz, high, 0.17), TRIM);
  s.add(soft(0.32, 1.2, 1.7, 0.12), DARK, [-2.75, 3.35, 0], 1, [0, 0, 0.25]);
  helm(s, SEAT, 0.95);

  // The fin everyone looks for.
  s.add(
    facets(
      fin(
        [
          [0, 2.75, 0.3, 0.62],
          [0.6, 2.1, 0.42, 0.52],
          [1.2, 1.56, 0.42, 0.42],
          [1.85, 1.06, 0.3, 0.34],
          [2.5, 0.62, 0.02, 0.24],
          [2.86, 0.3, -0.16, 0.14],
          [2.98, 0.08, -0.16, 0.05],
        ],
        6
      )
    ),
    (c, _x, y) => c.set(y > 1.85 ? TRIM : MAIN),
    [0, 3.95, 0]
  );
  // Its tail, two blades.
  s.within([-5.42, 3.1, 0], [0, 0, 0], () => {
    s.add(
      facets(
        fin([
          [-0.2, 0.55, -0.35, 0.44],
          [0.4, 0.12, -0.5, 0.36],
          [1.2, -0.41, -0.8, 0.26],
          [2.0, -0.92, -1.14, 0.14],
          [2.2, -1.08, -1.18, 0.05],
        ])
      ),
      (c, _x, y) => c.set(y > 1.2 ? TRIM : MAIN)
    );
    s.add(
      fin([
        [-0.2, 0.45, -0.35, 0.42],
        [0.35, 0.1, -0.42, 0.32],
        [0.9, -0.25, -0.55, 0.2],
        [1.35, -0.55, -0.72, 0.08],
      ]),
      MAIN,
      [0, 0, 0],
      [1, -1, 1]
    );
  });
  s.add(
    fin([
      [0, 0.5, -0.35, 0.24],
      [0.45, 0.02, -0.4, 0.16],
      [0.75, -0.35, -0.55, 0.06],
    ]),
    MAIN,
    [-4.35, 3.5, 0]
  );

  both(s, () => {
    // Eye: black, no white in it, under a hard brow.
    const [ex, ey] = [4.3, 3.12];
    const ez = BODY.side(ex, ey);
    s.within([ex, ey, ez], [0, -0.42, 0], () => {
      s.add(hoop(0.3, 0.07, 16, 6), 0xb9bec0, [0, 0, 0.0]);
      s.add(ball(14, 10), 0x08090b, [0, 0, -0.03], [0.3, 0.3, 0.2]);
      s.add(ball(5, 4), 0xffffff, [0.09, 0.12, 0.13], 0.055);
    });
    s.add(
      limb(
        [
          [4.95, 3.02, BODY.side(4.95, 3.02) - 0.02],
          [4.35, 3.33, BODY.side(4.35, 3.33) + 0.06],
          [3.7, 3.5, BODY.side(3.7, 3.5) - 0.04],
        ],
        (u) => 0.05 + 0.15 * Math.sin(Math.PI * u),
        8,
        6
      ),
      MAIN
    );
    // Nostril.
    s.add(
      ball(6, 4),
      0x14090b,
      [5.75, 3.05, BODY.side(5.75, 3.05)],
      [0.16, 0.05, 0.05],
      [0, 0.75, 0.5]
    );
    // Five gills.
    for (let i = 0; i < 5; i += 1) {
      const x = 3.15 - i * 0.27;
      s.add(
        limb(
          [0.0, 0.3, 0.6, 0.9].map((u): At => {
            const y = 2.95 + 0.95 * u - 0.05 * i;
            const px = x - 0.18 * Math.sin(u * 2.6);
            return [px, y, BODY.side(px, y) - 0.02];
          }),
          (u) => 0.015 + 0.055 * Math.sin(Math.PI * u),
          6,
          5
        ),
        0x2a0c10
      );
    }
    // Old scratches.
    for (let i = 0; i < 3; i += 1) {
      const at = (u: number): At => {
        const [x, y] = [-3.3 - 0.75 * u - i * 0.1, 3.35 - 0.6 * u + i * 0.17];
        return [x, y, BODY.side(x, y)];
      };
      s.add(
        limb(
          [at(0), at(0.5), at(1)],
          (u) => 0.012 + 0.03 * Math.sin(3.1 * u),
          4,
          4
        ),
        0xe9e4d8
      );
    }
    // Arches, front and back.
    s.within([1.7, 1.4, 0], [0, 0, 0], () => {
      s.add(
        arch(1.68, { z0: 1.5, z1: 3.62, from: 0.1, to: 2.8, lip: 0.36, n: 12 }),
        MAIN
      );
      s.add(bead(1.34, 3.6, { from: 0.1, to: 2.8, n: 12 }), TRIM);
    });
    s.within([-3.1, 1.5, 0], [0, 0, 0], () => {
      s.add(
        arch(1.8, { z0: 0.7, z1: 3.6, from: 0.35, to: 2.95, lip: 0.36, n: 12 }),
        MAIN
      );
      s.add(bead(1.46, 3.58, { from: 0.35, to: 2.95, n: 12 }), TRIM);
    });
    // A blade on each back arch, so she is a shark from behind too.
    s.add(
      facets(
        fin([
          [-0.15, 0.85, -0.75, 0.26],
          [0.45, 0.2, -0.8, 0.2],
          [0.62, 0.02, -0.84, 0.17],
          [1.05, -0.62, -1.0, 0.07],
        ])
      ),
      (c, _x, y) => c.set(y > 0.62 ? TRIM : MAIN),
      [-3.2, 3.25, 2.75]
    );
    // Side fins, swept back between the wheels.
    s.within([-0.15, 1.75, 1.6], [Math.PI / 2 + 0.2, 0, 0], () =>
      s.add(
        facets(
          fin([
            [0, 0.75, -0.95, 0.42],
            [0.8, 0.45, -1.0, 0.36],
            [1.75, -0.2, -1.17, 0.24],
            [2.35, -0.78, -1.42, 0.14],
            [2.55, -1.1, -1.45, 0.05],
          ])
        ),
        (c, _x, y) => c.set(y > 1.75 ? TRIM : MAIN)
      )
    );
    // Lamps in the front of the arches.
    s.add(drum(0.4, 0.32, 0.5, 14), DARK, [3.2, 2.0, 2.85], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
    // Pipes.
    s.add(
      limb(
        [
          [-1.6, 1.0, 1.0],
          [-3.6, 1.0, 0.95],
          [-4.9, 1.35, 0.85],
        ],
        0.17,
        8,
        8
      ),
      CHROME
    );
    s.add(drum(0.12, 0.12, 0.06, 8), 0x0c0c0e, [-4.92, 1.36, 0.85], 1, [
      0,
      0,
      Math.PI / 2 + 0.28,
    ]);
    s.add(soft(0.22, 0.34, 1.1, 0.08, 1), DARK, [-4.86, 2.1, 2.55]);
    s.add(soft(0.12, 0.2, 0.94, 0.05, 1), 0xe0281e, [-4.96, 2.1, 2.55]);
  });
  // A frame under it all, so it sits on something.
  s.add(beam(6.6, 0.4, 1.7), DARK, [-0.7, 1.15, 0]);
  return finish(s);
}

export const shark: CarSpec = {
  id: "shark",
  build,
  wheels: WHEELS,
  seat: { at: SEAT, size: 0.95 },
  roof: [0.3, 6.85, 0],
  back: [-3.7, 3.65, 0],
  nose: [5.0, 1.0, 0],
  lamps: [
    { at: [3.42, 2.0, 2.85], r: 0.3 },
    { at: [3.42, 2.0, -2.85], r: 0.3 },
  ],
  pipes: [
    [-4.95, 1.37, 0.85],
    [-4.95, 1.37, -0.85],
  ],
};
