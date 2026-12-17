// Faces (0.63.0): people you can look in the eye. One sculpt, bent by a
// handful of numbers into different people, and by a mood into what they
// feel. Built around the middle of the head, facing +z, in the same units
// as human.js; everything is matte and painted by paint.js.
import * as THREE from "three";
import {
  ball,
  blob,
  bump,
  carve,
  cut,
  egg,
  limb,
  smax,
  smin,
  step,
} from "./sculpt.js";

const { abs, atan2, cos, hypot, max, min, PI, sin, sqrt } = Math;
const pair = (f) => [1, -1].flatMap(f);
const mix = (a, b, t) => a + (b - a) * t;
const rgb = (hex) => new THREE.Color(hex).toArray();
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

/* ---------- Who ---------- */

/**
 * @typedef {object} Face
 * @property {number} soft 1 for a fine jaw and full lips, 0 for a broad one.
 * @property {number} [age] Lines and hollows, 0 to 1.
 * @property {string} skin @property {string} lip @property {string} iris
 * @property {string} hair @property {string} [streak] @property {string} cut
 */

/** @type {Record<string, Face>} */
export const FACES = {
  juno: {
    soft: 1,
    skin: "#b87a5e",
    lip: "#c8485a",
    iris: "#35d0a0",
    hair: "#4a1f2c",
    streak: "#ff5a6e",
    cut: "waves",
    lash: 1,
    freckles: 1,
    eye: 1.2,
  },
  cass: {
    soft: 0.12,
    skin: "#a8694e",
    lip: "#94504a",
    iris: "#4aa8ff",
    hair: "#2a1a1e",
    cut: "swept",
    lash: 0.35,
    stubble: 0.85,
    eye: 1.02,
  },
  /** You, helmet off, as her or him: only on the pick (0.63.0). */
  her: {
    soft: 0.9,
    skin: "#d8a07e",
    lip: "#b65a5e",
    iris: "#9a6a2e",
    hair: "#1c1418",
    cut: "waves",
    lash: 0.9,
    eye: 1.12,
  },
  him: {
    soft: 0.05,
    skin: "#c88c68",
    lip: "#a0645a",
    iris: "#6a8a3a",
    hair: "#5a3a22",
    cut: "swept",
    lash: 0.3,
    stubble: 0.35,
    eye: 1,
  },
};

/** What a face is doing. Everything not named is at rest. */
const REST = {
  /** Brows: up, and the inner ends on their own (worry up, anger down). */
  brow: 0,
  inner: 0,
  /** One brow higher than the other. */
  cock: 0,
  /** Eyes: how open, how far the cheeks push up under them, each if apart. */
  open: 0.84,
  squint: 0.2,
  wink: 0,
  gaze: [0, 0],
  /** The mouth: corners up, pulled to one side, apart. */
  smile: 0.4,
  side: 0,
  part: 0,
};
/** @type {Record<string, Partial<typeof REST>>} */
export const MOODS = {
  soft: { smile: 0.55, open: 0.8, inner: 0.15 },
  grin: { smile: 1, part: 0.75, squint: 0.6, brow: 0.35, open: 0.82 },
  smirk: { smile: 0.5, side: 0.8, cock: 0.8, open: 0.7, squint: 0.35 },
  wink: { smile: 0.9, side: 0.5, wink: 1, cock: 0.4, squint: 0.4 },
  worried: { smile: -0.35, inner: 0.9, brow: 0.25, open: 0.95, squint: 0 },
  shy: { smile: 0.6, open: 0.6, gaze: [0.45, -0.5], inner: 0.35 },
};

/* ---------- The sculpt ---------- */

const EYE = { x: 0.114, y: 0.012, z: 0.243, r: 0.085 };

/** Everything that depends on who it is and how they feel, worked out once. */
function measure(F, mood) {
  const M = { ...REST, ...(MOODS[mood] ?? {}), ...(F.habit ?? {}) };
  const size = F.eye ?? 1;
  const W = 0.069 * size;
  const tilt = F.tilt ?? mix(0.03, 0.12, F.soft);
  const openOf = (s) => (M.wink && s > 0 ? 0.04 : M.open);
  /** The lids' edges at `u` across an eye (outwards positive). */
  const lids = (s, u) => {
    const t = min(1, abs(u / W));
    const arch = (1 - t ** 2.3) ** 0.75;
    // The highest point sits a little inside the middle.
    const lean = 1 - 0.14 * (u / W);
    const up = 0.044 * size * openOf(s) * arch * lean;
    const raise = M.wink && s > 0 ? 0.75 : M.squint;
    const low = -0.031 * size * (1 - 0.75 * raise) * (1 - t ** 2);
    return [M.wink && s > 0 ? low + 0.004 + up : up, low];
  };
  const c = cos(tilt);
  const k = sin(tilt);
  const inEye = (s, X, Y) => {
    const u = X * s - EYE.x;
    const v = Y - EYE.y;
    return [u * c + v * k, -u * k + v * c];
  };
  const outEye = (s, u, v) => [
    s * (EYE.x + u * c - v * k),
    EYE.y + u * k + v * c,
  ];
  const wide = mix(0.1, 0.086, F.soft) * (1 + 0.16 * max(0, M.smile - 0.4));
  const curve = 1.1 + M.smile * 2.4;
  const pull = (X) => M.side * step(-0.02, 0.1, X) * 0.02;
  const smile = (X) =>
    mix(-0.222, -0.205, F.soft) +
    min(X * X, 0.02) * curve +
    pull(X) -
    0.006 * M.smile;
  const gap = (X) => 0.062 * M.part * max(0, 1 - (X / (wide * 0.94)) ** 2);
  const full = mix(0.82, 1.18, F.soft) * (1 - 0.25 * M.part);
  /** Below zero on the lips, seen from the front. */
  const lips = (X, Y) => {
    const w = max(0, 1 - (X / wide) ** 2);
    const up = 0.026 * full * w ** 0.6 * (1 - 0.28 * bump(X, 0, 0.012));
    const low = 0.034 * full * w ** 0.8;
    const q = Y - smile(X);
    if (q > 0) return q - up;
    const g = gap(X);
    return q < -g ? -q - g - low : 0.01;
  };
  return { F, M, W, size, lids, inEye, outEye, wide, smile, gap, full, lips };
}

/** The skin: a shape, and where a point on it is. */
function skinOf(K) {
  const { F, M, inEye, lids, smile, gap, full, wide } = K;
  const s0 = F.soft;
  const age = F.age ?? 0;
  const jaw = mix(0.02, -0.008, s0);
  const drop = 0.03 * M.part;
  const puff = 0.5 * max(0, M.smile) + 0.5 * M.squint;
  const parts = [
    egg([0, 0.1, -0.06], [0.315, 0.35, 0.39], 0.1),
    egg(
      [0, -0.06, 0.1],
      [mix(0.248, 0.222, s0), mix(0.312, 0.262, s0), 0.262],
      0.12
    ),
    ...pair((s) => [
      limb(
        [s * (mix(0.18, 0.138, s0) + jaw), -0.185 - drop * 0.4, 0.0],
        [s * mix(0.052, 0.034, s0), mix(-0.332, -0.3, s0) - drop, 0.226],
        mix(0.066, 0.048, s0),
        mix(0.056, 0.042, s0),
        0.1
      ),
      egg(
        [s * 0.152, -0.083 + puff * 0.016, 0.228 + puff * 0.008],
        [0.085, 0.07, 0.085 - age * 0.012],
        0.12
      ),
      egg(
        [s * mix(0.106, 0.088, s0), mix(-0.2, -0.18, s0), 0.188],
        [mix(0.078, 0.066, s0), 0.092, 0.086 - age * 0.03],
        0.11
      ),
    ]),
    egg(
      [0, mix(-0.33, -0.288, s0) - drop, mix(0.262, 0.256, s0)],
      [mix(0.07, 0.048, s0), 0.052, 0.05],
      0.12
    ),
    // The brow, and the sockets under it.
    limb(
      [-0.13, 0.088, mix(0.275, 0.262, s0)],
      [0.13, 0.088, mix(0.275, 0.262, s0)],
      mix(0.048, 0.04, s0),
      mix(0.048, 0.04, s0),
      0.1
    ),
    ...pair((s) => [
      cut(egg([s * 0.116, 0.006, 0.37], [0.075, 0.044, 0.062], 0.06)),
    ]),
    // Nose: a narrow bridge, a small round tip.
    limb(
      [0, 0.05, 0.305],
      [0, -0.09, mix(0.385, 0.37, s0)],
      mix(0.021, 0.016, s0),
      mix(0.026, 0.021, s0),
      0.045
    ),
    ball(
      [0, mix(-0.106, -0.1, s0), mix(0.386, 0.374, s0)],
      mix(0.031, 0.026, s0),
      0.03
    ),
    ...pair((s) => [
      egg(
        [s * mix(0.035, 0.029, s0), -0.114, 0.348],
        [mix(0.023, 0.018, s0), 0.018, 0.028],
        0.02
      ),
      cut(egg([s * 0.016, -0.138, 0.364], [0.008, 0.007, 0.013], 0.012)),
    ]),
    // What the lips lie on; both lips; the dip under them.
    egg(
      [0, mix(-0.214, -0.2, s0), 0.258],
      [mix(0.14, 0.12, s0), 0.074, 0.068],
      0.1
    ),
    ...[-0.5, 0, 0.5].map((x) =>
      egg(
        [
          x * wide,
          smile(x * wide) + 0.013 + (x ? 0.002 : -0.001),
          0.318 - x * x * 0.12,
        ],
        [0.036, 0.017 * full, 0.022],
        0.018
      )
    ),
    ...[-0.45, 0, 0.45].map((x) =>
      egg(
        [
          x * wide,
          smile(x * wide) - gap(x * wide) - 0.018,
          0.317 - x * x * 0.12 - drop * 0.3,
        ],
        [0.032, 0.021 * full, 0.026],
        0.018
      )
    ),
    cut(
      egg(
        [0, mix(-0.285, -0.268, s0) - drop, 0.352],
        [0.045, 0.012, 0.02],
        0.045
      )
    ),
    // Neck: two cords and a throat.
    limb(
      [0, -0.25, -0.09],
      [0, -0.95, -0.16],
      mix(0.178, 0.122, s0),
      mix(0.205, 0.145, s0),
      0.07
    ),
    ...pair((s) => [
      limb(
        [s * mix(0.185, 0.125, s0), -0.2, -0.08],
        [s * 0.055, -0.82, mix(0.04, 0.0, s0)],
        0.04,
        0.045,
        0.07
      ),
      egg([s * 0.322, -0.03, -0.03], [0.028, 0.09, 0.056], 0.025, [
        0.2,
        s * 0.35,
        0,
      ]),
      cut(
        egg([s * 0.348, -0.02, -0.01], [0.016, 0.05, 0.03], 0.02, [0.2, 0, 0])
      ),
    ]),
    ...(s0 < 0.5 ? [egg([0, -0.55, 0.04], [0.04, 0.07, 0.035], 0.07)] : []),
  ];
  const skull = blob(parts);
  const R = EYE.r * (F.eye ?? 1);
  return (cx, cy, cz, r) => {
    const k = skull(cx, cy, cz, r);
    return (X, Y, Z) => {
      let d = k(X, Y, Z);
      if (Z < 0.15) return d;
      const s = X > 0 ? 1 : -1;
      // Eyelids: a skin over each eye, then the eye let through.
      const e = hypot(X - s * EYE.x, Y - EYE.y, Z - EYE.z);
      if (e < 0.2) {
        const [u, v] = inEye(s, X, Y);
        const [up, low] = lids(s, u);
        // The fold above the lid, and the bag under it when they smile.
        const fold =
          0.007 * bump(v - up, 0.024, 0.006) * step(0.085, 0.05, abs(u));
        d = smin(d, e - R - 0.011, 0.025) + fold;
        d -=
          0.006 *
          M.squint *
          bump(v - low, -0.018, 0.012) *
          step(0.08, 0.04, abs(u));
        const q = max(v - up, low - v, abs(u) - K.W);
        d = smax(d, -q, 0.007);
      }
      // The line between the lips, or the mouth open.
      if (abs(X) < 0.16 && abs(Y + 0.22) < 0.13 && Z > 0.2) {
        const y = Y - smile(X);
        const g = gap(X);
        if (M.part > 0.02) {
          const inside = max(y, -y - g, abs(X) - wide * 0.95);
          if (Z > 0.235) d = smax(d, -inside, 0.008);
        }
        d +=
          0.011 *
          bump(y, 0, 0.006) *
          step(wide * 1.1, wide * 0.9, abs(X)) *
          (1 - min(1, M.part * 2));
        // The corners tuck in.
        const corner = hypot(abs(X) - wide * 1.04, Y - smile(wide * s));
        d += 0.006 * max(0, M.smile + 0.2) * bump(corner, 0, 0.011);
      }
      if (age) {
        const fold = abs(abs(X) - 0.075 - (-0.1 - Y) * 0.4);
        d +=
          0.006 *
          age *
          bump(fold, 0, 0.009) *
          step(-0.24, -0.2, Y) *
          step(-0.09, -0.12, Y);
        d +=
          0.004 *
          age *
          bump(abs(sin((Y - 0.2) * 48)), 1, 0.3) *
          step(0.16, 0.2, Y) *
          step(0.3, 0.26, Y) *
          step(0.16, 0.1, abs(X));
      }
      return d;
    };
  };
}

/** Where a straight line from the front meets the skin. */
function surface(shape) {
  return (X, Y, off = 0) => {
    const d = shape(X, Y, 0.3, 0.35);
    let z = 0.55;
    for (let i = 0; i < 60; i++) {
      const v = d(X, Y, z);
      if (v < 0.0006) break;
      z -= max(v * 0.7, 0.0006);
    }
    return [X, Y, z + off];
  };
}

/** Skin, blush, lips, lids and whatever is painted on them. */
function complexion(K) {
  const { F, lips, inEye, lids } = K;
  const skin = rgb(F.skin);
  const lip = rgb(F.lip);
  const warm = rgb("#c4474a");
  const shadow = rgb(F.shadow ?? "#5a2440");
  const dark = rgb("#2a1a24");
  const mark = F.mark && rgb(F.mark.color);
  const spots = Array.from({ length: 34 }, (_, i) => {
    const a = (i * 0.618034) % 1;
    const b = (i * 0.754878) % 1;
    return [
      (a - 0.5) * 0.36,
      -0.035 - b * 0.085,
      0.0035 + 0.0035 * ((i * 0.31) % 1),
    ];
  });
  return (X, Y, Z) => {
    let c = skin;
    if (Z < 0) return c;
    const cheek = bump(hypot((abs(X) - 0.165) * 0.8, Y + 0.085), 0, 0.062);
    c = blend(c, warm, 0.34 * cheek * mix(0.35, 1, F.soft));
    c = blend(c, warm, 0.2 * bump(hypot(X, Y + 0.1), 0, 0.03));
    if (F.freckles && Z > 0.2)
      for (const [x, y, r] of spots)
        c = blend(
          c,
          [c[0] * 0.55, c[1] * 0.42, c[2] * 0.4],
          0.75 * F.freckles * step(r * 1.5, r * 0.6, hypot(X - x, Y - y))
        );
    if (F.stubble) {
      const jaw =
        step(-0.14, -0.2, Y + 0.12 * bump(X, 0, 0.05) * step(-0.24, -0.2, Y)) *
        step(-0.42, -0.36, Y) *
        step(0.02, 0.14, Z);
      const lipTop = bump(Y + 0.168, 0, 0.016) * step(0.12, 0.08, abs(X));
      c = blend(c, dark, F.stubble * 0.55 * max(jaw, lipTop * 0.8));
    }
    if (Z > 0.2) {
      const s = X > 0 ? 1 : -1;
      const [u, v] = inEye(s, X, Y);
      const [up] = lids(s, max(-K.W, min(K.W, u)));
      const lid =
        step(0.05, 0.012, v - up) *
        step(-0.012, 0.002, v - up) *
        step(0.1, 0.06, abs(u));
      c = blend(c, shadow, lid * (F.makeup ?? 0.45 * F.soft));
      if (F.mark) c = blend(c, mark, F.mark.at(X, Y, u, v));
      c = blend(c, lip, step(0.004, -0.002, lips(X, Y)) * step(0.22, 0.26, Z));
    }
    return c;
  };
}

/* ---------- Hair ---------- */

/**
 * A lock of hair through these points: flat like a ribbon, its thin side
 * towards `out`, combed along its length, and coming to a point.
 */
function lock(
  points,
  r0,
  {
    r1 = 0.006,
    flat = 0.5,
    k = 0.03,
    steps = 5,
    out,
    hold = 0.55,
    comb = 1,
  } = {}
) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p))
  );
  const n = steps * (points.length - 1);
  const at = curve.getPoints(n);
  const r = (i) => {
    const t = i / n;
    const full = 0.55 + 0.45 * step(0, 0.25, t);
    return mix(r1, r0 * full, 1 - step(hold, 1, t) * 0.999);
  };
  const ref = new THREE.Vector3();
  const parts = [];
  const turn = points[0][0] * 31 + points[0][2] * 17;
  for (let i = 0; i < n; i++) {
    const [p, q] = [at[i], at[i + 1]];
    const along = q.clone().sub(p);
    const l2 = along.lengthSq();
    const axis = along.clone().normalize();
    // Out from the middle of the head, unless told.
    if (out) ref.set(...out);
    else ref.set(p.x, min(0.3, p.y) * 0.4, p.z + 0.06);
    const u = ref.addScaledVector(axis, -ref.dot(axis)).normalize().clone();
    const v = axis.clone().cross(u);
    const [ra, rb] = [r(i), r(i + 1)];
    parts.push({
      k: i ? 0.012 : k,
      slack: 1 / flat,
      d(x, y, z) {
        const [X, Y, Z] = [x - p.x, y - p.y, z - p.z];
        const t = min(
          1,
          max(0, (X * along.x + Y * along.y + Z * along.z) / l2)
        );
        const [a, b, c] = [X - along.x * t, Y - along.y * t, Z - along.z * t];
        const pu = a * u.x + b * u.y + c * u.z;
        const pv = a * v.x + b * v.y + c * v.z;
        const pw = a * axis.x + b * axis.y + c * axis.z;
        const R = mix(ra, rb, t);
        const strand =
          comb *
          R *
          (0.075 * sin((pv / R) * 7 + turn) +
            0.05 * sin((pv / R) * 15 + turn * 2));
        return (hypot(pu / flat, pv, pw) - R) * flat * 1.15 + strand;
      },
    });
  }
  return parts;
}

/** Below zero where the face is, seen from the front. */
const oval = (X, Y, w, h, y) => hypot(X / w, (Y - y) / h) - 1;

/**
 * Each cut as `{ locks, line }`: what hangs, and how far a point is inside
 * the line the hair grows from.
 */
const CUTS = {
  /** Loose waves to the shoulder, parted on one side. */
  waves() {
    const out = [];
    const part = -0.09;
    const fall = (s, t, i, big) => {
      // From the parting, round the side of the head, front to back.
      const a = mix(0.95, 3.0, t);
      const w = (big ? 0.345 : 0.375) + 0.012 * sin(i * 2.1);
      const X = s * sin(a) * w;
      const Z = cos(a) * 0.4 - 0.05;
      const wave = (y, m = 1) => m * 0.03 * sin(y * 10 + i * 0.9 + t * 3);
      const long = 0.7 + 0.1 * sin(i * 1.9 + s) + 0.12 * t;
      const root = [part * (1 - t), 0.455 - t * 0.04, 0.2 - t * 0.5];
      out.push(
        ...lock(
          [
            root,
            [mix(root[0], X, 0.62), 0.4, mix(root[2], Z, 0.5) + 0.05 * (1 - t)],
            [X, 0.2, Z + 0.03],
            [X * 1.06 + s * wave(-0.1), -0.06, Z + 0.02],
            [X * 1.12 + s * wave(-0.35), -0.3, Z + 0.03 + wave(0.1)],
            [X * 1.06 + s * wave(-0.6, 1.4), -long + 0.16, Z + 0.04],
            [X * 0.94 + s * wave(-0.8, 1.6), -long, Z + 0.1],
          ],
          big ? 0.125 : 0.085,
          { flat: big ? 0.42 : 0.4, k: 0.05, hold: 0.6 }
        )
      );
    };
    pair((s) => {
      for (let i = 0; i < 7; i++) fall(s, i / 6, i, true);
      for (let i = 0; i < 6; i++) fall(s, (i + 0.35) / 6, i + 20, false);
      return [];
    });
    out.push(
      // The sweep across the brow to one side...
      ...lock(
        [
          [part, 0.46, 0.14],
          [0.04, 0.445, 0.27],
          [0.19, 0.33, 0.33],
          [0.285, 0.14, 0.27],
          [0.315, -0.06, 0.21],
          [0.3, -0.26, 0.22],
          [0.27, -0.42, 0.25],
        ],
        0.1,
        { flat: 0.4, k: 0.05 }
      ),
      ...lock(
        [
          [part - 0.01, 0.46, 0.17],
          [0.0, 0.42, 0.315],
          [0.12, 0.29, 0.37],
          [0.225, 0.12, 0.335],
          [0.262, -0.04, 0.275],
          [0.245, -0.17, 0.27],
        ],
        0.062,
        { flat: 0.38, k: 0.03 }
      ),
      // ...a shorter one to the other...
      ...lock(
        [
          [part, 0.46, 0.14],
          [-0.17, 0.41, 0.25],
          [-0.265, 0.24, 0.26],
          [-0.31, 0.04, 0.2],
          [-0.31, -0.16, 0.19],
          [-0.28, -0.36, 0.23],
        ],
        0.09,
        { flat: 0.4, k: 0.05 }
      ),
      // ...and a strand that never stays put.
      ...lock(
        [
          [part + 0.02, 0.44, 0.24],
          [-0.02, 0.37, 0.36],
          [0.06, 0.25, 0.4],
          [0.085, 0.14, 0.395],
          [0.07, 0.06, 0.385],
        ],
        0.02,
        { flat: 0.5, k: 0.015, hold: 0.3 }
      )
    );
    return {
      locks: out,
      line: (X, Y, Z) =>
        Z > 0 ? -oval(X, Y, 0.27, 0.315, -0.06) * 0.25 : -0.3,
    };
  },

  /** Short at the sides, thick on top, pushed back and falling forward. */
  swept() {
    const out = [];
    for (let i = 0; i < 9; i++) {
      const x = -0.2 + i * 0.05;
      const j = sin(i * 2.7);
      const side = abs(x);
      out.push(
        ...lock(
          [
            [x * 1.02, 0.265 - side * 0.12, 0.285 - side * 0.3],
            [x * 1.04 - 0.01, 0.4 + 0.015 * j, 0.315 - side * 0.25],
            [x * 0.98 + 0.03, 0.48 + 0.012 * j, 0.19],
            [x * 0.96 + 0.04, 0.49 + 0.01 * j, -0.06],
            [x * 1.02 + 0.03, 0.4, -0.3],
            [x * 0.95 + 0.02, 0.2, -0.45],
          ],
          0.072,
          { flat: 0.55, k: 0.03, hold: 0.7 }
        )
      );
    }
    // What falls over his forehead.
    out.push(
      ...lock(
        [
          [-0.08, 0.4, 0.26],
          [-0.05, 0.44, 0.35],
          [0.03, 0.39, 0.41],
          [0.1, 0.27, 0.395],
          [0.1, 0.17, 0.37],
        ],
        0.042,
        { flat: 0.5, hold: 0.35 }
      ),
      ...lock(
        [
          [0.0, 0.41, 0.26],
          [0.06, 0.43, 0.34],
          [0.15, 0.35, 0.36],
          [0.205, 0.24, 0.32],
          [0.205, 0.165, 0.3],
        ],
        0.036,
        { flat: 0.5, hold: 0.35 }
      ),
      ...lock(
        [
          [-0.14, 0.4, 0.24],
          [-0.13, 0.43, 0.32],
          [-0.09, 0.36, 0.385],
          [-0.04, 0.27, 0.385],
        ],
        0.03,
        { flat: 0.5, hold: 0.3 }
      )
    );
    return {
      locks: out,
      line: (X, Y, Z) =>
        Z > 0.04
          ? -min(
              oval(X, Y, 0.272, 0.31, -0.06),
              // Sideburns.
              abs(X) > 0.2 ? (Y + 0.1) * 3 : 9
            ) * 0.25
          : Y < -0.02 && Z > -0.09
            ? 0.1
            : -0.3,
    };
  },
};

/** The hair as one shape, combed. */
function hairOf(K) {
  const { F } = K;
  const { locks, line } = CUTS[F.cut]();
  const body = blob(locks);
  const cap = blob([
    egg([0, 0.11, -0.065], [0.338, 0.372, 0.412], 0.1),
    egg([0, -0.06, -0.14], [0.3, 0.3, 0.31], 0.1),
  ]);
  return (cx, cy, cz, r) => {
    const b = body(cx, cy, cz, r);
    const c = cap(cx, cy, cz, r);
    return (X, Y, Z) => {
      // What grows close to the head, kept off the face and neck.
      const a = smax(c(X, Y, Z), max(line(X, Y, Z), -0.3 - Y), 0.04);
      const round = atan2(X, Z + 0.06);
      const comb = sin(round * 60 + sin(Y * 14) * 1.2) * step(0.5, 0.3, Y);
      return smin(a - 0.003 * comb, b(X, Y, Z), 0.02);
    };
  };
}

/* ---------- Putting it together ---------- */

/** Colours each point of a carved part. */
function tint(geo, colour) {
  const P = geo.attributes.position;
  const c = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++)
    c.set(colour(P.getX(i), P.getY(i), P.getZ(i)), i * 3);
  geo.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return geo;
}

/** A matte material in the game's paint, coloured point by point. */
const painted = (name) => {
  const m = new THREE.MeshStandardMaterial({ name, vertexColors: true });
  return m;
};

const made = new Map();

function build(F, mood, detail) {
  const K = measure(F, mood);
  const { M, W, lids, outEye } = K;
  const shape = skinOf(K);
  const lay = surface(shape);
  const out = [];
  const add = (role, geo) => out.push({ role, geo });
  const colour = complexion(K);
  add(
    "skin",
    tint(
      carve(shape, {
        from: [-0.42, -0.95, -0.5],
        to: [0.42, 0.5, 0.5],
        cell: 0.0095 * detail,
        ridge: 99,
      }),
      colour
    )
  );

  // Eyes: white, a ring, the iris lit from below, the pupil.
  const R = EYE.r * (F.eye ?? 1);
  const iris = rgb(F.iris);
  const white = rgb("#a99fb8");
  pair((s) => {
    const ball = new THREE.SphereGeometry(R, 120, 90);
    const look = new THREE.Vector3(
      0.2 * M.gaze[0] - s * 0.035,
      0.16 * M.gaze[1] - 0.02,
      1
    ).normalize();
    const p = new THREE.Vector3();
    tint(ball, (x, y, z) => {
      p.set(x, y, z).normalize();
      const a = Math.acos(min(1, max(-1, p.dot(look))));
      const under = step(-0.35, 0.3, -(p.y - look.y) * 2);
      const depth = blend(
        iris.map((v) => v * 0.42),
        iris.map((v) => v * 1.25),
        under
      );
      const rays = 0.88 + 0.12 * sin(atan2(p.y - look.y, p.x - look.x) * 26);
      let c = blend(
        depth.map((v) => v * rays),
        white,
        step(0.555, 0.59, a)
      );
      c = blend(
        c,
        iris.map((v) => v * 0.12),
        bump(a, 0.545, 0.05)
      );
      c = blend([0.004, 0.002, 0.008], c, step(0.23, 0.265, a));
      // The lid's shadow.
      const [, v] = [0, y];
      return c.map((k) => k * mix(0.42, 1, step(0.05, 0.005, v)));
    });
    ball.translate(s * EYE.x, EYE.y, EYE.z);
    add("eye", ball);
    if (!(M.wink && s > 0)) {
      const glint = new THREE.SphereGeometry(R * 0.135, 16, 12);
      glint.scale(1, 1.1, 0.5);
      const g = look
        .clone()
        .add(new THREE.Vector3(-0.2, 0.24, 0))
        .normalize()
        .multiplyScalar(R * 1.0);
      glint.translate(s * EYE.x + g.x, EYE.y + g.y, EYE.z + g.z);
      add("glint", glint);
    }
    return [];
  });

  // Lashes: one dark line along the lid, with a flick at the corner.
  const lash = F.lash ?? 0.5;
  const hairs = [];
  pair((s) => {
    const on = (u, v, off) => {
      const [X, Y] = outEye(s, u, v);
      const q = hypot(X - s * EYE.x, Y - EYE.y);
      const z = EYE.z + sqrt(max(0, (R + off) ** 2 - q * q));
      return [X, Y, max(z, lay(X, Y, off * 0.3)[2])];
    };
    const n = 12;
    let was = null;
    for (let i = 0; i <= n; i++) {
      const u = mix(-W * 0.97, W, i / n);
      const at = on(u, lids(s, u)[0] + 0.002, 0.014);
      const r = mix(0.0028, 0.0075, (i / n) ** 1.2) * mix(0.65, 1.15, lash);
      if (was) hairs.push(limb(was[0], at, was[1], r, 0.004));
      was = [at, r];
    }
    if (lash > 0.5)
      [
        [1, 0.026, 0.016],
        [0.84, 0.019, 0.021],
        [0.62, 0.012, 0.022],
      ].forEach(([t, du, dv]) => {
        const u = W * t;
        const a = on(u, lids(s, u)[0] + 0.003, 0.014);
        const [X, Y] = outEye(s, u + du, lids(s, u)[0] + dv);
        hairs.push(
          limb(
            a,
            [X, Y, a[2] + 0.012 - (t > 0.9 ? 0.012 : 0)],
            0.0062 * lash,
            0.0016,
            0.006
          )
        );
      });
    return [];
  });
  add(
    "lash",
    tint(
      carve(blob(hairs), {
        from: [-0.26, -0.08, 0.2],
        to: [0.26, 0.12, 0.42],
        cell: 0.0042 * detail,
        ridge: 99,
      }),
      () => [0.012, 0.006, 0.014]
    )
  );

  // Brows, laid on the skin.
  const brows = [];
  const thick = F.brow ?? mix(0.0175, 0.011, F.soft);
  pair((s) => {
    const n = 8;
    let was = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const X = s * mix(0.043, 0.198, t);
      const arch =
        mix(0.016, 0.026, F.soft) * sin(PI * min(1, t * 0.86 + 0.06));
      const Y =
        mix(0.093, 0.098, F.soft) +
        arch -
        0.014 * t * t +
        0.024 * M.brow +
        0.034 * M.inner * (1 - t) ** 1.6 +
        (s < 0 ? 0.026 * M.cock * sin(PI * (0.25 + t * 0.6)) : 0);
      const r = thick * (t < 0.12 ? 0.75 : 1.05 - 0.75 * t);
      const at = lay(X, Y, -r * 0.35);
      if (was) brows.push(limb(was[0], at, was[1], r, 0.01));
      was = [at, r];
    }
    return [];
  });
  const hair = rgb(F.hair);
  const streak = rgb(F.streak ?? F.hair);
  const brow = blend(rgb(F.browColour ?? F.hair), [0.01, 0.005, 0.01], 0.35);
  add(
    "brow",
    tint(
      carve(blob(brows), {
        from: [-0.26, 0.02, 0.1],
        to: [0.26, 0.22, 0.45],
        cell: 0.006 * detail,
        ridge: 99,
      }),
      () => brow
    )
  );

  if (M.part > 0.02) {
    // Behind the lips: the dark, and a row of teeth under the top one.
    const top = K.smile(0);
    const back = new THREE.SphereGeometry(1, 32, 24);
    back.scale(0.1, 0.06, 0.05);
    back.translate(0, top - 0.02, 0.245);
    add(
      "dark",
      tint(back, () => rgb("#2a0710"))
    );
    const teeth = (X, Y, Z) => {
      const y = Y - K.smile(X);
      const arc = Z - (0.302 - X * X * 2.2);
      return max(abs(y + 0.004) - 0.0165, abs(arc) - 0.006, abs(X) - 0.078);
    };
    add(
      "teeth",
      tint(
        carve(() => teeth, {
          from: [-0.1, -0.27, 0.24],
          to: [0.1, -0.14, 0.33],
          cell: 0.004 * detail,
          ridge: 99,
        }),
        () => rgb("#e6dfe6")
      )
    );
  }

  if (F.cut)
    add(
      "hair",
      tint(
        carve(hairOf(K), {
          from: [-0.62, -1.05, -0.72],
          to: [0.62, 0.68, 0.52],
          cell: 0.0125 * detail,
          ridge: 5,
        }),
        (X, Y, Z) => {
          if (!F.streak) return hair;
          // Dyed from halfway down, and one lock at the front all the way.
          const dip = step(-0.2, -0.62, Y + 0.05 * sin(X * 40));
          const front =
            step(0.2, 0.26, X) * step(0.1, 0.16, Z) * step(0.3, 0.15, Y);
          return blend(hair, streak, max(dip * 0.85, front * 0.8));
        }
      )
    );
  return out;
}

/** A head, centred where human.js centres one, as meshes to hang on a joint. */
export function buildFace(who, { mood = "soft", detail = 1 } = {}) {
  const F = typeof who === "string" ? FACES[who] : who;
  const key = typeof who === "string" ? `${who}:${mood}:${detail}` : null;
  if (!key || !made.has(key)) {
    const parts = build(F, mood, detail);
    if (!key) return assemble(parts);
    made.set(key, parts);
  }
  return assemble(made.get(key));
}

function assemble(parts) {
  const g = new THREE.Group();
  const materials = new Map();
  for (const { role, geo } of parts) {
    if (!materials.has(role))
      materials.set(
        role,
        role === "glint"
          ? new THREE.MeshBasicMaterial({ name: "glint", color: 0xffffff })
          : painted(role)
      );
    const k = new THREE.Mesh(geo, materials.get(role));
    k.name = role;
    g.add(k);
  }
  return g;
}
