import {
  ball,
  block,
  BRASS,
  CHROME,
  crisp,
  drum,
  lathe,
  limb,
  patchy,
  sheet,
  type At,
} from "../../models/kit";
import type { CarModel, CarSpec } from "../kinds";
import { cut } from "../road/kit";
import {
  BACKWARDS,
  both,
  bowl,
  CarSculpt,
  Form,
  guard,
  plate,
  steer,
} from "./shape";

/** Lying on a skateboard, which is the laziest way to be quick. */

const BODY = new Form([
  [-6.25, 4.5, 0.08, 0.05],
  [-5.5, 3.9, 0.36, 0.17, 0.9],
  [-4.4, 3.2, 0.62, 0.42, 0.85],
  [-3.2, 2.85, 0.86, 0.88, 0.8],
  [-1.7, 2.75, 1.02, 1.42, 0.75],
  [0, 2.78, 1.06, 1.58, 0.72],
  [1.6, 2.86, 1, 1.42, 0.75],
  [2.5, 3, 0.86, 1.2, 0.8],
  [3.1, 3.1, 0.7, 1.12, 0.85],
]);
/** The top of the head from its hinge, nose along +x; cut flat at LIP. */
const LIP = -0.02;
const HEAD = new Form([
  [-0.75, 0.05, 0.5, 0.9, 0.85],
  [-0.1, 0.12, 0.72, 1.2, 0.72],
  [0.55, 0.08, 0.66, 1.12, 0.7],
  [1.15, 0.02, 0.46, 0.86, 0.68],
  [2, 0, 0.36, 0.7, 0.68],
  [2.85, 0, 0.34, 0.6, 0.7],
  [3.3, 0.02, 0.4, 0.68, 0.75],
  [3.6, 0, 0.3, 0.52, 0.85],
  [3.72, 0, 0.08, 0.16],
]);
const CHIN = new Form([
  [-0.6, 0, 0.42, 0.95, 0.8],
  [0.4, 0, 0.4, 1.08, 0.7],
  [1.2, 0, 0.33, 0.84, 0.68],
  [2.2, 0.02, 0.28, 0.64, 0.7],
  [3, 0.05, 0.27, 0.58, 0.75],
  [3.4, 0.08, 0.14, 0.34, 0.85],
  [3.46, 0.08, 0.04, 0.1],
]);
const HINGE: At = [2.92, 3.42, 0];
const UP = 0.38;
const DOWN = -0.14;
const IVORY = 0xf8f0d8;
const MOUTH = patchy(0xd8606a, 0xe88088, 0.7);
const DECK = 1.5;
const SEAT = -0.45;
const WHEELS = [
  { x: 2.95, z: 2.8, r: 1.15, w: 1, isFront: true },
  { x: -2.95, z: 2.9, r: 1.35, w: 1.2, isFront: false },
];

const tooth = (r: number, h: number) =>
  lathe(
    [
      [r, 0],
      [r * 0.68, h * 0.55],
      [0, h],
    ],
    5,
    1.2
  );

function build(): CarModel {
  const s = new CarSculpt();

  // Hide above, belly below.
  const [A, B] = [-0.55, Math.PI + 0.55];
  const part = (
    form: Form,
    x0: number,
    x1: number,
    a0: number,
    a1: number,
    nx: number,
    na: number
  ) => form.band([x0, x1], [a0, a1], 0, nx, na, 0);
  s.coat(part(BODY, -6.25, 3.1, A, B, 20, 16), "main");
  s.coat(part(BODY, -6.25, 3.1, B, A + Math.PI * 2, 20, 6), "trim");

  // Scutes: two rows a side down the back, meeting in one along the tail.
  const scute = (k: number) =>
    plate(
      [
        [0.3 * k, -0.1],
        [0.02, 0.36 * k],
        [-0.24 * k, 0.5 * k],
        [-0.26 * k, -0.1],
      ],
      0.2 * k + 0.04,
      0.05,
      [],
      1
    );
  const lean = (x: number) =>
    Math.atan2(BODY.top(x + 0.1, 0) - BODY.top(x - 0.1, 0), 0.2);
  both((z) => {
    for (let i = 0; i < 11; i += 1) {
      const x = 2.35 - i * 0.52;
      const w = BODY.slice(x)[2];
      if (x > 0.75 || x < -1.55)
        s.coat(
          scute(0.92),
          "trim",
          [x, BODY.top(x, 0.3) - 0.02, z * w * 0.26],
          1,
          [z * 0.1, 0, lean(x)]
        );
      if (i % 2 === 0)
        s.coat(
          scute(0.8),
          "trim",
          [x, BODY.top(x, w * 0.72) - 0.02, z * w * 0.72],
          1,
          [z * 0.6, 0, lean(x)]
        );
    }
  });
  for (let i = 0; i < 6; i += 1) {
    const x = -3.4 - i * 0.48;
    s.coat(scute(1.5 - i * 0.12), "trim", [x, BODY.top(x, 0) - 0.03, 0], 1, [
      0,
      0,
      lean(x),
    ]);
  }

  // The head: a lid, with everything that matters hung from it.
  s.within(HINGE, [0, 0, UP], () => {
    const top = HEAD.skin(-0.75, 3.72, 6, 16, 1);
    const at = top.getAttribute("position");
    for (let i = 0; i < at.count; i += 1)
      if (at.getX(i) > 0.1) at.setY(i, Math.max(at.getY(i), LIP));
    top.deleteAttribute("normal");
    top.computeVertexNormals();
    s.coat(top, "main");
    s.add(
      sheet(
        (u, v) => {
          const x = 0.1 + 3.55 * u;
          return [x, LIP - 0.03, (2 * v - 1) * HEAD.slice(x)[2] * 0.94];
        },
        9,
        2,
        { thick: 0 }
      ),
      MOUTH
    );
    both((z) => {
      // Teeth of every size, as they come.
      [0.3, 0.42, 0.34, 0.26, 0.4, 0.56, 0.4, 0.3, 0.46, 0.34].forEach(
        (h, i) => {
          const x = 0.62 + i * 0.31;
          const w = HEAD.slice(x)[2] * 0.93;
          s.add(tooth(0.11, h), IVORY, [x, LIP + 0.05, z * w], 1, [
            Math.PI - z * 0.14,
            0,
            0,
          ]);
        }
      );
      // Eyes, up on their towers, where they can see over the water.
      s.coat(ball(10, 7), "main", [-0.05, 0.86, z * 0.62], [0.52, 0.42, 0.4]);
      s.within([0.2, 1, z * 0.7], [0, z * -0.55, 0.1], () => {
        s.add(ball(10, 8), 0xffc81c, [0, 0, 0], [0.29, 0.3, 0.3]);
        s.add(ball(6, 5), 0x0c0c10, [0.18, 0, 0], [0.13, 0.26, 0.07]);
        s.add(ball(4, 2), 0xffffff, [0.28, 0.11, z * 0.06], 0.05);
      });
      s.coat(
        limb(
          [
            [-0.45, 1.16, z * 0.78],
            [0, 1.34, z * 0.82],
            [0.42, 1.2, z * 0.62],
            [0.62, 1.02, z * 0.42],
          ],
          (u) => 0.06 + 0.11 * Math.sin(Math.PI * u),
          6,
          6
        ),
        "main"
      );
      // Nostrils, and bumps between them and the eyes.
      s.coat(ball(8, 6), "main", [3.2, 0.42, z * 0.27], [0.32, 0.2, 0.22]);
      s.add(ball(6, 4), 0x14200e, [3.38, 0.52, z * 0.3], [0.13, 0.09, 0.09]);
      for (const x of [1.25, 1.75, 2.25])
        s.coat(
          ball(5, 3),
          "trim",
          [x, HEAD.top(x, 0.3) - 0.01, z * 0.3],
          [0.17, 0.13, 0.13]
        );
    });
  });
  // The lower jaw, and the tongue, which is glued down in real ones too.
  s.within([HINGE[0], HINGE[1] - 0.52, 0], [0, 0, DOWN], () => {
    s.coat(CHIN.skin(-0.6, 3.46, 6, 14, 1), "main");
    s.add(
      sheet(
        (u, v) => {
          const x = 3.32 * u;
          const w = CHIN.slice(x)[2] * 0.84;
          const k = 1 - 2 * v;
          return [x, CHIN.top(x, k * w) + 0.03, k * w];
        },
        7,
        4,
        { thick: 0 }
      ),
      MOUTH
    );
    s.add(ball(12, 6), 0xc23a4a, [1.15, 0.36, 0], [1.25, 0.16, 0.42]);
    both((z) => {
      [0.26, 0.36, 0.3, 0.42, 0.3, 0.5, 0.34, 0.44].forEach((h, i) => {
        const x = 0.72 + i * 0.33;
        const w = CHIN.slice(x)[2] * 0.86;
        s.add(tooth(0.1, h), IVORY, [x, CHIN.top(x, w) - 0.05, z * w], 1, [
          z * 0.14,
          0,
          0.05,
        ]);
      });
    });
    // His dentist, at work. She has never been told.
    s.within([2.35, 0.36, 0.05], [0, 2.5, 0], () => {
      for (const z of [-0.1, 0.1])
        s.add(
          limb(
            [
              [0, 0, z],
              [0, 0.34, z],
            ],
            0.028,
            1,
            4
          ),
          0xe8922a
        );
      s.add(
        ball(9, 7),
        (c, _x, y) => c.set(y < -0.02 ? 0xf8f4ea : 0x3f6f9a),
        [0, 0.52, 0],
        [0.32, 0.24, 0.23],
        [0, 0, 0.25]
      );
      s.add(ball(8, 6), 0x3f6f9a, [0.24, 0.82, 0], 0.18);
      s.add(ball(6, 4), 0xf8f4ea, [0.3, 0.78, 0], [0.15, 0.1, 0.15]);
      for (const z of [-1, 1])
        s.add(ball(4, 3), 0x101418, [0.35, 0.88, z * 0.11], 0.035);
      s.add(
        lathe(
          [
            [0.055, 0],
            [0, 0.26],
          ],
          5
        ),
        0xf0a020,
        [0.38, 0.82, 0],
        1,
        [0, 0, -Math.PI / 2]
      );
      s.add(block(0.42, 0.05, 0.2), 0x2c5276, [-0.4, 0.6, 0], 1, [0, 0, -0.25]);
      // The brush.
      s.within([0.6, 0.72, 0.02], [0.5, 0.9, -0.55], () => {
        s.add(block(1.05, 0.07, 0.1), 0xc0302a, [0.1, 0, 0]);
        s.add(block(0.28, 0.15, 0.1, 0.05), 0xffffff, [0.5, -0.1, 0]);
      });
    });
  });

  // Legs, out sideways, hands flat on the board.
  both((z) => {
    for (const [x, dir, k] of [
      [1.55, 1, 0.88],
      [-1.75, -1, 1],
    ]) {
      s.coat(
        ball(9, 6),
        "main",
        [x, 2.62, z * 1.28],
        [0.82 * k, 0.72 * k, 0.6]
      );
      s.coat(
        limb(
          [
            [x, 2.6, z * 1.5],
            [x - 0.35 * dir, 2.62, z * 2.05],
            [x - 0.15 * dir, 2.02, z * 2.05],
            [x + 0.12, 1.72, z * 1.85],
          ],
          (u) => (0.44 - 0.2 * u) * k,
          6,
          6
        ),
        "main"
      );
      for (const t of [-1, 0, 1]) {
        const a = t * 0.5;
        const from: At = [x + 0.12, 1.72, z * 1.85];
        const to: At = [
          x + 0.12 + 0.6 * Math.cos(a),
          1.66,
          z * 1.85 + 0.5 * Math.sin(a),
        ];
        s.coat(limb([from, to], [0.17, 0.11], 1, 6), "main");
        s.add(tooth(0.09, 0.28), IVORY, to, 1, [0, -a, -Math.PI / 2 - 0.12]);
      }
    }

    // Trucks, axles and mudguards.
    for (const w of WHEELS) {
      const inner = w.z - w.w / 2;
      s.add(
        limb(
          [
            [w.x, w.r, 0],
            [w.x, w.r, z * inner],
          ],
          0.19,
          1,
          8
        ),
        CHROME
      );
      s.coat(guard(w.r + 0.3, w.w + 0.24, 0.35, 2.75, 6), "main", [
        w.x,
        w.r,
        z * w.z,
      ]);
      s.strut(
        [w.x, w.r * 2 + 0.2, z * (w.z - 0.2)],
        [w.x * 0.92, DECK, z * 1.5],
        0.13,
        0.24,
        CHROME
      );
    }
    bowl(s, [4.15, 1.75, z * 1.55], 0.36);
    s.strut([3.5, 1.5, z * 1.3], [3.95, 1.72, z * 1.5], 0.16, 0.18, CHROME);
    s.add(
      limb(
        [
          [0.6, 1.12, z * 0.75],
          [-2, 1.05, z * 0.9],
          [-4.3, 1.2, z * 0.95],
          [-5, 1.6, z * 0.95],
        ],
        0.22,
        7,
        7
      ),
      CHROME
    );
    s.add(
      lathe(
        [
          [0.22, -0.1],
          [0.35, 0.24],
          [0.32, 0.32],
          [0, 0.02],
        ],
        12
      ),
      CHROME,
      [-5, 1.6, z * 0.95],
      1,
      [0, 0, BACKWARDS[2] - 0.5]
    );
    s.add(drum(0.24, 0.27, 0.16, 10), CHROME, [-4.78, 1.86, z * 1.05], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
    s.add(ball(8, 5), 0xb81c16, [-4.88, 1.86, z * 1.05], [0.1, 0.2, 0.2]);
  });
  // The board itself: grip on top, kicked up at both ends.
  const kick = (x: number) =>
    0.62 * Math.max(0, (Math.abs(x) - 3.5) / 1.6) ** 1.5;
  const board = (lift: number, wide: number, thick: number) =>
    sheet(
      (u, v) => {
        const x = -5 + 9.7 * u;
        const end = Math.max(0, Math.abs(x + 0.15) - 3.6) / 1.26;
        const w = wide * Math.sqrt(Math.max(0.02, 1 - Math.min(1, end) ** 2.4));
        return [x, DECK + kick(x + 0.15) + lift, (1 - 2 * v) * w];
      },
      22,
      2,
      { thick, angle: 0.7 }
    );
  s.coat(board(0, 1.95, 0.24), "trim");
  s.add(board(0.06, 1.8, 0), 0x30353a);
  for (const w of WHEELS) {
    s.add(
      cut(
        [
          [-0.7, DECK - 0.2],
          [0.7, DECK - 0.2],
          [0.3, w.r - 0.3, 0.1],
          [-0.3, w.r - 0.3, 0.1],
        ],
        0.8,
        0.06
      ),
      0x9aa6ad,
      [w.x, 0, 0]
    );
  }

  // Where you sit: a cushion roped on, well behind the teeth.
  s.add(
    crisp(
      BODY.band(
        [SEAT - 1.05, SEAT + 1.05],
        [0.62, Math.PI - 0.62],
        0.1,
        7,
        8,
        0.1
      )
    ),
    (c, x) =>
      c.set([0xc8321a, 0xf6ead0, 0x23566a][Math.floor((x + 6) / 0.3) % 3])
  );
  s.add(
    ball(14, 8),
    patchy(0xb02a20, 0xc83a2c, 0.8),
    [SEAT, 3.9, 0],
    [1, 0.24, 0.98]
  );
  s.add(
    ball(10, 7),
    patchy(0xb02a20, 0xc83a2c, 0.8),
    [SEAT - 0.98, 4.4, 0],
    [0.2, 0.58, 0.92],
    [0, 0, 0.18]
  );
  both((z) => s.add(ball(6, 4), BRASS, [SEAT - 1.05, 4.95, z * 0.62], 0.11));
  for (const x of [SEAT - 0.85, SEAT + 0.85]) {
    const [y, h, w, q] = BODY.slice(x);
    s.add(
      limb(
        Array.from({ length: 16 }, (_, i): At => {
          const a = (i / 16) * Math.PI * 2;
          const f = (k: number) => Math.sign(k) * Math.abs(k) ** q;
          return [
            x,
            y + f(Math.sin(a)) * (h + 0.09),
            f(Math.cos(a)) * (w + 0.09),
          ];
        }),
        0.075,
        18,
        3,
        true
      ),
      0xb0946a
    );
  }
  steer(s, [1, 4.98, 0], 0.5, 0.5);
  s.add(drum(0.16, 0.2, 0.5, 8), CHROME, [1.95, 4.05, 0], 1, [0, 0, 0.5]);
  return { body: s.car() };
}

export const croc: CarSpec = {
  id: "croc",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: [SEAT, 3.98, 0], size: 0.95 },
  roof: [2.75, 4.35, 0],
  back: [-3.1, 3.75, 0],
  nose: [6.3, 5, 0],
  lamps: [1, -1].map((z) => ({ at: [4.15, 1.75, z * 1.55] as At, r: 0.36 })),
  pipes: [
    [-5.3, 1.8, 0.95],
    [-5.3, 1.8, -0.95],
  ],
};
