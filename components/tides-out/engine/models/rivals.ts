import {
  ball,
  beam,
  bend,
  blob,
  BRASS,
  CHROME,
  crease,
  crisp,
  drum,
  eye,
  fade,
  hoop,
  lathe,
  limb,
  noise,
  patchy,
  rope,
  ROPE,
  rusty,
  Sculpt,
  sheet,
  smooth,
  strap,
  type At,
  type Model,
  type Tint,
} from "./kit";

/** The other drivers' cars, along +x, each about 9 long with its driver in. */

const cart = { cell: 0.3, grain: 0.2 };

/** A fat sand tyre standing on the ground at x, z. */
export function wheel(
  s: Sculpt,
  x: number,
  z: number,
  r: number,
  wide: number,
  hub: number | Tint = 0xf0e6cc
): void {
  s.within([x, r, z], [Math.PI / 2, 0, 0], () => {
    const w = wide / 2;
    s.add(
      lathe(
        [
          [r * 0.56, -w * 0.8],
          [r * 0.84, -w],
          [r * 0.97, -w * 0.7],
          [r * 0.97, w * 0.7],
          [r * 0.84, w],
          [r * 0.56, w * 0.8],
        ],
        18,
        0.7
      ),
      0x23262a
    );
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      s.add(
        beam(0.16 * r, wide * 0.94, 0.26 * r),
        0x2e3236,
        [Math.cos(a) * r * 0.95, 0, Math.sin(a) * r * 0.95],
        1,
        [0, -a, 0]
      );
    }
    s.add(
      lathe(
        [
          [0, -w * 0.62],
          [r * 0.58, -w * 0.72],
          [r * 0.58, w * 0.72],
          [r * 0.2, w * 0.5],
          [r * 0.16, w * 0.8],
          [0, w * 0.86],
        ],
        12,
        0.5
      ),
      hub
    );
  });
}

/** A claw along +x, open, about 1 long. */
export function claw(s: Sculpt, at: At, size: number, turn: At, paint: Tint) {
  s.within(
    at,
    turn,
    () => {
      s.add(blob(3, 3, 0.1), paint, [0, 0, 0], [0.42, 0.34, 0.26]);
      s.add(
        limb(
          [
            [0.15, 0.14, 0],
            [0.6, 0.34, 0],
            [1.05, 0.1, 0],
          ],
          (u) => 0.22 * (1 - u) + 0.03,
          6,
          6
        ),
        paint
      );
      s.add(
        limb(
          [
            [0.15, -0.14, 0],
            [0.55, -0.24, 0],
            [0.92, -0.02, 0],
          ],
          (u) => 0.16 * (1 - u) + 0.03,
          6,
          6
        ),
        paint
      );
      for (let i = 0; i < 3; i += 1)
        s.add(
          ball(5, 4),
          0xfbead0,
          [0.42 + i * 0.17, 0.17 - i * 0.03, 0],
          0.045
        );
    },
    size
  );
}

/** An octopus's own bath, on wheels, with what it stole. The driver sits at
 *  `THIEF_SEAT`. */
export const THIEF_SEAT: At = [-0.4, 1.7, 0];
export function thiefbuggy(): Model {
  const s = new Sculpt();
  const enamel = (c: Parameters<Tint>[0], x: number, y: number, z: number) => {
    c.set(0xf2ecdc).multiplyScalar(
      0.72 + 0.34 * smooth(0.8, 3, y + 0.5 * noise(x, y, z))
    );
  };
  // The tub: steep at the tap end, sloped at the back.
  s.add(
    sheet(
      (u, v) => {
        const a = -u * Math.PI * 2;
        const k = Math.max(0, 1 - v);
        const r = 0.3 + 0.7 * Math.sqrt(Math.max(0, 1 - k * k));
        const lip = v > 0.85 ? 1 + (v - 0.85) * 0.9 : 1;
        const x = Math.cos(a);
        return [
          x * r * lip * 3.1 - (x < 0 ? 0.5 * v : 0),
          0.95 + 2.1 * v + (x < 0 ? 0.35 * v * -x : 0),
          Math.sin(a) * r * lip * 1.65,
        ];
      },
      28,
      7,
      { thick: 0.16, isLoop: true, angle: 1 }
    ),
    enamel
  );
  s.add(ball(18, 6), 0xd8d2c0, [-0.1, 1.1, 0], [1.1, 0.24, 0.7]);
  const lip: At[] = [];
  for (let i = 0; i < 20; i += 1) {
    const a = (i / 20) * Math.PI * 2;
    const x = Math.cos(a);
    lip.push([
      x * 3.5 - (x < 0 ? 0.5 : 0),
      3.05 + (x < 0 ? -0.35 * x : 0),
      Math.sin(a) * 1.87,
    ]);
  }
  s.add(limb(lip, 0.17, 40, 6, true), 0xe2491c);
  // Taps for headlamps, and a shower for an aerial.
  for (const z of [-0.6, 0.6]) {
    s.add(
      limb(
        [
          [3.2, 2.7, z],
          [3.5, 3.5, z],
          [4.05, 3.45, z],
          [4.15, 3, z],
        ],
        0.16,
        9,
        7
      ),
      CHROME
    );
    for (const a of [0, 1.05, 2.1])
      s.add(beam(0.7, 0.12, 0.14), CHROME, [3.42, 3.75, z], 1, [0, a, 0]);
  }
  s.add(
    limb(
      [
        [-3.2, 2.6, 1.1],
        [-3.5, 4.6, 1.2],
        [-3, 5.9, 0.9],
        [-2.3, 5.8, 0.6],
      ],
      0.11,
      12,
      6
    ),
    CHROME
  );
  s.add(drum(0.62, 0.2, 0.4, 12), CHROME, [-2.15, 5.6, 0.55], 1, [0, 0, -0.35]);
  // Axles, legs like lion's feet, and odd wheels.
  for (const x of [2.1, -2.1])
    s.add(drum(0.16, 0.16, 4.2, 7), 0x3a3c3e, [x, 1.1, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
  for (const z of [-2.1, 2.1]) {
    wheel(s, 2.1, z, 1.05, 0.8, 0xe2491c);
    wheel(s, -2.1, z, 1.25, 0.95, 0x1f8f96);
  }
  // Loot in a sack behind.
  s.add(
    blob(8, 4, 0.25, 0.7),
    patchy(0x8a744e, 0xa98e62, 0.5),
    [-2.5, 3.4, -0.5],
    [1, 0.95, 0.9]
  );
  s.add(
    rope(
      [
        [-2.9, 4.2, -0.8],
        [-2.4, 4.32, -0.4],
        [-2.1, 4.15, -0.7],
        [-2.6, 4.2, -1],
      ],
      0.1,
      12,
      true
    ),
    0x6b4a2a
  );
  for (let i = 0; i < 7; i += 1)
    s.add(
      drum(0.3, 0.3, 0.09, 10),
      0xe8a41c,
      [-1.8 + 0.25 * (i % 3), 3 + i * 0.09, -0.9 + 0.3 * (i % 2)],
      1,
      [0.3 * i, 0, 0.5 - 0.2 * i]
    );
  // A plug on its chain, dragging.
  s.add(
    limb(
      [
        [-3.6, 2.8, 0.4],
        [-4, 1.4, 0.5],
        [-4.4, 0.3, 0.6],
      ],
      0.06,
      8,
      4
    ),
    CHROME
  );
  s.add(drum(0.45, 0.36, 0.3, 12), 0x1d1f22, [-4.5, 0.2, 0.62]);
  return { body: s.done(cart) };
}

/** Number one: a crab with a whelk shell on wheels, and very sure of it. */
export function rivalcart1(): Model {
  const s = new Sculpt();
  const RED = patchy(0xc8321a, 0xe8602a, 0.8, 0.3);
  // The shell: whorls getting smaller towards the back.
  s.add(
    limb(
      Array.from({ length: 26 }, (_, i): At => {
        const u = i / 25;
        const a = u * Math.PI * 7 + 0.6;
        const r = 1.35 * (1 - u) ** 1.15;
        return [
          0.4 - u * 5.4,
          3.2 + Math.cos(a) * r + u * 0.7,
          Math.sin(a) * r,
        ];
      }),
      (u) => 1.5 * (1 - u) ** 1.05 + 0.05,
      60,
      9
    ),
    (c, x, y, z) => {
      c.set(Math.sin(x * 5.2 + z * 1.6 + y) > 0.35 ? 0x9a4a24 : 0xf0dcb4);
      c.multiplyScalar(0.85 + 0.3 * noise(x * 2, y * 2, z * 2));
    }
  );
  // The chassis: a plank and a bumper off a jetty.
  s.add(
    beam(7.6, 0.42, 2.2, { seg: 3 }),
    patchy(0x7a5a38, 0x99744a, 0.9),
    [0, 1.35, 0]
  );
  s.add(
    limb(
      [
        [4, 1.4, -1.9],
        [4.4, 1.5, 0],
        [4, 1.4, 1.9],
      ],
      0.26,
      8,
      7
    ),
    BRASS
  );
  for (const z of [-2.6, 2.6]) {
    wheel(s, 2.9, z, 1.3, 1.1, 0xf6c22e);
    wheel(s, -2.9, z, 1.55, 1.3, 0xf6c22e);
  }
  for (const x of [2.9, -2.9])
    s.add(drum(0.18, 0.18, 5, 7), 0x3a3c3e, [x, 1.4, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
  // The crab in the door of it.
  s.add(blob(4, 5, 0.12), RED, [2, 2.7, 0], [1.35, 0.95, 1.75]);
  s.add(ball(14, 8), 0xf2c79a, [2.5, 2.35, 0], [0.95, 0.6, 1.3]);
  for (const z of [-0.55, 0.55]) {
    s.add(
      limb(
        [
          [2.6, 3.3, z],
          [2.75, 4.1, z * 1.15],
        ],
        0.13,
        3,
        6
      ),
      RED
    );
    eye(s, [2.8, 4.4, z * 1.2], 0.36, [0, -z * 0.35, -0.1]);
    // Cross brows.
    s.add(beam(0.16, 0.14, 0.7), 0x7a1a10, [2.98, 4.74, z * 1.15], 1, [
      z * -0.7,
      0,
      0,
    ]);
  }
  for (const z of [-1, 1]) {
    s.add(
      limb(
        [
          [2, 2.8, z * 1.5],
          [2.9, 3.2, z * 2.2],
          [3.5, 3.5, z * 1.9],
        ],
        [0.28, 0.22],
        6,
        7
      ),
      RED
    );
    for (let i = 0; i < 3; i += 1)
      s.add(
        limb(
          [
            [1.5 - i * 0.5, 2.5, z * 1.3],
            [1.5 - i * 0.6, 3, z * 2.2],
            [1.7 - i * 0.7, 1.6, z * 2.5],
          ],
          [0.16, 0.05],
          6,
          5
        ),
        RED
      );
  }
  claw(s, [3.7, 3.7, 1.8], 1.5, [0, -0.1, 0.5], RED);
  claw(s, [3.5, 3.6, -1.9], 1.05, [0, 0.15, 0.3], RED);
  s.add(hoop(0.62, 0.1, 16, 5), 0x23262a, [3.2, 3, 0], 1, [
    0,
    Math.PI / 2,
    0.5,
  ]);
  number(s, [-0.4, 3.3, 1.55], 0);
  return { body: s.done(cart) };
}

/** A race roundel on a cart's side (both sides), bare: they carry stripes. */
function number(s: Sculpt, at: At, tilt: number) {
  for (const side of [1, -1])
    s.within(
      [at[0], at[1], at[2] * side],
      [side * (Math.PI / 2 + tilt), 0, 0],
      () => {
        s.add(drum(0.95, 0.95, 0.2, 20), 0xf8efdc);
        s.add(drum(0.62, 0.62, 0.26, 18), 0xe2491c);
        s.add(drum(0.34, 0.34, 0.32, 14), 0xf6c22e);
      }
    );
}

/** Number two: a turtle flat out on a truck made of a surfboard. */
export function rivalcart2(): Model {
  const s = new Sculpt();
  const lines = [
    0x1d9a9a, 0x1d9a9a, 0xf6ecd4, 0xf6c22e, 0xf08a2a, 0xe2491c, 0xf6ecd4,
    0xe2491c, 0xf08a2a, 0xf6c22e, 0xf6ecd4, 0x1d9a9a, 0x1d9a9a,
  ];
  s.add(
    crisp(
      sheet(
        (u, v) => {
          const x = 2 * u - 1;
          const half = 1.75 * Math.max(0.02, 1 - Math.abs(x) ** 2.6) ** 0.6;
          const w = 1 - 2 * v;
          return [
            x * 4.7,
            2.12 + 0.5 * Math.max(0, x) ** 4 + 0.2 * x * x - 0.1 * w * w,
            w * half,
          ];
        },
        22,
        13,
        { thick: 0.32, angle: 0.9 }
      )
    ),
    (c, x, _y, z) => {
      const half = 1.75 * Math.max(0.02, 1 - Math.abs(x / 4.7) ** 2.6) ** 0.6;
      c.set(lines[Math.floor(((z / half + 1) / 2) * 13)] ?? 0x1d9a9a);
    }
  );
  for (const x of [2.7, -2.7]) {
    s.add(beam(1.5, 0.5, 1.2), CHROME, [x, 1.55, 0]);
    s.add(drum(0.2, 0.2, 4.6, 8), CHROME, [x, 1.05, 0], 1, [Math.PI / 2, 0, 0]);
    for (const z of [-2.4, 2.4]) wheel(s, x, z, 1.05, 1.15, 0xf6c22e);
  }
  const SKIN = patchy(0x4c7a3a, 0x7aa24c, 0.5, 0.3);
  // The shell: plates with dark seams.
  s.add(
    crisp(
      bend(ball(36, 22), (v) => {
        if (v.y < 0) v.y *= 0.25;
      })
    ),
    (c, x, y, z) => {
      // Plates in rows, each row's seams between the last one's.
      const row = Math.floor(
        (Math.acos(Math.max(-1, Math.min(1, y / 1.75))) / Math.PI) * 22
      );
      const col = Math.floor(
        (Math.atan2(z / 1.95, x / 2.35) / Math.PI + 1) * 18
      );
      const isSeam = row % 4 === 3 || (col + (row % 8 < 4 ? 0 : 3)) % 6 === 0;
      c.set(
        y < 0.02
          ? 0xd8c078
          : isSeam
            ? 0x3a4420
            : row % 4 === 1
              ? 0xc09a48
              : 0x9a7430
      );
    },
    [-0.7, 2.7, 0],
    [2.35, 1.75, 1.95]
  );
  s.add(
    limb(
      [
        [1, 3.1, 0],
        [2, 3.5, 0],
        [2.7, 4, 0],
      ],
      [0.62, 0.5],
      6,
      9
    ),
    SKIN
  );
  s.add(blob(5, 5, 0.06), SKIN, [3.1, 4.25, 0], [0.92, 0.7, 0.72]);
  s.add(
    limb(
      [
        [3.25, 3.98, 0.62],
        [3.95, 4.02, 0],
        [3.25, 3.98, -0.62],
      ],
      0.05,
      10,
      4
    ),
    0x23331a
  );
  for (const z of [-1, 1]) {
    // Goggles.
    s.add(hoop(0.36, 0.1, 14, 6), 0xe2491c, [3.42, 4.52, z * 0.42], 1, [
      0,
      Math.PI / 2 - z * 0.5,
      0,
    ]);
    eye(s, [3.33, 4.5, z * 0.4], 0.3, [0, -z * 0.5, 0]);
    // Swimming arms, held out to steer.
    s.add(
      strap(
        [
          [1, 2.9, z * 1.3],
          [1.9, 3, z * 2.2],
          [1.7, 2.7, z * 3.3],
        ],
        (u) => 0.55 * Math.sin(Math.PI * (0.2 + u * 0.7)),
        6,
        0.16
      ),
      SKIN,
      [0, 0, 0],
      [1, 1, 1]
    );
    s.add(
      blob(6, 3, 0.1),
      SKIN,
      [-2.5, 2.4, z * 1.4],
      [0.8, 0.28, 0.5],
      [0, z * 0.7, 0]
    );
  }
  s.add(
    limb(
      [
        [2.5, 4.3, 0.72],
        [2.35, 4.5, 0],
        [2.5, 4.3, -0.72],
      ],
      0.1,
      8,
      5
    ),
    0x23262a
  );
  // A scarf in the wind.
  s.add(hoop(0.62, 0.2, 16, 6), 0xd8263a, [2.1, 3.6, 0], 1, [
    0,
    Math.PI / 2,
    0.45,
  ]);
  s.within([1.8, 3.9, -0.3], [Math.PI / 2, 0, 0], () =>
    s.add(
      strap(
        [
          [0, 0, 0],
          [-1, 0.2, -0.1],
          [-2, -0.15, 0.1],
          [-3, 0.2, 0],
        ],
        (u) => 0.32 + 0.1 * u,
        10,
        0.05
      ),
      (c, x) => c.set(Math.floor(x * 1.6) % 2 ? 0xd8263a : 0xf6ecd4)
    )
  );
  number(s, [-0.7, 3.2, 1.8], -0.5);
  return { body: s.done(cart) };
}

/** Number three: a pelican on a three-wheeler with a sail for a hood. */
export function rivalcart3(): Model {
  const s = new Sculpt();
  const TEAL = rusty(0x177f8a, 0.25, 1.4);
  // The frame: one fat pipe, a fork, a sprung saddle, a big front wheel.
  s.add(
    limb(
      [
        [-3.1, 1.6, 0],
        [-1.2, 1.7, 0],
        [1, 2.2, 0],
        [2.4, 3.6, 0],
      ],
      0.3,
      12,
      8
    ),
    TEAL
  );
  s.add(drum(0.22, 0.22, 5, 8), CHROME, [-3, 1.45, 0], 1, [Math.PI / 2, 0, 0]);
  for (const z of [-2.5, 2.5]) wheel(s, -3, z, 1.45, 1.4, 0xf6ecd4);
  wheel(s, 3.4, 0, 1.75, 1.1, 0xf6ecd4);
  for (const z of [-0.75, 0.75])
    s.add(
      limb(
        [
          [3.4, 1.75, z],
          [2.9, 3, z],
          [2.3, 4.2, z * 0.8],
        ],
        0.15,
        6,
        6
      ),
      CHROME
    );
  s.add(
    limb(
      [
        [1.9, 4.6, -1.9],
        [2.2, 4.75, -1],
        [2.35, 4.3, 0],
        [2.2, 4.75, 1],
        [1.9, 4.6, 1.9],
      ],
      0.13,
      14,
      6
    ),
    CHROME
  );
  s.add(ball(14, 10), 0xf6ecd4, [2.9, 4.1, 0], 0.5);
  s.add(hoop(0.5, 0.1, 14, 6), CHROME, [3.05, 4.1, 0], 1, [0, Math.PI / 2, 0]);
  // A fish crate over the back axle.
  s.add(beam(2, 0.2, 3.2), 0x8d6a44, [-3, 2.1, 0]);
  for (const z of [-1.55, 1.55])
    for (const y of [2.5, 3]) s.add(beam(2, 0.34, 0.14), 0x9b7950, [-3, y, z]);
  for (const x of [-3.95, -2.05])
    for (const y of [2.5, 3]) s.add(beam(0.14, 0.34, 3.2), 0x86643f, [x, y, 0]);
  for (let i = 0; i < 6; i += 1) {
    s.add(
      ball(9, 6),
      [0x9fb8c4, 0x7f9cb0, 0xc4d2d8][i % 3],
      [-3.5 + (i % 3) * 0.5, 3, -0.9 + i * 0.36],
      [0.75, 0.22, 0.3],
      [0, 0.4 + i, 0.3]
    );
  }
  // The pelican, sitting up, wings on the bars.
  const WHITE = fade(2.2, 0xb8afa0, 4.6, 0xfbf6ea);
  s.add(
    crease(
      bend(ball(24, 16), (v) => {
        v.set(v.x * 1.45 + 0.55 * v.y, v.y * 1.25 + 3.7, v.z * 1.15);
      }),
      1.3
    ),
    WHITE,
    [-0.6, 0, 0]
  );
  s.add(
    limb(
      [
        [0.2, 4.4, 0],
        [0.75, 5.5, 0],
        [0.2, 6.4, 0],
        [0.5, 7.1, 0],
      ],
      [0.52, 0.34],
      12,
      9
    ),
    0xfbf6ea
  );
  s.add(ball(16, 12), 0xfbf6ea, [0.65, 7.25, 0], [0.72, 0.58, 0.56]);
  // The bill and its bag, with something in it.
  s.add(
    limb(
      [
        [1.1, 7.25, 0],
        [2.6, 6.85, 0],
        [4.1, 6.3, 0],
      ],
      (u) => 0.3 - 0.2 * u,
      8,
      6
    ),
    0xf0a02a,
    [0, 0, 0],
    [1, 1, 1]
  );
  s.add(
    crease(
      bend(ball(18, 12), (v) => {
        v.set(v.x * 1.45, v.y * 0.72 * (1 - 0.4 * v.x), v.z * 0.42);
        if (v.y > 0) v.y *= 0.3;
      }),
      1.2
    ),
    fade(-0.6, 0xe88a2c, 0.2, 0xf6c25a),
    [2.45, 6.65, 0],
    1,
    [0, 0, -0.32]
  );
  s.add(
    strap(
      [
        [0, 0, 0],
        [0.3, 0.3, 0],
        [0.4, 0.75, 0.1],
      ],
      (u) => 0.08 + 0.24 * u,
      3,
      0.05
    ),
    0x7f9cb0,
    [1.9, 6.9, 0.25],
    1,
    [0.5, 0.3, 0]
  );
  for (const z of [-1, 1]) {
    eye(s, [0.98, 7.42, z * 0.4], 0.21, [0, -z * 0.8, 0]);
    s.add(
      limb(
        [
          [-0.8, 4.6, z * 0.95],
          [0.3, 4.2, z * 1.6],
          [1.2, 4.3, z * 1.8],
          [2, 4.7, z * 1.7],
        ],
        (u) => 0.52 * (1 - u) + 0.14,
        10,
        7
      ),
      fade(3.8, 0xd8cfc0, 5, 0xfbf6ea)
    );
    for (let i = 0; i < 3; i += 1)
      s.add(
        strap(
          [
            [0, 0, 0],
            [-0.6, -0.4, z * 0.1],
            [-1.1, -1, z * 0.12],
          ],
          (u) => 0.2 * (1 - 0.5 * u),
          3,
          0.05
        ),
        0x2a2c30,
        [0.4 - i * 0.45, 4.2, z * (1.6 - i * 0.2)],
        1,
        [z * 0.9, 0, 0]
      );
    s.add(
      limb(
        [
          [-0.4, 2.8, z * 0.5],
          [0.5, 2.4, z * 0.8],
          [0.9, 1.7, z * 0.7],
        ],
        0.13,
        5,
        5
      ),
      0xf0a02a
    );
    s.add(
      strap(
        [
          [0, 0, 0],
          [0.4, 0.05, 0],
          [0.8, 0, 0],
        ],
        (u) => 0.1 + 0.34 * u,
        3,
        0.05
      ),
      0xf0a02a,
      [0.8, 1.68, z * 0.7]
    );
  }
  // A leather cap with its strap undone.
  s.add(
    lathe(
      [
        [0.64, -0.05],
        [0.66, 0.1],
        [0.52, 0.5],
        [0, 0.68],
      ],
      16,
      1
    ),
    0x6a3a1e,
    [0.5, 7.4, 0],
    [1.08, 1, 0.92],
    [0, 0, 0.18]
  );
  s.add(hoop(0.24, 0.07, 10, 5), BRASS, [1.02, 7.86, 0.24], 1, [0, 1.1, 0]);
  s.add(hoop(0.24, 0.07, 10, 5), BRASS, [1.02, 7.86, -0.24], 1, [0, 2, 0]);
  s.add(
    limb(
      [
        [-1.6, 1.9, 0],
        [-1.8, 2.7, 0],
      ],
      0.2,
      2,
      6
    ),
    CHROME
  );
  s.add(blob(2, 3, 0.05), 0x5a2f1a, [-1, 2.65, 0], [1, 0.24, 0.8]);
  s.add(
    rope(
      [
        [-2.1, 3.2, 1.5],
        [-3, 3.45, 1.7],
        [-3.95, 3.2, 1.5],
      ],
      0.08,
      10
    ),
    ROPE
  );
  number(s, [-3, 2.75, 1.75], 0);
  return { body: s.done(cart) };
}
