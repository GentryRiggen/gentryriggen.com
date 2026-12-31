import { Color, type BufferGeometry } from "three";
import {
  ball,
  beam,
  bend,
  crease,
  dice,
  drum,
  GOLD,
  heap,
  hoop,
  lathe,
  limb,
  patchy,
  rise,
  plain,
  rope,
  ROPE,
  rusty,
  Sculpt,
  sheet,
  smooth,
  type At,
  type Model,
  type Tint,
} from "./kit";

/** Gold to grab, and what is driven on. */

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

export const ITEM_IDS = [
  "coin",
  "goldbar",
  "driftramp",
  "kicker",
  "boostpad",
] as const;
export type ItemId = (typeof ITEM_IDS)[number];

export const buildItem: Record<ItemId, () => Model> = {
  coin,
  goldbar,
  driftramp: () => rampOf(22, 13, 7.5, 0xe8b02a),
  kicker: () => rampOf(14, 11, 6.5, 0xd8481f),
  boostpad,
};
