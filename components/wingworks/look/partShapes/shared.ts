// What every part model is made of: the piece type and the helpers that
// build lathed bodies, airfoil wing panels and propellers. Parts are drawn
// in their own frame from lib/wingworks's catalog (+x forward, +y up, +z
// right; wings modelled as the right wing).
import {
  BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Quaternion,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { PARTS } from "@/lib/wingworks/parts/catalog";
import type { PartId } from "@/lib/wingworks/parts/types";

/** Which shared material a piece uses (see materials.ts). */
export type Paint =
  | "white"
  | "orange"
  | "blue"
  | "charcoal"
  | "tyre"
  | "metal"
  | "glass"
  | "seam"
  | "cargo"
  | "glow";

export interface Piece {
  geometry: BufferGeometry;
  paint: Paint;
  /** Spins with the engine (propeller blades and spinner). */
  spins?: boolean;
  /** Spins the other way (the front propeller of a contra-rotating pair). */
  spinsBack?: boolean;
  /** Only drawn while the engine spins fast (the blur disc). */
  blur?: boolean;
  /** The jet's exhaust glow, brightened with the throttle in flight. */
  glow?: boolean;
}

// ---------------------------------------------------------------- helpers

/** [x, radius] pairs, front (+x) last or first; revolved about the x axis. */
export type Profile = [number, number][];

/**
 * Revolves a profile about x. `phi` limits it to a slice (for stripes):
 * phi 0 is the +z side, PI the -z side.
 */
export function lathe(
  profile: Profile,
  segments = 28,
  phi: [number, number] = [0, Math.PI * 2]
): BufferGeometry {
  const pts = profile.map(([x, r]) => new Vector2(Math.max(r, 0.0001), x));
  const g = new LatheGeometry(pts, segments, phi[0], phi[1]);
  // Lathe height is +y: turn it to +x.
  g.rotateZ(-Math.PI / 2);
  return g;
}

/** Profile radius at x by straight interpolation. */
export function radiusAt(profile: Profile, x: number): number {
  const sorted = [...profile].sort((a, b) => a[0] - b[0]);
  if (x <= sorted[0][0]) return sorted[0][1];
  for (let i = 1; i < sorted.length; i++) {
    const [x1, r1] = sorted[i];
    const [x0, r0] = sorted[i - 1];
    if (x <= x1) return r0 + ((r1 - r0) * (x - x0)) / (x1 - x0 || 1);
  }
  return sorted[sorted.length - 1][1];
}

/** Moves each vertex by f(x) in y (a tail cone that rises). */
export function bendY(
  g: BufferGeometry,
  f: (x: number) => number
): BufferGeometry {
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + f(p.getX(i)));
  g.computeVertexNormals();
  return g;
}

/** A band around a lathed body, a hair proud of it. */
export function band(profile: Profile, x0: number, x1: number, grow = 0.006) {
  const steps = 4;
  const ring: Profile = [];
  for (let i = 0; i <= steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps;
    ring.push([x, radiusAt(profile, x) + grow]);
  }
  return lathe(ring);
}

/** A stripe along both sides of a lathed body (a cheat line). */
export function stripe(profile: Profile, x0: number, x1: number, half = 0.11) {
  const steps = 10;
  const line: Profile = [];
  for (let i = 0; i <= steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps;
    line.push([x, radiusAt(profile, x) + 0.004]);
  }
  const right = lathe(line, 4, [-half, 2 * half]);
  const left = lathe(line, 4, [Math.PI - half, 2 * half]);
  return [right, left];
}

/** Airfoil section, x 0 at the leading edge to 1 at the trailing edge. */
const CAMBERED: [number, number][] = [
  [1, 0.02],
  [0.8, 0.2],
  [0.55, 0.42],
  [0.3, 0.52],
  [0.12, 0.45],
  [0.03, 0.27],
  [0, 0.06],
  [0.03, -0.14],
  [0.12, -0.27],
  [0.3, -0.33],
  [0.55, -0.28],
  [0.8, -0.14],
  [1, -0.02],
];
export const SYMMETRIC: [number, number][] = [
  [1, 0.02],
  [0.75, 0.24],
  [0.45, 0.42],
  [0.2, 0.44],
  [0.06, 0.3],
  [0, 0],
  [0.06, -0.3],
  [0.2, -0.44],
  [0.45, -0.42],
  [0.75, -0.24],
  [1, -0.02],
];

export interface WingShape {
  /** Span from root (z0) to tip (z1), along +z. */
  z0: number;
  z1: number;
  rootChord: number;
  tipChord: number;
  /** Leading edge x at the root and at the tip. */
  rootLe: number;
  tipLe: number;
  rootThick: number;
  tipThick: number;
  section?: [number, number][];
  /** Close the root end. */
  rootCap?: boolean;
  tipCap?: boolean;
}

/**
 * A straight-tapered wing panel with an airfoil section: smooth over the
 * leading edge, a crisp trailing edge, flat end caps.
 */
export function wingPanel(w: WingShape): BufferGeometry {
  const section = w.section ?? CAMBERED;
  const n = section.length;
  const station = (t: number) => {
    const chord = w.rootChord + (w.tipChord - w.rootChord) * t;
    const le = w.rootLe + (w.tipLe - w.rootLe) * t;
    const thick = w.rootThick + (w.tipThick - w.rootThick) * t;
    const z = w.z0 + (w.z1 - w.z0) * t;
    return section.map(([u, v]) => [le - u * chord, v * thick, z] as const);
  };
  const a = station(0);
  const b = station(1);
  const pos: number[] = [];
  const push = (...pts: (readonly [number, number, number])[]) => {
    for (const p of pts) pos.push(p[0], p[1], p[2]);
  };
  // Sides: quads between root and tip, wound so normals face out.
  for (let i = 0; i < n - 1; i++) {
    push(a[i], b[i], b[i + 1]);
    push(a[i], b[i + 1], a[i + 1]);
  }
  // Trailing edge strip (last to first).
  push(a[n - 1], b[n - 1], b[0]);
  push(a[n - 1], b[0], a[0]);
  const side = new BufferGeometry();
  side.setAttribute("position", new Float32BufferAttribute(pos, 3));
  side.computeVertexNormals();
  smoothSides(side, n);

  const caps: number[] = [];
  const centre = (s: typeof a) => {
    let x = 0;
    let y = 0;
    for (const p of s) {
      x += p[0];
      y += p[1];
    }
    return [x / s.length, y / s.length, s[0][2]] as const;
  };
  const cap = (s: typeof a, flip: boolean) => {
    const c = centre(s);
    for (let i = 0; i < n; i++) {
      const p = s[i];
      const q = s[(i + 1) % n];
      if (flip) caps.push(...c, ...q, ...p);
      else caps.push(...c, ...p, ...q);
    }
  };
  if (w.rootCap !== false) cap(a, true);
  if (w.tipCap !== false) cap(b, false);
  if (caps.length === 0) return side;
  return merge([side, flatGeometry(caps)]);
}

/** Smooth normals across a panel's sides by averaging at equal positions. */
function smoothSides(g: BufferGeometry, n: number): void {
  // The sides are n-1 quads plus the trailing edge strip; averaging the
  // normals of coincident vertices on the sides (not the trailing strip)
  // keeps the leading edge round and the trailing edge sharp.
  const p = g.getAttribute("position");
  const nrm = g.getAttribute("normal");
  const sideVerts = (n - 1) * 6;
  const key = (i: number) =>
    `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  const sum = new Map<string, [number, number, number]>();
  for (let i = 0; i < sideVerts; i++) {
    const k = key(i);
    const s = sum.get(k) ?? [0, 0, 0];
    s[0] += nrm.getX(i);
    s[1] += nrm.getY(i);
    s[2] += nrm.getZ(i);
    sum.set(k, s);
  }
  for (let i = 0; i < sideVerts; i++) {
    const s = sum.get(key(i))!;
    const l = Math.hypot(s[0], s[1], s[2]) || 1;
    nrm.setXYZ(i, s[0] / l, s[1] / l, s[2] / l);
  }
  nrm.needsUpdate = true;
}

function flatGeometry(pos: number[]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Joins non-indexed geometries with position and normal only. */
export function merge(parts: BufferGeometry[]): BufferGeometry {
  const pos: number[] = [];
  const nrm: number[] = [];
  for (const raw of parts) {
    const g = raw.index ? raw.toNonIndexed() : raw;
    const p = g.getAttribute("position");
    const n = g.getAttribute("normal");
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nrm.push(n.getX(i), n.getY(i), n.getZ(i));
    }
  }
  const out = new BufferGeometry();
  out.setAttribute("position", new Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new Float32BufferAttribute(nrm, 3));
  return out;
}

/** Turns the span of a z-span panel to +y (fins). */
export function spanUp(g: BufferGeometry): BufferGeometry {
  g.rotateX(-Math.PI / 2);
  return g;
}

/** A wing split into a white panel and an accent tip. */
export function wingWithTip(
  w: WingShape,
  tipShare: number,
  tipPaint: Paint,
  up = false
): Piece[] {
  const zs = w.z0 + (w.z1 - w.z0) * (1 - tipShare);
  const t = 1 - tipShare;
  const mid = {
    chord: w.rootChord + (w.tipChord - w.rootChord) * t,
    le: w.rootLe + (w.tipLe - w.rootLe) * t,
    thick: w.rootThick + (w.tipThick - w.rootThick) * t,
  };
  let main = wingPanel({
    ...w,
    z1: zs,
    tipChord: mid.chord,
    tipLe: mid.le,
    tipThick: mid.thick,
    tipCap: false,
  });
  let tip = wingPanel({
    ...w,
    z0: zs,
    rootChord: mid.chord,
    rootLe: mid.le,
    rootThick: mid.thick,
    rootCap: false,
  });
  if (up) {
    main = spanUp(main);
    tip = spanUp(tip);
  }
  return [
    { geometry: main, paint: "white" },
    { geometry: tip, paint: tipPaint },
  ];
}

export const WING_INCIDENCE = (3 * Math.PI) / 180;

/** Shared nose and tail radii so bodies meet cleanly. */
export const BODY_R = 0.45;

/** A flat round end facing +x (`dir` 1) or -x (`dir` -1) at `x`. */
export function endCap(
  r: number,
  x: number,
  dir: 1 | -1,
  segments = 28
): BufferGeometry {
  const c = new CircleGeometry(r, segments);
  c.rotateY((dir * Math.PI) / 2);
  c.translate(x, 0, 0);
  return c;
}

/**
 * The mirror image across z = 0, still facing out: the scale reflects the
 * normals, and swapping two corners of each triangle puts the winding back.
 */
export function mirrorZ(raw: BufferGeometry): BufferGeometry {
  const g = merge([raw]);
  g.scale(1, 1, -1);
  const p = g.getAttribute("position");
  const n = g.getAttribute("normal");
  for (let i = 0; i < p.count; i += 3) {
    for (const a of [p, n]) {
      const x = a.getX(i + 1);
      const y = a.getY(i + 1);
      const z = a.getZ(i + 1);
      a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2));
      a.setXYZ(i + 2, x, y, z);
    }
  }
  return g;
}

/** y of an airfoil section's top (1) or bottom (-1) skin at chord fraction u. */
function skinAt(section: [number, number][], u: number, side: 1 | -1) {
  const lead = section.findIndex(([s]) => s === 0);
  const skin = (side === 1 ? section.slice(0, lead + 1) : section.slice(lead))
    .slice()
    .sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < skin.length; i++) {
    const [u1, v1] = skin[i];
    const [u0, v0] = skin[i - 1];
    if (u <= u1) return v0 + ((v1 - v0) * (u - u0)) / (u1 - u0 || 1);
  }
  return skin[skin.length - 1][1];
}

/**
 * A thin panel line on a wing panel's skin (a hinge line), from chord
 * fraction u0 to u1, over the span fractions t0..t1, on the top and bottom.
 * A straight-tapered panel is ruled along the span, so two triangles a side
 * lie on it exactly.
 */
export function chordLine(
  w: WingShape,
  u0: number,
  u1: number,
  t0 = 0,
  t1 = 1
): BufferGeometry {
  const section = w.section ?? CAMBERED;
  const at = (t: number, u: number, side: 1 | -1) => {
    const chord = w.rootChord + (w.tipChord - w.rootChord) * t;
    const le = w.rootLe + (w.tipLe - w.rootLe) * t;
    const thick = w.rootThick + (w.tipThick - w.rootThick) * t;
    const z = w.z0 + (w.z1 - w.z0) * t;
    const y = skinAt(section, u, side) * thick + side * 0.004;
    return [le - u * chord, y, z];
  };
  const pos: number[] = [];
  for (const side of [1, -1] as const) {
    const a = at(t0, u0, side);
    const b = at(t1, u0, side);
    const c = at(t1, u1, side);
    const d = at(t0, u1, side);
    // Wound to face up on top, down underneath.
    if (side === 1) pos.push(...a, ...d, ...c, ...a, ...c, ...b);
    else pos.push(...a, ...c, ...d, ...a, ...b, ...c);
  }
  return flatGeometry(pos);
}

/**
 * A three-blade propeller's blades and orange tips about the x axis, at `x`,
 * `radius` long, turning the usual way (positive about +x). `k` scales the
 * blade's chord and thickness (1 is the big propeller's).
 */
export function blades(
  radius: number,
  x: number,
  hub = 0.1,
  k = radius / 0.88
): { blades: BufferGeometry; tips: BufferGeometry } {
  const all: BufferGeometry[] = [];
  const tips: BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const [main, tip] = wingWithTip(
      {
        z0: hub,
        z1: radius,
        rootChord: 0.2 * k,
        tipChord: 0.12 * k,
        rootLe: 0.1 * k,
        tipLe: 0.07 * k,
        rootThick: 0.05 * k,
        tipThick: 0.025 * k,
        section: CAMBERED,
      },
      0.1,
      "orange"
    ).map((p) => p.geometry);
    for (const g of [main, tip]) {
      // Chord along x becomes the blade's twist: pitch it ~22 degrees, set
      // it in the disc (y-z) and turn it to its place around the hub.
      g.rotateZ(-Math.PI / 2 + 0.38);
      g.translate(x, 0, 0);
      g.rotateX((i * 2 * Math.PI) / 3);
    }
    all.push(main);
    tips.push(tip);
  }
  return { blades: merge(all), tips: merge(tips) };
}

/** The see-through disc a fast propeller turns into. */
export function blurDisc(radius: number, x: number): BufferGeometry {
  const disc = new CircleGeometry(radius, 40);
  disc.rotateY(Math.PI / 2);
  disc.translate(x, 0, 0);
  return disc;
}

/**
 * Turns a geometry modelled along y and centred on its origin (a rod, a
 * strut) to run from a to b.
 */
export function between(
  g: BufferGeometry,
  a: Vector3,
  b: Vector3
): BufferGeometry {
  const d = new Vector3().subVectors(b, a).normalize();
  g.applyQuaternion(
    new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d)
  );
  const mid = new Vector3().addVectors(a, b).multiplyScalar(0.5);
  g.translate(mid.x, mid.y, mid.z);
  return g;
}

/** A thin round rod of radius r from a to b. */
export function rod(a: Vector3, b: Vector3, r: number): BufferGeometry {
  return between(new CylinderGeometry(r, r, a.distanceTo(b), 6), a, b);
}

/** A plain rounded box of the part's catalog size (a clever part until 0.2's Task 7). */
export function stand(id: PartId): () => Piece[] {
  return () => {
    const { x, y, z } = PARTS[id].size;
    const g = new RoundedBoxGeometry(x, y, z, 2, Math.min(x, y, z) * 0.2);
    return [{ geometry: g, paint: "white" }];
  };
}
