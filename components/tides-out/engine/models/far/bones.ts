import { CatmullRomCurve3, Color, Vector3, type BufferGeometry } from "three";
import {
  BONES_FOOTPRINTS,
  NEST_EGGS,
  type BONES_MARKS,
} from "@/lib/tides-out/far/bones";
import {
  ball,
  beam,
  bend,
  dice,
  drum,
  fbm,
  heap,
  lathe,
  limb,
  noise,
  patchy,
  pave,
  rise,
  rock,
  Sculpt,
  sheet,
  smooth,
  strap,
  type At,
  type Model,
  type Slope,
  type Tint,
} from "../kit";

/** Dinosaur Valley: pale old bones, out of ochre rock. */

const SANDS = 0xb98a50;
const [HONEY, IVORY, STAIN, CHALK] = [
  0xb4935f, 0xe9dab4, 0x6d4d2e, 0xf6edd2,
].map((x) => new Color(x));
const FOSSIL: Tint = (c, x, y, z, _nx, ny) => {
  c.lerpColors(HONEY, IVORY, smooth(0.3, 0.62, fbm(x / 2.6, y / 2.6, z / 2.6)));
  c.lerp(STAIN, 0.6 * smooth(0.6, 0.8, fbm(x / 1.7 + 9, y / 4, z / 1.7)));
  c.lerp(CHALK, 0.4 * smooth(0.2, 0.9, ny));
};
const TOOTH: Tint = (c, x, y, z) => {
  c.lerpColors(CHALK, HONEY, 0.7 * noise(x * 2, y * 0.6, z * 2));
};
const BEDS = [0x9c6b3c, 0xc09055, 0x85583a, 0xcfa468, 0xab7640].map(
  (x) => new Color(x)
);
/** Rock laid down in beds, one colour on another. */
const OCHRE: Tint = (c, x, y, z, _nx, ny) => {
  const h = y / 1.5 + 1.3 * fbm(x / 9, y / 9, z / 9) + 40;
  const i = Math.floor(h);
  c.lerpColors(
    BEDS[i % 5],
    BEDS[(i + 1) % 5],
    smooth(0.72, 1, h - i)
  ).multiplyScalar(0.92 + 0.16 * Math.max(0, ny));
};

/** A line of heights: [at, height], smooth between them. */
const keys =
  (list: readonly (readonly [number, number])[]) =>
  (t: number): number => {
    let i = 0;
    while (i < list.length - 2 && t > list[i + 1][0]) i += 1;
    const [[a, p], [b, q]] = [list[i], list[i + 1]];
    return p + (q - p) * smooth(a, b, t);
  };

// ----------------------------------------------------------------- pieces

/** A slope of rock under a ramp, up to `k1` of the way up it, its top
 *  `under` the road. */
export function bank(
  r: Slope,
  {
    k1 = 1,
    under = 0.1,
    half = r.wide / 2 + 0.6,
    flare = 0.35,
    rough = 1.4,
    seed = 1,
    nu = 20,
    nv = 14,
    angle = 0.45,
    lean = 1.6,
  } = {}
): BufferGeometry {
  const brow = Math.round(nu * 0.8) / nu;
  return sheet(
    (u, v) => {
      const down = Math.max(0, (u - brow) / (1 - brow));
      const k = Math.max(0, Math.min(1, u / brow)) * k1;
      const top = r.high * rise(k) - under;
      const across = 2 * v - 1;
      const side = Math.max(0, (Math.abs(across) - 0.57) / 0.43);
      const drop = Math.max(side, down);
      const y = top - (top + 1.4) * drop ** 0.85;
      const n = rough * Math.min(1, drop * 4);
      // It bulges out in ledges, never in over the road.
      const step = 0.5 + 0.5 * Math.sin(y * 2.1 + 3 * noise(k * 9, seed, 1));
      return [
        (k - 0.5) * r.long +
          lean * down +
          n * down * (fbm(across * 3 + seed, y * 0.35, seed) - 0.3) * 2.4,
        y,
        -Math.sign(across) *
          (half * Math.min(1, Math.abs(across) / 0.57) +
            flare * (top - y) * side +
            n *
              side *
              (0.5 * step + 1.6 * fbm(k * 12 + seed, y * 0.4, seed * 3))),
      ];
    },
    nu,
    nv,
    { thick: 0, angle }
  );
}

/** One bone of a back about 0, 0, 0, along x: `r` its thickness, `tall` its
 *  spine and `wing` how far out its arms go. */
function vertebra(
  s: Sculpt,
  r: number,
  long: number,
  tall: number,
  wing: number,
  chevron = 0
): void {
  s.add(
    lathe(
      [
        [0, -0.5],
        [1, -0.5],
        [0.66, 0],
        [1, 0.5],
        [0, 0.5],
      ],
      8,
      0.9
    ),
    FOSSIL,
    [0, 0, 0],
    [r, long, r],
    [0, 0, Math.PI / 2]
  );
  if (tall)
    s.add(
      beam(tall, long * 0.62, r * 0.42, {
        worn: 0.3,
        taper: (u) => 1.05 - 0.25 * u,
      }),
      FOSSIL,
      [-0.16 * tall, r * 0.6 + tall * 0.45, 0],
      1,
      [0, 0, Math.PI / 2 + 0.24]
    );
  if (wing)
    for (const z of [-1, 1])
      s.add(
        beam(wing, r * 0.36, long * 0.5, { worn: 0.3 }),
        FOSSIL,
        [-0.1 * wing, r * 0.4, z * (r * 0.5 + wing * 0.45)],
        1,
        [0, z * (Math.PI / 2 - 0.25), 0.12]
      );
  if (chevron)
    s.add(
      beam(chevron, long * 0.4, r * 0.3, { worn: 0.3 }),
      FOSSIL,
      [-0.2 * chevron, -r * 0.6 - chevron * 0.42, 0],
      1,
      [0, 0, Math.PI / 2 - 0.4]
    );
}

interface Frame {
  at: At;
  yaw: number;
  lift: number;
  /** How far along, 0 to 1. */
  u: number;
}
/** Places along `points`, each as far from the last as `step` says there. */
function strung(points: readonly At[], step: (u: number) => number): Frame[] {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
  const all = curve.getLength();
  const out: Frame[] = [];
  const [p, t] = [new Vector3(), new Vector3()];
  for (let u = 0; u <= 1; u += step(u) / all) {
    curve.getPointAt(u, p);
    curve.getTangentAt(u, t);
    out.push({
      at: [p.x, p.y, p.z],
      yaw: Math.atan2(-t.z, t.x),
      lift: Math.asin(Math.max(-1, Math.min(1, t.y))),
      u,
    });
  }
  return out;
}

/** A leg's bone from `a` to `b`: thin in the middle, a knuckle at each end. */
function shank(
  s: Sculpt,
  a: At,
  b: At,
  r: number,
  bow = 0,
  sides = 8,
  ends = 1
): void {
  const mid: At = [
    (a[0] + b[0]) / 2 + bow,
    (a[1] + b[1]) / 2,
    (a[2] + b[2]) / 2,
  ];
  s.add(
    limb(
      [a, mid, b],
      (u) => r * (0.7 + 0.5 * Math.abs(2 * u - 1) ** 2.2),
      6,
      sides
    ),
    FOSSIL
  );
  if (ends)
    for (const p of [a, b])
      s.add(ball(8, 5), FOSSIL, p, [r * 1.12, r * 0.86, r * 1.42]);
}

/** A tooth: its root at `at`, pointing the way `to` goes, bent back. */
function fang(
  s: Sculpt,
  at: At,
  long: number,
  r: number,
  down: number,
  isFine = true
): void {
  if (!isFine) {
    s.add(
      lathe(
        [
          [r, -0.1 * long],
          [r * 0.8, 0.4 * long],
          [0, long],
        ],
        5,
        1.2
      ),
      TOOTH,
      at,
      1,
      [down < 0 ? Math.PI : 0, 0, 0.14]
    );
    return;
  }

  s.add(
    limb(
      [
        [at[0], at[1] - 0.12 * long * down, at[2]],
        [at[0] + 0.05 * long, at[1] + 0.45 * long * down, at[2]],
        [at[0] - 0.14 * long, at[1] + long * down, at[2]],
      ],
      (u) => r * (1 - u ** 1.6) + 0.04 * r,
      4,
      6
    ),
    TOOTH
  );
}

interface Hole {
  /** Across it from the +z lip over the top, and along it from the back. */
  u: number;
  v: number;
  ru: number;
  rv: number;
  rim?: number;
}
interface SkullLook {
  /** Half its width, along it. */
  half: (t: number) => number;
  top: (t: number) => number;
  /** Its lip: the tooth row, and behind it the cheek. */
  lip: (t: number) => number;
  holes: readonly Hole[];
  nu: number;
  nv: number;
  thick: number;
  /** Left open at the end of its nose, for a knob to go there. */
  blunt?: number;
}
/** The upper half of a skull, open underneath: 1 long, its back at x = 0.
 *  Also says where its skin is. */
function cranium({
  half,
  top,
  lip,
  holes,
  nu,
  nv,
  thick,
  blunt = 0,
}: SkullLook) {
  const pairs = holes.flatMap((h) => [h, { ...h, u: 1 - h.u }]);
  const apart = (h: Hole, u: number, v: number) =>
    Math.hypot((u - h.u) / h.ru, (v - h.v) / h.rv);
  const isIn = (u: number, v: number) => pairs.some((h) => apart(h, u, v) < 1);
  /** The corners round a hole are moved onto its edge, so it is round. */
  const snap = (u: number, v: number): [number, number] => {
    const [a, b] = [Math.round(u * nu) / nu, Math.round(v * nv) / nv];
    const cells = [-0.5, 0.5].flatMap((i) =>
      [-0.5, 0.5].map((j) => isIn(a + i / nu, b + j / nv))
    );
    if (cells.every((x) => x === cells[0])) return [u, v];
    const h = pairs.reduce((p, q) =>
      Math.abs(apart(q, a, b) - 1) < Math.abs(apart(p, a, b) - 1) ? q : p
    );
    const d = apart(h, a, b);
    return [u + (a - h.u) * (1 / d - 1), v + (b - h.v) * (1 / d - 1)];
  };
  const skin = (u0: number, v0: number): At => {
    const u = Math.min(1, Math.max(0, u0));
    const v = Math.min(1, Math.max(0, v0));
    let puff = 0;
    for (const h of pairs) {
      const d = Math.hypot((u - h.u) / h.ru, (v - h.v) / h.rv);
      puff += (h.rim ?? 0.012) * Math.exp(-(((d - 1.12) / 0.3) ** 2));
    }
    const a = Math.PI * (1 - u);
    const [c, d] = [Math.cos(a), Math.sin(a)];
    const cap =
      v > 0.88
        ? Math.sqrt(Math.max(blunt ** 2, 1 - ((v - 0.88) / 0.12) ** 2))
        : 1;
    const low = lip(v);
    const high = low + (top(v) - low) * cap ** 0.7;
    const wide = half(v) * (0.12 + 0.88 * cap);
    // Its cheeks are hollow, and a groove runs down its nose.
    const y = Math.max(0, d) ** 0.8;
    const bumps = 0.016 * (fbm(v * 11, u * 9, 3) - 0.5);
    return [
      v + 0.012 * bumps,
      low +
        (high - low) * y +
        (puff + bumps) * d -
        0.02 * cap * Math.exp(-((c / 0.22) ** 2)) * smooth(0.45, 0.7, v),
      Math.sign(c) *
        (Math.abs(c) ** 0.62 * wide * (1 + 0.1 * Math.sin(Math.PI * y)) +
          puff * Math.abs(c)),
    ];
  };
  const g = sheet((u, v) => skin(...snap(u, v)), nu, nv, {
    thick,
    angle: 0.75,
    keep: (u, v) => !isIn(u, v),
  });
  return { g, skin };
}

/** Moves what is added to both of them together. */
const both = (
  s: Sculpt,
  glow: Sculpt,
  at: At,
  turn: At,
  build: () => void,
  scale = 1
) => s.within(at, turn, () => glow.within(at, turn, build, scale), scale);

/** An amber eye with a slit in it, alight, looking along +x turned by `yaw`:
 *  `r` its size. */
function glare(glow: Sculpt, at: At, r: number, yaw: number): void {
  glow.within(at, [0, yaw, 0], () => {
    glow.add(
      ball(14, 10),
      (c, _x, y, z) =>
        c.copy(AMBER).lerp(EMBER, smooth(0.45 * r, 1.05 * r, Math.hypot(y, z))),
      [0, 0, 0],
      [0.62 * r, r, r]
    );
    glow.add(
      ball(8, 8),
      0x0b0705,
      [0.13 * r, 0, 0],
      [0.55 * r, 0.86 * r, 0.2 * r]
    );
  });
}
const AMBER = new Color(0xffc236);
const EMBER = new Color(0xd0500a);

/** Bits of rock about its feet. */
function rubble(
  s: Sculpt,
  list: readonly (readonly [x: number, z: number, r: number])[],
  seed = 1
): void {
  list.forEach(([x, z, r], i) =>
    s.add(
      rock(i + seed * 13, r > 2.6 ? 2 : 1, 11),
      OCHRE,
      [x, r * 0.22, z],
      [r * 1.15, r * 0.85, r],
      [0, i * 1.7, 0]
    )
  );
}

// ------------------------------------------------------------- the T. rex

const REX: Omit<SkullLook, "nu" | "nv" | "thick"> = {
  half: keys([
    [0, 0.17],
    [0.16, 0.235],
    [0.34, 0.21],
    [0.5, 0.14],
    [0.8, 0.115],
    [1, 0.1],
  ]),
  top: keys([
    [0, 0.26],
    [0.14, 0.38],
    [0.32, 0.41],
    [0.46, 0.34],
    [0.75, 0.3],
    [1, 0.24],
  ]),
  lip: keys([
    [0, -0.2],
    [0.16, -0.25],
    [0.3, -0.1],
    [0.4, 0],
    [0.62, -0.03],
    [0.82, 0.01],
    [1, 0.02],
  ]),
  holes: [
    { u: 0.2, v: 0.13, ru: 0.1, rv: 0.065 },
    { u: 0.24, v: 0.32, ru: 0.09, rv: 0.055, rim: 0.03 },
    { u: 0.19, v: 0.53, ru: 0.09, rv: 0.09 },
    { u: 0.27, v: 0.9, ru: 0.07, rv: 0.04 },
  ],
};

/** The tyrant's head, 1 long, its neck at 0, 0, 0; `gape` opens its jaw. */
function rexHead(s: Sculpt, glow: Sculpt, gape: number): void {
  const { g, skin } = cranium({ ...REX, nu: 20, nv: 22, thick: 0.03 });
  s.add(g, FOSSIL);
  for (const z of [-1, 1]) {
    const u = z > 0 ? 0 : 1;
    for (let i = 0; i < 11; i += 1) {
      const t = 0.4 + 0.052 * i;
      const p = skin(u, t);
      fang(
        s,
        [p[0], p[1] + 0.01, p[2] * 0.93],
        [0.1, 0.13, 0.15, 0.17, 0.13, 0.16, 0.12, 0.13, 0.1, 0.09, 0.08][i],
        0.022,
        -1,
        false
      );
    }
    glow.add(ball(8, 6), 0xffa21e, [0.33, 0.2, z * 0.13], 0.03);
    // Its horn, over the eye.
    s.add(
      ball(8, 6),
      FOSSIL,
      [0.36, 0.372, z * 0.135],
      [0.085, 0.026, 0.03],
      [0, 0, -0.25]
    );
  }
  s.within([0.1, -0.21, 0], [0, 0, -gape], () => {
    for (const z of [-1, 1]) {
      s.add(
        beam(0.84, 0.13, 0.045, {
          seg: 8,
          worn: 0.3,
          curve: (u) => [
            -0.03 - 0.05 * Math.sin(u * Math.PI) + 0.06 * u * u,
            -z *
              (0.19 - 0.1 * smooth(0.1, 0.75, u) - 0.055 * smooth(0.8, 1, u)),
          ],
          taper: (u) =>
            0.7 + 0.75 * Math.exp(-(((u - 0.28) / 0.22) ** 2)) - 0.1 * u,
        }),
        FOSSIL,
        [0.42, 0, 0],
        1,
        [0, Math.PI, 0].map((a, i) => (i === 1 ? 0 : a)) as At
      );
      for (let i = 0; i < 9; i += 1) {
        const t = 0.4 + 0.052 * i;
        fang(
          s,
          [
            t,
            0.035 - 0.05 * Math.sin(t * 3.7) + 0.06 * t * t,
            z * (0.19 - 0.1 * smooth(0.1, 0.75, t) - 0.055 * smooth(0.8, 1, t)),
          ],
          [0.07, 0.09, 0.1, 0.08, 0.1, 0.09, 0.1, 0.08, 0.07][i],
          0.018,
          1,
          false
        );
      }
    }
  });
}

/** Three toes and a claw behind, from the ball of the foot at 0, 0, 0. */
function rexFoot(s: Sculpt): void {
  for (const [a, long] of [
    [-0.42, 8],
    [0, 9.6],
    [0.42, 8],
  ]) {
    const [c, d] = [Math.cos(a), Math.sin(a)];
    let x = 0;
    for (let i = 0; i < 3; i += 1) {
      const step = long * [0.4, 0.28, 0.32][i];
      const y0 = [2, 1.9, 1.5][i];
      const y1 = [1.9, 1.5, 0.1][i];
      const isClaw = i === 2;
      s.add(
        limb(
          [
            [c * x, y0, d * x],
            [
              c * (x + step / 2),
              Math.max(y0, y1) + (isClaw ? 0.25 : 0.3),
              d * (x + step / 2),
            ],
            [c * (x + step), y1, d * (x + step)],
          ],
          (u) =>
            isClaw
              ? 1 - 0.92 * u
              : 1.12 - 0.15 * i - 0.3 * Math.sin(Math.PI * u),
          4,
          6
        ),
        isClaw ? TOOTH : FOSSIL
      );
      x += step * (isClaw ? 1 : 1.03);
    }
  }
  s.add(
    limb(
      [
        [-0.8, 3.4, 0],
        [-2.6, 2.6, 0],
        [-3.6, 0.9, 0],
      ],
      [0.7, 0.1],
      4,
      5
    ),
    TOOTH
  );
}

/** Between his feet along x, or across in front of him, under his jaws. */
function trexbones(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const back: At[] = [
    [-55, 38, 9],
    [-46, 34.5, 6.4],
    [-34, 33.4, 3],
    [-20, 35, 0.6],
    [-8, 37.4, 0],
    [6, 40.4, 0],
    [17, 43, 0],
    [24.4, 46, 0],
    [29.6, 49.2, 0],
    [34.4, 50.8, 0],
  ];
  const bits = strung(back, (u) => 1.8 + 2.2 * smooth(0, 0.45, u));
  for (const b of bits) {
    const k = smooth(0, 0.45, b.u);
    const neck = smooth(0.74, 0.9, b.u);
    s.within(b.at, [0, b.yaw, b.lift], () =>
      vertebra(
        s,
        0.5 + 1.3 * k - 0.2 * neck,
        1.6 + 1.9 * k,
        (0.6 + 3.6 * smooth(0.1, 0.5, b.u)) * (1 - 0.5 * neck),
        b.u < 0.14 ? 0 : 1 + 2.1 * k - 1.4 * neck,
        b.u > 0.06 && b.u < 0.4 ? 1 + 3 * k : 0
      )
    );
  }
  // Ribs: a deep barrel, and small ones at the neck.
  const chest = bits.filter((b) => b.u > 0.505 && b.u < 0.78);
  chest.forEach((b, i) => {
    const w = Math.sin(Math.PI * (0.2 + (0.66 * i) / (chest.length - 1)));
    const deep = 9 + 9.5 * w;
    const wide = 5 + 4.2 * w;
    for (const z of [-1, 1])
      s.within(b.at, [0, 0, 0.12], () =>
        s.add(
          limb(
            [
              [0, 0.4, z * 1.2],
              [-0.6, 0, z * wide * 0.72],
              [-1.4, -0.34 * deep, z * wide],
              [-1.2, -0.72 * deep, z * wide * 0.86],
              [0.4, -deep, z * wide * 0.3],
            ],
            (u) => 0.72 * (1 - 0.35 * u) * (0.8 + 0.4 * Math.sin(Math.PI * u)),
            9,
            5
          ),
          FOSSIL
        )
      );
  });
  // Hips: a blade each side, and a boot hanging down between the legs.
  for (const z of [-1, 1]) {
    s.add(
      sheet(
        (u, v) => {
          const a = Math.PI * (1 - u);
          const r = 0.22 + 0.78 * v;
          return [
            -5 - z * 0 + Math.cos(a) * 10.5 * r,
            34 + Math.sin(a) * (7.8 - 1.4 * Math.cos(a) ** 2) * r,
            z * (4.2 - 1.6 * v),
          ];
        },
        10,
        3,
        { thick: z * 1.1, angle: 0.8 }
      ),
      FOSSIL
    );
    shank(s, [-4, 33, z * 3.6], [2.6, 25, z * 2.4], 1.1, 0, 6, 0);
    shank(s, [-6, 33, z * 3.6], [-13, 26.4, z * 2], 1, 0, 6, 0);
    // The little arms.
    const reach = z > 0 ? 0 : 1.4;
    shank(s, [15.6, 34, z * 6], [13.6, 28.4, z * 6.8], 0.8, 0, 6);
    shank(
      s,
      [13.6, 28.4, z * 6.8],
      [18 + reach, 25.6 + reach, z * 6.4],
      0.62,
      0,
      6,
      0
    );
    for (const k of [-0.4, 0.5])
      s.add(
        limb(
          [
            [18 + reach, 25.6 + reach, z * 6.4 + k],
            [20.4 + reach, 25.4 + reach, z * 6.4 + 1.6 * k],
            [21.4 + reach, 23.4 + reach, z * 6.4 + 2 * k],
          ],
          [0.5, 0.06],
          5,
          5
        ),
        TOOTH
      );
    // Shoulder blades.
    s.add(
      limb(
        [
          [16, 33.6, z * 6.4],
          [11, 37.4, z * 7],
          [3, 39.6, z * 5.6],
        ],
        (u) =>
          1.5 - 1.1 * Math.sin(Math.PI * Math.min(1, u * 1.2)) * 0.5 + 0.3 * u,
        6,
        6
      ),
      FOSSIL
    );
  }
  s.add(
    limb(
      [
        [-2, 24.6, 0],
        [3.4, 24, 0],
        [8, 25.4, 0],
      ],
      (u) => 1.4 + 0.5 * Math.sin(Math.PI * u),
      5,
      7
    ),
    FOSSIL
  );
  // The legs.
  for (const [z, hip, knee, heel, foot] of [
    [1, [-4, 33, 5], [8.6, 25.4, 13], [-0.8, 12.6, 17], [3.4, 2.4, 17]],
    [-1, [-4, 33, -5], [4, 21.6, -13.4], [-13.4, 13, -17], [-9.8, 2.4, -17]],
  ] as [number, At, At, At, At][]) {
    shank(s, hip, knee, 2.6, 1.4 * Math.abs(z), 9);
    shank(s, knee, heel, 2, 0.8, 8);
    shank(
      s,
      [knee[0] - 1.8, knee[1] - 2, knee[2] + z * 1.4],
      [heel[0] - 1, heel[1] + 1, heel[2] + z],
      0.7,
      -0.8,
      5,
      0
    );
    for (const k of [-1.35, 0, 1.35])
      shank(
        s,
        [heel[0], heel[1], heel[2] + k],
        [foot[0], foot[1], foot[2] + k * 1.15],
        1.15,
        0,
        6,
        0
      );
    s.within(foot, [0, 0, 0], () => rexFoot(s));
  }
  // His head, roaring.
  both(
    s,
    glow,
    [33.4, 52.4, 0],
    [0, 0.16, -0.14],
    () => rexHead(s, glow, 0.62),
    21
  );

  rubble(
    s,
    [
      [-19, -20, 3.4],
      [-8, 21.5, 2.6],
      [7, -27, 3.8],
      [1, -29, 2.2],
      [-24, 19, 4.2],
      [-29, 17, 2.2],
    ],
    2
  );
  s.sand(SANDS, [
    [-15, -17, 7, 5, 1.6],
    [-2, 17, 7, 5, 1.6],
    [6, -27, 9, 5, 1.4],
    [-25, 19, 9, 6, 1.6],
  ]);
  return {
    body: s.done({ cell: 1, shade: [0.34, 0.27, 0.22], damp: 1.2 }),
    glow: glow.bare(),
  };
}

// --------------------------------------------------------- the long neck

/** Up the tail and along the back; under the belly along z. */
function longneckbones(): Model {
  const s = new Sculpt();
  const [tail, back] = BONES_FOOTPRINTS.longneckbones.ramps;
  // The tail is still in its rock, up to where it lifts clear.
  s.within([tail.x, 0, tail.z], [0, -tail.yaw, 0], () =>
    s.add(
      bank(tail, {
        k1: 0.56,
        under: 0.3,
        seed: 5,
        flare: 0.5,
        rough: 2.2,
        lean: 9,
        nu: 16,
        nv: 12,
      }),
      OCHRE
    )
  );
  /** The back's bones, side by side: broad wings to drive on. */
  const slab = (long: number, wide: number, i: number) => {
    s.add(
      bend(
        beam(wide, 1.3, long * 0.96, { seg: 4, worn: 0.22 }).rotateY(
          Math.PI / 2
        ),
        (v) => {
          const a = Math.abs(v.z) / (wide / 2);
          v.x *= 1 - 0.42 * smooth(0.45, 1, a) + 0.05 * Math.sin(i * 7);
          v.x -= 0.7 * smooth(0.3, 1, a);
          if (v.y < 0) v.y -= 0.9 * (1 - a);
        }
      ),
      FOSSIL,
      [0, -0.55, 0]
    );
    // The low ridge down the middle.
    s.add(
      lathe(
        [
          [0, -1],
          [1, -0.1],
          [0, 1],
        ],
        6,
        1.2
      ),
      FOSSIL,
      [0.1 * long, 0.02, 0],
      [0.42, long * 0.6, 1.1],
      [0, 0, Math.PI / 2]
    );
  };
  const spines = (h: number, wide: number, long: number) => {
    for (const z of [-1, 1])
      s.add(
        beam(h, long * 0.46, 0.8, {
          worn: 0.35,
          seg: 1,
          taper: (u) => 1.1 - 0.35 * u,
        }),
        FOSSIL,
        [-0.24 * h, h * 0.42 - 0.6, z * (wide / 2 + 0.5 + h * 0.16)],
        1,
        [z * 0.34, 0, Math.PI / 2 + 0.3]
      );
  };
  const n = 17;
  pave(s, tail, n, (i, k, long) => {
    const wide = 11.4 + 2.8 * smooth(0, 0.5, k);
    slab(long, wide, i);
    spines(0.9 + 2.6 * smooth(0.1, 0.9, k), wide, long);
    if (k > 0.5)
      s.add(
        drum(1.7, 1.7, long * 0.86, 7),
        FOSSIL,
        [0, -2.3, 0],
        [1, 1, 1.3],
        [0, 0, Math.PI / 2]
      );
  });
  pave(s, back, 8, (i, k, long) => {
    slab(long, 14.2, i + 3);
    spines(3.6 - 1.4 * k, 14.2, long);
    s.add(
      drum(1.9, 1.9, long * 0.86, 7),
      FOSSIL,
      [0, -2.4, 0],
      [1, 1, 1.4],
      [0, 0, Math.PI / 2]
    );
  });
  // What holds the bones together, under them.
  for (const [r, k0] of [
    [tail, 0.4],
    [back, 0],
  ] as const)
    s.within([r.x, r.base ?? 0, r.z], [0, -r.yaw, 0], () =>
      s.add(
        sheet(
          (u, v) => {
            const k = k0 + (1 - k0) * u;
            return [
              (k - 0.5) * r.long,
              r.high * rise(k) - 0.62,
              (0.5 - v) * 11,
            ];
          },
          10,
          2,
          { thick: 0.7 }
        ),
        patchy(0x8d6236, 0xb08450, 2)
      )
    );
  // Ribs, hung from the ends of the wings: a great barrel over the way.
  for (let i = 0; i < 10; i += 1) {
    const x = -8.6 + i * 2.9;
    const w = Math.sin(Math.PI * (0.22 + 0.062 * i));
    const y = 21 - (x < -4 ? 0.36 * (-4 - x) : 0);
    for (const z of [-1, 1])
      s.add(
        limb(
          [
            [x + 0.4, y, z * 5.6],
            [x + 0.1, y - 0.3, z * 8.6],
            [x - 0.5, y - 3.4, z * (9.6 + 1.2 * w)],
            [x - 0.4, 14.6, z * (8.4 + 1.6 * w)],
            [x + 0.6, 12.6 - 0.4 * w, z * 4.6],
          ],
          (u) => 0.78 * (1 - 0.4 * u),
          7,
          5
        ),
        FOSSIL
      );
  }
  // Legs like tree trunks.
  for (const z of [-1, 1]) {
    for (const [x, hip] of [
      [-9.4, 18],
      [17.4, 18.6],
    ]) {
      const isFore = x > 0;
      shank(
        s,
        [x + (isFore ? 1 : 1.4), hip, z * 10],
        [x + (isFore ? -1 : 0.6), 10.6, z * 14],
        2.7,
        0,
        8
      );
      shank(
        s,
        [x + (isFore ? -1 : 0.6), 10, z * 14],
        [x, 3.6, z * 14.4],
        2.1,
        0,
        8
      );
      shank(s, [x - 0.4, 10, z * 15.6], [x - 0.8, 3.6, z * 15.8], 0.9, 0, 5, 0);
      s.add(
        lathe(
          [
            [3.5, -0.6],
            [3.3, 0.8],
            [2.5, 2.8],
            [0, 3.4],
          ],
          9
        ),
        FOSSIL,
        [x + 0.2, 0, z * 14.4],
        [1.1, 1, 1]
      );
      for (const a of [-0.7, -0.1, 0.5])
        s.add(
          ball(6, 4),
          TOOTH,
          [x + 0.2 + 3.7 * Math.cos(a), 0.7, z * 14.4 + 3.4 * Math.sin(a)],
          [1.1, 0.9, 0.7],
          [0, -a, 0]
        );
    }
    // Shoulder blade and hip bone, on the outside of the barrel.
    s.add(
      limb(
        [
          [19, 15.6, z * 10.4],
          [16.6, 20, z * 10.2],
          [13, 24.6, z * 8.8],
        ],
        (u) => 1.5 + 0.7 * u,
        5,
        6
      ),
      FOSSIL
    );
    s.add(
      ball(10, 7),
      FOSSIL,
      [-8.2, 19.4, z * 9.2],
      [5, 3.4, 1.2],
      [z * 0.3, 0, 0.2]
    );
  }
  // The neck: out from under the end of the back, aside, and up.
  const neck = strung(
    [
      [17, 18.6, -1.6],
      [23, 18.6, -5],
      [29, 21, -11],
      [33, 27, -18],
      [34.6, 36, -24],
      [36, 46, -28],
      [39, 54.4, -30.6],
      [42.6, 58.6, -31.6],
    ],
    (u) => 4 - 1.3 * u
  );
  for (const b of neck)
    s.within(b.at, [0, b.yaw, b.lift], () =>
      vertebra(
        s,
        2 - 0.95 * b.u,
        3.6 - 1.2 * b.u,
        2.4 - 1.2 * b.u,
        2.6 - 1.7 * b.u
      )
    );
  // Its small head, with the nose high up on its brow.
  s.within(
    [43.4, 60, -31.8],
    [0, -0.35, -0.42],
    () => {
      const { g, skin } = cranium({
        half: keys([
          [0, 0.17],
          [0.3, 0.21],
          [0.62, 0.17],
          [1, 0.2],
        ]),
        top: keys([
          [0, 0.24],
          [0.3, 0.46],
          [0.46, 0.42],
          [0.64, 0.17],
          [1, 0.13],
        ]),
        lip: keys([
          [0, -0.16],
          [0.25, -0.1],
          [0.5, 0],
          [1, 0],
        ]),
        holes: [
          { u: 0.2, v: 0.25, ru: 0.12, rv: 0.09, rim: 0.03 },
          { u: 0.31, v: 0.45, ru: 0.09, rv: 0.07 },
        ],
        nu: 14,
        nv: 12,
        thick: 0.035,
      });
      s.add(g, FOSSIL);
      for (const z of [0, 1])
        for (let i = 0; i < 5; i += 1) {
          const p = skin(z, 0.66 + i * 0.062);
          s.add(drum(0.012, 0.022, 0.11, 5), TOOTH, [
            p[0],
            p[1] - 0.04,
            p[2] * 0.92,
          ]);
        }
      for (const z of [-1, 1])
        s.add(
          beam(0.86, 0.09, 0.05, {
            seg: 5,
            worn: 0.3,
            curve: (u) => [0, z * (0.17 - 0.06 * Math.sin(u * 3) + 0.01 * u)],
          }),
          FOSSIL,
          [0.5, -0.2, 0],
          1,
          [0, 0, -0.16]
        );
    },
    11
  );
  // The end of the tail, a whip along the sand.
  for (const b of strung(
    [
      [-57.8, 0.1, 4],
      [-55.6, 0.8, 9],
      [-47, 0.9, 13],
      [-38, 0.8, 15],
      [-29, 0.6, 20],
      [-25, 0.4, 27],
    ],
    (u) => 2.9 - 1.2 * u
  ))
    s.within(b.at, [0, b.yaw, 0], () =>
      s.add(
        drum(1, 0.8, 1, 6),
        FOSSIL,
        [0, 0, 0],
        [1.1 - 0.75 * b.u, 2.4 - 1 * b.u, 1.2 - 0.8 * b.u],
        [0, 0, -Math.PI / 2]
      )
    );
  rubble(
    s,
    [
      [-28, -17, 3.6],
      [-22, -20, 2.2],
      [-12, 21, 2.4],
      [24, 20, 3.4],
      [28, 17, 1.9],
      [-44, -14, 2.5],
    ],
    4
  );
  s.sand(SANDS, [
    [-9, 14, 6, 6, 1.1],
    [-9, -14, 6, 6, 1.1],
    [17.6, 14, 6, 6, 1.1],
    [17.6, -14, 6, 6, 1.1],
    [-30, -16, 10, 6, 1.6],
    [25, 19, 8, 5, 1.2],
  ]);
  return {
    body: s.done({ cell: 1, shade: [0.34, 0.27, 0.22], damp: 1.2 }),
  };
}

// ------------------------------------------------------------ the skull

/** In at the jaws, down the length of it and out where the neck was. */
function dinoskull(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const LONG = 58;
  const X0 = -25;
  const { g, skin } = cranium({
    half: keys([
      [0, 0.262],
      [0.2, 0.3],
      [0.42, 0.262],
      [0.62, 0.222],
      [0.86, 0.212],
      [1, 0.2],
    ]),
    top: keys([
      [0, 0.44],
      [0.16, 0.56],
      [0.34, 0.585],
      [0.5, 0.5],
      [0.76, 0.47],
      [1, 0.43],
    ]),
    lip: keys([
      [0, -0.04],
      [0.19, -0.04],
      [0.3, 0.06],
      [0.4, 0.2],
      [0.6, 0.235],
      [0.8, 0.27],
      [1, 0.29],
    ]),
    holes: [
      { u: 0.19, v: 0.12, ru: 0.1, rv: 0.062, rim: 0.012 },
      { u: 0.235, v: 0.31, ru: 0.085, rv: 0.055, rim: 0.03 },
      { u: 0.21, v: 0.52, ru: 0.095, rv: 0.085, rim: 0.012 },
      { u: 0.17, v: 0.69, ru: 0.06, rv: 0.036, rim: 0.008 },
      { u: 0.3, v: 0.9, ru: 0.07, rv: 0.036, rim: 0.012 },
    ],
    nu: 34,
    nv: 40,
    thick: 0.03,
    blunt: 0.4,
  });
  both(
    s,
    glow,
    [X0, 0, 0],
    [0, 0, 0],
    () => {
      s.add(g, FOSSIL);
      for (const z of [-1, 1]) {
        const u = z > 0 ? 0 : 1;
        // Teeth like tusks down both sides, and small ones over the way in.
        for (let i = 0; i < 11; i += 1) {
          const t = 0.42 + 0.047 * i;
          const p = skin(u, t);
          fang(
            s,
            [p[0], p[1] + 0.012, p[2] * 0.965],
            [0.07, 0.1, 0.085, 0.13, 0.1, 0.14, 0.11, 0.15, 0.1, 0.12, 0.085][
              i
            ],
            0.021,
            -1
          );
        }
        for (const [t, k] of [
          [0.955, 0.055],
          [0.985, 0.05],
          [0.998, 0.045],
        ]) {
          const p = skin(u, t);
          fang(s, [p[0] - 0.008, p[1] + 0.01, p[2] * 0.93], k, 0.016, -1);
        }
        // Horns over the eyes.
        s.add(
          limb(
            [
              [0.36, 0.5, z * 0.17],
              [0.35, 0.6, z * 0.22],
              [0.28, 0.72, z * 0.3],
              [0.22, 0.76, z * 0.36],
            ],
            (u1) => 0.055 * (1 - u1) ** 0.8 + 0.002,
            9,
            9
          ),
          FOSSIL
        );
        glare(glow, [0.312, 0.425, z * 0.2], 0.03, -z * 1.35);
      }
      // The end of its nose.
      s.add(ball(14, 8), FOSSIL, [0.985, 0.335, 0], [0.024, 0.052, 0.105]);
      // Bumps down its nose.
      for (let i = 0; i < 5; i += 1)
        s.add(
          ball(8, 6),
          FOSSIL,
          [0.58 + 0.08 * i, 0.482 - 0.01 * i, 0],
          [0.036, 0.022 + 0.006 * Math.sin(i * 2), 0.02]
        );
    },
    LONG
  );
  // The lower jaw, in the sand to its teeth; drive over its chin.
  for (const z of [-1, 1]) {
    const jaw = (u: number): At => [
      -8 + 41 * u,
      1.6 + 2.4 * (1 - u) ** 2 - 2.4 * smooth(0.86, 1, u),
      z * (15.2 - 2.4 * u),
    ];
    s.add(
      beam(41, 5.4, 2.3, {
        seg: 10,
        worn: 0.35,
        curve: (u) => [jaw(u)[1], jaw(u)[2]],
        taper: (u) => 1 - 0.3 * u,
      }),
      FOSSIL,
      [12.5, 0, 0]
    );
    for (let i = 0; i < 10; i += 1) {
      if (z > 0 ? i === 4 : i === 7) continue;
      const u = 0.3 + 0.068 * i;
      const p = jaw(u);
      fang(
        s,
        [p[0], p[1] + 2, p[2]],
        [3.6, 5, 4.2, 6.2, 4.6, 6, 4.4, 6.4, 4.4, 5][i],
        1.15,
        1
      );
    }
    s.add(ball(12, 8), FOSSIL, [-9.5, 3.4, z * 15.2], [3.6, 3.8, 2.3]);
  }
  s.add(
    limb(
      [
        [31, -0.4, -13],
        [36, -0.5, -7],
        [37.4, -0.5, 0],
        [36, -0.5, 7],
        [31, -0.4, 13],
      ],
      1.35,
      12,
      7
    ),
    FOSSIL
  );
  // Two bones of the neck, fallen away behind.
  s.within([-33, 3.6, 20], [0.3, 0.7, 0.25], () => vertebra(s, 4, 6, 4.4, 4.6));
  s.within([-37, 1.7, -21], [1.2, -0.4, 0.2], () =>
    vertebra(s, 2.8, 4.6, 3, 3)
  );
  // Its rock, still over the crown of it on one side.
  rubble(
    s,
    [
      [-17, 21, 4.6],
      [-24, -20.6, 4],
      [2, -20.6, 3.4],
      [8, 20.4, 2.8],
      [-10, -20.6, 2.4],
      [34, 18.6, 2.2],
    ],
    7
  );
  s.sand(SANDS, [
    [-17, 19, 9, 6, 3],
    [-19, -19, 10, 6, 2.8],
    [6, -17.5, 14, 4.4, 1.8],
    [10, 17.6, 14, 4.6, 1.8],
    [30, 14.6, 7, 4, 1.4],
    [30, -14.8, 7, 4, 1.4],
    [-34, 20, 7, 6, 1.4],
  ]);
  return {
    body: s.done({ cell: 1, shade: [0.32, 0.25, 0.2], damp: 1.2 }),
    glow: glow.bare(),
  };
}

// -------------------------------------------------------------- the nest

const SHELLS = [
  [0xe4d6b4, 0x7c4a28],
  [0x9fb5a2, 0x3e5648],
  [0xd9b98a, 0x6c3a22],
  [0xc9cfc0, 0x5a5a3e],
].map((l) => l.map((x) => new Color(x)));
const shell = (kind: number): Tint => {
  const [pale, dark] = SHELLS[kind % 4];
  return (c, x, y, z) =>
    c
      .copy(pale)
      .lerp(dark, 0.3 * smooth(0.45, 0.8, fbm(x / 2 + kind * 7, y / 2, z / 2)));
};
/** Speckles on what was added since triangle `from`. */
function speckle(
  s: Sculpt,
  n: number,
  kind: number,
  size: number,
  from: number,
  isOff: (p: Vector3) => boolean = () => false
): void {
  const dark = SHELLS[kind % 4][1].getHex();
  s.scatter(
    n,
    kind + 3,
    (p) => !isOff(p),
    (p, up, roll) =>
      s.stand(
        lathe(
          [
            [1, -0.03],
            [0, 0.07],
          ],
          6,
          1.5
        ),
        dark,
        p,
        up,
        [size * (0.3 + roll() ** 2), size, size * (0.3 + 0.8 * roll() ** 2)],
        roll() * 6
      ),
    from
  );
}
/** An egg on its blunt end, 1 in radius and 2.5 high, its foot at 0. */
const egg = (w = 16, h = 14) =>
  bend(ball(w, h), (v) => {
    const k = 1 - 0.13 * v.y - 0.06 * v.y * v.y;
    v.set(v.x * k, (v.y + 1) * 1.25, v.z * k);
  });

function dinonest(): Model {
  const s = new Sculpt();
  const glow = new Sculpt();
  const roll = dice(77);
  const [slab] = BONES_FOOTPRINTS.dinonest.ramps;
  s.within([slab.x, 0, slab.z], [0, -slab.yaw, 0], () =>
    s.add(
      bank(slab, {
        under: 0.05,
        half: 7.4,
        seed: 9,
        flare: 0.3,
        nu: 18,
        lean: 2,
      }),
      OCHRE
    )
  );
  /** Not in the way in, nor on the slab. */
  const isOpen = (a: number, r: number, half: number) => {
    const z = Math.abs(Math.sin(a) * r);
    return z < half;
  };
  // The bank round it.
  for (const side of [-1, 1])
    s.add(
      sheet(
        (u, v) => {
          const a = side * (0.42 + (Math.PI - 0.84) * (side > 0 ? 1 - u : u));
          const r = 21.6 + 15 * v;
          const end = smooth(0, 0.09, u) * smooth(1, 0.91, u);
          const y =
            -0.5 +
            3.6 *
              Math.sin(Math.PI * v) ** 0.8 *
              end *
              (0.75 + 0.5 * noise(a * 4, v * 3, 5));
          return [Math.cos(a) * r, y, Math.sin(a) * r];
        },
        30,
        6,
        { thick: 0 }
      ),
      patchy(SANDS, 0x9a6d3a, 3, 0.3)
    );
  // Branches laid round and round, long turned to stone.
  const STICK = [0x6b4a2c, 0x85623c, 0x563a24, 0x9a7a4e];
  for (let i = 0; i < 104; i += 1) {
    const a = roll() * Math.PI * 2;
    const r = 22.8 + 12.4 * roll();
    const long = 7 + 7 * roll();
    if (isOpen(a, r - 1, 9.6 + long * 0.42)) continue;
    const y = 0.8 + 2.7 * Math.sin((Math.PI * (r - 21.6)) / 15) + 0.9 * roll();
    const thick = 0.8 + 0.8 * roll();
    s.add(
      beam(long, thick, thick, {
        worn: 0.3,
        taper: (u) => 1 - 0.5 * u,
      }),
      STICK[i % 4],
      [Math.cos(a) * r, y, Math.sin(a) * r],
      1,
      [0, -a - Math.PI / 2 + 0.7 * (roll() - 0.5), 0.3 * (roll() - 0.5)]
    );
  }
  // The eggs.
  NEST_EGGS.forEach((e, i) => {
    const a = Math.atan2(e.z, e.x);
    if (i === 0) return hatching(s, glow, e.x, e.z);
    const from = s.triangles;
    s.add(egg(), shell(i), [e.x, 0.1, e.z], e.r, [
      0.16 * Math.sin(a + i * 2),
      i * 1.7,
      -0.14 * Math.cos(a + i * 2),
    ]);
    speckle(s, 44, i, 0.9, from);
  });
  // Shell of one that has gone already.
  for (const [x, z, t, r] of [
    [14, 13.6, 0.4, 2.6],
    [-9, -14, 2.2, 2],
    [36, 15, 1, 2.2],
  ])
    s.add(
      sheet(
        (u, v) => {
          const a = u * 2.6;
          const b = 0.2 + v * (1.1 + 0.35 * noise(u * 6, 3, t));
          return [
            Math.cos(a) * Math.sin(b) * r,
            r * 0.42 - Math.cos(b) * r * 0.42,
            Math.sin(a) * Math.sin(b) * r,
          ];
        },
        9,
        4,
        { thick: 0.16 }
      ),
      shell(0),
      [x, 0, z],
      1,
      [0, t, 0]
    );
  rubble(
    s,
    [
      [-38, 13, 3],
      [-31, 17, 2.4],
      [-40, -12.6, 2.4],
      [35, -17, 2.8],
    ],
    5
  );
  return {
    body: s.done({ cell: 0.85, shade: [0.32, 0.25, 0.2] }),
    glow: glow.bare(),
  };
}

/** The one that is opening: a dark hole with an eye in it, and claws over its
 *  edge. It looks into the middle of the nest and out of the way in. */
function hatching(s: Sculpt, glow: Sculpt, x: number, z: number) {
  const R = 5.6;
  const TALL = R * 2.5;
  const shape = (u: number, y: number): At => {
    // y from -1 to 1 up it.
    const r = Math.sqrt(Math.max(0, 1 - y * y)) * (1 - 0.13 * y - 0.06 * y * y);
    const t = u * Math.PI * 2;
    return [Math.cos(t) * r * R, ((y + 1) / 2) * TALL, -Math.sin(t) * r * R];
  };
  // Facing +x, the hole is round u = 0.5 turned to the front.
  const [HU, HY] = [0.5, 0.2];
  const jag = (u: number, y: number) => {
    const d = Math.atan2((y - HY) * 1.4, (u - HU) * 6);
    return 1 + 0.26 * Math.sin(d * 7) + 0.16 * Math.sin(d * 11 + 1);
  };
  const off = (u: number, y: number) =>
    Math.hypot((u - HU) / 0.17, (y - HY) / 0.4) / jag(u, y);
  const K = NEST_EGGS[0].r / R;
  both(
    s,
    glow,
    [x, 0.1, z],
    [0, 2.6, 0],
    () => {
      s.add(
        sheet(
          (u, v) => {
            let [p, y] = [u, -Math.cos(v * Math.PI)];
            const d = off(p, y);
            if (d > 0.72 && d < 1.3) {
              p = HU + (p - HU) / d;
              y = HY + (y - HY) / d;
            }
            return shape(p, y);
          },
          40,
          26,
          {
            thick: 0.34,
            isLoop: true,
            keep: (u, v) => off(u, -Math.cos(v * Math.PI)) > 0.92,
          }
        ),
        shell(1)
      );
      // Cracks running from it.
      for (const [u0, y0, u1, y1] of [
        [0.38, 0.42, 0.24, 0.62],
        [0.61, 0.46, 0.72, 0.7],
        [0.35, 0.06, 0.2, -0.06],
        [0.64, 0.02, 0.8, -0.16],
        [0.5, 0.58, 0.47, 0.84],
      ])
        s.add(
          limb(
            [0, 0.25, 0.5, 0.75, 1].map((k): At => {
              const p = shape(
                u0 + (u1 - u0) * k + 0.018 * Math.sin(k * 15),
                y0 + (y1 - y0) * k + 0.05 * Math.sin(k * 11 + u0 * 9)
              );
              return [p[0] * 1.004, p[1], p[2] * 1.004];
            }),
            [0.16, 0.03],
            8,
            4
          ),
          0x1c120c
        );
      // Dark inside, and somebody in there.
      s.add(ball(12, 9), 0x120c0a, [0.6, 7.4, 0], [4.2, 6, 4.4]);
      const SKIN = patchy(0x3f5a34, 0x7c8a3c, 0.8, 0.3);
      s.add(ball(16, 12), SKIN, [-2.7, 8.3, 0.2], [2.1, 2.5, 3]);
      s.add(
        limb(
          [
            [-3.9, 9.9, 2.1],
            [-4.75, 10.5, 0.4],
            [-4.1, 10.1, -1.5],
          ],
          (u) => 0.42 + 0.3 * Math.sin(Math.PI * u),
          7,
          6
        ),
        SKIN
      );
      s.add(ball(14, 10), 0x16100a, [-4.05, 8.6, 0.3], [1.05, 1.55, 1.75]);
      glare(glow, [-4.45, 8.6, 0.3], 1.45, Math.PI);
      glow.add(ball(6, 4), 0xffffff, [-5.3, 9.2, 0.85], 0.24);
      // Three claws over the edge.
      for (const k of [-1, 0, 1])
        s.add(
          limb(
            [
              [-3.6, 4.2, k * 1 - 0.4],
              [-5.2, 5.1, k * 1.1 - 0.4],
              [-6.1, 4.5, k * 1.15 - 0.4],
              [-6.2, 3.3, k * 1.15 - 0.4],
            ],
            (u) => 0.5 * (1 - u ** 3) + 0.05,
            8,
            6
          ),
          (c, px, py, pz, nx, ny, nz) => {
            SKIN(c, px, py, pz, nx, ny, nz);
            if (py < 4.3) c.set(0x2a2018);
          }
        );
    },
    K
  );
}

/** What stands there. */
export const BONES_MODELS: Readonly<
  Record<(typeof BONES_MARKS)[number], () => Model>
> = { trexbones, longneckbones, dinoskull, dinonest };

// ----------------------------------------------------------------- props

function fern(): Model {
  const s = new Sculpt();
  const roll = dice(21);
  // Fronds in a crown, each a leaf cut to the rib; the outer ones lie lower.
  for (let i = 0; i < 8; i += 1) {
    const a = i * 2.4;
    const isIn = i < 3;
    const long = (isIn ? 2.4 : 2.9) * (0.85 + 0.3 * roll());
    const up = isIn ? 1.05 : 0.62;
    const SEG = 23;
    s.within([Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12], [0, -a, 0], () =>
      s.add(
        strap(
          [
            [0, -0.1, 0],
            [0.2 * long, 0.62 * up * long, 0],
            [0.52 * long, 0.86 * up * long, 0.05 * long],
            [0.84 * long, 0.66 * up * long, 0.1 * long],
            [long, 0.32 * up * long, 0.12 * long],
          ],
          (u) =>
            (Math.round(u * SEG) % 2 ? 1 : 0.2) *
            0.24 *
            long *
            Math.sin(Math.PI * Math.min(1, 0.06 + 0.94 * u)) ** 0.8 *
            (u < 0.16 ? 0.25 : 1),
          SEG,
          0.05
        ),
        (c, x, y) =>
          c
            .lerpColors(LEAF, TIP, smooth(0.2, 1, x / long))
            .multiplyScalar(0.7 + 0.35 * smooth(0, long * 0.6, y))
      )
    );
  }
  // Young ones, still rolled up.
  for (let i = 0; i < 3; i += 1) {
    const a = 0.9 + i * 2.1;
    const h = 1.7 - 0.3 * i;
    s.within([Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3], [0, -a, 0], () =>
      s.add(
        limb(
          Array.from({ length: 13 }, (_, k): At => {
            if (k < 4) return [0.05 * k, -0.1 + (h * k) / 3.4, 0];
            const t = Math.PI - (k - 4) * 0.72;
            const r = 0.34 - 0.032 * (k - 4);
            return [0.5 + Math.cos(t) * r, h + Math.sin(t) * r, 0];
          }),
          [0.09, 0.05],
          16,
          4
        ),
        0x9a8c3e
      )
    );
  }
  s.add(rock(3, 1, 8), 0x4c3a24, [0, 0, 0], [0.45, 0.3, 0.45]);
  return { body: s.done({ cell: 0.24, shade: [0.24, 0.3, 0.2] }) };
}
const LEAF = new Color(0x33502c);
const TIP = new Color(0x7f9450);

function dinoegg(): Model {
  const s = new Sculpt();
  s.add(egg(14, 11), shell(0), [0, 0, 0], 1.02, [0.14, 0, -0.18]);
  speckle(s, 46, 0, 0.2, 0);
  // It sits in a wisp of nest.
  for (let i = 0; i < 9; i += 1) {
    const a = i * 0.72;
    s.add(
      beam(1.5, 0.15, 0.15, {
        worn: 0.3,
        curve: (u) => [-0.12 * (2 * u - 1) ** 2, 0],
      }),
      [0x6b4a2c, 0x85623c, 0x9a7a4e][i % 3],
      [Math.cos(a) * 0.98, 0.16 + 0.12 * (i % 2), Math.sin(a) * 0.98],
      1,
      [0, -a - Math.PI / 2 + 0.3 * Math.sin(i * 5), 0.12 * Math.sin(i * 3)]
    );
  }
  s.add(heap(1.5, 1.4, 0.3, 3, 10), SANDS);
  return { body: s.done({ cell: 0.22, shade: [0.32, 0.26, 0.22] }) };
}

/** What lies about there, by the dozen: about 1 to 2 in radius at size 1. */
export const BONES_PROPS: Readonly<Record<"fern" | "dinoegg", () => Model>> = {
  fern,
  dinoegg,
};
