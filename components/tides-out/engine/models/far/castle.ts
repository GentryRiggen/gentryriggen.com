import { BoxGeometry, Color, type BufferGeometry } from "three";
import {
  CASTLE_FOOTPRINTS,
  type CASTLE_MARKS,
} from "@/lib/tides-out/far/castle";
import {
  arch,
  ball,
  beam,
  bend,
  block,
  blob,
  crease,
  crisp,
  dice,
  drum,
  fbm,
  heap,
  hoop,
  lathe,
  limb,
  noise,
  patchy,
  ridge,
  rise,
  Sculpt,
  sheet,
  smooth,
  type At,
  type Model,
  type Slope,
  type Tint,
} from "../kit";

const MIX = new Color();
const DRY = 0xe9bd74;
const DAMP = 0xb98544;
/** Sand somebody patted down: grainy, darker where it is still wet. */
const sandy =
  (top = 14): Tint =>
  (c, x, y, z) => {
    const n = fbm(x * 0.35, y * 0.5, z * 0.35);
    c.set(DAMP).lerp(
      MIX.set(DRY),
      smooth(-0.1, 0.5, y / top + 0.5 * (n - 0.45))
    );
    c.multiplyScalar(0.9 + 0.22 * noise(x * 1.9, y * 1.9, z * 1.9));
  };
const SANDY = sandy();
const RED = 0xe2402c;
const YELLOW = 0xffc531;
const BLUE = 0x1d8fc4;
const CREAM = 0xf7ecd2;
const WOOD = patchy(0xd9ab6c, 0xe9c48a, 3, 0.35);
const BEECH = patchy(0xb98046, 0xcd975a, 2.4, 0.3);
/** Plastic: one colour, scuffed where it has been dropped. */
const plastic =
  (hex: number): Tint =>
  (c, x, y, z) =>
    c
      .set(hex)
      .lerp(
        MIX.set(0xffffff),
        0.16 * smooth(0.6, 0.85, noise(x * 0.5, y * 0.5, z * 0.5))
      );

/** A scallop standing up on its hinge, facing +x: about 1 high. */
const fan = (n = 16, rows = 4, thick = 0.06) =>
  sheet(
    (u, v) => {
      const a = (u - 0.5) * 2.7;
      const r = 0.1 + 0.9 * Math.max(0, v) * (1 - 0.04 * Math.cos(a * 14));
      return [
        0.3 * Math.sin(Math.min(1, v) * 2.6) + 0.05 * Math.cos(a * 14) * v,
        Math.cos(a) * r,
        -Math.sin(a) * r,
      ];
    },
    n,
    rows,
    { thick, angle: 1 }
  );
/** Its stripes, out from the hinge. */
const shell =
  (a: number, b: number): Tint =>
  (c, _x, y, z) =>
    c.set(a).lerp(MIX.set(b), 0.5 + 0.5 * Math.sin(Math.atan2(z, y) * 14));

/** A flat star of five, facing +z, one point up: about 1 in reach. */
const star5 = (thick = 0.2) => {
  const g = bend(drum(1, 1, thick, 10), (v) => {
    const i = Math.round(Math.atan2(v.x, v.z) / (Math.PI / 5));
    const k = i % 2 ? 0.46 : 1;
    v.set(v.x * k, v.z * k, -v.y);
  });
  g.deleteAttribute("normal");
  return g;
};

/** A wide, flat thing up a ramp, its top on the road: `half` is half its
 *  width at u, `lip` how far its edges stand up. */
function slat(
  r: Pick<Slope, "long" | "high">,
  half: (u: number) => number,
  {
    thick = 1,
    from = 0,
    to = 1,
    n = 18,
    across = 6,
    lip = () => 0,
  }: {
    thick?: number;
    from?: number;
    to?: number;
    n?: number;
    across?: number;
    lip?: (u: number) => number;
  } = {}
): BufferGeometry {
  return sheet(
    (u, v) => {
      const k = from + (to - from) * u;
      const w = 1 - 2 * v;
      const y =
        k <= 1 ? r.high * rise(Math.max(0, k)) : r.high * (1 + 1.55 * (k - 1));
      return [
        (k - 0.5) * r.long,
        y + lip(k) * Math.max(0, (Math.abs(w) - 0.8) / 0.2) ** 2,
        w * half(k),
      ];
    },
    n,
    across,
    { thick, angle: 0.5 }
  );
}

// -------------------------------------------------------- the sandcastle

/** Blocks round the top of a tower or along a wall, a little narrower at the
 *  top, as they come out of a mould. */
const merlon = (s: Sculpt, at: At, yaw: number, size: number, paint: Tint) =>
  s.add(
    bend(new BoxGeometry(size * 0.66, size * 0.95, size), (v) => {
      if (v.y < 0) return;
      v.x *= 0.78;
      v.z *= 0.82;
    }),
    paint,
    at,
    1,
    [0, yaw, 0]
  );

interface Keep {
  r: number;
  h: number;
  /** How many blocks round its top; 0 for a pointed one. */
  teeth?: number;
  seed: number;
  n?: number;
}
/** A tower turned out of a bucket. */
function tower(
  s: Sculpt,
  at: At,
  { r, h, teeth = 9, seed, n = 18 }: Keep
): void {
  const paint = sandy(h * 0.8);
  s.within(at, [0, seed, 0], () => {
    s.add(
      crease(
        bend(
          lathe(
            [
              [r * 1.2, -1],
              [r * 1.06, h * 0.08],
              [r * 0.98, h * 0.4],
              [r * 0.93, h * 0.7],
              [r * 0.9, h * 0.86],
              [r * 1.04, h * 0.88],
              [r * 1.05, h * 0.97],
              [r * 0.98, h],
              [0, h],
            ],
            n,
            0.4
          ),
          (v) => {
            const k =
              1 +
              0.09 * (fbm(v.x * 0.4 + seed, v.y * 0.3, v.z * 0.4) - 0.5) * 2;
            v.x *= k;
            v.z *= k;
          }
        ),
        0.45
      ),
      paint
    );
    // Rings where the bucket was ribbed.
    s.add(hoop(r * 0.99, r * 0.07, n, 3), paint, [0, h * 0.3, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
    s.add(hoop(r * 0.94, r * 0.07, n, 3), paint, [0, h * 0.6, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
    for (let i = 0; i < teeth; i += 1) {
      const a = (i / teeth) * Math.PI * 2;
      merlon(
        s,
        [Math.cos(a) * r * 0.86, h + r * 0.15, Math.sin(a) * r * 0.86],
        -a,
        (r * 3.4) / teeth,
        paint
      );
    }
    if (teeth) return;
    s.add(
      lathe(
        [
          [r * 1.12, h - 0.2],
          [r * 0.7, h + r * 0.85],
          [r * 0.3, h + r * 1.9],
          [0, h + r * 2.7],
        ],
        n,
        0.7
      ),
      DRIP
    );
  });
}
const DRIP: Tint = (c, x, y, z) =>
  c.set(DAMP).multiplyScalar(0.72 + 0.35 * noise(x * 1.4, y * 0.6, z * 1.4));

/** A window or a door, dark, on a wall that faces the way `yaw` points. */
function slit(s: Sculpt, at: At, yaw: number, w: number, h: number): void {
  s.within(at, [0, yaw, 0], () => {
    s.add(block(0.5, h, w, 0.1), 0x4a3018, [0, 0, 0]);
    s.add(drum(w / 2, w / 2, 0.5, 8), 0x4a3018, [0, h / 2, 0], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
    s.add(hoop(w * 0.62, w * 0.15, 6, 3, Math.PI), SANDY, [0.1, h / 2, 0], 1, [
      0,
      Math.PI / 2,
      0,
    ]);
  });
}

/** A paper flag on a cocktail stick. */
function flag(
  s: Sculpt,
  [x, y, z]: At,
  tall: number,
  paint: number,
  k = 1
): void {
  s.add(drum(0.26 * k, 0.22 * k, tall + 2, 6), WOOD, [x, y + tall / 2 - 1, z]);
  s.add(ball(6, 4), CREAM, [x, y + tall, z], 0.5 * k);
  const long = tall * 0.78;
  s.add(
    sheet(
      (u, v) => [
        x + 0.1 - u * long,
        y + tall * 0.93 - tall * 0.42 * (v + (0.5 - v) * u * 0.96),
        z + 0.09 * long * Math.sin(u * 5) * (0.3 + u),
      ],
      7,
      2,
      { thick: 0.12, angle: 1.2 }
    ),
    paint
  );
}

function sandcastle(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const [up, walk] = CASTLE_FOOTPRINTS.sandcastle.ramps;
  const TOP = walk.base!;

  // Front and back: a gate between two towers.
  for (const [x, h, seed] of [
    [24, 22, 1],
    [-26, 20, 2],
  ]) {
    const out = Math.sign(x);
    s.add(
      arch({
        half: 10,
        high: 14.4,
        outHalf: 14,
        outHigh: 19,
        deep: 3.4,
        round: 0.72,
        outRound: 0.24,
        nu: 12,
        nv: 18,
        lump: (a, b, c) => 0.7 * fbm(a * 0.5, b * 0.4 + seed, c * 0.4),
      }),
      SANDY,
      [x, 0, 0]
    );
    for (const z of [-7.6, -2.6, 2.6, 7.6])
      merlon(s, [x, 20.3, z], 0, 2.9, SANDY);
    for (const z of [-15.6, 15.6]) {
      tower(s, [x, 0, z], { r: 5, h, seed: seed + z, teeth: 7, n: 14 });
      slit(s, [x + out * 4.7, h * 0.52, z], out > 0 ? 0 : Math.PI, 1.6, 2.6);
      flag(s, [x, h, z], 9, z > 0 ? RED : BLUE);
    }
    // A shell over the gate, and a string of little ones round it.
    s.add(
      fan(18, 4),
      shell(0xf49a86, 0xfde0c8),
      [x + out * 3.7, 15.2, 0],
      [2 * out, 3.3, 3.3]
    );
    for (let i = 0; i < 9; i += 1) {
      const a = 0.28 + (i / 8) * (Math.PI - 0.56);
      if (i === 4) continue;
      s.add(
        ball(6, 3),
        [0xfff4e0, 0xf6b79c, 0xb9dfe0][i % 3],
        [x + out * 3.9, 15 * Math.sin(a) ** 0.72 + 0.7, 11.8 * Math.cos(a)],
        [0.35, 0.72, 0.72]
      );
    }
  }
  // Walls, patted flat.
  const rampart = (
    from: At,
    to: At,
    high: number,
    thick: number,
    seed: number
  ) => {
    const long = Math.hypot(to[0] - from[0], to[2] - from[2]);
    const yaw = -Math.atan2(to[2] - from[2], to[0] - from[0]);
    s.within(
      [(from[0] + to[0]) / 2, 0, (from[2] + to[2]) / 2],
      [0, yaw, 0],
      () => {
        s.add(
          beam(long, high + 1, thick, {
            seg: 6,
            worn: 0.1,
            curve: (u) => [
              0.5 * (noise(u * 5, seed, 1) - 0.6),
              0.6 * (noise(u * 4, seed, 6) - 0.5),
            ],
          }),
          SANDY,
          [0, high / 2 - 0.5, 0]
        );
        const n = Math.max(1, Math.round(long / 4.6));
        for (let i = 0; i < n; i += 1)
          merlon(
            s,
            [((i + 0.5) / n - 0.5) * long, high + 1, 0],
            Math.PI / 2,
            2.6,
            SANDY
          );
      }
    );
  };
  rampart([24, 0, -19], [24, 0, -27], 13, 4.4, 1);
  rampart([-26, 0, -19], [-26, 0, -27], 13, 4.4, 2);
  rampart([-20, 0, -33], [18, 0, -33], 13, 4.4, 3);

  // The keep, three buckets high, with a tower at each shoulder.
  tower(s, [24, 0, -32], { r: 6.8, h: 25, seed: 5, teeth: 9, n: 14 });
  tower(s, [-26, 0, -32], { r: 6.8, h: 29, seed: 6, teeth: 9, n: 14 });
  tower(s, [-1, 0, -27], { r: 10.6, h: 28, seed: 7, teeth: 12, n: 20 });
  tower(s, [-1, 27.4, -27], { r: 7.2, h: 14, seed: 8, teeth: 9, n: 16 });
  tower(s, [-1, 40.8, -27], { r: 4.4, h: 7, seed: 9, teeth: 0, n: 14 });
  tower(s, [-15, 0, -23], { r: 4.6, h: 30, seed: 10, teeth: 0, n: 14 });
  tower(s, [12, 0, -23.5], { r: 4.6, h: 24, seed: 11, teeth: 0, n: 14 });
  flag(s, [-1, 58.6, -27], 11, RED, 1.3);
  flag(s, [24, 25, -32], 11, YELLOW, 1.1);
  flag(s, [-26, 29, -32], 11, BLUE, 1.1);
  for (const [x, y, z, w, h] of [
    [-1, 16, -16.2, 2.6, 4],
    [-6.4, 20.4, -18, 1.7, 2.6],
    [4.4, 20.4, -18, 1.7, 2.6],
    [-1, 35, -19.8, 2, 3.2],
    [-15, 20, -18.3, 1.5, 2.6],
    [12, 16, -18.8, 1.5, 2.6],
  ])
    slit(s, [x, y, z], -Math.PI / 2, w, h);
  s.within([-1, 0, -15.9], [0, -Math.PI / 2, 0], () => {
    s.add(block(0.7, 7, 5.6, 0.1), 0x5a3a1c, [0, 3.2, 0]);
    s.add(drum(2.8, 2.8, 0.7, 14), 0x5a3a1c, [0, 6.7, 0], 1, [
      0,
      0,
      Math.PI / 2,
    ]);
    // Its door is a lolly stick or two.
    for (const z of [-1.8, 0, 1.8])
      s.add(block(0.4, 7.6, 1.6, 0.35), WOOD, [0.4, 3.4, z]);
    s.add(ball(7, 5), 0x3a7f86, [0.8, 3.4, 1.4], 0.4);
    s.add(
      fan(14, 4),
      shell(0x8fc7cf, 0xf2f6ea),
      [0.9, 10.6, 0],
      [1.4, 2.4, 2.4]
    );
  });
  // Windows at dusk: somebody very small is in.
  for (const [x, y] of [
    [-6.4, 20.6],
    [4.4, 20.6],
    [-1, 35.2],
  ])
    glow.add(
      ball(6, 4),
      0xffcf6e,
      [x, y, y > 30 ? -19.45 : -17.6],
      [0.5, 1, 0.12]
    );

  // The wide wall: up it from behind, along it, off the front.
  s.within([up.x, 0, up.z], [0, -up.yaw, 0], () =>
    s.add(
      ridge(up, { seed: 5, flare: 0.22, rough: 0.9, nu: 22, nv: 16 }),
      SANDY
    )
  );
  s.within([walk.x, 0, walk.z], [0, 0, 0], () => {
    const [h, w] = [walk.long / 2, walk.wide / 2];
    s.add(
      sheet(
        (u, v) => {
          // Over it from one side to the other, and down the front end.
          const down = Math.max(0, (u - 0.9) / 0.1);
          const a = 1 - 2 * v;
          const side = Math.max(0, (Math.abs(a) - 0.6) / 0.4);
          const drop = Math.max(side, down);
          const y = TOP - (TOP + 1) * drop ** 0.85;
          const x = -h + 2 * h * Math.min(1, u / 0.9);
          const flare = 0.09 * (TOP - y);
          const lumps =
            0.9 * (fbm(x * 0.3, y * 0.4, a * 3) - 0.45) * Math.min(1, drop * 5);
          return [
            x + (flare + lumps) * down,
            y,
            Math.sign(a) *
              (w * Math.min(1, Math.abs(a) / 0.6) + (flare + lumps) * side),
          ];
        },
        20,
        15,
        { thick: 0, angle: 0.5 }
      ),
      SANDY
    );
    for (let i = 0; i < 8; i += 1)
      merlon(s, [-h + 3 + i * 4.3, TOP + 1, -w - 0.2], Math.PI / 2, 2.4, SANDY);
    // Shells pushed into it, all the way along.
    for (let i = 0; i < 6; i += 1)
      s.add(
        fan(12, 3, 0),
        i % 2 ? shell(0xf49a86, 0xfde0c8) : shell(0xfff2dc, 0xe8b98c),
        [-h + 3.5 + i * 5.8, 5.6, w + 0.5],
        [1.2, 2.2, 2.2],
        [0, -Math.PI / 2, 0]
      );
    // Footprints of nobody we know: arrows of pebbles.
    for (let i = 0; i < 4; i += 1)
      for (const z of [-1, 0, 1])
        s.add(
          ball(6, 3),
          z ? 0x8f9a9c : 0xf4f0e4,
          [-13 + i * 8 - Math.abs(z) * 1.5, TOP, z * 1.7],
          [0.85, 0.14, 0.7]
        );
  });
  // A tower the tide got to, just past the end. Jump it.
  s.add(
    bend(
      lathe(
        [
          [6.4, -0.6],
          [5.6, 1.4],
          [4.6, 3],
          [3.6, 4.2],
          [0, 4],
        ],
        16,
        0.6
      ),
      (v) => {
        const k = 0.86 + 0.36 * fbm(v.x * 0.4, v.y * 0.4, v.z * 0.4 + 5);
        v.x *= k;
        v.z *= k;
        v.y += 0.16 * v.x;
      }
    ),
    SANDY,
    [33, 0, 28]
  );
  s.within([33.6, 3.6, 28.6], [0.5, 0, -0.9], () =>
    flag(s, [0, 0, 0], 7, YELLOW, 0.9)
  );

  // The moat, and lolly sticks over it.
  s.add(
    sheet(
      (u, v) => {
        const a = -2.2 + 3 * u;
        const w = Math.min(1, 14 * u, 14 * (1 - u));
        const r = 48.6 + (v - 0.5) * 8.4 * w + 1.2 * Math.sin(a * 5);
        return [Math.cos(a) * r, 0.16, Math.sin(a) * r];
      },
      34,
      3,
      { thick: 0 }
    ),
    (c, x, _y, z) =>
      c
        .set(0x1f8f9e)
        .lerp(MIX.set(0x7fd6d2), smooth(0.4, 0.7, noise(x * 0.3, 1, z * 0.3)))
  );
  for (const side of [0, 1])
    s.add(
      sheet(
        (u, v) => {
          const a = -2.2 + 3 * u;
          const w = Math.min(1, 14 * u, 14 * (1 - u));
          const r = 48.6 + (side ? 1 : -1) * 4.2 * w + 1.2 * Math.sin(a * 5);
          const isWay = Math.abs(Math.sin(a) * r) < 10.5 && Math.cos(a) > 0;
          return [
            Math.cos(a) * (r + (v - 0.5) * 3.2),
            (isWay ? 0.24 : 0.85 + 0.6 * noise(u * 30, side, 2)) *
              Math.sin(Math.PI * Math.max(0, Math.min(1, v))) -
              0.1,
            Math.sin(a) * (r + (v - 0.5) * 3.2),
          ];
        },
        34,
        3,
        { thick: 0, angle: 1 }
      ),
      SANDY
    );
  for (let i = 0; i < 6; i += 1)
    s.add(
      crease(
        bend(beam(17, 0.36, 2.7, { seg: 1, worn: 0.3 }), () => 0),
        0.5
      ),
      i % 3 === 1 ? 0xe9785e : WOOD,
      [49.6 + 0.5 * Math.sin(i * 2.3), 0.3, -7.2 + i * 2.88],
      1,
      [0, 0.02 * Math.sin(i * 1.7), 0]
    );
  for (const z of [-9.8, 9.8])
    for (const x of [42, 57]) {
      s.add(drum(1, 0.8, 4.2, 9), SANDY, [x, 1.6, z]);
      s.add(ball(8, 4), CREAM, [x, 4, z], [0.9, 0.7, 0.9]);
    }
  // Weed for a garden, and a feather nobody can lift.
  const roll = dice(12);
  for (const [x, z] of [
    [14, -13],
    [-13, -14],
    [16, 16.4],
    [-16, 16.4],
  ])
    for (let i = 0; i < 2; i += 1)
      s.hang(
        [x + 1.6 * roll(), 3.4 + 2 * roll(), z + 1.6 * roll()],
        i * 1.6,
        3.6,
        0.7,
        0x4f8a3a,
        roll()
      );
  s.sand(DRY, [
    [24, 16, 8, 8, 1.4],
    [24, -16, 8, 8, 1.4],
    [-26, -20, 9, 12, 1.4],
    [0, -33, 26, 7, 1.6],
    [-47, 28, 2.6, 9, 0.35],
  ]);
  return {
    body: s.done({ cell: 1.1, shade: [0.42, 0.3, 0.24], grain: 0.24 }),
    glow: glow.bare(),
  };
}

// ------------------------------------------------------------ the bucket

function giantbucket(): Model {
  const s = new Sculpt();
  const [stick] = CASTLE_FOOTPRINTS.giantbucket.ramps;
  const [BACK, FRONT] = [-17, 22];
  /** Its middle and how wide it is, from its bottom to its mouth. */
  const at = (x: number): [y: number, r: number] => {
    const u = (x - BACK) / (FRONT - BACK);
    return [10.2 + 3.8 * u, 13.6 + 3.9 * u];
  };
  const on = (x: number, a: number, out = 0): At => {
    const [y, r] = at(x);
    return [x, y + (r + out) * Math.sin(a), (r + out) * Math.cos(a)];
  };
  const paint = plastic(RED);
  s.add(
    sheet((u, v) => on(FRONT + (BACK - FRONT) * v, u * Math.PI * 2), 40, 9, {
      thick: 0.7,
      isLoop: true,
      angle: 0.6,
    }),
    (c, x, y, z, nx, ny, nz) => {
      paint(c, x, y, z, nx, ny, nz);
      const [m, r] = at(x);
      if (Math.hypot(y - m, z) < r - 0.4) c.lerp(MIX.set(0xff9c6a), 0.35);
    }
  );
  // Its lip, two ribs, and the ring its bottom popped out of.
  for (const [x, out, thick, hex] of [
    [FRONT, 0.5, 1.15, RED],
    [FRONT - 4.4, 0.1, 0.5, RED],
    [BACK + 0.6, 0.2, 0.8, RED],
  ])
    s.add(
      hoop(at(x)[1] + out, thick, 40, 6),
      plastic(hex),
      [x, at(x)[0], 0],
      1,
      [0, Math.PI / 2, 0]
    );
  // Stars and shells pressed out of its sides.
  for (const side of [-1, 1])
    for (const [x, a, size, isStar] of [
      [11.5, 0.12, 4, 1],
      [1.5, 0.1, 3.4, 0],
      [-8.5, 0.1, 3.2, 1],
      [6.5, 0.72, 2.5, 0],
      [-3.4, 0.74, 2.6, 1],
    ]) {
      const p = on(x, a, 0.3);
      const g = isStar ? star5(0.3) : fan(14, 4);
      if (isStar)
        s.add(
          g,
          YELLOW,
          [p[0], p[1], side * p[2]],
          [size, size, 2.4],
          [side * -a, 0, 0.3]
        );
      else
        s.within(
          [
            p[0],
            p[1] - size * 0.4 * Math.cos(a),
            side * (p[2] + size * 0.4 * Math.sin(a)),
          ],
          [side * -a, (side * -Math.PI) / 2, 0],
          () => s.add(g, YELLOW, [0, 0, 0], [1, size * 0.9, size * 0.9])
        );
    }
  // The handle, swung back over the top.
  const [hy, hr] = at(FRONT - 4.4);
  const reach = hr + 1.2;
  const handle = (a: number): At => {
    const [y, z] = [Math.sin(a) * (reach + 1.5), Math.cos(a) * reach];
    return [FRONT - 4.4 - y * 0.62, hy + y * 0.98, z];
  };
  s.add(
    limb(
      Array.from({ length: 13 }, (_, i) => handle((i / 12) * Math.PI)),
      0.85,
      36,
      8
    ),
    plastic(YELLOW)
  );
  s.add(
    limb(
      [1.22, 1.4, Math.PI / 2, 1.74, 1.92].map(handle),
      (u) => 1.7 - 0.5 * Math.abs(2 * u - 1) ** 3,
      10,
      10
    ),
    plastic(0xffe08a)
  );
  for (const side of [-1, 1])
    s.add(
      drum(2.1, 1.7, 1.6, 14),
      plastic(YELLOW),
      [FRONT - 4.4, hy, side * reach],
      1,
      [(side * Math.PI) / 2, 0, 0]
    );

  // Sand still in it, along the sides.
  for (const side of [-1, 1])
    s.add(heap(17, 4.2, 2.6, 4 + side, 14), SANDY, [3, 0, side * 13.8]);

  // The pie it made, with a star in the top of it.
  s.within([8.5, 0, 32], [0, 0, 0], () => {
    s.add(
      bend(
        lathe(
          [
            [14.6, -1],
            [13.9, 1],
            [13.4, 5],
            [13, 9],
            [12.5, 10],
            [0, 10],
          ],
          32,
          0.45
        ),
        (v) => {
          if (v.y > 9.5) return;
          const k = 0.98 + 0.07 * fbm(v.x * 0.5, v.y * 0.5, v.z * 0.5);
          v.x *= k * (1 + 0.012 * Math.cos(Math.atan2(v.z, v.x) * 14));
          v.z *= k;
        }
      ),
      sandy(9)
    );
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      s.add(
        fan(8, 2),
        SANDY,
        [Math.cos(a) * 13.6, 4.2, Math.sin(a) * 13.6],
        [0.9, 2.6, 2.1],
        [0, -a, 0]
      );
    }
    s.add(
      star5(0.2),
      YELLOW,
      [3, 10.02, 0],
      [4.6, 4.6, 1],
      [-Math.PI / 2, 0, -Math.PI / 2]
    );
  });
  // The lolly stick up it.
  s.within([stick.x, 0, stick.z], [0, -stick.yaw, 0], () => {
    s.add(
      slat(
        stick,
        (k) =>
          6.5 *
          Math.sqrt(Math.max(0.02, 1 - Math.max(0, (0.03 - k) / 0.12) ** 2)),
        { thick: 0.9, from: -0.02, to: 1.0, n: 16 }
      ),
      (c, x, y, z, nx, ny, nz) => {
        WOOD(c, x, y, z, nx, ny, nz);
        // What it was: raspberry.
        c.lerp(
          MIX.set(0xe0457a),
          0.72 * smooth(7, 12, x + noise(z * 0.7, 1, 1) * 3)
        );
      }
    );
    s.add(blob(5, 3, 0.3), SANDY, [6, 0.4, 0], [6, 4.2, 6.6]);
  });

  // And its bottom, lying where it rolled to.
  s.within([-26, 1.2, -21], [0.42, 0.5, 0.1], () => {
    s.add(drum(13, 13, 0.9, 32), paint, [0, 2.8, 0]);
    s.add(hoop(12.6, 0.5, 32, 5), paint, [0, 3.4, 0], 1, [Math.PI / 2, 0, 0]);
    s.add(star5(0.24), YELLOW, [0, 3.3, 0], [7, 7, 2], [-Math.PI / 2, 0, 0]);
  });
  s.sand(DRY, [
    [3, 18, 17, 5, 2],
    [3, -18, 18, 5, 2.4],
    [-26, -20, 12, 10, 2.4],
    [8.5, 32, 16.5, 16, 1.2],
  ]);
  return { body: s.done({ cell: 1, shade: [0.38, 0.28, 0.28], grain: 0.14 }) };
}

// ------------------------------------------------------------- the spade

function giantspade(): Model {
  const s = new Sculpt();
  const [low, top] = CASTLE_FOOTPRINTS.giantspade.ramps;
  const blue = plastic(BLUE);
  const yellow = plastic(YELLOW);
  // The handle: a broad flat shaft, ribbed underneath.
  s.within([low.x, 0, low.z], [0, 0, 0], () => {
    s.add(
      slat(low, () => 6.4, {
        thick: 1.7,
        from: 0.24,
        to: 1,
        n: 18,
        lip: (k) => 0.9 * (1 - smooth(0.8, 0.96, k)),
      }),
      yellow
    );
    // Raised bars across it, for wheels.
    for (let i = 0; i < 8; i += 1) {
      const k = 0.32 + i * 0.085;
      s.add(
        block(0.9, 0.24, 8.6, 0.3),
        0xffe08a,
        [(k - 0.5) * low.long, low.high * rise(k) + 0.06, 0],
        1,
        [0, 0, Math.atan((low.high * (1.1 * k + 0.45)) / low.long)]
      );
    }
    // The grip: two arms and a bar, the bar dug into the sand.
    for (const side of [-1, 1])
      s.add(
        limb(
          [
            [(0.34 - 0.5) * low.long, low.high * rise(0.34) - 0.7, side * 5.6],
            [(0.24 - 0.5) * low.long, low.high * rise(0.24) - 0.4, side * 8.2],
            [(0.1 - 0.5) * low.long, 0.6, side * 9.6],
            [(0.0 - 0.5) * low.long, 0, side * 9.4],
          ],
          [1.5, 1.35],
          12,
          9
        ),
        yellow
      );
    s.add(
      limb(
        [
          [-0.5 * low.long, 0, -9.6],
          [-0.52 * low.long, -0.95, -6],
          [-0.52 * low.long, -1.1, 0],
          [-0.52 * low.long, -0.95, 6],
          [-0.5 * low.long, 0, 9.6],
        ],
        1.35,
        14,
        9
      ),
      yellow
    );
    // Sand in the hole of it, up to the shaft.
    s.add(
      slat(low, (k) => 7.6 + 1.2 * Math.sin(k * 20), {
        thick: 0,
        from: -0.03,
        to: 0.25,
        n: 7,
        across: 6,
        lip: () => -1.2,
      }),
      SANDY
    );
  });

  // The blade: shoulders, raised edges and a round tip up in the air.
  const half = (k: number) => {
    const x = (k - 0.5) * top.long;
    const tip = Math.min(1, Math.max(0, (x - 3) / 17.5));
    return (
      13 *
      Math.max(0.12, (1 - tip ** 2.6) ** (1 / 2.2)) *
      (0.6 + 0.4 * smooth(-0.05, 0.05, k) + 0.04 * smooth(0, 0.7, k))
    );
  };
  s.within([top.x, top.base!, top.z], [0, 0, 0], () => {
    s.add(
      slat(top, half, {
        thick: 1.1,
        from: -0.05,
        to: 1.23,
        n: 30,
        across: 10,
        // Nothing to catch a wheel on at the tip.
        lip: (k) => 1.7 * smooth(-0.05, 0.1, k) * (1 - smooth(0.74, 1, k)),
      }),
      blue
    );
    // Ribs down it, and a star.
    for (const z of [-4.6, 0, 4.6])
      s.add(
        beam(top.long * 0.62, 0.3, 0.8, {
          seg: 8,
          curve: (u) => [top.high * rise(0.1 + 0.62 * u) + 0.04, z],
        }),
        0x4db4dd,
        [-0.14 * top.long, 0, 0]
      );
    s.within(
      [(0.9 - 0.5) * top.long, top.high * rise(0.9) + 0.05, 0],
      [0, 0, Math.atan((top.high * (1.1 * 0.9 + 0.45)) / top.long)],
      () =>
        s.add(
          star5(0.3),
          yellow,
          [0, 0, 0],
          [4.4, 4.4, 1],
          [-Math.PI / 2, 0, -Math.PI / 2]
        )
    );
    // The socket it is all held by.
    s.add(
      limb(
        [
          [-23, -4.6, 0],
          [-15, -2.6, 0],
          [-10, -1.9, 0],
          [-5, -1, 0],
        ],
        (u) => 2 - 1.2 * u ** 2,
        10,
        10
      ),
      blue,
      [0, -0.6, 0],
      [1, 1, 3.4]
    );
  });

  // What holds it up: the heap it was digging.
  s.add(
    bend(blob(9, 5, 0.34, 0.7), (v) => {
      v.y = Math.min(v.y, 0.86);
    }),
    sandy(8),
    [-3, -0.4, 0],
    [9.5, 9.4, 11.5]
  );
  for (const [x, z, r, i] of [
    [-6, 15, 4.4, 1],
    [1, -15.6, 5, 2],
    [-13, -11, 3.2, 3],
  ])
    s.add(blob(i, 3, 0.36), SANDY, [x, 0.2, z], [r, r * 0.75, r * 0.9]);
  // It found a shell, and a crab's old hat.
  s.add(
    fan(20, 5),
    shell(0xf49a86, 0xfde0c8),
    [-14, -0.4, 17],
    [2.6, 5.4, 5.4],
    [0, -0.9, -0.35]
  );
  s.add(
    fan(16, 4),
    shell(0xfff2dc, 0xe8b98c),
    [30, -0.3, -21],
    [2, 4, 4],
    [0, 0.7, -0.4]
  );
  s.sand(DRY, [
    [-47, 0, 2.4, 12, 0.5],
    [-35, 10.6, 9, 3, 1.2],
    [-35, -10.6, 9, 3, 1.2],
    [-3, 0, 14, 17, 1.8],
    [-14, 17, 5, 4, 1.1],
    [30, -21, 5, 4, 0.9],
  ]);
  return { body: s.done({ cell: 1, shade: [0.38, 0.3, 0.28], grain: 0.14 }) };
}

// --------------------------------------------------------- the deckchair

function deckchair(): Model {
  const s = new Sculpt();
  const [r] = CASTLE_FOOTPRINTS.deckchair.ramps;
  const STRIPES = [RED, CREAM, 0x1f8f93, CREAM, YELLOW, CREAM];
  const high = (k: number) => r.high * rise(k);
  // The cloth, slung from the bar in the sand to the bar at the top.
  s.within([r.x, 0, r.z], [0, 0, 0], () => {
    s.add(
      crisp(
        slat(r, () => 8.6, {
          thick: 0.35,
          from: -0.01,
          to: 1.02,
          n: 26,
          across: 14,
        })
      ),
      (c, x, y, z) => {
        c.set(
          STRIPES[Math.floor((z + 8.6) / (17.2 / 14) + 0.01) % STRIPES.length]
        );
        c.multiplyScalar(0.9 + 0.16 * noise(x * 0.5, y * 0.5, 2));
      }
    );
  });
  const x = (k: number) => r.x + (k - 0.5) * r.long;
  // Two long rails, over the sag of it.
  for (const z of [-1, 1]) {
    s.strut([-34, -0.6, z * 10.2], [27.4, 24.6, z * 10.2], 2, 1.5, BEECH, {
      worn: 0.24,
    });
    s.add(ball(10, 7), BEECH, [27.4, 24.6, z * 10.2], [1.3, 1.3, 1]);
    // The legs that prop it, and the ones that cross them.
    s.strut([29.6, -0.8, z * 10.4], [23.6, 24.4, z * 11.5], 1.9, 1.4, BEECH, {
      worn: 0.24,
    });
    s.strut([1, -0.8, z * 10.4], [5.2, 17, z * 11.5], 1.9, 1.4, BEECH, {
      worn: 0.24,
    });
    for (const [px, py] of [
      [24.4, 22.8],
      [4.6, 14.9],
    ])
      s.add(drum(1, 1, 3.6, 10), 0xb9c0c2, [px, py, z * 10.9], 1, [
        Math.PI / 2,
        0,
        0,
      ]);
    // A notched arm between them.
    s.strut([4.8, 16.6, z * 12.4], [24.6, 19.4, z * 12.4], 1.3, 1.2, BEECH, {
      worn: 0.24,
    });
    for (let i = 0; i < 4; i += 1)
      s.add(
        block(0.9, 0.8, 1.3, 0.2),
        0x7e5128,
        [13 + i * 2.4, 18.4 + i * 0.34, z * 12.4],
        1,
        [0, 0, 0.14]
      );
  }
  // Bars across.
  for (const [bx, by, thick] of [
    [x(0) - 0.8, -0.5, 1],
    [x(1) + 1.2, high(1) + 0.2, 1.1],
    [29.2, 2.4, 0.8],
    [28.3, 14, 0.8],
  ])
    s.add(drum(thick, thick, 21.4, 12), BEECH, [bx, by, 0], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
  // Cloth lapped over the top bar, and its stitches.
  for (let i = 0; i < 9; i += 1)
    s.add(
      block(0.18, 0.1, 1.1),
      CREAM,
      [x(0.955), high(0.955) + 0.06, -7 + i * 1.75],
      1,
      [0, 0, 0.5]
    );

  // A parasol, leaning, to match.
  s.within([-6, 0, -33], [0.1, 0, -0.1], () => {
    s.add(drum(1.15, 1, 46, 12), CREAM, [0, 21, 0]);
    s.add(drum(1.6, 1.6, 2.4, 12), 0xb9c0c2, [0, 14, 0]);
    s.add(
      crisp(
        sheet(
          (u, v) => {
            const a = u * Math.PI * 2;
            const k = Math.max(0.02, Math.min(1, v));
            // Eight ribs, with the cloth slack between them.
            const slack = 1 - 0.055 * Math.abs(Math.sin(a * 4)) * k;
            return [
              Math.cos(a) * 21 * k * slack,
              46.5 -
                10.5 * k ** 1.7 -
                (v > 0.9 ? 0.6 * Math.abs(Math.sin(a * 4)) * -1 : 0),
              Math.sin(a) * 21 * k * slack,
            ];
          },
          32,
          7,
          { thick: 0.3, isLoop: true, angle: 0.7 }
        )
      ),
      (c, px, _y, pz) => {
        const i =
          Math.floor((Math.atan2(pz, px) / (Math.PI * 2) + 1) * 8 + 0.001) % 8;
        c.set([RED, CREAM, 0x1f8f93, CREAM, YELLOW, CREAM, RED, CREAM][i]);
      }
    );
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      s.strut(
        [Math.cos(a) * 1, 33, Math.sin(a) * 1],
        [Math.cos(a) * 12.5, 41.5, Math.sin(a) * 12.5],
        0.34,
        0.34,
        0xb9c0c2
      );
    }
    s.add(ball(10, 8), YELLOW, [0, 47.6, 0], 1.5);
  });
  // A ball as big as a house.
  s.within([-18, 8, 33], [0.4, 0.5, 0.35], () => {
    s.add(
      crisp(
        sheet(
          (u, v) => {
            const [a, b] = [u * Math.PI * 2, (v - 0.5) * Math.PI];
            return [
              Math.cos(a) * Math.cos(b) * 8.6,
              -Math.sin(b) * 8.6,
              Math.sin(a) * Math.cos(b) * -8.6 * -1,
            ];
          },
          24,
          14,
          { thick: 0, isLoop: true, angle: 1.2 }
        )
      ),
      (c, px, _y, pz) => {
        const i =
          Math.floor((Math.atan2(pz, px) / (Math.PI * 2) + 1) * 6 + 0.001) % 6;
        c.set([RED, CREAM, BLUE, CREAM, YELLOW, CREAM][i]);
      }
    );
    for (const y of [-1, 1])
      s.add(ball(12, 5), CREAM, [0, y * 8.4, 0], [1.9, 0.5, 1.9]);
  });
  s.sand(DRY, [
    [-33, 0, 3, 12, 0.5],
    [-6, -33, 6, 6, 1.8],
    [-18, 33, 8, 8, 1.4],
    [29.4, 10.4, 4, 4, 1.2],
    [29.4, -10.4, 4, 4, 1.2],
  ]);
  return { body: s.done({ cell: 1, shade: [0.38, 0.32, 0.32], grain: 0.14 }) };
}

// ------------------------------------------------------------- the props

function sandpie(): Model {
  const s = new Sculpt();
  tower(s, [0, 0, 0], { r: 1.15, h: 1.75, seed: 3, teeth: 7, n: 18 });
  s.add(
    fan(14, 4),
    shell(0xf49a86, 0xfde0c8),
    [1.12, 0.5, 0],
    [0.4, 0.55, 0.55],
    [0, 0, 0.06]
  );
  s.add(
    star5(0.16),
    0xf0803c,
    [0, 1.78, 0],
    [0.5, 0.5, 0.6],
    [-Math.PI / 2, 0, 0.4]
  );
  s.sand(DRY, [[0, 0, 1.9, 1.8, 0.24]]);
  return {
    body: s.done({ cell: 0.24, shade: [0.42, 0.3, 0.24], grain: 0.34 }),
  };
}

function giantshell(): Model {
  const s = new Sculpt();
  s.within([-0.2, 0.16, 0], [0, 0, -0.42], () => {
    s.add(
      fan(44, 7),
      (c, x, y, z) => {
        const r = Math.hypot(y, z);
        c.set(0xf08a78).lerp(
          MIX.set(0xfff0da),
          0.55 + 0.45 * Math.cos(Math.atan2(z, y) * 14)
        );
        c.lerp(MIX.set(0xd9604e), 0.4 * smooth(0.55, 1, Math.sin(r * 11)));
      },
      [0, 0, 0],
      [1.5, 1.9, 1.9]
    );
    s.add(block(0.34, 0.36, 1.05, 0.3), 0xf6b9a2, [0.06, 0.08, 0]);
  });

  s.sand(DRY, [[0, 0, 1.3, 1.9, 0.3]]);
  return { body: s.done({ cell: 0.24, grain: 0.18 }) };
}

/** What stands there. */
export const CASTLE_MODELS: Readonly<
  Record<(typeof CASTLE_MARKS)[number], () => Model>
> = { sandcastle, giantbucket, giantspade, deckchair };
/** What lies about there, by the dozen: about 1 to 2 in radius at size 1. */
export const CASTLE_PROPS: Readonly<
  Record<"sandpie" | "giantshell", () => Model>
> = { sandpie, giantshell };
