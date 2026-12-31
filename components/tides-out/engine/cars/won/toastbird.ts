import { Color } from "three";
import {
  ball,
  drum,
  hoop,
  lathe,
  limb,
  metal,
  smooth,
  noise,
  type At,
  type Tint,
} from "../../models/kit";
import type { CarModel, CarSpec, Mover } from "../kinds";
import {
  CarSculpt,
  chip,
  CHROME,
  cut,
  helm,
  loft,
  MAIN,
  rbox,
  studs,
  TRIM,
  type Corner,
  type Rib,
} from "../road/kit";

/** A toaster that found the cutlery drawer, and then the window. */

const STEEL = metal(0xaab6bf, 0.1);
const SOOT = 0x1b1e22;
const CREAM = 0xf5ead2;

/** Bread, done just right: dark at the crust, pale in the middle. */
const TOAST: Tint = (() => {
  const [pale, gold, burnt] = [0xf0c074, 0xcf7f2a, 0x6e3412].map(
    (x) => new Color(x)
  );
  return (c, x, y, z, _nx, _ny, nz) => {
    const edge = Math.max(Math.abs(x) / 1.2, Math.abs(y) / 1.15);
    const k = smooth(0.35, 0.95, edge + 0.3 * (noise(x * 3, y * 3, z) - 0.5));
    c.lerpColors(pale, gold, k);
    if (Math.abs(nz) < 0.6) c.lerp(burnt, 0.75);
  };
})();

/** The case: rounded like an old wireless. */
const CASE: readonly Rib[] = [
  { x: 3.45, y0: 2.05, y1: 3.9, w: 1.45, q: 0.45 },
  { x: 3.0, y0: 1.75, y1: 4.5, w: 1.9, q: 0.4 },
  { x: 2.0, y0: 1.65, y1: 5.0, w: 2.1, q: 0.36 },
  { x: 0, y0: 1.65, y1: 5.2, w: 2.15, q: 0.36 },
  { x: -2.3, y0: 1.65, y1: 5.1, w: 2.1, q: 0.36 },
  { x: -3.1, y0: 1.75, y1: 4.75, w: 1.95, q: 0.38 },
  { x: -3.35, y0: 2.0, y1: 4.2, w: 1.55, q: 0.4 },
];

const SEAT: At = [0.95, 4.3, 0];

function build(): CarModel {
  const s = new CarSculpt();
  const lit = new CarSculpt();
  s.add(loft(CASE, 28, 0.9), MAIN);
  // Bakelite underneath, on four feet, and a band of it round each end.
  s.add(
    loft(
      [
        { x: 3.7, y0: 1.3, y1: 1.95, w: 1.7, q: 0.35 },
        { x: 3.2, y0: 1.2, y1: 2.1, w: 2.2, q: 0.3 },
        { x: -3.2, y0: 1.2, y1: 2.1, w: 2.2, q: 0.3 },
        { x: -3.55, y0: 1.3, y1: 1.95, w: 1.75, q: 0.35 },
      ],
      24,
      0.8
    ),
    TRIM
  );
  s.both((z) => {
    for (const x of [-2.6, 2.6])
      s.add(
        lathe(
          [
            [0.34, 0],
            [0.46, 0.12],
            [0.36, 0.5],
          ],
          12,
          0.7
        ),
        SOOT,
        [x, 0.78, z * 1.55]
      );
    // Three speed lines pressed in the side, and a flash.
    for (let i = 0; i < 3; i += 1)
      s.add(
        limb(
          [
            [-2.6 + i * 0.3, 2.55 + i * 0.3, z * 2.12],
            [1.5 - i * 0.55, 2.55 + i * 0.3, z * 2.17],
          ],
          [0.06, 0.085],
          2,
          5
        ),
        TRIM
      );
    // Where the wings are bolted on.
    s.add(rbox(2.6, 0.75, 0.35, 0.16), TRIM, [-0.95, 4.1, z * 2.12]);
    studs(s, [-2.0, 4.1, z * 2.31], [0.1, 4.1, z * 2.31], 4, 0.09);
  });

  // Two slots in the top, white hot inside.
  s.add(rbox(3.25, 0.16, 3.0, 0.08), STEEL, [-1.55, 5.16, 0]);
  s.both((z) => {
    s.add(rbox(2.8, 0.1, 0.82, 0.05), SOOT, [-1.55, 5.23, z * 0.75]);
    for (const k of [-0.33, 0.33])
      lit.add(chip(2.6, 0.06, 0.08), 0xff6a14, [-1.55, 5.29, z * 0.75 + k]);
  });

  // Her face: a dial for a nose, two lamps, a grille of crumbs.
  s.add(
    lathe(
      [
        [0.72, 0],
        [0.8, 0.12],
        [0.66, 0.3],
        [0.6, 0.55],
        [0.5, 0.62],
        [0, 0.64],
      ],
      20,
      0.5
    ),
    SOOT,
    [3.35, 3.05, 0],
    1,
    [0, 0, -Math.PI / 2]
  );
  s.add(chip(0.14, 0.9, 0.16), CREAM, [4.02, 3.05, 0], 1, [0.7, 0, 0]);
  for (let i = 0; i < 9; i += 1) {
    const a = -0.7 + (i / 8) * (Math.PI + 1.4);
    const at: At = [3.46, 3.05 + Math.sin(a) * 0.98, Math.cos(a) * 0.98];
    if (i < 6) s.add(ball(6, 4), CREAM, at, 0.08);
    else lit.add(ball(6, 4), 0xff4a1a, at, 0.1);
  }
  s.both((z) => {
    s.add(
      lathe(
        [
          [0, -0.6],
          [0.42, -0.4],
          [0.56, 0],
          [0.5, 0.12],
          [0.42, 0],
        ],
        16,
        0.7
      ),
      CHROME,
      [3.3, 3.95, z * 1.25],
      1,
      [0, 0, -Math.PI / 2]
    );
    // Whiskers of butter knife: the bumper.
  });
  s.add(
    limb(
      [
        [3.0, 1.55, -2.45],
        [3.95, 1.6, -1.6],
        [4.25, 1.62, 0],
        [3.95, 1.6, 1.6],
        [3.0, 1.55, 2.45],
      ],
      0.22,
      18,
      8
    ),
    CHROME
  );

  // A cockpit let into the lid, and a scrap of screen.
  s.add(
    limb(
      Array.from({ length: 18 }, (_, i): At => {
        const a = (i / 18) * Math.PI * 2;
        return [
          1.35 + Math.cos(a) * 1.15,
          5.12 - 0.09 * Math.cos(a),
          Math.sin(a) * 1.35,
        ];
      }),
      0.17,
      28,
      6,
      true
    ),
    TRIM
  );
  s.add(
    drum(1.1, 1.1, 0.06, 20),
    SOOT,
    [1.35, 5.14, 0],
    [1, 1, 1.2],
    [0, 0, -0.07]
  );
  helm(s, SEAT, 0.86, SOOT, 0.6);

  // The lever, out of the back of her, and what lets it go: ping.
  s.add(chip(0.12, 1.9, 0.3), SOOT, [-3.42, 3.35, 0.95]);
  s.add(rbox(0.75, 0.36, 0.95, 0.14), TRIM, [-3.75, 3.0, 0.95]);

  // A fork for a tail: four tines, and its handle down her spine.
  s.within([-3.05, 4.7, 0], [0, 0, 0.62], () => {
    s.add(
      limb(
        [
          [1.7, -0.38, 0],
          [0.6, -0.04, 0],
          [-0.8, 0.12, 0],
          [-1.9, 0.0, 0],
        ],
        (u) => 0.15 + 0.1 * u * u,
        10,
        8
      ),
      STEEL,
      [0, 0, 0],
      [1, 0.8, 1.35]
    );
    const tine = (z: number): At[] => [
      [-1.75, 0.0, z * 0.45],
      [-2.2, -0.08, z],
      [-3.2, 0.1, z * 1.04],
      [-4.3, 0.6, z * 0.98],
    ];
    s.add(rbox(0.62, 0.24, 2.35, 0.12), STEEL, [-2.05, -0.03, 0]);
    for (const z of [-1.05, -0.35, 0.35, 1.05])
      s.add(
        limb(tine(z), (u) => 0.16 - 0.1 * u ** 3, 9, 7),
        STEEL,
        [0, 0, 0],
        [1, 1, 1]
      );
  });

  // Jets under the crumb tray.
  s.both((z) => {
    s.add(
      lathe(
        [
          [0.36, -0.7],
          [0.44, 0],
          [0.6, 0.75],
          [0.5, 0.75],
          [0.36, 0.1],
          [0, 0.1],
        ],
        16,
        0.7
      ),
      CHROME,
      [-3.75, 1.65, z * 1.2],
      1,
      [0, 0, Math.PI / 2]
    );
    lit.add(drum(0.4, 0.4, 0.05, 14), 0xff7a1c, [-4.1, 1.65, z * 1.2], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
    lit.add(drum(0.2, 0.2, 0.05, 10), 0xfff0c0, [-4.16, 1.65, z * 1.2], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
  });
  return { body: s.car(), glow: lit.bare() };
}

// ------------------------------------------------------------------- wings

/** A table knife lying in x, z: its blade out along +z from its handle at 0. */
function knife(s: CarSculpt, long: number, k = 1): void {
  const blade: readonly Corner[] = [
    [0, -0.2 * k],
    [long * 0.5, -0.3 * k],
    [long * 0.86, -0.3 * k, 0.3],
    [long, 0.1 * k, 0.2],
    [long * 0.93, 0.24 * k, 0.2],
    [0, 0.2 * k],
  ];
  s.within([0, 0, 0], [Math.PI / 2, 0, Math.PI / 2], () => {
    s.add(cut(blade, 0.11, 0.035), STEEL);
    s.add(
      limb(
        [
          [-0.95, 0, 0],
          [-0.4, 0.02, 0],
          [0.2, 0, 0],
        ],
        (u) => k * (0.25 - 0.07 * u),
        5,
        8
      ),
      TRIM,
      [0, 0, 0],
      [1, 1, 0.75]
    );
  });
}

const wing = (z: 1 | -1): Mover => ({
  name: `wing${z}`,
  at: [-0.75, 4.15, z * 2.2],
  build: () => {
    const s = new CarSculpt();
    // Feathers: the longest in front, each tucked under the one before.
    s.within(
      [0, 0, 0],
      [0, 0, 0],
      () => {
        for (let i = 0; i < 7; i += 1)
          s.within(
            [0.85 - i * 0.34, 0.14 - i * 0.06, 0.55],
            [-0.06, -0.12 - i * 0.17, 0],
            () => knife(s, 3.5 - i * 0.22 - (i === 0 ? 0.35 : 0), 1.12)
          );
        // The bar they all hang from.
        s.add(
          limb(
            [
              [1.15, 0.2, -0.2],
              [0.2, 0.1, 0.42],
              [-1.35, -0.22, 0.2],
            ],
            (u) => 0.26 - 0.06 * u,
            10,
            8
          ),
          CHROME
        );
        s.add(hoop(0.3, 0.09, 12, 5), CHROME, [0.9, 0.2, 0.05], 1, [0, 0.4, 0]);
      },
      [1, 1, z]
    );
    return { body: s.car() };
  },
  move: (o, { t, beat, going, isAir }) => {
    // Up at rest, beating as she goes, hard when she flies.
    const a = isAir ? t * 15 : beat * Math.PI * 4 + t * 1.5;
    const by = isAir ? 0.6 : 0.08 + 0.22 * going;
    o.rotation.set(-z * (0.3 + by * Math.sin(a)), 0, by * 0.25 * Math.cos(a));
  },
});

/** A slice in each slot, bobbing, and leaping when she does. */
const slice = (z: 1 | -1): Mover => ({
  name: `toast${z}`,
  at: [-1.55, 5.45, z * 0.75],
  build: () => {
    const s = new CarSculpt();
    s.add(
      cut(
        [
          [-1.08, -1.0, 0.2],
          [1.08, -1.0, 0.2],
          [1.05, 0.35, 0.1],
          [1.3, 0.75, 0.35],
          [0.95, 1.22, 0.4],
          [-0.95, 1.22, 0.4],
          [-1.3, 0.75, 0.35],
          [-1.05, 0.35, 0.1],
        ],
        0.5,
        0.1,
        [],
        4
      ),
      TOAST
    );
    if (z > 0) {
      // Butter, sliding.
      s.add(
        rbox(0.62, 0.52, 0.14, 0.05),
        0xffe066,
        [0.1, 0.42, 0.29],
        1,
        [0, 0, 0.2]
      );
      s.add(ball(10, 6), 0xffe88a, [0.12, 0.12, 0.27], [0.34, 0.4, 0.05]);
    }
    return { body: s.car() };
  },
  move: (o, { t, beat, going, isAir }) => {
    const a = (beat + (z > 0 ? 0 : 0.5)) * Math.PI * 2;
    o.position.y = isAir
      ? 0.75 + 0.2 * Math.sin(t * 12 + z)
      : 0.24 * going * (1 + Math.sin(a));
    o.rotation.z = isAir ? 0.2 * Math.sin(t * 5 + z) : 0;
  },
});

/** The flex, with its plug whipping about. */
const flex: Mover = {
  name: "flex",
  at: [-3.4, 2.5, -1.1],
  build: () => {
    const s = new CarSculpt();
    s.add(
      limb(
        [
          [0, 0, 0],
          [-0.8, 0.15, 0],
          [-1.5, -0.5, -0.1],
          [-2.4, -0.1, 0.1],
          [-3.1, 0.35, 0],
        ],
        0.1,
        20,
        6
      ),
      SOOT
    );
    s.within([-3.25, 0.42, 0], [0, 0, -0.42], () => {
      s.add(rbox(0.6, 0.55, 0.7, 0.16), CREAM);
      for (const [y, z] of [
        [0.14, 0],
        [-0.12, 0.18],
        [-0.12, -0.18],
      ])
        s.add(chip(0.4, 0.09, 0.13), 0xd8a030, [-0.45, y, z]);
    });
    return { body: s.car() };
  },
  move: (o, { t, going }) =>
    o.rotation.set(
      0,
      0.3 * Math.sin(t * 6) * (0.3 + going),
      0.18 * Math.sin(t * 8.5) + 0.25 * (1 - going)
    ),
};

export const toastbird: CarSpec = {
  id: "toastbird",
  build,
  wheels: [],
  seat: { at: SEAT, size: 0.86 },
  roof: [2.7, 4.85, 0],
  back: [-2.9, 4.9, 0],
  nose: [3.9, 2.3, 0],
  lamps: [1, -1].map((z) => ({ at: [3.36, 3.95, z * 1.25] as At, r: 0.42 })),
  pipes: [
    [-4.5, 1.65, 1.2],
    [-4.5, 1.65, -1.2],
  ],
  movers: [wing(1), wing(-1), slice(1), slice(-1), flex],
  // Off the ground by a little, dipping between one beat and the next.
  gait: ({ t, beat, going, isAir }) => ({
    up: 0.75 + 0.22 * Math.sin(beat * Math.PI * 4 + t * 1.5 + 2.6),
    pitch: isAir ? 0 : 0.05 * going,
    roll: 0.03 * Math.sin(t * 1.9),
  }),
};
