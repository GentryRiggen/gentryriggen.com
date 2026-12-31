import { BoxGeometry, PlaneGeometry } from "three";
import {
  ball,
  beam,
  block,
  CHROME,
  crisp,
  drum,
  GOLD,
  hoop as ring,
  lathe,
  limb,
  metal,
  noise,
  sheet,
  type At,
  type Tint,
} from "../models/kit";
import {
  button,
  cord,
  fun,
  mould,
  slab,
  soft,
  starOn,
  starShape,
  wedge,
} from "./bits";

/** What the car jumps on, flies through and is fired out of. */

const [RED, CREAM, TEAL, INK] = [0xd4231f, 0xfff4e0, 0x17a2a8, 0x23262e];
const BULB = 0xffe9a0;
/** Stands for `GOLD`, where a colour has to be a number. */
const GOLD_FLAT = 0xe9a11c;

/** Stripes round a ring that lies flat, `n` of them, in turn. */
const round =
  (n: number, a: number, b: number): Tint =>
  (c, x, _y, z) =>
    c.set(
      Math.floor((Math.atan2(z, x) / (Math.PI * 2) + 1) * n + 0.01) % 2 ? a : b
    );

export const trampoline = fun((s) => {
  // The mat, with something to aim for.
  s.add(
    crisp(
      lathe(
        [
          [0, 3.8],
          [7.9, 3.8],
          [7.95, 3.9],
          [7.9, 4],
          [7, 4],
          [6.4, 4],
          [4.6, 4],
          [4, 4],
          [0, 4],
        ],
        36,
        0.5
      )
    ),
    (c, x, y, z) => {
      const r = Math.hypot(x, z);
      const isLine = y > 3.95 && ((r > 6.4 && r < 7) || (r > 4 && r < 4.6));
      c.set(isLine ? TEAL : 0x262b3d);
    }
  );
  s.add(slab(starShape(3.1), 0.16, 0.04), 0xffc52e, [0, 4.03, 0], 1, [
    0,
    0,
    Math.PI / 2,
  ]);
  const N = 28;
  for (let i = 0; i < N; i += 1)
    s.within([0, 0, 0], [0, ((i + 0.5) / N) * Math.PI * 2, 0], () => {
      s.add(
        crisp(drum(0.18, 0.18, 1.35, 4, 4, true)),
        (c, _x, y) =>
          c.set(Math.floor(y * 2.97 + 20) % 2 ? 0xe2e8ec : 0x5e6972),
        [8.45, 4.02, 0],
        1,
        [0, 0, Math.PI / 2]
      );
    });
  // The fat padded edge, in fat cushions.
  const R = 9.85;
  s.add(
    crisp(
      mould(ring(R, 0.95, 48, 7).rotateX(Math.PI / 2), (v) => {
        const a = Math.atan2(v.z, v.x) * 12;
        const fat = 0.86 + 0.14 * Math.abs(Math.sin(a)) ** 0.5;
        const r = Math.hypot(v.x, v.z);
        const k = (R + (r - R) * fat) / r;
        v.set(v.x * k, v.y * 0.62 * fat, v.z * k);
      })
    ),
    round(24, RED, CREAM),
    [0, 4.3, 0]
  );
  s.add(ring(R, 0.3, 24, 5).rotateX(Math.PI / 2), CHROME, [0, 3.6, 0]);
  for (let i = 0; i < 6; i += 1)
    s.within([0, 0, 0], [0, ((i + 0.5) / 6) * Math.PI * 2, 0], () => {
      s.add(
        limb(
          [
            [R, 3.6, 2.2],
            [R + 0.35, 1, 2.2],
            [R + 0.4, 0.3, 1.7],
            [R + 0.4, 0.3, -1.7],
            [R + 0.35, 1, -2.2],
            [R, 3.6, -2.2],
          ],
          0.27,
          9,
          5
        ),
        CHROME
      );
      for (const z of [-1, 1])
        s.add(drum(0.42, 0.42, 1, 6), INK, [R + 0.4, 0.42, z * 1.1], 1, [
          Math.PI / 2,
          0,
          0,
        ]);
    });
});

export const hoop = fun(
  (s, glow) => {
    // It faces along x: built lying down, then stood up.
    s.within([0, 0, 0], [0, 0, Math.PI / 2], () => {
      s.add(
        crisp(ring(10.2, 1.2, 48, 8).rotateX(Math.PI / 2)),
        round(24, RED, CREAM)
      );
      for (const y of [-1, 1])
        s.add(ring(10.2, 0.32, 40, 4).rotateX(Math.PI / 2), GOLD, [
          0,
          y * 1.08,
          0,
        ]);
    });
    const N = 20;
    for (let i = 0; i < N; i += 1) {
      const a = ((i + 0.5) / N) * Math.PI * 2;
      for (const x of [-1, 1])
        glow.add(
          ball(6, 4),
          i % 2 ? BULB : 0xffc23a,
          [x * 1.32, Math.cos(a) * 10.2, Math.sin(a) * 10.2],
          [0.44, 0.5, 0.5]
        );
    }
    s.add(drum(0.9, 0.55, 1.3, 8), GOLD, [0, 11.8, 0]);
    s.add(slab(starShape(2.1, 0.48), 1.1, 0.32), GOLD, [0, 13.6, 0]);
    glow.add(slab(starShape(1.15, 0.48), 1.4, 0.12), BULB, [0, 13.6, 0]);
  },
  { cell: 0.5 },
  true
);

export const cannon = fun(
  (s, glow) => {
    const LONG = 21.4;
    s.within([14, 20, 0], [0, 0, -Math.PI / 4], () => {
      const line: [r: number, y: number, paint: number][] = [
        // Up the outside, over the lip, and down the bore.
        [5.5, -LONG, RED],
        [7.1, -LONG, GOLD_FLAT],
        [7.2, -LONG + 0.3, GOLD_FLAT],
        [7.2, -LONG + 1.6, GOLD_FLAT],
        [6.75, -LONG + 1.9, RED],
        [6.65, -14.4, RED],
        [6.95, -14.2, GOLD_FLAT],
        [6.95, -13.2, GOLD_FLAT],
        [6.6, -13, RED],
        [6.4, -6.6, RED],
        [6.7, -6.4, GOLD_FLAT],
        [6.7, -5.4, GOLD_FLAT],
        [6.35, -5.2, RED],
        [6.3, -2.2, RED],
        [7.1, -1.2, GOLD_FLAT],
        [7.35, -0.5, GOLD_FLAT],
        [7.1, 0, GOLD_FLAT],
        [5.7, 0, GOLD_FLAT],
        [5.5, -0.4, 0x2a1113],
        [5.5, -LONG, 0x2a1113],
      ];
      // A piece has the colour of the corner it starts from, or ends at.
      const paintAt = (r: number, y: number) => {
        for (let i = 0; i + 1 < line.length; i += 1) {
          const [a, b] = [line[i], line[i + 1]];
          if (
            Math.abs((a[1] + b[1]) / 2 - y) < 0.01 &&
            Math.abs((a[0] + b[0]) / 2 - r) < 0.12
          )
            return a[2] === GOLD_FLAT || b[2] !== GOLD_FLAT ? b[2] : a[2];
        }
        return RED;
      };
      const N = 24;
      const shine = GOLD;
      s.add(
        crisp(
          lathe(
            line.map(([r, y]): [number, number] => [r, y]),
            N,
            0.5
          )
        ),
        (c, x, y, z, nx, ny, nz) => {
          const hex = paintAt(Math.hypot(x, z) / Math.cos(Math.PI / N), y);
          if (hex === GOLD_FLAT) shine(c, x, y, z, nx, ny, nz);
          else c.set(hex);
        }
      );
      // Stars all round: big ones in the middle, small by the mouth.
      for (let i = 0; i < 6; i += 1)
        s.add(starOn(6.5, 2.3), 0xffc52e, [0, -9.8, 0], 1, [
          0,
          ((i + 0.5) / 6) * Math.PI * 2,
          0,
        ]);
      // A road inside for the wheels.
      for (let i = 0; i < 8; i += 1)
        s.add(
          block(2.1, 0.4, 7.6, 0.2),
          i % 2 ? 0x9a6a3a : 0xb58048,
          [3.95, -LONG + 1.4 + i * 2.2, 0],
          1,
          [0, 0, Math.PI / 2]
        );
      // Lamps round the way in.
      for (let i = 0; i < 14; i += 1) {
        const a = ((i + 0.5) / 14) * Math.PI * 2;
        // Not where the car comes in over the edge.
        if (Math.cos(a) > 0.72) continue;
        glow.within([14, 20, 0], [0, 0, -Math.PI / 4], () =>
          glow.add(
            ball(6, 4),
            i % 2 ? BULB : 0xffc23a,
            [Math.cos(a) * 6.35, -LONG - 0.05, Math.sin(a) * 6.35],
            0.42
          )
        );
      }
    });
    // The way in, and which way that is.
    s.add(
      wedge(
        [
          [-14, 0],
          [1.4, 0],
          [1.4, 2.1],
          [-13.9, 0.12],
        ],
        9.4,
        0
      ),
      0x9c1a18
    );
    const slope = Math.atan2(1.98, 15.3);
    for (let i = 0; i < 7; i += 1)
      s.within([-14, 0.1, 0], [0, 0, slope], () =>
        s.add(block(2.12, 0.34, 9.8, 0.2), i % 2 ? CREAM : 0xe9d3ae, [
          1.12 + i * 2.2,
          0.12,
          0,
        ])
      );
    glow.within([-14, 0.1, 0], [0, 0, slope], () => {
      for (let i = 0; i < 3; i += 1)
        for (const z of [-1, 1])
          glow.add(
            beam(3.6, 0.08, 0.8),
            0xffb21e,
            [2.7 + i * 4.4, 0.33, z * 1.2],
            1,
            [0, z * 0.82, 0]
          );
    });
    // The carriage, on two great circus wheels.
    for (const z of [-1, 1]) {
      s.add(
        wedge(
          [
            [-11, 0],
            [-8.8, 0],
            [3, 4.6],
            [8.4, 4.6],
            [8.4, 7.4],
            [5.6, 10.2],
            [2.4, 9.6],
            [-0.4, 6.4],
            [-11.4, 1.6],
          ],
          0.9,
          0.18
        ),
        TEAL,
        [0, 0, z * 7.85]
      );
      s.within([4.6, 7.2, z * 9.9], [Math.PI / 2, 0, 0], () => {
        s.add(
          crisp(ring(6.4, 0.62, 24, 5).rotateX(Math.PI / 2)),
          round(24, CREAM, RED)
        );
        s.add(
          ring(7.02, 0.3, 24, 3).rotateX(Math.PI / 2),
          metal(0x59626c, 0.3)
        );
        for (let i = 0; i < 8; i += 1)
          s.within([0, 0, 0], [0, (i / 8) * Math.PI * 2, 0], () =>
            s.add(new BoxGeometry(5.4, 0.62, 0.8), CREAM, [3.6, 0, 0])
          );
        s.add(
          lathe(
            [
              [0, -1.2],
              [1.5, -1],
              [1.5, 0.8],
              [0.9, 1.3],
              [0, 1.4],
            ],
            12,
            0.7
          ),
          GOLD,
          [0, 0, 0],
          [1, z, 1]
        );
      });
    }
  },
  { cell: 0.7 }
);

export const lanes = fun(
  (s, glow) => {
    const TOP = 0.25;
    const [X, Z] = [30, 8];
    // Sixteen boards, each in lengths that never line up with the next.
    const PINE = [0xe0a860, 0xd49a52, 0xe8b56e, 0xcf9149];
    const strip = (from: number, to: number, deep: number) =>
      s.add(
        crisp(
          sheet(
            (u, v) => [from + (to - from) * u, TOP, Z - 2 * Z * v],
            deep,
            16,
            { thick: 0 }
          )
        ),
        (c, x, _y, z) => {
          const board = Math.floor(z + 20);
          const piece = Math.floor((x + 40 + board * 3.3) / 9);
          c.set(PINE[Math.floor(noise(board * 5.3, piece * 3.7, 1) * 3.99)]);
          // The run-up is walnut, the pins stand on maple.
          if (x < -16) c.multiplyScalar(0.62);
          else if (x > 14) c.lerp(c.clone().set(0xf6dcae), 0.55);
        }
      );
    strip(-X, -16, 5);
    strip(-16, 14, 10);
    strip(14, X, 5);
    s.add(beam(2 * X, 0.5, 2 * Z - 0.1), 0x6d4522, [0, TOP - 0.29, 0]);
    s.add(block(0.5, 0.12, 2 * Z), RED, [-16, TOP + 0.02, 0]);
    s.add(block(0.4, 0.12, 2 * Z), INK, [14, TOP + 0.02, 0]);
    // Seven arrows let into the floor, and the spots before them.
    for (let i = -3; i <= 3; i += 1) {
      const z = i * 2.1;
      s.add(
        slab(
          [
            [-0.62, -1.5],
            [0, -0.9],
            [0.62, -1.5],
            [0, 1.7],
          ],
          0.1,
          0
        ),
        i % 2 ? 0xc22b24 : 0x1c3f73,
        [4 - Math.abs(i) * 2.4, TOP + 0.02, z],
        1,
        [0, 0, -Math.PI / 2]
      );
      s.add(button(0.3, 0.06, 8), INK, [-12.5, TOP, z]);
    }
    for (const z of [-1, 1]) {
      s.add(
        sheet(
          (u, v) => {
            const a = Math.PI * (z > 0 ? v : 1 - v);
            return [
              X - 2 * X * u,
              TOP - 0.02 - 0.14 * Math.sin(a),
              z * (Z + 0.95 - 0.95 * Math.cos(a)),
            ];
          },
          6,
          6,
          { thick: 0 }
        ),
        0x3a3f4a
      );
      s.add(soft(2 * X, 0.9, 0.8, 0.22), 0x8e1c1c, [0, 0.4, z * (Z + 2.25)]);
      glow.add(beam(2 * X - 1.4, 0.12, 0.2), z > 0 ? 0xff6a4a : 0x35e0d8, [
        0,
        0.88,
        z * (Z + 2.25),
      ]);
      for (const x of [-X, X])
        s.add(soft(1.4, 1.5, 1.4, 0.3), GOLD, [x * 0.985, 0.7, z * (Z + 2.25)]);
    }
  },
  { cell: 0.6, grain: 0.1 }
);

export const goal = fun(
  (s) => {
    const [Z, H, BACK] = [12.45, 10.45, -6.5];
    const POST = 0xfdfcf6;
    const NET = 0xe8eef2;
    for (const z of [-1, 1]) {
      // Red bands low down, for whoever has to find it in a hurry.
      s.add(
        crisp(
          lathe(
            [0, 1.3, 2.6, 3.9, H].map((y): [number, number] => [0.45, y]),
            12
          )
        ),
        (c, _x, y) => c.set(y < 1.3 || (y > 2.6 && y < 3.9) ? RED : POST),
        [0, 0, z * Z]
      );
      s.add(ball(12, 8), POST, [0, H, z * Z], 0.45);
      s.add(
        limb(
          [
            [0, H - 0.1, z * Z],
            [-2, H - 0.15, z * Z],
            [-3, H - 0.9, z * Z],
            [BACK, 0.3, z * Z],
            [BACK + 0.6, 0.25, z * Z],
            [0, 0.25, z * Z],
          ],
          0.22,
          16,
          6
        ),
        0xb9c4cc
      );
    }
    s.add(drum(0.45, 0.45, 2 * Z, 12), POST, [0, H, 0], 1, [Math.PI / 2, 0, 0]);
    s.add(drum(0.2, 0.2, 2 * Z, 6), 0xb9c4cc, [BACK, 0.28, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
    // The net hangs from the bar, over the top and down, a bit slack.
    const down: [x: number, y: number][] = [
      [0, H],
      [-1.5, H - 0.12],
      [-2.9, H - 0.9],
      [-3.9, 7.4],
      [-4.75, 5.2],
      [-5.5, 3],
      [-6.1, 1.5],
      [BACK, 0.3],
    ];
    const at = (k: number, i: number, n: number): At => {
      const u = i / n;
      const slack = k > 0 && k < 7 ? 0.5 * Math.sin(Math.PI * u) : 0;
      return [down[k][0] - slack, down[k][1] - slack * 0.4, (u * 2 - 1) * Z];
    };
    const N = 18;
    for (let i = 1; i < N; i += 1)
      for (let k = 0; k < 7; k += 1)
        cord(s, at(k, i, N), at(k + 1, i, N), 0.06, NET);
    for (let k = 1; k < 7; k += 1)
      for (let i = 0; i < 6; i += 1)
        cord(s, at(k, i, 6), at(k, i + 1, 6), 0.06, NET);
    for (const z of [-Z, Z]) {
      for (const [x, y] of [
        [-1.5, H - 0.12],
        [-2.9, H - 0.9],
        [-4.3, 6.2],
        [-5.4, 3.2],
      ])
        cord(s, [x, y, z], [x, 0.3, z], 0.06, NET);
      for (const [x, y] of down.slice(3, 7))
        cord(s, [0, y, z], [x, y, z], 0.06, NET);
    }
  },
  { cell: 0.5, grain: 0.03 }
);

export const arch = fun(
  (s) => {
    const R = 2.2;
    const [Z, TOP] = [17 + R, 18 + R];
    // Up, over and down, in fat blown-up rings.
    const path: At[] = [
      [0, 0, -Z],
      [0, 5, -Z],
      [0, 10, -Z],
      [0, 15.4, -Z],
      [0, 18.8, -Z + 1.35],
      [0, TOP, -Z + 4.8],
      [0, TOP, -8],
      [0, TOP, 0],
      [0, TOP, 8],
      [0, TOP, Z - 4.8],
      [0, 18.8, Z - 1.35],
      [0, 15.4, Z],
      [0, 10, Z],
      [0, 5, Z],
      [0, 0, Z],
    ];
    const RINGS = 25;
    const g = limb(
      path,
      (u) => R * (0.9 + 0.1 * Math.abs(Math.sin(u * RINGS * Math.PI)) ** 0.6),
      RINGS * 3,
      12
    );
    // How far along the path each square is.
    const far = (y: number, z: number) => {
      let [best, where, run, all] = [Infinity, 0, 0, 0];
      const lens: number[] = [];
      for (let i = 0; i + 1 < path.length; i += 1) {
        const l = Math.hypot(
          path[i + 1][1] - path[i][1],
          path[i + 1][2] - path[i][2]
        );
        lens.push(l);
        all += l;
      }
      for (let i = 0; i + 1 < path.length; i += 1) {
        const [a, b] = [path[i], path[i + 1]];
        const t = Math.min(
          1,
          Math.max(
            0,
            ((y - a[1]) * (b[1] - a[1]) + (z - a[2]) * (b[2] - a[2])) /
              lens[i] ** 2
          )
        );
        const d = Math.hypot(
          a[1] + (b[1] - a[1]) * t - y,
          a[2] + (b[2] - a[2]) * t - z
        );
        if (d < best) [best, where] = [d, run + t * lens[i]];
        run += lens[i];
      }
      return where / all;
    };
    s.add(crisp(g), (c, _x, y, z) =>
      c.set(Math.floor(far(y, z) * RINGS - 1e-4) % 2 ? CREAM : RED)
    );
    // The chequered band, on both faces.
    for (const x of [-1, 1]) {
      s.add(soft(0.5, 3.5, 25, 0.2), INK, [x * 2.15, TOP, 0]);
      s.add(
        crisp(new PlaneGeometry(24, 3, 24, 3)),
        (c, u, v) =>
          c.set(
            (Math.floor(u + 50) + Math.floor(v + 50.5)) % 2 ? INK : 0xffffff
          ),
        [x * 2.43, TOP, 0],
        1,
        [0, (x * Math.PI) / 2, 0]
      );
    }
    for (const z of [-1, 1]) {
      // Feet, tied down.
      s.add(soft(6.4, 1.1, 5.6, 0.4), TEAL, [0, 0.5, z * Z]);
      for (const x of [-1, 1]) {
        cord(
          s,
          [x * 1.9, 13, z * (Z + 0.8)],
          [x * 8, 0.3, z * (Z + 4)],
          0.08,
          0xf0e3c4
        );
        s.add(
          drum(0.16, 0.22, 1.2, 6),
          0xffb21e,
          [x * 8, 0.45, z * (Z + 4)],
          1,
          [z * 0.3, 0, x * -0.4]
        );
      }
    }
    // What blows it up, humming away behind.
    s.within([-6.4, 0, Z], [0, 0, 0], () => {
      s.add(soft(3.2, 3, 3, 0.4), 0xffb21e, [0, 1.7, 0]);
      for (const z of [-1, 1])
        s.add(beam(3.6, 0.3, 0.4), INK, [0, 0.15, z * 1.1]);
      s.add(ring(1.05, 0.16, 16, 5), INK, [0, 1.75, 1.52]);
      s.add(
        button(1, 0.05, 14).rotateX(Math.PI / 2),
        0x15171c,
        [0, 1.75, 1.49]
      );
      for (let i = 0; i < 4; i += 1)
        s.add(beam(1.9, 0.16, 0.1), 0xc4ccd2, [0, 1.75, 1.58], 1, [
          0,
          0,
          (i * Math.PI) / 4,
        ]);
      s.add(
        limb(
          [
            [-0.8, 3.1, 0],
            [0, 3.9, 0],
            [0.9, 3.1, 0],
          ],
          0.16,
          5,
          5
        ),
        INK
      );
      s.add(
        limb(
          [
            [1.4, 1.7, 0],
            [2.8, 1.8, 0],
            [4.9, 2.3, 0],
          ],
          (u) => 0.95 + 0.08 * Math.sin(u * 40),
          9,
          9
        ),
        TEAL
      );
    });
  },
  { cell: 0.8, grain: 0.05 }
);
