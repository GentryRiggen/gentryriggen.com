import { crease, drum, limb, type At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import {
  bezel,
  CarSculpt,
  chip,
  CHROME,
  CREAM,
  cut,
  DARK,
  GLASS,
  helm,
  loft,
  MAIN,
  plate,
  rbox,
  STEEL,
  tailLamp,
  TRIM,
  type Corner,
} from "./kit";

/** A 1930s coupe with its roof cut down and nothing over the engine. */

const REAR = -2.9;
const FRONT = 3.95;
const SEAT: At = [-1.15, 2.7, 0];
const LEAD = 0xc7271c;

function build(): CarModel {
  const s = new CarSculpt();
  body(s);
  engine(s);
  running(s);
  return { body: s.car() };
}

function body(s: CarSculpt): void {
  // The cab's two sides, the window cut out of each: chopped, so it is a slot.
  const side: Corner[] = [
    [-4.1, 1.55, 0.5],
    [1.2, 1.35, 0.15],
    [1.35, 3.3, 0.35],
    [0.75, 3.55, 0.1],
    [0.05, 4.85, 0.3],
    [-2.55, 4.95, 0.7],
    [-3.55, 3.6, 0.6],
    [-4.55, 2.6, 0.9],
  ];
  const slot: Corner[] = [
    [0.3, 3.6, 0.1],
    [-0.3, 4.55, 0.18],
    [-1.75, 4.6, 0.25],
    [-1.95, 3.6, 0.18],
  ];
  s.both((z) => {
    s.add(cut(side, 0.45, 0.16, [slot]), MAIN, [0, 0, z * 1.65]);
    // Pinstripes: one low and long, one over the window, and a curl.
    s.add(
      limb(
        [
          [1.15, 2.95, z * 1.9],
          [-1.5, 3.05, z * 1.9],
          [-3.1, 2.9, z * 1.9],
          [-3.9, 2.3, z * 1.89],
          [-3.5, 1.95, z * 1.9],
          [-3.05, 2.3, z * 1.9],
          [-3.35, 2.5, z * 1.9],
        ],
        0.055,
        22,
        4
      ),
      TRIM
    );
    s.add(
      cut(
        [
          [1.1, 1.65],
          [1.15, 2.1],
          [-2.4, 2.45],
          [-3.3, 2.25],
          [-2.4, 2.05],
        ],
        0.08,
        0.02
      ),
      TRIM,
      [0, 0, z * 1.9]
    );
    s.add(chip(0.05, 1.7, 0.06), DARK, [0.55, 2.6, z * 1.87]);
    s.add(chip(0.05, 1.7, 0.06), DARK, [-1.95, 2.6, z * 1.87]);
    s.add(rbox(0.5, 0.13, 0.12, 0.05), CHROME, [-1.55, 3.25, z * 1.95]);
    s.bar([0.7, 3.5, z * 1.8], [0.75, 3.85, z * 2.35], 0.05, CHROME, 5);
    s.add(drum(0.27, 0.27, 0.1, 12), CHROME, [0.75, 3.95, z * 2.45], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
  });
  // Between them: scuttle, floor, the bar over the screen, the boot.
  s.add(
    loft(
      [
        { x: 1.42, y0: 1.5, y1: 3.2, w: 1.55, q: 0.4 },
        { x: 1.3, y0: 1.4, y1: 3.4, w: 1.72, q: 0.35 },
        { x: 0.75, y0: 1.4, y1: 3.6, w: 1.72, q: 0.3 },
        { x: 0.6, y0: 1.4, y1: 3.5, w: 1.6, q: 0.3 },
      ],
      20
    ),
    MAIN
  );
  s.add(rbox(0.5, 0.36, 3, 0.15), MAIN, [0.02, 4.72, 0]);
  s.add(plate(2.9, 0.62, 0.12, 0.08), GLASS, [0.52, 3.86, 0], 1, [
    0,
    Math.PI / 2,
    0.5,
  ]);
  s.add(chip(4.6, 0.2, 3), DARK, [-1.2, 1.75, 0]);
  s.add(
    cut(
      [
        [-2.45, 1.6],
        [-2.5, 4.3, 0.15],
        [-2.15, 4.95, 0.12],
        [-2.55, 4.97, 0.5],
        [-3.55, 3.62, 0.6],
        [-4.62, 2.6, 0.9],
        [-4.15, 1.55, 0.5],
      ],
      3.1,
      0.05,
      [],
      4
    ),
    MAIN
  );
  // A pair of stripes down it.
  for (const z of [-0.26, 0.26])
    s.add(
      cut(
        [
          [-3.38, 3.74],
          [-3.55, 3.62, 0.6],
          [-4.62, 2.6, 0.9],
          [-4.15, 1.55, 0.5],
        ].map(([x, y, q]) => [x - 0.04, y + 0.02, q] as Corner),
        0.34,
        0.03,
        [],
        4
      ),
      TRIM,
      [0, 0, z]
    );
  // Its back window is two little slots; under them a stripe down the boot.
  s.within([-3.08, 4.32, 0], [0, 0, 0.93], () => {
    for (const z of [-0.62, 0.62])
      s.add(plate(0.62, 0.95, 0.2, 0.08), GLASS, [0, 0, z], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
  });
  // The seat, buttoned.
  s.add(rbox(0.5, 1.9, 2.7, 0.22), CREAM, [-2.25, 3.3, 0], 1, [0, 0, 0.12]);
  for (const z of [-0.8, 0, 0.8])
    s.add(chip(0.08, 1.5, 0.06), 0xc2a97c, [-1.98, 3.35, z], 1, [0, 0, 0.12]);
  helm(s, SEAT, 0.84, DARK, 0.3);
  // A hoop behind the driver's head.
  s.add(
    limb(
      [
        [-2.75, 4.1, -1.25],
        [-2.65, 5.4, -1.15],
        [-2.5, 6.05, -0.7],
        [-2.5, 6.1, 0],
        [-2.5, 6.05, 0.7],
        [-2.65, 5.4, 1.15],
        [-2.75, 4.1, 1.25],
      ],
      0.14,
      14,
      6
    ),
    CHROME
  );
  s.add(rbox(0.95, 0.16, 1.25, 0.07), TRIM, [-2.45, 6.23, 0]);
  s.both((z) => {
    s.bar([-3.62, 3.5, z * 1.32], [-2.6, 5.6, z * 1.05], 0.1, CHROME, 6);
    tailLamp(s, [-4.52, 2.55, z * 1.35], 0.24);
  });
  s.add(plate(1.2, 0.55, 0.1, 0.1), CREAM, [-4.5, 1.75, 0], 1, [
    0,
    -Math.PI / 2,
    0,
  ]);
  s.add(chip(0.5, 0.12, 0.7), DARK, [-4.25, 1.75, 0]);
  // The grille, standing up on its own at the front.
  const shell: Corner[] = [
    [-0.75, 0, 0.25],
    [0.75, 0, 0.25],
    [0.98, 1.7, 0.4],
    [0.55, 2.45, 0.4],
    [-0.55, 2.45, 0.4],
    [-0.98, 1.7, 0.4],
  ];
  s.within([4.05, 1.2, 0], [0, Math.PI / 2, 0], () => {
    s.add(cut(shell, 0.6, 0.18), MAIN);
    s.add(
      cut(
        shell.map(([x, y, r]) => [x * 0.86, y * 0.86 + 0.16, r] as Corner),
        0.1,
        0.04
      ),
      CHROME,
      [0, 0, 0.3]
    );
    s.add(
      cut(
        shell.map(([x, y, r]) => [x * 0.74, y * 0.74 + 0.3, r] as Corner),
        0.08,
        0.02
      ),
      0x101316,
      [0, 0, 0.34]
    );
    for (let i = -3; i <= 3; i += 1)
      s.add(chip(0.07, 1.75 - Math.abs(i) * 0.12, 0.08), CHROME, [
        i * 0.18,
        1.2 - Math.abs(i) * 0.04,
        0.4,
      ]);
    s.add(drum(0.16, 0.12, 0.24, 9), CHROME, [0, 2.52, 0]);
  });
}

function engine(s: CarSculpt): void {
  const x = 2.45;
  s.add(rbox(2.5, 1.5, 1.15, 0.16), LEAD, [x, 2.25, 0]);
  s.add(chip(2.2, 0.5, 0.9), STEEL, [x, 1.35, 0]);
  // Belts and pulleys in front.
  for (const [y, z, r] of [
    [2, 0, 0.42],
    [3.75, 0, 0.36],
    [2.75, 0.5, 0.24],
  ])
    s.add(drum(r, r, 0.26, 14), CHROME, [x + 1.42, y, z], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
  for (const z of [-1, 1])
    s.add(chip(0.18, 1.8, 0.08), 0x17191c, [x + 1.42, 2.88, z * 0.38]);
  s.both((z) => {
    // Heads, leaning out, with finned covers.
    s.within([x, 2.85, z * 0.72], [z * 0.7, 0, 0], () => {
      s.add(rbox(2.4, 0.62, 0.72, 0.12), STEEL);
      s.add(rbox(2.2, 0.34, 0.66, 0.14), CHROME, [0, 0.45, 0]);
      for (let i = -2; i <= 2; i += 1)
        s.add(chip(2, 0.12, 0.05), LEAD, [0, 0.64, i * 0.12]);
    });
    // Four pipes a side, up and back: the whole point of the car.
    for (let i = 0; i < 4; i += 1) {
      const px = x + 0.95 - i * 0.62;
      s.add(
        crease(
          limb(
            [
              [px, 2.5, z * 0.95],
              [px - 0.02, 2.35, z * 1.5],
              [px - 0.12, 2.9, z * 1.95],
              [px - 0.4, 4.1, z * 2.12],
              [px - 0.75, 5.1, z * 2.25],
            ],
            (u) => 0.17 + 0.05 * u,
            9,
            7
          ),
          1
        ),
        CHROME
      );
      s.add(
        drum(0.17, 0.17, 0.05, 8),
        0x14100e,
        [px - 0.755, 5.12, z * 2.253],
        1,
        [z * 0.12, 0, 0.32]
      );
    }
  });
  // The blower: a ribbed box, and a scoop with three red flaps.
  s.add(rbox(2.1, 0.4, 0.95, 0.1), STEEL, [x - 0.05, 3.25, 0]);
  s.add(rbox(2, 0.75, 1.15, 0.24), CHROME, [x, 3.78, 0]);
  for (let i = -3; i <= 3; i += 1)
    s.add(chip(0.09, 0.8, 1.22), STEEL, [x + i * 0.24, 3.78, 0]);
  s.add(rbox(1.5, 0.3, 1, 0.08), DARK, [x, 4.28, 0]);
  s.add(
    loft(
      [
        { x: x + 1, y0: 4.35, y1: 5.3, w: 0.95, q: 0.4 },
        { x: x + 0.85, y0: 4.35, y1: 5.36, w: 0.98, q: 0.4 },
        { x: x - 0.55, y0: 4.35, y1: 5.15, w: 0.72, q: 0.45 },
        { x: x - 0.85, y0: 4.4, y1: 4.7, w: 0.5, q: 0.6 },
      ],
      16
    ),
    CHROME
  );
  s.add(plate(1.66, 0.74, 0.2, 0.06), 0x0d0f11, [x + 1.01, 4.84, 0], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  for (const z of [-0.52, 0, 0.52])
    s.add(drum(0.22, 0.22, 0.08, 12), LEAD, [x + 1.05, 4.84, z], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
}

function running(s: CarSculpt): void {
  s.both((z) => {
    // Frame rails, showing all the way to the front.
    s.add(rbox(8.4, 0.42, 0.34, 0.1), MAIN, [0.35, 1.2, z * 0.92]);
    // Lamps on their own bar.
    bezel(s, [4.2, 2.75, z * 1.55], 0.42);
    s.bar([3.95, 1.4, z * 1], [3.95, 2.4, z * 1.5], 0.08, CHROME, 6);
    // Hairpins back to the frame.
    s.bar([FRONT, 1.15, z * 1.95], [1.1, 1.2, z * 1.15], 0.07, CHROME, 6);
    s.bar([FRONT, 1.5, z * 1.95], [1.1, 1.2, z * 1.15], 0.07, CHROME, 6);
    s.bar([REAR, 2, z * 1.7], [-0.6, 1.2, z * 1.1], 0.1, CHROME, 6);
    s.bar([REAR - 0.5, 1.7, z * 1.1], [REAR - 0.3, 2.6, z * 0.9], 0.17, LEAD);
  });
  // A dropped axle under a leaf spring, and the fat one behind.
  s.add(
    limb(
      [
        [FRONT, 1.35, -2.3],
        [FRONT, 1.25, -1.9],
        [FRONT, 0.95, -1.4],
        [FRONT, 0.95, 1.4],
        [FRONT, 1.25, 1.9],
        [FRONT, 1.35, 2.3],
      ],
      0.13,
      16,
      6
    ),
    CHROME
  );
  s.add(chip(0.4, 0.14, 2.6), DARK, [FRONT, 1.12, 0]);
  s.bar([REAR, 2.1, -2.2], [REAR, 2.1, 2.2], 0.24, DARK, 8);
  s.add(drum(0.62, 0.62, 0.8, 12), CHROME, [REAR, 1.75, 0], 1, [
    0,
    0,
    Math.PI / 2,
  ]);
}

export const HOTROD: CarSpec = {
  id: "hotrod",
  build,
  wheels: [
    { x: FRONT, z: 2.7, r: 1.35, w: 0.85, isFront: true },
    { x: FRONT, z: -2.7, r: 1.35, w: 0.85, isFront: true },
    { x: REAR, z: 3, r: 2.1, w: 2, isFront: false },
    { x: REAR, z: -3, r: 2.1, w: 2, isFront: false },
  ],
  seat: { at: SEAT, size: 0.84 },
  roof: [-2.4, 6.31, 0],
  back: [-3.9, 3.25, 0],
  nose: [4.55, 1.5, 0],
  lamps: [
    { at: [4.18, 2.75, 1.55], r: 0.38 },
    { at: [4.18, 2.75, -1.55], r: 0.38 },
  ],
  pipes: [0, 1, 2, 3].flatMap((i): At[] =>
    [-2.27, 2.27].map((z) => [2.63 - i * 0.62, 5.2, z])
  ),
};
