import {
  ball,
  crease,
  drum,
  hoop,
  lathe,
  limb,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import {
  archOf,
  bezel,
  CarSculpt,
  chip,
  CHROME,
  CREAM,
  cut,
  DARK,
  GLASS,
  GOLD,
  guard,
  helm,
  loft,
  MAIN,
  plate,
  rbox,
  STEEL,
  tailLamp,
  TRIM,
} from "./kit";

/** A 1940s fire engine: no roof, a bell, and more hose than it needs. */

const FRONT = 3.75;
const REAR = -3.7;
const W = 2.7;
const SEAT: At = [0.45, 3.65, 0];
const HOSE = 0xd9c39a;
const LEATHER = 0x7a2f22;

function build(): CarModel {
  const s = new CarSculpt();
  front(s);
  back(s);
  ladder(s);
  return { body: s.car() };
}

function front(s: CarSculpt): void {
  // A long bonnet with a domed top.
  s.add(
    loft(
      [
        { x: 5.55, y0: 1.35, y1: 3.95, w: 1.2, q: 0.45 },
        { x: 5.35, y0: 1.3, y1: 4.15, w: 1.32, q: 0.42 },
        { x: 3.9, y0: 1.3, y1: 4.4, w: 1.55, q: 0.42 },
        { x: 2.35, y0: 1.3, y1: 4.6, w: 2, q: 0.4 },
        { x: 2.2, y0: 1.3, y1: 4.5, w: 2, q: 0.4 },
      ],
      24
    ),
    MAIN
  );
  // The grille stands up in front like a gravestone, all chrome bars.
  s.within([5.55, 1.45, 0], [0, Math.PI / 2, 0], () => {
    s.add(
      cut(
        [
          [-1.02, 0, 0.3],
          [1.02, 0, 0.3],
          [1.02, 2.1, 0.9],
          [0, 2.75, 0.5],
          [-1.02, 2.1, 0.9],
        ],
        0.4,
        0.14
      ),
      CHROME
    );
    s.add(
      cut(
        [
          [-0.8, 0.22, 0.2],
          [0.8, 0.22, 0.2],
          [0.8, 1.98, 0.7],
          [0, 2.46, 0.4],
          [-0.8, 1.98, 0.7],
        ],
        0.1,
        0
      ),
      0x101316,
      [0, 0, 0.2]
    );
    for (let i = -3; i <= 3; i += 1)
      s.add(chip(0.1, 1.95 - Math.abs(i) * 0.12, 0.12), CHROME, [
        i * 0.21,
        1.28 - Math.abs(i) * 0.06,
        0.27,
      ]);
  });
  s.add(rbox(3.2, 0.14, 0.3, 0.06), CHROME, [3.95, 4.42, 0], 1, [0, 0, -0.105]);
  // Bumper, with a hose coiled on it, ready.
  s.add(rbox(0.75, 0.55, 5.4, 0.2), CHROME, [6, 1.25, 0]);
  s.add(chip(1.3, 0.2, 2.4), STEEL, [5.6, 1.1, 0]);
  s.both((z) => {
    for (const [r, y] of [
      [0.42, 1.62],
      [0.42, 1.8],
    ])
      s.add(hoop(r, 0.12, 11, 4), HOSE, [6, y, z * 1.6], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
    s.add(
      drum(0.14, 0.09, 0.5, 8),
      GOLD,
      [6.05, 1.95, z * 1.6],
      1,
      [0, 0, -1.2]
    );
    // Big round wings over the front wheels.
    s.add(guard(1.72, 1.35, -8, 168, 0.18, 0.28, 10), TRIM, [
      FRONT,
      1.45,
      z * 2.45,
    ]);
    s.add(rbox(3.4, 0.26, 1.2, 0.1), TRIM, [0.6, 1.2, z * 2.45]);
    for (let i = 0; i < 6; i += 1)
      s.add(chip(0.12, 0.08, 1), STEEL, [-0.7 + i * 0.5, 1.36, z * 2.45]);
    bezel(s, [4.85, 3.25, z * 1.85], 0.5);
    s.bar([4.6, 2.6, z * 1.9], [4.6, 3, z * 1.86], 0.12, CHROME, 7);
    // Vents down the bonnet.
    for (let i = 0; i < 5; i += 1)
      s.add(
        chip(0.12, 1, 0.1),
        CHROME,
        [4.6 - i * 0.36, 2.9, z * (1.44 + i * 0.075)],
        1,
        [0, 0, 0.18]
      );
    // Low cab sides, open for a quick jump.
    s.add(
      cut(
        [
          [2.35, 1.35],
          [2.35, 4.4, 0.4],
          [1.9, 4.35, 0.5],
          [1.45, 3.15, 0.7],
          [-0.35, 3.15, 0.7],
          [-0.75, 4.3, 0.3],
          [-1.2, 4.3, 0.1],
          [-1.2, 1.35],
        ],
        0.4,
        0.14
      ),
      MAIN,
      [0, 0, z * 1.98]
    );
    s.add(
      cut(
        [
          [2.05, 1.75, 0.1],
          [2.05, 2.1, 0.1],
          [-1, 2.1, 0.1],
          [-1, 1.75, 0.1],
        ],
        0.1,
        0
      ),
      TRIM,
      [0, 0, z * 2.2]
    );
    // Grab handles.
    s.add(
      limb(
        [
          [-0.95, 2.5, z * 2.2],
          [-0.95, 2.6, z * 2.4],
          [-0.95, 3.7, z * 2.4],
          [-0.95, 3.8, z * 2.2],
        ],
        0.07,
        8,
        5
      ),
      CHROME
    );
    s.bar([2.2, 4.3, z * 1.95], [2.3, 4.9, z * 2.6], 0.06, CHROME, 6);
    s.add(drum(0.33, 0.33, 0.1, 14), CHROME, [2.3, 5.1, z * 2.7], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
  });
  // The bell.
  s.within([3.5, 4.4, 1.15], [0, 0, 0], () => {
    s.bar([0, -0.4, 0], [0, 0.95, 0], 0.09, CHROME, 7);
    s.add(
      limb(
        [
          [0, 0.8, 0],
          [0, 1.45, 0.1],
          [0, 1.6, 0.55],
        ],
        0.08,
        7,
        6
      ),
      CHROME
    );
    s.add(
      lathe(
        [
          [0.52, -0.62],
          [0.5, -0.52],
          [0.34, -0.3],
          [0.28, 0.02],
          [0.15, 0.16],
          [0, 0.18],
        ],
        16,
        0.7
      ),
      GOLD,
      [0, 1.5, 0.55]
    );
    s.add(
      lathe(
        [
          [0, -0.5],
          [0.5, -0.6],
        ],
        14
      ),
      0x5a3c12,
      [0, 1.5, 0.55]
    );
    s.add(ball(8, 6), 0x4a3210, [0, 0.86, 0.55], 0.14);
  });
  // Floor, bench, wheel, screen.
  s.add(chip(3.5, 0.25, 3.7), DARK, [0.6, 2.9, 0]);
  s.add(rbox(1.8, 0.75, 3.4, 0.2), LEATHER, [0.15, 3.35, 0]);
  s.add(rbox(0.5, 1.5, 3.4, 0.2), LEATHER, [-0.85, 4, 0], 1, [0, 0, 0.1]);
  helm(s, SEAT, 0.98, CREAM, 0.3);
  s.within([2.25, 4.55, 0], [0, 0, 0.3], () => {
    s.add(plate(3.7, 1.05, 0.2, 0.14), CHROME, [0, 0.5, 0], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
    for (const z of [-0.88, 0.88])
      s.add(plate(1.62, 0.84, 0.14, 0.18), GLASS, [0, 0.52, z], 1, [
        0,
        Math.PI / 2,
        0,
      ]);
  });
  // The arch behind the seat: the beacons' and the roof's.
  s.add(
    limb(
      [
        [-1.35, 3.9, -2.2],
        [-1.35, 5.6, -2.25],
        [-1.35, 7.1, -2.2],
        [-1.35, 7.35, -1.8],
        [-1.35, 7.35, 1.8],
        [-1.35, 7.1, 2.2],
        [-1.35, 5.6, 2.25],
        [-1.35, 3.9, 2.2],
      ],
      0.16,
      16,
      7
    ),
    CHROME
  );
  s.add(rbox(1.1, 0.5, 2, 0.12), TRIM, [-1.35, 7.68, 0]);
  s.both((z) =>
    s.add(drum(0.42, 0.36, 0.26, 12), DARK, [-1.35, 7.55, z * 1.95])
  );
}

function back(s: CarSculpt): void {
  // The body: lockers under, a deep bed for the hose on top.
  s.both((z) => {
    s.add(
      cut(
        [
          [-1.2, 1.3, 0.1],
          ...archOf(REAR, 1.45, 1.85, -5, 185, 10),
          [-6.05, 1.3, 0.1],
          [-6.1, 5, 0.3],
          [-1.2, 5, 0.15],
        ],
        0.6,
        0.16
      ),
      MAIN,
      [0, 0, z * (W - 0.3)]
    );
    s.add(guard(1.82, 0.62, 2, 178, 0.18, 0.12, 8), TRIM, [
      REAR,
      1.45,
      z * (W + 0.15),
    ]);
    // Roller shutters.
    for (const [x, w] of [
      [-2.3, 1.5],
      [-3.98, 1.5],
      [-5.35, 0.95],
    ]) {
      s.add(plate(w, 1.05, 0.1, 0.12), CHROME, [x, 4.12, z * W]);
      for (let i = 0; i < 3; i += 1)
        s.add(chip(w - 0.22, 0.25, 0.1), STEEL, [
          x,
          3.82 + i * 0.3,
          z * (W + 0.05),
        ]);
      s.add(chip(0.3, 0.09, 0.1), DARK, [x, 3.72, z * (W + 0.12)]);
    }
    s.add(chip(4.7, 0.2, 0.08), TRIM, [-3.65, 4.84, z * (W + 0.02)]);
    // Taps for the hoses, brass, with their caps on.
    for (const x of [-1.55, -1.95])
      s.within([x, 2.75, z * W], [(z * Math.PI) / 2, 0, 0], () => {
        s.add(drum(0.24, 0.24, 0.3, 8), GOLD, [0, 0.12, 0]);
        s.add(drum(0.15, 0.13, 0.18, 6), 0xb4452c, [0, 0.34, 0]);
      });
    s.add(drum(0.2, 0.2, 0.1, 12), CREAM, [-1.75, 3.3, z * W], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
    tailLamp(s, [-6.1, 2.1, z * 2.2], 0.3);
    // Rails to hold on to at the back.
    s.bar([-6.3, 2.2, z * 1.75], [-6.3, 4.9, z * 1.75], 0.08, CHROME, 7);
    for (const y of [2.3, 4.8])
      s.bar([-6, y, z * 1.75], [-6.3, y, z * 1.75], 0.08, CHROME, 6);
  });
  s.both((z) =>
    s.bar([-4.6, 0.95, z * 1.2], [-6.6, 0.95, z * 1.2], 0.2, CHROME, 9)
  );
  s.add(chip(4.4, 0.3, 4.4), DARK, [-3.65, 3.7, 0]);
  s.add(rbox(0.35, 3.65, 4.4, 0.12), MAIN, [-5.9, 3.15, 0]);
  s.add(rbox(0.35, 3.65, 4.4, 0.12), MAIN, [-1.4, 3.15, 0]);
  s.add(rbox(1, 0.26, 5, 0.1), TRIM, [-6.35, 1.3, 0]);
  // A great reel on the tailboard.
  s.within([-6.25, 3.3, 0], [0, 0, Math.PI / 2], () => {
    s.add(drum(1.2, 1.2, 0.12, 20), TRIM, [0, -0.1, 0]);
    // The hose, wound flat.
    for (const r of [1, 0.74, 0.48])
      s.add(
        hoop(r, 0.15, 16, 4),
        r === 0.74 ? 0xc4ab80 : HOSE,
        [0, 0.08, 0],
        1,
        [Math.PI / 2, 0, 0]
      );
    s.add(drum(0.38, 0.3, 0.45, 12), CHROME, [0, 0.1, 0]);
  });
  // Folded hose in the bed, either side of the ladder.
  s.both((z) => {
    for (let i = 2; i < 4; i += 1)
      s.add(
        (i === 3 ? rbox : chip)(4 - (i % 2) * 0.24, 0.26, 0.62, 0.12),
        i % 2 ? HOSE : 0xc4ab80,
        [-3.65, 4.05 + i * 0.25, z * 1.72]
      );
    s.add(
      crease(
        limb(
          [
            [-5.4, 4.95, z * 1.72],
            [-5.9, 5.1, z * 1.75],
            [-6.12, 4.7, z * 1.95],
            [-6.15, 3.9, z * 2.05],
          ],
          0.16,
          9,
          6
        ),
        1
      ),
      HOSE
    );
    s.add(drum(0.2, 0.1, 0.6, 8), GOLD, [-6.16, 3.6, z * 2.06], 1, [
      Math.PI,
      0,
      0,
    ]);
  });
}

function ladder(s: CarSculpt): void {
  // On its turntable, lying forward: two lengths, one inside the other.
  s.add(drum(0.95, 0.85, 0.5, 16), STEEL, [-4.4, 4.1, 0]);
  s.add(rbox(1.2, 1, 1.5, 0.15), TRIM, [-4.4, 4.8, 0]);
  s.within([-4.4, 5.35, 0], [0, 0, 0.012], () => {
    for (const [y, half, from, to] of [
      [0, 0.92, -1.75, 3.05],
      [0.3, 0.68, -2.05, 2.6],
    ]) {
      s.both((z) =>
        s.add(chip(to - from, 0.24, 0.17), CREAM, [
          (from + to) / 2,
          y,
          z * half,
        ])
      );
      const n = 9;
      for (let i = 0; i < n; i += 1) {
        const x = from + 0.3 + ((to - from - 0.6) * i) / (n - 1);
        s.bar([x, y, -half], [x, y, half], 0.085, CHROME, 5);
      }
    }
    // Hooks on the end.
    s.both((z) =>
      s.add(
        limb(
          [
            [-2, 0.3, z * 0.68],
            [-2.35, 0.36, z * 0.68],
            [-2.48, 0.1, z * 0.68],
            [-2.32, -0.12, z * 0.68],
          ],
          0.08,
          8,
          5
        ),
        0xc7271c
      )
    );
  });
}

export const FIRE: CarSpec = {
  id: "fire",
  build,
  wheels: [
    { x: FRONT, z: 2.55, r: 1.45, w: 1.25, isFront: true },
    { x: FRONT, z: -2.55, r: 1.45, w: 1.25, isFront: true },
    { x: REAR, z: 2.6, r: 1.45, w: 1.4, isFront: false },
    { x: REAR, z: -2.6, r: 1.45, w: 1.4, isFront: false },
  ],
  seat: { at: SEAT, size: 0.98 },
  roof: [-1.35, 7.92, 0],
  back: [-5.4, 5.75, 0],
  nose: [6.4, 1.6, 0],
  lamps: [
    { at: [4.85, 3.25, 1.85], r: 0.45 },
    { at: [4.85, 3.25, -1.85], r: 0.45 },
  ],
  pipes: [
    [-6.65, 0.95, 1.2],
    [-6.65, 0.95, -1.2],
  ],
  beacons: [
    { at: [-1.35, 7.9, 1.95], color: 0x2f7dff },
    { at: [-1.35, 7.9, -1.95], color: 0x2f7dff },
  ],
};
