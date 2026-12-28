import { REVENGE_STEM_X, revengeHB, revengeSheerZ } from "../ships/revenge";
import type { ArmPose, ArmSide } from "./fight";

/**
 * Where the kraken's arms go, pure: each a curve in her frame (metres, x
 * forward, y to port, z up from her keel), from the dark under her, out of
 * the sea beside her, and round something of hers: over her waist from rail
 * to rail and down her far side, or up one of her masts, or along her
 * bowsprit. Every point also says which way her timber lies (`in`), so the
 * suckers always face what they hold.
 *
 * Three shapes, the same number of points each, so an arm goes from one to
 * the next by mixing them: standing free, holding on, and fallen flat on
 * the sea.
 */
export type P3 = [number, number, number];

/** Her waterline over her keel (m). */
const WL = 3.9;
/** Points along an arm: this many, the first `DEEP` of them in the deep. */
export const KNOTS = 96;
export const DEEP = 9;
/** Where the surface is along it (share of its length). */
const SURFACE_U = 0.4;
/** An arm's thickness (radius, m): in the deep, and at its tip. */
const THICK = 0.92;
const TIP = 0.09;

/** How far along the arm point `i` is (0–1): closer together toward the
 *  tip, which is the part that curls. */
export function alongArm(i: number): number {
  if (i <= DEEP) return (SURFACE_U * i) / DEEP;
  const w = (i - DEEP) / (KNOTS - 1 - DEEP);
  return SURFACE_U + (1 - SURFACE_U) * (1 - (1 - w) ** 1.45);
}

export interface Shape {
  p: P3[];
  /** Toward what it holds (unit-ish). */
  in: P3[];
}

/** The arm's radius a share `u` of the way along it. */
export function armRadius(u: number): number {
  const v = Math.min(1, Math.max(0, (u - 0.34) / 0.66));
  return TIP + (THICK - TIP) * (1 - v) ** 0.82;
}

interface Grip {
  /** Which side of her it comes up on (before the fight's mirror). */
  side: ArmSide;
  /** Where it breaks the surface: along her, and off her middle. */
  x: number;
  out: number;
  kind: "over" | "mast" | "bowsprit" | "loose";
  /** Over: where it crosses. Mast: where it comes over the rail. */
  at: number;
  /** Mast: its x, its foot and how high the coil goes, and its turns. */
  mast?: { x: number; from: number; to: number; r: number; turns: number };
}

/** The eight, four a side. */
export const GRIPS: readonly Grip[] = [
  { side: 1, x: 5.6, out: 12, kind: "over", at: 4.9 },
  {
    side: 1,
    x: -1,
    out: 13,
    kind: "mast",
    at: 0.9,
    mast: { x: -0.8, from: 9, to: 15.6, r: 0.27, turns: 2.6 },
  },
  { side: 1, x: -13.5, out: 11, kind: "over", at: -7.2 },
  { side: 1, x: 16.5, out: 10.5, kind: "bowsprit", at: 13 },
  { side: -1, x: -3.6, out: 12, kind: "over", at: -3.5 },
  {
    side: -1,
    x: 11,
    out: 12.5,
    kind: "mast",
    at: 7.7,
    mast: { x: 9.4, from: 10.4, to: 14.4, r: 0.25, turns: 2 },
  },
  {
    side: -1,
    x: -10.5,
    out: 12.5,
    kind: "mast",
    at: -6.7,
    mast: { x: -9, from: 11.4, to: 15.2, r: 0.23, turns: 2 },
  },
  { side: -1, x: 3.4, out: 15, kind: "loose", at: 0 },
];

/** Her rail's top at x (over the waist, the castles; the recipe's). */
export function railTop(x: number): number {
  const deck = revengeSheerZ(x);
  if (x < -10) return deck + 5.1;
  if (x < -5.2) return deck + 3.35;
  if (x < 8.6) return deck + 1.36;
  return deck + 2.55;
}

function edgeAt(x: number, z: number): number {
  return revengeHB(x, Math.min(z, revengeSheerZ(x)));
}

function norm(v: P3): P3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

/** The curve through `pts` as `n` points, `share(i)` of the way along it. */
function along(
  pts: P3[],
  ins: P3[],
  n: number,
  share: (i: number) => number
): Shape {
  const fine: P3[] = [];
  const fineIn: P3[] = [];
  const per = 8;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[i];
    const c = pts[i + 1];
    const d = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < per; k += 1) {
      const t = k / per;
      fine.push([0, 1, 2].map((j) => spline(a[j], b[j], c[j], d[j], t)) as P3);
      fineIn.push(
        [0, 1, 2].map((j) => ins[i][j] * (1 - t) + ins[i + 1][j] * t) as P3
      );
    }
  }
  fine.push(pts[pts.length - 1]);
  fineIn.push(ins[ins.length - 1]);
  const at = [0];
  for (let i = 1; i < fine.length; i += 1)
    at.push(
      at[i - 1] +
        Math.hypot(
          fine[i][0] - fine[i - 1][0],
          fine[i][1] - fine[i - 1][1],
          fine[i][2] - fine[i - 1][2]
        )
    );
  const total = at[at.length - 1];
  const out: Shape = { p: [], in: [] };
  let j = 0;
  for (let i = 0; i < n; i += 1) {
    const want = total * share(i);
    while (j < at.length - 2 && at[j + 1] < want) j += 1;
    const t = Math.min(
      1,
      Math.max(0, (want - at[j]) / Math.max(1e-6, at[j + 1] - at[j]))
    );
    out.p.push(mix3(fine[j], fine[j + 1], t));
    out.in.push(norm(mix3(fineIn[j], fineIn[j + 1], t)));
  }
  return out;
}

function spline(a: number, b: number, c: number, d: number, t: number): number {
  const m0 = (c - a) / 2;
  const m1 = (d - b) / 2;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * b +
    (t3 - 2 * t2 + t) * m0 +
    (3 * t2 - 2 * t3) * c +
    (t3 - t2) * m1
  );
}

function mix3(a: P3, b: P3, t: number): P3 {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function deep(g: Grip): { p: P3[]; in: P3[] } {
  const s = g.side;
  const p: P3[] = [
    [g.x * 0.2, s * 1.5, WL - 31],
    [g.x * 0.5, s * 6, WL - 22],
    [g.x * 0.85, s * (g.out - 1.5), WL - 11],
    [g.x, s * (g.out + 0.4), WL - 3.5],
  ];
  return { p, in: p.map((): P3 => [0, -s, 0]) };
}

/** Both parts joined: `DEEP` points under the sea, the rest over it (the
 *  same for each shape, so an arm's foot stays where it came up). */
function joined(g: Grip, p: P3[], ins: P3[]): Shape {
  const d = deep(g);
  const foot: P3 = [g.x, g.side * g.out, WL];
  const low = along(
    [...d.p, foot],
    [...d.in, [0, -g.side, 0]],
    DEEP + 1,
    (i) => i / DEEP
  );
  const up = along(
    [foot, ...p],
    [[0, -g.side, 0], ...ins],
    KNOTS - DEEP,
    (i) => (alongArm(i + DEEP) - SURFACE_U) / (1 - SURFACE_U)
  );
  return {
    p: [...low.p.slice(0, DEEP), ...up.p],
    in: [...low.in.slice(0, DEEP), ...up.in],
  };
}

/** Holding on. */
export function gripShape(g: Grip): Shape {
  const s = g.side;
  const p: P3[] = [];
  const ins: P3[] = [];
  const add = (x: number, y: number, z: number, i: P3) => {
    p.push([x, y, z]);
    ins.push(i);
  };
  const toHer: P3 = [0, -s, -0.2];
  if (g.kind === "over") {
    const x = g.at;
    const top = railTop(x);
    const e = edgeAt(x, 20);
    const r = 0.62;
    const high = top + 4.6;
    add((g.x * 2 + x) / 3, s * (g.out - 0.6), WL + 5, toHer);
    add((g.x + x * 2) / 3, s * (e + 4.4), high - 0.3, [0, -s * 0.7, -0.7]);
    add(x, s * (e + 1.7), high - 1.2, [0, -s * 0.5, -0.85]);
    // Down on the rail, across her deck, over the other rail.
    add(x, s * (e + 0.05), top + r, [0, 0, -1]);
    add(x - 0.15, 0, top + r - 0.42, [0, 0, -1]);
    add(x - 0.25, -s * (e - 0.1), top + r - 0.12, [0, 0, -1]);
    // And down her far side, tight against her planks.
    const side = (z: number, off: number, dx: number) =>
      add(x - dx, -s * (edgeAt(x - dx, z) + off), z, [0, s, 0]);
    add(x - 0.35, -s * (e + 0.6), top - 0.25, [0, s * 0.8, -0.6]);
    side(top - 1.7, 0.5, 0.6);
    side(5.4, 0.42, 1);
    side(4.1, 0.34, 1.9);
    side(3.2, 0.26, 3.4);
    side(3.0, 0.2, 5);
  } else if (g.kind === "mast" && g.mast) {
    const m = g.mast;
    const x = g.at;
    const top = railTop(x);
    const e = edgeAt(x, 20);
    add((g.x * 2 + x) / 3, s * (g.out - 0.6), WL + 5.5, toHer);
    add((g.x + x * 2) / 3, s * (e + 4.6), top + 4, [0, -s * 0.7, -0.7]);
    add(x, s * (e + 1.8), top + 3, [0, -s * 0.5, -0.85]);
    add(x, s * (e + 0.05), top + 0.6, [0, 0, -1]);
    // Over the rail, across the deck to the mast, and up round it.
    const a0 = Math.atan2(s * 1, x - m.x);
    const n = Math.round(m.turns * 8);
    for (let i = 0; i <= n; i += 1) {
      const u = i / n;
      const a = a0 - s * u * m.turns * Math.PI * 2;
      const thick = 0.44 * (1 - u) + 0.13 * u;
      const away = m.r + thick + (i === 0 ? 0.55 : 0);
      add(
        m.x + Math.cos(a) * away,
        Math.sin(a) * away,
        m.from + (m.to - m.from) * u,
        [-Math.cos(a), -Math.sin(a), 0]
      );
    }
  } else if (g.kind === "bowsprit") {
    const steeve = (27 * Math.PI) / 180;
    const at = (d: number): P3 => [
      12.6 + d * Math.cos(steeve),
      0,
      8.7 + d * Math.sin(steeve),
    ];
    add(REVENGE_STEM_X + 3.4, s * (g.out - 1.5), WL + 5, toHer);
    add(REVENGE_STEM_X + 4, s * 5.5, WL + 8.6, [0, -s * 0.8, -0.5]);
    add(REVENGE_STEM_X + 3.2, s * 2.4, WL + 8.9, [0, -s * 0.8, -0.5]);
    // Round it and in along it, toward her bow.
    const turns = 2.4;
    const n = 19;
    for (let i = 0; i <= n; i += 1) {
      const u = i / n;
      const c = at(8.4 - 5.2 * u);
      const a = Math.PI / 2 - u * turns * Math.PI * 2;
      const thick = 0.42 * (1 - u) + 0.13 * u;
      const off = 0.2 + thick;
      const up = Math.cos(a - Math.PI / 2 + 0.6);
      const y = Math.sin(a - Math.PI / 2 + 0.6);
      add(
        c[0] - Math.sin(steeve) * up * off,
        s * -y * off,
        c[2] + Math.cos(steeve) * up * off,
        [Math.sin(steeve) * up, s * y, -Math.cos(steeve) * up]
      );
    }
  } else return freeShape(g, 0);
  return joined(g, p, ins);
}

/** Standing up out of the sea beside her, its tip curling over. */
export function freeShape(g: Grip, bend: number): Shape {
  const s = g.side;
  const p: P3[] = [];
  const lean = 0.8 + bend;
  const pts: [number, number, number][] = [
    // along, toward her, up
    [0.3, -0.6, 4.5],
    [0.2, -1.2, 9],
    [-0.4, -0.2, 13.2],
    [-1.1, 2.2, 16.6],
    [-1.6, 5.2, 18.1],
    [-1.8, 7.9, 17],
    [-1.7, 9.0, 14.6],
    [-1.4, 7.9, 12.7],
    [-1.2, 6.5, 13],
    [-1.1, 6.3, 14.2],
  ];
  for (const [a, b, c] of pts)
    p.push([
      g.x + a * lean * 1.4,
      s * (g.out - b * (0.55 + 0.25 * bend)),
      WL + c,
    ]);
  // (Its underside is inside the curl.)
  const ins = p.map((q, i): P3 => {
    const next = p[Math.min(p.length - 1, i + 1)];
    const was = p[Math.max(0, i - 1)];
    const ty = next[1] - was[1];
    const tz = next[2] - was[2];
    // A quarter turn from the way it goes: toward her at its foot, the
    // inside of the curl at its tip.
    return norm([0, -s * tz, s * ty]);
  });
  return joined(g, p, ins);
}

/** Fallen flat, away from her, on the sea. */
export function slapShape(g: Grip): Shape {
  const s = g.side;
  const p: P3[] = [];
  const ins: P3[] = [];
  for (let i = 1; i <= 9; i += 1) {
    const u = i / 9;
    p.push([
      g.x + 5 * u * u * (g.x > 0 ? 1 : -1),
      s * (g.out + 25 * u),
      WL + 3 * Math.sin(Math.PI * Math.min(1, u * 1.5)) * (1 - u) + 0.1,
    ]);
    ins.push([0, -0.2 * s, -1]);
  }
  return joined(g, p, ins);
}

export interface ArmShapes {
  grip: Shape;
  free: Shape;
  slap: Shape;
}

/** An arm's three shapes, on her other side when the fight is mirrored. */
export function armShapes(i: number, mirror: ArmSide): ArmShapes {
  const g: Grip = { ...GRIPS[i], side: (GRIPS[i].side * mirror) as ArmSide };
  return {
    grip: gripShape(g),
    free: freeShape(g, 0.35 * Math.sin(i * 2.4)),
    slap: slapShape(g),
  };
}

/** Its side of her (+1 port). */
export function armSide(i: number, mirror: ArmSide): ArmSide {
  return (GRIPS[i].side * mirror) as ArmSide;
}

/**
 * The arm as it stands: `KNOTS` points and their inward ways written into
 * `p` and `ins` (three numbers each), her frame. The tip follows the rest a
 * little late, and a free arm sways. `sway` 0: still (reduced motion).
 */
export function bendArm(
  shapes: ArmShapes,
  pose: ArmPose,
  t: number,
  seed: number,
  sway: number,
  p: Float32Array,
  ins: Float32Array
): void {
  const { grip, free, slap } = shapes;
  for (let i = 0; i < KNOTS; i += 1) {
    const u = Math.max(0, (alongArm(i) - SURFACE_U) / (1 - SURFACE_U));
    // The foot goes first, the tip last.
    const late = 0.45 * u;
    const h = smooth(pose.hold * 1.45 - late);
    const f = Math.min(1, Math.max(0, pose.slap * (1 + 0.25 * u)));
    const loose = (1 - h) * (1 - f) * u * sway;
    const ph = seed * 6.3;
    const wx =
      loose *
      (2.6 * u * Math.sin(t * 0.9 + ph - u * 2.6) +
        pose.flinch * 1.6 * Math.sin(t * 23 + u * 9));
    const wy =
      loose *
      (1.9 * u * Math.sin(t * 0.7 + ph * 1.7 - u * 2.2) +
        pose.flinch * 1.6 * Math.cos(t * 21 + u * 8));
    // Holding on, it squeezes: a slow swell along it.
    const squeeze = h * u * sway * 0.05 * Math.sin(t * 2.1 - u * 9 + ph);
    for (let k = 0; k < 3; k += 1) {
      let v = free.p[i][k] + (k === 0 ? wx : k === 1 ? wy : 0);
      v += (grip.p[i][k] - v) * h;
      v += (slap.p[i][k] - v) * f;
      let n = free.in[i][k] * (1 - h) + grip.in[i][k] * h;
      n = n * (1 - f) + slap.in[i][k] * f;
      ins[i * 3 + k] = n;
      p[i * 3 + k] = v - n * squeeze;
    }
    // Coming up, and going down again.
    p[i * 3 + 2] -= (1 - pose.rise) * 25;
  }
}

function smooth(u: number): number {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
}
