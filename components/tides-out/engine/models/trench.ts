import { Color, Vector3 } from "three";
import { FOOTPRINTS, JELLIES } from "@/lib/tides-out/landmarks";
import {
  ball,
  beam,
  bend,
  block,
  BRASS,
  chain,
  dice,
  drum,
  fade,
  fbm,
  hoop,
  lathe,
  limb,
  metal,
  mossy,
  noise,
  patchy,
  pave,
  rise,
  rock,
  rope,
  ROPE,
  rusty,
  SAND,
  Sculpt,
  sheet,
  smooth,
  strap,
  type At,
  type Model,
  type Tint,
} from "./kit";
import { slab } from "./ice";
import { BONE } from "./props";

const MIX = new Color();
const DEEP = patchy(0x39434f, 0x55616c, 3.5, 0.35);
const OLD_BONE: Tint = (c, x, y, z, nx, ny, nz) => {
  BONE(c, x * 0.5, y * 0.5, z * 0.5, nx, ny, nz);
  c.lerp(
    MIX.set(0x6f8a7c),
    0.55 * smooth(0.55, 0.75, fbm(x / 3, y / 3, z / 3))
  );
};
/** What the dark makes: each its own colour, pale in the middle. */
const LIGHTS = [
  [0x1fb8c8, 0xc8fff4],
  [0xb03ad0, 0xffc8f4],
  [0x3a62e0, 0xc4dcff],
  [0xe0862a, 0xfff0b8],
] as const;

/** A crowd of glowing caps on what is there, at `at`, growing along `up`. */
function caps(
  s: Sculpt,
  glow: Sculpt,
  at: At,
  up: Vector3,
  size: number,
  kind: number,
  roll: () => number
): void {
  const [rim, mid] = LIGHTS[kind % 4];
  const side = new Vector3(up.y, up.z, up.x).cross(up).normalize();
  const other = new Vector3().crossVectors(up, side);
  const n = 2 + Math.floor(roll() * 3);
  for (let i = 0; i < n; i += 1) {
    const a = i * 2.2 + roll();
    const d = i ? size * (0.5 + 0.3 * roll()) : 0;
    const h = size * (1.3 - 0.28 * i);
    const foot = new Vector3(...at)
      .addScaledVector(side, Math.cos(a) * d)
      .addScaledVector(other, Math.sin(a) * d);
    const top = foot
      .clone()
      .addScaledVector(up, h * 0.6)
      .add(new Vector3(0, h * 0.4, 0));
    s.add(
      limb(
        [
          [foot.x, foot.y, foot.z],
          [(foot.x + top.x) / 2, (foot.y + top.y) / 2, (foot.z + top.z) / 2],
          [top.x, top.y, top.z],
        ],
        [size * 0.15, size * 0.1],
        2,
        5
      ),
      0x9fb0b4
    );
    glow.add(
      lathe(
        [
          [0.5, 0],
          [0.52, 0.1],
          [0.36, 0.36],
          [0, 0.48],
        ],
        8,
        1.2
      ),
      fade(0, rim, 0.45, mid),
      [top.x, top.y - 0.05 * size, top.z],
      size * (0.95 - 0.13 * i),
      [0.2 * Math.sin(a), 0, 0.2 * Math.cos(a)]
    );
  }
}

// --------------------------------------------------------- the skeleton

/** In at the mouth on +x, down the middle of it, out by the tail. */
export function whaleribs(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const roll = dice(44);
  // The backbone: over the way, then down and round to the tail.
  const spine: At[] = [
    [19, 17.6, 0],
    [12, 18.8, 0],
    [2, 19.6, 0],
    [-10, 19.2, 0],
    [-20, 17.8, -0.6],
    [-28, 16, -4.4],
    [-33.2, 12, -11.6],
    [-36, 5.4, -18.4],
    [-36, 1.4, -25],
    [-34, 0.5, -29],
  ];
  const path = (n: number): At[] => {
    const out: At[] = [];
    for (let i = 0; i < n; i += 1) {
      const f = (i / (n - 1)) * (spine.length - 1);
      const k = Math.min(spine.length - 2, Math.floor(f));
      const t = smooth(-0.6, 1.6, f - k);
      const u =
        (f - k) * 0.7 +
        0.3 *
          ((t - smooth(-0.6, 1.6, 0)) /
            (smooth(-0.6, 1.6, 1) - smooth(-0.6, 1.6, 0)));
      out.push(
        [0, 1, 2].map(
          (a) => spine[k][a] + (spine[k + 1][a] - spine[k][a]) * u
        ) as At
      );
    }
    return out;
  };
  s.add(limb(spine, [0.8, 0.35], 26, 6), patchy(0x6d6a5e, 0x8c8672, 2));
  const bits = path(25);
  bits.forEach((p, i) => {
    const q = bits[Math.min(24, i + 1)];
    const o = bits[Math.max(0, i - 1)];
    const yaw = Math.atan2(-(o[2] - q[2]), o[0] - q[0]);
    const lift = Math.atan2(o[1] - q[1], Math.hypot(o[0] - q[0], o[2] - q[2]));
    const k = 1.55 * (1 - 0.72 * smooth(9, 25, i));
    s.within(p, [0, yaw, lift], () => {
      s.add(
        bend(drum(1, 1, 1.35, 9, 2), (v) => {
          const w = Math.abs(v.y) < 0.1 ? 0.78 : 1;
          v.x *= w;
          v.z *= w;
        }),
        OLD_BONE,
        [0, 0, 0],
        [k, k * 0.72, k],
        [0, 0, Math.PI / 2]
      );
      if (i < 21) {
        s.add(
          beam(k * 0.9, 2.6 * k ** 0.8, 0.42, { worn: 0.3 }),
          OLD_BONE,
          [-0.35 * k, 1.55 * k, 0],
          1,
          [0, 0, 0.3]
        );
        for (const z of [-1, 1])
          s.add(
            beam(0.7 * k, 0.4, 1.9 * k, { worn: 0.3 }),
            OLD_BONE,
            [0, 0.15 * k, z * 1.5 * k],
            1,
            [z * 0.18, 0, 0]
          );
      }
    });
  });
  // Tail flukes, flat on the sand.
  for (const z of [-1, 1])
    for (let i = 0; i < 4; i += 1)
      s.add(
        limb(
          [
            [-34, 0.6, -28.6],
            [-34 + z * (2 + i), 0.9, -31 + i * 0.4],
            [-34 + z * (5 + i * 1.1), 0.35, -33.4 + i * 1.8],
          ],
          [0.5, 0.2],
          5,
          5
        ),
        OLD_BONE
      );
  // Six pairs of ribs; one has gone, and lies where it fell.
  const rib = (x: number, z: number, to: number): At[] => {
    const all: At[] = [
      [x, 19.2, z * 1.2],
      [x - 0.3, 20.4, z * 5.4],
      [x, 18, z * 10.2],
      [x + 0.6, 12.6, z * 13],
      [x + 1, 6, z * 13.2],
      [x + 0.6, -1.5, z * 12],
    ];
    return all.slice(0, to);
  };
  [-26, -18, -10, -2, 6, 14].forEach((x, i) => {
    for (const z of [-1, 1]) {
      const isStump = z > 0 && i === 1;
      const y = i === 0 ? -2.2 : 0;
      const pts = isStump
        ? ([
            [x + 0.7, 10.4, 13.3],
            [x + 1, 6, 13.2],
            [x + 0.6, -1.5, 12],
          ] as At[])
        : rib(x, z, 6).map((p): At => [
            p[0],
            p[1] + y * smooth(4, 20, p[1]),
            p[2],
          ]);
      s.add(
        limb(
          pts,
          (u) =>
            isStump
              ? 0.85 + 0.15 * u
              : 0.75 + 0.35 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.05)),
          isStump ? 7 : 16,
          7
        ),
        OLD_BONE
      );
      if (isStump)
        s.add(
          limb(
            [
              [-29, 0.6, 20],
              [-22, 1.6, 18.4],
              [-15, 1.7, 18.6],
              [-9, 0.5, 21.4],
            ],
            [0.8, 0.5],
            9,
            7
          ),
          OLD_BONE
        );
    }
  });
  // The skull: a long roof over the way in.
  s.add(
    sheet(
      (u, v) => {
        const a = u * Math.PI * 2;
        const t = Math.min(1, Math.max(0, v));
        const x = 17 + 27 * t;
        const cap =
          t < 0.06
            ? Math.sqrt(Math.max(0.001, t / 0.06))
            : t > 0.94
              ? Math.sqrt(Math.max(0.001, (1 - t) / 0.06))
              : 1;
        const wide =
          (10.6 * (1 - 0.62 * smooth(0.12, 0.8, t)) -
            1.6 * smooth(0.06, 0, t)) *
          cap;
        const high = (6.4 - 4 * smooth(0.12, 0.62, t)) * cap;
        const [c, d] = [Math.cos(a), Math.sin(a)];
        // A groove down the snout, hollows behind the brow.
        const groove =
          -1.2 *
          smooth(0.3, 0.5, t) *
          Math.max(0, 1 - Math.abs(c) * 4) *
          Math.max(0, d);
        const y = 12.9 + (d > 0 ? d ** 0.8 * high : d * 0.9 * cap) + groove;
        return [
          x,
          y,
          -Math.sign(c) *
            Math.abs(c) ** 0.8 *
            wide *
            (1 + 0.06 * noise(t * 9, d * 2, 3)),
        ];
      },
      24,
      20,
      { thick: 0, isLoop: true, angle: 0.8 }
    ),
    OLD_BONE
  );
  for (const z of [-1, 1]) {
    // Cheeks, down to the hinge of the jaw.
    s.add(
      limb(
        [
          [20.4, 15, z * 8.4],
          [21.4, 12.6, z * 12.2],
          [22.6, 8, z * 14.2],
          [23.6, 2.6, z * 13.8],
        ],
        [1.7, 1.2],
        9,
        8
      ),
      OLD_BONE
    );
    s.add(hoop(1.75, 0.62, 16, 6), OLD_BONE, [25.4, 15.3, z * 7.5], 1, [
      z * -0.55,
      z * 0.35,
      0,
    ]);
    s.add(ball(12, 8), 0x10151d, [25.2, 15.1, z * 7.1], [1.6, 1.6, 1]);
    glow.add(
      ball(9, 7),
      fade(-0.5, 0x1fb8c8, 0.6, 0xe4fff8),
      [25.5, 15.4, z * 7.8],
      0.56
    );
    s.add(
      ball(8, 5),
      0x1a212b,
      [30, 16.4, z * 1.5],
      [1.5, 0.5, 0.6],
      [0, z * 0.1, -0.2]
    );
    // The lower jaw, open on the sand.
    s.add(
      limb(
        [
          [22.6, 3.4, z * 13.9],
          [27, 2.4, z * 13.4],
          [33, 1.5, z * 12],
          [40, 1.5, z * 10.5],
          [43, 2, z * 9.9],
        ],
        (u) => 1.5 - 0.6 * u,
        14,
        8
      ),
      OLD_BONE
    );
    for (let i = 0; i < 9; i += 1) {
      const u = i / 8;
      const h = 2.2 - 0.6 * Math.abs(u - 0.5);
      if (!(z > 0 && i === 3))
        s.add(
          drum(0.52, 0.05, h, 7, 2),
          z < 0 && i === 6 ? metal(0xeb9a0c) : 0xf2e8d0,
          [
            27 + 14.5 * u,
            3 + h * 0.4 - 0.9 * Math.sin(u * 2.4),
            z * (13.2 - 3 * u),
          ],
          1,
          [z * -0.14, 0, 0]
        );
      const wide = 10.2 * (1 - 0.62 * smooth(0.12, 0.8, 0.36 + 0.58 * u)) - 0.6;
      if (i !== 5 || z < 0)
        s.add(
          drum(0.05, 0.42, 1.5, 7),
          0xf2e8d0,
          [26.8 + 15.4 * u, 12.05, z * wide],
          1,
          [z * 0.1, 0, 0]
        );
    }
  }
  s.scatter(
    20,
    7,
    (p, n) =>
      p.y > 3 && n.y > 0.2 && (Math.abs(p.z) > 9 || p.y > 13.5) && p.x > -31,
    (p, n, r) => caps(s, glow, p, n, 0.75 + 0.8 * r(), p[0] > 5 ? 0 : 2, r)
  );
  s.weed(
    12,
    5,
    8,
    4.4,
    0,
    [0x3f6a5c, 0x2f5866, 0x54785a],
    (p) => Math.abs(p.z) < 10.5
  );
  for (let i = 0; i < 6; i += 1)
    s.add(
      rock(i + 20, 2, 9),
      DEEP,
      [-30 + i * 11 + 3 * roll(), 0.3, (i % 2 ? 1 : -1) * (17 + 2 * roll())],
      1.2 + roll()
    );
  s.sand(SAND.trench, [
    [-26, 13, 5, 3.4, 1.2],
    [-2, -13.4, 6, 3.2, 1.2],
    [10, 13.6, 7, 3.2, 1.3],
    [-18, -13.4, 5, 3.2, 1.2],
    [24, 14.6, 4, 3, 1.2],
    [24, -14.6, 4, 3, 1.2],
    [-34, -28, 7, 5, 0.6],
  ]);
  return {
    body: s.done({ cell: 0.95, shade: [0.3, 0.34, 0.42] }),
    glow: glow.bare(),
  };
}

// ----------------------------------------------------- the diving bell

export function divingbell(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const PATINA = mossy(BRASS, 0x3f8f7c, 0.42, 3);
  // The bell, its skirt, its bands and its rivets.
  s.add(
    lathe(
      [
        [0, 1.4],
        [6.5, 1.4],
        [7, 1.6],
        [6.9, 2.6],
        [6.3, 3.2],
        [6.05, 7],
        [5.6, 11],
        [4.7, 13.8],
        [3.2, 15.6],
        [1.5, 16.4],
        [0, 16.5],
      ],
      36,
      0.6
    ),
    PATINA
  );
  for (const [y, r] of [
    [3.1, 6.45],
    [7.6, 6.12],
    [11.4, 5.55],
  ]) {
    s.add(hoop(r, 0.32, 36, 6), BRASS, [0, y, 0], 1, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * Math.PI * 2 + 0.17;
      s.add(
        ball(4, 3),
        0xd9a24a,
        [Math.cos(a) * (r + 0.32), y, Math.sin(a) * (r + 0.32)],
        0.2
      );
    }
  }
  // Ballast: iron blocks on a ring of legs.
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + 0.52;
    s.within([Math.cos(a) * 5.7, 0.5, Math.sin(a) * 5.7], [0, -a, 0], () =>
      s.add(block(2.4, 2.2, 3.2, 0.14), rusty(0x3d444a, 0.4, 2))
    );
  }
  // Windows, lit. Somebody has left the stove on.
  const window = (
    a: number,
    y: number,
    r: number,
    far: number,
    tilt: number
  ) => {
    for (const to of [s, glow])
      to.within([0, y, 0], [0, -a, 0], () =>
        to.within([far, 0, 0], [0, 0, tilt], () => {
          if (to === glow) {
            glow.add(
              ball(14, 4),
              (c, _x, py, z) =>
                c
                  .set(0xff9a34)
                  .lerp(
                    MIX.set(0xfff0b8),
                    smooth(r, 0, Math.hypot(py + r * 0.3, z))
                  ),
              [0.05, 0, 0],
              [0.22, r, r]
            );
            return;
          }
          s.add(hoop(r, 0.32, 20, 6), BRASS, [0.1, 0, 0], 1, [
            0,
            Math.PI / 2,
            0,
          ]);
          for (let i = 0; i < 8; i += 1)
            s.add(
              ball(4, 3),
              0xe8b860,
              [0.4, Math.cos(i * 0.785) * r, Math.sin(i * 0.785) * r],
              0.13
            );
          s.add(beam(0.16, r * 1.9, 0.16), BRASS, [0.3, 0, 0]);
          s.add(beam(0.16, 0.16, r * 1.9), BRASS, [0.3, 0, 0]);
        })
      );
  };
  window(0.95, 9.4, 1.35, 5.82, 0.1);
  window(-0.95, 9.4, 1.35, 5.82, 0.1);
  window(2.6, 9.4, 1.35, 5.82, 0.1);
  window(-2.5, 9.4, 1.35, 5.82, 0.1);
  window(0, 13.3, 0.95, 4.95, 0.62);
  window(Math.PI, 13.3, 0.95, 4.95, 0.62);
  // The front door: a wheel to open it, a letter box, a mat, two steps.
  s.within([5.95, 0, 0], [0, 0, 0.055], () => {
    s.add(
      sheet(
        (u, v) => {
          const a = u * Math.PI * 2;
          return [
            0.65 - 0.3 * v,
            5.4 + 3.1 * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7,
            1.95 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7,
          ];
        },
        22,
        1,
        { thick: 0.3, isLoop: true }
      ),
      BRASS
    );
    s.add(
      sheet(
        (u, v) => {
          const a = u * Math.PI * 2;
          const k = Math.max(0.01, 1 - v);
          return [
            0.5 + 0.12 * v,
            5.4 +
              2.8 * k * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7,
            1.66 * k * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7,
          ];
        },
        22,
        2,
        { thick: 0, isLoop: true }
      ),
      rusty(0xa8301e, 0.25, 2)
    );
    s.add(hoop(0.72, 0.13, 16, 6), 0xe8b860, [1, 5.9, 0], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
    for (let i = 0; i < 3; i += 1)
      s.add(beam(0.12, 1.4, 0.14), 0xe8b860, [0.98, 5.9, 0], 1, [
        i * 1.047,
        0,
        0,
      ]);
    s.add(block(0.14, 0.34, 1.1), 0xe8b860, [0.72, 4.2, 0]);
    s.add(ball(7, 5), 0xf2ead6, [0.6, 5.5, 2.5], 0.22);
    s.add(ball(7, 5), 0xe8b860, [0.4, 5.5, 2.5], [0.12, 0.42, 0.42]);
  });
  for (const [x, y, w] of [
    [7.5, 1.7, 4.6],
    [9, 0.6, 5.4],
  ])
    s.add(block(1.9, 1.1, w), rusty(0x59626a, 0.4, 2), [x, y, 0]);
  s.add(
    block(1.6, 0.12, 3),
    (c, x, _y, z) =>
      c.set(Math.abs(z) > 1.2 || Math.abs(x) > 0.6 ? 0x4a3422 : 0xa8804a),
    [10.9, 0.12, 0]
  );
  // The top: an eye for the chain, pipes, and the big lamp.
  s.add(hoop(1.35, 0.4, 16, 7), BRASS, [0, 17.4, 0]);
  chain(
    s,
    [
      [0, 18.5, 0],
      [-1.6, 20.4, 0.4],
      [-4.4, 17.4, 1],
      [-6.6, 10, 2.2],
      [-8.4, 3, 3],
      [-13, 0.5, 2],
    ],
    1.5,
    rusty(0x59626a, 0.6),
    4,
    8
  );
  for (const z of [-1, 1]) {
    s.add(
      limb(
        [
          [-1.6, 15.6, z * 1.6],
          [-2.2, 17.6, z * 2.6],
          [-3.6, 16.6, z * 4.2],
          [-4.4, 12, z * 4.9],
          [-4.6, 3, z * 5.3],
        ],
        0.34,
        14,
        7
      ),
      rusty(0xa8301e, 0.35, 2)
    );
    s.add(
      limb(
        [
          [1.2, 15.8, z * 1.4],
          [2, 17.4, z * 2.6],
          [3.4, 17.8, z * 3.4],
        ],
        [0.3, 0.24],
        7,
        6
      ),
      BRASS
    );
    s.add(
      lathe(
        [
          [0.36, -0.9],
          [0.8, -0.5],
          [1.05, 0.55],
          [0.92, 0.6],
          [0.7, 0],
        ],
        13
      ),
      BRASS,
      [3.7, 17.8, z * 3.6],
      1,
      [0, -z * 0.3, -Math.PI / 2 - 0.35]
    );
    glow.add(
      ball(11, 6),
      fade(-0.8, 0xffb648, 0.6, 0xfffbe0),
      [4.05, 17.68, z * 3.7],
      [0.42, 0.85, 0.85],
      [0, -z * 0.3, -0.35]
    );
  }
  // The gas bottles, and a line of small bulbs out to them.
  s.within([-10, 0, 8], [0, 0.7, 0], () => {
    s.add(block(5.8, 0.6, 4.4), 0x5a4030, [0, 0.3, 0]);
    for (const [i, x] of [-1.7, 0, 1.7].entries())
      for (const z of [-0.9, 0.9]) {
        if (i === 2 && z > 0) continue;
        s.add(
          lathe(
            [
              [0.8, 0],
              [0.8, 3.6],
              [0.62, 4.2],
              [0.26, 4.5],
              [0.26, 4.9],
              [0, 4.9],
            ],
            12
          ),
          (c, _x, y) =>
            c.set(
              y > 3 && y < 3.7 ? 0xf2ead6 : [0xe8b02a, 0x1f8a92, 0xc9402a][i]
            ),
          [x, 0.6, z]
        );
        s.add(hoop(0.3, 0.09, 8, 4), 0xc9402a, [x, 5.6, z], 1, [
          Math.PI / 2,
          0,
          0,
        ]);
      }
    s.add(
      hoop(1, 0.13, 20, 5),
      0x3d444a,
      [0, 3, 0],
      [2.65, 1.85, 1],
      [Math.PI / 2, 0, 0]
    );
    s.add(
      limb(
        [
          [2.4, 0.2, 1.6],
          [2.4, 6.4, 1.6],
        ],
        0.16,
        2,
        6
      ),
      0x7a5a3a
    );
  });
  // Washing day: a line to a post, with somebody's best bathing suit on it.
  const [from, to]: [At, At] = [
    [-1.5, 11.6, -5.3],
    [-3.6, 7.4, -14.6],
  ];
  s.add(limb([[-3.6, -0.5, -14.6], to], 0.24, 2, 7), 0x7a5a3a);
  const mid: At = [
    (from[0] + to[0]) / 2,
    (from[1] + to[1]) / 2 - 0.9,
    (from[2] + to[2]) / 2,
  ];
  s.add(rope([from, mid, to], 0.09, 10), ROPE);
  s.within(
    [mid[0] - 0.05, mid[1] - 0.1, mid[2] - 0.2],
    [0.42, -0.22, 0],
    () => {
      const stripes: Tint = (c, _x, y) =>
        c.set(Math.floor(y * 2.4 + 40) % 2 ? 0xf6ecd8 : 0xc9302a);
      s.add(
        sheet(
          (u, v) => {
            const w = 1.05 - 0.28 * Math.sin(v * 3);
            return [0.25 * Math.sin(v * 3 + 1), -v * 2.9, (0.5 - u) * 2 * w];
          },
          6,
          7,
          { thick: 0.14, angle: 1.2 }
        ),
        stripes
      );
      for (const z of [-0.55, 0.55])
        s.add(
          sheet(
            (u, v) => [0.1 + 0.3 * v, -2.8 - v * 1.6, z + (0.5 - u) * 0.9],
            3,
            4,
            { thick: 0.14 }
          ),
          stripes
        );
      for (const z of [-1, 1])
        s.add(beam(0.5, 0.5, 1.2), stripes, [0.1, -0.5, z * 1.4], 1, [
          z * 0.5,
          0,
          0,
        ]);
      for (const z of [-0.8, 0.8])
        s.add(beam(0.14, 0.6, 0.14), 0xe8c88a, [0, 0.1, z]);
    }
  );
  s.within([mid[0] - 1.05, mid[1] - 0.55, mid[2] - 3], [0.42, -0.22, 0], () => {
    for (const z of [-0.5, 0.5])
      s.add(
        limb(
          [
            [0, 0, z],
            [0.1, -1.2, z],
            [0.5, -1.6, z],
          ],
          [0.24, 0.26],
          5,
          6
        ),
        z > 0 ? 0x1f8a92 : 0xe8b02a
      );
  });
  // Window boxes, of a kind: what grows here.
  const roll = dice(12);
  for (const a of [0.95, -0.95]) {
    s.within([Math.cos(a) * 6.5, 7.5, Math.sin(a) * 6.5], [0, -a, 0], () =>
      s.add(block(1, 0.7, 3), 0x7a4a2c)
    );
    for (const k of [-0.9, 0, 0.9])
      caps(
        s,
        glow,
        [
          Math.cos(a) * 6.6 - Math.sin(a) * k,
          7.8,
          Math.sin(a) * 6.6 + Math.cos(a) * k,
        ],
        new Vector3(0, 1, 0),
        0.75,
        k ? 1 : 0,
        roll
      );
  }
  for (const [x, z, k] of [
    [7, 9.4, 0],
    [-4, 11.4, 2],
    [-12.6, -4.6, 1],
    [5.4, -10.6, 0],
  ]) {
    s.add(rock(k + 30, 3, 9), DEEP, [x, 0.4, z], [1.9, 1.3, 1.7]);
    caps(s, glow, [x, 1.4, z], new Vector3(0, 1, 0), 1.5, k, roll);
  }
  s.barnacles(20, 5, 5, 0.7);
  s.weed(
    7,
    2,
    10,
    3,
    0,
    [0x3f6a5c, 0x2f5866, 0x54785a],
    (p) => p.x > 2 || p.z < -6.5
  );
  s.sand(SAND.trench, [
    [-5, -5, 6, 5, 1.3],
    [-3, 6.4, 6, 4, 1.2],
    [-10, 9.6, 5, 4, 0.8],
    [-3.6, -14.6, 1.8, 1.8, 0.6],
  ]);
  return {
    body: s.done({ cell: 0.6, shade: [0.3, 0.26, 0.3] }),
    glow: glow.bare(),
  };
}

// ----------------------------------------------------- the jelly garden

export function jellygarden(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const roll = dice(61);
  const TIDE = new Vector3(0, 1, 0);
  const plant = (
    x: number,
    z: number,
    high: number,
    r: number,
    kind: number,
    isSmall: boolean
  ) => {
    const [rim, mid] = LIGHTS[kind];
    const [bx, bz] = [
      x + 0.07 * high * Math.sin(x),
      z + 0.07 * high * Math.cos(z),
    ];
    const y = high - r * 0.7;
    const stem: At[] = [
      [x, -0.8, z],
      [x - 0.04 * high * Math.sin(x + 1), high * 0.35, z + 0.04 * high],
      [bx, high * 0.7, bz],
      [bx, y + r * 0.2, bz],
    ];
    const thick = isSmall ? 0.3 : 0.75 + high * 0.02;
    s.add(
      limb(
        stem,
        (u) => thick * (1.7 - 1.1 * u + 0.7 * smooth(0.12, 0, u)),
        isSmall ? 6 : 14,
        isSmall ? 6 : 9
      ),
      (c, px, py, pz) =>
        c
          .set(0x2c3a5c)
          .lerp(MIX.set(0x6a5a98), smooth(0.3, 0.7, fbm(px, py * 0.25, pz)))
          .lerp(MIX.set(rim), 0.5 * smooth(high * 0.6, high, py))
    );
    // The bell: ribbed, its edge in scallops, lit from inside.
    const ribs = isSmall ? 6 : 9;
    glow.add(
      sheet(
        (u, v) => {
          const a = u * Math.PI * 2;
          const t = Math.min(1, v / 0.82);
          const under = Math.max(0, (v - 0.82) / 0.18);
          const b = t * Math.PI * 0.56;
          const k = 1 + 0.05 * Math.cos(a * ribs) * t;
          const edge =
            0.14 * r * Math.abs(Math.cos((a * ribs) / 2)) * smooth(0.75, 1, t);
          const rr = r * Math.sin(b) * k * (1 - 0.5 * under);
          return [
            Math.cos(a) * rr,
            r * 0.82 * Math.cos(b) - edge + 0.16 * r * under,
            Math.sin(a) * rr,
          ];
        },
        isSmall ? 12 : 27,
        isSmall ? 6 : 9,
        { thick: 0, isLoop: true, angle: 1.2 }
      ),
      (c, px, py, pz) => {
        const t = 1 - (py + r * 0.2) / r;
        const rib = Math.cos(Math.atan2(pz, px) * ribs);
        c.set(rim)
          .multiplyScalar(0.8)
          .lerp(
            MIX.set(mid),
            0.85 * smooth(0.95, 0.1, t) * (0.65 + 0.35 * rib)
          );
        c.lerp(MIX.set(mid), 0.7 * smooth(0.92, 1.1, t));
      },
      [bx, y, bz],
      1,
      [0.1 * Math.sin(z), 0, 0.1 * Math.sin(x)]
    );
    // Frilled arms, and threads with beads on.
    const n = isSmall ? 3 : 8;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2 + x;
      const d = r * (i % 2 ? 0.82 : 0.5);
      const long = Math.min(
        high * 0.62,
        r * (i % 2 ? 1.5 : 2) * (0.75 + 0.5 * roll())
      );
      const at = (k: number, w: number): At => [
        bx + Math.cos(a) * (d + w),
        y - r * 0.15 - long * k,
        bz + Math.sin(a) * (d + w),
      ];
      if (i % 2) {
        glow.add(
          limb(
            [at(0, 0), at(0.35, 0.3), at(0.7, -0.2), at(1, 0.2)],
            [0.09, 0.03],
            5,
            3
          ),
          rim
        );
        if (!isSmall)
          for (const k of [0.35, 0.7, 1])
            glow.add(
              ball(4, 3),
              mid,
              at(k, k === 0.35 ? 0.3 : k === 1 ? 0.2 : -0.2),
              0.17
            );
      } else {
        glow.add(
          strap(
            [
              [0, 0, 0],
              [0.4, -long * 0.33, 0],
              [-0.2, -long * 0.66, 0],
              [0.3, -long, 0],
            ],
            (u) => r * 0.13 * (1.1 - u),
            6,
            0.03,
            0.9
          ),
          fade(-long, rim, 0, mid),
          at(0, 0),
          1,
          [0, -a, 0]
        );
      }
    }
    // Lights up the stem, for the way.
    if (!isSmall)
      for (let i = 0; i < 6; i += 1) {
        const k = 0.12 + i * 0.1;
        glow.add(
          ball(5, 3),
          mid,
          [
            x + Math.cos(i * 2.2) * thick * 1.25,
            high * k,
            z +
              Math.sin(i * 2.2) * thick * 1.25 +
              0.03 * high * smooth(0, 0.35, k),
          ],
          0.24
        );
      }
  };
  JELLIES.forEach((j, i) =>
    plant(j.x, j.z, j.h, 2 + j.h * 0.17, i % 3 === 2 ? 2 : i % 3, false)
  );
  // Young ones, between.
  for (const [x, z, h, k] of [
    [7, -4, 5, 3],
    [-5, 4.4, 4, 1],
    [-6, -14, 5.4, 0],
    [9, 14.6, 4.6, 2],
    [-18, 1, 5, 3],
    [12, -3, 3.4, 0],
    [-4, 17.6, 3.6, 1],
    [18.4, -2, 4.4, 1],
  ] as const)
    plant(x, z, h, 1.5, k, true);
  for (const j of JELLIES) {
    for (let i = 0; i < 3; i += 1) {
      const a = i * 2.2 + j.x;
      s.add(
        rock(i + j.h, 2, 9),
        DEEP,
        [j.x + Math.cos(a) * 1.7, 0.2, j.z + Math.sin(a) * 1.7],
        [1.3, 0.9 + 0.4 * (i % 2), 1.1]
      );
    }
    if (j.h > 13)
      caps(s, glow, [j.x + 1.9, 0.9, j.z - 1.2], TIDE, 0.95, 3, roll);
  }
  return {
    body: s.done({ cell: 0.6, shade: [0.4, 0.42, 0.55] }),
    glow: glow.bare(),
  };
}

// --------------------------------------------------------- the anchor

export function anchorstone(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const r = FOOTPRINTS.anchorstone.ramps[0];
  const IRONWORK = mossy(rusty(0x72828e, 0.5, 4), 0x4a8a76, 0.3, 4);
  const top = (x: number, dy = 0): number =>
    r.high * rise(Math.max(0, Math.min(1, x / r.long + 0.5))) + dy;
  // The shank: three deep, worn bright up the middle by a lot of wheels.
  s.add(
    slab(r, (x) => top(x, -3.4), 4),
    IRONWORK
  );
  s.add(
    sheet(
      (u, v) => [
        (u - 0.5) * r.long * 0.97,
        top(
          (u - 0.5) * r.long * 0.97,
          0.13 - (Math.abs(v - 0.5) > 0.4 ? 0.3 : 0)
        ),
        (0.5 - v) * (7.4 + Math.sin(u * 12)),
      ],
      18,
      5,
      { thick: 0, angle: 1 }
    ),
    patchy(0x7f8d96, 0x9aa6aa, 3)
  );
  pave(s, r, 16, () => {
    for (const z of [-1, 1])
      s.add(
        ball(8, 5),
        rusty(0x6b7780, 0.4, 1),
        [0, 0.02, z * 5.2],
        [0.62, 0.42, 0.62]
      );
  });
  for (let i = 1; i < 16; i += 2)
    for (const z of [-1, 1])
      glow.add(
        ball(8, 5),
        fade(-0.2, 0x1fb8c8, 0.5, 0xd8fff6),
        [
          (i / 16 - 0.5) * r.long + 1.5,
          top((i / 16 - 0.5) * r.long + 1.5, 0.12),
          z * 5.5,
        ],
        [0.5, 0.42, 0.5]
      );
  // Her arms, up out of the sand either side of the way on.
  for (const z of [-1, 1]) {
    s.add(
      limb(
        [
          [-25, -5, 0],
          [-26.6, -2.4, z * 7],
          [-26.6, 2.6, z * 12.6],
          [-25, 9.6, z * 16],
          [-22.6, 16.4, z * 16.8],
        ],
        (u) => 2.7 - 1.1 * u,
        20,
        10
      ),
      IRONWORK
    );
    s.add(
      sheet(
        (u, v) => {
          // A palm: a broad spade, its point past the end of the arm.
          const w =
            5.4 * Math.sin(Math.PI * Math.min(0.985, 0.2 + 0.8 * v)) ** 0.85;
          const k = (0.5 - u) * 2;
          return [
            -27.6 + 6 * v + 0.6 * k * k + 1.4,
            6.2 + 12.6 * v,
            z * (15.2 + 1.4 * v - 0.9 * k * k) + k * w * 0.98,
          ];
        },
        8,
        9,
        { thick: 1.1, angle: 0.7 }
      ),
      IRONWORK
    );
    // The stock, across under her top end.
    s.add(
      limb(
        [
          [20, 12.4, 0],
          [20, 12.4, z * 9],
          [20, 12, z * 17],
        ],
        [1.35, 0.95],
        7,
        10
      ),
      IRONWORK
    );
    s.add(ball(16, 12), IRONWORK, [20, 12, z * 17.8], 2.1);
    s.add(hoop(1.5, 0.4, 16, 6), rusty(0x6b7780, 0.5, 2), [20, 12.3, z * 6.6]);
  }
  // The ring hangs below the end of it, with what is left of the cable.
  s.within([25.4, 10.6, 0], [0, 0, -0.2], () => {
    s.add(hoop(5.2, 0.95, 32, 9), IRONWORK, [0, 0, 0], 1, [0, 0.35, 0]);
    s.add(drum(1.15, 1.15, 7, 12), rusty(0x6b7780, 0.5, 2), [-0.6, 4.6, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
  });
  s.strut([22.6, 15.6, 2.7], [25.2, 14.6, 2.7], 2, 1.2, IRONWORK);
  s.strut([22.6, 15.6, -2.7], [25.2, 14.6, -2.7], 2, 1.2, IRONWORK);
  chain(
    s,
    [
      [26.4, 5.6, 0.8],
      [27.6, 3.4, 5],
      [28, 0.9, 12],
      [22, 0.8, 20],
      [12, 0.8, 24],
      [2, 0.6, 27],
    ],
    5.4,
    IRONWORK,
    6,
    11
  );
  // The rock it split when it came down.
  for (const [x, z, a, b, c, i, t] of [
    [15.6, 0, 6.6, 8.2, 8.6, 1, 0.3],
    [10.5, 6.4, 4.6, 4.8, 4.4, 2, 1],
    [11, -7, 4.4, 4.2, 4.6, 3, 2],
    [20.6, -5.6, 4, 4.4, 4, 4, 0.6],
  ])
    s.add(
      bend(rock(i + 70, i === 1 ? 6 : 4, 12), (v) => {
        v.y = Math.min(v.y, 0.86);
      }),
      DEEP,
      [x, i === 1 ? 2.8 : 0.8, z],
      [a, b, c],
      [0, t, 0]
    );
  for (const [x, z, k] of [
    [-24, 21.4, 2.2],
    [-29, -13, 2.4],
    [-18.6, -20, 1.8],
    [-29.4, 12.4, 1.9],
  ])
    s.add(
      rock(Math.round(k * 30), 3, 10),
      DEEP,
      [x, k * 0.3, z],
      [k, k * 0.8, k],
      [0, x, 0]
    );
  s.scatter(
    15,
    9,
    (p, n) =>
      p.y > 0.8 && n.y > 0.25 && !(Math.abs(p.z) < 6.8 && p.y > top(p.x) - 1.6),
    (p, n, q) => caps(s, glow, p, n, 0.9 + 1 * q(), p[0] > 0 ? 0 : 1, q)
  );
  s.barnacles(44, 3, 7, 0.85);
  s.weed(
    12,
    9,
    8,
    5,
    0,
    [0x3f6a5c, 0x2f5866, 0x54785a],
    (p) => Math.abs(p.z) < 6.6
  );
  s.sand(SAND.trench, [
    [-26, 13, 6, 5, 1.6],
    [-26, -13, 6, 5, 1.6],
    [14, 8.6, 8, 4, 1.2],
    [15, -10, 8, 4, 1.3],
    [-24, 0, 5, 7, 0.3],
  ]);
  return {
    body: s.done({ cell: 1, shade: [0.28, 0.32, 0.42], damp: 1 }),
    glow: glow.bare(),
  };
}
