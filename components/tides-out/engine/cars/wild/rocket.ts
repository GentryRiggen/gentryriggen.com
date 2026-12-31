import {
  ball,
  CHROME,
  drum,
  hoop,
  lathe,
  limb,
  metal,
  patchy,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import {
  BACKWARDS,
  both,
  bowl,
  CarSculpt,
  Form,
  FORWARDS,
  guard,
  plate,
  porthole,
  rivets,
  screen,
  steer,
} from "./shape";

/** A 1950s rocket that never got off the ground, and doesn't need to. */

const Y = 3.05;
const HULL = new Form([
  [-4.4, Y, 1.02, 1.02],
  [-3.4, Y, 1.36, 1.36],
  [-1.8, Y, 1.72, 1.72],
  [0, Y, 1.86, 1.86],
  [1.8, Y - 0.02, 1.72, 1.72],
  [3.4, Y - 0.08, 1.28, 1.28],
  [4.8, Y - 0.16, 0.72, 0.72],
  [5.7, Y - 0.22, 0.24, 0.24],
  [5.85, Y - 0.23, 0.05, 0.05],
]);
const COCKPIT = [0.15, 1.5, 1.16] as const;
const BURNT = metal(0x6a5a50, 0.2);
const WHEELS = [
  { x: 3, z: 2.65, r: 1.25, w: 0.95, isFront: true },
  { x: -2.7, z: 2.95, r: 1.6, w: 1.3, isFront: false },
];

function build(): CarModel {
  const s = new CarSculpt();
  const lit = new CarSculpt();
  s.coat(HULL.skin(-4.4, 3.45, 11, 24), "main");
  s.coat(HULL.skin(3.4, 5.85, 6, 20, 0.8, 0.05), "trim");
  // Rings where the sections join, and a spike.
  for (const [x, r] of [
    [3.42, 0.08],
    [-1.75, 0.07],
    [-3.5, 0.07],
  ]) {
    const [y, h] = HULL.slice(x);
    s.add(hoop(h + 0.03, r, 26, 5), CHROME, [x, y, 0], 1, [0, Math.PI / 2, 0]);
  }
  s.add(
    limb(
      [
        [5.7, Y - 0.22, 0],
        [6.42, Y - 0.25, 0],
      ],
      [0.12, 0.05],
      1,
      7
    ),
    CHROME
  );
  s.add(ball(10, 8), CHROME, [6.42, Y - 0.25, 0], 0.13);
  for (const x of [-1.52, -3.28, 3.2])
    rivets(
      s,
      Array.from({ length: 16 }, (_, i) =>
        HULL.on(x, ((i + 0.5) / 16) * Math.PI * 2, 0.01)
      )
    );

  // The cockpit: leather round a dark hole, a curved screen, a headrest.
  const [x, rx, rz] = COCKPIT;
  s.add(HULL.oval(x, rx, rz), 0x1c1512);
  s.add(limb(HULL.rim(x, rx, rz, 0.08), 0.19, 24, 7, true), 0x6b3418);
  screen(
    s,
    (a) => {
      const [px, pz] = [x + Math.cos(a) * 1.75, Math.sin(a) * 1.36];
      return [px, HULL.top(px, pz) + 0.02, pz];
    },
    1.05,
    1.25,
    0.5
  );
  steer(s, [1.05, Y + 2.2, 0]);
  const rest = new Form([
    [-3.6, 4.3, 0.1, 0.06],
    [-2.8, 4.45, 0.42, 0.42],
    [-1.8, 4.65, 0.72, 0.78],
    [-1.35, 4.7, 0.78, 0.86],
  ]);
  s.coat(rest.skin(-3.6, -1.35, 7, 16), "main");
  s.add(
    ball(16, 10),
    patchy(0x6b3418, 0x7d4020, 0.5),
    [-1.34, 4.78, 0],
    [0.2, 0.6, 0.72]
  );

  both((z) => {
    // Portholes down the side.
    for (const [px, r] of [
      [2.35, 0.34],
      [-0.9, 0.38],
      [-2.5, 0.34],
    ]) {
      const a = z > 0 ? 0.3 : Math.PI - 0.3;
      porthole(s, HULL.on(px, a), HULL.out(px, a), r);
    }
    // A chrome dart along the waist.
    s.add(
      limb(
        [
          [-4.2, Y - 0.35, z * 1.06],
          [-1.6, Y - 0.35, z * 1.75],
          [0.4, Y - 0.35, z * 1.86],
          [2.7, Y - 0.35, z * 1.48],
        ],
        (u) => 0.13 * (1 - u) + 0.03,
        14,
        6
      ),
      CHROME
    );
    // Great swept fins, up and out, so the driver is seen between them.
    s.within([0, Y, 0], [z * (Math.PI / 2 - 0.72), 0, 0], () => {
      s.coat(
        plate(
          [
            [-0.9, 1.45],
            [-2.6, 2.35],
            [-4.4, 4],
            [-5.5, 4.35],
            [-5.75, 4.1],
            [-5.35, 2.9],
            [-4.9, 1.9],
            [-4.35, 0.8],
          ],
          0.34,
          0.13
        ),
        "trim"
      );
      s.add(
        lathe(
          [
            [0, -1],
            [0.15, -0.7],
            [0.21, 0],
            [0.16, 0.7],
            [0, 1.15],
          ],
          10,
          1.2
        ),
        CHROME,
        [-5.2, 4.25, 0],
        1,
        FORWARDS
      );
      s.coat(
        plate(
          [
            [-1.9, 1.7],
            [-3.6, 2.9],
            [-4.4, 3.4],
            [-4.5, 3.1],
            [-3.9, 1.6],
          ],
          0.44,
          0.1
        ),
        "main"
      );
    });
    // Wheels on faired struts, under mudguards.
    for (const w of WHEELS) {
      const [y, h] = HULL.slice(w.x);
      for (const d of [-0.45, 0.45])
        s.strut(
          [w.x + d, y - h * 0.45, z * h * 0.8],
          [w.x + d * 0.3, w.r, z * (w.z - w.w / 2)],
          0.2,
          0.34,
          CHROME
        );
      s.add(
        drum(0.2, 0.2, 0.6, 10),
        0x33363a,
        [w.x, w.r, z * (w.z - w.w / 2 - 0.1)],
        1,
        [Math.PI / 2, 0, 0]
      );
      s.coat(guard(w.r + 0.3, w.w + 0.3, 0.35, 2.7), "main", [
        w.x,
        w.r,
        z * w.z,
      ]);
      s.strut(
        [w.x, w.r + 0.1, z * (w.z - w.w / 2 - 0.12)],
        [w.x, w.r * 2 + 0.24, z * (w.z - w.w / 2 - 0.05)],
        0.1,
        0.16,
        CHROME
      );
    }
    bowl(s, [4.35, Y - 0.85, z * 1], 0.34);
    s.strut(
      [4.05, Y - 0.85, z * 0.95],
      [3.7, Y - 0.6, z * 0.7],
      0.16,
      0.2,
      CHROME
    );
  });

  // The engine: a bell big enough to stand in.
  s.add(
    lathe(
      [
        [1.04, 0],
        [1.12, 0.2],
        [0.86, 0.42],
        [0.84, 0.6],
        [1.12, 0.95],
        [1.5, 1.4],
        [1.78, 1.95],
        [1.86, 2],
        [1.84, 2.1],
        [1.7, 2.06],
        [1.36, 1.5],
        [0.95, 1.05],
        [0.6, 0.85],
        [0, 0.8],
      ],
      22,
      0.7
    ),
    BURNT,
    [-4.3, Y, 0],
    1,
    BACKWARDS
  );
  for (const [d, r] of [
    [0.98, 1.17],
    [1.36, 1.5],
    [1.72, 1.7],
  ])
    s.add(hoop(r, 0.07, 22, 4), CHROME, [-4.3 - d, Y, 0], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
  lit.add(
    lathe(
      [
        [1.02, 0],
        [0.7, -0.14],
        [0, -0.16],
      ],
      18
    ),
    (c, px, _y, pz) => c.set(Math.hypot(px, pz) < 0.5 ? 0xfff0a0 : 0xff7a1c),
    [-5.42, Y, 0],
    1,
    BACKWARDS
  );
  return { body: s.car(), glow: lit.bare() };
}

const PIPES: At[] = [
  [-6, Y + 0.55, 0],
  [-6, Y - 0.4, 0.6],
  [-6, Y - 0.4, -0.6],
];

export const rocket: CarSpec = {
  id: "rocket",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: [-0.05, 3.75, 0], size: 0.95 },
  roof: [3, 4.35, 0],
  back: [-3.4, 4.45, 0],
  nose: [5.2, 2.85, 0],
  lamps: [1, -1].map((z) => ({ at: [4.35, Y - 0.85, z] as At, r: 0.34 })),
  pipes: PIPES,
};
