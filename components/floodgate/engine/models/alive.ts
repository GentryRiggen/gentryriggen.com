import type { BufferGeometry } from "three";
import {
  ball,
  dice,
  drum,
  hoop,
  limb,
  rope,
  Sculpt,
  type At,
} from "@/components/tides-out/engine/models/kit";
import type { Goal } from "@/lib/floodgate/types";
import {
  bar,
  BRASS,
  DARK_TIMBER,
  finish,
  lampGlass,
  pieces,
  sheet,
  TIMBER,
} from "./kit";

/**
 * What comes to a thirsty place once it is awake: it grows out of the ground,
 * or floats up on the water. In the same measure as the place it belongs to.
 */

const PI = Math.PI;
const FLAGS = [0xcf3f2a, 0xf0b63a, 0x2f7f9a, 0xf3ead2] as const;
const PETALS = [0xf4efe2, 0xf2b632, 0xd9527a, 0x7a55b8, 0xe8542c] as const;

export interface Alive {
  readonly g: BufferGeometry;
  /** It lies on the water, not on the ground. */
  readonly floats: boolean;
}
const grows = (s: Sculpt): Alive => ({
  g: finish(s, { cell: 0.24, grain: 0.1 }),
  floats: false,
});
const floating = (s: Sculpt): Alive => ({
  g: finish(s, { cell: 0.2, grain: 0.08, shade: [0.7, 0.72, 0.66] }),
  floats: true,
});

/** Little flags on a line that hangs from one place to another. */
function bunting(s: Sculpt, from: At, to: At, n: number, sag: number): void {
  const at = (u: number): At => [
    from[0] + (to[0] - from[0]) * u,
    from[1] + (to[1] - from[1]) * u - sag * 4 * u * (1 - u),
    from[2] + (to[2] - from[2]) * u,
  ];
  s.add(rope([at(0), at(0.25), at(0.5), at(0.75), at(1)], 0.025, 10), 0xe4d9bd);
  const turn = Math.atan2(-(to[2] - from[2]), to[0] - from[0]);
  for (let i = 0; i < n; i += 1) {
    const p = at((i + 0.5) / n);
    s.within(p, [0, turn, 0], () =>
      s.add(
        sheet(
          (u, v) => [(u - 0.5) * 0.36 * (1 - v), -0.44 * v, 0.04 * v],
          2,
          2,
          { thick: 0.02 }
        ),
        FLAGS[i % FLAGS.length]
      )
    );
  }
}

/** A clump of flowers: leaves below, heads of one colour above. */
function flowers(
  s: Sculpt,
  x: number,
  y: number,
  z: number,
  hex: number,
  size: number,
  seed: number
): void {
  const roll = dice(seed + 3);
  s.add(
    ball(7, 4),
    0x4f7d34,
    [x, y + 0.1 * size, z],
    [0.42 * size, 0.26 * size, 0.42 * size]
  );
  for (let i = 0; i < 7; i += 1) {
    const a = i * 2.4 + roll();
    const r = (0.1 + 0.3 * roll()) * size;
    const up = y + (0.34 + 0.2 * roll()) * size;
    const at: At = [x + Math.cos(a) * r, up, z + Math.sin(a) * r];
    s.add(ball(6, 3), hex, at, [0.13 * size, 0.065 * size, 0.13 * size]);
    s.add(ball(5, 3), 0xf4c93c, [at[0], up + 0.05 * size, at[2]], 0.045 * size);
  }
}

function lantern(s: Sculpt, at: At, size = 1): void {
  s.within(
    at,
    [0, 0, 0],
    () => {
      s.add(drum(0.17, 0.17, 0.05, 8), DARK_TIMBER, [0, 0, 0]);
      s.add(drum(0.13, 0.15, 0.34, 8), lampGlass(0xffc46a), [0, 0.19, 0]);
      s.add(drum(0.2, 0.05, 0.16, 8), DARK_TIMBER, [0, 0.44, 0]);
      s.add(hoop(0.06, 0.015, 8, 4), BRASS, [0, 0.56, 0]);
    },
    size
  );
}

/** Lily pads, a few with a flower open on them. */
function lilies(s: Sculpt, r: number, n: number, seed: number): void {
  const roll = dice(seed);
  for (let i = 0; i < n; i += 1) {
    const a = i * 2.39996 + roll() * 0.5;
    const far = r * (0.45 + 0.5 * roll());
    const q = 0.42 + 0.3 * roll();
    const [x, z] = [Math.cos(a) * far, Math.sin(a) * far];
    s.within([x, 0.03, z], [0, roll() * 6, 0], () => {
      s.add(
        sheet(
          (u, v) => {
            const t = 0.25 + u * (PI * 2 - 0.5);
            return [Math.cos(t) * q * v, 0.035 * v * v, Math.sin(t) * q * v];
          },
          12,
          2,
          { thick: 0.02 }
        ),
        pieces(0x5f8f3c, 0x7aa348)
      );
      if (i % 2) return;
      const hex = i % 4 ? 0xf6e9ea : 0xe88fb0;
      for (const [k, up, wide] of [
        [8, 0.06, 0.24],
        [6, 0.14, 0.15],
      ])
        for (let p = 0; p < k; p += 1) {
          const t = (p / k) * PI * 2 + up * 5;
          s.add(
            ball(5, 3),
            hex,
            [Math.cos(t) * wide * 0.6, 0.06 + up, Math.sin(t) * wide * 0.6],
            [wide * 0.62, 0.035, wide * 0.3],
            [0, -t, 0.65]
          );
        }
      s.add(ball(6, 4), 0xf4c030, [0, 0.16, 0], [0.07, 0.07, 0.07]);
    });
  }
}

function wheel(): Alive {
  const s = new Sculpt();
  // Flags from the mill's gable to two poles, boxes of flowers by its door.
  const [a, b]: [At, At] = [
    [0.9, 0, 3.6],
    [5.2, 0, 3.6],
  ];
  for (const p of [a, b]) {
    bar(s, [p[0], -0.8, p[2]], [p[0], 3.1, p[2]], 0.11, 0.11, TIMBER);
    s.add(ball(6, 5), BRASS, [p[0], 3.16, p[2]], 0.1);
  }
  bunting(s, [a[0], 3.0, a[2]], [b[0], 3.0, b[2]], 10, 0.42);
  bunting(s, [a[0], 3.0, a[2]], [3, 5.1, 1.5], 7, 0.3);
  bunting(s, [b[0], 3.0, b[2]], [3, 5.1, 1.5], 7, 0.3);
  flowers(s, 1.75, 0, 1.75, PETALS[4], 1, 1);
  flowers(s, 4.2, 0, 1.75, PETALS[1], 1, 2);
  flowers(s, 4.75, 0, 0.6, PETALS[2], 0.9, 3);
  flowers(s, 4.75, 0, -0.7, PETALS[0], 0.9, 4);
  lantern(s, [2.42, 1.62, 1.62], 0.9);
  return grows(s);
}

function fountain(): Alive {
  const s = new Sculpt();
  const n = 14;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * PI * 2;
    flowers(
      s,
      Math.sin(a) * 3.5,
      0,
      Math.cos(a) * 3.5,
      PETALS[i % PETALS.length],
      0.85,
      i
    );
  }
  const posts = [0, 1, 2, 3].map((i): At => {
    const a = PI / 4 + (i * PI) / 2;
    return [Math.sin(a) * 4.6, 0, Math.cos(a) * 4.6];
  });
  posts.forEach((p, i) => {
    bar(s, [p[0], -0.6, p[2]], [p[0], 3, p[2]], 0.12, 0.12, DARK_TIMBER);
    lantern(s, [p[0], 3.02, p[2]], 1.1);
    const q = posts[(i + 1) % 4];
    bunting(s, [p[0], 2.9, p[2]], [q[0], 2.9, q[2]], 9, 0.55);
  });
  return grows(s);
}

function pond(): Alive {
  const s = new Sculpt();
  lilies(s, 4.6, 17, 21);
  return floating(s);
}

function oasis(): Alive {
  const s = new Sculpt();
  lilies(s, 2.6, 9, 5);
  return floating(s);
}

function field(): Alive {
  const s = new Sculpt();
  const roll = dice(9);
  // Sunflowers in the furrows, taller than the scarecrow's hat.
  for (let i = 0; i < 5; i += 1)
    for (let k = 0; k < 8; k += 1) {
      if (i === 2 && (k === 3 || k === 4)) continue;
      const x = -3 + k * 0.86 + 0.2 * (roll() - 0.5);
      const z = -2.56 + i * 1.28;
      const h = 1.7 + 0.7 * roll();
      const lean = 0.2 * (roll() - 0.5);
      s.add(
        limb(
          [
            [x, 0, z],
            [x + lean * 0.3, h * 0.6, z],
            [x + lean, h, z + 0.12],
          ],
          [0.06, 0.04],
          3,
          4
        ),
        0x5f8a34
      );
      for (const t of [0.35, 0.62])
        s.add(
          ball(5, 3),
          0x5d9038,
          [x + (t < 0.5 ? 0.2 : -0.2), h * t, z],
          [0.24, 0.03, 0.12],
          [0, 0, t < 0.5 ? 0.5 : -0.5]
        );
      s.within(
        [x + lean, h, z + 0.14],
        [0.62, 0.5 * (roll() - 0.5), 0],
        () => {
          s.add(drum(0.32, 0.36, 0.04, 11), 0xf5b81f, [0, 0, 0]);
          s.add(ball(8, 4), 0x5a3416, [0, 0.03, 0], [0.18, 0.07, 0.18]);
        },
        1
      );
    }
  return grows(s);
}

function moat(): Alive {
  const s = new Sculpt();
  // Paper boats go round the castle.
  for (let i = 0; i < 5; i += 1) {
    const a = 0.6 + i * 1.23;
    const hull = i % 2 ? 0xf3efe6 : 0xf0c65a;
    s.within(
      [Math.sin(a) * 5.7, 0.05, Math.cos(a) * 5.7],
      [0, a + 1.57, 0],
      () => {
        for (const z of [-1, 1])
          s.add(
            sheet(
              (u, v) => [
                (u - 0.5) * (0.9 + 0.5 * v),
                0.36 * v,
                z * (0.02 + 0.24 * v) * Math.sin(u * PI),
              ],
              6,
              1,
              { thick: 0.03 }
            ),
            hull
          );
        s.add(
          sheet(
            (u, v) => [(u - 0.5) * 0.66 * (1 - v), 0.14 + 0.7 * v, 0],
            2,
            2,
            {
              thick: 0.03,
            }
          ),
          FLAGS[i % 3]
        );
      }
    );
  }
  return floating(s);
}

function lamp(): Alive {
  const s = new Sculpt();
  for (let i = 0; i < 4; i += 1) {
    const a = (i * PI) / 2 + 0.5;
    const foot: At = [Math.sin(a) * 1.75, 1.0, Math.cos(a) * 1.75];
    bunting(s, [Math.sin(a) * 0.85, 4.2, Math.cos(a) * 0.85], foot, 9, 0.25);
    lantern(s, [Math.sin(a + 0.78) * 1.6, 0.95, Math.cos(a + 0.78) * 1.6], 0.9);
  }
  return grows(s);
}

function steps(): Alive {
  const s = new Sculpt();
  for (const x of [-1, 1]) {
    lantern(s, [x * 2.5, 0.42, 2.0], 1.4);
    lantern(s, [x * 2.5, 1.5, -1.4], 1.4);
    bunting(s, [x * 2.5, 2.3, -1.4], [x * 2.5, 1.2, 2], 8, 0.2);
    flowers(s, x * 1.35, 1.6, -2.1, PETALS[x > 0 ? 2 : 1], 1, 8 + x);
  }
  bunting(s, [-2.5, 2.4, -1.4], [2.5, 2.4, -1.4], 11, 0.5);
  return grows(s);
}

function rockpool(): Alive {
  const s = new Sculpt();
  const roll = dice(31);
  // Anemones open all over the floor of it, and weed stands up.
  for (let i = 0; i < 13; i += 1) {
    const a = i * 2.39996;
    const far = 0.5 + 2.3 * Math.sqrt((i + 0.5) / 13);
    const [x, z] = [Math.cos(a) * far, Math.sin(a) * far];
    const hex = [0xe8557f, 0xf09a38, 0x8d63c8, 0x4fb39a][i % 4];
    if (i % 3 === 2) {
      for (let k = 0; k < 4; k += 1) {
        const t = k * 1.6 + roll();
        s.add(
          limb(
            [
              [x, 0, z],
              [x + 0.12 * Math.cos(t), 0.5, z + 0.12 * Math.sin(t)],
              [
                x + 0.34 * Math.cos(t),
                0.95 + 0.4 * roll(),
                z + 0.3 * Math.sin(t),
              ],
            ],
            [0.07, 0.015],
            4,
            4
          ),
          pieces(0x5f8f3a, 0x8a6a2c)
        );
      }
      continue;
    }
    const q = 0.8 + 0.5 * roll();
    s.add(drum(0.16 * q, 0.13 * q, 0.34 * q, 8), hex, [x, 0.15 * q, z]);
    for (let k = 0; k < 10; k += 1) {
      const t = (k / 10) * PI * 2;
      s.add(
        limb(
          [
            [x, 0.3 * q, z],
            [x + Math.cos(t) * 0.2 * q, 0.5 * q, z + Math.sin(t) * 0.2 * q],
            [x + Math.cos(t) * 0.36 * q, 0.4 * q, z + Math.sin(t) * 0.36 * q],
          ],
          [0.045 * q, 0.02 * q],
          3,
          3
        ),
        i % 2 ? 0xf9d9c8 : 0xf5c4d4
      );
    }
  }
  return grows(s);
}

export const ALIVE: Record<Goal["drawn"], () => Alive> = {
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
