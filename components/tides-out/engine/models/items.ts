import { Color, type BufferGeometry } from "three";
import {
  ball,
  beam,
  bend,
  BRASS,
  blob,
  crease,
  crisp,
  dice,
  drum,
  fade,
  GOLD,
  heap,
  hoop,
  lathe,
  limb,
  noise,
  patchy,
  plain,
  rope,
  ROPE,
  rusty,
  Sculpt,
  sheet,
  smooth,
  strap,
  eye,
  type At,
  type Model,
  type Tint,
} from "./kit";
import { star } from "./props";
import { rivalcart1, rivalcart2, rivalcart3, thiefbuggy } from "./rivals";

/** What is picked up, carried, driven through and driven on. */

const small = { cell: 0.2, grain: 0.15 };

const [ROSE, SEAGREEN, MILK] = [
  new Color(0xf0a0b4),
  new Color(0x9ad8d8),
  new Color(0xfffaf2),
];
/** Mother of pearl: pink one way, green the other, white where it shines. */
export const PEARL: Tint = (c, x, y, z, nx, ny, nz) => {
  c.lerpColors(ROSE, SEAGREEN, 0.5 + 0.5 * Math.sin(nx * 2.6 + nz * 3.4));
  c.lerp(MILK, 0.2 + 0.75 * smooth(-0.2, 0.8, ny));
};

function pearl(): Model {
  const s = new Sculpt().add(ball(20, 14), PEARL, [0, 1.1, 0], 1.1);
  return { body: s.done({ ...small, grain: 0 }) };
}

function bigpearl(): Model {
  const s = new Sculpt();
  s.add(ball(26, 18), PEARL, [0.1, 2.5, 0], 1.95);
  // On half a giant clam.
  const clam = (u: number, v: number): At => {
    const a = (u - 0.5) * 6.283;
    const wave = 0.32 * Math.cos(a * 7) * v * v;
    const r = 2.7 * Math.sin(v * 1.5) * (1 + 0.1 * Math.cos(a * 7) * v);
    return [Math.cos(a) * r * 0.86, 0.1 + 1.6 * v * v + wave, -Math.sin(a) * r];
  };
  s.add(
    sheet(clam, 42, 6, { thick: 0.16, isLoop: true, angle: 1 }),
    (c, x, y, z, nx, ny) =>
      ny > 0
        ? c.set(0xf3d8cf)
        : c.lerpColors(
            new Color(0x9a7a5c),
            new Color(0xd9c4a0),
            smooth(0, 1.8, y)
          )
  );
  return { body: s.done({ cell: 0.28, grain: 0.12 }) };
}

/** A gold piece, its face along +y, 1 in radius, an anchor on it. */
function piece(s: Sculpt, at: At, r: number, turn: At, isPlain = false): void {
  if (isPlain) {
    s.add(drum(1, 1, 0.24, 9), GOLD, at, r, turn);
    return;
  }
  s.within(
    at,
    turn,
    () => {
      s.add(
        lathe(
          [
            [0, -0.1],
            [0.84, -0.1],
            [0.88, -0.14],
            [1, -0.12],
            [1, 0.12],
            [0.88, 0.14],
            [0.84, 0.1],
            [0, 0.1],
          ],
          26,
          0.5
        ),
        GOLD
      );
      const dark = plain(0xa86a10);
      for (const up of [1, -1]) {
        const y = 0.12 * up;
        s.add(beam(1.05, 0.07, 0.13), dark, [-0.02, y, 0]);
        s.add(beam(0.13, 0.07, 0.6), dark, [0.32, y, 0]);
        s.add(hoop(0.12, 0.045, 8, 4), dark, [0.6, y, 0], 1, [
          Math.PI / 2,
          0,
          0,
        ]);
        s.add(hoop(0.42, 0.065, 12, 4, 2.6), dark, [-0.08, y, 0], 1, [
          Math.PI / 2,
          0,
          Math.PI - 1.3,
        ]);
      }
    },
    r
  );
}

function coin(): Model {
  const s = new Sculpt();
  piece(s, [0, 1.3, 0], 1.3, [0, 0, -Math.PI / 2]);
  // Its anchor hangs the right way up on the +x face.
  return { body: s.done({ ...small, cell: 0.12 }) };
}

const ingot = (long: number): BufferGeometry =>
  crease(
    bend(beam(long, 0.62, 0.95, { worn: 0.12 }), (v) => {
      const k = v.y > 0 ? 0.78 : 1;
      v.z *= k;
      v.x *= v.y > 0 ? 0.9 : 1;
    }),
    0.3
  );

function goldbar(): Model {
  const s = new Sculpt();
  s.add(ingot(2.5), GOLD, [0, 0.31, 0.55], 1, [0, Math.PI / 2 + 0.1, 0]);
  s.add(ingot(2.5), GOLD, [0.9, 0.31, 0], 1, [0, Math.PI / 2 - 0.06, 0]);
  s.add(ingot(2.5), GOLD, [0.35, 0.94, 0.2], 1, [0, 0.5, 0]);
  return { body: s.done({ ...small, shade: [0.42, 0.25, 0.1] }) };
}

const GEMS = [0xd01f45, 0x1f9f6a, 0x2a62d8, 0x9a3bd0];
function gem(s: Sculpt, at: At, r: number, hex: number, turn: At = [0, 0, 0]) {
  s.add(
    lathe(
      [
        [0, -0.9],
        [0.95, 0],
        [0.95, 0.12],
        [0.6, 0.45],
        [0, 0.45],
      ],
      7,
      0.2
    ),
    (c, _x, _y, _z, nx, ny, nz) =>
      c
        .set(hex)
        .lerp(
          MILK,
          0.55 * Math.max(0, Math.sin(nx * 5 + ny * 4 + nz * 3)) ** 3
        ),
    at,
    r,
    turn
  );
}

/** A king's crown, 1 in radius and about 1.3 high, its foot at 0. */
export function addCrown(
  s: Sculpt,
  at: At,
  size: number,
  turn: At = [0, 0, 0]
) {
  s.within(
    at,
    turn,
    () => {
      s.add(
        sheet(
          (u, v) => {
            const a = u * Math.PI * 2;
            const point = Math.abs(((u * 5) % 1) * 2 - 1);
            const top = 0.42 + 0.72 * point ** 1.4;
            const r = 0.86 + 0.2 * v * top;
            return [Math.cos(a) * r, v * top, -Math.sin(a) * r];
          },
          40,
          3,
          { thick: 0.07, isLoop: true, angle: 0.8 }
        ),
        GOLD
      );
      for (const y of [0.06, 0.34])
        s.add(hoop(0.9 + y * 0.12, 0.075, 30, 5), GOLD, [0, y, 0], 1, [
          Math.PI / 2,
          0,
          0,
        ]);
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        const b = a + Math.PI / 5;
        s.add(
          ball(9, 7),
          PEARL,
          [Math.cos(a) * 1.08, 1.2, Math.sin(a) * 1.08],
          0.13
        );
        gem(
          s,
          [Math.cos(b) * 0.97, 0.22, Math.sin(b) * 0.97],
          0.15,
          GEMS[i % 4],
          [0, -b, -Math.PI / 2]
        );
      }
      // The red velvet in it.
      s.add(
        ball(14, 8),
        patchy(0x7c1024, 0xa81f38, 0.4),
        [0, 0.12, 0],
        [0.82, 0.62, 0.82]
      );
    },
    size
  );
}

function crown(): Model {
  const s = new Sculpt();
  addCrown(s, [0, 0, 0], 1.45);
  return { body: s.done({ ...small, shade: [0.4, 0.22, 0.12] }) };
}

function chest(): Model {
  const s = new Sculpt();
  const roll = dice(14);
  const wood = [0x6d4526, 0x7c5230, 0x5b3a20];
  const plankWall = (at: At, turn: At, long: number, high: number) =>
    s.within(at, turn, () => {
      for (let i = 0; i < 3; i += 1)
        s.add(
          beam(long, high / 3 - 0.03, 0.2),
          wood[(i + Math.round(long)) % 3],
          [0, ((i - 1) * high) / 3, 0]
        );
    });
  const [L, W, H] = [4.4, 2.8, 1.7];
  plankWall([W / 2, H / 2, 0], [0, Math.PI / 2, 0], L, H);
  plankWall([-W / 2, H / 2, 0], [0, Math.PI / 2, 0], L, H);
  plankWall([0, H / 2, L / 2], [0, 0, 0], W, H);
  plankWall([0, H / 2, -L / 2], [0, 0, 0], W, H);
  // The lid, thrown back.
  s.within([-W / 2 - 0.1, H, 0], [0, 0, 1.95], () => {
    s.add(
      sheet(
        (u, v) => {
          const a = (1 - u) * Math.PI;
          return [
            W / 2 + (Math.cos(a) * W) / 2,
            0.15 + Math.sin(a) * 0.95,
            (0.5 - v) * L,
          ];
        },
        8,
        2,
        { thick: 0.18, angle: 0.3 }
      ),
      (c, x) => c.set(wood[Math.floor(x * 2.6 + 9) % 3])
    );
    for (const z of [-L / 2 + 0.1, 0, L / 2 - 0.1])
      s.add(
        sheet(
          (u, v) => {
            const a = (1 - u) * Math.PI;
            return [
              W / 2 + (Math.cos(a) * (W + 0.16)) / 2,
              0.15 + Math.sin(a) * 1.04,
              z + (0.5 - v) * 0.4,
            ];
          },
          8,
          1,
          { thick: 0.1, angle: 0.5 }
        ),
        BRASS
      );
  });
  for (const x of [-W / 2, W / 2])
    for (const z of [-L / 2, L / 2]) {
      s.add(beam(0.5, H + 0.1, 0.34), BRASS, [x, H / 2, z]);
      s.add(beam(0.34, H + 0.1, 0.5), BRASS, [x, H / 2, z]);
    }
  s.add(beam(0.22, 0.8, 0.8), BRASS, [W / 2 + 0.1, H - 0.3, 0]);
  s.add(ball(8, 6), 0x1c1410, [W / 2 + 0.2, H - 0.3, 0], [0.1, 0.16, 0.1]);
  // Full to the brim and over it.
  s.add(
    bend(heap(1.5, 2.3, 1.3, 9, 20), (v) => {
      v.y = Math.max(v.y, 0.1);
    }),
    GOLD,
    [0, H - 0.6, 0]
  );
  for (let i = 0; i < 30; i += 1) {
    const x = (roll() - 0.5) * 2.1;
    const z = (roll() - 0.5) * 3.7;
    const y = H + 0.55 * (1 - (x / 1.5) ** 2) * (1 - (z / 2.3) ** 2);
    piece(
      s,
      [x, y, z],
      0.34,
      [roll() * 1.4 - 0.7, roll() * 3, roll() * 1.4 - 0.7],
      true
    );
  }
  for (let i = 0; i < 5; i += 1)
    piece(
      s,
      [W / 2 + 0.5 + roll() * 0.7, 0.08, (roll() - 0.5) * 4],
      0.36,
      [0.1, 0, 0.12],
      true
    );
  gem(s, [0.5, H + 0.62, 0.9], 0.36, GEMS[0], [0.3, 0, -0.5]);
  gem(s, [0.7, H + 0.45, -0.5], 0.3, GEMS[1], [0.2, 0, -0.8]);
  gem(s, [0.1, H + 0.75, -1.2], 0.32, GEMS[2], [0.6, 0, 0]);
  s.add(ball(12, 9), PEARL, [0.55, H + 0.55, 0.2], 0.3);
  addCrown(s, [-0.25, H + 0.42, 0.25], 0.72, [0.25, 0, -0.3]);
  return {
    body: s.done({ cell: 0.22, grain: 0.25, shade: [0.32, 0.2, 0.12] }),
  };
}

/** A fish along +x, about 1 long before `shape`. */
function fish(
  tall: number,
  fat: number,
  skin: Tint,
  fins: number,
  tailFork: number,
  isBanded = false
): Sculpt {
  const s = new Sculpt();
  s.within([0, tall * 0.5 + 0.35, 0], [0, 0.0, 0], () => {
    const body = crease(
      bend(ball(14, 18).rotateZ(-Math.PI / 2), (v) => {
        // Blunt nose, narrow at the tail, and bent as it swims.
        const x = v.x;
        const f = x < 0 ? 1 - 0.78 * (-x) ** 1.5 : 1 - 0.1 * x;
        v.set(x * 1.3, v.y * f * tall * 0.5, v.z * f * fat * 0.5);
        v.z += 0.16 * Math.sin(x * 2.6 + 0.6);
      }),
      1.4
    );
    s.add(isBanded ? crisp(body) : body, skin);
    const fin = (
      points: At[],
      w: (u: number) => number,
      turn: At = [0, 0, 0]
    ) =>
      s.add(
        strap(points, w, 5, 0.035, 0.15),
        fade(-0.3, fins, 1.2, new Color(fins).lerp(MILK, 0.45).getHex()),
        [0, 0, 0],
        1,
        turn
      );
    // The tail, two lobes.
    for (const up of [1, -1])
      s.within([-1.18, 0, 0.12], [up * (Math.PI / 2), 0, 0], () =>
        s.add(
          strap(
            [
              [0.1, 0, 0],
              [-0.4, 0.06, -0.24 * tailFork],
              [-0.95, 0.16, -0.62 * tailFork],
            ],
            (u) => 0.1 + 0.26 * u,
            4,
            0.04
          ),
          fins
        )
      );
    // Back and belly fins, seen from the side.
    for (const up of [1, -1])
      s.add(
        sheet(
          (u, v) => {
            const x = 0.62 - 1.5 * u;
            const f = x < 0 ? 1 - 0.78 * (-x / 1.3) ** 1.5 : 1;
            const edge =
              up * tall * 0.5 * Math.sqrt(Math.max(0, 1 - (x / 1.3) ** 2)) * f;
            const out =
              up *
              (up > 0 ? 0.42 : 0.3) *
              Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.88)) ** 0.6;
            return [
              x - 0.3 * v,
              edge * 0.88 + out * v,
              0.16 * Math.sin((x / 1.3) * 2.6 + 0.6) +
                0.02 * Math.sin(u * 40) * v,
            ];
          },
          9,
          2,
          { thick: 0.05, angle: 1.2 }
        ),
        fade(up * tall * 0.4, fins, up * tall * 0.75, 0x1c1a26)
      );
    for (const side of [1, -1]) {
      fin(
        [
          [0.3, -0.1, side * fat * 0.42],
          [-0.05, -0.22, side * (fat * 0.42 + 0.3)],
          [-0.4, -0.3, side * (fat * 0.42 + 0.5)],
        ],
        (u) => 0.1 + 0.2 * u
      );
      eye(s, [0.86, tall * 0.1, side * fat * 0.27], 0.17, [0, -side * 1.15, 0]);
    }
    s.add(
      hoop(0.13, 0.045, 8, 4),
      new Color(fins).multiplyScalar(0.6).getHex(),
      [1.27, -tall * 0.06, 0.05],
      [1, 0.8, 1.4],
      [0, Math.PI / 2, 0]
    );
  });
  return s;
}
const fishy = { cell: 0.14, grain: 0.14, shade: [0.45, 0.4, 0.45] as At };

const fish1 = (): Model => ({
  body: fish(
    1.35,
    0.85,
    (c, x) => {
      const d = Math.min(...[0.72, -0.08, -0.92].map((b) => Math.abs(x - b)));
      c.set(d < 0.15 ? 0xfdf6e8 : d < 0.25 ? 0x1a1214 : 0xf0701a);
    },
    0xe8641a,
    0.7,
    true
  ).done(fishy),
});
const fish2 = (): Model => ({
  body: fish(
    1.75,
    0.6,
    (c, x, y) => {
      const swirl = Math.abs(y - 0.25 + 0.5 * Math.sin(x * 1.7));
      c.set(
        x < -0.85 ? 0xffc91f : swirl < 0.16 && x < 0.55 ? 0x0c1238 : 0x1d5be0
      );
    },
    0xffc91f,
    1
  ).done(fishy),
});
function fish3(): Model {
  // A puffer, all blown up about something.
  const s = fish(
    1.75,
    1.65,
    (c, x, y, z) => {
      c.set(0xc9a45a).lerp(MILK, smooth(0.15, -0.35, y));
      if (y > 0 && noise(x * 4, y * 4, z * 4) > 0.6) c.set(0x5a4322);
    },
    0xd8a52c,
    0.55
  );
  s.scatter(
    64,
    4,
    (p, up) => Math.abs(p.x) < 1 && Math.abs(up.x) < 0.9 && Math.abs(p.z) > 0.1,
    (p, up) =>
      s.stand(drum(0.05, 0.004, 0.24, 3).translate(0, 0.1, 0), 0xfff2cc, p, up),
    0
  );
  return { body: s.done(fishy) };
}

function tank(): Model {
  const s = new Sculpt();
  const pane: Tint = (c, x, y) => {
    // A slant of light across the glass.
    const k = Math.sin((x + y) * 2.4);
    c.set(0x8fd0d4).lerp(MILK, k > 0.72 ? 0.75 : 0.12);
  };
  for (const turn of [0, 1, 2, 3])
    s.within([0, 0, 0], [0, (turn * Math.PI) / 2, 0], () => {
      s.add(beam(2.7, 2.2, 0.08, { seg: 8 }), pane, [0, 1.35, 1.36]);
      s.add(beam(3, 0.28, 0.28), BRASS, [0, 2.72, 1.36]);
      s.add(beam(3, 0.34, 0.34), BRASS, [0, 0.17, 1.36]);
      s.add(beam(2.6, 0.3, 0.3), BRASS, [1.36, 1.45, 1.36], 1, [
        0,
        0,
        Math.PI / 2,
      ]);
      s.add(ball(8, 6), GOLD, [1.4, 2.95, 1.4], 0.2);
    });
  s.add(beam(2.7, 0.2, 2.7), 0x5a4a30, [0, 0.12, 0]);
  s.add(
    rope(
      [
        [1.5, 2.6, -0.7],
        [1.75, 1.9, 0],
        [1.5, 2.6, 0.7],
      ],
      0.08,
      10
    ),
    ROPE
  );
  return { body: s.done({ cell: 0.25, grain: 0.1 }) };
}

/** A buoy the size of a car with a flag up its mast. */
function buoyOf(
  stripe: [number, number],
  flag: Tint,
  ball0: number | Tint
): Model {
  const s = new Sculpt();
  s.add(
    crisp(
      lathe(
        [
          [0.02, -0.4],
          [1.6, -0.3],
          [2.1, 0.5],
          [2.1, 1.1],
          [1.5, 1.8],
          [0.75, 3.6],
          [0.6, 4.1],
          [0.02, 4.2],
        ],
        16,
        0.5
      )
    ),
    (c, x, y, z) => {
      c.set(
        y > 0.45 && y < 1.15
          ? 0x33424c
          : Math.floor((Math.atan2(z, x) / Math.PI) * 8 + 16) % 4 < 2
            ? stripe[0]
            : stripe[1]
      );
      c.multiplyScalar(0.75 + 0.35 * noise(x * 2, y, z * 2));
    }
  );
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    s.add(
      hoop(0.24, 0.07, 8, 4),
      0x9aa4a8,
      [Math.cos(a) * 2.2, 0.8, Math.sin(a) * 2.2],
      1,
      [0, -a, 0]
    );
  }
  s.barnacles(26, 3, 0.9, 0.26);
  s.weed(3, 6, 1, 1.4);
  s.add(drum(0.16, 0.12, 5, 7), 0xe9e1cc, [0, 6.4, 0]);
  s.add(ball(10, 8), ball0, [0, 8.95, 0], 0.28);
  s.add(
    crisp(
      sheet(
        (u, v) => [
          -0.1 - 3.2 * u,
          8.6 - 2.1 * v * (1 - 0.12 * u) - 0.35 * u * u,
          0.42 * Math.sin(u * 6) * u + 0.1,
        ],
        12,
        6,
        { thick: 0.07, angle: 1.2 }
      )
    ),
    flag
  );
  return { body: s.done({ cell: 0.32, grain: 0.18 }) };
}
const buoy = () =>
  buoyOf(
    [0xe2491c, 0xf6ecd4],
    (c, x, y) => {
      const row = Math.floor((8.6 - y - 0.035 * x * x) / 0.35 + 0.1);
      c.set(
        [0xe2491c, 0xe2491c, 0xf6ecd4, 0xf6b02e, 0x158f96, 0x158f96][row] ??
          0x158f96
      );
    },
    GOLD
  );
const finishbuoy = () =>
  buoyOf(
    [0x1a1c20, 0xf6ecd4],
    (c, x, y) => {
      const k =
        Math.floor((-x - 0.1) / 0.54) +
        Math.floor((8.6 - y - 0.03 * x * x) / 0.7);
      c.set(k % 2 ? 0x15171a : 0xf6f0e0);
    },
    GOLD
  );

function jobpost(): Model {
  const s = new Sculpt();
  const wood = patchy(0x6f5437, 0x967650, 0.8, 0.3);
  s.add(
    limb(
      [
        [0, -0.6, 0],
        [0.12, 3, 0.1],
        [-0.08, 6, -0.05],
        [0, 11, 0],
      ],
      [0.62, 0.42],
      9,
      8
    ),
    wood
  );
  // The roundel, for a number.
  s.within([0.92, 8.4, 0], [0, 0, -Math.PI / 2], () => {
    s.add(
      lathe(
        [
          [0, -0.18],
          [2.35, -0.18],
          [2.6, -0.1],
          [2.6, 0.14],
          [2.42, 0.2],
          [2.4, 0.08],
          [0, 0.08],
        ],
        36,
        0.5
      ),
      (c, x, y, z) => {
        const r = Math.hypot(x, z);
        c.set(r > 2.39 ? 0xe2491c : 0xf8efdc);
        if (y < 0) c.set(0x7a5a3a);
      }
    );
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      s.add(
        ball(6, 4),
        0xffd68a,
        [Math.cos(a) * 2.5, 0.2, Math.sin(a) * 2.5],
        [0.09, 0.07, 0.09]
      );
    }
  });
  for (const y of [7.2, 9.6])
    for (const t of [-0.16, 0.16])
      s.add(hoop(0.56, 0.1, 12, 5), ROPE, [0.05, y + t, 0], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
  s.add(beam(3.6, 0.3, 0.42), 0x7d6040, [0.2, 9.6, 0], 1, [
    0,
    Math.PI / 2,
    0.06,
  ]);
  // A net float, and things that moved in.
  s.add(
    rope(
      [
        [0, 9.5, 1.6],
        [0.05, 8, 1.75],
        [0, 6.7, 1.7],
      ],
      0.09,
      10
    ),
    ROPE
  );
  s.add(ball(12, 9), patchy(0x2f8f8a, 0x7fd0c0, 0.6), [0, 6.1, 1.7], 0.6);
  s.add(
    star(5, 30, 4),
    0xe2562a,
    [0.62, 2.6, 0.1],
    [0.8, 0.8, 0.8],
    [0, 0.3, -Math.PI / 2]
  );
  s.barnacles(46, 6, 3, 0.26);
  s.add(
    blob(3, 3, 0.4),
    patchy(0x7a6a55, 0x9a8769, 0.6),
    [0.2, 0, 0.1],
    [1.5, 0.75, 1.3]
  );
  s.add(heap(2.4, 2.1, 0.5, 3), 0xb08a5a, [0, 0, 0]);
  const glow = new Sculpt().add(
    ball(12, 9),
    0xffc65a,
    [0, 11.5, 0],
    [0.42, 0.55, 0.42]
  );
  s.add(drum(0.62, 0.62, 0.16, 10), BRASS, [0, 11, 0]);
  s.add(drum(0.62, 0.1, 0.5, 10), BRASS, [0, 12.2, 0]);
  for (let i = 0; i < 4; i += 1) {
    const a = i * 1.571 + 0.78;
    s.add(drum(0.05, 0.05, 1, 4), BRASS, [
      Math.cos(a) * 0.52,
      11.5,
      Math.sin(a) * 0.52,
    ]);
  }
  return { body: s.done({ cell: 0.28, grain: 0.3 }), glow: glow.bare() };
}

/** How high a ramp is, `k` of the way up it: every ramp in the game. */
export const rise = (k: number) => 0.55 * k * k + 0.45 * k;

/** Planks on a frame of driftwood and barrels, bent as `rise` goes. */
function rampOf(
  long: number,
  wide: number,
  high: number,
  bright: number
): Model {
  const s = new Sculpt();
  const roll = dice(long);
  const N = Math.round(long / 1.35);
  const at = (k: number) => high * rise(k);
  const paint = [0x8d6a44, 0x755636, 0x9b7950, 0x86643f];
  for (let i = 0; i < N; i += 1) {
    const [k0, k1] = [i / N, (i + 1) / N];
    const tilt = Math.atan2(at(k1) - at(k0), long / N);
    const isBright = i % 5 === 3;
    s.within(
      [((k0 + k1) / 2 - 0.5) * long, (at(k0) + at(k1)) / 2, 0],
      [0, 0, tilt],
      () =>
        s.add(
          beam(wide - roll() * 0.9, 0.42, (long / N) * 0.94, {
            seg: 3,
            curve: (u) => [0.08 * Math.sin(u * 7 + i), 0],
            worn: 0.2,
          }),
          isBright
            ? patchy(
                bright,
                new Color(bright).multiplyScalar(0.7).getHex(),
                1.4,
                0.2
              )
            : paint[Math.floor(roll() * 4)],
          [0, -0.22, (roll() - 0.5) * 0.5],
          1,
          [0, Math.PI / 2, 0]
        )
    );
  }
  for (const z of [-0.36, 0.36]) {
    const side = (k: number): At => [(k - 0.5) * long, at(k) - 0.8, z * wide];
    s.add(
      limb([side(0.05), side(0.35), side(0.7), side(0.98)], [0.3, 0.42], 8, 6),
      0x5e452c
    );
  }
  for (const k of [0.62, 0.93]) {
    const top = at(k) - 0.9;
    for (const z of [-0.36, 0.36])
      s.add(
        limb(
          [
            [(k - 0.5) * long, -0.5, z * wide * 1.08],
            [(k - 0.5) * long, top, z * wide],
          ],
          [0.42, 0.34],
          3,
          6
        ),
        0x6b5033
      );
    s.strut(
      [(k - 0.5) * long, 0.4, -0.38 * wide],
      [(k - 0.5) * long, top - 0.2, 0.36 * wide],
      0.34,
      0.34,
      0x5e452c
    );
  }
  // Barrels under the tall end.
  const [bx, tall] = [0.4 * long, at(0.86) - 0.75];
  for (const z of [-0.17, 0.17]) {
    s.add(
      lathe(
        [
          [0.02, 0],
          [1.2, 0],
          [1.5, tall * 0.5],
          [1.2, tall],
          [0.02, tall],
        ],
        14,
        0.5
      ),
      rusty(0x2b6f8f, 0.45, 1.5),
      [bx, 0, z * wide]
    );
    for (const y of [0.22, 0.78])
      s.add(hoop(1.36, 0.12, 16, 5), 0xb8c2c6, [bx, tall * y, z * wide], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
  }
  for (const z of [-0.36, 0.36])
    s.add(
      rope(
        [
          [bx + 0.5, at(0.9) - 0.6, z * wide],
          [bx + 0.7, at(0.9) - 1.5, z * wide * 0.7],
          [bx + 0.5, tall, z * wide * 0.4],
        ],
        0.13,
        10
      ),
      ROPE
    );
  s.weed(7, 3, high * 0.55, 2.2);
  s.add(heap(3, wide * 0.52, 0.5, 2), 0xb08a5a, [-long / 2 - 0.4, -0.2, 0]);
  return { body: s.done({ cell: 0.45, grain: 0.35 }) };
}

function boostpad(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  s.add(
    beam(12, 0.3, 10, { seg: 6, worn: 0.4 }),
    patchy(0x232a30, 0x39424a, 1.5),
    [0, 0.1, 0]
  );
  for (const z of [-4.75, 4.75])
    s.add(beam(12, 0.44, 0.5), rusty(0xe2a01c, 0.4, 1.4), [0, 0.2, z]);
  for (let i = 0; i < 8; i += 1)
    for (const z of [-4.75, 4.75])
      s.add(
        ball(6, 4),
        0x9aa4a8,
        [-5.25 + i * 1.5, 0.42, z],
        [0.16, 0.1, 0.16]
      );
  // Arrows, brighter the further along.
  for (let i = 0; i < 4; i += 1)
    for (const side of [-1, 1])
      s.within([-4 + i * 2.7, 0.27, 0], [0, 0, 0], () =>
        glow.within([-4 + i * 2.7, 0.27, 0], [0, 0, 0], () =>
          glow.strut(
            [1.5, 0, 0],
            [-0.9, 0, side * 3.7],
            0.12,
            0.95,
            [0xe8631a, 0xf5871f, 0xffb02e, 0xffe06a][i],
            { worn: 0.3 }
          )
        )
      );
  return { body: s.done({ cell: 0.5, grain: 0.3 }), glow: glow.bare() };
}

/** To float in when the sea catches her: `inner` radius 4.6, middle at 1.5. */
function ring(): Model {
  const s = new Sculpt();
  const R = 6.1;
  s.add(
    crisp(hoop(R, 1.5, 48, 12)),
    (c, x, y) => {
      const a = Math.atan2(y, x) / (Math.PI * 2) + 0.5;
      c.set(Math.floor(a * 12) % 2 ? 0xe2491c : 0xfaf1de);
    },
    [0, 1.5, 0],
    1,
    [Math.PI / 2, 0, 0]
  );
  const line: At[] = [];
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    const r = R + 1.45 + (i % 2 ? 0.35 : 0);
    line.push([Math.cos(a) * r, i % 2 ? 1 : 1.75, Math.sin(a) * r]);
  }
  s.add(rope(line, 0.14, 96, true), 0xd9c08a);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    s.add(
      ball(6, 5),
      0x1f6f78,
      [Math.cos(a) * (R + 1.4), 1.75, Math.sin(a) * (R + 1.4)],
      0.28
    );
  }
  s.add(drum(0.22, 0.18, 0.5, 8), 0x23303a, [-R, 3.1, 0]);
  return { body: s.done({ cell: 0.6, grain: 0.08 }) };
}

export const ITEM_IDS = [
  "pearl",
  "bigpearl",
  "coin",
  "goldbar",
  "chest",
  "crown",
  "fish1",
  "fish2",
  "fish3",
  "tank",
  "buoy",
  "finishbuoy",
  "jobpost",
  "driftramp",
  "kicker",
  "boostpad",
  "ring",
  "thiefbuggy",
  "rivalcart1",
  "rivalcart2",
  "rivalcart3",
] as const;
export type ItemId = (typeof ITEM_IDS)[number];

export const buildItem: Record<ItemId, () => Model> = {
  pearl,
  bigpearl,
  coin,
  goldbar,
  chest,
  crown,
  fish1,
  fish2,
  fish3,
  tank,
  buoy,
  finishbuoy,
  jobpost,
  driftramp: () => rampOf(22, 13, 7.5, 0xe8b02a),
  kicker: () => rampOf(14, 11, 6.5, 0xd8481f),
  boostpad,
  ring,
  thiefbuggy,
  rivalcart1,
  rivalcart2,
  rivalcart3,
};
