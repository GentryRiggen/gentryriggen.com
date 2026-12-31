import {
  ball,
  beam,
  bend,
  CHROME,
  crease,
  drum,
  fade,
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
  finish,
  GLASS,
  helm,
  Hull,
  inWell,
  MAIN,
  pairs,
  plate,
  RUBBER,
  soft,
  split,
  TRIM,
  well,
} from "./shape";

/** The biggest rubber duck in the sea, and it knows it. You sit in its back. */

const WHEELS = pairs([
  [2.45, 2.75, 1.35, 1.3],
  [-2.3, 2.8, 1.5, 1.45],
]);
const SEAT: At = [-1.4, 2.65, 0];
const WELL = { x: -1.35, rx: 1.65, rz: 1.45 };
const HEAD: At = [2.25, 5.75, 0];
const BILL = fade(-0.35, 0xc24a08, 0.3, 0xff8f1c);

const BODY = new Hull([
  { x: -5.3, y: 5.05, up: 0.12, down: 0.14, w: 0.22 },
  { x: -4.9, y: 4.72, up: 0.4, down: 0.5, w: 0.72 },
  { x: -4.1, y: 3.95, up: 0.7, down: 1.1, w: 1.35 },
  { x: -3.0, y: 3.05, up: 1.05, down: 1.45, w: 2.0 },
  { x: -1.3, y: 2.7, up: 1.3, down: 1.55, w: 2.35, q: 0.85 },
  { x: 0.8, y: 2.75, up: 1.45, down: 1.6, w: 2.4, q: 0.85 },
  { x: 2.6, y: 2.85, up: 1.6, down: 1.5, w: 2.1 },
  { x: 3.8, y: 2.95, up: 1.2, down: 1.1, w: 1.45 },
  { x: 4.35, y: 3.0, up: 0.65, down: 0.6, w: 0.75 },
  { x: 4.55, y: 3.0, up: 0.1, down: 0.1, w: 0.12 },
]);
/** Below this it wears the second colour, like a boat. */
const waterline = (x: number) => {
  const r = BODY.rib(x);
  const low = x > 1.4 ? 0 : 2.05;
  return Math.min(
    r.y - 0.02,
    Math.max(low, r.y - r.down * (0.55 + 0.45 * smooth(1.4, 4, x)))
  );
};

function head(s: Sculpt): void {
  // A round head with cheeks, on a short neck.
  s.within(HEAD, [0, 0, 0], () => {
    s.add(
      bend(ball(22, 15), (v) => {
        const cheek = Math.max(0, 1 - ((v.y + 0.25) / 0.6) ** 2);
        v.set(
          v.x * 1.78,
          v.y * 1.72,
          v.z * (1.72 + 0.16 * cheek * (v.x > 0 ? 1 : 0.4))
        );
      }),
      MAIN
    );
    // The bill: a wide one, up at one corner.
    for (const [y, tilt, size, open] of [
      [-0.38, 0.1, 1, 0],
      [-0.72, -0.2, 0.86, 1],
    ])
      s.add(
        crease(
          bend(ball(16, 8), (v) => {
            const out = Math.max(0, v.x);
            v.set(
              v.x * (v.x > 0 ? 1.42 : 0.7),
              v.y * (0.3 - 0.08 * out) +
                0.24 * out * out -
                0.1 * Math.abs(v.z) * (1 - open) +
                0.13 * v.z,
              v.z * (1.12 - 0.22 * out)
            );
          }),
          1.2
        ),
        BILL,
        [1.42, y, 0],
        size,
        [0, 0, tilt]
      );
    for (const z of [-0.26, 0.26])
      s.add(
        ball(6, 4),
        0x7a2c06,
        [1.98, -0.06, z],
        [0.13, 0.04, 0.05],
        [0, z * 0.6, 0.2]
      );
    // Eyes with the lids half down. It has seen your driving.
    for (const k of [-1, 1])
      s.within([1.28, 0.42, k * 0.82], [0, -k * 0.5, 0], () => {
        // Its top is cut off: the lid has that.
        const white = bend(ball(14, 8), (v) => {
          v.y = Math.min(v.y, 0.25);
        });
        s.add(white, 0xf6f3ea, [0, 0, 0], [0.42, 0.54, 0.5]);
        s.add(ball(10, 6), 0x0b0b0e, [0.27, -0.1, -k * 0.1], [0.2, 0.29, 0.25]);
        s.add(ball(5, 4), 0xffffff, [0.45, 0.0, -k * 0.02], 0.065);
        // The lid: most of a ball, tipped down towards the bill.
        s.within([-0.02, 0.03, 0], [k * (k > 0 ? 0.26 : 0.36), 0, 0.16], () =>
          s.add(
            crease(
              bend(ball(12, 10), (v) => {
                if (v.y < 0.02) v.y = 0.02 + (v.y - 0.02) * 0.04;
              }),
              0.8
            ),
            MAIN,
            [0, k > 0 ? 0.02 : -0.1, 0],
            [0.5, 0.58, 0.58]
          )
        );
      });
    // Sunglasses, pushed up.
    s.within([0.98, 1.4, 0], [0, 0, 0.88], () => {
      for (const k of [-1, 1]) {
        const lens = [
          [-0.62, 0.36],
          [-0.52, -0.3],
          [-0.18, -0.46],
          [0.28, -0.42],
          [0.52, -0.1],
          [0.58, 0.36],
        ].map(([z, y]) => [z * -k, y] as [number, number]);
        const line = k > 0 ? lens : [...lens].reverse();
        s.within([0.12, 0, k * 0.72], [0, Math.PI / 2 - k * 0.24, 0], () => {
          s.add(plate(line, 0.2, 0.05, { steps: 2 }), DARK);
          s.add(
            plate(
              line.map(([x, y]) => [x * 0.8, y * 0.78 - 0.01] as const),
              0.1,
              0.03
            ),
            GLASS,
            [0, 0, 0.1]
          );
        });
        s.add(
          limb(
            [
              [0.0, 0.22, k * 1.28],
              [-0.5, 0.02, k * 1.62],
              [-1.35, -0.5, k * 1.72],
              [-1.95, -1.0, k * 1.5],
            ],
            (u) => 0.1 - 0.03 * u,
            8,
            6
          ),
          DARK
        );
      }
      s.add(beam(0.16, 0.16, 0.5), DARK, [0.16, 0.18, 0]);
    });
  });
  s.add(
    bend(drum(1.85, 1.4, 1.5, 20, 4, true), (v) => {
      const pinch = 1 - 0.1 * Math.sin(((v.y + 0.75) / 1.5) * Math.PI);
      v.set(v.x * pinch, v.y, v.z * pinch);
    }),
    MAIN,
    [2.0, 4.35, 0],
    1,
    [0, 0, -0.1]
  );
}

function build() {
  const s = new Sculpt();
  axles(s, WHEELS);
  s.add(beam(6.4, 0.45, 1.8), DARK, [0, 1.25, 0]);
  s.add(
    BODY.skin({
      along: 22,
      round: 24,
      line: waterline,
      keep: (x, y, z) =>
        y < 3 || !inWell(x, z, WELL.x, WELL.rx * 0.96, WELL.rz * 0.96),
    }),
    split(waterline, MAIN, TRIM)
  );
  head(s);

  const high = (x: number, z: number) => BODY.top(x, z);
  s.add(well(WELL.rx, WELL.rz, 1.3), RUBBER, [WELL.x, 3.5, 0]);
  s.add(brim(WELL.x, WELL.rx, WELL.rz, high, 0.18), TRIM);
  s.add(soft(0.32, 1.3, 1.7, 0.12), DARK, [-2.6, 3.4, 0], 1, [0, 0, 0.25]);
  helm(s, SEAT, 0.95);

  both(s, () => {
    // Its wings are the back mudguards: one big one, feathers at the end.
    s.within([-2.0, 3.05, 2.45], [0.1, 0.1, 0.16], () => {
      const feather = (long: number, tall: number, thick: number, n = 9) =>
        crease(
          bend(ball(n, Math.ceil(n * 0.6)), (v) => {
            const back = Math.max(0, -v.x);
            v.set(
              v.x * long,
              v.y * tall * (1 - 0.55 * back ** 2) + 0.55 * back * back,
              v.z * thick + (v.z > 0 ? 0.1 * (1 - v.x * v.x) : 0)
            );
          }),
          1.2
        );
      for (const [x, y, k, turn] of [
        [-1.35, 0.62, 1, -0.3],
        [-1.4, 0.18, 0.95, -0.12],
        [-1.25, -0.22, 0.8, 0.06],
      ])
        s.add(feather(1.35, 0.34, 0.3), TRIM, [x, y, 0.08], k, [0, 0, turn]);
      s.add(feather(1.95, 1.0, 0.44, 15), MAIN, [0.45, 0.05, 0]);
    });
    s.within([-2.3, 1.5, 0], [0, 0, 0], () => {
      s.add(
        arch(1.76, {
          z0: 1.5,
          z1: 3.62,
          from: 0.35,
          to: 2.95,
          lip: 0.34,
          n: 12,
        }),
        MAIN
      );
      s.add(bead(1.44, 3.6, { from: 0.35, to: 2.95, n: 12 }), TRIM);
    });
    s.within([2.45, 1.35, 0], [0, 0, 0], () => {
      s.add(
        arch(1.62, { z0: 1.3, z1: 3.5, from: 0.2, to: 2.75, lip: 0.34, n: 12 }),
        MAIN
      );
      s.add(bead(1.3, 3.48, { from: 0.2, to: 2.75, n: 12 }), TRIM);
    });
    // Side pipes, big ones.
    s.add(
      limb(
        [
          [1.5, 1.9, 2.0],
          [0.9, 1.35, 2.7],
          [-0.2, 1.15, 2.95],
          [-0.75, 1.15, 2.95],
        ],
        0.23,
        10,
        9
      ),
      CHROME
    );
    // Lamps on stalks.
    s.strut([3.6, 1.9, 1.3], [4.25, 1.95, 1.75], 0.16, 0.16, DARK);
    s.add(
      crease(
        bend(ball(16, 10), (v) => {
          if (v.x > 0.35) v.x = 0.35;
        }),
        0.6
      ),
      CHROME,
      [4.3, 2.02, 1.8],
      0.48
    );
    s.add(soft(0.22, 0.32, 0.9, 0.08, 1), DARK, [-4.0, 2.15, 2.6]);
    s.add(soft(0.12, 0.19, 0.74, 0.05, 1), 0xe0281e, [-4.1, 2.15, 2.6]);
    s.add(
      limb(
        [
          [-2.6, 1.15, 0.7],
          [-3.6, 1.2, 0.7],
          [-4.3, 1.45, 0.7],
        ],
        0.18,
        6,
        8
      ),
      CHROME
    );
    s.add(drum(0.12, 0.12, 0.05, 8), 0x0c0c0e, [-4.31, 1.455, 0.7], 1, [
      0,
      0,
      Math.PI / 2 - 0.35,
    ]);
  });
  // A bumper.
  s.add(
    limb(
      [
        [3.9, 1.3, 2.4],
        [4.6, 1.3, 1.5],
        [4.75, 1.3, 0],
        [4.6, 1.3, -1.5],
        [3.9, 1.3, -2.4],
      ],
      0.2,
      14,
      8
    ),
    CHROME
  );
  for (const z of [-0.9, 0.9])
    s.strut([3.0, 1.3, z], [4.7, 1.3, z], 0.2, 0.2, DARK);
  return finish(s);
}

export const quack: CarSpec = {
  id: "quack",
  build,
  wheels: WHEELS,
  seat: { at: SEAT, size: 0.95 },
  roof: [1.75, 7.4, 0],
  back: [-3.5, 3.95, 0],
  nose: [4.75, 1.5, 0],
  lamps: [
    { at: [4.4, 2.02, 1.8], r: 0.37 },
    { at: [4.4, 2.02, -1.8], r: 0.37 },
  ],
  pipes: [
    [-4.35, 1.47, 0.7],
    [-4.35, 1.47, -0.7],
  ],
};
