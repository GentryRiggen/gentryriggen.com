import type { ArmPose, ArmSide } from "./fight";
import type { Grip, Held, Post } from "./ships";

/**
 * Where the kraken's arms go, pure: each a curve in her frame (metres, x
 * forward, y to port, z up from her keel), from the dark under her, out of
 * the sea beside her, and round something of hers (`Grip`, `ships.ts`): over
 * her waist from rail to rail, tight round the whole of her, up a mast or a
 * funnel, or along her bowsprit. Every point also says which way her timber
 * lies (`in`), so the suckers always face what they hold.
 *
 * Three shapes, the same number of points each, so an arm goes from one to
 * the next by mixing them: standing free, holding on, and fallen flat on
 * the sea. Everything grows with the kraken (`Held.k`, 1 round the Queen
 * Anne's Revenge).
 */
export type P3 = [number, number, number];

/** Points along an arm: this many, the first `DEEP` of them in the deep. */
export const KNOTS = 96;
export const DEEP = 9;
/** Where the surface is along it (share of its length). */
const SURFACE_U = 0.4;
/** An arm's thickness (radius, m, at size 1): in the deep, and at its tip. */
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

/** The arm's radius a share `u` of the way along it (at size 1). */
export function armRadius(u: number): number {
  const v = Math.min(1, Math.max(0, (u - 0.34) / 0.66));
  return TIP + (THICK - TIP) * (1 - v) ** 0.82;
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

function deep(g: Grip, { k, wl }: Held): { p: P3[]; in: P3[] } {
  const s = g.side;
  const p: P3[] = [
    [g.x * 0.2, s * 1.5 * k, wl - 31 * k],
    [g.x * 0.5, s * 6 * k, wl - 22 * k],
    [g.x * 0.85, s * (g.out - 1.5 * k), wl - 11 * k],
    [g.x, s * (g.out + 0.4 * k), wl - 3.5 * k],
  ];
  return { p, in: p.map((): P3 => [0, -s, 0]) };
}

/** Both parts joined: `DEEP` points under the sea, the rest over it (the
 *  same for each shape, so an arm's foot stays where it came up). */
function joined(g: Grip, her: Held, p: P3[], ins: P3[]): Shape {
  const d = deep(g, her);
  const foot: P3 = [g.x, g.side * g.out, her.wl];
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

/** The arm's own coil round a post: from the rail, round and up. */
function coil(
  m: Post,
  s: ArmSide,
  k: number,
  fromX: number,
  add: (x: number, y: number, z: number, i: P3) => void
): void {
  const ry = m.ry ?? m.r;
  const a0 = Math.atan2(s * 1, fromX - m.x);
  const n = Math.round(m.turns * 8);
  for (let i = 0; i <= n; i += 1) {
    const u = i / n;
    const a = a0 - s * u * m.turns * Math.PI * 2;
    const thick = (0.44 * (1 - u) + 0.13 * u) * k;
    const away = thick + (i === 0 ? 0.55 * k : 0);
    const z = m.from + (m.to - m.from) * u;
    add(
      m.x - (m.rake ?? 0) * (z - m.from) + Math.cos(a) * (m.r + away),
      Math.sin(a) * (ry + away),
      z,
      [-Math.cos(a), -Math.sin(a), 0]
    );
  }
}

type P2 = readonly [number, number];

/** The tight outline round `pts`, from the near side's top corner over the
 *  top and down the far side ([toward the arm, up]). */
export function wrapPath(pts: readonly P2[]): P2[] {
  const all = [
    ...pts.map(([h, z]): P2 => [h, z]),
    ...pts.map(([h, z]): P2 => [-h, z]),
  ].sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const turn = (o: P2, a: P2, b: P2) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  // The upper side, near to far.
  const up: P2[] = [];
  for (const q of all) {
    while (up.length > 1 && turn(up[up.length - 2], up[up.length - 1], q) <= 0)
      up.pop();
    up.push(q);
  }
  // Then the far side down: the lower hull's far half.
  const far = up[up.length - 1];
  const down = all
    .filter((q) => q[0] <= 0 && q[1] < far[1])
    .sort((a, b) => b[1] - a[1]);
  const path = [...up];
  for (const q of down) {
    while (
      path.length > up.length &&
      turn(path[path.length - 2], path[path.length - 1], q) <= 0
    )
      path.pop();
    path.push(q);
  }
  return path;
}

/** Holding on. */
export function gripShape(g: Grip, her: Held): Shape {
  const s = g.side;
  const { k, wl } = her;
  const p: P3[] = [];
  const ins: P3[] = [];
  const add = (x: number, y: number, z: number, i: P3) => {
    p.push([x, y, z]);
    ins.push(i);
  };
  const toHer: P3 = [0, -s, -0.2];
  // Up out of the sea and over, to come down on her at x.
  const arch = (x: number, e: number, high: number, up: number) => {
    add((g.x * 2 + x) / 3, s * (g.out - 0.6 * k), wl + up * k, toHer);
    add((g.x + x * 2) / 3, s * (e + 4.4 * k), high - 0.3 * k, [
      0,
      -s * 0.7,
      -0.7,
    ]);
    add(x, s * (e + 1.7 * k), high - 1.2 * k, [0, -s * 0.5, -0.85]);
  };
  if (g.kind === "over") {
    const x = g.at;
    const top = her.rail(x);
    const e = her.edge(x, 20);
    const r = 0.62 * k;
    arch(x, e, top + 4.6 * k, 5);
    // Down on the rail, across her deck, over the other rail.
    add(x, s * (e + 0.05), top + r, [0, 0, -1]);
    add(x - 0.15, 0, top + r - 0.42, [0, 0, -1]);
    add(x - 0.25, -s * (e - 0.1), top + r - 0.12, [0, 0, -1]);
    // And down her far side, tight against her planks.
    const side = (z: number, off: number, dx: number) =>
      add(x - dx, -s * (her.edge(x - dx, z) + off * k), z, [0, s, 0]);
    add(x - 0.35, -s * (e + 0.6 * k), top - 0.25, [0, s * 0.8, -0.6]);
    side(top - 1.7, 0.5, 0.6);
    side(wl + 1.5, 0.42, 1);
    side(wl + 0.2, 0.34, 1.9);
    side(wl - 0.7, 0.26, 3.4);
    side(wl - 0.9, 0.2, 5);
  } else if (g.kind === "wrap") {
    const x = g.at;
    const path = wrapPath(her.section(x));
    const [e, top] = path[0];
    arch(x, e, top + 4.6 * k, 5);
    // Lying on every edge of her in turn, a little aft as it goes.
    let gone = 0;
    let total = 0;
    for (let i = 1; i < path.length; i += 1)
      total += Math.hypot(
        path[i][0] - path[i - 1][0],
        path[i][1] - path[i - 1][1]
      );
    // (Aft of where it was measured she may be wider: never inside her.)
    const clear = (v: number, at: number, z: number, off: number) =>
      v < 0 && z < her.deck(at) ? Math.min(v, -her.edge(at, z) - off * 0.9) : v;
    let last: P3 = [0, 0, -1];
    for (let i = 1; i < path.length; i += 1) {
      const [av, az] = path[i - 1];
      const [bv, bz] = path[i];
      const len = Math.hypot(bv - av, bz - az);
      if (len < 0.02 * k) continue;
      // Out of her, square to this edge of her.
      const nv = (bz - az) / len;
      const nz = -(bv - av) / len;
      const steps = Math.max(1, Math.ceil(len / (3 * k)));
      for (let j = 0; j <= steps; j += 1) {
        // (Off the corners themselves: the curve rounds them.)
        const w = steps === 1 ? 0.15 + 0.7 * j : j / steps;
        const u = (gone + len * w) / total;
        const off = (0.66 - 0.4 * u) * k;
        const at = x - 1.6 * k * u * u;
        const z = az + (bz - az) * w + nz * off;
        const v = clear(av + (bv - av) * w + nv * off, at, z, off);
        last = [0, -s * nv, -nz];
        add(at, s * v, z, last);
      }
      gone += len;
    }
    const end = p[p.length - 1];
    for (const m of [1.2, 2.4]) {
      const z = end[2] - (m / 6) * k;
      const at = end[0] - m * k;
      add(at, s * clear(s * end[1], at, z, 0.26 * k), z, last);
    }
  } else if (g.kind === "post") {
    const x = g.at;
    const top = her.rail(x);
    const e = her.edge(x, 20);
    add((g.x * 2 + x) / 3, s * (g.out - 0.6 * k), wl + 5.5 * k, toHer);
    add((g.x + x * 2) / 3, s * (e + 4.6 * k), top + 4 * k, [0, -s * 0.7, -0.7]);
    add(x, s * (e + 1.8 * k), top + 3 * k, [0, -s * 0.5, -0.85]);
    add(x, s * (e + 0.05), top + 0.6 * k, [0, 0, -1]);
    // Over the rail, across the deck to it, and up round it.
    coil(g.post, s, k, x, add);
  } else if (g.kind === "spar") {
    const { spar } = g;
    const slope = (spar.deg * Math.PI) / 180;
    spar.via.forEach(([x, y, z], i) =>
      add(x, s * y, z, i === 0 ? toHer : [0, -s * 0.8, -0.5])
    );
    // Round it and in along it, toward her bow.
    const turns = 2.4;
    const n = 19;
    for (let i = 0; i <= n; i += 1) {
      const u = i / n;
      const d = spar.from + (spar.to - spar.from) * u;
      const a = -u * turns * Math.PI * 2 + 0.6;
      const off = spar.r + (0.42 * (1 - u) + 0.13 * u) * k;
      const up = Math.cos(a);
      const y = Math.sin(a);
      add(
        spar.x + d * Math.cos(slope) - Math.sin(slope) * up * off,
        s * -y * off,
        spar.z + d * Math.sin(slope) + Math.cos(slope) * up * off,
        [Math.sin(slope) * up, s * y, -Math.cos(slope) * up]
      );
    }
  } else return freeShape(g, her, 0);
  return joined(g, her, p, ins);
}

/** Standing up out of the sea beside her, its tip curling over. */
export function freeShape(g: Grip, her: Held, bend: number): Shape {
  const s = g.side;
  const { k, wl } = her;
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
      g.x + a * lean * 1.4 * k,
      s * (g.out - b * (0.55 + 0.25 * bend) * k),
      wl + c * k,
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
  return joined(g, her, p, ins);
}

/** Fallen flat, away from her, on the sea. */
export function slapShape(g: Grip, her: Held): Shape {
  const s = g.side;
  const { k, wl } = her;
  const p: P3[] = [];
  const ins: P3[] = [];
  for (let i = 1; i <= 9; i += 1) {
    const u = i / 9;
    p.push([
      g.x + 5 * k * u * u * (g.x > 0 ? 1 : -1),
      s * (g.out + 25 * k * u),
      wl + (3 * Math.sin(Math.PI * Math.min(1, u * 1.5)) * (1 - u) + 0.1) * k,
    ]);
    ins.push([0, -0.2 * s, -1]);
  }
  return joined(g, her, p, ins);
}

export interface ArmShapes {
  grip: Shape;
  free: Shape;
  slap: Shape;
}

/** An arm's three shapes, on her other side when the fight is mirrored. */
export function armShapes(
  grips: readonly Grip[],
  her: Held,
  i: number,
  mirror: ArmSide
): ArmShapes {
  const g: Grip = { ...grips[i], side: armSide(grips, i, mirror) };
  return {
    grip: gripShape(g, her),
    free: freeShape(g, her, 0.35 * Math.sin(i * 2.4)),
    slap: slapShape(g, her),
  };
}

/** Its side of her (+1 port). */
export function armSide(
  grips: readonly Grip[],
  i: number,
  mirror: ArmSide
): ArmSide {
  return (grips[i].side * mirror) as ArmSide;
}

/**
 * The arm as it stands: `KNOTS` points and their inward ways written into
 * `p` and `ins` (three numbers each), her frame. The tip follows the rest a
 * little late, and a free arm sways. `sway` 0: still (reduced motion). `k`:
 * the kraken's size.
 */
export function bendArm(
  shapes: ArmShapes,
  pose: ArmPose,
  t: number,
  seed: number,
  sway: number,
  k: number,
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
    const loose = (1 - h) * (1 - f) * u * sway * k;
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
    const squeeze = h * u * sway * k * 0.05 * Math.sin(t * 2.1 - u * 9 + ph);
    for (let c = 0; c < 3; c += 1) {
      let v = free.p[i][c] + (c === 0 ? wx : c === 1 ? wy : 0);
      v += (grip.p[i][c] - v) * h;
      v += (slap.p[i][c] - v) * f;
      let n = free.in[i][c] * (1 - h) + grip.in[i][c] * h;
      n = n * (1 - f) + slap.in[i][c] * f;
      ins[i * 3 + c] = n;
      p[i * 3 + c] = v - n * squeeze;
    }
    // Coming up, and going down again.
    p[i * 3 + 2] -= (1 - pose.rise) * 25 * k;
  }
}

function smooth(u: number): number {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
}
