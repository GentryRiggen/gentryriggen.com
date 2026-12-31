import { CatmullRomCurve3, Vector3 } from "three";
import {
  ball,
  block,
  CHROME,
  drum,
  fbm,
  GOLD,
  hoop,
  IRON,
  lathe,
  limb,
  patchy,
  Sculpt,
  sheet,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { rbox } from "../road/kit";
import { BACKWARDS, both, bowl, CarSculpt, guard, plate } from "./shape";

/** Six strings, four wheels, one volume: up. */

type Line = readonly (readonly [number, number])[];
/** Lying flat: what `plate` draws in x, y goes to x, -z. */
const FLAT: At = [-Math.PI / 2, 0, 0];
const LOW = 2.72;
const TOP = 3.62;
/** The body from above, long horn on the left. */
const BODY: Line = [
  [-4.75, 0.1],
  [-4.55, -1.55],
  [-3.6, -2.52],
  [-2.4, -2.36],
  [-1.25, -1.86],
  [-0.3, -2],
  [0.75, -2.34],
  [1.4, -2.16],
  [1.12, -1.55],
  [0.5, -1.02],
  [0.42, 0],
  [0.6, 1.08],
  [1.3, 1.52],
  [2.15, 2.02],
  [1.75, 2.46],
  [0.6, 2.38],
  [-0.6, 2.02],
  [-1.45, 1.95],
  [-2.6, 2.46],
  [-3.75, 2.66],
  [-4.6, 1.7],
];
/** The plate the works are screwed to. */
const GUARD: Line = [
  [-2.75, -0.6],
  [-2.6, -1.8],
  [-1.5, -1.62],
  [-0.4, -1.7],
  [0.5, -1.98],
  [0.88, -1.86],
  [0.35, -1.1],
  [0.2, -0.5],
  [0.2, 0.55],
  [0.55, 1.35],
  [0.3, 1.75],
  [-0.7, 1.45],
  [-1.6, 1.1],
  [-2.05, 0.7],
];
const HEADSTOCK: Line = [
  [0, -0.36],
  [0.35, -0.42],
  [0.62, -0.72],
  [1.55, -0.78],
  [1.98, -0.5],
  [1.86, -0.08],
  [1.55, 0.06],
  [1.2, 0.42],
  [0.45, 0.4],
  [0, 0.36],
];
const WHEELS = [
  { x: 3.2, z: 2.65, r: 1.2, w: 1, isFront: true },
  { x: -3.05, z: 3.35, r: 1.5, w: 1.25, isFront: false },
];
const NUT = 4.72;
const STRINGS = [-0.3, -0.18, -0.06, 0.06, 0.18, 0.3];

/** A smooth line through all of them. */
const smoothly = (line: Line, n: number): [number, number][] =>
  new CatmullRomCurve3(
    line.map(([x, y]) => new Vector3(x, y, 0)),
    true
  )
    .getPoints(n)
    .slice(0, n)
    .map((p) => [p.x, p.y]);
const rod = (a: At, b: At, r: number, sides = 6) =>
  limb([a, b], r, 1, sides, false, 0.9);

function build(): CarModel {
  const s = new CarSculpt();
  const glow = new Sculpt();
  const shape = smoothly(BODY, 46);

  // The body, its edge bound in the second colour, and the pickguard.
  s.coat(
    plate(shape, TOP - LOW, 0.2, [], 2),
    "main",
    [0, (TOP + LOW) / 2, 0],
    1,
    FLAT
  );
  for (const y of [TOP - 0.17, LOW + 0.17])
    s.coat(
      limb(
        shape.map(([x, y0]): At => [x, y, -y0]),
        0.09,
        46,
        3,
        true
      ),
      "trim"
    );
  s.coat(
    plate(smoothly(GUARD, 30), 0.1, 0.03, [], 1),
    "trim",
    [0, TOP + 0.04, 0],
    1,
    FLAT
  );
  const DECK = TOP + 0.09;
  for (const [x, y] of GUARD.filter((_, i) => i % 2 === 0))
    s.add(
      ball(5, 3),
      CHROME,
      [x * 0.93 - 0.05, DECK, -y * 0.9],
      [0.07, 0.04, 0.07]
    );

  // The neck: maple behind, rosewood in front, a fret for every note.
  const wide = (x: number) => 0.52 - 0.022 * x;
  const MAPLE = (hex: number) => patchy(hex, 0xb87a34, 1.6, 0.3);
  const NECK = 3.62;
  s.add(
    sheet(
      (u, v) => {
        const x = -0.4 + (NUT + 0.5) * u;
        const a = Math.PI + Math.PI * v;
        return [x, NECK + Math.sin(a) * 0.46, Math.cos(a) * wide(x)];
      },
      6,
      8,
      { thick: 0, angle: 1 }
    ),
    MAPLE(0xe0a656)
  );
  s.add(
    sheet(
      (u, v) => {
        const x = -0.4 + (NUT + 0.4) * u;
        const k = 1 - 2 * v;
        return [x, NECK + 0.2 - 0.05 * k * k, k * wide(x)];
      },
      4,
      4,
      { thick: 0.24, angle: 0.8 }
    ),
    patchy(0x3a2014, 0x50301e, 0.7)
  );
  s.add(
    ball(9, 6),
    MAPLE(0xe0a656),
    [NUT + 0.02, NECK - 0.05, 0],
    [0.42, 0.42, 0.42]
  );
  const FACE = NECK + 0.2;
  // Frets get closer together, as they do.
  const fret = (i: number) => NUT - (NUT + 3) * (1 - 2 ** (-i / 12));
  for (let i = 1; fret(i) > -0.3; i += 1) {
    const x = fret(i);
    s.add(
      rod([x, FACE - 0.02, -wide(x)], [x, FACE - 0.02, wide(x)], 0.035, 4),
      CHROME
    );
    if (![3, 5, 7, 9, 12, 15].includes(i)) continue;
    const mid = (x + fret(i - 1)) / 2;
    for (const z of i === 12 ? [-0.24, 0.24] : [0])
      s.add(drum(0.12, 0.12, 0.04, 10), 0xf4efe0, [mid, FACE, z]);
  }
  s.add(block(0.1, 0.2, 0.84), 0xf4efe0, [NUT + 0.02, FACE, 0]);

  // The headstock, tipped back, six in a row.
  s.within([NUT, FACE - 0.2, 0], [0, 0, -0.16], () => {
    s.coat(
      plate(smoothly(HEADSTOCK, 26), 0.34, 0.08, [], 1),
      "main",
      [0, 0, 0],
      1,
      FLAT
    );
    s.add(
      plate(
        smoothly(
          HEADSTOCK.map(([x, y]) => [x * 0.84 + 0.12, y * 0.78] as const),
          20
        ),
        0.36,
        0.03,
        [],
        1
      ),
      MAPLE(0xe8b060),
      [0, 0.02, 0],
      1,
      FLAT
    );
    for (let i = 0; i < 6; i += 1) {
      const x = 0.42 + i * 0.25;
      const z = -0.22 + i * 0.1;
      s.add(drum(0.075, 0.06, 0.3, 8), CHROME, [x, 0.3, z]);
      s.add(
        rod([x + 0.02, -0.02, 0.4], [x + 0.02, -0.02, 1.02], 0.045, 5),
        CHROME
      );
      s.add(ball(7, 4), CHROME, [x + 0.02, -0.02, 1.08], [0.1, 0.17, 0.12]);
      s.add(
        rod([-0.02, 0.24, STRINGS[i]], [x, 0.34, z - 0.04], 0.022, 3),
        0xd8dde0
      );
    }
  });

  // Pickups, the bridge, and what is stretched between here and the nut.
  for (const [x, lean] of [
    [-0.72, 0],
    [-1.42, 0],
    [-2.02, 0.12],
  ])
    s.within([x, DECK + 0.08, 0], [0, lean, 0], () => {
      s.add(block(0.42, 0.22, 1.3, 0.3), 0x1c1e22);
      for (const z of STRINGS)
        s.add(ball(5, 2), CHROME, [0, 0.12, z * 1.25], 0.055);
    });
  s.within([-2.6, DECK, 0], [0, 0, 0], () => {
    s.add(block(0.5, 0.16, 1.4), CHROME, [0, 0.06, 0]);
    for (const z of STRINGS)
      s.add(block(0.4, 0.14, 0.11), GOLD, [0.02, 0.2, z * 1.2]);
    // The whammy bar.
    s.add(
      limb(
        [
          [0.1, 0.1, 0.62],
          [0.12, 0.62, 0.78],
          [0.45, 0.85, 1.05],
          [1.35, 0.82, 1.3],
        ],
        0.06,
        9,
        6
      ),
      CHROME
    );
    s.add(
      ball(8, 5),
      0xf4efe0,
      [1.42, 0.82, 1.32],
      [0.2, 0.1, 0.1],
      [0, -0.28, 0]
    );
  });
  STRINGS.forEach((z, i) =>
    s.add(
      rod(
        [-2.55, DECK + 0.29, z * 1.2],
        [NUT + 0.02, FACE + 0.12, z],
        0.034 - i * 0.003,
        4
      ),
      i < 3 ? 0xd8b070 : 0xd8dde0
    )
  );
  // Volume, tone, and more volume; the switch; the socket.
  for (const [x, z] of [
    [-2.35, 1.1],
    [-1.6, 1.32],
    [-0.88, 1.38],
  ]) {
    s.add(
      lathe(
        [
          [0.24, 0],
          [0.24, 0.05],
          [0.18, 0.1],
          [0.16, 0.28],
          [0, 0.3],
        ],
        12
      ),
      GOLD,
      [x, DECK, z]
    );
    s.add(block(0.14, 0.02, 0.03), 0x1c1e22, [x + 0.07, DECK + 0.31, z]);
  }
  s.within([-0.1, DECK, 1.42], [0, 0.3, 0.3], () => {
    s.add(rod([0, 0, 0], [0, 0.3, 0], 0.035, 5), CHROME);
    s.add(ball(6, 4), 0xf4efe0, [0, 0.34, 0], [0.08, 0.13, 0.08]);
  });

  // Where you sit: a drummer's stool he will be wanting back.
  const SEAT = -3.55;
  s.add(drum(0.24, 0.24, 0.4, 10), CHROME, [SEAT, TOP + 0.05, 0]);
  s.add(
    lathe(
      [
        [0, 0.12],
        [0.9, 0.12],
        [1.04, 0.24],
        [1.04, 0.44],
        [0.9, 0.56],
        [0, 0.6],
      ],
      18,
      0.8
    ),
    patchy(0x1c1c20, 0x2c2a30, 0.6),
    [SEAT, TOP, 0]
  );
  s.add(hoop(1.04, 0.05, 20, 4), CHROME, [SEAT, TOP + 0.34, 0], 1, [
    Math.PI / 2,
    0,
    0,
  ]);
  // A gold disc to steer by. It went to number one.
  s.within([-2.2, 5.18, 0], [0, 0, -0.42], () => {
    s.add(
      lathe(
        [
          [0, -0.04],
          [0.6, -0.04],
          [0.63, 0],
          [0.6, 0.04],
          [0.24, 0.05],
        ],
        20
      ),
      (c, x, _y, z) => {
        const r = Math.hypot(x, z);
        c.set(r > 0.5 ? 0x16181c : 0x26292f);
      },
      [0, 0, 0],
      1,
      BACKWARDS
    );
    s.add(drum(0.26, 0.26, 0.12, 14), 0xc8321a, [0, 0, 0], 1, BACKWARDS);
    s.add(drum(0.07, 0.07, 0.2, 8), CHROME, [0, 0, 0], 1, BACKWARDS);
  });
  // ... on the singer's microphone stand.
  s.add(
    limb(
      [
        [-2.2, 5.18, 0],
        [-1.78, 5, 0],
        [-1.72, 4.6, 0],
        [-1.72, DECK, 0],
      ],
      0.075,
      7,
      6
    ),
    CHROME
  );
  s.add(drum(0.3, 0.12, 0.14, 12), CHROME, [-1.72, DECK + 0.05, 0]);

  // The amp on the back: this is the engine.
  s.within([-5.37, 3.1, 0], [0, 0, 0], () => {
    s.add(rbox(1.2, 2.5, 3.9, 0.16, 1), patchy(0x202226, 0x2c2f34, 0.3));
    s.coat(rbox(1.24, 0.2, 3.96, 0.08), "main", [0, -1.1, 0]);
    // Cloth, piping, and four big speakers behind it.
    s.add(
      sheet((u, v) => [-0.63, -0.98 + 1.6 * v, -1.74 + 3.48 * u], 12, 6, {
        thick: 0,
      }),
      (c, x, y, z) =>
        c.set(0xb89a62).multiplyScalar(0.8 + 0.5 * fbm(x, y * 9, z * 9))
    );
    const frame: At[] = [
      [-0.64, -1, -1.76],
      [-0.64, -1, 1.76],
      [-0.64, 0.64, 1.76],
      [-0.64, 0.64, -1.76],
    ];
    frame.forEach((p, i) => s.add(rod(p, frame[(i + 1) % 4], 0.06, 5), GOLD));
    both((z) => {
      s.add(
        lathe(
          [
            [0.74, 0],
            [0.76, 0.07],
            [0.66, 0.12],
            [0.6, 0.04],
            [0.24, -0.16],
          ],
          20
        ),
        (c, x, _y, z0) => c.set(Math.hypot(x, z0) > 0.62 ? 0x8d979d : 0x2a2826),
        [-0.65, -0.18, z * 0.88],
        1,
        BACKWARDS
      );
      s.add(ball(12, 6), CHROME, [-0.55, -0.18, z * 0.88], [0.14, 0.27, 0.27]);
      // Corners, because roadies.
      for (const y of [-1.16, 1.16])
        s.add(block(0.32, 0.32, 0.32, 0.25), CHROME, [-0.5, y, z * 1.84]);
      s.add(
        limb(
          [
            [0, 1.22, z * 1.2],
            [0, 1.46, z * 1.05],
            [0, 1.46, z * 0.5],
            [0, 1.22, z * 0.35],
          ],
          0.07,
          8,
          5
        ),
        0x4a3020
      );
    });
    // The panel. Every knob says ten but one.
    s.add(block(0.08, 0.36, 3.5), GOLD, [-0.62, 0.92, 0]);
    for (let i = 0; i < 6; i += 1) {
      const z = -1.4 + i * 0.44;
      s.add(
        lathe(
          [
            [0.15, 0],
            [0.12, 0.17],
            [0, 0.18],
          ],
          10
        ),
        i === 5 ? 0xc8321a : 0xf4efe0,
        [-0.65, 0.92, z],
        i === 5 ? 1.25 : 1,
        BACKWARDS
      );
      s.add(block(0.03, 0.13, 0.035), 0x101214, [
        -0.85 - (i === 5 ? 0.04 : 0),
        0.98,
        z,
      ]);
    }
  });
  glow.add(ball(8, 6), 0xff3a22, [-6.03, 4.02, 1.45], [0.1, 0.12, 0.12]);

  // The lead: out of the amp, a few curls, into the side.
  const curl: At[] = [[-5.2, 2.3, 1.95]];
  for (let i = 0; i <= 20; i += 1) {
    const u = i / 20;
    const a = u * Math.PI * 2 * 5;
    curl.push([
      -4.9 + 0.75 * u,
      2.35 + 0.35 * u + 0.17 * Math.cos(a),
      2.15 + 0.3 * Math.sin(u * Math.PI) + 0.17 * Math.sin(a),
    ]);
  }
  curl.push([-4.05, 3.1, 2.42]);
  s.add(limb(curl, 0.06, 38, 3), 0x15171a);

  both((z) => {
    // Rails under the body, out to the front axle.
    s.strut([-4.9, 1.75, z * 0.75], [3.9, 1.75, z * 0.55], 0.32, 0.26, IRON);
    for (const x of [-3.9, -1.6, 0.6])
      s.strut([x, 1.8, z * 0.7], [x, LOW + 0.1, z * 0.85], 0.24, 0.2, CHROME);
    s.strut([2.6, 1.8, z * 0.55], [2.4, 3.32, z * 0.2], 0.2, 0.18, CHROME);
    s.strut([3.8, 1.8, z * 0.5], [4.1, 3.36, z * 0.18], 0.2, 0.18, CHROME);
    for (const w of WHEELS) {
      const inner = w.z - w.w / 2;
      s.add(rod([w.x, w.r, 0], [w.x, w.r, z * inner], 0.17, 8), CHROME);
      s.strut(
        [w.x + 0.1, w.r, z * (inner - 0.15)],
        [
          w.x + (w.isFront ? -0.25 : 0.2),
          w.isFront ? 2.3 : LOW + 0.1,
          z * (w.isFront ? 0.6 : 1.7),
        ],
        0.2,
        0.22,
        CHROME
      );
      s.coat(guard(w.r + 0.28, w.w + 0.24, 0.4, 2.75, 6), "main", [
        w.x,
        w.r,
        z * w.z,
      ]);
      s.strut(
        [w.x, w.r * 2 + 0.18, z * (w.z - 0.1)],
        [w.x, w.isFront ? 1.9 : LOW + 0.15, z * (w.isFront ? 0.6 : 2.3)],
        0.12,
        0.22,
        IRON
      );
    }
    bowl(s, [4.55, 2.3, z * 1.05], 0.42);
    s.strut([3.9, 1.85, z * 0.6], [4.3, 2.25, z * 1], 0.16, 0.18, CHROME);
    // Tail lamps low on the amp.
    s.add(ball(8, 5), 0xb81c16, [-6, 2, z * 1.45], [0.1, 0.14, 0.3]);
    // Tremolo springs for suspension.
    for (const x of [2.75, 3.65])
      s.add(
        limb(
          Array.from({ length: 17 }, (_, i): At => {
            const a = (i / 16) * Math.PI * 5;
            return [
              x + Math.cos(a) * 0.17,
              1.95 + (i / 16) * 1.1,
              z * 0.95 + Math.sin(a) * 0.17,
            ];
          }),
          0.055,
          16,
          3
        ),
        CHROME
      );
  });
  s.add(block(1.4, 0.12, 2.3), 0x30353a, [3.2, 3.08, 0]);
  s.add(
    limb(
      [
        [3.5, 1.5, -2],
        [4.7, 1.6, -1.45],
        [5, 1.62, 0],
        [4.7, 1.6, 1.45],
        [3.5, 1.5, 2],
      ],
      0.2,
      12,
      7
    ),
    CHROME
  );
  return { body: s.car(), glow: glow.bare() };
}

export const guitar: CarSpec = {
  id: "guitar",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: [-3.6, 4.15, 0], size: 0.95 },
  roof: [0.9, 3.95, 0],
  back: [-5.4, 4.4, 0],
  nose: [6.5, 3.2, 0],
  lamps: [1, -1].map((z) => ({ at: [4.55, 2.3, z * 1.05] as At, r: 0.42 })),
  pipes: [
    [-6.2, 2.92, 0.88],
    [-6.2, 2.92, -0.88],
  ],
};
