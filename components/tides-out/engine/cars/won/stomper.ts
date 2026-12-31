import {
  ball,
  drum,
  hoop,
  lathe,
  limb,
  metal,
  sheet,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec, Mover } from "../kinds";
import {
  bezel,
  CarSculpt,
  chip,
  CHROME,
  cut,
  DARK,
  GLASS,
  helm,
  loft,
  MAIN,
  rbox,
  star,
  studs,
  TRIM,
} from "../road/kit";
import { gilt, hewn } from "../earned/shape";

/** The lander that liked it up there so much that it got up and walked. */

/** Gold foil, crumpled on by hand. */
const FOIL = gilt(0x8a4708, 0xf0a01c, 0xffe9a0);
const SOOT = 0x22272d;
const WHITE = 0xeef2f5;
const BELL = metal(0x6b6f78, 0.3);

// -------------------------------------------------------------------- legs

/** The hips, on the corners of the lower half. */
const HIP = [2.05, 3.1, 1.95] as const;

/** One leg from its hip at 0, 0, 0: up to a knee, down to a foot on the
 *  ground, out along +x (`x`) and +z (`z`). */
function leg(x: 1 | -1, z: 1 | -1) {
  const s = new CarSculpt();
  const lit = new CarSculpt();
  const knee: At = [x * 1.35, 1.6, z * 1.15];
  const ankle: At = [x * 2.35, -2.62, z * 1.62];
  // The thigh: two rails and a ram.
  for (const k of [-0.24, 0.24])
    s.bar(
      [k * z, 0.05, -k * x],
      [knee[0] + k * z, knee[1], knee[2] - k * x],
      0.17,
      TRIM,
      8
    );
  s.bar([x * 0.5, -0.35, z * 0.42], [knee[0], 0.9, knee[2]], 0.12, CHROME, 7);
  s.add(ball(12, 8), DARK, [0, 0, 0], 0.46);
  // The knee, with a light in it.
  s.add(drum(0.5, 0.5, 0.72, 14), MAIN, knee, 1, [
    Math.PI / 2,
    x * z * -0.75,
    0,
  ]);
  s.add(drum(0.3, 0.3, 0.84, 12), DARK, knee, 1, [
    Math.PI / 2,
    x * z * -0.75,
    0,
  ]);
  lit.add(
    ball(8, 6),
    0x59e4ff,
    [knee[0] + x * 0.2, knee[1] + 0.44, knee[2]],
    [0.16, 0.1, 0.16]
  );
  // The shin: foil above, a bright ram below.
  const mid = [0, 1, 2].map((k) => knee[k] + (ankle[k] - knee[k]) * 0.52) as At;
  s.add(hewn(limb([knee, mid], [0.4, 0.3], 5, 9, false, 0.3), 0.14), FOIL);
  s.bar(mid, ankle, 0.17, CHROME, 9);
  s.add(hoop(0.31, 0.09, 12, 5), DARK, mid, 1, [Math.PI / 2 - z * 0.12, 0, 0]);
  // Two thin stays from the knee to the foot.
  for (const k of [-1, 1])
    s.bar(
      [knee[0] + k * z * 0.42, knee[1] - 0.2, knee[2] - k * x * 0.42],
      [ankle[0] + k * z * 0.42, ankle[1] - 0.05, ankle[2] - k * x * 0.42],
      0.07,
      WHITE,
      5
    );
  // The pad: a dish, its rim turned up.
  s.add(
    lathe(
      [
        [0, 0],
        [0.72, 0.02],
        [1.0, 0.2],
        [1.06, 0.4],
        [0.95, 0.42],
        [0.7, 0.26],
        [0, 0.3],
      ],
      18,
      0.6
    ),
    TRIM,
    [ankle[0], -HIP[1] + 0.02, ankle[2]]
  );
  s.add(ball(10, 7), DARK, [ankle[0], -2.62, ankle[2]], 0.34);
  return { body: s.car(), glow: lit.bare() };
}

const legs: Mover[] = ([1, -1] as const).flatMap((x) =>
  ([1, -1] as const).map((z): Mover => ({
    name: `leg${x}${z}`,
    at: [x * HIP[0], HIP[1], z * HIP[2]],
    build: () => leg(x, z),
    move: (o, m) => {
      // Corner and corner together. A foot goes forward while it is up.
      const a = (m.beat + (x * z > 0 ? 0 : 0.5)) * Math.PI * 2;
      const swing = m.isAir ? x * -0.22 : Math.sin(a) * 0.36 * m.going;
      const up = m.isAir ? 0.24 : Math.max(0, Math.cos(a)) * 0.34 * m.going;
      o.rotation.set(-z * up, z * swing, 0);
    },
  }))
);

// -------------------------------------------------------------------- body

const SEAT: At = [-0.95, 4.05, 0];

/** Four little jets pointing four ways. */
function quad(s: CarSculpt, at: At): void {
  s.add(rbox(0.42, 0.42, 0.42, 0.1), WHITE, at);
  const cone = () =>
    lathe(
      [
        [0.09, 0],
        [0.13, 0.14],
        [0.24, 0.4],
        [0.18, 0.38],
        [0, 0.12],
      ],
      9,
      0.7
    );
  for (const [x, y, turn] of [
    [0, 0.2, [0, 0, 0]],
    [0, -0.2, [Math.PI, 0, 0]],
    [0.2, 0, [0, 0, -Math.PI / 2]],
    [-0.2, 0, [0, 0, Math.PI / 2]],
  ] as const)
    s.add(cone(), BELL, [at[0] + x, at[1] + y, at[2]], 1, [...turn]);
}

function build(): CarModel {
  const s = new CarSculpt();
  const lit = new CarSculpt();
  // The lower half: eight sides of foil between two dark rings.
  const eight = (r: number, h: number) =>
    drum(r, r, h, 8, 3).rotateY(Math.PI / 8);
  s.add(hewn(eight(2.62, 1.3), 0.3, 3), FOIL, [0, 2.75, 0], [1.12, 1, 0.98]);
  for (const y of [2.05, 3.44])
    s.add(eight(2.7, 0.2), SOOT, [0, y, 0], [1.12, 1, 0.98]);
  s.add(eight(2.55, 0.12), TRIM, [0, 3.58, 0], [1.12, 1, 0.98]);
  // Black panels on the slanted sides, and white on the straight ones.
  s.both((z) => {
    s.add(rbox(1.5, 0.86, 0.12, 0.06), WHITE, [0, 2.75, z * 2.52]);
    s.add(star(0.34, 0.09), 0xe0451c, [0, 2.75, z * 2.58], [1, 1, z]);
    studs(s, [-0.6, 3.05, z * 2.6], [0.6, 3.05, z * 2.6], 4, 0.05);
  });
  // The big bell underneath, still warm.
  s.add(
    lathe(
      [
        [0.5, 1.05],
        [0.56, 0.75],
        [0.95, 0.25],
        [1.3, -0.3],
        [1.2, -0.32],
        [0.8, 0.25],
        [0, 0.7],
      ],
      18,
      0.6
    ),
    BELL,
    [0, 1.15, 0]
  );
  lit.add(drum(0.62, 0.62, 0.05, 16), 0x46c8ff, [0, 1.42, 0]);
  lit.add(drum(0.34, 0.34, 0.05, 12), 0xeafcff, [0, 1.37, 0]);

  // The cabin: a face of flats, with two three-cornered windows for eyes.
  const FACE = 0.42;
  s.add(
    loft(
      [
        { x: 3.05, y0: 3.85, y1: 5.72, w: 1.6, q: 0.36 },
        { x: 2.6, y0: 3.7, y1: 5.98, w: 1.8, q: 0.4 },
        { x: 1.5, y0: 3.55, y1: 6.15, w: 1.95, q: 0.42 },
        { x: 0.35, y0: 3.55, y1: 6.05, w: 1.95, q: 0.42 },
      ],
      16,
      FACE
    ),
    MAIN
  );
  s.both((z) => {
    // The brows come down to the middle: he means it.
    const eye = [
      [-1.34 * z, 0.5, 0.14],
      [-0.28 * z, 0.22, 0.14],
      [-0.72 * z, -0.42, 0.14],
    ] as const;
    const face: At = [0, Math.PI / 2, 0];
    s.add(cut(eye, 0.2, 0.05), SOOT, [3.06, 5.08, 0], 1, face);
    s.within([3.12, 5.08, -0.78 * z], [0, 0, 0], () =>
      s.add(
        cut(eye, 0.14, 0.03),
        GLASS,
        [0.02, 0.02, z * 1.02 * 0.78 - z * 0.78 * 0.22 + z * 0.15],
        [0.78, 0.74, 1],
        face
      )
    );
    // Ears: a tank each side in a strap.
    s.add(ball(16, 12), FOIL, [0.75, 4.75, z * 2.2], [0.95, 0.95, 0.78]);
    s.add(hoop(0.96, 0.08, 20, 5), DARK, [0.75, 4.75, z * 2.2], [1, 1, 1]);
    // Arms, out to the little jets.
    for (const x of [1, -1] as const) {
      const at: At = [x * 3.0 - 0.35, 4.15, z * 2.75];
      s.bar([x * 1.7 - 0.2, 3.62, z * 1.7], at, 0.1, CHROME, 6);
      quad(s, at);
    }
    bezel(s, [3.2, 4.2, z * 1.18], 0.34, 0.42);
  });
  // The hatch, a nose under those eyes.
  s.add(rbox(0.3, 0.86, 0.92, 0.12), TRIM, [3.04, 4.38, 0]);
  s.add(hoop(0.2, 0.05, 12, 4), CHROME, [3.24, 4.38, 0], 1, [
    0,
    Math.PI / 2,
    0,
  ]);
  s.bar([3.24, 4.18, 0], [3.24, 4.58, 0], 0.04, CHROME, 5);
  // A ladder down from it.
  s.both((z) =>
    s.bar([3.1, 3.75, z * 0.36], [3.72, 1.5, z * 0.36], 0.06, WHITE, 5)
  );
  for (let i = 0; i < 5; i += 1)
    s.bar(
      [3.2 + i * 0.13, 3.4 - i * 0.47, -0.36],
      [3.2 + i * 0.13, 3.4 - i * 0.47, 0.36],
      0.05,
      WHITE,
      5
    );

  // Where the driver stands: a tub with a padded rim.
  s.add(
    lathe(
      [
        [1.5, 0],
        [1.62, 0.6],
        [1.6, 1.15],
        [1.42, 1.18],
        [1.36, 0.4],
        [0, 0.36],
      ],
      20,
      0.7
    ),
    MAIN,
    [-1.05, 3.6, 0],
    [1, 1, 1.12]
  );
  s.add(
    hoop(1.52, 0.15, 26, 7),
    SOOT,
    [-1.05, 4.78, 0],
    [1, 1.12, 1],
    [Math.PI / 2, 0, 0]
  );
  helm(s, SEAT, 0.88, SOOT, 0.7);
  // His life support, on the back: a pack, a pair of tanks, hoses.
  s.add(rbox(0.85, 1.75, 2.1, 0.2), WHITE, [-3.0, 4.35, 0]);
  s.add(rbox(0.16, 0.9, 1.2, 0.06), SOOT, [-3.44, 4.6, 0]);
  for (let i = 0; i < 4; i += 1)
    s.add(chip(0.1, 0.09, 1.0), CHROME, [-3.53, 4.28 + i * 0.21, 0]);
  for (const [z, hex] of [
    [0.38, 0x2cff7a],
    [0, 0xffc04a],
    [-0.38, 0xff4a3a],
  ])
    lit.add(ball(7, 5), hex, [-3.44, 3.86, z], [0.08, 0.14, 0.14]);
  s.both((z) => {
    s.add(
      lathe(
        [
          [0, -0.95],
          [0.34, -0.82],
          [0.42, -0.5],
          [0.42, 0.5],
          [0.34, 0.82],
          [0, 0.95],
        ],
        14,
        0.9
      ),
      TRIM,
      [-3.05, 4.55, z * 1.45]
    );
    s.add(hoop(0.43, 0.06, 14, 4), DARK, [-3.05, 4.85, z * 1.45], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
    s.add(
      limb(
        [
          [-3.05, 5.45, z * 1.45],
          [-3.0, 5.95, z * 1.2],
          [-2.6, 5.8, z * 0.85],
          [-2.45, 5.0, z * 0.7],
        ],
        0.1,
        10,
        6
      ),
      SOOT
    );
    // Two jets out of the back.
    s.add(
      lathe(
        [
          [0.24, 0],
          [0.3, 0.3],
          [0.56, 0.95],
          [0.46, 0.92],
          [0, 0.35],
        ],
        14,
        0.7
      ),
      BELL,
      [-2.85, 2.8, z * 0.85],
      1,
      [0, 0, Math.PI / 2]
    );
    lit.add(drum(0.3, 0.3, 0.04, 12), 0x59e4ff, [-3.35, 2.8, z * 0.85], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
  });
  // A dish that looks for home, up on the shoulder.
  s.bar([0.9, 6.0, -1.1], [0.55, 7.2, -1.55], 0.09, CHROME, 6);
  s.within([0.5, 7.35, -1.6], [0.35, 0.3, -0.7], () => {
    s.add(
      sheet(
        (u, v) => {
          const a = u * Math.PI * 2;
          const r = 0.95 * v;
          return [Math.cos(a) * r, 0.42 * v * v, Math.sin(a) * r];
        },
        18,
        4,
        { thick: 0.07, isLoop: true, angle: 0.9 }
      ),
      WHITE
    );
    s.add(hoop(0.95, 0.06, 20, 5), TRIM, [0, 0.42, 0], 1, [Math.PI / 2, 0, 0]);
    s.bar([0, 0, 0], [0, 0.85, 0], 0.05, CHROME, 5);
    s.add(ball(8, 6), 0xe0451c, [0, 0.88, 0], 0.13);
  });
  // Two feelers with lights on.
  for (const [z, h] of [
    [0.9, 7.5],
    [1.35, 6.95],
  ]) {
    s.bar([0.8, 6.0, z], [0.45, h, z + 0.15], 0.045, CHROME, 5);
    lit.add(ball(8, 6), 0xff4a3a, [0.44, h, z + 0.15], 0.14);
  }
  return { body: s.car(), glow: lit.bare() };
}

export const stomper: CarSpec = {
  id: "stomper",
  build,
  wheels: [],
  seat: { at: SEAT, size: 0.88 },
  roof: [1.5, 6.15, 0],
  back: [-3.2, 5.2, 0],
  nose: [3.2, 3.9, 0],
  lamps: [1, -1].map((z) => ({ at: [3.22, 4.2, z * 1.18] as At, r: 0.32 })),
  pipes: [
    [-3.8, 2.8, 0.85],
    [-3.8, 2.8, -0.85],
  ],
  movers: legs,
  // Light on her feet: up between one step and the next.
  gait: ({ t, beat, going, isAir }) => ({
    up: isAir
      ? 0
      : 0.22 * going * Math.abs(Math.sin(beat * Math.PI * 2)) +
        0.05 * (1 - going) * Math.sin(t * 2),
    pitch: 0,
    roll: isAir ? 0 : 0.035 * going * Math.sin(beat * Math.PI * 2),
  }),
};
