import { BufferAttribute, BufferGeometry, Color, Vector3 } from "three";
import { FOOTPRINTS, POOL_ROCKS } from "@/lib/tides-out/landmarks";
import {
  along,
  ball,
  beam,
  block,
  BRASS,
  CHROME,
  crisp,
  dice,
  drum,
  fade,
  fbm,
  hoop,
  IRON,
  lathe,
  limb,
  mossy,
  noise,
  patchy,
  pave,
  rock,
  rope,
  ROPE,
  SAND,
  Sculpt,
  sheet,
  smooth,
  type At,
  type Model,
  type Tint,
} from "./kit";
import { star } from "./props";

/** Where the lamps stand round the drive, from the lighthouse (which is turned
 *  half way round). The garage's camera keeps out from behind them. */
export const HOME_LAMPS = [
  [14, 17],
  [14, -17],
  [38, 19],
  [38, -19],
] as const;

/** What every sea has: home, the plug hole's rim, and the deep pool. */

export const STONE = patchy(0x8a7c69, 0xa8977d, 4, 0.35);
const PALE_REEF = mossy(patchy(0xa08c70, 0xc2ad88, 3), 0x8a3f52, 0.4, 2.6);
export const REEF = mossy(STONE, 0x6f7a34, 0.55, 4);
const WOOD = patchy(0x6f5437, 0x8f7049, 1.6, 0.3);
const PAVING = [0xc9b796, 0xb7a482, 0xd4c4a4, 0xa8967a, 0xc0ad8c];
const SETT = 1.4;
/** Which round of them a place is in, and which one along it. */
function settAt(x: number, z: number): [ring: number, i: number] {
  const ring = Math.floor(Math.hypot(x, z) / SETT);
  const n = Math.max(1, Math.round(ring * 4.2));
  const u = Math.atan2(z, x) / (Math.PI * 2) + 0.5 + (ring % 2) * (0.5 / n);
  return [ring, Math.floor(u * n) % n];
}
/** Setts in rounds with a gap between, each with its edges worn off. */
function setts(wide: number): BufferGeometry {
  const p: number[] = [];
  const ix: number[] = [];
  const GAP = 0.07;
  for (let ring = 0; ring < wide / SETT; ring += 1) {
    const n = Math.max(1, Math.round(ring * 4.2));
    for (let i = 0; i < n; i += 1) {
      const from = ring === 0 ? 0 : ring * SETT + GAP;
      const to = (ring + 1) * SETT - GAP;
      const turn = (u: number) =>
        ((i + u) / n - 0.5 - (ring % 2) * (0.5 / n)) * Math.PI * 2;
      const steps = ring === 0 ? 16 : 3;
      const top = 0.26 + 0.09 * noise(ring * 2.3, i * 1.7, 5);
      const put = (r: number, u: number, y: number) => {
        const q = turn(u);
        p.push(Math.cos(q) * r, y, Math.sin(q) * r);
        return p.length / 3 - 1;
      };
      const slim = ring === 0 ? 0 : GAP / (ring * SETT);
      const g = (slim * n) / (Math.PI * 2);
      const worn = ring === 0 ? 0 : 0.16;
      for (let k = 0; k < steps; k += 1) {
        const u0 = g + ((1 - 2 * g) * k) / steps;
        const u1 = g + ((1 - 2 * g) * (k + 1)) / steps;
        const side = worn / (SETT * 1.5);
        const [v0, v1] = [
          k === 0 ? u0 + side : u0,
          k === steps - 1 ? u1 - side : u1,
        ];
        const quad = (a: number, b: number, c: number, d: number) =>
          ix.push(a, b, c, a, c, d);
        quad(
          put(from + worn, v0, top),
          put(from + worn, v1, top),
          put(to - worn, v1, top),
          put(to - worn, v0, top)
        );
        quad(
          put(to - worn, v0, top),
          put(to - worn, v1, top),
          put(to, u1, 0.1),
          put(to, u0, 0.1)
        );
        if (ring === 0) continue;
        quad(
          put(from, u0, 0.1),
          put(from, u1, 0.1),
          put(from + worn, v1, top),
          put(from + worn, v0, top)
        );
        if (k === 0)
          quad(
            put(from, u0, 0.1),
            put(from + worn, v0, top),
            put(to - worn, v0, top),
            put(to, u0, 0.1)
          );
        if (k === steps - 1)
          quad(
            put(from + worn, v1, top),
            put(from, u1, 0.1),
            put(to, u1, 0.1),
            put(to - worn, v1, top)
          );
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  // Seen from above, whichever way round they were put.
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3];
    const up =
      (p[b + 2] - p[a + 2]) * (p[c] - p[a]) -
      (p[b] - p[a]) * (p[c + 2] - p[a + 2]);
    if (up < 0) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
  }
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

export const STONES = [0x9a8b74, 0x857762, 0xaa9b82, 0x7a6e5c, 0xa08f74];

/** A brass bell, 1 high and 1.1 across the mouth, hung from its top. */
export function bell(s: Sculpt, at: At, size: number, turn: At = [0, 0, 0]) {
  s.within(
    at,
    turn,
    () => {
      s.add(
        lathe(
          [
            [0.48, -0.92],
            [0.58, -0.98],
            [0.56, -0.86],
            [0.4, -0.55],
            [0.33, -0.25],
            [0.2, -0.06],
            [0, 0],
          ],
          20,
          0.9
        ),
        BRASS
      );
      s.add(
        lathe(
          [
            [0, -0.3],
            [0.3, -0.35],
            [0.48, -0.92],
          ],
          16,
          1
        ),
        0x4a3210
      );
      s.add(hoop(0.43, 0.025, 20, 4), BRASS, [0, -0.6, 0], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
      s.add(hoop(0.09, 0.035, 9, 4), BRASS, [0, 0.07, 0]);
      s.add(ball(9, 7), IRON, [0.05, -0.98, 0], 0.13);
      s.add(drum(0.04, 0.04, 0.6, 5), IRON, [0.02, -0.65, 0]);
    },
    size
  );
}

export function lighthouse(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const roll = dice(7);
  // The rock it stands on.
  const T: At = [-13, 0, -14];
  for (const [x, z, r, h, seed] of [
    [0, 0, 11, 6.4, 1],
    [6, 5, 6, 4, 2],
    [-6, 6, 6, 5, 3],
    [-7, -5, 6.5, 4.6, 4],
    [5, -6, 6.5, 4.2, 5],
  ])
    s.add(
      rock(seed + 50, 3, 14),
      REEF,
      [T[0] + x, h * 0.2, T[2] + z],
      [r, h, r],
      [0, seed, 0]
    );
  s.barnacles(45, 3, 3.4, 0.7);
  s.weed(10, 5, 2, 3, 0);
  s.add(drum(7.6, 7.2, 1, 24), patchy(0xa39378, 0xbdad90, 2), [
    T[0],
    5.6,
    T[2],
  ]);

  s.within([T[0], 6, T[2]], [0, 0, 0], () => {
    // The tower: seven bands of paint, thin where the weather comes from.
    const line: [number, number][] = [
      [6.1, 0],
      [6.1, 0.9],
      [5.5, 1.3],
    ];
    for (let i = 0; i <= 14; i += 1)
      line.push([5.4 - (i / 14) * 1.75, 1.3 + i * 1.95]);
    s.add(crisp(lathe(line, 26, 0.35)), (c, x, y, z) => {
      const band = Math.floor((y - 1.3) / 3.9);
      c.set(y < 1.2 ? 0x8a7c69 : band % 2 ? 0xf4ead4 : 0xd8401a);
      c.multiplyScalar(0.84 + 0.3 * noise(x * 0.8, y * 0.4, z * 0.8));
    });
    // Windows winding up it.
    for (let i = 0; i < 5; i += 1) {
      const y = 6 + i * 4.6;
      const a = 0.5 + i * 0.75;
      const r = 5.4 - ((y - 1.3) / 27.3) * 1.75;
      s.within([Math.cos(a) * r, y, Math.sin(a) * r], [0, -a, 0], () => {
        s.add(block(0.5, 2.2, 1.5), 0x8a7c69, [0, 0, 0]);
        s.add(beam(0.8, 0.3, 1.9), 0xa8977d, [0.1, -1.15, 0]);
        glow.add(
          block(0.1, 1.6, 0.9),
          0xffc060,
          [
            T[0] + Math.cos(a) * (r + 0.24),
            6 + y,
            T[2] + Math.sin(a) * (r + 0.24),
          ],
          1,
          [0, -a, 0]
        );
      });
    }
    // The door, and steps to it.
    s.within([5.5, 0, 0.6], [0, 0, 0], () => {
      s.add(block(0.8, 4.4, 2.8), 0xa8977d, [0, 2.2, 0]);
      s.add(block(0.5, 3.7, 1.9), 0x176f78, [0.3, 1.9, 0]);
      s.add(ball(8, 6), BRASS, [0.62, 1.9, -0.6], 0.16);
    });
    // The gallery and the lamp.
    s.add(
      lathe(
        [
          [3.5, 27],
          [5.4, 28.6],
          [5.4, 29.1],
          [2.6, 29.1],
        ],
        26
      ),
      0x35424a
    );
    for (const y of [30, 31])
      s.add(hoop(5.1, 0.09, 22, 3), 0x35424a, [0, y, 0], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * Math.PI * 2;
      s.add(drum(0.09, 0.09, 2, 4), 0x35424a, [
        Math.cos(a) * 5.1,
        30.05,
        Math.sin(a) * 5.1,
      ]);
    }
    s.add(
      lathe(
        [
          [2.9, 29],
          [2.9, 30.1],
          [2.6, 30.1],
        ],
        16
      ),
      0xf4ead4
    );
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      s.add(drum(0.13, 0.13, 4.4, 4), 0x35424a, [
        Math.cos(a) * 2.6,
        32.2,
        Math.sin(a) * 2.6,
      ]);
    }
    s.add(hoop(2.6, 0.12, 24, 4), 0x35424a, [0, 32.3, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
    s.add(
      lathe(
        [
          [2, 34.3],
          [3.5, 34.3],
          [3.4, 34.7],
          [2.6, 36],
          [1.2, 37.2],
          [0.5, 37.6],
          [0.45, 38.2],
          [0, 38.3],
        ],
        20
      ),
      patchy(0x2f7f74, 0x5fae98, 1.4)
    );
    // A tin fish for a weathervane.
    s.add(drum(0.09, 0.07, 2.4, 5), IRON, [0, 39.3, 0]);
    s.add(ball(12, 8), BRASS, [0.2, 40, 0], [1.3, 0.55, 0.16]);
    s.add(rock(3, 1, 3), BRASS, [-1.4, 40, 0], [0.55, 0.7, 0.1]);
    glow.add(drum(2.3, 2.3, 4, 12), fade(-2, 0xffa63a, 1.6, 0xfff0b8), [
      T[0],
      38.2,
      T[2],
    ]);
  });

  // The keeper's house, leaning on the rock.
  s.within([-3.5, 0, -10.5], [0, -0.35, 0], () => {
    s.add(
      block(6.6, 7, 5.6, 0.04),
      patchy(0xe9dcc0, 0xd2c2a2, 1.2),
      [0, 2.6, 0]
    );
    for (const z of [-1, 1])
      for (let i = 0; i < 4; i += 1)
        s.within([0, 6.2, 0], [z * 0.72, 0, 0], () =>
          s.add(
            beam(7.6 - 0.1 * (i % 2), 0.32, 1.3),
            [0x1d7078, 0x2a858a, 0x18626c, 0x2f8f90][i],
            [0, 1.9 - i * 0.06 - i * 0.02, z * (0.5 + i * 1.12)]
          )
        );
    s.add(block(1.2, 3.2, 1.2), 0x9a6a4a, [-2, 8, 0.8]);
    s.add(block(0.4, 3.6, 1.7), 0xd8401a, [3.3, 1.4, 1.1]);
    s.add(block(0.5, 1.7, 1.7), 0xa8977d, [3.2, 3.2, -1.4]);
    s.add(
      hoop(0.75, 0.2, 14, 6),
      (c, _x, y, z) =>
        c.set(Math.sin(Math.atan2(y, z) * 4) > 0 ? 0xe2491c : 0xf4ead4),
      [3.45, 5.4, 0],
      1,
      [0, Math.PI / 2, 0]
    );
  });
  const house = new Vector3(3.48, 3.2, -1.4).applyAxisAngle(
    new Vector3(0, 1, 0),
    -0.35
  );
  glow.add(
    block(0.1, 1.2, 1.2),
    0xffc060,
    [house.x - 3.5, house.y, house.z - 10.5],
    1,
    [0, -0.35, 0]
  );

  // The slipway: paving up the top, courses of stone down the sides.
  const way = FOOTPRINTS.lighthouse.ramps[0];
  pave(s, way, 12, (i, _k, long, top) => {
    for (let j = 0; j < 4; j += 1)
      s.add(
        block(long * 0.97, 0.7, way.wide / 4 - 0.12, 0.1),
        STONES[Math.floor(roll() * 5)],
        [0, -0.36 - 0.05 * roll(), (j - 1.5) * (way.wide / 4)]
      );
    const rows = Math.ceil((top + 0.4) / 2.3);
    for (const side of [-1, 1])
      for (let q = 0; q < rows; q += 1)
        s.add(
          block(long * 0.99, 2.22, 1.6, 0.07),
          STONES[Math.floor(roll() * 5)],
          [
            (q % 2) * 0.5 - 0.25,
            -1.8 - q * 2.28,
            side * (way.wide / 2 - 0.6 - 0.1 * roll()),
          ]
        );
  });
  for (let q = 0; q < 5; q += 1)
    for (let j = 0; j < 5; j += 1)
      s.add(block(1.5, 1.6, 2.9, 0.1), STONES[Math.floor(roll() * 5)], [
        -22.4 + 0.1 * roll(),
        6.6 - q * 1.7,
        12 + (j - 2) * 2.95,
      ]);
  // Old tyres for fenders, and bollards.
  for (const x of [-10, -16])
    s.add(hoop(1.15, 0.42, 13, 6), 0x24272a, [x, 3.6, 19.9], 1, [0, 0, 0]);
  for (const [x, y] of [
    [-20.6, 7],
    [-13, 4.2],
  ])
    s.add(
      lathe(
        [
          [0.55, 0],
          [0.45, 0.9],
          [0.75, 1.2],
          [0.6, 1.5],
          [0, 1.6],
        ],
        10
      ),
      IRON,
      [x, y, 5.1]
    );

  // The bell, in its frame.
  s.within([4, 0, -22], [0, 0.5, 0], () => {
    for (const z of [-1.9, 1.9]) {
      s.add(
        limb(
          [
            [-1, -0.4, z * 1.15],
            [-0.4, 4.5, z],
            [0, 8.6, z * 0.9],
          ],
          [0.4, 0.3],
          6,
          6
        ),
        WOOD
      );
      s.add(
        limb(
          [
            [1.2, -0.4, z * 1.15],
            [0.5, 4.5, z],
            [0, 8.6, z * 0.9],
          ],
          [0.4, 0.3],
          6,
          6
        ),
        WOOD
      );
    }
    s.add(beam(5, 0.6, 0.7), WOOD, [0, 8.6, 0], 1, [0, Math.PI / 2, 0]);
    bell(s, [0, 8.2, 0], 4, [0, 0, 0.05]);
    s.add(
      rope(
        [
          [0.1, 4.2, 0],
          [0.5, 2.8, 0.3],
          [0.2, 1.4, 0.4],
        ],
        0.13,
        14
      ),
      ROPE
    );
  });

  // The apron: rounds of old setts, a landing ring painted on them.
  s.add(
    drum(20.4, 21, 1.1, 64),
    (c, _x, y) => c.set(0x6f6250).multiplyScalar(y > 0 ? 1 : 0.8),
    [27, -0.42, 0]
  );
  s.add(
    setts(20),
    (c, x, _y, z) => {
      const r = Math.hypot(x, z);
      const [ring, i] = settAt(x, z);
      const n = noise(ring * 3.7, i * 1.31, 2);
      c.set(PAVING[Math.floor(n * 4.99)]);
      const isWorn = noise(ring * 5.1, i * 0.83, 7) < 0.16;
      if (isWorn) return;
      if ((r > 9.8 && r < 12.5) || r < 2.9) c.set(0xe85a1e);
      else if (r > 8.4 && r < 9.8) c.set(0xf6ead2);
      c.multiplyScalar(0.9 + 0.16 * n);
    },
    [27, 0, 0]
  );
  // Lamps round it, and what fishermen leave.
  for (const [x, z] of HOME_LAMPS) {
    s.add(
      limb(
        [
          [x, -0.5, z],
          [x, 5.6, z],
        ],
        [0.28, 0.2],
        1,
        7
      ),
      0x2b4a52
    );
    s.add(drum(0.75, 0.2, 0.7, 8), 0x2b4a52, [x, 7.1, z]);
    s.add(drum(0.45, 0.6, 0.25, 8), 0x2b4a52, [x, 5.7, z]);
    glow.add(ball(9, 7), 0xffd884, [x, 6.3, z], [0.45, 0.6, 0.45]);
  }
  for (const [x, y, z] of [
    [9, 0.8, -13.5],
    [9.7, 2.2, -13],
  ])
    s.within([x, y, z], [0, x, 0], () => {
      for (let i = 0; i < 3; i += 1)
        s.add(
          hoop(0.8, 0.09, 7, 3, Math.PI),
          WOOD,
          [(i - 1) * 0.9, -0.7, 0],
          [1, 1.6, 1],
          [0, Math.PI / 2, 0]
        );
      for (const [yy, zz] of [
        [-0.7, 0.8],
        [-0.7, -0.8],
        [0.2, 0.6],
        [0.2, -0.6],
        [0.6, 0],
      ])
        s.add(beam(2, 0.14, 0.2), WOOD, [0, yy, zz]);
    });
  // A rowing boat, bottom up.
  s.within([5, 0, 24.6], [0, 0.15, 0], () => {
    s.add(
      sheet(
        (u, v) => {
          const x = 2 * u - 1;
          const w = 2 * v - 1;
          const half = 1.7 * Math.max(0, 1 - Math.abs(x) ** 2.4);
          return [
            x * 4,
            0.2 + 1.7 * Math.sqrt(Math.max(0, 1 - w * w)) * (1 - 0.3 * x * x),
            -w * half,
          ];
        },
        14,
        9,
        { thick: 0.15, angle: 0.25 }
      ),
      (c, x, y, z) =>
        c
          .set(y < 0.75 ? 0xf0e2c4 : 0x1d7f88)
          .multiplyScalar(0.8 + 0.4 * noise(x, y * 4, z))
    );
    s.add(
      limb(
        [
          [-3.9, 1.2, 0],
          [0, 2, 0],
          [3.9, 1.2, 0],
        ],
        0.13,
        8,
        5
      ),
      0xd8401a
    );
  });
  s.sand(SAND.coral, [
    [-13, 1.5, 10, 4, 1],
    [-26, -14, 5, 9, 1.4],
    [7.5, 12, 3, 8, 0.35],
    [4, -22, 4, 4, 0.6],
  ]);
  return { body: s.done({ cell: 0.95, damp: 2 }), glow: glow.bare() };
}

export function plugrim(): Model {
  const s = new Sculpt();
  // Chrome under limescale, rust where the screws weep.
  const old: Tint = (c, x, y, z, nx, ny, nz) => {
    CHROME(c, x, y, z, nx, ny, nz);
    const scale = fbm(x * 0.22, 2, z * 0.22);
    if (scale > 0.5) c.lerp(LIME, smooth(0.5, 0.68, scale) * 0.75);
    const near = Math.abs(Math.sin(Math.atan2(z, x) * 2 + 0.8));
    if (near > 0.985) c.lerp(RUST, 0.7);
  };
  s.add(
    lathe(
      [
        [21, -0.8],
        [20.6, 0.3],
        [19.4, 0.9],
        [17.6, 1.25],
        [16.2, 1.25],
        [15.3, 0.9],
        [15, 0.2],
        [14.6, -4],
      ],
      72,
      0.9
    ),
    old
  );
  for (let i = 0; i < 4; i += 1) {
    const a = i * (Math.PI / 2) + 0.4;
    s.within(
      [Math.cos(a) * 17.5, 1.25, Math.sin(a) * 17.5],
      [0, i * 1.1, 0],
      () => {
        s.add(
          lathe(
            [
              [1.35, 0],
              [1.3, 0.3],
              [0.8, 0.5],
              [0, 0.55],
            ],
            18
          ),
          CHROME
        );
        s.add(beam(2.2, 0.16, 0.3), 0x23282b, [0, 0.5, 0]);
      }
    );
  }
  const rim = s.triangles;
  s.barnacles(110, 8, 1.2, 0.75);

  // The plug, up on its edge against the rocks.
  s.within([-28.5, 12.6, 0], [0, 0, -Math.PI / 2 + 0.3], () => {
    s.add(
      lathe(
        [
          [0, -2.8],
          [11.6, -2.8],
          [12.3, -2.2],
          [13.2, 1.3],
          [13.4, 1.9],
          [12.8, 2.4],
          [11.4, 2.4],
          [11, 1.9],
          [10.6, 1.8],
          [8, 1.8],
          [5.4, 1.8],
          [5, 1.9],
          [4.6, 2.3],
          [0, 2.5],
        ],
        48,
        0.45
      ),
      (c, x, y, z, nx, ny, nz) => {
        const r = Math.hypot(x, z);
        if (y > 1 && r > 10.95) return old(c, x, y, z, nx, ny, nz);
        c.set(0x2a3237);
        c.lerp(TEAL, smooth(0.5, 0.75, fbm(x * 0.3, y, z * 0.3)) * 0.5);
        if (r < 4.8) CHROME(c, x, y, z, nx, ny, nz);
      }
    );
    s.add(hoop(2.3, 0.5, 22, 8), CHROME, [0, 4, 0], 1, [0, 0, 0]);
  });
  s.barnacles(70, 5, 14, 0.9, rim);
  s.weed(16, 9, 15, 6, rim);
  // Its bead chain, down and away over the sand.
  const line: At[] = [
    [-22.8, 15.6, 1.2],
    [-20.8, 9, 4],
    [-22.5, 1.6, 9.5],
    [-20, 0.7, 17],
    [-12, 0.7, 24],
    [-2, 0.8, 25.5],
    [6, 0.7, 30],
    [14, 0.7, 27],
    [20, 0.7, 21.6],
  ];
  s.add(limb(line, 0.3, 60, 5), CHROME);
  for (const p of along(line, 40)) s.add(ball(9, 6), CHROME, p, 0.98);
  for (const [x, z, r, seed] of [
    [-33, -7, 5, 1],
    [-33.5, 6, 5.4, 2],
    [-34, 0, 4, 3],
  ])
    s.add(
      rock(seed + 70, 3, 12),
      REEF,
      [x, 1, z],
      [r, r * 1.2, r],
      [0, seed, 0]
    );
  s.sand(SAND.coral, [
    [-26, -9, 6, 6, 1.6],
    [-25.5, 7, 5, 6, 1.3],
  ]);
  return { body: s.done({ cell: 0.8, grain: 0.28 }) };
}
const LIME = new Color(0xe0dcc8);
const RUST = new Color(0x8a4a20);
const TEAL = new Color(0x2f7f7c);

export function deeppool(): Model {
  const s = new Sculpt();
  const roll = dice(19);
  POOL_ROCKS.forEach((p, i) => {
    s.add(
      rock(i + 90, 3, 13),
      i % 3 ? REEF : PALE_REEF,
      [p.x, p.h * 0.28, p.z],
      [p.r * 1.14, p.h * 0.86, p.r * 1.14],
      [0, i * 1.7, 0]
    );
  });
  // Pebbles at the water's edge.
  for (let i = 0; i < 18; i += 1) {
    const a = 0.75 + (i / 17) * (Math.PI * 2 - 1.5);
    const r = 14.6 + 1.6 * roll();
    const k = 0.6 + 0.9 * roll();
    s.add(
      rock(i, 1, 6),
      patchy(0x6b6153, 0x9c8d76, 1),
      [Math.cos(a) * r, 0, Math.sin(a) * r],
      [k, k * 0.7, k],
      [0, i, 0]
    );
  }
  s.barnacles(90, 4, 3, 0.6);
  s.weed(26, 6, 2.6, 3.2);
  s.scatter(
    9,
    5,
    (p, up) => p.y > 1 && up.y > 0.1 && up.y < 0.8 && Math.hypot(p.x, p.z) < 18,
    (p, up, r) =>
      s.stand(
        star(Math.floor(r() * 9), 18, 2),
        [0xe2562a, 0xb83a6a, 0xe8a02c][Math.floor(r() * 3)],
        p,
        up,
        0.75 + 0.5 * r(),
        r() * 6
      ),
    0
  );
  // Whose pool it is: a board cut like a fish.
  s.within([-20.4, 6, 0], [0, 0, 0.06], () => {
    s.add(
      limb(
        [
          [-0.4, -2, 0],
          [-0.2, 4, 0.1],
          [-0.3, 9.4, 0],
        ],
        [0.45, 0.32],
        6,
        7
      ),
      WOOD
    );
    const outline = (u: number) => {
      const x = 2 * u - 1;
      const body = 1.9 * Math.sqrt(Math.max(0, 1 - ((x + 0.18) / 0.82) ** 2));
      const tail = x > 0.45 ? (x - 0.45) * 3.6 : 0;
      return Math.max(0.12, body, tail);
    };
    for (let i = 0; i < 5; i += 1) {
      const v0 = -0.8 + i * 0.4;
      s.add(
        sheet(
          (u, v) => [
            0.3,
            6.6 + outline(u) * (v0 - 0.18 + 0.36 * v),
            (0.5 - u) * 8,
          ],
          16,
          1,
          { thick: 0.28, angle: 0.5 }
        ),
        [0x1d8f96, 0x2aa0a2, 0x198088, 0x33a8a4, 0x1a868c][i],
        [0.04 * (i % 2), 0, 0]
      );
    }
    s.add(ball(12, 8), 0xf6ecd4, [0.4, 7.2, 2.5], [0.2, 0.5, 0.5]);
    s.add(ball(8, 6), 0x15171a, [0.6, 7.2, 2.5], [0.1, 0.24, 0.24]);
  });
  s.sand(
    SAND.coral,
    POOL_ROCKS.filter((_, i) => i % 3 === 0).map(
      (p, i): [number, number, number, number, number] => [
        p.x * 1.17,
        p.z * 1.17,
        3.6,
        3.4,
        0.8 + 0.4 * (i % 2),
      ]
    )
  );
  return { body: s.done({ cell: 0.6, damp: 1.4 }) };
}
