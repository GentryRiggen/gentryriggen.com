import { ConeGeometry } from "three";
import { RIDGE } from "@/lib/tides-out/lands/goat/place";
import { TURN } from "@/lib/tides-out/math";
import {
  ball,
  beam,
  blob,
  crisp,
  drum,
  hoop,
  lathe,
  limb,
  metal,
  rock,
  GOLD,
  type At,
  type Sculpt,
  type Tint,
} from "../../models/kit";
import { fun, rounded, slab as flat, soft } from "../../toys/bits";
import { plainGnome, weld } from "../gear";
import type { LandModel } from "../types";
import { snowy } from "./animals";

/** What people have put on Goat Mountain. */

const SNOW = 0xf6faff;
const WOOD = 0x9a5a2c;
const DARK = 0x6a3a1c;
const BARK = 0x5a3b28;
const RED = 0xd8331f;
const STONE = 0x8b93a1;
const STEEL = metal(0x8c98a6, 0.3);

/** Logs along x, on top of each other. */
const logs = (s: Sculpt, long: number, wide: number, y: number, n: number) => {
  const r = 0.62;
  for (let i = 0; i < n; i += 1) {
    const h = y + r + i * r * 1.8;
    for (const z of [-1, 1])
      s.add(
        drum(r, r, long + 1.6, 7).rotateZ(Math.PI / 2),
        i % 2 ? WOOD : 0xa9683a,
        [0, h, (z * wide) / 2]
      );
    for (const x of [-1, 1])
      s.add(
        drum(r, r, wide + 1.6, 7).rotateX(Math.PI / 2),
        i % 2 ? 0xa9683a : WOOD,
        [(x * long) / 2, h + r * 0.9, 0]
      );
  }
  s.add(soft(long, n * r * 1.8 + 1, wide, 0.2), DARK, [
    0,
    y + (n * r * 1.8 + 1) / 2,
    0,
  ]);
};
const pane = (
  s: Sculpt,
  glow: Sculpt,
  at: At,
  yaw: number,
  paint: number
): void => {
  s.within(at, [0, yaw, 0], () => {
    s.add(soft(0.3, 2.5, 2.3, 0.1), 0xfff3dc);
    s.add(soft(0.34, 1.9, 0.14, 0.04), 0xfff3dc, [0.12, 0, 0]);
    for (const z of [-1, 1])
      s.add(soft(0.26, 2.5, 1.0, 0.1), paint, [0.08, 0, z * 1.75]);
    s.add(soft(0.8, 0.4, 2.7, 0.12), SNOW, [0.35, -1.35, 0]);
  });
  glow.within(at, [0, yaw, 0], () =>
    glow.add(soft(0.2, 1.9, 1.75, 0.05), 0xffb648, [0.12, 0, 0])
  );
};

/** Wood, a balcony, and a great deal of snow. The ridge runs along x. */
const house = (s: Sculpt, glow: Sculpt) => {
  s.add(soft(14.4, 2.4, 11.4, 0.4), snowy(STONE, 0.8), [0, 1, 0]);
  logs(s, 12.4, 9.4, 2.1, 5);
  // The gable ends.
  for (const x of [-1, 1])
    s.add(
      flat(
        [
          [-5, 0],
          [5, 0],
          [0, 4.9],
        ],
        0.8,
        0.12
      ),
      WOOD,
      [x * 6.2, 8.2, 0]
    );
  // The roof: boards, and what fell on them.
  const lean = Math.atan2(5.2, 7.6);
  for (const z of [-1, 1])
    s.within([0, 13.3, 0], [z * lean, 0, 0], () => {
      s.add(soft(17, 0.5, 9.6, 0.15), DARK, [0, -0.45, z * 4.5]);
      s.add(soft(17.6, 1.5, 9.8, 0.6), SNOW, [0, 0.42, z * 4.55]);
    });
  s.add(drum(0.95, 0.95, 17.5, 10).rotateZ(Math.PI / 2), SNOW, [
    0,
    RIDGE - 0.98,
    0,
  ]);
  // The balcony, with flowers that have not noticed.
  s.add(soft(2.8, 0.45, 9.4, 0.12), DARK, [7.6, 5.6, 0]);
  s.add(beam(0.4, 0.4, 9.4), WOOD, [8.8, 7.5, 0]);
  for (let i = -4; i <= 4; i += 1)
    s.add(soft(0.3, 1.8, 0.62, 0.1), i % 2 ? RED : 0xfff3dc, [8.8, 6.6, i]);
  pane(s, glow, [6.95, 7.6, -2.3], 0, 0x2f7d4f);
  pane(s, glow, [6.95, 7.6, 2.3], 0, 0x2f7d4f);
  s.add(soft(0.5, 3.6, 2.2, 0.15), RED, [6.9, 3.2, 0]);
  s.add(ball(6, 5), GOLD, [7.25, 3.1, 0.7], 0.16);
  for (const z of [-1, 1])
    for (const x of [-3, 3])
      pane(s, glow, [x, 5.4, z * 5.35], (-z * Math.PI) / 2, 0x2f7d4f);
  // Its chimney.
  s.add(soft(1.9, 5, 1.9, 0.2), snowy(0x9d8f86), [-4.2, 13.4, 3]);
  s.add(soft(2.4, 0.8, 2.4, 0.25), SNOW, [-4.2, 16, 3]);
  // Logs, for later.
  for (const [y, z] of [
    [0.7, -6.6],
    [0.7, -7.8],
    [1.7, -7.2],
  ])
    s.add(drum(0.6, 0.6, 5, 8).rotateZ(Math.PI / 2), 0xb98550, [-2.5, y, z]);
};
export const chalet = fun(house, { cell: 0.7, grain: 0.06 });
/** The same, so that the top of its chimney is where hooves go. */
export const flue = fun(
  (s, glow) => {
    s.within([7, -25, 6], [0, 0.9, 0], () =>
      glow.within([7, -25, 6], [0, 0.9, 0], () => house(s, glow))
    );
    // A bigger chimney than it needs.
    s.add(drum(4.4, 4.0, 13, 14), snowy(0x9d8f86, 0.9), [0, -7.4, 0]);
    for (let i = 0; i < 3; i += 1)
      s.add(hoop(4.25, 0.3, 18, 5).rotateX(Math.PI / 2), 0x7b6e67, [
        0,
        -11 + i * 3.4,
        0,
      ]);
    s.add(drum(5.4, 5.2, 1.4, 16), SNOW, [0, -0.75, 0]);
    s.add(drum(3.4, 3.4, 0.1, 14), 0x1b1719, [0, 0, 0]);
    pillar(s, 11, -23, 60, 5);
  },
  { cell: 0.8, grain: 0.06 },
  true
);

/** A pinnacle of rock from `y` down, about `r` across at the top. */
export function pillar(
  s: Sculpt,
  r: number,
  y: number,
  deep: number,
  seed: number
): void {
  s.add(
    rock(seed, 4, 16, 0.2),
    snowy(0x5f6b7e, 0.55),
    [0, y - deep * 0.5, 0],
    [r * 1.35, deep * 0.62, r * 1.25]
  );
  s.add(
    rock(seed + 2, 3),
    snowy(0x6b778b, 0.5),
    [r * 0.9, y - deep * 0.55, 2],
    [r * 0.8, deep * 0.4, r * 0.8]
  );
  s.add(blob(seed, 2, 0.3), SNOW, [0, y - 0.6, 0], [r * 0.95, 1.7, r * 0.95]);
}

export const church = fun(
  (s, glow) => {
    s.add(soft(13, 8.4, 8.4, 0.3), 0xfff6e6, [-4, 4.2, 0]);
    for (const z of [-1, 1])
      s.within([-4, 12.4, 0], [z * 0.86, 0, 0], () =>
        s.add(soft(14, 1.2, 7, 0.5), SNOW, [0, 0, z * 3.1])
      );
    for (const x of [-10.2, 2])
      s.add(
        flat(
          [
            [-4.2, 0],
            [4.2, 0],
            [0, 4.4],
          ],
          0.6
        ),
        0xfff6e6,
        [x, 8.2, 0]
      );
    s.add(soft(6.2, 17, 6.2, 0.3), 0xfff6e6, [5, 8.5, 0]);
    // The bell, and holes to hear it through.
    for (let i = 0; i < 4; i += 1)
      s.within([5, 14.4, 0], [0, (i * Math.PI) / 2, 0], () =>
        s.add(flat(rounded(2.4, 3.2, 1.1), 0.2, 0.04), 0x3b2f33, [3.1, 0, 0])
      );
    s.add(ball(10, 7), GOLD, [8.1, 14, 0], [0.7, 0.9, 0.9]);
    s.add(soft(7.2, 0.9, 7.2, 0.3), SNOW, [5, 17.3, 0]);
    s.add(
      crisp(new ConeGeometry(4.3, 13.4, 4, 5)).rotateY(Math.PI / 4),
      (c, _x, y) => c.set(y > -3.5 && y < 6 ? 0x2f7d6a : SNOW),
      [5, 24.2, 0]
    );
    s.add(drum(0.16, 0.2, 2.2, 6), GOLD, [5, 31.4, 0]);
    s.add(ball(10, 8), GOLD, [5, 32.6, 0], 0.72);
    s.add(soft(0.6, 4.6, 2.8, 0.3), 0x7a4526, [8.2, 2.4, 0]);
    s.add(soft(1.6, 0.5, 3.6, 0.2), SNOW, [8.6, 5, 0]);
    for (const x of [-7.4, -4, -0.6])
      for (const z of [-1, 1]) {
        s.add(soft(1.7, 3.6, 0.3, 0.1), 0xcdb98f, [x, 4.6, z * 4.2]);
        glow.add(soft(1.1, 2.9, 0.3, 0.1), 0x6fb8ff, [x, 4.6, z * 4.24]);
      }
  },
  { cell: 0.8, grain: 0.05 }
);

/** One long board, pointing. */
const arrow = (s: Sculpt, y: number, yaw: number, paint: number) =>
  s.within([0, y, 0], [0, yaw, 0], () => {
    s.add(
      flat(
        [
          [-3.4, -0.75],
          [3, -0.75],
          [4.2, 0],
          [3, 0.75],
          [-3.4, 0.75],
        ],
        0.4,
        0.1
      ),
      paint,
      [0.5, 0, 0]
    );
    s.add(soft(0.6, 0.34, 6.2, 0.14), SNOW, [0.5, 0.86, 0.2]);
  });
export const signpost = fun((s) => {
  s.add(drum(0.5, 0.42, 9, 8), BARK, [0, 4.5, 0]);
  arrow(s, 7.6, 0.3, 0xf2b11e);
  arrow(s, 5.9, 2.7, 0x2b7fb8);
  arrow(s, 4.2, -0.9, RED);
  s.add(soft(1.7, 0.4, 1.7, 0.15), DARK, [0, 9.1, 0]);
  s.add(blob(3, 2), SNOW, [0, 0.1, 0], [1.6, 0.7, 1.6]);
});

export const pole = fun((s) => {
  s.add(
    crisp(drum(0.3, 0.26, 5.6, 7, 4)),
    (c, _x, y) => c.set(y > 1.5 ? 0xf2571a : y > 0 ? 0xfff6e6 : 0x20242c),
    [0, 2.8, 0]
  );
  s.add(blob(4, 1), SNOW, [0, 0.1, 0], [0.9, 0.5, 0.9]);
});

const WHEEL = 13;
export const liftend = fun(
  (s) => {
    s.add(soft(6.5, 1.2, 6.5, 0.3), snowy(STONE, 0.8), [0, 0.4, 0]);
    s.add(drum(1.15, 0.8, WHEEL - 1, 10), 0x2b7fb8, [0, WHEEL / 2, 0]);
    s.add(soft(3.4, 1.4, 2.4, 0.3), 0xf2b11e, [0, WHEEL - 1, 0]);
    s.add(hoop(4, 0.34, 26, 6).rotateX(Math.PI / 2), STEEL, [0, WHEEL, 0]);
    for (let i = 0; i < 4; i += 1)
      s.add(beam(8, 0.3, 0.3), STEEL, [0, WHEEL, 0], 1, [
        0,
        (i / 4) * Math.PI,
        0,
      ]);
    s.add(ball(12, 6), SNOW, [0, WHEEL + 0.3, 0], [1.7, 0.8, 1.7]);
  },
  { cell: 0.6 }
);
/** Hung from its cable, facing the way it goes. */
export const chair = fun(
  (s) => {
    s.add(
      limb(
        [
          [0, 0.3, 0],
          [-1.4, -1.6, 0],
          [-1.4, -4.6, 0],
        ],
        0.17,
        8,
        6
      ),
      STEEL
    );
    s.add(soft(0.9, 0.5, 0.7, 0.1), 0x20242c, [0, 0.2, 0]);
    s.add(soft(2.6, 0.4, 5.6, 0.16), 0xf2b11e, [0.1, -6.7, 0]);
    s.within([-1.25, -5.3, 0], [0, 0, 0.12], () =>
      s.add(soft(0.4, 2.6, 5.6, 0.16), 0xf2b11e)
    );
    s.add(
      limb(
        [
          [-1.2, -4.6, -2.9],
          [1.7, -4.9, -2.9],
          [1.7, -4.9, 2.9],
          [-1.2, -4.6, 2.9],
        ],
        0.13,
        16,
        5
      ),
      STEEL
    );
    s.add(soft(1.6, 0.3, 4.4, 0.14), SNOW, [-0.6, -4.05, 0], [0.2, 1, 1]);
  },
  {},
  true
);

/** Somebody very big has lost these. Knitted: they bounce. */
export const bobblehat = fun(
  (s) => {
    const wool: Tint = (c, x, y, z) => {
      const a = (Math.atan2(z, x) / TURN) * 26;
      const v = Math.abs(((y * 1.6 + Math.abs((a % 1) - 0.5)) % 1) - 0.5);
      const row = Math.floor((y + 4) / 1.5) % 3;
      c.set(row === 0 ? RED : row === 1 ? 0xfff3dc : 0x1f5fa8);
      c.multiplyScalar(0.82 + 0.4 * v);
    };
    s.add(
      crisp(
        lathe(
          [
            [0, -0.3],
            [7.2, -0.3],
            [7.1, 1.6],
            [6.6, 3],
            [5.4, 4.3],
            [3.4, 5.2],
            [0, 5.5],
          ],
          34,
          1.2
        )
      ),
      wool
    );
    s.add(hoop(7.1, 1.05, 34, 8).rotateX(Math.PI / 2), 0xfff3dc, [0, 0.9, 0]);
    s.add(blob(2, 3, 0.25, 0.3), 0xf2b11e, [0, 6.6, 0], 1.9);
  },
  { cell: 0.6, grain: 0.12 }
);

/** Tiers of branches with snow on: `n` of them. */
const tree = (high: number, wide: number, n: number, much: number) =>
  fun(
    (s) => {
      s.add(drum(0.62, 0.5, 3, 7), BARK, [0, 1.2, 0]);
      for (let i = 0; i < n; i += 1) {
        const u = i / n;
        const r = wide * (1 - u * 0.78);
        const h = (high / n) * 1.75;
        const y = 1.7 + (high - 1.7) * u + h * 0.42;
        const N = 11;
        const cone = new ConeGeometry(r, h, N, 1);
        // Branches: every other point sticks out and droops.
        const at = cone.getAttribute("position");
        for (let k = 0; k < at.count; k += 1) {
          if (at.getY(k) > 0) continue;
          const a = Math.atan2(at.getZ(k), at.getX(k));
          const j = Math.round((a / TURN) * N + N) % N;
          const out = j % 2 ? 1.12 : 0.84;
          at.setXYZ(
            k,
            at.getX(k) * out,
            at.getY(k) - (j % 2 ? 0.55 : 0),
            at.getZ(k) * out
          );
        }
        cone.computeVertexNormals();
        s.add(cone, i % 2 ? 0x1f5a41 : 0x1a4d3a, [0, y, 0], 1, [0, i * 1.1, 0]);
        s.add(
          new ConeGeometry(r * (0.5 + 0.28 * much), h * (0.55 + 0.2 * much), 9),
          SNOW,
          [0.1, y + h * (0.27 - 0.05 * much), 0.05],
          1,
          [0, i, 0]
        );
      }
    },
    { cell: 0.8, grain: 0.1 }
  );
export const pine = tree(14.5, 4.6, 4, 0.35);
export const pine2 = tree(17.5, 4.1, 5, 1);

/** A gnome who lives here: scarf, mittens, skis. */
export const villager = (): LandModel => {
  const { body } = plainGnome();
  const warm = fun(
    (s) => {
      s.add(hoop(1.3, 0.4, 16, 6).rotateX(Math.PI / 2), 0xf2b11e, [0, 2.45, 0]);
      s.within([1.35, 1.7, 0.5], [0, 0, 0.1], () =>
        s.add(soft(0.3, 1.5, 0.7, 0.1), 0xf2b11e)
      );
      for (const z of [-0.75, 0.75])
        s.add(
          limb(
            [
              [-3, 0.2, z],
              [2.6, 0.2, z],
              [3.5, 0.75, z],
            ],
            0.24,
            10,
            5
          ),
          0x1f9d94
        );
    },
    { grain: 0.04 },
    true
  )().body;
  return { body: weld([body.translate(0, 0.25, 0), warm]) };
};
