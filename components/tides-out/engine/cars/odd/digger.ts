import {
  beam,
  CHROME,
  drum,
  lathe,
  limb,
  metal,
  Sculpt,
  sheet,
  type At,
  type Tint,
} from "../../models/kit";
import type { CarSpec } from "../kinds";
import {
  arch,
  axles,
  bead,
  both,
  DARK,
  finish,
  GLASS,
  helm,
  Hull,
  MAIN,
  pairs,
  pin,
  plate,
  ram,
  RUBBER,
  soft,
  TRIM,
} from "./shape";

/** A backhoe loader: the big yellow machine every building site has. */

const WHEELS = pairs([
  [2.45, 2.95, 1.4, 1.25],
  [-1.75, 2.9, 2, 1.6],
]);
const SEAT: At = [-1.5, 2.95, 0];
const STEEL = metal(0x7c868d, 0.35);
const WORN = metal(0xaab3b8, 0.2);

type Line = readonly (readonly [number, number])[];
/** Evenly through a line of [x, y]. */
const walk = (line: Line, u: number): [number, number] => {
  const k = Math.max(0, Math.min(1, u)) * (line.length - 1);
  const i = Math.min(line.length - 2, Math.floor(k));
  const f = k - i;
  return [
    line[i][0] + (line[i + 1][0] - line[i][0]) * f,
    line[i][1] + (line[i + 1][1] - line[i][1]) * f,
  ];
};

/** An open bucket, its mouth to +x and its back at 0, 0; about 1.7 deep. */
function bucket(
  s: Sculpt,
  wide: number,
  teeth: number,
  paint: number | Tint
): void {
  const line: Line = [
    [0.5, 1.12],
    [0.12, 0.9],
    [-0.08, 0.5],
    [-0.1, 0.05],
    [0.06, -0.42],
    [0.4, -0.72],
    [0.95, -0.82],
    [1.6, -0.84],
  ];
  s.add(
    sheet((u, v) => [...walk(line, u), (0.5 - v) * wide], line.length - 1, 1, {
      thick: 0.13,
      angle: 0.7,
    }),
    paint
  );
  // Its cheeks, a bar along the top edge, and ribs down the back.
  const cheek: Line = [
    ...line.map(([x, y]) => [x - 0.02, y - 0.02] as const),
    [1.5, -0.6],
    [0.95, 0.35],
  ];
  for (const z of [-1, 1])
    s.add(plate([...cheek].reverse(), 0.16, 0.04), paint, [
      0,
      0,
      (z * wide) / 2,
    ]);
  s.add(soft(0.24, 0.2, wide + 0.1, 0.07, 1), paint, [0.5, 1.12, 0]);
  // The cutting edge and its teeth, worn bright.
  s.add(beam(0.5, 0.13, wide + 0.16), WORN, [1.5, -0.86, 0]);
  for (let i = 0; i < teeth; i += 1) {
    const z = ((i + 0.5) / teeth - 0.5) * wide * 1.0;
    s.add(
      plate(
        [
          [-0.34, -0.12],
          [0.1, -0.12],
          [0.52, -0.03],
          [0.1, 0.16],
          [-0.34, 0.16],
        ],
        Math.min(0.34, (wide / teeth) * 0.6),
        0.04
      ),
      WORN,
      [1.72, -0.85, z]
    );
  }
}

function build() {
  const s = new Sculpt();
  axles(s, WHEELS, 0.22);
  // The frame everything is bolted to.
  s.add(soft(6.9, 0.75, 1.9, 0.12, 1), DARK, [-0.25, 1.55, 0]);

  // The bonnet: a long box with a dropped nose.
  const hood = new Hull([
    { x: 0.35, y: 2.6, up: 1.12, down: 0.8, w: 1.3, q: 0.32, p: 0.3 },
    { x: 2.2, y: 2.55, up: 1.02, down: 0.8, w: 1.24, q: 0.32, p: 0.3 },
    { x: 3.4, y: 2.45, up: 0.82, down: 0.78, w: 1.16, q: 0.34, p: 0.3 },
    { x: 3.62, y: 2.42, up: 0.7, down: 0.7, w: 1.02, q: 0.4, p: 0.36 },
  ]);
  s.add(hood.skin({ along: 7, round: 24 }), MAIN);
  // The grille: a black mouth with bars, in a frame.
  s.add(soft(0.2, 1.12, 1.7, 0.1), DARK, [3.6, 2.44, 0]);
  for (let i = 0; i < 5; i += 1)
    s.add(beam(0.12, 0.09, 1.62), STEEL, [3.71, 2.02 + i * 0.21, 0]);
  s.add(soft(0.5, 0.75, 2.5, 0.12), TRIM, [3.62, 1.5, 0]);
  both(s, () => {
    // Vents down its side, and the bolts that hold it.
    for (let i = 0; i < 6; i += 1)
      s.add(
        beam(0.12, 0.72, 0.1),
        DARK,
        [1.15 + i * 0.26, 2.68, 1.25],
        1,
        [0, 0, -0.22]
      );
    s.add(beam(2.9, 0.16, 0.06), TRIM, [1.85, 2.14, 1.26]);
    for (const x of [0.75, 3.1])
      s.add(drum(0.09, 0.07, 0.08, 7), STEEL, [x, 3.1, 1.25], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
  });
  // A smoke stack with a flap, and an air cleaner.
  s.add(
    lathe(
      [
        [0.2, 0],
        [0.2, 0.35],
        [0.27, 0.4],
        [0.27, 1.15],
        [0.15, 1.25],
        [0.15, 1.75],
        [0.11, 1.75],
        [0.1, 1.4],
      ],
      12
    ),
    CHROME,
    [2.4, 3.42, 0.62]
  );
  s.add(drum(0.17, 0.17, 0.05, 10), DARK, [2.32, 5.26, 0.62], 1, [0, 0, 0.5]);
  s.add(
    lathe(
      [
        [0.14, 0],
        [0.14, 0.4],
        [0.3, 0.46],
        [0.3, 0.8],
        [0.12, 0.92],
        [0, 0.92],
      ],
      12
    ),
    DARK,
    [2.4, 3.42, -0.62]
  );

  // The cab: a tub with doors, open above the waist.
  s.add(soft(3.7, 0.24, 3.3, 0.08, 1), DARK, [-1.15, 2.66, 0]);
  both(s, () => {
    s.add(
      plate(
        [
          [0.85, 1.6],
          [0.85, 3.75],
          [0.55, 4],
          [-2.7, 4],
          [-3, 3.75],
          [-3, 2],
          [-2.6, 1.6],
        ],
        0.22,
        0.07,
        { steps: 1 }
      ),
      MAIN,
      [0, 0, 1.62]
    );
    // Steps up to it, with treads.
    for (const [y, z] of [
      [1.0, 2.2],
      [1.65, 2.05],
    ])
      s.add(soft(0.95, 0.12, 0.75, 0.05, 1), DARK, [0.78, y, z]);
    s.add(beam(0.1, 1.5, 0.1), DARK, [0.35, 1.7, 2.35]);
    // Big arches over the back wheels.
    s.within([-1.75, 2, 0], [0, 0, 0], () => {
      s.add(
        arch(2.28, {
          z0: 1.6,
          z1: 3.86,
          from: 0.32,
          to: 3.0,
          lip: 0.36,
          n: 14,
        }),
        MAIN
      );
      s.add(
        bead(1.96, 3.86, { from: 0.32, to: 3.0, thick: 0.12, n: 14 }),
        TRIM
      );
    });
    // Little ones over the front.
    s.within([2.45, 1.4, 0], [0, 0, 0], () =>
      s.add(
        arch(1.62, { z0: 2.3, z1: 3.62, from: 1.0, to: 2.75, lip: 0.2, n: 8 }),
        TRIM
      )
    );
    s.strut([2.2, 2.95, 1.1], [2.2, 2.95, 2.5], 0.12, 0.3, DARK);
    // The cage: thick posts leaning in a bit.
    for (const [x0, x1] of [
      [0.72, 0.42],
      [-2.85, -2.75],
    ])
      s.strut([x0, 3.8, 1.62], [x1, 7.05, 1.42], 0.3, 0.26, MAIN, {
        worn: 0.25,
      });
    s.strut([0.52, 7.12, 1.42], [-2.85, 7.12, 1.42], 0.34, 0.42, MAIN, {
      worn: 0.3,
    });
    // A grab rail and a mirror.
    s.add(
      limb(
        [
          [0.78, 4.2, 1.82],
          [0.85, 4.3, 2.05],
          [0.62, 5.8, 1.95],
          [0.52, 5.9, 1.66],
        ],
        0.055,
        8,
        6
      ),
      CHROME
    );
    s.strut([0.55, 6.3, 1.5], [1.15, 6.35, 2.2], 0.08, 0.08, DARK);
    s.add(soft(0.12, 0.72, 0.42, 0.05, 1), DARK, [1.18, 6.1, 2.25]);
    // Half a side window.
    s.add(soft(2.9, 0.72, 0.08, 0.08, 1), GLASS, [-1.1, 4.32, 1.6]);
  });
  // The roof: a hoop of beams with a visor, so you see in from above.
  s.add(soft(0.42, 0.34, 3.1, 0.12), MAIN, [-2.8, 7.12, 0]);
  s.add(soft(1.15, 0.3, 3.2, 0.12), MAIN, [0.42, 7.14, 0]);
  s.add(beam(0.1, 0.16, 2.6), TRIM, [1.0, 7.12, 0]);
  // Work lamps look out from under the visor.
  s.add(soft(0.16, 0.95, 3, 0.07, 1), GLASS, [0.72, 4.3, 0]);
  s.add(soft(0.5, 0.75, 3.2, 0.12), MAIN, [0.62, 3.62, 0]);
  // The seat, and levers.
  s.add(soft(1.3, 0.3, 1.5, 0.1), RUBBER, [-1.6, 2.85, 0]);
  s.add(soft(0.34, 1.5, 1.5, 0.12), RUBBER, [-2.5, 3.7, 0], 1, [0, 0, 0.12]);
  helm(s, SEAT, 0.95);
  for (const z of [-0.95, -1.2]) {
    s.add(drum(0.04, 0.04, 0.9, 6), CHROME, [0.05, 4, z], 1, [0, 0, 0.2]);
    s.add(drum(0.1, 0.1, 0.16, 8), 0xc7271c, [-0.05, 4.5, z]);
  }

  // The loader: two bent arms, two pairs of rams, one big bucket.
  both(s, () => {
    s.add(soft(0.7, 2.5, 0.34, 0.1, 1), MAIN, [1.02, 3.0, 1.62]);
    s.add(
      plate(
        [
          [0.7, 4.05],
          [0.95, 4.35],
          [1.4, 4.4],
          [3.2, 3.95],
          [3.72, 3.6],
          [4.22, 2.05],
          [4.1, 1.64],
          [3.8, 1.6],
          [3.16, 3.2],
          [2.86, 3.42],
          [1.2, 3.82],
          [0.85, 3.85],
        ].reverse() as [number, number][],
        0.36,
        0.07,
        { steps: 1 }
      ),
      MAIN,
      [0, 0, 1.7]
    );
    ram(s, [1.05, 2.3, 1.98], [2.95, 3.55, 1.98], 0.15, 0.4);
    ram(s, [1.9, 4.42, 1.7], [4.42, 2.45, 1.7], 0.13, 0.4);
    for (const [x, y] of [
      [1.05, 4.08],
      [3.0, 3.6],
      [4.0, 1.84],
    ])
      pin(s, [x, y, 1.72], 0.16, 0.6, STEEL);
  });
  s.add(drum(0.16, 0.16, 3.6, 9), STEEL, [3.36, 3.45, 0], 1, [
    Math.PI / 2,
    0,
    0,
  ]);
  s.within([4.45, 1.42, 0], [0, 0, 0.1], () => bucket(s, 7.05, 8, TRIM), 0.95);

  // The digging arm, folded up behind.
  s.add(soft(0.5, 1.9, 3.4, 0.12), MAIN, [-3.35, 2.15, 0]);
  s.add(soft(0.6, 1.25, 1.1, 0.14), DARK, [-3.75, 2.2, 0]);
  both(s, () => {
    // Its legs, folded up, a pad on each.
    s.add(soft(0.42, 2.5, 0.42, 0.08, 1), TRIM, [-3.85, 2.55, 1.75]);
    ram(s, [-3.85, 3.6, 1.38], [-3.85, 1.5, 1.38], 0.11, 0.35);
    s.add(soft(0.95, 0.18, 0.95, 0.07, 1), STEEL, [-3.85, 1.18, 1.75]);
  });
  s.add(
    plate(
      [
        [-3.5, 1.9],
        [-3.55, 2.7],
        [-4.0, 3.9],
        [-4.75, 5.3],
        [-5.05, 5.55],
        [-5.3, 5.4],
        [-5.3, 5.0],
        [-4.85, 3.7],
        [-4.3, 2.3],
        [-4.1, 1.8],
      ],
      0.62,
      0.09,
      { steps: 2 }
    ),
    MAIN
  );
  s.add(
    plate(
      [
        [-4.75, 5.35],
        [-4.95, 5.75],
        [-5.4, 5.72],
        [-5.95, 4.4],
        [-6.2, 2.75],
        [-5.95, 2.55],
        [-5.7, 2.75],
        [-5.4, 4.2],
      ],
      0.92,
      0.09,
      { steps: 2 }
    ),
    TRIM
  );
  for (const [x, y, r, w] of [
    [-3.95, 2.25, 0.22, 1.3],
    [-5.2, 5.3, 0.2, 1.16],
    [-5.92, 2.85, 0.16, 1.16],
  ])
    pin(s, [x, y, 0], r, w, STEEL);
  for (const z of [-0.62, 0.62]) ram(s, [-3.7, 2.75, z], [-4.6, 4.9, z], 0.13);
  ram(s, [-4.35, 4.95, 0], [-4.95, 5.95, 0], 0.13, 0.4);
  ram(s, [-5.5, 5.9, 0], [-6.3, 3.35, 0], 0.13, 0.35);
  s.within([-6.0, 2.2, 0], [0, 0, -0.55], () => bucket(s, 1.7, 4, STEEL), 0.82);
  // Tail lamps' housings and the exhausts.
  for (const z of [-1.1, 1.1])
    s.add(drum(0.17, 0.2, 0.7, 10), CHROME, [-3.75, 1.35, z], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
  // Lamp pods on the grille and under the visor.
  both(s, () => {
    s.add(drum(0.36, 0.3, 0.3, 12), DARK, [3.55, 3.28, 0.95], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
    s.add(drum(0.3, 0.26, 0.26, 12), DARK, [0.98, 7.42, 1.0], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
  });
  // Tail lamps on the arches.
  both(s, () =>
    s.within([-4.03, 2.55, 3.2], [0, 0, 0], () => {
      s.add(soft(0.2, 0.42, 0.95, 0.06, 1), DARK);
      s.add(soft(0.12, 0.28, 0.46, 0.05, 1), 0xe0281e, [-0.1, 0, 0.18]);
      s.add(soft(0.12, 0.28, 0.26, 0.05, 1), 0xffa01e, [-0.1, 0, -0.25]);
    })
  );
  // The beacon's foot.
  s.add(drum(0.36, 0.3, 0.2, 12), DARK, [-2.8, 7.38, 1.35]);
  return finish(s);
}

export const digger: CarSpec = {
  id: "digger",
  build,
  wheels: WHEELS,
  seat: { at: SEAT, size: 0.95 },
  roof: [-1.1, 7.3, 0],
  back: [-2.9, 7.3, 0],
  nose: [6.0, 0.7, 0],
  lamps: [
    { at: [3.68, 3.28, 0.95], r: 0.25 },
    { at: [3.68, 3.28, -0.95], r: 0.25 },
    { at: [1.08, 7.42, 1.0], r: 0.21 },
    { at: [1.08, 7.42, -1.0], r: 0.21 },
  ],
  pipes: [
    [-4.15, 1.35, 1.1],
    [-4.15, 1.35, -1.1],
  ],
  beacons: [{ at: [-2.8, 7.75, 1.35], color: 0xffa01e }],
};
