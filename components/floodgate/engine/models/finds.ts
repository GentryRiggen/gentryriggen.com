import { Color, type BufferGeometry } from "three";
import {
  ball,
  beam,
  bend,
  blob,
  chain,
  crisp,
  dice,
  drum,
  hoop,
  lathe,
  limb,
  mossy,
  noise,
  rock,
  rope,
  rusty,
  Sculpt,
  smooth,
  type At,
  type Tint,
} from "@/components/tides-out/engine/models/kit";
import {
  bar,
  boards,
  BRASS,
  centred,
  DARK_TIMBER,
  finish,
  GOLD,
  pieces,
  sheet,
  slab,
} from "./kit";

/** What else lies buried. Built big, then brought to size round its middle. */

const PI = Math.PI;
const made = (s: Sculpt, half = 1, cell = 0.24, grain = 0.18) =>
  centred(finish(s, { cell, grain, shade: [0.42, 0.33, 0.28] }), half);

/** One coin lying anyhow. */
const coin = (s: Sculpt, at: At, r: number, turn: At) =>
  s.add(drum(r, r, r * 0.28, 9), GOLD, at, 1, turn);

export function minecart(): BufferGeometry {
  const s = new Sculpt();
  // A bit of line, torn off at both ends.
  for (let i = 0; i < 6; i += 1)
    s.add(
      beam(0.42, 0.24, 3.0, { worn: 0.1 }),
      DARK_TIMBER,
      [-2.65 + i * 1.06, 0.12, 0.05 * (i % 2)],
      1,
      [0, 0.05 * ((i % 3) - 1), 0]
    );
  const iron = rusty(0x7f8487, 0.72, 0.9);
  for (const z of [-0.95, 0.95])
    s.add(
      limb(
        [
          [-3.0, 0.34, z],
          [-1, 0.34, z],
          [2.0, 0.34, z],
          [2.75, 0.4, z],
          [3.2, 0.62, z + 0.12],
        ],
        0.1,
        10,
        5
      ),
      iron
    );
  // Wheels, spoked.
  for (const x of [-0.95, 0.95])
    for (const z of [-1, 1])
      s.within([x, 0.82, z * 0.95], [0, 0, x], () => {
        s.add(hoop(0.4, 0.09, 16, 5), 0x4a4644);
        s.add(drum(0.13, 0.13, 0.26, 8), 0x6b6562, [0, 0, 0], 1, [
          PI / 2,
          0,
          0,
        ]);
        for (let i = 0; i < 3; i += 1)
          s.add(slab(0.8, 0.09, 0.07), 0x5a5452, [0, 0, 0], 1, [
            0,
            0,
            (i * PI) / 3,
          ]);
      });
  s.add(slab(2.6, 0.2, 1.3), 0x4a4644, [0, 1.02, 0]);
  // The tub: boards that lean out, held by iron.
  const [w, d, h] = [2.7, 1.8, 1.45];
  s.within([0, 1.12, 0], [0, 0, 0], () => {
    for (let i = 0; i < 4; i += 1) {
      const [wide, out] = i % 2 ? [d, w / 2] : [w, d / 2];
      s.within([0, 0, 0], [0, (i * PI) / 2, 0], () => {
        s.within([0, 0, out], [0.17, 0, 0], () => {
          s.add(
            boards(wide, h, {
              n: i % 2 ? 6 : 9,
              top: wide + 0.5,
              seed: i + 2,
              vary: 0.4,
            }),
            pieces(0x9b6a3c, 0x7a5030, 0x8d8471)
          );
          for (const y of [0.1, h - 0.1]) {
            s.add(slab(wide + 0.1 + (0.5 * y) / h, 0.17, 0.12), iron, [
              0,
              y,
              0.07,
            ]);
            for (const u of [-0.36, 0, 0.36])
              s.add(ball(5, 3), 0x9a9490, [u * wide, y, 0.14], 0.055);
          }
        });
      });
    }
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        bar(
          s,
          [(x * w) / 2, 0, (z * d) / 2],
          [x * (w / 2 + 0.25), h, z * (d / 2 + 0.25)],
          0.17,
          0.17,
          iron
        );
    // Full to the top with gold.
    s.add(ball(12, 8), 0x6b4a22, [0, h - 0.3, 0], [1.4, 0.62, 0.95]);
    const roll = dice(4);
    for (let i = 0; i < 34; i += 1) {
      const a = i * 2.4;
      const q = Math.sqrt((i + 0.5) / 34);
      const r = 0.2 + 0.17 * roll();
      s.add(
        rock(i, 0, 6, 0.3),
        GOLD,
        [
          Math.cos(a) * q * 1.32,
          h - 0.2 + 0.55 * (1 - q * q),
          Math.sin(a) * q * 0.88,
        ],
        [r, r * 0.85, r],
        [roll() * 3, roll() * 3, 0]
      );
    }
  });
  s.add(rock(40, 0, 6, 0.3), GOLD, [1.9, 0.5, 1.2], 0.22);
  // A lamp on its front, and the brake.
  s.add(drum(0.2, 0.2, 0.3, 9), BRASS, [1.78, 1.9, 0], 1, [0, 0, PI / 2]);
  s.add(ball(8, 6), 0xffe0a0, [1.95, 1.9, 0], [0.07, 0.15, 0.15]);
  bar(s, [-1.2, 1.1, 1.1], [-1.65, 2.6, 1.35], 0.1, 0.07, iron);
  return made(s);
}

export function pot(): BufferGeometry {
  const s = new Sculpt();
  const line: [number, number][] = [
    [0.5, 0],
    [0.62, 0.05],
    [0.6, 0.2],
    [0.5, 0.28],
    [0.7, 0.5],
    [0.95, 0.8],
    [1.02, 0.9],
    [1.14, 1.15],
    [1.17, 1.24],
    [1.24, 1.5],
    [1.25, 1.8],
    [1.2, 2.02],
    [1.16, 2.12],
    [0.98, 2.38],
    [0.74, 2.58],
    [0.52, 2.72],
    [0.46, 2.9],
    [0.46, 3.15],
    [0.56, 3.32],
    [0.76, 3.4],
    [0.78, 3.5],
    [0.62, 3.52],
    [0.42, 3.3],
    [0.36, 2.9],
    [0, 2.8],
  ];
  const r = (y: number) => {
    const i = Math.max(
      1,
      line.findIndex(([, h]) => h >= y)
    );
    const [[r0, y0], [r1, y1]] = [line[i - 1], line[i]];
    return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  };
  const [clay, black, cream, red] = [0xd98242, 0x2a1d16, 0xf0d9a8, 0xa63a1e];
  const worn = (hex: number): Tint => {
    const base = new Color(hex);
    return (c, x, y, z) =>
      c.copy(base).multiplyScalar(0.84 + 0.3 * noise(x * 2, y * 2, z * 2));
  };
  // The ground of the painting: plain bands, each with clean edges.
  s.add(crisp(lathe(line, 30, 1.2)), (c, x, y, z) => {
    const band =
      y < 0.3
        ? black
        : y < 0.84
          ? clay
          : y < 1.2
            ? red
            : y < 2.05
              ? cream
              : y < 2.1
                ? red
                : y < 2.6
                  ? clay
                  : y < 3.3
                    ? clay
                    : black;
    worn(band)(c, x, y, z, 0, 0, 0);
  });
  /** A shape painted on its side: `at` gives how far round and how high. */
  const painted = (
    at: (u: number, v: number) => [number, number],
    hex: number,
    nu: number,
    nv: number,
    out = 0.014
  ) =>
    s.add(
      sheet(
        (u, v) => {
          const [a, y] = at(u, v);
          const q = r(y) + out;
          return [Math.sin(a) * q, y, Math.cos(a) * q];
        },
        nu,
        nv,
        { thick: 0, angle: 1.2 }
      ),
      worn(hex)
    );
  const round = (
    n: number,
    each: (a: number, wide: number, i: number) => void
  ) => {
    for (let i = 0; i < n; i += 1) each((i / n) * PI * 2, (PI * 2) / n, i);
  };
  // Rays up from the foot, teeth on the shoulder, leaves on the neck.
  round(16, (a, w) =>
    painted(
      (u, v) => [a + (u - 0.5) * w * 0.9 * (1 - v), 0.3 + 0.54 * v],
      black,
      1,
      4
    )
  );
  round(18, (a, w) =>
    painted((u, v) => [a + (u - 0.5) * w * v, 2.1 + 0.3 * v], black, 1, 3)
  );
  round(12, (a, w) =>
    painted(
      (u, v) => [
        a + (u - 0.5) * w * 0.8 * Math.sin(PI * (0.05 + 0.9 * v)),
        2.74 + 0.42 * v,
      ],
      black,
      2,
      4
    )
  );
  // Fine lines beside the bands.
  for (const y of [0.98, 1.08, 1.27, 1.97])
    painted(
      (u, v) => [u * PI * 2, y + 0.035 * v],
      y < 1.2 ? cream : black,
      30,
      1
    );
  // Fish, nose to tail right round it.
  round(5, (a, w) => {
    painted(
      (u, v) => {
        const half = 0.2 * Math.sin(PI * Math.min(1, u * 0.96 + 0.02)) ** 0.7;
        return [a + (u - 0.5) * w * 0.62, 1.62 + (v - 0.5) * 2 * half];
      },
      black,
      10,
      4
    );
    painted(
      (u, v) => [
        a - w * (0.27 + 0.13 * u),
        1.62 + (v - 0.5) * (0.06 + 0.42 * u),
      ],
      black,
      2,
      4
    );
    painted(
      (u, v) => [
        a + w * (0.02 - 0.16 * u),
        1.8 + 0.13 * v * (1 - u) + 0.02 * u,
      ],
      black,
      3,
      1
    );
    // Scales and an eye, scratched through to the pale.
    for (const k of [-0.12, -0.03, 0.06])
      painted(
        (u, v) => [
          a + w * (k + 0.03 * Math.sin(PI * v) + 0.014 * u),
          1.5 + 0.24 * v,
        ],
        cream,
        1,
        5,
        0.024
      );
    painted(
      (u, v) => [a + w * (0.19 + 0.035 * u), 1.65 + 0.06 * v],
      cream,
      1,
      1,
      0.026
    );
  });
  for (const x of [-1, 1])
    s.add(
      limb(
        [
          [x * 0.45, 3.05, 0],
          [x * 0.95, 3.12, 0],
          [x * 1.22, 2.75, 0],
          [x * 1.12, 2.2, 0],
        ],
        0.12,
        10,
        7
      ),
      worn(black)
    );
  const g = made(s, 1, 0.24, 0.16);
  g.rotateZ(0.3).rotateX(0.18);
  return centred(g, 0.95);
}

export function submarine(): BufferGeometry {
  const s = new Sculpt();
  const skin = rusty(0xf2b41c, 0.42, 1.3);
  const long = 3.2;
  s.within([0, 1.7, 0], [0, 0, 0], () => {
    s.add(
      bend(ball(24, 18).rotateZ(PI / 2), (v) => {
        const x = v.x;
        const r = Math.hypot(v.y, v.z) || 1;
        const want =
          x > 0 ? (1 - x ** 3.2) ** 0.5 : (1 - Math.abs(x) ** 2.2) ** 0.75;
        v.x = x * long;
        v.y *= (1.18 * want) / r;
        v.z *= (1.08 * want) / r;
      }),
      skin
    );
    const ring = (x: number, r: number, t: number, paint: number | Tint) =>
      s.add(hoop(r, t, 24, 5), paint, [x, 0, 0], [1, 1.09, 1], [0, PI / 2, 0]);
    ring(1.9, 0.98, 0.06, 0xb8791a);
    ring(0.35, 1.1, 0.06, 0xb8791a);
    ring(-1.35, 0.93, 0.06, 0xb8791a);
    // Rivets beside the bands.
    for (const x of [1.72, 0.17])
      for (let i = 0; i < 14; i += 1) {
        const a = (i / 14) * PI * 2;
        const r = x > 1 ? 1.0 : 1.09;
        s.add(
          ball(4, 3),
          0xd9a44a,
          [x, Math.cos(a) * r * 1.09, Math.sin(a) * r],
          0.05
        );
      }
    // The big window in front, and three on each side.
    const port = (at: At, r: number, turn: At) =>
      s.within(at, turn, () => {
        s.add(hoop(r, r * 0.24, 14, 5), BRASS);
        s.add(
          ball(12, 7),
          (c, x, y) => {
            c.set(0x173a4a).lerp(
              new Color(0x9fd8dc),
              0.8 * smooth(0, r * 1.5, y - x * 0.4)
            );
          },
          [0, 0, -0.02],
          [r, r, r * 0.35]
        );
        for (let i = 0; i < 6; i += 1)
          s.add(
            ball(4, 3),
            0x7a4e16,
            [Math.cos(i * 1.047) * r, Math.sin(i * 1.047) * r, r * 0.24],
            r * 0.1
          );
      });
    port([2.86, 0.08, 0], 0.56, [0, PI / 2, 0]);
    for (const z of [-1, 1])
      for (const x of [1.15, -0.35, -1.95 + 0.1])
        port([x, 0.22, z * (x < -1 ? 0.83 : 1.05)], x < -1 ? 0.22 : 0.31, [
          -0.2 * z,
          z > 0 ? 0 : PI,
          0,
        ]);
    // The tower, its hatch, rail and periscope.
    s.add(
      bend(drum(0.85, 0.68, 1.15, 18, 2), (v) => (v.x *= 1.3)),
      skin,
      [0.35, 1.5, 0]
    );
    s.add(
      hoop(0.68, 0.07, 18, 5),
      0xb8791a,
      [0.35, 2.08, 0],
      [1.3, 1, 1],
      [PI / 2, 0, 0]
    );
    s.add(
      drum(0.44, 0.44, 0.12, 12),
      rusty(0x9c4a2a, 0.5, 0.8),
      [0.35, 2.12, 0]
    );
    s.add(hoop(0.2, 0.035, 10, 4), BRASS, [0.35, 2.24, 0], 1, [PI / 2, 0, 0]);
    s.add(
      limb(
        [
          [-0.3, 2.0, 0],
          [-0.3, 3.0, 0],
          [-0.22, 3.18, 0],
          [0.12, 3.2, 0],
        ],
        0.1,
        9,
        7
      ),
      rusty(0xa9b0b0, 0.4, 0.7)
    );
    s.add(ball(7, 5), 0x9fd8dc, [0.14, 3.2, 0], [0.05, 0.09, 0.09]);
    port([1.27, 1.55, 0], 0.24, [0, PI / 2, 0]);
    // Fins and the screw.
    for (const [y, z] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      s.add(
        sheet(
          (u, v) => {
            const r = 0.35 + 1.0 * v;
            const x = -2.1 - 0.95 * u - 0.42 * v * (1 - u * 0.4);
            return [x, y * r, z * r];
          },
          4,
          3,
          { thick: 0.12 }
        ),
        rusty(0xc9402a, 0.4, 0.9)
      );
    s.add(drum(0.2, 0.12, 0.6, 9), 0x6a4a2a, [-3.3, 0, 0], 1, [0, 0, PI / 2]);
    for (let i = 0; i < 4; i += 1)
      s.within([-3.42, 0, 0], [(i * PI) / 2 + 0.4, 0, 0], () =>
        s.add(ball(8, 5), BRASS, [0, 0.42, 0], [0.07, 0.4, 0.2], [0, 0.6, 0])
      );
    // Skids.
    for (const z of [-0.62, 0.62]) {
      s.add(
        limb(
          [
            [-1.7, -1.4, z],
            [1.6, -1.4, z],
            [2.2, -1.15, z],
          ],
          0.09,
          8,
          6
        ),
        0x6a4a34
      );
      for (const x of [-1.1, 1.0])
        bar(s, [x, -1.4, z], [x, -0.8, z * 0.8], 0.12, 0.12, 0x6a4a34);
    }
  });
  return made(s);
}

export function pharaoh(): BufferGeometry {
  const s = new Sculpt();
  const [gold, blue] = [new Color(0xf0a51c), new Color(0x1d4f9a)];
  const shine: Tint = (c, _x, _y, _z, _nx, ny) =>
    c
      .set(0xe8a01c)
      .lerp(new Color(0xffd768), 0.8 * smooth(0, 0.9, ny))
      .lerp(new Color(0x9a5a12), 0.6 * smooth(0, -0.9, ny));
  // The striped cloth: over the head, out wide, and down in front.
  s.add(
    crisp(
      sheet(
        (u, v) => {
          const a = (u - 0.5) * 2 * 2.55;
          const y = 3.55 - 2.75 * v;
          const dome = Math.sqrt(
            Math.max(0, 1 - (1 - Math.min(1, v / 0.36)) ** 2)
          );
          const flare = smooth(0.2, 0.72, v) * 0.72 - 0.25 * smooth(0.72, 1, v);
          const w = (0.98 * dome + flare) * (1 - 0.0 * v);
          const deep = 0.92 * dome + 0.06 * smooth(0.3, 0.8, v);
          return [
            -Math.sin(a) * w,
            y,
            -Math.cos(a) * deep * (Math.cos(a) < 0 ? 0.55 : 1),
          ];
        },
        36,
        26,
        { thick: 0, angle: 1.0 }
      )
    ),
    (c, x, y, z) => {
      const band = Math.floor((3.55 - y) / (2.75 / 26)) % 2;
      c.copy(band ? gold : blue).multiplyScalar(
        0.94 + 0.2 * noise(x * 2, y * 2, z * 2)
      );
    }
  );
  // His head inside it.
  s.add(ball(14, 9), 0xc98214, [0, 2.72, -0.05], [0.84, 0.76, 0.74]);
  // The band over the brow.
  s.add(
    limb(
      [
        [-0.86, 2.62, 0.42],
        [-0.6, 2.86, 0.66],
        [0, 2.96, 0.82],
        [0.6, 2.86, 0.66],
        [0.86, 2.62, 0.42],
      ],
      0.1,
      14,
      6
    ),
    shine
  );
  // The face.
  s.add(
    bend(ball(26, 20), (v) => {
      const jaw = smooth(0.1, -1, v.y);
      v.x *= 0.78 - 0.24 * jaw;
      v.z = v.z * 0.62 + 0.1 * jaw * (v.z > 0 ? 1 : 0);
      v.y *= 0.98;
      // Sockets.
      const e = Math.exp(
        -(((Math.abs(v.x) - 0.3) / 0.17) ** 2) - ((v.y - 0.16) / 0.13) ** 2
      );
      if (v.z > 0) v.z -= 0.09 * e;
    }),
    shine,
    [0, 2.15, 0.28]
  );
  s.add(
    limb(
      [
        [0, 2.42, 0.82],
        [0, 2.2, 0.95],
        [0, 2.02, 1.03],
      ],
      [0.075, 0.13],
      6,
      8
    ),
    shine
  );
  for (const x of [-1, 1]) {
    s.add(ball(7, 5), shine, [x * 0.11, 2.0, 0.93], [0.09, 0.075, 0.09]);
    // The painted eye: white, black, and its long line.
    s.add(
      ball(12, 7),
      0x14162a,
      [x * 0.31, 2.31, 0.76],
      [0.235, 0.115, 0.07],
      [0, x * 0.42, 0]
    );
    s.add(
      ball(12, 7),
      0xfaf3e2,
      [x * 0.31, 2.31, 0.785],
      [0.175, 0.078, 0.07],
      [0, x * 0.42, 0]
    );
    s.add(ball(9, 6), 0x14100e, [x * 0.3, 2.31, 0.82], [0.075, 0.08, 0.06]);
    s.add(
      limb(
        [
          [x * 0.5, 2.3, 0.7],
          [x * 0.64, 2.26, 0.56],
          [x * 0.74, 2.24, 0.4],
        ],
        [0.045, 0.02],
        4,
        5
      ),
      0x1d2f6a
    );
    s.add(
      limb(
        [
          [x * 0.12, 2.5, 0.84],
          [x * 0.34, 2.58, 0.78],
          [x * 0.6, 2.47, 0.55],
        ],
        0.045,
        7,
        5
      ),
      0x1d2f6a
    );
    s.add(blob(3, 2, 0.2), shine, [x * 0.86, 2.15, 0.3], [0.12, 0.24, 0.16]);
  }
  s.add(ball(12, 6), 0xc97a18, [0, 1.76, 0.88], [0.25, 0.045, 0.1]);
  s.add(ball(12, 6), 0xdb8c1c, [0, 1.68, 0.87], [0.2, 0.055, 0.1]);
  // The beard, braided.
  for (let i = 0; i < 7; i += 1)
    s.add(
      drum(0.15 - 0.004 * i, 0.17 - 0.004 * i, 0.13, 9),
      i % 2 ? 0x1d4f9a : GOLD,
      [0, 1.26 - i * 0.13, 0.93 + 0.025 * i]
    );
  // The cobra on his brow.
  s.add(
    limb(
      [
        [0, 2.95, 0.78],
        [0, 3.16, 1.0],
        [0, 3.4, 0.98],
        [0, 3.52, 1.08],
        [0, 3.5, 1.22],
      ],
      (u) => 0.085 + 0.09 * Math.sin(u * PI),
      10,
      7
    ),
    GOLD
  );
  for (const x of [-1, 1])
    s.add(ball(5, 4), 0xc8321f, [x * 0.055, 3.55, 1.17], 0.035);
  // The broad collar, ring on ring of stones, and the shoulders.
  const rings = [
    0x1d4f9a, 0xe8a01c, 0x2fa39a, 0xe8a01c, 0xc8462a, 0xe8a01c, 0x1d4f9a,
  ];
  s.add(
    crisp(
      sheet(
        (u, v) => {
          const a = (0.5 - u) * 4;
          const r = 0.7 + v;
          return [
            Math.sin(a) * r * 1.12,
            1.28 - 0.62 * v ** 1.5,
            0.05 + Math.cos(a) * r * 0.82,
          ];
        },
        44,
        7,
        { thick: 0, angle: 1.1 }
      )
    ),
    (c, x, y, z) => {
      const v = ((1.28 - y) / 0.62) ** (1 / 1.5);
      const ring = Math.min(6, Math.max(0, Math.floor(v * 7)));
      c.set(rings[ring]);
      const a = Math.atan2(x, z);
      if (ring % 2 === 0)
        c.multiplyScalar(Math.floor(a * 14 + 50) % 2 ? 1.25 : 0.75);
    }
  );
  s.add(
    lathe(
      [
        [1.5, 0],
        [1.75, 0.15],
        [1.8, 0.45],
        [1.5, 0.85],
        [0.8, 1.2],
      ],
      26,
      0.8
    ),
    shine,
    [0, 0, -0.05],
    [1, 1, 0.72]
  );
  const g = made(s, 1, 0.2, 0.06);
  // Lying back, his face to the sky: seen from above he looks at you.
  g.rotateX(-0.72);
  return centred(g, 1);
}

export function rocket(): BufferGeometry {
  const s = new Sculpt();
  const [red, white] = [rusty(0xc8321f, 0.3, 1.1), rusty(0xf3ead6, 0.36, 1.1)];
  // Upright first: fat in the middle, a needle for a nose.
  const r = (y: number) => {
    const u = y / 7;
    return u < 0.35
      ? 0.62 + 0.52 * Math.sin((u / 0.35) * (PI / 2))
      : 1.14 * (1 - ((u - 0.35) / 0.66) ** 2.1);
  };
  const bands: [number, number, Tint][] = [
    [0, 0.7, red],
    [0.7, 2.0, white],
    [2.0, 2.5, red],
    [2.5, 4.4, white],
    [4.4, 6.9, red],
  ];
  for (const [y0, y1, paint] of bands) {
    const n = Math.max(2, Math.round((y1 - y0) / 0.35));
    s.add(
      lathe(
        Array.from({ length: n + 1 }, (_, i): [number, number] => {
          const y = y0 + ((y1 - y0) * i) / n;
          return [Math.max(0.03, r(y)), y];
        }),
        24,
        1
      ),
      paint
    );
    if (y0 > 0) {
      s.add(hoop(r(y0), 0.045, 24, 5), 0x8a8078, [0, y0, 0], 1, [PI / 2, 0, 0]);
      for (let i = 0; i < 14; i += 1) {
        const a = (i / 14) * PI * 2;
        s.add(
          ball(4, 3),
          0xb8aa94,
          [
            Math.cos(a) * r(y0 + 0.14) * 1.01,
            y0 + 0.14,
            Math.sin(a) * r(y0 + 0.14) * 1.01,
          ],
          0.045
        );
      }
    }
  }
  bar(s, [0, 6.7, 0], [0, 7.5, 0], 0.06, 0.06, 0x8a8078);
  s.add(ball(7, 5), BRASS, [0, 7.52, 0], 0.1);
  // Windows, a hatch, and a star on the side.
  for (const [y, size] of [
    [3.75, 0.36],
    [2.95, 0.26],
  ])
    for (const a of [0, PI])
      s.within([Math.sin(a) * r(y), y, Math.cos(a) * r(y)], [0, a, 0], () => {
        s.add(hoop(size, size * 0.26, 16, 6), BRASS);
        s.add(
          ball(12, 6),
          (c, x, yy) => {
            c.set(0x16303e).lerp(
              new Color(0xa6dbe0),
              0.75 * smooth(0, size * 1.4, yy - x * 0.4)
            );
          },
          [0, 0, -0.03],
          [size, size, 0.12]
        );
      });
  for (const x of [-1, 1])
    s.within([x * r(1.35), 1.35, 0], [0, (x * PI) / 2, 0], () => {
      s.add(
        boards(0.56, 0.9, { n: 2, proud: 0.02 }),
        rusty(0xb9b0a0, 0.6, 0.6),
        [0, -0.45, 0.03]
      );
      s.add(ball(5, 4), BRASS, [0.17, 0, 0.08], 0.05);
    });
  // Four fins on feet, and the bell.
  for (let i = 0; i < 4; i += 1)
    s.within([0, 0, 0], [0, (i * PI) / 2 + PI / 4, 0], () => {
      s.add(
        sheet(
          (u, v) => {
            // u: out from the hull; v: down it.
            const y0 = 2.5 - 1.7 * u ** 0.7;
            const y1 = 0.35 - 1.25 * u;
            const y = y0 + (y1 - y0) * v;
            return [
              0.55 + (r(Math.max(0, y)) - 0.6) * (1 - u) + 1.75 * u ** 0.85,
              y,
              0.07,
            ];
          },
          8,
          5,
          { thick: 0.14, angle: 0.7 }
        ),
        red
      );
      s.add(ball(8, 6), 0x6a5e56, [2.28, -0.95, 0], [0.2, 0.14, 0.2]);
    });
  s.add(
    lathe(
      [
        [0.42, 0.1],
        [0.36, -0.1],
        [0.62, -0.62],
        [0.55, -0.6],
        [0.28, -0.1],
        [0, -0.05],
      ],
      16,
      0.7
    ),
    0x4a4240
  );
  const g = finish(s, {
    cell: 0.26,
    grain: 0.14,
    shade: [0.42, 0.33, 0.28],
    drop: -1.2,
  });
  // It came down long ago: on its side, the nose up out of the ground.
  g.rotateY(PI / 2).rotateZ(-PI / 2 + 0.42);
  return centred(g, 1);
}

export function stonehead(): BufferGeometry {
  const s = new Sculpt();
  const stone = mossy(
    (c, x, y, z) =>
      c
        .set(0xa39d90)
        .lerp(
          new Color(0x77716a),
          smooth(0.35, 0.75, noise(x * 1.6, y * 1.1, z * 1.6))
        )
        .lerp(
          new Color(0xb9a079),
          0.5 * smooth(0.55, 0.8, noise(x * 0.7 + 8, y * 0.7, z))
        ),
    0x7f8450,
    0.22,
    0.9
  );
  const high = 6;
  const hill = (d: number, wide: number) => Math.exp(-((d / wide) ** 2));
  // One block, cut as they were cut: `x` across the face, `v` up it.
  const cut = (x: number, v: number): number => {
    const a = Math.abs(x);
    // The nose: a long ridge that widens, with nostrils curling out.
    const down = smooth(0.71, 0.45, v);
    const isNose = smooth(0.73, 0.69, v) * smooth(0.425, 0.455, v);
    const nose =
      isNose *
      (0.26 + 0.42 * down) *
      (1 - smooth(0.13 + 0.13 * down, 0.3 + 0.16 * down, a));
    const nostril = 0.2 * hill(a - 0.36, 0.13) * hill(v - 0.468, 0.022);
    // The brow: a shelf over deep eyes.
    const brow = 0.36 * hill(v - 0.742, 0.03) * (1 - smooth(0.85, 1.15, a));
    const eye = 0.5 * hill(v - 0.665, 0.034) * hill(a - 0.52, 0.32);
    const cheek = -0.18 * hill(v - 0.5, 0.07) * hill(a - 0.75, 0.3);
    // Thin lips that jut, and a square chin.
    const mouth = 1 - smooth(0.42, 0.62, a);
    const lips =
      0.22 * mouth * (hill(v - 0.392, 0.016) + hill(v - 0.348, 0.016)) -
      0.1 * mouth * hill(v - 0.37, 0.008);
    const chin = 0.32 * hill(v - 0.275, 0.034) * (1 - smooth(0.45, 0.85, a));
    const throat = -0.3 * hill(v - 0.2, 0.04) * (1 - smooth(0.6, 1.1, a));
    return nose + nostril + brow - eye + cheek + lips + chin + throat;
  };
  const N = 44;
  s.add(
    sheet(
      (u, v) => {
        // More of its corners go to the face than to the back.
        const t = u * 2 - 1;
        const a = PI * (0.62 * t + 0.38 * t ** 3);
        const [side, front] = [Math.sin(a), Math.cos(a)];
        const shut = Math.sqrt(Math.max(0, 1 - smooth(0.93, 1, v) ** 2));
        const neck = 0.42 * smooth(0.22, 0.06, v);
        const half =
          (1.12 +
            0.1 * smooth(0.25, 0.5, v) -
            0.1 * smooth(0.75, 0.95, v) +
            neck * 1.5) *
          (0.02 + 0.98 * shut);
        const x = Math.sign(side) * Math.abs(side) ** 0.72 * half;
        const deep =
          (front > 0 ? 0.86 : 1.0 + neck * 0.6) * (0.02 + 0.98 * shut);
        const isFace = smooth(0.15, 0.5, front);
        // Long ears down both sides.
        const ear =
          0.2 *
          smooth(0.36, 0.4, v) *
          smooth(0.74, 0.7, v) *
          hill(front + 0.05, 0.24);
        const z =
          Math.sign(front) * Math.abs(front) ** 0.66 * deep +
          isFace * cut(x, v) * shut;
        const k = 1 + 0.05 * (noise(x * 3, v * 14, z * 3) - 0.5);
        return [
          (x + Math.sign(side) * ear) * k,
          v * high - (1 - shut) * 0.12,
          (z - 0.5 * (v - 0.5)) * k,
        ];
      },
      N,
      52,
      { thick: 0, isLoop: true, angle: 0.7 }
    ),
    stone
  );
  const g = made(s, 1, 0.2, 0.3);
  g.rotateX(-0.14).rotateZ(0.07);
  return centred(g, 0.82);
}

export function treasure(): BufferGeometry {
  const s = new Sculpt();
  const wood = pieces(0x8a4f28, 0x6e3c1e, 0x7d6a50);
  const iron: Tint = (c, x, y, z) =>
    c
      .set(0x5d5648)
      .lerp(new Color(0xc08a34), smooth(0.35, 0.7, noise(x * 2, y * 2, z * 2)));
  const [w, d, h] = [3.6, 2.1, 1.35];
  for (let i = 0; i < 4; i += 1) {
    const [wide, out] = i % 2 ? [d, w / 2] : [w, d / 2];
    s.within([0, 0.1, 0], [0, (i * PI) / 2, 0], () => {
      // Boards lying along it.
      for (let k = 0; k < 4; k += 1)
        s.add(slab(wide, h / 4 - 0.03, 0.16 + 0.02 * (k % 2)), wood, [
          0,
          (k + 0.5) * (h / 4),
          out - 0.06,
        ]);
      for (const y of [0.08, h - 0.04])
        s.add(slab(wide + 0.18, 0.16, 0.14), iron, [0, y, out + 0.05]);
      if (i % 2) return;
      for (const x of [-1.1, 0, 1.1]) {
        s.add(slab(0.24, h, 0.12), iron, [x, h / 2, out + 0.06]);
        for (const y of [0.3, 0.68, 1.05])
          s.add(ball(5, 3), GOLD, [x, y, out + 0.13], 0.06);
      }
    });
  }
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      s.add(slab(0.3, h + 0.16, 0.3), iron, [
        x * (w / 2 - 0.02),
        h / 2 + 0.1,
        z * (d / 2 - 0.02),
      ]);
  s.add(slab(w - 0.1, 0.1, d - 0.1), 0x3a2214, [0, 0.1, 0]);
  // The lid: a barrel top, thrown open.
  s.within([0, h + 0.12, -d / 2], [-1.15, 0, 0], () => {
    const n = 7;
    const [ry, rz] = [0.8, d / 2];
    for (let i = 0; i < n; i += 1) {
      const [a, b] = [(i / n) * PI, ((i + 1) / n) * PI];
      const p = (t: number): At => [
        0,
        Math.sin(t) * ry,
        d / 2 - Math.cos(t) * rz,
      ];
      const [p0, p1] = [p(a), p(b)];
      const mid = [(p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2];
      const long = Math.hypot(p1[1] - p0[1], p1[2] - p0[2]);
      const tip = Math.atan2(-(p1[1] - p0[1]), p1[2] - p0[2]);
      s.add(slab(w, 0.13, long - 0.015), wood, [0, mid[0], mid[1]], 1, [
        tip,
        0,
        0,
      ]);
      for (const x of [-1.68, -0.6, 0.6, 1.68])
        s.add(
          slab(0.24, 0.1, long + 0.05),
          iron,
          [x, mid[0] + 0.09 * Math.cos(tip), mid[1] + 0.09 * Math.sin(tip)],
          1,
          [tip, 0, 0]
        );
      for (const x of [-1, 1])
        s.add(slab(0.1, mid[0] + 0.05, long), 0x5a3018, [
          x * (w / 2 - 0.1),
          mid[0] / 2,
          mid[1],
        ]);
    }
    s.add(slab(0.5, 0.42, 0.12), GOLD, [0, 0.08, d + 0.06]);
  });
  s.add(slab(0.56, 0.52, 0.12), GOLD, [0, h - 0.22, d / 2 + 0.12]);
  s.add(slab(0.09, 0.2, 0.05), 0x1c120c, [0, h - 0.26, d / 2 + 0.19]);
  // Gold, heaped over the edge.
  s.add(
    bend(
      ball(22, 14),
      (v) =>
        (v.y = Math.max(
          -0.4,
          v.y + 0.12 * (noise(v.x * 6, v.y * 6, v.z * 6) - 0.5)
        ))
    ),
    GOLD,
    [0, h - 0.18, 0],
    [1.66, 0.74, 0.92]
  );
  const roll = dice(9);
  for (let i = 0; i < 52; i += 1) {
    const a = i * 2.4;
    const q = Math.sqrt((i + 0.5) / 52);
    coin(
      s,
      [
        Math.cos(a) * q * 1.62,
        h - 0.12 + 0.72 * Math.sqrt(Math.max(0, 1 - q * q)),
        Math.sin(a) * q * 0.92,
      ],
      0.17,
      [roll() - 0.2, roll() * 3, roll() - 0.5]
    );
  }
  for (const [x, z, k] of [
    [2.15, 0.7, 0],
    [1.75, 1.35, 1],
    [0.8, 1.5, 0],
    [-0.4, 1.62, 1],
    [-1.9, 1.25, 0],
    [2.3, -0.2, 1],
    [-2.2, 0.4, 0],
  ])
    coin(s, [x, 0.06 + 0.07 * k, z], 0.19, [0.25 * k, x, 0.2]);
  // Jewels, a crown and a cup.
  [0xc8242c, 0x1f8f5a, 0x2a5fc4, 0xc8242c, 0x8a3fae, 0x1f8f5a].forEach(
    (hex, i) =>
      s.add(
        drum(0.0, 0.17, 0.16, 6),
        (c, _x, y) =>
          c.set(hex).multiplyScalar(0.7 + 0.9 * smooth(-0.05, 0.1, y)),
        [
          -1.1 + i * 0.44,
          h + 0.42 + 0.12 * Math.sin(i * 2.2),
          0.42 + 0.12 * Math.cos(i * 3),
        ],
        1.15,
        [0.5, i, 0]
      )
  );
  s.within([-0.62, h + 0.66, -0.05], [0.25, 0.3, 0.2], () => {
    s.add(drum(0.4, 0.42, 0.24, 16, 1, true), GOLD);
    s.add(drum(0.36, 0.36, 0.2, 12), 0x8a1c2a, [0, 0.05, 0]);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * PI * 2;
      s.add(
        drum(0.12, 0.01, 0.3, 4),
        GOLD,
        [Math.cos(a) * 0.42, 0.24, Math.sin(a) * 0.42],
        [1, 1, 0.5],
        [0, -a + PI / 2, 0]
      );
      s.add(
        ball(5, 4),
        i % 2 ? 0xc8242c : 0x2a5fc4,
        [Math.cos(a) * 0.42, 0.41, Math.sin(a) * 0.42],
        0.055
      );
    }
  });
  s.add(
    lathe(
      [
        [0.24, 0],
        [0.22, 0.05],
        [0.06, 0.12],
        [0.05, 0.36],
        [0.2, 0.5],
        [0.27, 0.8],
        [0.24, 0.8],
        [0.12, 0.55],
        [0, 0.52],
      ],
      14,
      0.7
    ),
    GOLD,
    [0.92, h + 0.36, 0.05],
    1.15,
    [0.12, 0, -0.35]
  );
  return made(s, 1, 0.22, 0.12);
}

export function anchor(): BufferGeometry {
  const s = new Sculpt();
  const iron = rusty(0x5a4a44, 0.95, 1.1);
  // Upright first: the ring above, the arms below.
  s.add(
    limb(
      [
        [0, 0.3, 0],
        [0, 2, 0],
        [0, 4.6, 0],
      ],
      (u) => 0.3 - 0.09 * u,
      8,
      8
    ),
    iron
  );
  s.add(
    limb(
      [
        [-2.0, 1.75, 0],
        [-1.6, 0.85, 0],
        [-0.8, 0.3, 0],
        [0, 0.18, 0],
        [0.8, 0.3, 0],
        [1.6, 0.85, 0],
        [2.0, 1.75, 0],
      ],
      (u) => 0.2 + 0.17 * Math.sin(u * PI),
      20,
      8
    ),
    iron
  );
  for (const x of [-1, 1]) {
    // Flukes: broad, pointed blades.
    s.within([x * 1.86, 1.55, 0], [0, 0, x * -0.32], () =>
      s.add(
        sheet(
          (u, v) => {
            const w = 0.62 * (1 - v ** 1.6) + 0.02;
            return [
              x * (0.06 - 0.2 * v),
              -0.55 + 1.5 * v,
              -x * (u - 0.5) * 2 * w,
            ];
          },
          6,
          7,
          { thick: 0.13 }
        ),
        iron
      )
    );
  }
  s.add(ball(9, 6), iron, [0, 0.1, 0], [0.42, 0.26, 0.3]);
  // The stock, set across: wood, bound with iron.
  s.add(
    beam(3.5, 0.42, 0.42, {
      seg: 6,
      taper: (u) => 0.62 + 0.42 * Math.sin(u * PI),
    }),
    pieces(0x8a5f38, 0x6d4828),
    [0, 4.0, 0],
    1,
    [0, PI / 2 - 0.5, 0]
  );
  for (const k of [-1.25, -0.5, 0.5, 1.25])
    s.within([0, 4.0, 0], [0, PI / 2 - 0.5, 0], () =>
      s.add(
        hoop(0.21 - 0.045 * Math.abs(k) + 0.04, 0.045, 10, 4),
        iron,
        [k, 0, 0],
        1.12,
        [0, PI / 2, 0]
      )
    );
  s.add(hoop(0.52, 0.12, 18, 7), iron, [0, 4.95, 0]);
  chain(
    s,
    [
      [0, 5.4, 0.05],
      [0.7, 5.5, 0.4],
      [1.5, 4.8, 0.62],
      [1.9, 3.8, 0.5],
      [2.7, 3.2, 0.4],
      [3.1, 2.3, 0.3],
    ],
    0.72,
    iron,
    5,
    9
  );
  const g = finish(s, {
    cell: 0.26,
    grain: 0.35,
    shade: [0.4, 0.3, 0.26],
    drop: -0.4,
  });
  // Fallen over, one fluke in the air.
  g.rotateX(-0.95).rotateY(0.2).rotateZ(0.12);
  return centred(g, 1);
}

export function bottle(): BufferGeometry {
  const s = new Sculpt();
  const R = 1.25;
  // Along x, the neck at +x. Radius along it.
  const r = (x: number) =>
    x < 1.6
      ? R
      : 0.4 +
        (R - 0.4) * (0.5 + 0.5 * Math.cos(Math.min(1, (x - 1.6) / 1.15) * PI));
  const glass: Tint = (c, _x, _y, _z, _nx, ny, nz) => {
    // Clear green glass: pale where the sky lies on it, deep at its edges.
    const rim = 1 - Math.abs(ny * 0.8 + nz * 0.45);
    c.set(0x3f9a7c).lerp(new Color(0x14463c), 0.75 * smooth(0.3, 1, rim));
    c.lerp(
      new Color(0xd6f5e4),
      0.75 * smooth(0.82, 0.98, ny * 0.75 + nz * 0.62)
    );
  };
  s.within([0, R + 0.05, 0], [0, 0, 0], () => {
    // Its body has a wide window on top, both sides: that is how you see in.
    s.add(
      sheet(
        (u, v) => {
          const x = -2.55 + 6.45 * v;
          const a = u * PI * 2;
          const q =
            r(x) * (x < -2.3 ? 0.86 + 0.14 * smooth(-2.55, -2.3, x) : 1);
          return [x, Math.sin(a) * q, Math.cos(a) * q];
        },
        30,
        30,
        {
          thick: 0.09,
          isLoop: true,
          angle: 1,
          keep: (u, v) => {
            const x = -2.55 + 6.45 * v;
            const up = Math.sin(u * PI * 2);
            const isBand = up > 0.985;
            return !(x > -2.05 && x < 1.75 && up > -0.02 && !isBand);
          },
        }
      ),
      glass
    );
    // The thick foot, with its dent, and bright lines where glass catches sun.
    s.add(drum(R * 0.95, R * 0.86, 0.12, 24), 0x2a6f5c, [-2.56, 0, 0], 1, [
      0,
      0,
      PI / 2,
    ]);
    for (const a of [0.35, 1.05, PI - 1.05, PI - 0.35])
      s.add(
        limb(
          [
            [-2.05, Math.sin(a) * R, Math.cos(a) * R],
            [-0.2, Math.sin(a) * R, Math.cos(a) * R],
            [1.76, Math.sin(a) * r(1.76), Math.cos(a) * r(1.76)],
          ],
          0.028,
          5,
          4
        ),
        0xc9f0de
      );
    for (const x of [-2.05, 1.72])
      s.add(hoop(r(x), 0.05, 26, 5), 0x9fdcc4, [x, 0, 0], 1, [0, PI / 2, 0]);
    // The lip, wound with string, and the cork.
    s.add(hoop(0.43, 0.1, 16, 6), 0x3f9a7c, [3.8, 0, 0], 1, [0, PI / 2, 0]);
    for (let i = 0; i < 4; i += 1)
      s.add(
        rope(
          [
            [3.2 + i * 0.09, 0.44, 0],
            [3.2 + i * 0.09, 0, 0.44],
            [3.2 + i * 0.09, -0.44, 0],
            [3.2 + i * 0.09, 0, -0.44],
          ],
          0.05,
          14,
          true
        ),
        0xd2b27a
      );
    s.add(
      drum(0.36, 0.42, 0.7, 12),
      pieces(0xc99b62, 0xa87a48),
      [4.05, 0, 0],
      1,
      [0, 0, -PI / 2]
    );
    // Inside: a blue sea with a swell on it.
    s.add(
      sheet(
        (u, v) => {
          const x = -2.3 + 4.3 * u;
          const y =
            -0.22 + 0.09 * Math.sin(x * 4) + 0.06 * Math.sin(v * 9 + x * 2);
          const q = Math.sqrt(Math.max(0, (r(x) * 0.95) ** 2 - y * y));
          return [x, y, -(v - 0.5) * 2 * q];
        },
        22,
        10,
        { thick: 0, angle: 0.7 }
      ),
      (c, x, y, z) =>
        c
          .set(0x1c6d9a)
          .lerp(new Color(0xe9fbff), smooth(-0.17, -0.06, y))
          .multiplyScalar(0.9 + 0.2 * noise(x * 3, y, z * 3))
    );
    // The ship.
    s.within([-0.25, -0.22, 0], [0.04, 0, 0.05], () => {
      s.add(
        bend(ball(16, 10), (v) => {
          v.y = v.y > 0 ? 0.0 + 0.24 * Math.abs(v.x) ** 2.4 : v.y * 0.38;
          v.x *= 1.22;
          v.z *= 0.34;
        }),
        (c, _x, y) =>
          c.set(y > -0.02 ? 0xe0b06a : y > -0.13 ? 0xf3e6c4 : 0x7a3a20),
        [0, 0.26, 0]
      );
      s.add(slab(0.5, 0.2, 0.5), 0x8a4a26, [-0.95, 0.52, 0]);
      bar(s, [1.1, 0.42, 0], [1.72, 0.66, 0], 0.05, 0.05, 0x6b4022);
      const sail = (x: number, y: number, w: number, h: number) =>
        s.add(
          sheet(
            (u, v) => [
              0.2 *
                Math.sin(u * PI) *
                Math.sin((0.15 + 0.85 * (1 - v)) * PI * 0.6),
              (v - 0.5) * h,
              -(u - 0.5) * w * (1 - 0.2 * v),
            ],
            6,
            4,
            { thick: 0.025, angle: 1.2 }
          ),
          (c, _x, yy, z) =>
            c
              .set(0xfbf1da)
              .multiplyScalar(0.86 + 0.18 * noise(z * 4, yy * 4, 1)),
          [x, y, 0]
        );
      for (const [x, top] of [
        [0.6, 1.1],
        [-0.05, 1.28],
        [-0.72, 1.05],
      ]) {
        bar(s, [x, 0.28, 0], [x, top, 0], 0.055, 0.055, 0x5a361c);
        sail(x + 0.02, 0.28 + (top - 0.28) * 0.36, 0.92, (top - 0.28) * 0.5);
        sail(x + 0.02, 0.28 + (top - 0.28) * 0.82, 0.62, (top - 0.28) * 0.32);
        s.add(slab(0.24, 0.12, 0.02), 0xc8321f, [x - 0.12, top + 0.05, 0]);
      }
    });
  });
  const g = made(s, 1, 0.2, 0.05);
  g.rotateZ(0.12);
  return centred(g, 1);
}
