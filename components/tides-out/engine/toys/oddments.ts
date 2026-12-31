import { BoxGeometry, SphereGeometry } from "three";
import {
  ball,
  beam,
  BRASS,
  CHROME,
  crisp,
  dice,
  drum,
  GOLD,
  hoop,
  lathe,
  limb,
  patchy,
  sheet,
  smooth,
  type At,
} from "../models/kit";
import { button, mould, patch, slab, soft, toy } from "./bits";

/** What the sea was hiding: big daft things to send flying. */

export const duck = toy(
  "duck",
  (s) => {
    const [YELLOW, BILL] = [0xffc814, 0xf0590f];
    s.add(
      mould(ball(14, 9), (v) => {
        const tail = Math.max(0, -v.x - 0.25);
        v.set(
          v.x * 3.9,
          Math.max(-0.78, v.y) * 2.35 + tail * tail * 4.4,
          v.z * (3 - 1.7 * tail)
        );
      }),
      YELLOW,
      [-0.1, 1.85, 0]
    );
    s.add(ball(12, 9), YELLOW, [1.5, 5.3, 0], [2, 1.95, 1.9]);
    // A curl on top, and a bill with something to say.
    s.add(
      limb(
        [
          [1.2, 7, 0],
          [0.9, 7.5, 0],
          [0.3, 7.5, 0],
        ],
        [0.36, 0.08],
        3,
        5
      ),
      YELLOW
    );
    for (const [y, t, k, paint] of [
      [5, -0.05, 1, BILL],
      [4.68, -0.3, 0.8, 0xd3440a],
    ])
      s.add(
        mould(ball(9, 5), (v) =>
          v.set(
            v.x * 1.15 + 0.6,
            v.y * 0.36 + 0.24 * Math.max(0, v.x) ** 2,
            v.z * (1.2 - 0.1 * v.x)
          )
        ),
        paint,
        [2.65, y, 0],
        k,
        [0, 0, t]
      );
    for (const z of [-1, 1]) {
      s.add(ball(7, 5), 0x101014, [2.92, 5.85, z * 0.86], [0.3, 0.42, 0.34]);
      s.add(ball(4, 3), 0xffffff, [3.2, 5.84, z * 0.8], 0.1);
      // It has seen all this before.
      s.add(
        mould(ball(7, 4), (v) => v.set(v.x, Math.max(0, v.y), v.z)),
        0xe0a808,
        [2.88, 5.9, z * 0.86],
        [0.42, 0.5, 0.46],
        [z * -0.12, 0, -0.2]
      );
      s.add(
        mould(ball(9, 5), (v) =>
          v.set(
            v.x * 1.9,
            v.y * 0.95 + 0.9 * Math.max(0, -v.x) ** 2,
            v.z * 0.42
          )
        ),
        0xffd63a,
        [-0.5, 2.7, z * 2.72],
        1,
        [z * -0.2, 0, 0]
      );
    }
  },
  { cell: 0.4, grain: 0.03, shade: [0.72, 0.4, 0.2] }
);

export const piano = toy(
  "piano",
  (s) => {
    const [BLACK, SHINE] = [0x17181f, 0x2a2d38];
    // Seen from above: the keys along +x, the long side to -z.
    const side = (k: number): [number, number][] =>
      (
        [
          [-5.3, 2.4],
          [5.3, 2.4],
          [5.3, -1.6],
          [4.9, -4.4],
          [3.4, -5.4],
          [1.7, -4.9],
          [0.5, -3.2],
          [-1.2, -2.1],
          [-3.6, -1.6],
          [-5.3, -0.4],
        ] as [number, number][]
      ).map(([a, b]): [number, number] => [a * k, (b + 1.2) * k - 1.2]);
    const flat = (k: number, depth: number, bevel: number) =>
      slab(side(k), depth, bevel).rotateZ(-Math.PI / 2);
    // The case, the gold inside it, and strings.
    s.add(flat(1, 1.8, 0.16), BLACK, [0, 3, 0]);
    s.add(flat(0.9, 0.2, 0), GOLD, [0, 3.86, 0]);
    for (let i = 0; i < 7; i += 1)
      s.add(beam(2.7 + i * 0.68, 0.06, 0.07), 0xf6e3a8, [
        1.6 - (2.7 + i * 0.68) / 2,
        4,
        3.6 - i * 1.15,
      ]);
    // The lid, propped open on its long side.
    s.within([0, 3.95, -5.2], [-0.62, 0, 0], () => {
      s.add(flat(1, 0.22, 0.06), SHINE, [0, 0, 5.2]);
    });
    s.strut([0.6, 3.9, 3.9], [0.4, 7.4, 0.6], 0.16, 0.16, BRASS);
    // The keys.
    s.add(soft(1.9, 0.8, 11, 0.14), BLACK, [3.1, 2.5, 0]);
    s.add(soft(1.5, 0.34, 9.6, 0.05), 0xfcf8ec, [3.24, 3, 0]);
    for (const z of [-1, 1])
      s.add(soft(1.8, 0.8, 0.7, 0.12), BLACK, [3.14, 3.02, z * 5.14]);
    for (let i = 0; i < 14; i += 1) {
      const z = (i - 6.5) * 0.69;
      if (i % 7 !== 2 && i % 7 !== 6)
        s.add(new BoxGeometry(0.86, 0.2, 0.34), 0x0c0c10, [2.96, 3.24, z]);
      else s.add(new BoxGeometry(1.44, 0.02, 0.05), 0x8f8a7c, [3.24, 3.175, z]);
    }
    // Somebody's music.
    s.add(soft(0.14, 1.3, 3.6, 0.05), SHINE, [1.5, 4.6, 0], 1, [0, 0, 0.3]);
    for (const z of [-0.72, 0.72])
      s.add(
        new BoxGeometry(0.04, 1.1, 1.3),
        0xfdf9ee,
        [1.62, 4.68, z],
        1,
        [0, 0, 0.3]
      );
    for (const [x, z] of [
      [2.5, 4.4],
      [2.5, -4.4],
      [-3, -3.4],
    ]) {
      s.add(drum(0.34, 0.6, 1.9, 7), BLACK, [x, 1.3, z]);
      s.add(drum(0.34, 0.34, 0.4, 7), BRASS, [x, 0.2, z]);
    }
  },
  { cell: 0.45, grain: 0.04 }
);

export const toilet = toy(
  "toilet",
  (s) => {
    const [CHINA, SEAT] = [0xf5f7f6, 0xc78a4a];
    // An egg from above: `r` round it, `x` along it.
    const egg = (a: number, r: number): [number, number] => [
      Math.cos(a) * r * (Math.cos(a) > 0 ? 1.3 : 0.95),
      Math.sin(a) * r,
    ];
    const line: [r: number, y: number, x: number][] = [
      [0.1, 2.6, 1.5],
      [1.9, 3.4, 1.5],
      [2.5, 5.1, 1.5],
      [3.1, 5.2, 1.5],
      [3.15, 4.7, 1.5],
      [2.5, 3.3, 1.2],
      [1.55, 1.9, 0.3],
      [1.55, 1.1, 0.1],
      [2.1, 0.3, 0.2],
      [2.1, 0, 0.2],
    ];
    s.add(
      sheet(
        (u, v) => {
          const [r, y, x] =
            line[Math.round(Math.min(1, Math.max(0, v)) * (line.length - 1))];
          const [a, b] = egg(u * Math.PI * 2, r);
          return [a + x, y, b];
        },
        16,
        line.length - 1,
        { thick: 0, isLoop: true, angle: 0.8 }
      ),
      CHINA
    );
    s.add(
      mould(button(1, 0.1, 14), (v) => {
        const [x, z] = egg(Math.atan2(v.z, v.x), Math.hypot(v.x, v.z) * 2.15);
        v.set(x + 1.5, 4.1 + v.y, z);
      }),
      0x3fb7e0
    );
    // The seat, and the lid up against the tank.
    s.add(
      mould(hoop(2.6, 0.5, 16, 5).rotateX(Math.PI / 2), (v) => {
        const [x, z] = egg(Math.atan2(v.z, v.x), Math.hypot(v.x, v.z));
        v.set(x + 1.5, 5.4 + v.y * 0.55, z);
      }),
      SEAT
    );
    s.add(
      mould(button(1, 0.1, 14), (v) => {
        const [x, z] = egg(Math.atan2(v.z, v.x), Math.hypot(v.x, v.z) * 2.95);
        v.set(v.y * 4, x + 8.2, -z);
      }),
      SEAT,
      [-0.1, 0, 0],
      1,
      [0, 0, 0.12]
    );
    s.add(soft(2.3, 5, 6.4, 0.4), CHINA, [-2.7, 7.4, 0]);
    s.add(soft(2.7, 0.75, 7, 0.26), CHINA, [-2.7, 10.15, 0]);
    s.add(soft(3, 2.2, 3, 0.35), CHINA, [-1.7, 4.2, 0]);
    s.add(beam(0.4, 0.4, 0.4), CHROME, [-1.45, 9, 2.4]);
    s.add(beam(0.24, 0.3, 1.3), CHROME, [-1.2, 8.9, 2.0], 1, [0.35, 0, 0]);
    // A spare roll, for a long day out.
    s.add(
      crisp(
        lathe(
          [
            [0.86, 0],
            [0.86, 1.05],
            [0.34, 1.05],
            [0.34, 0.7],
          ],
          10,
          0.7
        )
      ),
      0xfffdf6,
      [-2.7, 10.5, -2]
    );
  },
  { cell: 0.45, grain: 0.03 }
);

export const dino = toy(
  "dino",
  (s) => {
    const [GREEN, DARK, BELLY] = [0x3f9a3c, 0x246b2f, 0xd9dd96];
    // One long thing from the tip of its tail to its neck.
    s.add(
      crisp(
        limb(
          [
            [-6.6, 3.4, 0.5],
            [-4.6, 2.9, 0.3],
            [-2.4, 3.5, 0],
            [-0.2, 4.4, 0],
            [1.4, 5.6, 0],
            [2.1, 7, 0],
          ],
          (u) =>
            u < 0.62
              ? 0.12 + 1.75 * smooth(-0.1, 0.62, u) ** 1.4
              : 1.87 - 0.85 * smooth(0.62, 1, u),
          12,
          9
        )
      ),
      (c, x, y, _z, nx, ny) => {
        c.set(Math.floor(x * 1.15 + 40) % 2 ? GREEN : 0x378c38);
        if (ny + 0.35 * -nx < -0.62 || (nx > 0.72 && y > 3)) c.set(BELLY);
      }
    );
    s.add(
      mould(ball(10, 7), (v) =>
        v.set(v.x * (1.75 + 0.2 * v.x), v.y * (1.1 - 0.3 * v.x), v.z * 1.25)
      ),
      GREEN,
      [3, 7.75, 0]
    );
    s.add(
      mould(ball(8, 5), (v) => v.set(v.x * 1.7, v.y * 0.45, v.z * 1.05)),
      GREEN,
      [2.95, 6.5, 0],
      1,
      [0, 0, -0.28]
    );
    s.add(ball(6, 3), 0xb52d3c, [2.95, 6.9, 0], [1.6, 0.4, 0.9], [0, 0, -0.14]);
    for (const z of [-1, 1]) {
      for (let i = 0; i < 4; i += 1)
        s.add(drum(0, 0.17, 0.55, 4), 0xfffbea, [
          3 + 1.72 * Math.cos(0.22 + i * 0.36),
          6.98 - i * 0.03,
          z * 1.08 * Math.sin(0.22 + i * 0.36),
        ]);
      s.add(ball(6, 4), 0xffd83a, [2.75, 8.45, z * 0.92], [0.42, 0.46, 0.34]);
      s.add(ball(5, 3), 0x0e1010, [2.98, 8.45, z * 1.12], [0.16, 0.34, 0.16]);
      s.add(beam(1, 0.26, 0.4), DARK, [2.75, 8.86, z * 0.98], 1, [0, 0, -0.35]);
      // Those arms.
      s.add(
        limb(
          [
            [1.7, 5.4, z * 1.05],
            [2.5, 4.9, z * 1.3],
            [2.95, 5.2, z * 1.1],
          ],
          [0.32, 0.16],
          2,
          5
        ),
        GREEN
      );
      // And those legs.
      s.add(
        limb(
          [
            [-0.7, 4.1, z * 0.95],
            [0.3, 2.8, z * 1.35],
            [-0.1, 1.5, z * 1.65],
            [0.05, 0.35, z * 1.65],
          ],
          (u) => 1.35 - 0.9 * smooth(0.12, 0.66, u),
          5,
          6
        ),
        GREEN
      );
      s.add(soft(2.1, 0.6, 1.4, 0.22), GREEN, [0.5, 0.32, z * 1.65]);
      for (const k of [-1, 0, 1])
        s.add(
          drum(0.2, 0, 0.6, 4),
          0xfffbea,
          [1.7, 0.24, z * 1.65 + k * 0.42],
          1,
          [0, 0, -Math.PI / 2]
        );
    }
    // Plates down its back.
    const back: [number, number, number][] = [
      [1.25, 8.05, 0.75],
      [0.5, 6.95, 0.95],
      [-0.7, 6.2, 1.1],
      [-2, 5.4, 1],
      [-3.3, 4.55, 0.8],
      [-4.5, 3.85, 0.6],
    ];
    back.forEach(([x, y, r], i) =>
      s.add(
        drum(r, 0, r * 1.6, 4),
        0xf0801e,
        [x - 0.1, y + r * 0.25, i > 3 ? 0.14 : 0],
        [1, 1, 0.26],
        [0, 0, i < 2 ? 0.95 : 0.55]
      )
    );
  },
  { cell: 0.4, grain: 0.08 }
);

export const cow = toy(
  "cow",
  (s) => {
    const [WHITE, BLACK, PINK] = [0xfaf7ee, 0x1c1b1f, 0xf09aa8];
    // A barrel of a cow.
    const on = (x: number, y: number, z: number, k: number): At => {
      const box = 1 / Math.pow(x ** 4 + y ** 4 + z ** 4, 0.25);
      const f = (0.45 + 0.55 * box) * k;
      return [x * f * 3.7, y * f * 2.1, z * f * 2.25];
    };
    s.within([-0.7, 4.5, 0], [0, 0, 0.04], () => {
      s.add(
        mould(ball(12, 8).rotateZ(Math.PI / 2), (v) =>
          v.set(...on(v.x, v.y, v.z, 1))
        ),
        WHITE
      );
      const roll = dice(4);
      for (const [x, y, z, r] of [
        [-0.75, 0.55, 0.5, 0.42],
        [0.4, 0.75, 0.7, 0.55],
        [-0.3, 0.9, -0.7, 0.55],
        [0.75, 0.3, -0.8, 0.36],
        [-1, 0.3, -0.35, 0.34],
      ]) {
        const [a, b] = [roll() * 6, roll() * 6];
        s.add(
          patch(
            on,
            [x, y, z],
            r,
            (t) => 1 + 0.22 * Math.sin(t * 2 + a) + 0.14 * Math.sin(t * 3 + b),
            8
          ),
          BLACK
        );
      }
    });
    s.add(ball(7, 4), PINK, [-2.3, 2.5, 0], [0.95, 0.72, 0.9]);
    for (const [x, z] of [
      [1.6, 1.22],
      [1.6, -1.22],
      [-2.95, 1.22],
      [-2.95, -1.22],
    ]) {
      s.add(
        crisp(
          lathe(
            [
              [0, 0],
              [0.66, 0],
              [0.55, 0.7],
              [0.66, 3],
              [0.4, 3.6],
            ],
            7,
            0.8
          )
        ),
        (c, _x, y) => c.set(y < 0.72 ? BLACK : WHITE),
        [x, 0, z]
      );
    }
    // A face that has just seen a car coming.
    s.add(
      limb(
        [
          [1.9, 5.2, 0],
          [2.9, 6, 0],
          [3.6, 6.6, 0],
        ],
        [1.35, 1],
        2,
        8
      ),
      WHITE
    );
    s.add(
      mould(ball(9, 6), (v) =>
        v.set(v.x * 1.55, v.y * 1.25 - 0.3 * v.x, v.z * (1.25 - 0.2 * v.x))
      ),
      WHITE,
      [3.7, 6.7, 0]
    );
    s.add(ball(8, 6), PINK, [5, 6.1, 0], [0.75, 0.8, 1.1]);
    for (const z of [-1, 1]) {
      s.add(ball(4, 3), 0x8a3a4a, [5.62, 6.3, z * 0.42], [0.14, 0.2, 0.17]);
      s.add(ball(7, 4), 0xffffff, [4.42, 7.4, z * 0.62], [0.46, 0.58, 0.5]);
      s.add(ball(5, 3), 0x0c0c10, [4.78, 7.4, z * 0.6], [0.16, 0.24, 0.22]);
      s.add(
        mould(ball(6, 4), (v) =>
          v.set(v.x * 0.34, v.y * 0.55, z * (v.z + 1) * 0.75)
        ),
        z > 0 ? BLACK : WHITE,
        [3.3, 7.3, z * 1],
        1,
        [z * 0.25, 0, 0]
      );
      s.add(
        limb(
          [
            [3.4, 7.7, z * 0.6],
            [3.4, 8.2, z * 1],
            [3.55, 8.7, z * 0.95],
          ],
          [0.27, 0.07],
          2,
          5
        ),
        0xd9c08a
      );
    }
    s.add(
      limb(
        [
          [-4.2, 5.6, 0],
          [-5, 5.4, 0.1],
          [-5.1, 4, 0.2],
          [-4.95, 3, 0.2],
        ],
        [0.2, 0.13],
        4,
        3
      ),
      WHITE
    );
    s.add(ball(5, 4), BLACK, [-4.95, 2.7, 0.2], [0.34, 0.6, 0.34]);
  },
  { cell: 0.4, grain: 0.05 }
);

export const pizza = toy(
  "pizza",
  (s) => {
    // One slice short of a pizza.
    const GONE = 0.8;
    const T = Math.PI * 2 - GONE;
    const N = 18;
    const at = (u: number, r: number): [number, number] => {
      const a = GONE * 0.5 + u * T;
      return [Math.cos(a) * r, Math.sin(a) * r];
    };
    const line: [number, number][] = [
      [0.05, 0.5],
      [2.2, 0.56],
      [3.85, 0.5],
      [3.95, 0.86],
      [4.2, 0.98],
      [4.5, 0.62],
      [4.4, 0.16],
      [4, 0],
      [0.05, 0],
    ];
    s.add(
      crisp(
        sheet(
          (u, v) => {
            const k = Math.round(Math.min(1, Math.max(0, v)) * 8);
            const [r, y] = line[k];
            // The crust is lumpy, and the cheese ran.
            const lump = k > 2 && k < 6 ? 0.12 * Math.sin(u * 47) : 0;
            const [x, z] = at(u, r + (k === 2 ? 0.16 * Math.sin(u * 60) : 0));
            return [x, y + lump, z];
          },
          N,
          8,
          { thick: 0, angle: 0.7 }
        )
      ),
      (c, x, y, z, _nx, ny) => {
        const r = Math.hypot(x, z);
        c.set(r > 3.88 || ny < -0.3 ? 0xc27a34 : 0xffc53d);
        if (r > 3.88 && y > 0.8) c.set(0xd9984a);
      }
    );
    // The cut sides: base, sauce and cheese.
    for (const u of [0, 1])
      s.within([0, 0, 0], [0, -GONE * 0.5 - u * T, 0], () => {
        s.add(new BoxGeometry(3.9, 0.3, 0.06), 0xe3b571, [1.98, 0.17, 0]);
        s.add(new BoxGeometry(3.9, 0.14, 0.08), 0xc23a1c, [1.98, 0.37, 0]);
        s.add(ball(6, 4), 0xf0cf94, [4.16, 0.48, 0], [0.34, 0.5, 0.16]);
      });
    const roll = dice(12);
    for (let i = 0; i < 12; i += 1) {
      const isIn = i < 4;
      const u = isIn ? (i + 0.5) / 4 : (i - 3.5) / 8;
      const [x, z] = at(u, isIn ? 1.45 : 3);
      s.add(
        button(0.68, 0.16, 8),
        i % 3 ? 0xbf2a1b : 0xd23a24,
        [x, 0.5, z],
        1,
        [roll() * 0.12, roll(), 0]
      );
      const [p, q] = at(u + (isIn ? 0.12 : 0.062), isIn ? 2.3 : 2.4 + roll());
      s.add(
        i % 2
          ? hoop(0.24, 0.1, 6, 3).rotateX(Math.PI / 2)
          : drum(0.38, 0.1, 0.12, 4),
        i % 2 ? 0x24202a : 0x3d8f35,
        [p, 0.62, q],
        i % 2 ? 1 : [1.3, 1, 0.7],
        [0, roll() * 6, 0]
      );
    }
  },
  { cell: 0.25, grain: 0.18 }
);

export const sofa = toy(
  "sofa",
  (s) => {
    const [RED, PALE] = [0xb3202f, 0xd03a45];
    s.add(soft(5, 1.7, 10.4, 0.3), RED, [0.2, 1.5, 0]);
    s.add(soft(1.5, 4.7, 10, 0.55), RED, [-2.2, 3.6, 0], 1, [0, 0, 0.12]);
    // Buttons, up its back.
    for (let i = 0; i < 4; i += 1)
      s.add(button(0.2, 0.1, 6), GOLD, [-3.02, 4.2, (i - 1.5) * 2.3], 1, [
        0,
        0,
        Math.PI / 2 + 0.12,
      ]);
    for (const z of [-1, 1]) {
      s.add(
        soft(3.7, 1.25, 4.3, 0.42),
        PALE,
        [0.75, 2.75, z * 2.12],
        1,
        [0, 0, 0.03]
      );
      s.add(
        soft(1.2, 2.7, 4.2, 0.45),
        PALE,
        [-1.2, 4.35, z * 2.12],
        1,
        [0, 0, 0.2]
      );
      s.add(soft(5.4, 2.7, 1.2, 0.3), RED, [0.1, 2, z * 4.85]);
      // Fat rolled arms with a gold stud in the end.
      s.add(drum(0.86, 0.86, 5.6, 12), PALE, [0.1, 3.55, z * 4.75], 1, [
        0,
        0,
        -Math.PI / 2,
      ]);
      s.add(button(0.36, 0.1, 8), GOLD, [2.88, 3.55, z * 4.75], 1, [
        0,
        0,
        -Math.PI / 2,
      ]);
      for (const x of [-2, 2.3])
        s.add(drum(0.22, 0.36, 0.8, 6), 0x4d2c14, [x, 0.4, z * 4.6]);
    }
    s.add(
      soft(0.75, 1.9, 1.9, 0.3),
      patchy(0x1fa3b0, 0x27b5c0, 1),
      [0.1, 4.1, -3],
      1,
      [0.3, 0.35, 0.5]
    );
    // One spring has had enough.
    const coil = Array.from({ length: 13 }, (_, i): At => {
      const a = i * 1.35;
      return [
        0.9 + Math.cos(a) * 0.42 + i * 0.03,
        3.2 + i * 0.165,
        1.9 + Math.sin(a) * 0.42,
      ];
    });
    s.add(limb(coil, 0.09, 24, 3), CHROME);
  },
  { cell: 0.4, grain: 0.07 }
);

export const beachball = toy(
  "ball",
  (s) => {
    const PANELS = [0xe5281f, 0xfffaf0, 0x1f66d6, 0xfffaf0, 0xffc21a, 0xfffaf0];
    s.within([0, 6, 0], [0.9, 0, -0.4], () => {
      PANELS.forEach((c, i) =>
        s.add(
          new SphereGeometry(6, 4, 14, (i / 6) * Math.PI * 2, Math.PI / 3),
          c
        )
      );
      for (const y of [-1, 1])
        s.add(
          patch(
            (a, b, c, k) => [a * 6 * k, b * 6 * k, c * 6 * k],
            [0.001, y, 0],
            0.22,
            () => 1,
            12,
            0.012
          ),
          0xe5281f
        );
      s.add(button(0.3, 0.12, 7), 0xfffaf0, [0, 5.96, 0]);
    });
  },
  { grain: 0.03, shade: [0.7, 0.7, 0.7] }
);
