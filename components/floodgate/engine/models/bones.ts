import { Color, Vector3, type BufferGeometry } from "three";
import {
  along,
  ball,
  bend,
  blob,
  drum,
  fbm,
  limb,
  noise,
  Sculpt,
  smooth,
  type At,
  type Tint,
} from "@/components/tides-out/engine/models/kit";
import { bar, centred, finish, sheet } from "./kit";

/** Old bones, for the ground to keep. Built big, then brought to size. */

const PI = Math.PI;

const BONE: Tint = (c, x, y, z, _nx, ny) => {
  c.set(0xf0e2bf).lerp(
    new Color(0xc79a5e),
    0.85 * smooth(0.42, 0.75, fbm(x * 0.9 + 4, y * 0.9, z * 0.9))
  );
  c.lerp(new Color(0x9a6d3c), 0.5 * smooth(0.2, -0.9, ny));
};
const HOLLOW = 0x2e1c10;
const TOOTH: Tint = (c, _x, y) =>
  c.set(0xfff3d2).lerp(new Color(0xb98548), smooth(-0.1, 0.45, y));

const bony = (s: Sculpt, half = 1) =>
  centred(
    finish(s, { cell: 0.26, grain: 0.24, shade: [0.4, 0.27, 0.17] }),
    half
  );

/** A row of back bones along `points`, each with its fin on top. */
function spine(
  s: Sculpt,
  points: readonly At[],
  n: number,
  size: (u: number) => number,
  fin: (u: number) => number
): void {
  const at = along(points, n + 1);
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [at[i], at[i + 1]];
    const u = i / Math.max(1, n - 1);
    const r = size(u);
    const mid: At = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const gone = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const long = gone.length();
    const yaw = Math.atan2(-gone.z, gone.x);
    const lift = Math.atan2(gone.y, Math.hypot(gone.x, gone.z));
    s.within(mid, [0, yaw, lift], () => {
      s.add(drum(r, r, long * 0.72, 7), BONE, [0, 0, 0], 1, [0, 0, PI / 2]);
      const f = fin(u);
      if (f > 0.02)
        bar(
          s,
          [0, r * 0.7, 0],
          [-f * 0.35, r + f, 0],
          long * 0.5,
          r * 0.45,
          BONE,
          {
            taper: (k) => 1.1 - 0.4 * k,
          }
        );
      s.add(
        ball(4, 3),
        BONE,
        [0, r * 0.3, 0],
        [long * 0.24, r * 0.28, r * 1.75]
      );
    });
  }
}

/** One pair of ribs hanging from `at`: out, round, and in again below. */
function ribs(
  s: Sculpt,
  at: At,
  wide: number,
  deep: number,
  thick: number,
  sweep: number,
  close = 0.5
): void {
  for (const z of [-1, 1])
    s.add(
      limb(
        [
          [at[0], at[1], at[2] + z * 0.1],
          [at[0] - sweep * 0.2, at[1] + 0.04 * deep, at[2] + z * wide * 0.62],
          [at[0] - sweep * 0.5, at[1] - 0.32 * deep, at[2] + z * wide],
          [at[0] - sweep * 0.8, at[1] - 0.72 * deep, at[2] + z * wide * 0.9],
          [at[0] - sweep, at[1] - deep, at[2] + z * wide * close],
        ],
        (u) => thick * (0.85 + 0.35 * Math.sin(u * PI)) * (1 - 0.35 * u),
        8,
        4
      ),
      BONE
    );
}

/** A long bone with a knuckle at both ends. */
function shank(s: Sculpt, a: At, b: At, r: number): void {
  const m: At = [
    (a[0] + b[0]) / 2 + 0.03,
    (a[1] + b[1]) / 2,
    (a[2] + b[2]) / 2,
  ];
  s.add(
    limb([a, m, b], (u) => r * (1 + 0.55 * Math.abs(2 * u - 1) ** 3), 6, 6),
    BONE
  );
  for (const p of [a, b]) s.add(ball(7, 5), BONE, p, r * 1.55);
}

interface SkullLook {
  /** Along it, 0 the back to 1 the nose: half width, top and bottom. */
  half: (t: number) => number;
  top: (t: number) => number;
  low: (t: number) => number;
  long: number;
  /** Is there bone here? `up`: 1 the top, 0 the side, −1 below. */
  keep: (t: number, up: number) => boolean;
  /** 1 round, less is boxier. */
  square?: number;
}
/** A hollow skull along +x with real holes in it. */
function skull(
  s: Sculpt,
  { half, top, low, long, keep, square = 0.75 }: SkullLook,
  nu = 22,
  nv = 15
): void {
  const at =
    (k: number) =>
    (u: number, v: number): At => {
      const a = u * PI * 2;
      // The back of it closes in, but for the hole the neck goes to.
      const shut = 0.3 + 0.7 * Math.sqrt(1 - (1 - Math.min(1, v / 0.13)) ** 2);
      const [c, d] = [Math.cos(a) * shut, Math.sin(a) * shut];
      const [hi, lo] = [top(v), low(v)];
      const y =
        (hi + lo) / 2 +
        ((hi - lo) / 2) * Math.sign(d) * Math.abs(d) ** square * k;
      const z = half(v) * Math.sign(c) * Math.abs(c) ** square * k;
      return [v * long, y, z];
    };
  s.add(
    sheet(at(1), nu, nv, {
      thick: 0.12,
      isLoop: true,
      keep: (u, v) => keep(v, Math.sin(u * PI * 2)),
      angle: 0.9,
    }),
    BONE
  );
  // The dark inside, so that the holes are holes.
  s.add(sheet(at(0.8), 10, 8, { thick: 0, isLoop: true, angle: 1.5 }), HOLLOW);
}

export function trex(): BufferGeometry {
  const s = new Sculpt();
  const at: At = [1.1, 1.75, 0];
  s.within(at, [0, 0, 0.1], () => {
    const long = 4.4;
    const half = (t: number) =>
      (0.98 - 0.12 * Math.abs(t - 0.2) - 0.5 * smooth(0.28, 0.62, t)) *
      Math.sqrt(1 - 0.8 * smooth(0.86, 1.02, t));
    const top = (t: number) =>
      1.62 -
      0.12 * smooth(0.25, 0, t) -
      0.42 * smooth(0.3, 0.5, t) +
      0.1 * smooth(0.5, 0.75, t) -
      0.85 * smooth(0.8, 1.02, t);
    const low = (t: number) =>
      -0.16 + 0.12 * Math.sin(t * 5) + 0.1 * smooth(0.9, 1, t);
    skull(s, {
      long,
      half,
      top,
      low,
      square: 0.62,
      keep: (t, up) => {
        const isSide = Math.abs(up) < 0.86;
        if (!isSide) return true;
        const y = up;
        const hole = (a: number, b: number, c: number, d: number) =>
          t > a && t < b && y > c && y < d;
        // Behind the eye, the eye, the great window before it, the nostril.
        return !(
          hole(0.05, 0.17, -0.5, 0.7) ||
          hole(0.23, 0.36, 0.0, 0.8) ||
          hole(0.42, 0.62, -0.45, 0.65) ||
          hole(0.86, 0.93, 0.1, 0.8)
        );
      },
    });
    // Heavy brows.
    for (const z of [-1, 1])
      s.add(
        blob(3, 2, 0.4),
        BONE,
        [long * 0.3, 1.34, z * 0.72],
        [0.5, 0.2, 0.22],
        [0, z * 0.25, -0.15]
      );
    // Teeth, big ones to the front.
    const teeth = (
      n: number,
      x0: number,
      x1: number,
      place: (x: number) => [number, number],
      dir: number,
      big: number
    ) => {
      for (let i = 0; i < n; i += 1) {
        const x = x0 + ((x1 - x0) * i) / (n - 1);
        const [y, z] = place(x);
        const h =
          big * (0.62 + 0.38 * Math.sin((i / n) * PI) + 0.24 * (i % 2)) * 0.95;
        for (const k of [-1, 1])
          s.add(
            bend(
              drum(0.12, 0.012, h, 4, 2),
              (v) => (v.x -= dir * 0.09 * (v.y / h + 0.5) ** 2)
            ),
            TOOTH,
            [x, y + (dir * h) / 2, k * z],
            1,
            dir < 0 ? [PI, 0, 0] : [0, 0, 0]
          );
      }
    };
    teeth(
      10,
      1.5,
      4.2,
      (x) => [low(x / long) + 0.12, half(x / long) * 0.88],
      -1,
      0.62
    );
    // The lower jaw, open.
    s.within([0.35, -0.2, 0], [0, 0, -0.36], () => {
      const jaw = (z: number, u: number): At => [
        4.05 * u,
        -0.32 - 0.12 * Math.sin(u * 4),
        z * (0.82 - 0.42 * u ** 1.4),
      ];
      const loop: At[] = [
        ...[0, 0.25, 0.5, 0.75, 0.94].map((u) => jaw(1, u)),
        [4.18, -0.3, 0],
        ...[0.94, 0.75, 0.5, 0.25, 0].map((u) => jaw(-1, u)),
      ];
      s.add(
        bend(limb(loop, 0.2, 26, 7), (v) => {
          // Deep behind, slim in front.
          const u = v.x / 4.05;
          v.y = -0.35 + (v.y + 0.35) * (1.25 + 1.0 * smooth(0.6, 0.1, u));
        }),
        BONE
      );
      teeth(
        8,
        1.6,
        3.95,
        (x) => [-0.14, 0.82 - 0.42 * (x / 4.05) ** 1.4],
        1,
        0.5
      );
    });
  });
  // Neck and back, curling away behind, with ribs.
  const back: At[] = [
    [1.0, 2.7, 0],
    [0.1, 3.0, 0.1],
    [-1.2, 2.75, 0.2],
    [-2.8, 2.6, 0.1],
    [-4.2, 2.2, -0.3],
    [-5.4, 1.5, -0.9],
  ];
  spine(
    s,
    back,
    17,
    (u) => 0.2 + 0.1 * Math.sin(u * PI) - 0.1 * u * u,
    (u) => 0.2 + 0.4 * Math.sin(u * PI)
  );
  for (let i = 0; i < 7; i += 1) {
    const u = i / 6;
    const x = -0.9 - 2.9 * u;
    ribs(
      s,
      [x, 2.7 - 0.28 * u, 0.2 - 0.25 * u],
      1.0 + 0.45 * Math.sin((u * 0.8 + 0.2) * PI),
      1.9 + 0.5 * Math.sin((u * 0.8 + 0.1) * PI),
      0.11,
      0.55,
      0.45
    );
  }
  // Those silly little arms.
  for (const z of [-1, 1]) {
    shank(s, [-0.6, 1.25, z * 0.95], [0.05, 0.75, z * 1.15], 0.09);
    shank(s, [0.05, 0.75, z * 1.15], [0.6, 0.95, z * 1.1], 0.07);
    for (const k of [-0.1, 0.1])
      s.add(
        limb(
          [
            [0.62, 0.95, z * 1.1 + k],
            [0.85, 0.94, z * 1.1 + k],
            [0.98, 0.78, z * 1.1 + k],
          ],
          [0.06, 0.01],
          4,
          4
        ),
        BONE
      );
  }
  return bony(s);
}

export function mammoth(): BufferGeometry {
  const s = new Sculpt();
  // A high domed head, carried low, and the tusks: out, round and up.
  s.within([2.35, 3.15, 0], [0, 0, -0.42], () => {
    const long = 2.1;
    skull(
      s,
      {
        long,
        half: (t) =>
          0.82 - 0.34 * smooth(0.25, 0.7, t) + 0.1 * smooth(0.8, 1, t),
        top: (t) =>
          1.0 +
          0.62 * Math.sin((0.2 + 0.55 * (1 - t)) * PI) -
          1.0 * smooth(0.3, 1, t),
        low: (t) => -0.55 + 0.05 * t,
        square: 0.8,
        keep: (t, up) => {
          const isEye = t > 0.42 && t < 0.62 && up > -0.35 && up < 0.45;
          const isNose = t > 0.42 && t < 0.62 && up > 0.93;
          return !isEye && !isNose;
        },
      },
      18,
      12
    );
    for (const z of [-1, 1])
      s.add(drum(0.3, 0.24, 0.6, 9), BONE, [1.95, -0.35, z * 0.42], 1, [
        0,
        0,
        -PI / 2 - 0.4,
      ]);
  });
  const ivory: Tint = (c, x, y, z) =>
    c
      .set(0xfbeecb)
      .lerp(
        new Color(0xc08c4c),
        0.7 * smooth(0.45, 0.8, noise(x * 1.2, y * 1.6, z * 1.2))
      )
      .lerp(
        new Color(0x8a5a30),
        0.5 * smooth(3.6, 3.0, x) * smooth(2.4, 1.9, y)
      );
  for (const z of [-1, 1])
    s.add(
      limb(
        [
          [3.75, 2.0, z * 0.4],
          [4.45, 1.05, z * 0.85],
          [5.35, 0.62, z * 1.45],
          [6.3, 0.95, z * 1.6],
          [6.85, 1.85, z * 1.15],
          [6.7, 2.7, z * 0.5],
        ],
        (u) => 0.27 * (1 - u) ** 0.55 + 0.03,
        22,
        8
      ),
      ivory
    );
  // The jaw below.
  s.add(
    limb(
      [
        [2.55, 2.1, 0.55],
        [3.0, 1.55, 0.45],
        [3.5, 1.5, 0],
        [3.0, 1.55, -0.45],
        [2.55, 2.1, -0.55],
      ],
      0.17,
      12,
      6
    ),
    BONE
  );
  // A humped back that slopes to the tail.
  const back: At[] = [
    [2.35, 3.7, 0],
    [1.5, 4.15, 0],
    [0.4, 4.35, 0],
    [-1.2, 3.95, 0],
    [-2.7, 3.35, 0],
    [-3.5, 2.7, 0],
    [-3.8, 1.8, 0],
  ];
  spine(
    s,
    back,
    17,
    (u) => 0.24 - 0.14 * u,
    (u) =>
      0.12 +
      0.75 * smooth(0, 0.25, u) * (1 - smooth(0.2, 0.75, u)) +
      0.2 * (1 - u)
  );
  for (let i = 0; i < 8; i += 1) {
    const u = i / 7;
    ribs(
      s,
      [1.1 - 2.9 * u, 4.15 - 0.85 * u, 0],
      1.0 + 0.35 * Math.sin((0.2 + 0.7 * u) * PI),
      2.4 - 0.5 * u,
      0.115,
      0.35,
      0.5
    );
  }
  for (const z of [-1, 1]) {
    // Shoulder blade and hip: broad and flat.
    s.add(
      blob(5, 2, 0.35),
      BONE,
      [1.15, 3.3, z * 1.0],
      [0.36, 0.8, 0.1],
      [z * 0.2, 0, -0.35]
    );
    s.add(
      blob(9, 2, 0.35),
      BONE,
      [-2.45, 3.05, z * 0.62],
      [0.62, 0.42, 0.16],
      [z * -0.5, 0, 0.4]
    );
    shank(s, [1.35, 2.6, z * 1.05], [1.1, 1.45, z * 1.0], 0.19);
    shank(s, [1.1, 1.4, z * 1.0], [1.25, 0.35, z * 1.0], 0.16);
    shank(s, [-2.4, 2.8, z * 0.95], [-2.15, 1.5, z * 1.0], 0.19);
    shank(s, [-2.15, 1.45, z * 1.0], [-2.5, 0.4, z * 1.0], 0.15);
    for (const x of [1.35, -2.4]) {
      s.add(blob(4, 1, 0.3), BONE, [x, 0.18, z], [0.36, 0.2, 0.32]);
      for (const k of [-0.18, 0, 0.18])
        s.add(ball(4, 3), BONE, [x + 0.34, 0.1, z + k], [0.16, 0.1, 0.09]);
    }
  }
  return bony(s);
}

export function whale(): BufferGeometry {
  const s = new Sculpt();
  // The head is a third of it: a long beak, and jaws like a wishbone.
  s.within([2.2, 1.35, 0], [0, 0, -0.05], () => {
    const long = 4.6;
    skull(
      s,
      {
        long,
        half: (t) =>
          1.12 * smooth(-0.12, 0.12, t) -
          0.78 * smooth(0.18, 0.5, t) -
          0.2 * smooth(0.5, 1, t),
        top: (t) =>
          1.05 - 0.55 * smooth(0.15, 0.5, t) - 0.18 * smooth(0.5, 1, t),
        low: (t) => 0.0 + 0.1 * smooth(0.3, 0.9, t),
        square: 0.7,
        keep: (t, up) => {
          const isEye = t > 0.12 && t < 0.27 && up > -0.5 && up < 0.6;
          const isBlow = t > 0.3 && t < 0.42 && up > 0.9;
          return !isEye && !isBlow;
        },
      },
      16,
      14
    );
    for (const z of [-1, 1])
      s.add(
        limb(
          [
            [0.15, -0.15, z * 1.0],
            [1.2, -0.32, z * 1.5],
            [2.6, -0.4, z * 1.35],
            [3.9, -0.3, z * 0.75],
            [4.75, -0.2, z * 0.12],
          ],
          (u) => 0.2 - 0.09 * u,
          16,
          7
        ),
        BONE
      );
    // Baleen: a comb along the beak.
    for (let i = 0; i < 13; i += 1)
      for (const z of [-1, 1])
        bar(
          s,
          [1.75 + i * 0.2, 0.12, z * (0.42 - i * 0.012)],
          [1.72 + i * 0.2, -0.34 + 0.012 * i, z * (0.62 - i * 0.02)],
          0.12,
          0.03,
          0x8a6a44
        );
  });
  const back: At[] = [
    [2.2, 1.95, 0],
    [0.8, 2.15, 0],
    [-1.2, 2.05, 0.05],
    [-3.4, 1.55, 0.15],
    [-5.3, 1.1, 0.0],
    [-6.8, 1.05, -0.3],
  ];
  spine(
    s,
    back,
    26,
    (u) => 0.3 - 0.2 * u * u,
    (u) => 0.32 + 0.3 * Math.sin(Math.min(1, u * 1.5) * PI) * (1 - u)
  );
  for (let i = 0; i < 10; i += 1) {
    const u = i / 9;
    ribs(
      s,
      [1.7 - 3.9 * u, 2.05 - 0.2 * u, 0.02],
      1.3 + 0.35 * Math.sin((0.15 + u * 0.7) * PI) - 0.55 * u,
      1.85 - 0.75 * u,
      0.115,
      0.7,
      0.62
    );
  }
  // Flippers: an arm and four long fingers.
  for (const z of [-1, 1]) {
    shank(s, [1.7, 0.75, z * 1.55], [1.2, 0.5, z * 2.2], 0.17);
    for (let k = 0; k < 4; k += 1)
      for (let j = 0; j < 4 - (k === 3 ? 1 : 0); j += 1) {
        const a = 0.35 + k * 0.2;
        const r = 0.3 + j * 0.4;
        s.add(
          drum(0.1 - j * 0.014, 0.08 - j * 0.012, 0.33, 5),
          BONE,
          [
            1.15 - Math.sin(a) * r,
            0.42 - 0.07 * j,
            z * (2.25 + Math.cos(a) * r),
          ],
          1,
          [z * (PI / 2 + 0.12), 0, z * a]
        );
      }
  }
  // Its flukes, drawn in thin bone.
  for (const z of [-1, 1])
    s.add(
      sheet(
        (u, v) => {
          const x = -6.6 - 0.9 * u ** 0.8 - (1 - u) * 0.85 * v * (1 - 0.3 * u);
          return [x, 1.0 + 0.05 * Math.sin(u * 9), -0.3 + z * (0.08 + 1.5 * u)];
        },
        7,
        3,
        { thick: 0.07 }
      ),
      BONE,
      [0, 0, 0]
    );
  return bony(s);
}
