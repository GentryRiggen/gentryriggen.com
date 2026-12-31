import { Matrix4, Quaternion, Vector3, type BufferGeometry } from "three";
import type { PartId } from "@/lib/tides-out/titanic/parts";
import {
  ball,
  beam,
  block,
  drum,
  hoop,
  lathe,
  limb,
  metal,
  patchy,
  Sculpt,
  sheet,
  type At,
  type Model,
  type Tint,
} from "../models/kit";
import { join } from "../paint";

/**
 * The toy-box Titanic: fat, clean and a bit too bright. She lies along x, bow
 * at +x, on y = 0 with her keel at `KEEL`; she is 72 long.
 */
export const KEEL = 4;
const DECK = 17;
/** Her boat deck, that the funnels stand on. */
const TOP = 22.4;

const BLACK: Tint = patchy(0x1d2126, 0x282e35, 6, 0.4);
const RED = patchy(0xa2301f, 0x8f281b, 5, 0.4);
const WHITE = patchy(0xf6f1e4, 0xeae2cf, 5, 0.4);
const BUFF = patchy(0xe9a13a, 0xdd9230, 4, 0.4);
const GOLD = metal(0xeb9a0c, 0.1);
const BRONZE = patchy(0xc27a26, 0xa8641c, 2, 0.3);
const STEEL = metal(0x78828c, 0.35);
const WOOD = patchy(0x9a6336, 0x84502a, 1.6, 0.3);
const PLANK = patchy(0xc99a5e, 0xb98a50, 1.8, 0.3);
const LIT = 0xffc24a;

const FUNNEL = { r: 2.5, high: 13.6 } as const;

/** Upright, its foot at 0, leaning back a little. */
function funnel(s: Sculpt, isLast = false): void {
  const { r, high } = FUNNEL;
  s.within([0, 0, 0], [0, 0, 0.1], () => {
    s.within(
      [0, 0, 0],
      [0, 0, 0],
      () => {
        s.add(
          lathe(
            [
              [r * 1.12, 0],
              [r * 1.12, 0.7],
              [r, 0.9],
              [r, high * 0.72],
            ],
            20
          ),
          BUFF
        );
        s.add(
          lathe(
            [
              [r * 1.02, high * 0.72],
              [r * 1.02, high],
              [r * 0.82, high],
              [r * 0.8, high * 0.8],
              [0, high * 0.8],
            ],
            20
          ),
          BLACK
        );
        for (const y of [0.3, 0.52, 0.72, 0.97])
          s.add(
            hoop(r * 1.03, 0.13, 20, 5),
            y > 0.7 ? 0x2c3238 : 0xc27a1f,
            [0, high * y, 0],
            1,
            [Math.PI / 2, 0, 0]
          );
        if (isLast)
          // Its secret: a fan, where the smoke would be.
          for (let i = 0; i < 6; i += 1)
            s.add(
              beam(1.7, 0.12, 0.8),
              GOLD,
              [
                Math.cos(i * 1.047) * 0.95,
                high * 0.9,
                Math.sin(i * 1.047) * 0.95,
              ],
              1,
              [0.35, -i * 1.047, 0]
            );
      },
      [1.25, 1, 1]
    );
    s.add(
      limb(
        [
          [r * 1.3, 0.8, 0],
          [r * 1.34, high * 0.93, 0],
        ],
        0.17,
        2,
        6
      ),
      BRONZE
    );
  });
}

/** Face to +x, its hub at 0. */
function wheel(s: Sculpt): void {
  s.within([0, 0, 0], [0, Math.PI / 2, 0], () => {
    s.add(hoop(2.7, 0.36, 26, 8), WOOD);
    s.add(hoop(2.7, 0.2, 26, 6), GOLD, [0, 0, 0.26]);
    s.add(hoop(1.3, 0.24, 18, 6), WOOD);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      s.add(
        limb(
          [
            [c * 0.4, d * 0.4, 0],
            [c * 2.9, d * 2.9, 0],
            [c * 4.1, d * 4.1, 0],
          ],
          (u) => (u > 0.74 ? 0.36 : u > 0.68 ? 0.16 : 0.24),
          12,
          7
        ),
        WOOD
      );
      s.add(ball(8, 6), WOOD, [c * 4.15, d * 4.15, 0], 0.38);
    }
    s.add(drum(0.85, 0.85, 1, 14), GOLD, [0, 0, 0], 1, [Math.PI / 2, 0, 0]);
  });
}

/** Hanging: its ring up, its arms down, flat to z. */
function anchor(s: Sculpt): void {
  s.add(
    beam(8.4, 1, 0.9, { taper: (u) => 0.8 + 0.4 * u, seg: 3 }),
    STEEL,
    [0, 0, 0],
    1,
    [0, 0, -Math.PI / 2]
  );
  s.add(hoop(1, 0.26, 16, 7), STEEL, [0, 5, 0]);
  s.add(
    beam(5.6, 0.62, 0.62, {
      seg: 4,
      taper: (u) => 0.65 + 0.5 * Math.sin(u * 3.14),
    }),
    STEEL,
    [0, 3.1, 0],
    1,
    [0, Math.PI / 2, 0]
  );
  for (const z of [-1, 1]) s.add(ball(8, 6), STEEL, [0, 3.1, z * 2.8], 0.5);
  s.add(
    limb(
      [
        [-3.7, -1.5, 0],
        [-2.7, -3.4, 0],
        [0, -4.4, 0],
        [2.7, -3.4, 0],
        [3.7, -1.5, 0],
      ],
      (u) => 0.72 - 0.34 * Math.abs(2 * u - 1),
      18,
      8
    ),
    STEEL
  );
  for (const x of [-1, 1])
    s.add(
      lathe(
        [
          [0, 1.9],
          [0.75, 0.2],
          [0.55, -0.5],
          [0, -0.7],
        ],
        4,
        0.3
      ),
      STEEL,
      [x * 3.55, -1.6, 0],
      [1, 1, 1.5],
      [0, 0, x * -0.35]
    );
}

/** Its shaft along x, its hub at 0, facing back (−x). */
function propeller(s: Sculpt): void {
  s.add(
    lathe(
      [
        [1, -1.3],
        [1.15, 0],
        [0.95, 1],
        [0.5, 1.7],
        [0, 1.95],
      ],
      16
    ),
    BRONZE,
    [0, 0, 0],
    1,
    [0, 0, Math.PI / 2]
  );
  for (let i = 0; i < 3; i += 1)
    s.within([0, 0, 0], [(i / 3) * Math.PI * 2, 0, 0], () =>
      s.add(
        sheet(
          (u, v) => {
            const w =
              2.15 * Math.sin(Math.PI * Math.min(0.99, 0.16 + 0.8 * v)) ** 0.8;
            const turn = 0.75 - 0.4 * v;
            const c = (u - 0.5) * 2 * w;
            return [
              c * Math.sin(turn) - 0.2,
              0.6 + 3.9 * v,
              c * Math.cos(turn),
            ];
          },
          7,
          8,
          { thick: 0.34, angle: 1 }
        ),
        BRONZE
      )
    );
}

/** On a little gallows, its foot at 0. */
function bell(s: Sculpt): void {
  for (const z of [-1, 1])
    s.add(
      limb(
        [
          [0, 0, z * 3.1],
          [0, 6, z * 2.9],
          [0, 7, z * 1.7],
        ],
        0.34,
        8,
        7
      ),
      WOOD
    );
  s.add(
    limb(
      [
        [0, 6.9, -2.2],
        [0, 7.5, 0],
        [0, 6.9, 2.2],
      ],
      0.4,
      8,
      7
    ),
    WOOD
  );
  s.add(beam(1.8, 0.5, 7), WOOD, [0, 0.25, 0]);
  s.add(
    lathe(
      [
        [0, 6],
        [1.4, 3.9],
        [2.2, 2.45],
        [2.6, 2.4],
        [2.45, 2.7],
        [1.75, 3.9],
        [1.6, 5.4],
        [1.35, 6.4],
        [0.5, 6.85],
        [0, 6.9],
      ],
      24
    ),
    GOLD
  );
  s.add(hoop(1.95, 0.12, 24, 5), BRONZE, [0, 3.5, 0], 1, [Math.PI / 2, 0, 0]);
  s.add(ball(10, 8), STEEL, [0, 2.3, 0], 0.62);
}

/** Upright, its foot at 0. */
function mast(s: Sculpt): void {
  s.add(
    limb(
      [
        [0, 0, 0],
        [0, 12, 0],
        [0, 22, 0],
      ],
      [0.75, 0.32],
      6,
      10
    ),
    BUFF
  );
  s.add(ball(8, 6), GOLD, [0, 22.2, 0], 0.55);
  s.add(
    limb(
      [
        [0, 17.6, -5],
        [0, 17.8, 0],
        [0, 17.6, 5],
      ],
      0.26,
      6,
      6
    ),
    WOOD
  );
  // The crow's nest: a tub with a floor, big enough for two.
  s.add(
    lathe(
      [
        [0, 10],
        [1.7, 10],
        [2.2, 12.7],
        [1.95, 12.7],
        [1.5, 10.5],
        [0, 10.5],
      ],
      14
    ),
    WHITE,
    [0.9, 0, 0]
  );
  s.add(hoop(2.1, 0.17, 16, 6), WOOD, [0.9, 12.75, 0], 1, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 9; i += 1)
    s.add(beam(0.16, 0.16, 1.2), STEEL, [0.85, 1 + i, 0]);
}

/** Its keel at 0, along x. */
function lifeboat(s: Sculpt, long = 10): void {
  const half = long / 2;
  const side =
    (z: number) =>
    (u: number, v: number): At => {
      const x = (u - 0.5) * 2;
      const w = 1.75 * (1 - Math.abs(x) ** 2.6);
      return [
        x * half * (0.86 + 0.14 * v),
        0.1 + 2.3 * v + 0.75 * x * x * (0.3 + v),
        z * w * Math.sqrt(Math.min(1, v + 0.04)),
      ];
    };
  for (const z of [1, -1])
    s.add(
      sheet((u, v) => side(z)(z > 0 ? u : 1 - u, v), 14, 6, { thick: 0.22 }),
      (c, x, y, zz, a, b, d) =>
        (y > 1.9 + 0.03 * x * x ? WOOD : WHITE)(c, x, y, zz, a, b, d)
    );
  for (const x of [-0.5, 0, 0.5])
    s.add(beam(0.7, 0.2, 2.5), PLANK, [x * half * 0.8, 1.95, 0]);
  for (const z of [-1, 1])
    s.add(
      limb(
        [
          [-half * 0.55, 2.2, z * 0.7],
          [half * 0.7, 2.75, z * 0.9],
        ],
        0.13,
        3,
        5
      ),
      PLANK
    );
}

/** Its foot at −x, the clock at the top of it, its floor at 0. */
function stairs(s: Sculpt): void {
  const N = 7;
  for (let i = 0; i < N; i += 1) {
    const w = 6.6 - 1.7 * Math.sin((i / (N - 1)) * 1.57);
    s.add(block(1, 0.75, w, 0.1), WOOD, [-3.2 + i * 0.82, 0.37 + i * 0.62, 0]);
    s.add(block(1.02, 0.12, w * 0.55, 0.1), 0xb3261c, [
      -3.2 + i * 0.82,
      0.8 + i * 0.62,
      0,
    ]);
  }
  s.add(block(5.2, 3, 4.6), WOOD, [0.3, 1.2, 0]);
  s.add(block(2.6, 4.7, 6.6), WOOD, [3.1, 2.3, 0]);
  for (const z of [-1, 1]) {
    s.add(
      limb(
        [
          [-3.9, 2.4, z * 3.3],
          [-1.6, 3.7, z * 2.7],
          [2, 6.4, z * 2.5],
        ],
        0.27,
        12,
        7
      ),
      GOLD
    );
    for (let i = 0; i < 6; i += 1) {
      const u = i / 5;
      s.add(
        beam(0.2, 2, 0.2),
        i % 2 ? GOLD : 0x3a2415,
        [-3.4 + 5 * u, 1.7 + 3.6 * u, z * (3.15 - 0.62 * u)],
        1,
        [0, 0, Math.PI / 2]
      );
    }
    s.add(block(0.8, 3, 0.8), WOOD, [-3.95, 1.5, z * 3.4]);
    s.add(ball(12, 8), LIT, [-3.95, 3.6, z * 3.4], 0.62);
  }
  // The panel with the clock in it.
  s.add(block(0.9, 5.2, 5.2), WOOD, [4, 6.6, 0]);
  s.add(block(1.2, 0.6, 6), GOLD, [4, 9.3, 0]);
  s.add(drum(1.75, 1.75, 0.5, 24), GOLD, [3.45, 6.9, 0], 1, [
    0,
    0,
    Math.PI / 2,
  ]);
  s.add(drum(1.45, 1.45, 0.6, 24), 0xfffaf0, [3.38, 6.9, 0], 1, [
    0,
    0,
    Math.PI / 2,
  ]);
  s.add(beam(0.12, 1.15, 0.2), 0x16181a, [3.03, 7.35, 0]);
  s.add(beam(0.12, 0.2, 0.9), 0x16181a, [3.03, 6.9, 0.4]);
}

/** Three brass pipes on a stand, its foot at 0. */
function whistle(s: Sculpt): void {
  s.add(beam(2.6, 0.7, 6), STEEL, [0, 0.35, 0]);
  s.add(
    limb(
      [
        [0, 1.6, -2.3],
        [0, 1.6, 2.3],
      ],
      0.5,
      2,
      9
    ),
    GOLD
  );
  s.add(
    limb(
      [
        [0, 0.4, 0],
        [0, 1.6, 0],
      ],
      0.5,
      2,
      9
    ),
    GOLD
  );
  for (const [z, h] of [
    [-1.9, 4.6],
    [0, 6.2],
    [1.9, 5.2],
  ] as const) {
    s.add(
      lathe(
        [
          [0.4, 1.6],
          [0.95, 2.1],
          [1, 2.55],
          [0.7, 2.65],
          [0.7, 2.95],
          [0.92, 3],
          [0.92, h],
          [0.6, h + 0.4],
          [0, h + 0.5],
        ],
        14
      ),
      GOLD,
      [0, 0, z]
    );
    s.add(ball(8, 6), GOLD, [0, h + 0.75, z], 0.34);
  }
}

/** Far off the ground while it is shaded: seen from below as well. */
const LIFT = 60;
function made(build: (s: Sculpt) => void, cell = 0.5): BufferGeometry {
  const s = new Sculpt();
  s.within([0, LIFT, 0], [0, 0, 0], () => build(s));
  return s
    .done({ cell, grain: 0.12, shade: [0.42, 0.38, 0.42] })
    .translate(0, -LIFT, 0);
}

/**
 * Each as it stands on her. `lie`: how it is turned (x, y, z) to be dragged
 * along, and `mid`, where its middle is; `on`: where it goes, and how big.
 */
export interface PartLook {
  build: () => BufferGeometry;
  mid: At;
  lie: At;
  on: { at: At; size: number; turn?: number };
}
const FUNNEL_X = [13.5, 4.5, -4.5, -13.5] as const;
const tube = (i: number): PartLook => ({
  build: () => made((s) => funnel(s, i === 3)),
  mid: [-0.7, FUNNEL.high / 2, 0],
  lie: [0, 0, Math.PI / 2 - 0.1],
  on: { at: [FUNNEL_X[i], TOP, 0], size: 1 },
});
export const PART_LOOKS: Readonly<Record<PartId, PartLook>> = {
  funnel1: tube(0),
  funnel2: tube(1),
  funnel3: tube(2),
  funnel4: tube(3),
  wheel: {
    build: () => made(wheel),
    mid: [0, 0, 0],
    lie: [0, Math.PI / 2, 0.35],
    on: { at: [19.4, 27.6, 0], size: 0.72 },
  },
  anchor: {
    build: () => made(anchor),
    mid: [0, 0, 0],
    lie: [Math.PI / 2 - 0.25, 0, Math.PI / 2],
    on: { at: [30, 13.4, 4.4], size: 0.72, turn: 0.42 },
  },
  propeller: {
    build: () => made(propeller),
    mid: [0, 0, 0],
    lie: [0.4, 0, 0.25],
    on: { at: [-36.6, 8, 0], size: 0.9 },
  },
  bell: {
    build: () => made(bell),
    mid: [0, 3.6, 0],
    lie: [0, Math.PI / 2, 0.2],
    on: { at: [30, DECK + 2, 0], size: 0.72 },
  },
  mast: {
    build: () => made(mast),
    mid: [0, 10.5, 0],
    lie: [0, 0, -Math.PI / 2 + 0.08],
    on: { at: [25.2, DECK, 0], size: 1 },
  },
  lifeboat: {
    build: () => made((s) => lifeboat(s)),
    mid: [0, 1.4, 0],
    lie: [0.2, 0, 0.08],
    on: { at: [0, TOP + 1.2, 6.1], size: 0.86 },
  },
  stairs: {
    build: () => made(stairs),
    mid: [0, 4.2, 0],
    lie: [0, Math.PI, 0.12],
    on: { at: [9, TOP - 0.4, 0], size: 0.5 },
  },
  whistle: {
    build: () => made(whistle),
    mid: [0, 3.2, 0],
    lie: [0, Math.PI / 2, 0.15],
    on: { at: [16.7, TOP + 8.6, 0], size: 0.5 },
  },
};

// ------------------------------------------------------------------ her hull

/** Half her width, `x` along her. */
const half = (x: number) => {
  const u = x / 36;
  const bow = u > 0.35 ? 1 - ((u - 0.35) / 0.65) ** 2.1 : 1;
  const stern = u < -0.55 ? 1 - 0.75 * ((-u - 0.55) / 0.45) ** 2.4 : 1;
  return 6.6 * Math.max(0, Math.min(bow, stern));
};
/** Up at both ends. */
const sheer = (x: number) => 1.5 * (x / 36) ** 2 * (x > 0 ? 1.3 : 1);
const hullAt = (x: number, v: number, side: number, out = 0): At => {
  const high = DECK - KEEL + sheer(x);
  const y = v * high;
  // Round under, straight up; the counter stern hangs out over the rudder.
  const under = Math.min(1, (Math.max(0, v) / 0.24) ** 0.5);
  const tuck =
    x < -26 ? 1 - ((-x - 26) / 10) * 0.85 * (1 - Math.min(1, v / 0.62)) : 1;
  const flare = x > 24 ? 1 + 0.25 * v * ((x - 24) / 12) : 1;
  return [
    x + (x > 30 ? (v - 0.5) * 1.2 * ((x - 30) / 6) : 0),
    KEEL + y,
    side * (half(x) * under * Math.max(0.03, tuck) * flare + out),
  ];
};
/** Red below, black, a gold line, and white on top. */
const SIDES: Tint = (c, x, y, z, a, b, d) => {
  const top = DECK + sheer(x);
  const paint =
    y < 8.2
      ? RED
      : y < 8.6
        ? WHITE
        : y < top - 1.7
          ? BLACK
          : y < top - 1.35
            ? YELLOW
            : WHITE;
  paint(c, x, y, z, a, b, d);
};
const YELLOW: Tint = (c) => c.set(0xf0b532);

const PLATES = { n: 12, rows: 3 } as const;
const portXs = Array.from({ length: 24 }, (_, i) => -31 + i * 2.62);

/** What is there from the first day: keel, ribs, the inside, and props. */
export function skeleton(): Model {
  const s = new Sculpt();
  const RUST = patchy(0xb5542a, 0x93421f, 2, 0.3);
  s.add(beam(70, 1.2, 1.4), RUST, [0, KEEL + 0.4, 0]);
  for (let x = -32; x <= 33; x += 4.6)
    for (const z of [-1, 1])
      s.add(
        limb(
          [0.02, 0.12, 0.3, 0.6, 1].map((v) => hullAt(x, v, z, -0.45)),
          0.34,
          8,
          5
        ),
        RUST
      );
  for (const v of [0.45, 0.94])
    for (const z of [-1, 1])
      s.add(
        limb(
          Array.from({ length: 12 }, (_, i) =>
            hullAt(-35 + i * 6.3, v, z, -0.4)
          ),
          0.26,
          24,
          5
        ),
        RUST
      );
  // The shaft and the post her propeller and her rudder hang on.
  s.add(beam(6, 1, 1), RUST, [-34, 8, 0]);
  s.add(beam(4, 0.5, 0.5), RUST, [-37, 11, 0]);
  // Scaffolding, for the boat deck that the funnels stand on.
  for (let x = -19; x <= 20; x += 6.5)
    for (const z of [-1, 1])
      s.strut([x, DECK - 0.4, z * 4], [x, TOP, z * 4], 0.5, 0.5, PLANK);
  s.add(beam(41, 0.3, 9), PLANK, [0.6, TOP - 0.1, 0]);
  // Her deck, to walk about on.
  s.add(
    sheet(
      (u, v) => {
        const x = -35.4 + 70 * u;
        return [x, DECK - 0.25 + sheer(x), (0.5 - v) * 2 * (half(x) - 0.2)];
      },
      24,
      2,
      { thick: 0.35 }
    ),
    PLANK
  );
  return { body: s.done({ cell: 1, grain: 0.12 }) };
}

/** What holds her up in the yard; gone once she is on wheels. */
export function trestles(): Model {
  const s = new Sculpt();
  for (let x = -27; x <= 27; x += 9) {
    s.add(block(2.6, 4.4, 5), WOOD, [x, 2.1, 0]);
    for (const z of [-1, 1])
      s.add(
        limb(
          [
            [x, 0, z * 11.5],
            [x, 10, z * (half(x) + 0.4)],
          ],
          0.42,
          2,
          6
        ),
        PLANK
      );
  }
  return { body: s.done({ cell: 1 }) };
}

const windows = (x0: number, x1: number) =>
  Array.from(
    { length: Math.floor((x1 - x0 - 0.4) / 1.5) },
    (_, i) => x0 + 1.1 + i * 1.5
  );

/** Her plates and white upper works, in the order they go on; `steps[n]` is
 *  how much of the index is there with `n` parts found. */
export function plating(): { body: BufferGeometry; steps: number[] } {
  const lots: BufferGeometry[][] = Array.from(
    { length: PLATES.n + 1 },
    () => []
  );
  const piece = (when: number, build: (s: Sculpt) => void) => {
    const s = new Sculpt();
    build(s);
    lots[Math.max(0, Math.min(PLATES.n, when))].push(
      s.done({ cell: 1, grain: 0.1, shade: [0.5, 0.46, 0.5] })
    );
  };
  // From the stern on, the low ones first.
  for (let i = 0; i < PLATES.n; i += 1)
    for (let j = 0; j < PLATES.rows; j += 1) {
      const x0 = -36 + (72 / PLATES.n) * i;
      const x1 = x0 + 72 / PLATES.n;
      const [v0, v1] = [0, 0.36, 0.7, 1.0].slice(j, j + 2);
      piece(Math.floor(i * 0.62 + j * 1.6 + 0.3), (s) => {
        for (const z of [1, -1])
          s.add(
            sheet(
              (u, v) =>
                hullAt(
                  x0 + (x1 - x0) * (z > 0 ? u : 1 - u),
                  v0 + (v1 - v0) * v,
                  z,
                  0.02 * j
                ),
              5,
              4,
              { thick: 0.35, angle: 0.9 }
            ),
            SIDES
          );
      });
    }
  // Cabins: two white decks, windows all along, then the bridge.
  const deck = (
    x0: number,
    x1: number,
    y: number,
    w: number,
    high: number,
    s: Sculpt
  ) => {
    s.add(block(x1 - x0, high, w, 0.05), WHITE, [
      (x0 + x1) / 2,
      y + high / 2,
      0,
    ]);
    s.add(block(x1 - x0 + 0.8, 0.3, w + 0.9, 0.2), PLANK, [
      (x0 + x1) / 2,
      y + high + 0.1,
      0,
    ]);
    for (const z of [-1, 1])
      for (const x of windows(x0, x1))
        s.add(block(0.8, high * 0.44, 0.2, 0.2), 0x2b4654, [
          x,
          y + high * 0.55,
          z * (w / 2 + 0.02),
        ]);
  };

  for (let i = 0; i < 4; i += 1) {
    const x0 = -20 + i * 10;
    piece(2 + i * 2, (s) => deck(x0, x0 + 10, DECK - 0.1, 11, 2.6, s));
    piece(4 + i * 2, (s) => deck(x0, x0 + 10, DECK + 2.7, 9.6, 2.5, s));
  }
  piece(7, (s) => {
    deck(17, 21.4, TOP, 9.4, 2.4, s);
    for (const z of [-1, 1])
      s.add(block(2, 0.4, 2.4), PLANK, [20, TOP + 2.5, z * 5]);
  });
  piece(5, (s) => {
    // The low house aft, and a mast of her own that was never lost.
    deck(-30.5, -23.5, DECK + 0.5, 6.4, 2.2, s);
    s.add(
      limb(
        [
          [-24.6, DECK, 0],
          [-24.6, DECK + 19, 0],
        ],
        [0.55, 0.26],
        3,
        8
      ),
      BUFF
    );
  });
  // Her flat back.
  piece(2, (s) =>
    s.add(
      sheet(
        (u, v) => {
          const [x, y, z] = hullAt(-35.9, v, 1);
          return [x, y, z * (2 * u - 1)];
        },
        4,
        10,
        { thick: 0.35, angle: 0.9 }
      ),
      SIDES
    )
  );
  piece(3, (s) => {
    s.add(block(1, 7.4, 0.7), BLACK, [-35.2, 8, 0]);
    s.add(block(2.6, 6.4, 0.6), RED, [-38.6, 8.4, 0]);
  });
  // The rails, at both ends.
  for (const [when, a, b] of [
    [9, 22.5, 35],
    [6, -35, -21],
  ] as const)
    piece(when, (s) => {
      for (const z of [-1, 1]) {
        s.add(
          limb(
            Array.from({ length: 5 }, (_, i): At => {
              const x = a + ((b - a) * i) / 4;
              return [
                x,
                DECK + 1.5 + sheer(x),
                z * Math.max(0.1, half(x) - 0.1),
              ];
            }),
            0.12,
            10,
            5
          ),
          WHITE
        );
        for (let i = 0; i <= 6; i += 1) {
          const x = a + ((b - a) * i) / 6;
          s.add(beam(0.16, 1.6, 0.16), WHITE, [
            x,
            DECK + 0.7 + sheer(x),
            z * Math.max(0.1, half(x) - 0.1),
          ]);
        }
      }
    });
  // Boats, but for the one that is lost.
  for (const [i, x] of [-14.5, -4, 14, 4].entries())
    for (const z of [-1, 1]) {
      if (z > 0 && Math.abs(x) < 6) continue;
      piece(8 + (i % 3), (s) =>
        s.within([x, TOP + 0.5, z * 6], [0, 0, 0], () => lifeboat(s), 0.62)
      );
    }
  piece(9, (s) => {
    for (const x of [-3.4, 3.4])
      s.add(
        limb(
          [
            [x, TOP, 4.4],
            [x, TOP + 4.6, 4.8],
            [x, TOP + 5.2, 6.2],
          ],
          0.24,
          8,
          6
        ),
        WHITE
      );
  });
  const steps: number[] = [];
  let sum = 0;
  for (const lot of lots) {
    for (const g of lot)
      sum += g.index ? g.index.count : g.getAttribute("position").count;
    steps.push(sum);
  }
  return { body: join(lots.flat().map((g) => ({ g }))), steps };
}

/** Her lights: along the portholes from the stern, then her lamps. In the
 *  order they come on; none of them lit till she is finished. */
export function lights(): BufferGeometry {
  const s = new Sculpt();
  const put = (at: At, r: number, yaw = 0) =>
    s.add(drum(r, r, 0.22, 10), LIT, at, 1, [Math.PI / 2, 0, yaw]);
  for (const x of portXs)
    for (const z of [-1, 1])
      for (const v of [0.62, 0.8]) {
        const at = hullAt(x, v, z, 0.12);
        put(at, 0.42);
      }
  for (const [y, w, high] of [
    [DECK - 0.1, 11, 2.6],
    [DECK + 2.7, 9.6, 2.5],
  ])
    for (const x of [-20, -10, 0, 10].flatMap((a) => windows(a, a + 10)))
      for (const z of [-1, 1])
        s.add(block(0.84, high * 0.46, 0.2, 0.1), LIT, [
          x,
          y + high * 0.55,
          z * (w / 2 + 0.1),
        ]);
  for (const z of [-3, -1, 1, 3])
    s.add(block(0.2, 1.1, 1.3, 0.1), LIT, [21.55, TOP + 1.4, z]);
  return s.bare();
}

/** One of her giant wheels: 1 round, 1 wide, across z. */
export function shipWheel(): Model {
  const s = new Sculpt();
  const turn: At = [Math.PI / 2, 0, 0];
  s.within([0, LIFT, 0], [0, 0, 0], () => {
    s.add(
      lathe(
        [
          [0.62, -0.5],
          [0.94, -0.5],
          [1, -0.36],
          [1, 0.36],
          [0.94, 0.5],
          [0.62, 0.5],
        ],
        26
      ),
      0x24272b,
      [0, 0, 0],
      1,
      turn
    );
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * Math.PI * 2;
      s.add(
        block(0.12, 0.09, 0.96, 0.2),
        0x2f3338,
        [Math.cos(a) * 1.01, Math.sin(a) * 1.01, 0],
        1,
        [0, 0, a - Math.PI / 2]
      );
    }
    s.add(drum(0.64, 0.64, 0.8, 22), BUFF, [0, 0, 0], 1, turn);
    s.add(drum(0.26, 0.2, 1.12, 14), GOLD, [0, 0, 0], 1, turn);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      for (const z of [-0.42, 0.42])
        s.add(
          ball(6, 5),
          GOLD,
          [Math.cos(a) * 0.45, Math.sin(a) * 0.45, z],
          0.075
        );
    }
  });
  return { body: s.done({ cell: 0.1, grain: 0.08 }).translate(0, -LIFT, 0) };
}
export const WHEELS_AT: readonly At[] = [-24, 0, 23].flatMap((x): At[] => [
  [x, 0, 7.4],
  [x, 0, -7.4],
]);
export const WHEEL_R = 5.6;

// -------------------------------------------------------------- the shipyard

const CRANE_HIGH = 52;
/** The tower stands at 0, 0; its jib turns on top of it. */
export function craneTower(ring: { x: number; z: number; r: number }): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const PAINT = patchy(0xf2b41f, 0xe3a213, 3, 0.4);
  const at = (k: number) => 3.6 - 1.7 * k;
  for (const [i, j] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ])
    s.strut(
      [3.6 * i, 0, 3.6 * j],
      [1.9 * i, CRANE_HIGH - 2, 1.9 * j],
      0.8,
      0.8,
      PAINT
    );
  for (let n = 0; n < 7; n += 1) {
    const [a, b] = [n / 7, (n + 1) / 7];
    const [p, q] = [at(a), at(b)];
    const [y0, y1] = [a * 48 + 1, b * 48 + 1];
    for (const k of [-1, 1]) {
      s.strut([-p, y0, k * p], [q, y1, k * q], 0.4, 0.4, PAINT);
      s.strut([k * p, y0, p], [k * q, y1, -q], 0.4, 0.4, PAINT);
      s.strut([-q, y1, k * q], [q, y1, k * q], 0.4, 0.4, PAINT);
    }
  }
  s.add(block(10, 1.6, 10), 0x8b8478, [0, 0.4, 0]);
  s.add(drum(3, 3, 1.6, 18), 0x3a4046, [0, CRANE_HIGH - 1.4, 0]);
  // The ring to drive into.
  const { x, z, r } = ring;
  for (let i = 0; i < 28; i += 1) {
    const a = (i / 28) * Math.PI * 2;
    s.add(
      block(((Math.PI * 2 * r) / 28) * 0.96, 0.5, 1.7, 0.1),
      i % 2 ? 0xffc21a : 0x1f2428,
      [x + Math.cos(a) * r, 0.18, z + Math.sin(a) * r],
      1,
      [0, Math.PI / 2 - a, 0]
    );
  }
  glow.add(hoop(r - 1.9, 0.22, 48, 5), 0xffd873, [x, 0.25, z], 1, [
    Math.PI / 2,
    0,
    0,
  ]);
  // Tools and planks lying about.
  for (const [px, pz, a] of [
    [24, 17, 0.3],
    [-24, 18, -0.2],
    [-20, 24, 0.5],
  ])
    for (let i = 0; i < 4; i += 1)
      s.add(beam(12, 0.6, 1.8), PLANK, [px, 0.4 + i * 0.65, pz], 1, [
        0,
        a + i * 0.16,
        0,
      ]);
  for (const [px, pz] of [
    [15, 22],
    [17.6, 23.5],
    [-14, 20],
  ])
    s.add(drum(1.5, 1.5, 3.4, 14), RED, [px, 1.7, pz]);
  return { body: s.done({ cell: 0.9, grain: 0.1 }), glow: glow.bare() };
}

/** Along +x from the turntable; `JIB.long` out, its foot at 0. */
export const JIB = { high: CRANE_HIGH, long: 44 } as const;
export function jib(): Model {
  const s = new Sculpt();
  const PAINT = patchy(0xf2b41f, 0xe3a213, 3, 0.4);
  s.within([0, 40, 0], [0, 0, 0], () => {
    for (const z of [-1.2, 1.2]) {
      s.strut([-15, 0.6, z], [JIB.long, 0.6, z], 0.7, 0.6, PAINT);
      for (let x = -14; x < JIB.long - 4; x += 5.4) {
        s.strut([x, 0.6, z], [x + 2.7, 4, 0], 0.34, 0.34, PAINT);
        s.strut([x + 2.7, 4, 0], [x + 5.4, 0.6, z], 0.34, 0.34, PAINT);
      }
    }
    s.strut([-12, 4, 0], [JIB.long - 3, 4, 0], 0.6, 0.6, PAINT);
    s.strut([0, 12, 0], [JIB.long - 8, 4, 0], 0.26, 0.26, 0x2a3036);
    s.strut([0, 12, 0], [-13, 1, 0], 0.26, 0.26, 0x2a3036);
    s.strut([-2, 0.6, 0], [0, 12, 0], 0.6, 0.6, PAINT);
    s.strut([2, 0.6, 0], [0, 12, 0], 0.6, 0.6, PAINT);
    s.add(block(5, 4.6, 4), 0x59636b, [-13, -0.6, 0]);
    s.add(block(4, 3.8, 3.4), WHITE, [3.4, -1.7, 0]);
    s.add(block(1.2, 1.8, 3.5), 0x2b4654, [5.2, -1.4, 0]);
  });
  return { body: s.done({ cell: 0.9 }).translate(0, -40, 0) };
}
export function hook(): Model {
  const s = new Sculpt();
  s.within([0, 30, 0], [0, 0, 0], () => {
    s.add(block(2, 1.8, 1.2), 0xf2b41f, [0, 2.3, 0]);
    s.add(
      limb(
        [
          [0, 1.6, 0],
          [0, 0.4, 0],
          [1, -0.4, 0],
          [0.5, -1.4, 0],
          [-0.6, -1.3, 0],
          [-0.9, -0.6, 0],
        ],
        [0.4, 0.2],
        14,
        7
      ),
      STEEL
    );
  });
  return { body: s.done({ cell: 0.5 }).translate(0, -30, 0) };
}

/** A hard hat, sat on a gnome's red one: his middle is 0, 0, 0. */
export function hardHat(): Model {
  const s = new Sculpt();
  s.within([0, 30, 0], [0, 0, 0], () => {
    s.add(
      lathe(
        [
          [1.02, 0],
          [1.12, 0.1],
          [0.92, 0.16],
          [0.86, 0.5],
          [0.6, 0.86],
          [0, 1],
        ],
        14
      ),
      0xffc81e
    );
    s.add(beam(1.8, 0.2, 0.28), 0xffdc62, [0, 0.98, 0]);
    s.add(beam(0.8, 0.12, 1.2), 0xffc81e, [0.95, 0.06, 0]);
  });
  return { body: s.done({ cell: 0.3, grain: 0.06 }).translate(0, -30, 0) };
}

/** The parts that are on, as one. */
export function mounted(
  ids: readonly PartId[],
  shape: (id: PartId) => BufferGeometry
): BufferGeometry | null {
  if (!ids.length) return null;
  return join(ids.map((id) => ({ g: shape(id).clone(), at: mountOf(id) })));
}
export function mountOf(id: PartId, into = new Matrix4()): Matrix4 {
  const { at, size, turn = 0 } = PART_LOOKS[id].on;
  return into.compose(
    new Vector3(...at),
    new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn),
    new Vector3(size, size, size)
  );
}
