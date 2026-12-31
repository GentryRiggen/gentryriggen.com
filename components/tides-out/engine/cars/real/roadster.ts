import { hoop, type At } from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { CHROME, chip, MAIN, rbox, TRIM, type Corner } from "../road/kit";
import { BLACK, Coach, LIGHT, oblong } from "./coach";
import {
  dash,
  lens,
  mirror,
  numberPlate,
  ring,
  seat,
  tip,
  tub,
  tube,
} from "./fittings";
import { fill, type Face } from "./skin";

/** Late fifties, open to the sky: long wings that dip at the door, round
 *  lamps, an oval mouth and leather seats. */

const [F, R] = [3.6, -3.3];
const SEAT: At = [-1.12, 1.3, -1.02];
const LEATHER = 0x9c5a2e;
/** The cockpit's hole. */
const [H0, H1] = [0.55, -2.25];

function build(): CarModel {
  const c = new Coach({
    nose: 5.9,
    tail: -6.0,
    axles: [F, R],
    arch: [1.22, 1.14],
    half: [
      [5.9, 1.75],
      [5.5, 2.25],
      [4.6, 2.66],
      [3.4, 2.8],
      [1, 2.7],
      [-0.8, 2.66],
      [-3, 2.84],
      [-4.8, 2.5],
      [-5.6, 2.0],
      [-6, 1.55],
    ],
    sill: [
      [5.9, 1.2],
      [4.9, 0.9],
      [0, 0.82],
      [-4.6, 1.0],
      [-6, 1.5],
    ],
    belt: [
      [5.9, 2.1],
      [5.2, 2.6],
      [4.2, 2.82],
      [2.6, 2.74],
      [0.4, 2.52],
      [-1.4, 2.5],
      [-2.9, 2.84],
      [-4.4, 2.66],
      [-5.5, 2.2],
      [-6, 1.9],
    ],
    deck: [
      [5.9, 2.2],
      [5, 2.66],
      [3.4, 2.94],
      [0.6, 3.0],
      [-2.75, 2.96],
      [-4.4, 2.78],
      [-5.6, 2.3],
      [-6, 2.0],
    ],
    side: [
      [0, 0.3],
      [0.14, 0.12],
      [0.35, 0.02],
      [0.6, 0],
      [0.82, 0.08],
      [1, 0.34],
    ],
    crown: 2.6,
    prow: [
      [1.1, -0.1],
      [1.6, 0.14],
      [2.2, 0],
    ],
    stern: [
      [1.4, -0.05],
      [1.75, 0.1],
      [2.1, 0],
    ],
    bow: [0.5, 0.4],
    flare: [0.06, 0.08, 0.7],
    // The wings stand a little proud of the lid.
    hump: (x, t) => (x > 1 ? -0.07 * Math.exp(-(((t - 0.62) / 0.12) ** 2)) : 0),
    across: [0.95, 0.84, 0.64, 0.5, 0.25],
    ribs: [H1, H0],
  });
  c.open(H1, H0);
  c.shell();
  nose(c);
  flanks(c);
  screen(c);
  tail(c);
  inside(c);
  return c.done();
}

function nose(c: Coach): void {
  const { s } = c;
  // An oval mouth with thin bright bars and a bright lip.
  const mouth: Corner[] = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return [Math.cos(a) * 1.2, 1.78 + Math.sin(a) * 0.36];
  });
  c.panel("front", mouth, BLACK, { lift: 0.02 });
  for (let i = -4; i <= 4; i += 1) {
    const h = 0.34 * Math.sqrt(1 - (i / 5.3) ** 2);
    c.panel("front", oblong(i * 0.235, 1.78, 0.05, h * 2, 0), CHROME, {
      lift: 0.06,
    });
  }
  c.line(
    "front",
    mouth.map(([a, b]) => [a, b] as const),
    {
      wide: 0.12,
      paint: 0xd4dde2,
      isLoop: true,
      lift: 0.07,
    }
  );
  c.both((z) => {
    // Lamps at the ends of the wings, in deep bright rings.
    s.add(ring(0.42, 0.2), CHROME, [5.36, 2.32, z * 1.98], 1, [
      0,
      0,
      -Math.PI / 2,
    ]);
    c.head.add(lens(0.34, 0.16), 0xfff6dc, [5.42, 2.32, z * 1.98]);
    s.add(ring(0.15, 0.08), CHROME, [5.72, 1.72, z * 1.86], 1, [
      0,
      0,
      -Math.PI / 2,
    ]);
    c.tail.add(lens(0.12, 0.08), LIGHT.amber, [5.74, 1.72, z * 1.86]);
    // Two little bumpers with an upright each.
    s.add(
      tube(
        [
          [5.15, 1.28, z * 2.62],
          [5.85, 1.28, z * 2.2],
          [6.32, 1.28, z * 1.2],
          [6.42, 1.28, z * 0.75],
        ],
        0.1,
        9,
        6
      ),
      CHROME
    );
    s.add(rbox(0.2, 0.62, 0.18, 0.08), CHROME, [6.44, 1.34, z * 1.0]);
  });
  numberPlate(s, [6.42, 1.2, 0], 1, 0, 1);
  // The bonnet: its own shut lines, a bright spine, and louvres.
  for (const z of [1, -1])
    c.line(
      "top",
      [
        [5.3, 0.9 * z],
        [4.6, 1.3 * z],
        [1.1, 1.5 * z],
      ],
      { lift: 0.03 }
    );
  c.line("top", [
    [1.1, -1.5],
    [1.12, 0],
    [1.1, 1.5],
  ]);
  c.line(
    "top",
    [
      [5.4, 0],
      [1.2, 0],
    ],
    { wide: 0.07, paint: 0xd4dde2, lift: 0.035 }
  );
  for (let i = 0; i < 6; i += 1)
    c.panel("top", oblong(3.9 - i * 0.26, 0.85, 0.1, 0.62, 0.03), BLACK, {
      isBoth: true,
      lift: 0.03,
    });
}

function flanks(c: Coach): void {
  c.shut("side", [
    [0.95, 1.05, 0.2],
    [0.95, 2.5],
    [-1.55, 2.48],
    [-1.75, 1.6, 0.4],
    [-1.4, 1.05, 0.2],
  ]);
  // A vent behind the front wheel, and a bright spear out of it.
  c.panel(
    "side",
    [
      [2.15, 1.45, 0.06],
      [2.2, 2.1, 0.06],
      [1.35, 2.05, 0.1],
      [1.35, 1.5, 0.1],
    ],
    BLACK,
    { lift: 0.02 }
  );
  for (const y of [1.62, 1.78, 1.94])
    c.panel("side", oblong(1.78, y, 0.78, 0.05, 0), CHROME, { lift: 0.06 });
  c.line(
    "side",
    [
      [1.3, 1.78],
      [-1.9, 1.76],
    ],
    { wide: 0.07, paint: 0xd4dde2, lift: 0.035 }
  );
  c.panel("side", oblong(-1.15, 2.14, 0.42, 0.1, 0.04), CHROME, { lift: 0.08 });
  c.line(
    "side",
    [
      [2.2, 0.98],
      [-1.95, 0.98],
    ],
    { wide: 0.1, paint: 0xd4dde2, lift: 0.03 }
  );
  mirror(c.s, [0.95, 2.86, 2.36], CHROME, 0.72);
}

/** A low curved windscreen in a thin bright frame. */
function screen(c: Coach): void {
  const { s } = c;
  const wide = 2.12;
  const face: Face = {
    out: [1, 0.4, 0],
    on: (z, u) => {
      const k = (z / wide) ** 2;
      return [1.02 - 0.42 * k - u * 0.5, 2.9 - 0.28 * k + u * 0.86, z];
    },
  };
  const pane: Corner[] = [
    [-wide, 0],
    [wide, 0],
    [wide * 0.93, 1, 0.12],
    [-wide * 0.93, 1, 0.12],
  ];
  const step = { da: 0.4, db: 1 };
  c.pour(fill(face, pane, step));
  c.pour(fill(face, pane, { ...step, isBack: true }));
  const edge = (to: number, u: number) =>
    Array.from({ length: 9 }, (_, i) => face.on((i / 4 - 1) * to, u));
  s.add(tube(edge(wide * 0.93, 1), 0.055, 14, 6), CHROME);
  s.add(tube(edge(wide, 0), 0.07, 14, 6), CHROME);
  c.both((z) =>
    s.bar(face.on(z * wide, 0), face.on(z * wide * 0.93, 1), 0.06, CHROME, 6)
  );
  s.add(rbox(0.05, 0.16, 0.5, 0.02), CHROME, [0.5, 3.62, 0]);
  for (const z of [-1.1, 0.35])
    s.bar(face.on(z, 0.05), face.on(z + 0.85, 0.12), 0.03, BLACK, 4);
}

function tail(c: Coach): void {
  const { s } = c;
  c.shut("top", [
    [-3.75, -1.55, 0.3],
    [-3.75, 1.55, 0.3],
    [-5.45, 1.1, 0.4],
    [-5.45, -1.1, 0.4],
  ]);
  c.both((z) => {
    s.add(ring(0.24, 0.16), CHROME, [-5.55, 2.0, z * 1.74], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
    for (const [to, paint, r] of [
      [c.tail, LIGHT.tail, 0.19],
      [c.brake, LIGHT.brake, 0.2],
    ] as const)
      to.add(lens(r, 0.14), paint, [-5.62, 2.0, z * 1.74], 1, [0, Math.PI, 0]);
    s.add(
      tube(
        [
          [-5.1, 1.42, z * 2.46],
          [-5.8, 1.42, z * 1.95],
          [-6.3, 1.42, z * 1.1],
          [-6.44, 1.42, z * 0.72],
        ],
        0.1,
        9,
        6
      ),
      CHROME
    );
    s.add(rbox(0.2, 0.6, 0.18, 0.08), CHROME, [-6.42, 1.5, z * 0.95]);
    tip(s, [-5.75, 0.98, z * 1.25], 0.14);
  });
  numberPlate(s, [-6.4, 1.72, 0], -1, 0.1, 1);
  s.add(chip(0.12, 0.08, 0.4), CHROME, [-5.75, 2.3, 0]);
  // The fuel cap, on one wing.
  c.panel("top", oblong(-3.9, 1.95, 0.34, 0.34, 0.16), CHROME, { lift: 0.08 });
}

function inside(c: Coach): void {
  const { s } = c;
  tub(s, H1, H0, 2.12, 0.95, 2.6, LEATHER, 0x3a2a20);
  dash(s, 0.3, 2.62, 2.05, SEAT, 0.66, 0x5a3420);
  // The wooden wheel's rim.
  s.within([SEAT[0] + 1.07, SEAT[1] + 0.957, SEAT[2]], [0, 0, 0.42], () =>
    s.add(hoop(0.42, 0.065, 18, 5), 0x7a4522, [0, 0, 0], 1, [0, Math.PI / 2, 0])
  );
  for (const z of [SEAT[2], -SEAT[2]])
    seat(s, [SEAT[0] - 0.24, 1.42, z], LEATHER, 0.86, 0x7d4422);
  // Padded edges all round the cockpit, and the folded hood behind it.
  c.both((z) =>
    s.add(
      tube(
        [
          [0.65, 2.76, z * 2.24],
          [-0.8, 2.66, z * 2.24],
          [-1.85, 2.76, z * 2.26],
          [-2.3, 2.95, z * 1.9],
        ],
        0.12,
        10,
        6
      ),
      LEATHER
    )
  );
  s.add(rbox(0.85, 0.4, 3.9, 0.18), TRIM, [-2.5, 3.04, 0], 1, [0, 0, 0.06]);
  s.add(rbox(0.6, 0.26, 3.6, 0.12), TRIM, [-2.45, 3.24, 0], 1, [0, 0, 0.06]);
  s.add(chip(0.1, 0.05, 3.5), MAIN, [-2.98, 3.08, 0]);
}

export const ROADSTER: CarSpec = {
  id: "roadster",
  isReal: true,
  build,
  wheels: [
    { x: F, z: 2.3, r: 1.12, w: 0.72, isFront: true },
    { x: F, z: -2.3, r: 1.12, w: 0.72, isFront: true },
    { x: R, z: 2.34, r: 1.12, w: 0.72, isFront: false },
    { x: R, z: -2.34, r: 1.12, w: 0.72, isFront: false },
  ],
  seat: { at: SEAT, size: 0.66 },
  roof: [-3.4, 3.2, 0],
  back: [-4.9, 2.7, 0],
  nose: [6.45, 1.3, 0],
  lamps: [],
  pipes: [
    [-6.0, 0.98, 1.25],
    [-6.0, 0.98, -1.25],
  ],
};
