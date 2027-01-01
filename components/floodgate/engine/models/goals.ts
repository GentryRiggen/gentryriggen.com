import { Color, type BufferGeometry } from "three";
import {
  ball,
  beam,
  bend,
  dice,
  drum,
  hoop,
  lathe,
  limb,
  mossy,
  noise,
  rock,
  rope,
  Sculpt,
  smooth,
  type At,
  type Tint,
} from "@/components/tides-out/engine/models/kit";
import type { Goal } from "@/lib/floodgate/types";
import {
  bar,
  boards,
  BRASS,
  CHROME,
  cone,
  DARK_TIMBER,
  finish,
  GREY_STONE,
  OLD_TIMBER,
  pane,
  pieces,
  pitched,
  round,
  sheet,
  slab,
  stones,
  THATCH,
  TIMBER,
  WARM_STONE,
  worn,
} from "./kit";

/**
 * The thirsty places. Each is open in the middle: the water in it is the real
 * water. Their feet go well down, as nobody knows what gets dug beside them.
 */

const PI = Math.PI;

export interface GoalModel {
  still: BufferGeometry;
  /** Built round its own middle: put it at `at` and turn it about `axis`. */
  moving: BufferGeometry | null;
  at: [x: number, y: number, z: number];
  axis: "x" | "y" | "z";
  /** The `Goal.r` it was built for: draw it `goal.r / r` as big. */
  r: number;
}
const standing = (still: BufferGeometry, r: number): GoalModel => ({
  still,
  moving: null,
  at: [0, 0, 0],
  axis: "y",
  r,
});

const WET: Tint = mossy(GREY_STONE, 0x5f7a38, 0.35, 1.1);

/** A ring of laid stone, its top at `top`, going down to `low`. */
function rim(
  s: Sculpt,
  r: number,
  wide: number,
  top: number,
  low: number,
  n: number,
  paint: Tint,
  rows = 2
): void {
  const h = top - low;
  s.add(
    stones(r * 6.3, h, {
      rows,
      n,
      isLoop: true,
      proud: 0.09,
      seed: n,
      bend: round(r + wide / 2, r + wide / 2, h),
    }),
    paint,
    [0, low, 0]
  );
  // The inside faces in.
  s.add(
    stones(r * 6, h, {
      rows,
      n: Math.round(n * 0.8),
      isLoop: true,
      proud: 0.06,
      seed: n + 1,
      bend: (u, y, out) => {
        const a = -u * PI * 2;
        const q = r - wide / 2 - out;
        return [Math.sin(a) * q, y, Math.cos(a) * q];
      },
    }),
    paint,
    [0, low, 0]
  );
  const roll = dice(n);
  for (let i = 0; i < n; i += 1) {
    const a = ((i + 0.5) / n) * PI * 2;
    s.add(
      beam(((r * 2 * PI) / n) * 0.97, 0.2, wide * (1.12 + 0.12 * roll()), {
        worn: 0.22,
      }),
      paint,
      [Math.sin(a) * r, top + 0.04 + 0.04 * roll(), Math.cos(a) * r],
      1,
      [0, a, 0]
    );
  }
}

function wheel(): GoalModel {
  const s = new Sculpt();
  const R = 2.05;
  const axle: At = [0, 1.75, 0];
  // Two stone piers carry the axle; the river runs between them, along z.
  for (const x of [-1, 1])
    s.within([x * 1.12, -2.6, 0], [0, 0, 0], () => {
      for (let i = 0; i < 4; i += 1)
        s.within([0, 0, 0], [0, (i * PI) / 2, 0], () =>
          s.add(
            stones(i % 2 ? 1.4 : 0.6, 4.2, {
              rows: 9,
              n: i % 2 ? 2 : 1,
              seed: i + x * 5,
            }),
            WET,
            [0, 0, i % 2 ? 0.28 : 0.68]
          )
        );
      s.add(slab(0.72, 0.18, 1.1), WET, [0, 4.25, 0]);
      s.add(drum(0.26, 0.26, 0.5, 9), 0x4b4644, [0, 4.42, 0], 1, [
        0,
        0,
        PI / 2,
      ]);
    });
  // The mill itself, on the far side of one pier.
  s.within([3.0, 0, -0.1], [0, 0, 0], () => {
    const [w, d] = [2.6, 2.6];
    for (let i = 0; i < 4; i += 1)
      s.within([0, 0, 0], [0, (i * PI) / 2, 0], () => {
        s.add(stones(w, 3.9, { rows: 8, n: 4, seed: i + 20 }), WARM_STONE, [
          0,
          -2.6,
          d / 2,
        ]);
        s.add(
          boards(w, 1.25, {
            n: 9,
            seed: i + 3,
            gable: i % 2 ? 1.25 : 0,
            foot: 0.85,
          }),
          pieces(0x9d6b3c, 0x7d5330, 0x9a8f78),
          [0, 1.3, d / 2]
        );
        s.add(slab(w + 0.12, 0.14, 0.14), DARK_TIMBER, [0, 1.32, d / 2 + 0.03]);
      });
    pane(s, [-0.55, 1.98, d / 2 + 0.05], 0.44, 0.5, 0xf0e4c4);
    pane(s, [0.55, 1.98, d / 2 + 0.05], 0.44, 0.5, 0xf0e4c4);
    pane(s, [w / 2 + 0.05, 2.5, 0], 0.5, 0.6, 0xf0e4c4, { turn: PI / 2 });
    s.add(slab(0.84, 1.3, 0.1), DARK_TIMBER, [0, 0.62, d / 2 + 0.08]);
    s.add(boards(0.66, 1.16, { n: 4 }), 0x37707a, [0, 0, d / 2 + 0.13]);
    pitched(
      s,
      [0, 3.86, 0],
      w + 0.5,
      d / 2 + 0.36,
      1.6,
      pieces(0xb4532b, 0x96401f, 0x8f7a4a),
      { rows: 7, n: 9, seed: 8, trim: 0x5a3b22 }
    );
    for (const x of [-0.7, 0]) {
      s.add(
        blobSack(),
        0xd9c398,
        [x, 0.1, d / 2 + 0.55 + 0.1 * x],
        [0.26, 0.36, 0.24]
      );
    }
  });
  // The wheel: two rims, spokes, and buckets that lean to the water.
  const m = new Sculpt();
  m.within([0, 3, 0], [0, 0, 0], () => {
    const n = 12;
    for (const x of [-0.42, 0.42]) {
      for (let i = 0; i < n; i += 1) {
        const [a, b] = [(i / n) * PI * 2, ((i + 1) / n) * PI * 2];
        const p = (t: number, r: number): At => [
          x,
          Math.sin(t) * r,
          Math.cos(t) * r,
        ];
        bar(
          m,
          p(a, R - 0.16),
          p(b, R - 0.16),
          0.3,
          0.1,
          i % 2 ? TIMBER : DARK_TIMBER
        );
        bar(m, p(a, R * 0.52), p(b, R * 0.52), 0.12, 0.08, DARK_TIMBER);
        if (i % 2 === 0)
          bar(m, [x, 0, 0], p(a, R - 0.1), 0.14, 0.1, DARK_TIMBER);
      }
      m.add(hoop(R, 0.035, 24, 4), 0x4f4a48, [x, 0, 0], 1, [0, PI / 2, 0]);
    }
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * PI * 2;
      m.within(
        [0, Math.sin(a) * (R - 0.17), Math.cos(a) * (R - 0.17)],
        [-a, 0, 0],
        () => {
          m.add(
            slab(0.82, 0.07, 0.44),
            pieces(0xa67442, 0x855a34, 0x6f7a48),
            [0, 0, 0.06]
          );
          m.add(
            slab(0.82, 0.34, 0.06),
            pieces(0xa67442, 0x855a34, 0x6f7a48),
            [0, 0.15, -0.14],
            1,
            [0.35, 0, 0]
          );
        }
      );
    }
    m.add(drum(0.24, 0.24, 1.2, 10), DARK_TIMBER, [0, 0, 0], 1, [0, 0, PI / 2]);
    m.add(drum(0.12, 0.12, 2.5, 8), 0x4f4a48, [0, 0, 0], 1, [0, 0, PI / 2]);
  });
  return {
    still: finish(s, { cell: 0.3 }),
    moving: finish(m, { cell: 0.22, drop: 3 }),
    at: axle,
    axis: "x",
    r: 2.2,
  };
}
/** A sack, tied at the neck. */
const blobSack = () =>
  bend(ball(9, 8), (v) => {
    const k = v.y > 0.55 ? 1 - 1.5 * (v.y - 0.55) : 1;
    v.x *= Math.max(0.3, k);
    v.z *= Math.max(0.3, k);
    if (v.y > 0.88) {
      v.x *= 2.2;
      v.z *= 2.2;
    }
  });

function fountain(): GoalModel {
  const s = new Sculpt();
  const pale = pieces(0xd8ccb2, 0xb9ab8f, 0xa79f7c);
  const r = 2.75;
  rim(s, r, 0.5, 0.75, -2.2, 16, pale, 5);
  // Little posts with balls round the rim.
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * PI * 2;
    s.add(
      slab(0.46, 0.5, 0.6),
      pale,
      [Math.sin(a) * r, 0.95, Math.cos(a) * r],
      1,
      [0, a, 0]
    );
    s.add(ball(8, 6), pale, [Math.sin(a) * r, 1.36, Math.cos(a) * r], 0.21);
  }
  // The column and its two bowls: fluted, green with age below.
  const old = mossy(pale, 0x5f9a86, 0.5, 0.7);
  s.add(drum(0.75, 0.62, 2.6, 10), old, [0, -0.9, 0]);
  s.add(
    lathe(
      [
        [0.6, 0.35],
        [0.62, 0.5],
        [0.34, 0.68],
        [0.26, 1.0],
        [0.3, 1.3],
        [0.55, 1.5],
        [1.35, 1.78],
        [1.5, 1.98],
        [1.42, 2.02],
        [1.25, 1.9],
        [0.5, 1.72],
        [0.2, 1.75],
        [0.17, 2.2],
        [0.22, 2.5],
        [0.4, 2.66],
        [0.74, 2.82],
        [0.8, 2.95],
        [0.72, 2.96],
        [0.3, 2.84],
        [0.1, 2.86],
        [0.1, 3.1],
      ],
      20,
      0.55
    ),
    (c, x, y, z, nx, ny, nz) => {
      old(c, x, y, z, nx, ny, nz);
      if (y < 2.0 && y > 1.4)
        c.multiplyScalar(
          0.86 + 0.2 * (Math.sin(Math.atan2(z, x) * 20) > 0 ? 1 : 0)
        );
    }
  );
  for (const [y, q] of [
    [1.88, 1.28],
    [2.86, 0.66],
  ])
    s.add(drum(q, q, 0.03, 18), 0x5fb0bd, [0, y, 0]);
  // A leaping fish, in green bronze, spouts from the top.
  const bronze: Tint = (c, x, y, z, _nx, ny) =>
    c
      .set(0x8a6a34)
      .lerp(
        new Color(0x5fa394),
        smooth(0.3, 0.65, noise(x * 3, y * 3, z * 3) + 0.2 * ny)
      );
  s.add(
    limb(
      [
        [-0.36, 3.05, 0],
        [-0.1, 3.02, 0],
        [0.16, 3.22, 0],
        [0.18, 3.55, 0],
        [0.06, 3.82, 0],
      ],
      (u) => 0.05 + 0.17 * Math.sin((0.1 + 0.75 * u) * PI),
      10,
      8
    ),
    bronze
  );
  s.add(ball(8, 5), bronze, [-0.46, 3.16, 0], [0.07, 0.24, 0.17], [0, 0, 0.5]);
  for (const z of [-1, 1]) {
    s.add(
      ball(7, 4),
      bronze,
      [0.18, 3.3, z * 0.2],
      [0.12, 0.05, 0.16],
      [z * 0.5, 0, 0]
    );
    s.add(ball(5, 4), 0xf0e0b0, [0.12, 3.68, z * 0.11], 0.035);
  }
  return standing(finish(s, { cell: 0.3 }), 2.4);
}

/** Reeds: blades and a few brown heads. */
function reeds(
  s: Sculpt,
  x: number,
  z: number,
  n: number,
  tall: number,
  seed: number
): void {
  const roll = dice(seed);
  for (let i = 0; i < n; i += 1) {
    const [dx, dz] = [(roll() - 0.5) * 0.9, (roll() - 0.5) * 0.9];
    const h = tall * (0.65 + 0.5 * roll());
    const [lx, lz] = [(roll() - 0.5) * 0.7, (roll() - 0.5) * 0.7];
    const hasHead = i % 3 === 0;
    s.add(
      limb(
        [
          [x + dx, -0.7, z + dz],
          [x + dx + lx * 0.2, h * 0.5, z + dz + lz * 0.2],
          [x + dx + lx, h, z + dz + lz],
        ],
        hasHead ? 0.035 : (u) => 0.085 * (1 - u) + 0.008,
        4,
        3
      ),
      (c, _x, y) => c.set(0x55752c).lerp(new Color(0xa9ac4c), smooth(0.2, h, y))
    );
    if (hasHead)
      s.add(
        drum(0.085, 0.075, 0.42, 6),
        0x6b3f1e,
        [x + dx + lx * 0.95, h - 0.02, z + dz + lz * 0.95],
        1,
        [lz * 0.4, 0, -lx * 0.4]
      );
  }
}

function pond(): GoalModel {
  const s = new Sculpt();
  const r = 5.2;
  const roll = dice(6);
  // Round field stones, no two alike, half sunk.
  const n = 25;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * PI * 2;
    if (a > 0.95 && a < 1.45) continue;
    const q = 0.52 + 0.3 * roll();
    const far = r + (roll() - 0.5) * 0.35;
    s.add(
      rock(i, 2, 9, 0.16),
      WET,
      [Math.sin(a) * far, 0.02 + 0.12 * roll(), Math.cos(a) * far],
      [q * 1.25, q * 0.95, q],
      [0, a + roll() * 0.6, 0]
    );
    if (i % 3 === 0)
      s.add(
        rock(i + 50, 1, 7, 0.16),
        WET,
        [Math.sin(a + 0.1) * (far + 0.75), 0, Math.cos(a + 0.1) * (far + 0.75)],
        0.32,
        [0, i, 0]
      );
  }
  reeds(s, -4.3, 1.2, 13, 2.0, 1);
  reeds(s, -3.9, 2.4, 9, 1.6, 2);
  reeds(s, 1.4, -4.6, 13, 2.1, 3);
  reeds(s, 2.6, 4.1, 7, 1.5, 4);
  // A small jetty out over the water, a bench at its foot.
  s.within([4.3, 0, 1.75], [0, -0.4, 0], () => {
    for (let i = 0; i < 9; i += 1)
      s.add(
        slab(0.3, 0.09, 1.25 + 0.12 * roll()),
        pieces(0xa9865a, 0x8a6a45, 0xaea38c),
        [1.3 - i * 0.34, 0.75, 0],
        1,
        [0, 0.04 * (roll() - 0.5), 0]
      );
    for (const x of [-1.3, 0.1, 1.2])
      for (const z of [-0.6, 0.6]) {
        s.add(drum(0.12, 0.11, x < -1 ? 3.1 : 2.7, 7, 2), OLD_TIMBER, [
          x,
          x < -1 ? -0.25 : -0.65,
          z,
        ]);
        s.add(drum(0.13, 0.11, 0.05, 7), 0xc9b48c, [
          x,
          x < -1 ? 1.31 : 0.71,
          z,
        ]);
      }
    bar(s, [-1.3, 1.1, -0.6], [-1.3, 1.1, 0.6], 0.08, 0.08, TIMBER);
    s.within([1.9, 0.0, 1.35], [0, 0.5, 0], () => {
      s.add(slab(1.3, 0.1, 0.42), TIMBER, [0, 0.55, 0]);
      for (const x of [-0.5, 0.5])
        s.add(slab(0.12, 0.9, 0.36), DARK_TIMBER, [x, 0.08, 0]);
    });
  });
  return standing(finish(s, { cell: 0.3 }), 5);
}

function field(): GoalModel {
  const s = new Sculpt();
  const soil = pieces(0x6a4a2e, 0x7d5a38);
  // Ridges of earth with a dry furrow between, a plant every step.
  for (let i = 0; i < 6; i += 1) {
    const z = -3.2 + i * 1.28;
    s.add(
      bend(drum(0.42, 0.42, 7.4, 8, 10), (v) => {
        v.x *= 0.62 + 0.25 * noise(v.y * 1.3, i, 0);
        v.z *= 1 + 0.2 * noise(v.y * 1.7, i, 5);
      }),
      soil,
      [0, 0, z],
      1,
      [0, 0, PI / 2]
    );
    for (let k = 0; k < 9; k += 1) {
      const x = -3.3 + k * 0.82 + 0.1 * Math.sin(k * 5 + i);
      if (i === 2 && k === 4) continue;
      // Cabbages, corn and carrots, two rows of each.
      const kind = Math.floor(i / 2);
      if (kind === 0) {
        s.add(ball(7, 4), 0x9cb85a, [x, 0.32, z], [0.2, 0.17, 0.2]);
        for (let e = 0; e < 4; e += 1)
          s.add(
            ball(5, 3),
            0x5f8f45,
            [
              x + Math.cos(e * 1.57 + k) * 0.18,
              0.28,
              z + Math.sin(e * 1.57 + k) * 0.18,
            ],
            [0.17, 0.12, 0.17]
          );
      } else if (kind === 1) {
        const h = 1.15 + 0.25 * Math.sin(k * 3 + i);
        bar(s, [x, 0.1, z], [x, h, z], 0.06, 0.06, 0x7d9a42);
        for (let e = 0; e < 3; e += 1)
          s.add(
            limb(
              [
                [x, 0.35 + e * 0.25, z],
                [
                  x + Math.cos(e * 2.2 + k) * 0.25,
                  0.7 + e * 0.25,
                  z + Math.sin(e * 2.2 + k) * 0.25,
                ],
                [
                  x + Math.cos(e * 2.2 + k) * 0.42,
                  0.55 + e * 0.25,
                  z + Math.sin(e * 2.2 + k) * 0.42,
                ],
              ],
              [0.06, 0.01],
              3,
              3
            ),
            0x6b9a3a
          );
        s.add(
          ball(5, 4),
          0xeeb93a,
          [x + 0.07, h * 0.72, z],
          [0.07, 0.17, 0.07]
        );
        s.add(ball(4, 3), 0xd9b56a, [x, h + 0.08, z], [0.05, 0.15, 0.05]);
      } else {
        s.add(ball(5, 3), 0xe8762c, [x, 0.27, z], [0.09, 0.08, 0.09]);
        for (let e = 0; e < 4; e += 1)
          bar(
            s,
            [x, 0.28, z],
            [
              x + Math.cos(e * 1.6 + k) * 0.2,
              0.62,
              z + Math.sin(e * 1.6 + k) * 0.2,
            ],
            0.03,
            0.09,
            0x5f9a3c
          );
      }
    }
  }
  scarecrow(s, [0, 0, -0.64]);
  return standing(finish(s, { cell: 0.26 }), 4);
}

function scarecrow(s: Sculpt, at: At): void {
  s.within(at, [0, 0.15, 0], () => {
    const coat = worn(0x3f6a8a, 0x5a4a3a, 0.9, 1.6, 0.5);
    s.add(slab(0.12, 3.0, 0.12), OLD_TIMBER, [0, 1.0, 0]);
    bar(s, [-1.1, 1.95, 0], [1.1, 2.05, 0], 0.1, 0.1, OLD_TIMBER);
    s.add(
      lathe(
        [
          [0.48, 1.0],
          [0.4, 1.3],
          [0.34, 1.7],
          [0.36, 2.05],
          [0.14, 2.2],
        ],
        10,
        0.8
      ),
      coat,
      [0, 0, 0],
      [1, 1, 0.7]
    );
    s.add(
      hoop(0.41, 0.05, 10, 4),
      0xc9a566,
      [0, 1.32, 0],
      [1, 0.72, 1],
      [PI / 2, 0, 0]
    );
    s.add(slab(0.2, 0.2, 0.04), 0xc8462a, [0.12, 1.62, 0.25]);
    for (const x of [-1, 1]) {
      s.add(
        limb(
          [
            [x * 0.2, 2.02, 0],
            [x * 0.55, 1.98, 0],
            [x * 0.92, 1.9, 0],
          ],
          [0.17, 0.2],
          4,
          7
        ),
        coat
      );
      for (let i = 0; i < 5; i += 1)
        bar(
          s,
          [x * 0.9, 1.95, 0],
          [x * 1.22, 1.78 + i * 0.08, 0.1 * (i - 2)],
          0.03,
          0.03,
          0xe0bb5e
        );
    }
    for (let i = 0; i < 9; i += 1)
      bar(
        s,
        [0.3 * Math.cos(i * 0.7), 1.05, 0.2 * Math.sin(i * 0.7)],
        [0.46 * Math.cos(i * 0.7), 0.72, 0.36 * Math.sin(i * 0.7)],
        0.035,
        0.05,
        0xe0bb5e
      );
    s.add(
      ball(10, 8),
      worn(0xdcb984, 0x9a7440, 0.0, 0.1, 0.2),
      [0, 2.48, 0],
      [0.29, 0.32, 0.28]
    );
    for (const x of [-0.1, 0.1])
      s.add(ball(5, 4), 0x1c1512, [x, 2.54, 0.26], 0.045);
    s.add(slab(0.2, 0.025, 0.02), 0x5a2f1c, [0, 2.38, 0.265]);
    s.add(
      cone(0.6, 0.12, { rows: 1, n: 12, vary: 0.2 }, 0.28),
      THATCH,
      [0, 2.66, 0],
      1,
      [0.06, 0, 0.08]
    );
    s.add(
      cone(0.29, 0.44, { rows: 3, n: 9, vary: 0.25, thick: 0.02 }, 0.12),
      THATCH,
      [0, 2.74, 0],
      1,
      [0.06, 0, 0.08]
    );
    s.add(drum(0.13, 0.1, 0.06, 8), THATCH, [-0.03, 3.18, 0.02]);
    // A crow that is not scared at all.
    s.add(
      ball(8, 6),
      0x23252c,
      [0.72, 2.24, 0.02],
      [0.13, 0.13, 0.22],
      [0.3, 0.3, 0]
    );
    s.add(ball(7, 5), 0x23252c, [0.77, 2.42, 0.17], 0.1);
    s.add(drum(0.035, 0.005, 0.12, 4), 0xd9a03a, [0.8, 2.41, 0.3], 1, [
      PI / 2,
      0,
      0,
    ]);
  });
}

function oasis(): GoalModel {
  const s = new Sculpt();
  const sandstone = pieces(0xd9a066, 0xc08650, 0xe0b98a);
  const r = 3.35;
  rim(s, r, 0.6, 0.62, -1.9, 16, sandstone, 3);
  // Four carved corner posts, with blue tiles let in.
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * PI * 2 + PI / 4;
    s.within([Math.sin(a) * r, 0, Math.cos(a) * r], [0, a, 0], () => {
      s.add(slab(0.85, 1.5, 0.85), sandstone, [0, 0.55, 0]);
      s.add(slab(1.0, 0.16, 1.0), sandstone, [0, 1.34, 0]);
      s.add(
        cone(0.46, 0.4, { rows: 2, n: 8, vary: 0.2, isSquare: true }),
        sandstone,
        [0, 1.42, 0]
      );
      for (const z of [-1, 1])
        for (const x of [-1, 1])
          for (const y of [0.78, 1.08])
            s.add(
              slab(0.24, 0.24, 0.04),
              x * z > 0 === y > 1 ? 0x1f7f92 : 0x2fae9e,
              [x * 0.15, y, z * 0.435]
            );
    });
  }
  // Palms that lean out over the water, and a jar.
  for (const [x, z, tall, turn] of [
    [-3.6, -2.0, 4.6, 0.5],
    [-4.1, -0.9, 3.4, 0.0],
    [2.6, -3.4, 5.1, -0.9],
  ])
    datePalm(s, x, z, tall, turn);
  reeds(s, 2.0, 2.1, 7, 1.3, 8);
  s.add(
    lathe(
      [
        [0.18, 0],
        [0.34, 0.22],
        [0.4, 0.5],
        [0.28, 0.78],
        [0.16, 0.88],
        [0.22, 1.0],
        [0.17, 1.0],
        [0.1, 0.85],
      ],
      12,
      0.8
    ),
    pieces(0xb4552e, 0xa04824),
    [3.0, 0.7, 1.55]
  );
  s.add(hoop(0.4, 0.03, 12, 4), 0xf0dcae, [3.0, 1.2, 1.55], 1, [PI / 2, 0, 0]);
  return standing(finish(s, { cell: 0.32 }), 3);
}

/** A palm for beside the water: a few more leaves than the common one. */
function datePalm(
  s: Sculpt,
  x: number,
  z: number,
  tall: number,
  turn: number
): void {
  s.within([x, 0, z], [0, turn, 0], () => {
    const at = (u: number): At => [
      0.9 * u * u,
      -1 + u * (tall + 1),
      0.1 * Math.sin(u * 4),
    ];
    s.add(
      limb(
        [0, 0.25, 0.5, 0.75, 1].map(at),
        (u) =>
          (0.2 + 0.14 * (1 - smooth(0, 0.35, u))) *
          (1 + 0.13 * (Math.round(u * 18) % 2)),
        18,
        7,
        false,
        0.5
      ),
      pieces(0x8f6f48, 0x70532f)
    );
    const [cx, cy, cz] = at(1);
    const roll = dice(Math.round(tall * 10));
    for (let i = 0; i < 11; i += 1) {
      const lift = i % 3 === 0 ? 1.1 : i % 3 === 1 ? 0.55 : 0.1;
      const long = 1.9 + 0.3 * roll();
      s.within([cx, cy, cz], [0, (i / 11) * PI * 2 + roll() * 0.3, 0], () =>
        s.add(
          sheet(
            (u, v) => {
              const t = 1 - v;
              const w =
                0.36 *
                Math.sin(PI * Math.min(0.95, 0.14 + 0.82 * t)) *
                (Math.round(v * 9) % 2 ? 1.15 : 0.62);
              const k = (u - 0.5) * 2;
              return [
                long * (t - 0.1 * t * t),
                lift * t * 1.3 - 1.7 * t * t - Math.abs(k) * w * 0.55,
                -k * w,
              ];
            },
            2,
            9,
            { thick: 0.03, angle: 0.4 }
          ),
          (c, x1, y1) =>
            c
              .set(0x47782c)
              .lerp(
                new Color(0x9aae42),
                smooth(0.2, 2.0, x1) * 0.8 + 0.1 * noise(x1 * 4, y1 * 4, i)
              )
        )
      );
    }
    for (let i = 0; i < 7; i += 1)
      s.add(
        ball(5, 4),
        0xc0702c,
        [
          cx + Math.cos(i * 2.4) * 0.2,
          cy - 0.22 - 0.04 * i,
          cz + Math.sin(i * 2.4) * 0.2,
        ],
        0.1
      );
  });
}

function moat(): GoalModel {
  const s = new Sculpt();
  // Shells and stones mark its outer bank; pennants at the quarters.
  const r = 7.5;
  const n = 34;
  const roll = dice(7);
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * PI * 2;
    if (Math.abs(((a + PI) % (PI * 2)) - PI) < 0.17) continue;
    const at: At = [Math.sin(a) * r, 0.1, Math.cos(a) * r];
    if (i % 4 === 0)
      s.add(
        scallop(),
        i % 8 ? 0xf0a98e : 0xf6e2c6,
        [at[0], 0.28, at[2]],
        0.52,
        [-1.15, a, 0]
      );
    else {
      const q = 0.3 + 0.17 * roll();
      s.add(
        rock(i, 1, 7),
        pieces(0xb9b2a4, 0x8f8a84, 0xd6c3a0),
        at,
        [q * 1.2, q, q],
        [0, a, 0]
      );
    }
  }
  for (let i = 0; i < 4; i += 1) {
    const a = PI / 4 + (i * PI) / 2;
    s.within([Math.sin(a) * r, 0, Math.cos(a) * r], [0, a, 0], () => {
      s.add(drum(0.36, 0.22, 0.8, 9), 0xd9b272, [0, 0.2, 0]);
      bar(s, [0, 0.4, 0], [0, 2.3, 0], 0.07, 0.07, 0x8a6a42);
      s.add(
        sheet(
          (u, v) => [
            0.95 * u,
            (v - 0.5) * 0.55 * (1 - u * 0.92),
            0.08 * Math.sin(u * 7 + i),
          ],
          7,
          2,
          { thick: 0.025 }
        ),
        i % 2 ? 0x2f86a3 : 0xcc3b28,
        [0.03, 2.0, 0]
      );
    });
  }
  // The drawbridge at the front: planks, chains and two posts.
  s.within([0, 0.55, 5.9], [0, 0, 0], () => {
    for (let i = 0; i < 10; i += 1)
      s.add(
        slab(1.7 + 0.1 * roll(), 0.12, 0.31),
        pieces(0xa87c4a, 0x855c34, 0xb0a48c),
        [0, 0.02 * roll(), -1.6 + i * 0.35]
      );
    for (const x of [-0.6, 0.6])
      s.add(slab(0.14, 0.16, 3.5), DARK_TIMBER, [x, -0.13, 0]);
    for (const x of [-1, 1]) {
      s.add(slab(0.24, 2.6, 0.24), DARK_TIMBER, [x * 1.0, 0.7, -1.7]);
      s.add(ball(7, 5), 0xc99a3e, [x * 1.0, 2.1, -1.7], 0.17);
      s.add(
        rope(
          [
            [x, 1.8, -1.7],
            [x * 0.95, 0.95, -0.5],
            [x * 0.88, 0.1, 1.5],
          ],
          0.075,
          12
        ),
        0xd2b27a
      );
    }
    bar(s, [-1.05, 1.95, -1.7], [1.05, 1.95, -1.7], 0.2, 0.18, DARK_TIMBER);
  });
  return standing(finish(s, { cell: 0.26 }), 7);
}

/** A ribbed shell standing on its hinge. */
const scallop = () =>
  sheet(
    (u, v) => {
      const a = (u - 0.5) * 2.5;
      const r = 0.12 + 0.9 * v;
      return [
        Math.sin(a) * r,
        0.3 * v * v + 0.05 * Math.cos(a * 15) * v,
        Math.cos(a) * r - 0.4,
      ];
    },
    16,
    4,
    { thick: 0.06, angle: 1 }
  );

function lamp(): GoalModel {
  const s = new Sculpt();
  // A stone foot in steps, a post, and the cage the lamp turns in.
  for (const [i, q] of [1.9, 1.5, 1.1].entries())
    s.add(
      stones(q * 6.3, i ? 0.5 : 3.4, {
        rows: i ? 1 : 6,
        n: 13 - i * 2,
        isLoop: true,
        seed: i + 3,
        bend: round(q, q * 0.96, i ? 0.5 : 3.4),
      }),
      WET,
      [0, i ? 0.4 + i * 0.5 : -2.5, 0]
    );
  for (const [y, q] of [
    [0.9, 1.88],
    [1.4, 1.47],
    [1.9, 1.08],
  ])
    s.add(drum(q, q, 0.06, 16), GREY_STONE, [0, y, 0]);
  const iron = worn(0x2f4a4c, 0x7a4a2a, 1.9, 3.2, 0.5);
  s.add(
    lathe(
      [
        [0.62, 1.9],
        [0.62, 2.1],
        [0.34, 2.3],
        [0.26, 2.7],
        [0.24, 3.7],
        [0.32, 3.95],
        [0.9, 4.15],
        [0.9, 4.27],
        [0.2, 4.27],
      ],
      14,
      0.5
    ),
    iron
  );
  const [y0, y1] = [4.27, 5.75];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * PI * 2;
    s.add(slab(0.08, y1 - y0, 0.08), 0x2f4a4c, [
      Math.sin(a) * 0.82,
      (y0 + y1) / 2,
      Math.cos(a) * 0.82,
    ]);
    s.within([0, 0, 0], [0, a, 0], () =>
      bar(s, [0.1, 2.0, 1.0], [0.0, 1.95, 0.6], 0.12, 0.12, 0x2f4a4c)
    );
  }
  s.add(hoop(0.82, 0.05, 18, 5), 0x2f4a4c, [0, y1, 0], 1, [PI / 2, 0, 0]);
  s.add(
    cone(1.0, 0.62, { rows: 3, n: 12, vary: 0.2 }),
    pieces(0xb83a24, 0x9a2e1c),
    [0, y1, 0]
  );
  s.add(ball(8, 6), BRASS, [0, y1 + 0.72, 0], 0.15);
  // What turns: a flame of glass between two polished dishes.
  const m = new Sculpt();
  m.within([0, 2, 0], [0, 0, 0], () => {
    m.add(drum(0.32, 0.28, 0.12, 12), BRASS, [0, -0.5, 0]);
    m.add(
      ball(12, 9),
      (c, _x, y) =>
        c.set(0xffb63a).lerp(new Color(0xfff6cf), smooth(-0.3, 0.3, y)),
      [0, 0, 0],
      [0.26, 0.42, 0.26]
    );
    for (const z of [-1, 1]) {
      m.within([0, 0, z * 0.44], [0, z > 0 ? 0 : PI, 0], () => {
        m.add(hoop(0.4, 0.05, 18, 5), BRASS);
        for (const q of [0.3, 0.2])
          m.add(hoop(q, 0.035, 14, 4), 0xfff0b0, [0, 0, 0.03]);
        m.add(ball(10, 5), 0xfff2b8, [0, 0, 0.02], [0.13, 0.13, 0.08]);
      });
      bar(m, [z * 0.4, -0.5, 0], [z * 0.4, 0.5, 0], 0.05, 0.05, BRASS);
      m.add(ball(9, 6), CHROME, [z * 0.42, 0, 0], [0.05, 0.38, 0.32]);
    }
  });
  return {
    still: finish(s, { cell: 0.28 }),
    moving: finish(m, {
      cell: 0.14,
      grain: 0.03,
      shade: [0.72, 0.6, 0.42],
      drop: 2,
    }),
    at: [0, 4.98, 0],
    axis: "y",
    r: 2.4,
  };
}

function steps(): GoalModel {
  const s = new Sculpt();
  const basalt = mossy(pieces(0x77706c, 0x5b5552, 0x938878), 0x6f8a3c, 0.3, 1);
  // An old landing: broad stairs up out of the sea, worn in the middle.
  const n = 5;
  for (let i = 0; i < n; i += 1) {
    const [z, y] = [2.0 - i * 0.82, -0.55 + i * 0.42];
    const cut = 5;
    for (let k = 0; k < cut; k += 1)
      s.add(
        beam(0.86, 0.46 + (k % 2) * 0.02, 0.98, { worn: 0.1 }),
        basalt,
        [(k - 2) * 0.88, y - 0.05 * (1 - Math.abs(k - 2) / 2), z],
        1,
        [0, 0, 0.012 * (((k + i) % 3) - 1)]
      );
    s.add(slab(4.35, 2.4, 0.9), 0x5b5552, [0, y - 1.4, z]);
  }
  // Two pillars with ropes between, and a stone ring to tie a boat to.
  for (const x of [-1, 1]) {
    for (const z of [2.0, -1.4]) {
      const top = z > 0 ? 1.35 : 2.45;
      s.within([x * 2.5, -2.4, z], [0, 0, 0], () => {
        for (let i = 0; i < 4; i += 1)
          s.within([0, 0, 0], [0, (i * PI) / 2, 0], () =>
            s.add(
              stones(0.62, top + 2.4, {
                rows: 7,
                n: 1,
                seed: i + x + z,
                proud: 0.05,
              }),
              basalt,
              [0, 0, 0.3]
            )
          );
        s.add(slab(0.78, 0.16, 0.78), basalt, [0, top + 2.45, 0]);
        s.add(ball(8, 6), basalt, [0, top + 2.72, 0], 0.26);
      });
    }
    s.add(
      limb(
        [
          [x * 2.5, 2.3, -1.4],
          [x * 2.55, 1.35, 0.2],
          [x * 2.5, 1.25, 2.0],
        ],
        0.06,
        9,
        5
      ),
      0xd2b27a
    );
  }
  s.add(hoop(0.3, 0.07, 14, 5), 0x8a5a34, [0, 0.02, 2.55], 1, [-0.3, 0, 0]);
  // A slab at the top with a sun cut in it: this way to the light.
  s.within([0, 1.62, -1.85], [0.0, 0, 0], () => {
    s.add(beam(1.6, 1.5, 0.3, { worn: 0.18 }), basalt, [0, 0.5, 0]);
    s.add(hoop(0.3, 0.05, 16, 5), 0xe8b13a, [0, 0.55, 0.16]);
    for (let i = 0; i < 8; i += 1)
      s.add(
        slab(0.17, 0.06, 0.05),
        0xe8b13a,
        [
          Math.cos((i * PI) / 4) * 0.48,
          0.55 + Math.sin((i * PI) / 4) * 0.48,
          0.16,
        ],
        1,
        [0, 0, (i * PI) / 4]
      );
  });
  return standing(finish(s, { cell: 0.3, grain: 0.3 }), 2.6);
}

function rockpool(): GoalModel {
  const s = new Sculpt();
  const stone = mossy(
    (c, x, y, z) =>
      c
        .set(0xaa9e90)
        .lerp(new Color(0x7d7678), noise(x * 1.3, y * 2, z * 1.3))
        .lerp(
          new Color(0xbfa27a),
          0.4 * smooth(0.5, 0.8, noise(x * 0.6, y + 5, z * 0.6))
        ),
    0x7a9440,
    0.32,
    0.9
  );
  const roll = dice(11);
  const n = 15;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * PI * 2;
    const q = 0.62 + 0.42 * roll();
    const far = 3.35 + 0.35 * roll();
    s.add(
      rock(i + 3, 2, 10, 0.18),
      stone,
      [Math.sin(a) * far, 0.0 + 0.1 * roll(), Math.cos(a) * far],
      [q * 1.2, q * (0.8 + 0.5 * roll()), q],
      [0, a, 0]
    );
  }
  // What lives there: starfish, anemones, a crab, weed and mussels.
  const five = (
    x: number,
    y: number,
    z: number,
    hex: number,
    k: number,
    turn: At
  ) =>
    s.within([x, y, z], turn, () => {
      for (let i = 0; i < 5; i += 1)
        s.within([0, 0, 0], [0, (i * PI * 2) / 5, 0], () =>
          s.add(
            limb(
              [
                [0, 0.05, 0],
                [0.25 * k, 0.04, 0],
                [0.55 * k, 0, 0],
              ],
              [0.13 * k, 0.04 * k],
              4,
              6
            ),
            hex
          )
        );
      s.add(ball(7, 4), hex, [0, 0.05, 0], [0.16 * k, 0.1 * k, 0.16 * k]);
    });
  five(2.55, 0.62, 2.1, 0xe8632c, 1, [0.3, 0.4, -0.35]);
  five(-2.7, 0.72, 1.7, 0xc8364a, 0.8, [0.35, 0.9, 0.3]);
  for (const [x, z, hex, k] of [
    [-1.9, -2.55, 0xd9527a, 1],
    [-1.35, -2.75, 0xe8a03c, 0.75],
    [2.75, -1.35, 0x8a5fc0, 0.9],
  ]) {
    s.add(drum(0.2 * k, 0.16 * k, 0.4 * k, 9), hex, [x, 0.62, z]);
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * PI * 2;
      s.add(
        limb(
          [
            [x, 0.8, z],
            [
              x + Math.cos(a) * 0.2 * k,
              0.8 + 0.18 * k,
              z + Math.sin(a) * 0.2 * k,
            ],
            [
              x + Math.cos(a) * 0.36 * k,
              0.8 + 0.12 * k,
              z + Math.sin(a) * 0.36 * k,
            ],
          ],
          [0.05 * k, 0.03 * k],
          3,
          4
        ),
        new Color(hex).lerp(new Color(0xffffff), 0.35).getHex()
      );
    }
  }
  s.within([0.4, 0.78, 3.5], [0, 0.3, 0], () => {
    const shell = worn(0xd8482a, 0x8a2a1c, -0.2, 0.05, 0.6);
    s.add(ball(11, 7), shell, [0, 0.16, 0], [0.42, 0.18, 0.3]);
    for (const x of [-1, 1]) {
      for (let i = 0; i < 3; i += 1)
        s.add(
          limb(
            [
              [x * 0.3, 0.14, -0.12 + i * 0.12],
              [x * 0.55, 0.26, -0.18 + i * 0.17],
              [x * 0.7, -0.02, -0.22 + i * 0.2],
            ],
            [0.045, 0.02],
            4,
            4
          ),
          shell
        );
      s.add(
        limb(
          [
            [x * 0.3, 0.16, 0.2],
            [x * 0.5, 0.2, 0.38],
            [x * 0.36, 0.22, 0.52],
          ],
          [0.05, 0.08],
          4,
          5
        ),
        shell
      );
      s.add(
        ball(7, 5),
        shell,
        [x * 0.3, 0.24, 0.58],
        [0.1, 0.08, 0.15],
        [0, x * 0.5, 0]
      );
      bar(s, [x * 0.12, 0.28, 0.22], [x * 0.13, 0.42, 0.26], 0.03, 0.03, shell);
      s.add(ball(5, 4), 0x16110f, [x * 0.13, 0.44, 0.27], 0.05);
    }
  });
  for (let i = 0; i < 16; i += 1) {
    const a = 3.4 + (i % 8) * 0.075;
    s.add(
      ball(5, 3),
      0x2a3350,
      [
        Math.sin(a) * (3.0 + 0.1 * (i % 3)),
        0.5 + 0.12 * Math.floor(i / 8),
        Math.cos(a) * (3.0 + 0.1 * (i % 3)),
      ],
      [0.07, 0.14, 0.06],
      [0.4, a, i]
    );
  }
  return standing(finish(s, { cell: 0.26, grain: 0.32 }), 3);
}

export const GOALS: Record<Goal["drawn"], () => GoalModel> = {
  wheel,
  fountain,
  pond,
  field,
  oasis,
  moat,
  lamp,
  steps,
  rockpool,
};
