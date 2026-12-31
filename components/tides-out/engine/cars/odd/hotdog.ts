import {
  ball,
  beam,
  bend,
  CHROME,
  crease,
  dice,
  drum,
  hoop,
  limb,
  noise,
  Sculpt,
  smooth,
  type At,
  type Tint,
} from "../../models/kit";
import { Color } from "three";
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
  loft,
  MAIN,
  pairs,
  RUBBER,
  soft,
  TRIM,
  well,
} from "./shape";

/** A hot dog, dressed, with an engine somewhere under the onions. */

const WHEELS = pairs([
  [3.15, 2.85, 1.35, 1.3],
  [-3.1, 2.85, 1.5, 1.45],
]);
const SEAT: At = [-1.1, 3.05, 0];
const WELL = { x: -1.05, rx: 1.75, rz: 1.45 };
/** The edge of the cockpit is level, whatever is under it. */
const RIM = 4.55;
const KETCHUP = 0xb80f18;

// ---------------------------------------------------------------- sausage

/** How high the middle of the sausage is: it smiles a bit. */
const lift = (x: number) => 3.95 + 0.021 * x * x;
const FAT = 1.12;
const LONG = 5.95;
const fat = (x: number) => {
  const end = Math.min(1, (LONG - Math.abs(x)) / 0.95);
  return FAT * Math.sqrt(Math.max(0, 1 - (1 - end) ** 2)) + 0.02;
};
/** Its skin, `a` round it: a quarter turn is the top. */
const skin = (x: number, a: number, out = 0): At => {
  const r = fat(x) + out;
  const slope = 0.042 * x;
  return [
    x - Math.sin(a) * r * slope,
    lift(x) + Math.sin(a) * r,
    Math.cos(a) * r,
  ];
};

// -------------------------------------------------------------------- bun

const BUN = new Hull([
  { x: -4.95, y: 3.3, up: 0.15, down: 0.2, w: 0.15 },
  { x: -4.75, y: 3.3, up: 0.72, down: 0.75, w: 0.55, q: 0.9 },
  { x: -4.1, y: 3.25, up: 1.05, down: 1.1, w: 0.86, q: 0.85 },
  { x: -2, y: 3.15, up: 1.2, down: 1.2, w: 1.0, q: 0.85 },
  { x: 0, y: 3.1, up: 1.22, down: 1.2, w: 1.04, q: 0.85 },
  { x: 2, y: 3.15, up: 1.2, down: 1.2, w: 1.0, q: 0.85 },
  { x: 4.1, y: 3.25, up: 1.05, down: 1.1, w: 0.86, q: 0.85 },
  { x: 4.75, y: 3.3, up: 0.72, down: 0.75, w: 0.55, q: 0.9 },
  { x: 4.95, y: 3.3, up: 0.15, down: 0.2, w: 0.15 },
]);
const BUN_Z = 1.5;
const [CRUST, GOLDEN, CRUMB] = [
  new Color(0xa85a1c),
  new Color(0xdc9a45),
  new Color(0xf6e3b8),
];
/** Baked: brown on top and outside, pale where it was cut. */
const BAKED: Tint = (c, x, y, z, _nx, ny) => {
  const k = smooth(-0.35, 0.75, ny + 0.5 * z);
  c.copy(GOLDEN).lerp(CRUST, 0.85 * k * (0.75 + 0.5 * noise(x, y, z)));
  c.lerp(CRUMB, Math.max(smooth(-0.15, -0.6, z), 0.8 * smooth(2.5, 2, y)));
};

function build() {
  const s = new Sculpt();
  axles(s, WHEELS);

  // The chassis: a low boat of a thing, with arches.
  const boat = new Hull([
    { x: -5.0, y: 1.95, up: 0.3, down: 0.3, w: 0.9, q: 0.5, p: 0.6 },
    { x: -4.6, y: 1.9, up: 0.5, down: 0.55, w: 1.5, q: 0.5, p: 0.6 },
    { x: -2.5, y: 1.85, up: 0.65, down: 0.8, w: 1.95, q: 0.4, p: 0.5 },
    { x: 2.5, y: 1.85, up: 0.65, down: 0.8, w: 1.95, q: 0.4, p: 0.5 },
    { x: 4.7, y: 1.9, up: 0.55, down: 0.6, w: 1.6, q: 0.5, p: 0.6 },
    { x: 5.25, y: 1.95, up: 0.35, down: 0.35, w: 1.05, q: 0.5, p: 0.6 },
  ]);
  s.add(boat.skin({ along: 10, round: 16 }), MAIN);

  // The sausage, in the first colour, and cut away where you sit.
  const isSeat = (x: number, z: number) =>
    inWell(x, z, WELL.x, WELL.rx * 0.97, WELL.rz * 0.97);
  const [cut0, cut1] = [WELL.x - WELL.rx + 0.05, WELL.x + WELL.rx - 0.05];
  const xs = Array.from({ length: 27 }, (_, i) => {
    const u = i / 13 - 1;
    // More of them at the round ends.
    return LONG * Math.sign(u) * (1 - (1 - Math.abs(u)) ** 1.35);
  })
    .filter((x) => Math.min(Math.abs(x - cut0), Math.abs(x - cut1)) > 0.22)
    .concat(cut0, cut1)
    .sort((a, b) => a - b);
  s.add(
    loft(
      xs.map((x) =>
        Array.from({ length: 18 }, (_, i) => skin(x, (i / 18) * Math.PI * 2))
      ),
      {
        isLoop: true,
        hasEnds: true,
        keep: (x, y) => y < 3 || x < cut0 || x > cut1,
      }
    ),
    MAIN
  );
  // Sliced, where you sit: it is meat all through.
  for (const x of [cut0, cut1])
    s.add(drum(fat(x), fat(x), 0.06, 18), 0xe39a80, [x, lift(x), 0], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
  for (const k of [-1, 1]) {
    // The twist at each end.
    const [x, y] = [k * (LONG - 0.03), lift(LONG)];
    s.within([x, y, 0], [0, 0, k > 0 ? 0.26 : Math.PI - 0.26], () => {
      s.add(hoop(0.13, 0.05, 9, 4), 0xeadfc4, [0.03, 0, 0], 1, [
        0,
        Math.PI / 2,
        0,
      ]);
      s.add(
        crease(
          bend(ball(8, 6), (v) => {
            const flare = 0.17 + 0.13 * v.x;
            // Crimped flat, as they are.
            v.set(v.x * 0.24, v.y * flare * 1.5, v.z * flare * 0.45);
          }),
          1.2
        ),
        MAIN,
        [0.1, 0, 0]
      );
    });
  }

  // The bun: two halves, pressed on.
  both(s, () => {
    s.within([0, 0, BUN_Z], [0, 0, 0], () => {
      s.add(
        BUN.skin({
          along: 14,
          round: 16,
          keep: (x, y, z) => y < 3.4 || !isSeat(x, z + BUN_Z),
        }),
        BAKED
      );
    });
  });
  s.add(
    bend(ball(14, 6), (v) => {
      v.y = Math.min(0.2, v.y);
    }),
    BAKED,
    [0, 2.65, 0],
    [4.5, 0.75, 1.5]
  );
  // Sesame.
  const roll = dice(5);
  for (let i = 0; i < 36; i += 1) {
    const k = i % 2 ? 1 : -1;
    const x = -4.3 + 8.6 * ((i + roll()) / 36);
    const a = 0.35 + 0.95 * roll();
    const [px, py, pz] = BUN.point(x, a);
    if (isSeat(px, pz + BUN_Z) && py > 3.8) continue;
    s.within([px, py, k * (pz + BUN_Z)], [k * (Math.PI / 2 - a), 0, 0], () =>
      s.add(
        ball(5, 3),
        0xf8ecc8,
        [0, 0.01, 0],
        [0.15, 0.055, 0.09],
        [0, roll() * 3, 0]
      )
    );
  }

  // Mustard on top, ketchup under it, each in one squeeze.
  const squeeze = (
    from: number,
    to: number,
    phase: number,
    wide: number,
    thick: number,
    paint: number,
    out: number
  ) => {
    const long = Math.abs(to - from);
    const n = Math.round(long * 8);
    s.add(
      limb(
        Array.from({ length: n + 1 }, (_, i): At => {
          const x = from + ((to - from) * i) / n;
          return skin(x, Math.PI / 2 + wide * Math.sin(x * 3.3 + phase), out);
        }),
        (u) => thick * (0.55 + 0.45 * Math.min(1, 14 * u, 14 * (1 - u))),
        Math.round(long * (thick > 0.15 ? 8 : 6)),
        6
      ),
      paint
    );
  };
  for (const [a, b] of [
    [1.15, 5.35],
    [-5.35, -3.05],
  ]) {
    squeeze(a, b, Math.PI, 0.62, 0.13, KETCHUP, 0.04);
    squeeze(a, b, 0, 0.56, 0.18, TRIM, 0.11);
  }

  // The cockpit: a tub let into it all, with a padded edge.
  const oval = (k: number, y: number): At[] =>
    Array.from({ length: 24 }, (_, i): At => {
      const a = (i / 24) * Math.PI * 2;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      return [
        WELL.x + Math.sign(c) * Math.abs(c) ** 0.8 * WELL.rx * k,
        y,
        Math.sign(d) * Math.abs(d) ** 0.8 * WELL.rz * k,
      ];
    });
  s.add(
    loft([oval(1.02, 3.2), oval(1.06, 4.2), oval(1.02, RIM)], {
      isLoop: true,
      isFlipped: true,
    }),
    TRIM
  );
  s.add(well(WELL.rx, WELL.rz, 1.5, 24), RUBBER, [WELL.x, RIM, 0]);
  s.add(
    brim(WELL.x, WELL.rx, WELL.rz, () => RIM, 0.15),
    DARK
  );
  s.add(soft(0.32, 1.3, 1.7, 0.12), 0x8a2418, [-2.35, 4.1, 0], 1, [0, 0, 0.2]);
  helm(s, SEAT, 0.95);
  // A little windscreen, bent round, in a chrome frame.
  const pane = (y: number, out: number) =>
    Array.from({ length: 11 }, (_, i): At => {
      const a = ((i / 10) * 2 - 1) * 1.15;
      return [
        0.02 + 0.72 * Math.cos(a) - out,
        y,
        Math.sin(a) * (1.22 - out * 0.4),
      ];
    });
  s.add(
    loft([pane(4.5, 0), pane(5.02, 0.24)], { angle: 1.2, isFlipped: true }),
    GLASS
  );
  s.add(loft([pane(4.5, 0.05), pane(5.02, 0.29)], { angle: 1.2 }), GLASS);
  s.add(limb(pane(5.04, 0.26), 0.06, 14, 5), CHROME);
  // A hoop behind your head.
  s.add(
    limb(
      [
        [-2.95, 4.0, 1.05],
        [-2.85, 5.6, 1.05],
        [-2.8, 6.65, 0.75],
        [-2.8, 6.85, 0],
        [-2.8, 6.65, -0.75],
        [-2.85, 5.6, -1.05],
        [-2.95, 4.0, -1.05],
      ],
      0.13,
      16,
      6
    ),
    CHROME
  );
  for (const z of [-0.8, 0.8])
    s.add(
      limb(
        [
          [-2.85, 5.9, z * 1.2],
          [-4.2, 4.95, z * 0.6],
        ],
        0.09,
        1,
        6
      ),
      CHROME
    );

  both(s, () => {
    for (const w of WHEELS) {
      if (w.z < 0) continue;
      s.within([w.x, w.r, 0], [0, 0, 0], () => {
        const span = w.isFront
          ? { from: 0.15, to: 2.85 }
          : { from: 0.3, to: 2.95 };
        s.add(
          arch(w.r + 0.3, { z0: 1.5, z1: 3.68, ...span, lip: 0.36, n: 10 }),
          MAIN
        );
        s.add(bead(w.r - 0.04, 3.66, { ...span, n: 10 }), TRIM);
      });
    }
    // Running boards, with a chrome strip.
    s.add(soft(3.3, 0.2, 1.1, 0.08, 1), DARK, [0.05, 1.3, 2.35]);
    s.add(beam(3.2, 0.1, 0.1), CHROME, [0.05, 1.32, 2.94]);
    s.add(
      limb(
        [
          [5.0, 1.85, 1.55],
          [4.7, 1.9, 2.0],
        ],
        0.14,
        1,
        6
      ),
      DARK
    );
    // Lamps, big and round, set in the arches.
    s.add(
      crease(
        bend(ball(12, 7), (v) => {
          v.x = Math.min(0.3, v.x);
        }),
        0.6
      ),
      CHROME,
      [4.72, 2.15, 2.3],
      0.52
    );
    s.add(soft(0.2, 0.34, 1.0, 0.07, 1), DARK, [-4.86, 2.05, 2.75]);
    s.add(soft(0.12, 0.2, 0.84, 0.05, 1), 0xe0281e, [-4.96, 2.05, 2.75]);
    // Pipes, three a side.
    for (let i = 0; i < 3; i += 1)
      s.add(
        limb(
          [
            [1.4 - i * 0.55, 2.3, 1.85],
            [1.1 - i * 0.55, 2.1, 2.3],
            [0.5 - i * 0.55, 1.62, 2.5],
            [-1.2, 1.56 + 0.02 * i, 2.35 + 0.18 * i],
          ],
          0.13,
          5,
          6
        ),
        CHROME
      );
    s.add(drum(0.24, 0.2, 0.75, 10), CHROME, [-5.1, 1.45, 0.75], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
    s.add(drum(0.16, 0.16, 0.04, 8), 0x0c0c0e, [-5.48, 1.45, 0.75], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
  });
  // Bumpers and a grille.
  s.add(soft(0.24, 0.62, 1.5, 0.12), DARK, [5.2, 1.98, 0]);
  for (let i = 0; i < 7; i += 1)
    s.add(beam(0.14, 0.52, 0.08), CHROME, [5.33, 1.98, -0.6 + i * 0.2]);
  for (const [x, w] of [
    [5.5, 2.6],
    [-5.3, 2.5],
  ]) {
    const k = Math.sign(x);
    s.add(
      limb(
        [
          [x - k * 0.55, 1.25, w],
          [x - k * 0.06, 1.25, w * 0.72],
          [x, 1.25, 0],
          [x - k * 0.06, 1.25, -w * 0.72],
          [x - k * 0.55, 1.25, -w],
        ],
        0.17,
        12,
        7
      ),
      CHROME
    );
    for (const z of [-0.9, 0.9])
      s.strut([x - k * 0.9, 1.4, z], [x - k * 0.05, 1.25, z], 0.18, 0.18, DARK);
  }
  return finish(s);
}

export const hotdog: CarSpec = {
  id: "hotdog",
  build,
  wheels: WHEELS,
  seat: { at: SEAT, size: 0.95 },
  roof: [-2.4, 6.95, 0],
  back: [-4.1, 5.2, 0],
  nose: [5.6, 1.5, 0],
  lamps: [
    { at: [4.82, 2.15, 2.3], r: 0.4 },
    { at: [4.82, 2.15, -2.3], r: 0.4 },
  ],
  pipes: [
    [-5.55, 1.45, 0.75],
    [-5.55, 1.45, -0.75],
  ],
};
