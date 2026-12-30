import { Color, Vector3 } from "three";
import { FOOTPRINTS, TEMPLE_COLUMNS } from "@/lib/tides-out/landmarks";
import {
  arch,
  ball,
  beam,
  bend,
  blob,
  block,
  crease,
  dice,
  drum,
  fade,
  fbm,
  hoop,
  IRON,
  lathe,
  limb,
  metal,
  mossy,
  noise,
  patchy,
  ridge,
  rock,
  rope,
  ROPE,
  SAND,
  Sculpt,
  sheet,
  smooth,
  strap,
  type At,
  type Model,
  type Tint,
} from "./kit";
import { STONES } from "./home";
import { blade, star } from "./props";

/** Coral Bay: a drowned temple, a reef to drive under and over, a galleon. */

// ----------------------------------------------------------------- growing

const CORALS = [0xe2562a, 0xd83a6e, 0xf0a030, 0x8c4fc0, 0x1fa39a, 0xf2c79a];

/** A stand of coral at `at`, about `size` across, one of four kinds. */
export function coral(
  s: Sculpt,
  at: At,
  up: Vector3,
  size: number,
  roll: () => number
): void {
  const paint = CORALS[Math.floor(roll() * CORALS.length)];
  const pale = new Color(paint).lerp(new Color(0xfff0dc), 0.45).getHex();
  const kind = Math.floor(roll() * 4);
  const spin = roll() * 6;
  if (kind === 0) {
    // Plates, one over another.
    for (let i = 0; i < 3; i += 1) {
      const r = (0.62 - i * 0.13) * size;
      s.stand(
        bend(
          lathe(
            [
              [0.1, -0.5],
              [0.16, -0.12],
              [0.8, -0.05],
              [1, 0.03],
              [0.85, 0.07],
              [0, 0],
            ],
            10,
            1
          ),
          (v) => {
            const k = 1 + 0.24 * (noise(v.x * 2.3 + i, spin, v.z * 2.3) - 0.5);
            v.x *= k;
            v.z *= k;
          }
        ),
        (c, x, _y, z) =>
          c
            .set(paint)
            .lerp(new Color(pale), smooth(0.55, 1, Math.hypot(x, z) / r)),
        [
          at[0] + up.x * size * (0.22 + 0.24 * i) + (roll() - 0.5) * 0.4 * size,
          at[1] + up.y * size * (0.22 + 0.24 * i),
          at[2] + up.z * size * (0.22 + 0.24 * i) + (roll() - 0.5) * 0.4 * size,
        ],
        new Vector3(up.x * 0.35, 1, up.z * 0.35).normalize(),
        [r, r * 1.1, r],
        spin
      );
    }
  } else if (kind === 1) {
    // Antlers.
    for (let i = 0; i < 9; i += 1) {
      const a = i * 2.4 + spin;
      const lean = 0.16 + 0.07 * i;
      const d = new Vector3(Math.cos(a) * lean, 1, Math.sin(a) * lean)
        .add(up)
        .normalize();
      const long = size * (0.5 + 0.4 * roll());
      s.stand(
        drum(0.09 * size, 0.035 * size, long, 5).translate(0, long / 2, 0),
        fade(-long * 0.1, paint, long, pale),
        at,
        d
      );
    }
  } else if (kind === 2) {
    s.stand(
      blob(Math.floor(roll() * 20), 2, 0.3, 0.5),
      patchy(paint, pale, 0.28 * size, 0.2),
      at,
      up,
      [0.5 * size, 0.38 * size, 0.5 * size],
      spin
    );
  } else {
    // Pipes.
    for (let i = 0; i < 5; i += 1) {
      const a = i * 1.26 + spin;
      const long = size * (0.45 + 0.5 * roll());
      const w = 0.11 * size;
      const d = new Vector3(Math.cos(a) * 0.18, 1, Math.sin(a) * 0.18)
        .add(up)
        .normalize();
      s.stand(
        lathe(
          [
            [w * 0.7, -0.1 * size],
            [w, long * 0.9],
            [w * 1.15, long],
            [w * 0.7, long],
            [0, long * 0.8],
          ],
          7,
          1
        ),
        (c, x, y, z) =>
          c
            .set(paint)
            .lerp(new Color(pale), 0.7 * smooth(0.3, 1, y / long))
            .multiplyScalar(Math.hypot(x, z) < w * 0.5 ? 0.25 : 1),
        [at[0] + Math.cos(a) * w * 1.7, at[1], at[2] + Math.sin(a) * w * 1.7],
        d
      );
    }
  }
}

const LIMESTONE = mossy(
  patchy(0xa58a68, 0xc9ad82, 3.4, 0.3),
  0x9a4a5c,
  0.42,
  5
);
const MARBLE = mossy(patchy(0xcdbf9f, 0xe6dabd, 2.6, 0.3), 0x7f8a48, 0.36, 2.8);

// ------------------------------------------------------------------ temple

/** A fluted drum of a column, 1 high about its middle. */
const fluted = (r: number, h: number) =>
  crease(
    bend(drum(r, r, h, 22, 1, true), (v) => {
      const i = Math.round((Math.atan2(v.z, v.x) / Math.PI) * 11);
      if (Math.hypot(v.x, v.z) > r * 0.5 && i % 2) {
        v.x *= 0.88;
        v.z *= 0.88;
      }
    }),
    0.5
  );

export function temple(): Model {
  const s = new Sculpt();
  const roll = dice(31);
  // The floor, worn level with the sand, a stone missing here and there.
  for (let i = 0; i < 9; i += 1)
    for (let j = 0; j < 5; j += 1) {
      if (noise(i * 1.7, j * 1.3, 3) > 0.72) continue;
      s.add(
        beam(5.5, 1, 5.5, { worn: 0.18 }),
        STONES[Math.floor(roll() * 5)],
        [(i - 4) * 5.7, -0.34 + 0.12 * roll(), (j - 2) * 5.7],
        1,
        [0.02 * (roll() - 0.5), 0, 0.02 * (roll() - 0.5)]
      );
    }
  for (const [i, c] of TEMPLE_COLUMNS.entries()) {
    const isWhole = c.h > 14;
    s.within([c.x, 0, c.z], [0, i, 0], () => {
      s.add(block(4.3, 1, 4.3), MARBLE, [0, 0.3, 0], 1, [0, -i, 0]);
      s.add(hoop(1.75, 0.35, 18, 6), MARBLE, [0, 0.95, 0], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
      const top = isWhole ? 13.1 : c.h;
      const n = Math.max(1, Math.round((top - 1) / 4.1));
      for (let k = 0; k < n; k += 1) {
        const h = (top - 1) / n;
        s.add(
          fluted(1.78 - 0.05 * k, h - 0.06),
          MARBLE,
          [0.12 * (roll() - 0.5), 1 + h * (k + 0.5), 0.12 * (roll() - 0.5)],
          1,
          [0, roll(), k === n - 1 && !isWhole ? 0.12 : 0]
        );
      }
      if (isWhole) {
        s.add(
          lathe(
            [
              [1.45, 13],
              [1.6, 13.4],
              [2.3, 14],
              [2.3, 14.2],
              [0, 14.2],
            ],
            18
          ),
          MARBLE
        );
        s.add(block(4.9, 0.9, 4.9), MARBLE, [0, 14.6, 0], 1, [0, -i, 0]);
      } else s.add(rock(i, 2, 8), MARBLE, [0, top, 0], [1.6, 0.7, 1.6]);
    });
  }
  // What the columns still carry.
  const lintel = (x0: number, x1: number, z: number) =>
    s.add(beam(x1 - x0, 2.4, 3.6, { seg: 4, worn: 0.07 }), MARBLE, [
      (x0 + x1) / 2,
      16.2,
      z,
    ]);
  lintel(-24, -8.8, -11.6);
  lintel(-8.6, 2.4, -11.6);
  s.add(beam(3.8, 2.4, 27, { worn: 0.07 }), MARBLE, [22, 16.2, 0]);
  s.add(beam(5, 0.7, 28.4, { worn: 0.2 }), MARBLE, [22, 17.7, 0]);
  // The gable, with a sun on it that has a face like a crab.
  s.add(
    crease(
      bend(block(2.4, 7.4, 27, 0.02), (v) => {
        if (v.y > 0) v.z *= 0.02;
      }),
      0.3
    ),
    MARBLE,
    [21.8, 21.6, 0]
  );
  for (const side of [-1, 1])
    s.strut(
      [22.4, 18.2, side * 14.2],
      [22.4, 26, side * 0.1],
      0.9,
      4.4,
      MARBLE,
      { worn: 0.2 }
    );
  s.within([23.1, 20.6, 0], [0, 0, -Math.PI / 2], () => {
    s.add(
      lathe(
        [
          [2.05, -0.2],
          [2, 0.3],
          [1.6, 0.5],
          [0, 0.7],
        ],
        20
      ),
      metal(0xc88a24, 0.3)
    );
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      s.add(
        drum(0.36, 0.05, 1.3, 4),
        metal(0xc88a24, 0.3),
        [Math.cos(a) * 2.5, 0, Math.sin(a) * 2.5],
        1,
        [0, -a, -Math.PI / 2]
      );
    }
    for (const z of [-0.65, 0.65])
      s.add(ball(8, 6), 0x3a2a14, [-0.4, 0.55, z], [0.24, 0.16, 0.34]);
    s.add(hoop(0.75, 0.14, 12, 5, 2.4), 0x3a2a14, [0.28, 0.52, 0], 1, [
      Math.PI / 2,
      0,
      -1.2,
    ]);
  });
  // Fallen stones outside.
  s.add(
    beam(11, 2.4, 3.4, { seg: 3, worn: 0.07 }),
    MARBLE,
    [-6, 1.6, 18.5],
    1,
    [0.2, 0.25, 0.14]
  );
  for (const [x, z, t] of [
    [8, 18, 0.4],
    [12.5, 19.2, 1.2],
    [-17, 17.5, -0.5],
    [-18, -18.5, 0.8],
  ])
    s.add(fluted(1.78, 3.1), MARBLE, [x, 1.4, z], 1, [Math.PI / 2, t, 0.1]);

  // The king of the sea's head, up to his beard in sand and not amused.
  const before = s.triangles;
  s.within([6, 0, -23.4], [0, 0.45, -0.24], () => {
    const face = MARBLE;
    s.add(
      crease(
        bend(ball(22, 16), (v) => {
          // Forehead, eye hollows, cheeks.
          const [x, y, z] = [v.x, v.y, v.z];
          const front = smooth(0.2, 0.8, x);
          const eyeAt = Math.exp(
            -(((Math.abs(z) - 0.36) / 0.2) ** 2) - ((y - 0.12) / 0.13) ** 2
          );
          v.x =
            x * (1 - 0.15 * front * eyeAt) +
            0.05 * front * Math.exp(-(((y - 0.34) / 0.1) ** 2));
          v.z = z * (0.86 - 0.1 * smooth(0, -1, y));
        }),
        0.9
      ),
      face,
      [0, 4.1, 0],
      [3.7, 5, 3.7]
    );
    s.add(
      crease(
        bend(block(1.5, 2.7, 1.25, 0.25), (v) => {
          if (v.y > 0) {
            v.z *= 0.6;
            v.x -= 0.55;
          }
        }),
        0.4
      ),
      face,
      [3.75, 4.2, 0]
    );
    for (const z of [-1.25, 1.25]) {
      s.add(ball(12, 8), 0xe9dfc6, [2.75, 4.75, z], [0.62, 0.42, 0.62]);
      s.add(
        limb(
          [
            [3.1, 5.35, z * 0.3],
            [3.35, 5.75, z],
            [2.5, 5.5, z * 1.9],
          ],
          0.36,
          6,
          6
        ),
        face
      );
      s.add(
        limb(
          [
            [3.6, 2.85, 0],
            [3.5, 2.75, z],
            [2.5, 1.8, z * 1.8],
            [2.1, 0.4, z * 1.7],
          ],
          [0.45, 0.3],
          8,
          6
        ),
        face
      );
      s.add(hoop(0.75, 0.3, 10, 6), face, [-0.3, 4.4, z * 2.75], [0.8, 1.2, 1]);
    }
    s.add(beam(0.4, 0.3, 1.5), 0x8a7c60, [3.35, 2.2, 0]);
    for (let i = 0; i < 9; i += 1) {
      const z = (i - 4) * 0.62;
      const x = 3.3 - 0.13 * (i - 4) ** 2;
      s.add(
        limb(
          [
            [x - 0.3, 2 - 0.05 * Math.abs(i - 4), z],
            [x + 0.5, 1, z * 1.15 + 0.2],
            [x + 0.2, 0.1, z * 1.2 - 0.2],
            [x + 0.7, -0.9, z * 1.3],
          ],
          [0.5, 0.36],
          5,
          6
        ),
        face
      );
    }
    // A crown of shells and spikes, half of them gone.
    s.add(hoop(3.05, 0.42, 24, 6), face, [-0.25, 7, 0], 1, [
      Math.PI / 2 - 0.0,
      0.12,
      0,
    ]);
    for (let i = 0; i < 9; i += 1) {
      if (i === 2 || i === 6) continue;
      const a = (i / 9) * Math.PI * 2;
      s.add(
        crease(drum(0.55, 0.08, i % 2 ? 2.4 : 1.7, 4), 0.3),
        face,
        [Math.cos(a) * 3.1 - 0.25, 8, Math.sin(a) * 3.1],
        1,
        [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]
      );
    }
  });
  s.weed(7, 4, 6, 4.4, before);

  s.barnacles(60, 12, 4.5, 0.65, 0);
  s.weed(16, 8, 13, 5.5, 0, undefined, (p) => p.x > 19 && Math.abs(p.z) < 10);
  s.scatter(
    11,
    5,
    (p, up) =>
      p.y < 7 &&
      p.y > 0.4 &&
      up.y > -0.1 &&
      Math.abs(p.z) > 9.5 &&
      Math.abs(p.z) < 22,
    (p, up, r) => coral(s, p, up, 1.7 + 1.5 * r(), r),
    0
  );
  s.sand(SAND.coral, [
    [-22, 12, 5, 4, 1.2],
    [-11, -13.5, 5, 3.4, 1],
    [11, -13, 5, 4, 1.3],
    [11, 13.6, 6, 3.4, 1.1],
    [-6, 19, 7, 4, 1.4],
    [8.5, -21, 6.5, 5, 1.9],
  ]);
  return { body: s.done({ cell: 0.85, damp: 1.6 }) };
}

// ---------------------------------------------------------------- the reef

export function archreef(): Model {
  const s = new Sculpt();
  const [up, deck] = FOOTPRINTS.archreef.ramps;
  // The way under it is along x: 20 wide, 12 high in the middle.
  const road = (z: number) => {
    const k = Math.min(1, (z + 36) / 36);
    return up.high * (0.55 * k * k + 0.45 * k);
  };
  s.add(
    bend(
      arch({
        half: 10.3,
        high: 12.4,
        outHalf: 17.6,
        outHigh: deck.base!,
        deep: 7.6,
        round: 0.62,
        outRound: 0.2,
        nu: 26,
        nv: 26,
        lump: (x, y, z) => 3.4 * fbm(x * 0.2 + 4, y * 0.23, z * 0.2) - 0.6,
      }),
      (v) => {
        v.y = Math.min(v.y, road(v.z + 11.3) - 0.03);
      }
    ),
    LIMESTONE,
    [0, 0, 11.3]
  );
  s.within([up.x, 0, up.z], [0, -up.yaw, 0], () => {
    s.add(
      ridge(up, { seed: 4, flare: 0.3, rough: 1.8, nu: 26, nv: 18 }),
      LIMESTONE
    );
    // Sand up the middle of it, to say where to drive.
    s.add(
      sheet(
        (u, v) => {
          const k = u * 1.0;
          const w = (0.5 - v) * (8.5 + 1.8 * Math.sin(u * 17));
          return [
            (k - 0.5) * up.long,
            up.high * (0.55 * k * k + 0.45 * k) +
              0.1 -
              (Math.abs(v - 0.5) > 0.45 ? 0.3 : 0),
            w,
          ];
        },
        18,
        6,
        { thick: 0, angle: 1 }
      ),
      patchy(0xc79f6a, 0xb08a5a, 3)
    );
  });
  // Boulders at its feet.
  for (const [x, z, r, i] of [
    [9, -3.5, 3.6, 1],
    [-9.5, -5, 4, 2],
    [9.5, 27, 3.4, 3],
    [-9.8, 25.5, 3.8, 4],
    [8.5, -17, 3, 5],
    [-9, -20, 2.8, 6],
  ])
    s.add(rock(i + 120, 3, 12), LIMESTONE, [x, r * 0.3, z], [r, r * 0.9, r]);
  // Coral all over the flanks: never on the road, nor in the way through.
  const isClear = (p: Vector3) => {
    const isRoad = Math.abs(p.x) < 7.6 && p.y > 0.4 && p.z < 29.5;
    const isUnder = Math.abs(p.z - 11.3) < 12.5 && p.y < 14;
    return !(isUnder || (isRoad && upOnTop(p)));
  };
  const upOnTop = (p: Vector3) => p.y > road(p.z) - 0.9;
  s.scatter(
    34,
    9,
    (p) => p.y > 0.6 && isClear(p),
    (p, n, r) => coral(s, p, n, 2 + 2.6 * r() ** 2, r),
    0
  );
  s.barnacles(40, 3, 4, 0.7);
  s.weed(16, 6, 9, 3, 0, undefined, (p) => Math.abs(p.x) < 6.6);
  s.scatter(
    7,
    12,
    (p, n) => p.y > 1 && n.y < 0.7 && isClear(p),
    (p, n, r) =>
      s.stand(star(3, 20, 2), 0xf08a3c, p, n, 1 + 0.5 * r(), r() * 6),
    0
  );
  s.sand(SAND.coral, [
    [0, -36, 9, 3.4, 0.4],
    [9, 0, 5, 5, 1.2],
    [-9, 24, 5, 6, 1.3],
    [8, 29, 7, 4, 1],
  ]);
  return { body: s.done({ cell: 1, damp: 1.8 }) };
}

// -------------------------------------------------------------- the galleon

const OAK: Tint = (c, x, y, z) => {
  const k = fbm(x * 0.5, y * 0.35, z * 0.5);
  c.set(0x5c422a).lerp(PALE_OAK, smooth(0.35, 0.7, k));
};
const PALE_OAK = new Color(0x9a7850);
const PLANKS = [0x7a5a3a, 0x68492e, 0x8d6c47, 0x745437];
const GILT = metal(0xc08a24, 0.35);

export function galleonribs(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const roll = dice(52);
  const FULL = 17;
  /** Her side at a height: how far out, wider in the middle of her. */
  const side = (x: number, y: number) => {
    const u = y / FULL;
    return (
      (11.4 +
        3 * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.12)) -
        2.2 * u * u) *
      (1 - 0.07 * (x / 26) ** 2)
    );
  };
  const xs = [-26, -19.5, -13, -6.5, 0, 6.5, 13, 19.5];
  xs.forEach((x, i) => {
    for (const z of [-1, 1]) {
      const top = [FULL, FULL, 15, 16.5, 12, 14.5, 11.5, 13][
        (i + (z > 0 ? 0 : 3)) % 8
      ];
      const pts: At[] = [];
      for (let k = 0; k <= 6; k += 1) {
        const y = -1.8 + ((top + 1.8) * k) / 6;
        pts.push([x + 0.35 * Math.sin(k + i), y, z * side(x, Math.max(0, y))]);
      }
      s.add(
        limb(pts, (u) => 1.12 - 0.42 * u, 9, 6, false, 0.6),
        OAK
      );
      // A knee where a deck was.
      if (top > 12.5)
        s.add(
          limb(
            [
              [x, 10.6, z * (side(x, 10.6) - 0.3)],
              [x, 12.4, z * (side(x, 12) - 1.2)],
              [x, 12.8, z * (side(x, 12) - 3.4)],
            ],
            [0.5, 0.35],
            5,
            5
          ),
          OAK
        );
    }
  });
  // Planks that held on, along the outside.
  for (const z of [-1, 1])
    for (let row = 0; row < 7; row += 1) {
      const y = 1.4 + row * 1.75;
      const from = -30 + 7 * roll();
      const to = row < 3 ? 22 - 10 * roll() : 10 - 24 * roll();
      if (to - from < 7 || (z > 0 && row === 4)) continue;
      const mid = (from + to) / 2;
      s.add(
        beam(to - from, 1.5, 0.42, {
          seg: 8,
          curve: (u) => {
            const x = from + (to - from) * u;
            return [0.14 * Math.sin(x * 0.7 + row), z * (side(x, y) + 1)];
          },
        }),
        (c, x, yy, zz) =>
          c
            .set(PLANKS[(row + (z > 0 ? 1 : 0)) % 4])
            .multiplyScalar(0.85 + 0.3 * noise(x * 0.8, yy, zz)),
        [mid, y, 0]
      );
    }
  // Her stern, still standing: a gallery of windows over the way out.
  s.within([-28.5, 0, 0], [0, 0, 0], () => {
    s.add(beam(3, 1.5, 28, { worn: 0.2 }), OAK, [0, 12.7, 0]);
    for (const z of [-1, 1])
      s.add(
        limb(
          [
            [0.6, 11.5, z * 12.4],
            [0.4, 9.6, z * 12],
            [1.4, 8.4, z * 11.6],
          ],
          [0.9, 0.5],
          5,
          6
        ),
        GILT
      );
    for (let i = 0; i < 9; i += 1)
      s.add(
        beam(1, 7.4, 1.5),
        PLANKS[i % 4],
        [0.5, 17, (i - 4) * 3],
        1,
        [0, 0, 0.12]
      );
    for (let i = 0; i < 4; i += 1) {
      const z = (i - 1.5) * 6 * 0.98;
      s.within([-0.2, 16.4, z], [0, 0, 0.12], () => {
        s.add(block(1.2, 4.4, 3.4, 0.2), GILT, [0, 0, 0]);
        s.add(beam(1.5, 0.2, 3.2), PLANKS[1], [0, 0, 0]);
        s.add(beam(1.5, 4, 0.2), PLANKS[1], [0, 0, 0]);
      });
      if (i !== 2)
        glow.within([-0.2 - 28.5, 16.4, z], [0, 0, 0.12], () =>
          glow.add(
            block(1.32, 3.6, 2.7, 0.1),
            fade(-1.6, 0xd86a1e, 1.6, 0xffc566)
          )
        );
      else
        s.within([-0.2, 16.4, z], [0, 0, 0.12], () =>
          s.add(block(1.32, 3.6, 2.7), 0x14100c)
        );
    }
    s.add(beam(3.6, 0.7, 29, { worn: 0.3 }), GILT, [-0.4, 13.8, 0]);
    s.add(beam(3, 0.7, 26, { worn: 0.3 }), GILT, [-1, 19.6, 0]);
    // The crest of it, with a gilded octopus where the arms should be.
    s.add(
      sheet(
        (u, v) => {
          const z = (u - 0.5) * 25;
          const h =
            1.4 +
            3.6 * Math.max(0, Math.cos((u - 0.5) * Math.PI)) ** 0.8 +
            0.5 * Math.cos(u * 25);
          return [-1.4 - 0.12 * v * h, 20 + v * h, -z];
        },
        22,
        2,
        { thick: 0.7, angle: 0.5 }
      ),
      PLANKS[0]
    );
    s.within([-2, 22, 0], [0, 0, 0.12], () => {
      s.add(ball(14, 10), GILT, [0, 0.8, 0], [0.8, 1.3, 1.1]);
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 7 - 0.5) * 2.7;
        const [sx, sy] = [Math.sin(a), -Math.cos(a)];
        s.add(
          limb(
            [
              [0, 0, 0],
              [-0.1, sy * 1.2 + 0.1, sx * 1.6],
              [0, sy * 1.5 - 0.1, sx * 2.8],
              [0, sy * 1.2 + 0.5, sx * 3.5],
            ],
            [0.36, 0.1],
            7,
            5
          ),
          GILT
        );
      }
    });
    for (const z of [-9, 0, 9]) {
      const y = z ? 23.2 : 26.4;
      s.add(drum(0.12, 0.12, 2, 5), IRON, [-1.8, y - 0.8, z]);
      s.add(
        lathe(
          [
            [0.75, 0],
            [0.9, 0.3],
            [0.2, 1],
            [0, 1.3],
          ],
          7
        ),
        GILT,
        [-1.8, y + 1.8, z]
      );
      s.add(
        lathe(
          [
            [0, -0.3],
            [0.7, 0],
            [0.7, 0.2],
          ],
          7
        ),
        GILT,
        [-1.8, y, z]
      );
      glow.add(drum(0.62, 0.78, 1.7, 7), fade(-0.8, 0xff9a30, 0.8, 0xffe09a), [
        -30.3,
        y + 1,
        z,
      ]);
    }
  });
  // The stem, fallen off to one side, and a gilded fish that led the way.
  s.add(
    limb(
      [
        [34, -1, 17.5],
        [30, 4, 16],
        [26, 9.5, 14.4],
        [19.5, 13, 13.5],
      ],
      [1.7, 1],
      12,
      7,
      false,
      0.7
    ),
    OAK
  );
  s.within([20, 13.6, 13.6], [0.2, Math.PI - 0.35, 0.5], () => {
    s.add(
      bend(ball(18, 12), (v) => {
        const f = v.x < 0 ? 1 - 0.5 * v.x * v.x : 1;
        v.set(
          v.x * 3.2,
          v.y * 1.5 * f + 0.5 * Math.max(0, -v.x),
          v.z * 1.05 * f
        );
      }),
      GILT
    );
    s.add(
      strap(
        [
          [1, 1.2, 0],
          [-0.4, 2.3, 0],
          [-1.9, 2.2, 0],
        ],
        () => 0.18,
        5,
        0.8
      ),
      GILT
    );
    for (const z of [-0.8, 0.8])
      s.add(ball(10, 8), 0xf2ead0, [2, 0.5, z], 0.42);
    for (const z of [-1.1, 1.1])
      s.add(ball(7, 5), 0x15171a, [2.1, 0.52, z], 0.24);
    s.add(
      hoop(0.6, 0.22, 12, 5),
      GILT,
      [3.15, -0.2, 0],
      [1, 0.7, 1.2],
      [0, Math.PI / 2, 0]
    );
  });
  // The main mast, gone over the side, its sail in rags.
  const foot: At = [6, 0, 24.5];
  const head: At = [-9, 29, 5];
  s.add(
    limb([[7.2, -2, 26], foot, [0, 12, 16.3], head], [1.15, 0.6], 12, 9),
    patchy(0x7f6242, 0xa3835a, 2)
  );
  s.within([-5.4, 22, 9.8], [0.15, 0.4, 0.42], () => {
    s.add(
      limb(
        [
          [0, 0, 0],
          [9, 0.4, 0],
          [15, 0.2, 0],
        ].map(([x, y, z]): At => [x - 7.5, y, z + 1]),
        (u) => 0.5 - 0.3 * Math.abs(2 * u - 1),
        8,
        7
      ),
      OAK
    );
    s.add(
      sheet(
        (u, v) => [
          (u - 0.5) * 13,
          -v * (9.5 + 2 * Math.sin(u * 9)),
          1.3 + 2.4 * Math.sin(v * 2.6) * (0.6 + 0.4 * Math.sin(u * 3.1)),
        ],
        15,
        9,
        {
          thick: 0.12,
          angle: 1.2,
          keep: (u, v) => fbm(u * 6 + 2, v * 4, 1) + 0.45 * v < 0.86,
        }
      ),
      (c, x, y) =>
        c
          .set(Math.abs((((x + 20) / 3.2) % 2) - 1) > 0.5 ? 0xb03a24 : 0xe6d6b2)
          .multiplyScalar(0.8 + 0.3 * noise(x, y, 1))
    );
  });
  s.within([-7, 25.2, 7.8], [-0.62, 0, 0.42], () => {
    s.add(
      lathe(
        [
          [1, -1],
          [2.1, 0.2],
          [2.2, 1.8],
          [2, 1.8],
          [1.9, 0.4],
          [0, 0.2],
        ],
        14
      ),
      OAK
    );
    s.add(hoop(2.15, 0.17, 16, 5), IRON, [0, 1.1, 0], 1, [Math.PI / 2, 0, 0]);
  });
  for (const [a, b] of [
    [head, [-19.5, 15, 13]],
    [head, [6.5, 14, 13.4]],
    [head, [-20, 17, -12]],
  ] as [At, At][])
    s.add(
      rope(
        [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1.2, (a[2] + b[2]) / 2], b],
        0.15,
        10
      ),
      ROPE
    );
  // A gun that never got away, and her barrels.
  s.within([-12, 1.4, -18.4], [0, 1.35, 0.12], () => cannon(s, 1.7));
  for (const [x, z, t] of [
    [15, 17.6, 0.3],
    [9, -18, 1.1],
    [-20, 17.8, -0.6],
  ])
    s.add(
      lathe(
        [
          [0, -1.7],
          [1, -1.7],
          [1.42, 0],
          [1, 1.7],
          [0, 1.7],
        ],
        11,
        0.5
      ),
      (c, _x, y) =>
        c.set(Math.abs(Math.abs(y) - 0.9) < 0.3 ? 0x4a4d50 : 0x80603c),
      [x, 0.8, z],
      1,
      [Math.PI / 2, 0, t]
    );
  s.barnacles(50, 7, 7, 0.65, 0);
  s.weed(12, 5, 8, 4.5, 0, undefined, (p) => p.x < -24 && Math.abs(p.z) < 11);
  s.scatter(
    9,
    3,
    (p, n) => p.y > 0.5 && p.y < 6 && n.y > 0,
    (p, n, r) => {
      if (Math.abs(p[2]) > 11.4) coral(s, p, n, 1.6 + r(), r);
    }
  );
  for (const [x, z] of [
    [-3, 15.6],
    [16, -15.4],
    [-23, -15.8],
  ])
    for (let i = 0; i < 3; i += 1)
      s.add(
        blade(5 + 2 * roll(), 0.5, i * 2 + x),
        fade(0, 0x46501a, 7, 0x9aa03a),
        [x + i * 0.7, -0.2, z + 0.5 * Math.sin(i * 2)],
        1,
        [0, i * 2, 0]
      );
  s.sand(SAND.coral, [
    [-22, 13.6, 7, 3.6, 1.7],
    [-4, 14, 8, 3.4, 1.5],
    [-14, -14, 9, 3.6, 1.7],
    [7, -14, 8, 3.4, 1.5],
    [29, 16, 6, 4, 1.7],
    [6.5, 24.5, 4, 4, 1.4],
  ]);
  return { body: s.done({ cell: 0.85, damp: 1.6 }), glow: glow.bare() };
}

/** A ship's gun on its little carriage, muzzle along +x, 1 about a yard. */
export function cannon(
  s: Sculpt,
  size: number,
  barrel: Tint | number = IRON
): void {
  s.within(
    [0, 0, 0],
    [0, 0, 0],
    () => {
      s.within([0.1, 0.62, 0], [0, 0, 0.09], () =>
        s.add(
          lathe(
            [
              [0, -1.28],
              [0.09, -1.26],
              [0.1, -1.15],
              [0.34, -1.05],
              [0.36, -0.6],
              [0.31, -0.55],
              [0.3, 0.1],
              [0.34, 0.14],
              [0.27, 0.22],
              [0.22, 1.15],
              [0.32, 1.25],
              [0.3, 1.38],
              [0.17, 1.38],
              [0.15, 0.9],
              [0, 0.9],
            ],
            14,
            0.5
          ),
          barrel,
          [0, 0, 0],
          1,
          [0, 0, -Math.PI / 2]
        )
      );
      for (const z of [-0.38, 0.38]) {
        s.add(beam(1.7, 0.34, 0.2), 0x7a3a24, [-0.25, 0.42, z]);
        s.add(beam(0.8, 0.28, 0.2), 0x7a3a24, [0.1, 0.66, z]);
        for (const x of [-0.8, 0.35])
          s.add(drum(0.26, 0.26, 0.16, 10), 0x5c422a, [x, 0.24, z * 1.4], 1, [
            Math.PI / 2,
            0,
            0,
          ]);
      }
      s.add(beam(0.2, 0.2, 1.2), 0x5c422a, [0.35, 0.24, 0]);
      s.add(beam(0.2, 0.2, 1.2), 0x5c422a, [-0.8, 0.24, 0]);
    },
    size
  );
}
