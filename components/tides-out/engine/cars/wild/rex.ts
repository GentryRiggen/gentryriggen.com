import {
  ball,
  BRASS,
  CHROME,
  crisp,
  drum,
  hoop,
  IRON,
  lathe,
  limb,
  patchy,
  sheet,
  strap,
  type At,
} from "../../models/kit";
import { PAINT, type CarModel, type CarSpec } from "../kinds";
import { BACKWARDS, both, bowl, CarSculpt, Form, plate, steer } from "./shape";

/** The king of the lizards, on wheels, because running was not fast enough. */

const BODY = new Form([
  [-6, 4.25, 0.07, 0.06],
  [-5.4, 3.95, 0.26, 0.22],
  [-4.4, 3.4, 0.55, 0.5],
  [-3.2, 2.95, 0.98, 0.9],
  [-1.8, 2.75, 1.32, 1.36],
  [-0.2, 2.72, 1.36, 1.5],
  [1.4, 2.95, 1.32, 1.36],
  [2.5, 3.5, 1.24, 1.14],
  [3.3, 4.2, 1.15, 1],
]);
/** The skull from its back to its nose; the jaw line is cut flat at JAW. */
const JAW = 4.86;
const HEAD = new Form([
  [2.2, 5.05, 0.5, 0.5],
  [2.5, 5.15, 0.95, 1.05, 0.9],
  [3.3, 5.3, 1.2, 1.38, 0.8],
  [4.1, 5.28, 1.12, 1.3, 0.72],
  [4.8, 5.12, 0.92, 1.02, 0.68],
  [5.7, 5.02, 0.84, 0.9, 0.66],
  [6.4, 4.95, 0.7, 0.78, 0.7],
  [6.75, 4.9, 0.4, 0.5, 0.8],
  [6.82, 4.9, 0.1, 0.15],
]);
/** The lower jaw, before it drops open. */
const CHIN = new Form([
  [-0.2, 0, 0.42, 0.95, 0.8],
  [0.8, 0, 0.42, 1, 0.7],
  [2, 0, 0.34, 0.86, 0.68],
  [3.2, 0.03, 0.32, 0.7, 0.72],
  [3.6, 0.06, 0.2, 0.42, 0.8],
  [3.68, 0.06, 0.05, 0.12],
]);
const HINGE: At = [2.75, 4.42, 0];
const DROP = -0.36;
const IVORY = 0xf6ead0;
const LEATHER = patchy(0x6b3418, 0x83492a, 0.5);
const DARK = 0x3a1d10;
const MOUTH = patchy(0x8e1f24, 0xb8323a, 0.5);
const WHEELS = [
  { x: 2.7, z: 2.7, r: 1.35, w: 1.05, isFront: true },
  { x: -2.6, z: 2.9, r: 1.65, w: 1.25, isFront: false },
];

const spike = (r: number, h: number, n = 6) =>
  lathe(
    [
      [r, 0],
      [r * 0.72, h * 0.5],
      [0, h],
    ],
    n,
    1.2
  );

function build(): CarModel {
  const s = new CarSculpt();
  // Hide above, belly below.
  const hide = (form: Form, from: number, to: number, rows: number, n = 24) =>
    s.add(crisp(form.skin(from, to, rows, n, 1)), (c, x, y) => {
      const [mid, h] = form.slice(x);
      c.set(x > -5.1 && (y - mid) / h < -0.5 ? PAINT.trim : PAINT.main);
    });
  hide(BODY, -6, 3.3, 10);

  // The head: everything above the jaw line, and a red roof to the mouth.
  const top = HEAD.skin(2.2, 6.82, 9, 20, 1);
  const at = top.getAttribute("position");
  for (let i = 0; i < at.count; i += 1)
    if (at.getX(i) > 2.9) at.setY(i, Math.max(at.getY(i), JAW));
  top.deleteAttribute("normal");
  top.computeVertexNormals();
  s.coat(top, "main");
  s.add(
    sheet(
      (u, v) => {
        const x = 2.95 + 3.72 * u;
        return [x, JAW - 0.03, (2 * v - 1) * (HEAD.slice(x)[2] * 0.93)];
      },
      8,
      2,
      { thick: 0 }
    ).scale(1, 1, -1),
    MOUTH
  );
  s.within(HINGE, [0, 0, DROP], () => {
    s.coat(CHIN.skin(-0.2, 3.68, 5, 14, 1), "main");
    s.add(
      sheet(
        (u, v) => {
          const x = 3.45 * u;
          const w = CHIN.slice(x)[2] * 0.84;
          const k = 1 - 2 * v;
          return [x, CHIN.top(x, k * w) + 0.03, k * w];
        },
        7,
        4,
        { thick: 0 }
      ).scale(1, 1, 1),
      MOUTH
    );
    // A tongue with ideas of its own.
    s.add(
      strap(
        [
          [0.4, 0.42, 0],
          [1.5, 0.52, 0],
          [2.4, 0.66, 0.05],
          [2.95, 0.98, 0.1],
        ],
        (u) => 0.44 * (1 - u * u * 0.75),
        7,
        0.11
      ),
      0xe0606a
    );
    // Teeth along the bottom.
    both((z) => {
      for (let i = 0; i < 7; i += 1) {
        const x = 1 + i * 0.4;
        const w = CHIN.slice(x)[2] * 0.82;
        s.add(
          spike(0.11, i % 2 ? 0.3 : 0.42, 5),
          IVORY,
          [x, CHIN.top(x, w) - 0.04, z * w],
          1,
          [z * 0.12, 0, 0.12]
        );
      }
    });
  });
  // ... and along the top, the long ones in front.
  both((z) => {
    [0.34, 0.42, 0.36, 0.5, 0.66, 0.5, 0.6, 0.44].forEach((h, i) => {
      const x = 3.5 + i * 0.4;
      const w = HEAD.slice(x)[2] * 0.9;
      s.add(spike(0.13, h, 5), IVORY, [x, JAW + 0.05, z * w], 1, [
        Math.PI - z * 0.1,
        0,
        0,
      ]);
    });
    s.add(spike(0.12, 0.42, 5), IVORY, [6.6, JAW + 0.04, z * 0.22], 1, [
      Math.PI,
      0,
      0,
    ]);
    // Cheeks, where the jaw is hung.
    s.coat(ball(12, 8), "main", [2.85, 4.62, z * 0.92], [0.62, 0.72, 0.34]);
    // Eyes under a scowl.
    s.within([4.2, 5.84, z * 0.93], [0, z * -0.62, 0], () => {
      s.add(ball(12, 8), 0xffc414, [0, 0, 0], [0.36, 0.37, 0.37]);
      s.add(ball(8, 6), 0x0c0c10, [0.21, -0.02, 0], [0.16, 0.27, 0.1]);
      s.add(ball(4, 3), 0xffffff, [0.33, 0.12, z * 0.08], 0.055);
    });
    s.coat(
      limb(
        [
          [3.7, 5.98, z * 1.12],
          [4.05, 6.1, z * 1.08],
          [4.5, 5.98, z * 0.93],
          [4.95, 5.86, z * 0.62],
        ],
        (u) => 0.07 + 0.14 * Math.sin(Math.PI * u ** 0.8),
        9,
        8
      ),
      "main"
    );
    // Nostrils, flared.
    s.coat(ball(9, 6), "main", [6.25, 5.52, z * 0.4], [0.36, 0.22, 0.24]);
    s.add(
      ball(7, 5),
      0x1c0f10,
      [6.48, 5.56, z * 0.45],
      [0.15, 0.1, 0.11],
      [0, z * -0.4, 0.3]
    );
    // Bumps down the snout.
    for (const [x, r] of [
      [5.05, 0.15],
      [5.45, 0.13],
      [5.85, 0.11],
    ])
      s.coat(ball(6, 4), "trim", [x, HEAD.top(x, 0.3), z * 0.32], r);
  });

  // Plates down the neck and the tail.
  for (const [x, k] of [
    [2.35, 0.62],
    [1.7, 0.7],
    [-2.7, 0.8],
    [-3.3, 0.78],
    [-3.85, 0.7],
    [-4.4, 0.6],
    [-4.9, 0.5],
    [-5.35, 0.4],
  ]) {
    const e = 0.1;
    const lean = Math.atan2(BODY.top(x + e, 0) - BODY.top(x - e, 0), e * 2);
    s.coat(
      plate(
        [
          [0.5, -0.15],
          [0.2, 0.55],
          [-0.35, 1.05],
          [-0.42, 0.45],
          [-0.55, -0.15],
        ],
        0.24,
        0.07,
        [],
        1
      ),
      "trim",
      [x, BODY.top(x, 0), 0],
      k,
      [0, 0, lean]
    );
  }

  both((z) => {
    // Haunches, and feet up on the footpegs.
    s.coat(
      ball(12, 8),
      "main",
      [-1.75, 2.9, z * 1.32],
      [1.35, 1.32, 0.78],
      [0, 0, -0.35]
    );
    s.coat(
      limb(
        [
          [-1.15, 2.3, z * 1.75],
          [-0.35, 1.95, z * 1.95],
          [-0.75, 1.35, z * 2],
          [-0.35, 1.02, z * 2],
        ],
        (u) => 0.5 - 0.26 * u,
        9,
        8
      ),
      "main"
    );
    for (const k of [-1, 0, 1]) {
      s.coat(
        limb(
          [
            [-0.45, 1.05, z * 2],
            [0.1, 1.08, z * 2 + k * 0.24],
            [0.5, 0.95, z * 2 + k * 0.36],
          ],
          [0.2, 0.15],
          3,
          6
        ),
        "main"
      );
      s.add(spike(0.12, 0.42, 5), IVORY, [0.52, 0.98, z * 2 + k * 0.37], 1, [
        0,
        0,
        -Math.PI / 2 - 0.35,
      ]);
    }
    s.add(drum(0.12, 0.12, 1.4, 8), CHROME, [0.02, 0.8, z * 1.95], 1, [
      Math.PI / 2,
      0,
      0,
    ]);

    // Tiny arms. All that is holding the bumper on.
    s.coat(
      limb(
        [
          [2.55, 3.1, z * 1],
          [3, 2.62, z * 1.28],
          [3.45, 2.65, z * 1.2],
          [4.02, 2.55, z * 1.08],
        ],
        (u) => 0.3 - 0.15 * u,
        9,
        8
      ),
      "main"
    );
    for (const k of [-0.13, 0.13]) {
      s.coat(
        limb(
          [
            [4, 2.55, z * 1.08 + k * 0.6],
            [4.38, 2.62, z * 1.08 + k],
            [4.62, 2.4, z * 1.08 + k],
          ],
          0.1,
          4,
          5
        ),
        "main"
      );
      s.add(spike(0.09, 0.3, 5), IVORY, [4.63, 2.42, z * 1.08 + k], 1, [
        0,
        0,
        Math.PI + 0.35,
      ]);
    }
    bowl(s, [4.55, 2.86, z * 1.75], 0.36);
    s.strut([4.3, 2.7, z * 1.75], [4.34, 2.3, z * 1.7], 0.14, 0.16, CHROME);
  });
  s.add(
    limb(
      [
        [3.75, 2.1, -2.35],
        [4.25, 2.22, -1.7],
        [4.42, 2.26, 0],
        [4.25, 2.22, 1.7],
        [3.75, 2.1, 2.35],
      ],
      0.2,
      11,
      7
    ),
    CHROME
  );

  // The saddle: two girths, a blanket, a horn to hold and a high back.
  for (const x of [-1.15, 0.35]) {
    const [y, h, w] = BODY.slice(x);
    s.add(
      limb(
        Array.from({ length: 20 }, (_, i): At => {
          const a = (i / 20) * Math.PI * 2;
          return [x, y + Math.sin(a) * (h + 0.05), Math.cos(a) * (w + 0.05)];
        }),
        0.1,
        18,
        4,
        true
      ),
      LEATHER,
      [0, 0, 0],
      [1, 1, 1]
    );
  }
  s.add(
    crisp(BODY.band([-1.55, 0.85], [0.5, Math.PI - 0.5], 0.09, 7, 8, 0)),
    (c, x) =>
      c.set([0xc8321a, 0xf0e2c0, 0x23566a][Math.floor((x + 4) / 0.343) % 3])
  );
  s.add(
    BODY.band([-1.25, 0.62], [0.82, Math.PI - 0.82], 0.24, 4, 7, 0.16),
    LEATHER
  );
  s.add(
    limb(
      [
        [-1.2, 4.1, -1.05],
        [-1.42, 4.75, -0.8],
        [-1.5, 5, 0],
        [-1.42, 4.75, 0.8],
        [-1.2, 4.1, 1.05],
      ],
      0.2,
      10,
      6
    ),
    LEATHER
  );
  s.add(ball(14, 8), LEATHER, [-1.36, 4.55, 0], [0.16, 0.5, 0.85], [0, 0, 0.2]);
  // A bedroll strapped on behind.
  s.add(drum(0.36, 0.36, 2.3, 12), 0x23566a, [-1.95, 4.22, 0], 1, [
    Math.PI / 2,
    0,
    0,
  ]);
  for (const z of [-0.65, 0.65])
    s.add(hoop(0.38, 0.06, 14, 4), DARK, [-1.95, 4.22, z]);
  both((z) => {
    s.add(drum(0.2, 0.2, 0.06, 10), 0xc8321a, [-1.95, 4.22, z * 1.16], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
    // Bridle and reins.
    s.add(
      limb(
        [
          [5.15, 4.95, z * 1.02],
          [3.4, 5.05, z * 1.48],
          [2, 5.35, z * 1.1],
          [1.05, 5.3, z * 0.5],
        ],
        0.055,
        9,
        4
      ),
      DARK
    );
    s.add(hoop(0.17, 0.05, 10, 4), BRASS, [5.15, 4.98, z * 1.04]);
    // Pipes from under the haunches.
    s.add(
      limb(
        [
          [-0.8, 1.5, z * 0.9],
          [-2.6, 1.55, z * 1.35],
          [-3.6, 1.7, z * 1.2],
          [-4.55, 2.15, z * 1.1],
        ],
        0.22,
        8,
        7
      ),
      CHROME
    );
    s.add(
      lathe(
        [
          [0.22, -0.1],
          [0.33, 0.18],
          [0.32, 0.26],
          [0.21, 0.2],
          [0, 0],
        ],
        12
      ),
      CHROME,
      [-4.56, 2.16, z * 1.1],
      1,
      [0, 0, BACKWARDS[2] - 0.42]
    );
    // What carries him.
    s.strut([-3.1, 1.3, z * 0.7], [3.4, 1.45, z * 0.7], 0.28, 0.26, IRON);
    s.strut([3.3, 1.5, z * 0.7], [4.3, 2.2, z * 0.62], 0.2, 0.22, IRON);
    for (const w of WHEELS) {
      s.strut([w.x, w.r, 0], [w.x, w.r, z * (w.z - w.w / 2)], 0.3, 0.32, IRON);
      s.strut(
        [w.x - 0.2, w.r + 0.1, z * (w.z - w.w / 2 - 0.2)],
        [w.x - 0.3, 2.9, z * 1],
        0.2,
        0.24,
        CHROME
      );
    }
  });
  s.add(
    limb(
      Array.from({ length: 13 }, (_, i): At => {
        const a = (i / 12) * Math.PI;
        const p = HEAD.on(5.15, a, 0.03);
        return [p[0], Math.max(p[1], JAW + 0.1), p[2]];
      }),
      0.09,
      16,
      5
    ),
    DARK
  );
  steer(s, [0.95, 5.2, 0], 0.5, 0.5);
  return { body: s.car() };
}

export const rex: CarSpec = {
  id: "rex",
  build,
  wheels: WHEELS.flatMap((w) => [w, { ...w, z: -w.z }]),
  seat: { at: [-0.45, 4.2, 0], size: 0.95 },
  roof: [3.6, 6.45, 0],
  back: [-2.9, 3.85, 0],
  nose: [6.75, 5.15, 0],
  lamps: [1, -1].map((z) => ({ at: [4.55, 2.86, z * 1.75] as At, r: 0.36 })),
  pipes: [
    [-4.85, 2.3, 1.1],
    [-4.85, 2.3, -1.1],
  ],
};
