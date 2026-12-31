import {
  ball,
  dice,
  drum,
  hoop,
  lathe,
  limb,
  metal,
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
  helm,
  MAIN,
  rbox,
  star,
  TRIM,
  type Corner,
} from "../road/kit";
import { loop } from "../earned/shape";
import { Form } from "../wild/shape";

/** The one at the back of the dodgems with the sheet over it. The man said
 *  not to plug it in. */

const COPPER = metal(0xc4622a, 0.1);
const RUBBER = 0x1b1c20;
const RED = 0x8f1a2c;

/** Her outline from above, x and z. */
const PLAN = (k: number): [number, number][] =>
  loop(
    [
      [4.7, 0],
      [4.1, 2.1],
      [2.2, 3.0],
      [-1.0, 3.1],
      [-3.6, 2.85],
      [-4.55, 1.5],
      [-4.65, 0],
      [-4.55, -1.5],
      [-3.6, -2.85],
      [-1.0, -3.1],
      [2.2, -3.0],
      [4.1, -2.1],
    ],
    64
  ).map(([x, z]) => [x * k, z * k]);
const round = (k: number, y: number): At[] =>
  PLAN(k).map(([x, z]): At => [x, y, z]);

const BODY = new Form([
  [-4.35, 2.2, 0.35, 1.6, 0.45],
  [-3.9, 2.35, 0.85, 2.35, 0.45],
  [-2.6, 2.45, 1.15, 2.8, 0.5],
  [-0.5, 2.35, 1.0, 2.9, 0.5],
  [1.4, 2.45, 1.25, 2.75, 0.55],
  [2.8, 2.35, 1.2, 2.45, 0.65],
  [3.9, 2.1, 0.85, 1.85, 0.7],
  [4.45, 1.95, 0.35, 1.05, 0.7],
]);

const SEAT: At = [-0.95, 2.75, 0];
/** The top of the pole, and of each coil. */
const TOP: At = [-4.75, 9.0, 0];
const POLE: readonly At[] = [
  [-3.95, 3.1, 0],
  [-4.05, 5.5, 0],
  [-4.4, 7.6, 0],
  TOP,
];
const KNOB = (z: number): At => [-3.33, 7.1, z * 2.24];

function bolt(points: readonly (readonly [number, number])[]): Corner[] {
  return points.map(([x, y]) => [x, y] as const);
}
const FLASH = bolt([
  [-1.5, -0.15],
  [0.2, 0.7],
  [-0.05, 0.16],
  [1.6, 0.34],
  [-0.25, -0.66],
  [0.05, -0.16],
]);

function build(): CarModel {
  const s = new CarSculpt();
  const lit = new CarSculpt();
  // The rubber all round her, and the bright strip along it.
  s.add(limb(round(1.02, 1.35), 0.62, 56, 9, true), RUBBER);
  s.add(limb(round(1.155, 1.4), 0.12, 56, 4, true), TRIM);
  s.add(limb(round(0.93, 0.72), 0.24, 40, 5, true), DARK);
  s.add(BODY.skin(-4.35, 4.45, 16, 32, 0.9), MAIN);
  s.add(limb(round(0.945, 2.02), 0.1, 56, 4, true), CHROME);

  // Bulbs all the way round: every other one is lit by itself.
  // (The rest are the movers below, taking turns.)

  // A lightning flash down each side, and a lid of a bonnet with a star on.
  s.both((z) => {
    s.within([-0.55, 2.72, z * 2.86], [z * -0.12, 0, 0.06], () =>
      s.add(cut(FLASH, 0.16, 0.05), TRIM, [0, 0, 0], [1.55, 1.05, z])
    );
    // Fins, as on a car from the fifties.
    s.add(
      cut(
        [
          [1.9, 0],
          [-1.7, 0],
          [-2.0, 1.6, 0.15],
          [-1.35, 1.35, 0.4],
        ],
        0.42,
        0.14
      ),
      MAIN,
      [-2.75, 3.05, z * 2.2],
      1,
      [z * 0.22, 0, 0]
    );
    s.add(
      limb(
        [
          [-1.0, 3.35, z * 2.42],
          [-2.8, 4.0, z * 2.52],
          [-4.55, 4.72, z * 2.62],
        ],
        [0.06, 0.12],
        8,
        6
      ),
      TRIM
    );
    // Tail lamps like little rockets.
    lit.add(
      lathe(
        [
          [0.26, 0],
          [0.24, 0.25],
          [0, 0.75],
        ],
        12,
        0.9
      ),
      0xff2a2a,
      [-4.3, 3.35, z * 2.24],
      1,
      [0, 0, Math.PI / 2]
    );
    s.add(hoop(0.27, 0.08, 14, 5), CHROME, [-4.3, 3.35, z * 2.24], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
    bezel(s, [3.75, 3.2, z * 1.3], 0.52, 0.85);
  });
  // Up the middle of her nose: a chrome blade, a grin of a grille.
  s.add(
    limb(
      [
        [4.62, 2.25, 0],
        [4.0, 3.12, 0],
        [2.8, 3.72, 0],
        [1.5, 3.85, 0],
      ],
      [0.2, 0.08],
      12,
      7
    ),
    CHROME
  );
  s.within([2.35, 3.72, 0], [0, 0, -0.16], () =>
    s.add(star(0.75, 0.2), TRIM, [0, 0.02, 0], 1, [
      -Math.PI / 2,
      0,
      -Math.PI / 2,
    ])
  );
  for (let i = 0; i < 7; i += 1) {
    const z = (i - 3) * 0.46;
    s.add(
      chip(0.2, 0.62 - 0.05 * Math.abs(i - 3), 0.2),
      CHROME,
      [4.52 - 0.055 * (i - 3) ** 2, 2.35, z],
      1,
      [0, 0, 0.35]
    );
  }

  // The tub: a buttoned bench, and a wheel.
  s.add(BODY.oval(-0.85, 1.95, 1.95, 0.03), RUBBER);
  s.add(limb(BODY.rim(-0.85, 2.0, 2.0, 0.08, 26), 0.2, 34, 7, true), CHROME);
  s.within([-2.3, 3.55, 0], [0, 0, 0.24], () => {
    for (let i = 0; i < 6; i += 1)
      s.add(rbox(0.5, 1.75, 0.6, 0.24), RED, [0, 0.35, (i - 2.5) * 0.58]);
    s.add(
      limb(
        [
          [-0.05, 1.1, -1.75],
          [-0.05, 1.36, -0.9],
          [-0.05, 1.4, 0],
          [-0.05, 1.36, 0.9],
          [-0.05, 1.1, 1.75],
        ],
        0.12,
        14,
        6
      ),
      CHROME
    );
  });
  helm(s, SEAT, 1, RUBBER, 0.9);

  // The pole, up to where the ceiling would be, with a brush on the end.
  s.add(limb(POLE, [0.17, 0.09], 12, 8), CHROME);
  s.add(drum(0.36, 0.42, 0.4, 14), DARK, [-4.0, 3.05, 0]);
  s.within(TOP, [0, 0, 0.1], () => {
    s.add(rbox(1.3, 0.14, 0.62, 0.06), COPPER, [0, 0.08, 0]);
    s.add(drum(0.2, 0.28, 0.34, 10), DARK, [0, -0.15, 0]);
  });
  // What somebody has added since: a coil each side, a doughnut on each.
  s.both((z) =>
    s.within([-3.05, 3.05, z * 1.72], [z * 0.13, 0, 0.07], () => {
      s.add(
        lathe(
          [
            [0.74, 0],
            [0.78, 0.22],
            [0.58, 0.4],
            [0.54, 0.8],
            [0.3, 0.92],
          ],
          16,
          0.6
        ),
        CHROME
      );
      // Copper wire, wound round and round.
      s.add(
        lathe(
          Array.from(
            { length: 25 },
            (_, i) => [i % 2 ? 0.45 : 0.36, 0.95 + i * 0.105] as const
          ),
          14,
          1.4
        ),
        COPPER
      );
      for (const y of [0.92, 3.5])
        s.add(drum(0.54, 0.54, 0.13, 14), DARK, [0, y, 0]);
      s.add(hoop(0.62, 0.29, 20, 9), CHROME, [0, 3.86, 0], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
      s.add(ball(12, 8), CHROME, [0, 4.0, 0], [0.42, 0.34, 0.42]);
    })
  );
  lit.add(chip(0.05, 0.4, 0.7), 0x3cf0b0, [1.02, 3.86, 0], 1, [0, 0, -0.3]);
  s.add(rbox(0.5, 0.62, 1.4, 0.18), DARK, [1.32, 3.86, 0], 1, [0, 0, -0.3]);
  return { body: s.car(), glow: lit.bare() };
}

// ------------------------------------------------------------------ lights

const BULBS = 36;
/** Every third bulb round the edge, one lot of three. */
const chase = (k: 0 | 1 | 2): Mover => ({
  name: `bulbs${k}`,
  at: [0, 0, 0],
  build: () => {
    const lit = new CarSculpt();
    const at = PLAN(0.985);
    for (let i = k; i < BULBS; i += 3) {
      const [x, z] = at[Math.floor((i * at.length) / BULBS)];
      lit.add(ball(7, 5), [0xffd65a, 0xff5a8a, 0x5ae0ff][k], [x, 2.2, z], 0.19);
    }
    return { glow: lit.bare() };
  },
  move: (o, { t, going }) => {
    // Round and round, faster as she does.
    const on = Math.floor(t * (3 + 6 * going)) % 3 === k;
    o.scale.set(on ? 1.012 : 0.985, 1, on ? 1.012 : 0.985);
  },
});

/** A jagged line of light between two places, bowed `up` in the middle. */
function arc(
  lit: CarSculpt,
  from: At,
  to: At,
  seed: number,
  up = 0.5,
  r = 0.1
): void {
  const roll = dice(seed);
  const n = 7;
  const points = Array.from({ length: n + 1 }, (_, i): At => {
    const u = i / n;
    const bow = Math.sin(Math.PI * u);
    const off = i === 0 || i === n ? 0 : 0.42;
    return [0, 1, 2].map(
      (k) =>
        from[k] * (1 - u) +
        to[k] * u +
        off * (roll() * 2 - 1) +
        (k === 1 ? up * bow : 0)
    ) as At;
  });
  for (let i = 0; i < n; i += 1) {
    lit.bar(points[i], points[i + 1], r, 0xb9f1ff, 4);
    lit.add(ball(4, 3), 0xffffff, points[i + 1], r * 1.35);
  }
}
/** Four goes at it, never the same twice running. */
const sparks: Mover[] = [0, 1, 2, 3].map((k) => ({
  name: `spark${k}`,
  at: KNOB(0),
  build: () => {
    const lit = new CarSculpt();
    const z = k % 2 ? 1 : -1;
    lit.within(KNOB(0).map((v) => -v) as At, [0, 0, 0], () => {
      // From coil to coil, behind his head; and up to the brush.
      if (k < 3) arc(lit, KNOB(1), KNOB(-1), 11 + k, 0.35 + k * 0.3);
      if (k !== 1) arc(lit, KNOB(z), TOP, 31 + k, 0.1, 0.075);
      if (k > 1)
        arc(lit, KNOB(-z), [-3.0 + k * 0.3, 8.6, -z * 3.4], 51 + k, 0.2, 0.06);
    });
    return { glow: lit.bare() };
  },
  move: (o, { t, going, isOn, isAir }) => {
    // Now and then as she stands; crackling when she's going.
    const beat = Math.floor(t * 17);
    const luck = Math.abs(Math.sin(beat * 12.9898) * 43758.5453) % 1;
    const often = isOn || isAir ? 1 : 0.38 + 0.4 * going;
    const is = luck < often && Math.floor((luck * 97) % 4) === k;
    o.scale.setScalar(is ? 1 : 0);
  },
}));

export const dodgem: CarSpec = {
  id: "dodgem",
  build,
  wheels: [],
  seat: { at: SEAT, size: 1 },
  roof: [1.9, 3.75, 0],
  back: [-3.3, 3.5, 0],
  nose: [4.6, 2.0, 0],
  lamps: [1, -1].map((z) => ({ at: [3.78, 3.2, z * 1.3] as At, r: 0.46 })),
  pipes: [
    [-4.6, 2.3, 1.2],
    [-4.6, 2.3, -1.2],
  ],
  movers: [chase(0), chase(1), chase(2), ...sparks],
  // Flat on the floor, humming.
  gait: ({ t, going }) => ({
    up: 0.03 * Math.sin(t * 40) * (1 - going),
    pitch: 0,
    roll: 0,
  }),
};
