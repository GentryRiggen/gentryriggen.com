// The parts' 3D shapes, built in code (no model files): rounded bodies from
// lathed profiles, tapered wings with a real airfoil section, a three-blade
// propeller. Each part is drawn in its own frame from lib/wingworks's
// catalog (+x forward, +y up, +z right; wings modelled as the right wing)
// and stays inside its catalog box apart from small roots that tuck into
// whatever it is joined to. Geometry is made once per part and shared.
import {
  BufferGeometry,
  CircleGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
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
  | "cargo";

export interface Piece {
  geometry: BufferGeometry;
  paint: Paint;
  /** Spins with the engine (propeller blades and spinner). */
  spins?: boolean;
  /** Only drawn while the engine spins fast (the blur disc). */
  blur?: boolean;
}

// ---------------------------------------------------------------- helpers

/** [x, radius] pairs, front (+x) last or first; revolved about the x axis. */
type Profile = [number, number][];

/**
 * Revolves a profile about x. `phi` limits it to a slice (for stripes):
 * phi 0 is the +z side, PI the -z side.
 */
function lathe(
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
function radiusAt(profile: Profile, x: number): number {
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
function bendY(g: BufferGeometry, f: (x: number) => number): BufferGeometry {
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + f(p.getX(i)));
  g.computeVertexNormals();
  return g;
}

/** A band around a lathed body, a hair proud of it. */
function band(profile: Profile, x0: number, x1: number, grow = 0.006) {
  const steps = 4;
  const ring: Profile = [];
  for (let i = 0; i <= steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps;
    ring.push([x, radiusAt(profile, x) + grow]);
  }
  return lathe(ring);
}

/** A stripe along both sides of a lathed body (a cheat line). */
function stripe(profile: Profile, x0: number, x1: number, half = 0.11) {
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
const SYMMETRIC: [number, number][] = [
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

interface WingShape {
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
function wingPanel(w: WingShape): BufferGeometry {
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
function merge(parts: BufferGeometry[]): BufferGeometry {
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
function spanUp(g: BufferGeometry): BufferGeometry {
  g.rotateX(-Math.PI / 2);
  return g;
}

/** A wing split into a white panel and an accent tip. */
function wingWithTip(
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

const WING_INCIDENCE = (3 * Math.PI) / 180;

// ---------------------------------------------------------------- parts

/** Shared nose and tail radii so bodies meet cleanly. */
const BODY_R = 0.45;

const COCKPIT_PROFILE: Profile = [
  [-1.1, 0.45],
  [-0.6, 0.52],
  [0, 0.55],
  [0.45, 0.54],
  [0.8, 0.49],
  [1.0, 0.43],
  [1.1, 0.4],
];

function cockpit(): Piece[] {
  const body = lathe(COCKPIT_PROFILE, 32);
  // A slightly taller-than-wide section reads as a cabin, not a pipe.
  body.scale(1, 1.04, 1);
  const cowl = band(COCKPIT_PROFILE, 0.78, 1.1, 0.008);
  cowl.scale(1, 1.04, 1);
  const face = new CircleGeometry(0.4, 28);
  face.rotateY(Math.PI / 2);
  face.translate(1.1, 0, 0);
  const back = new CircleGeometry(0.45, 28);
  back.rotateY(-Math.PI / 2);
  back.translate(-1.1, 0, 0);
  // The canopy: a long bubble set into the top.
  const canopy = new SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  canopy.scale(0.6, 0.34, 0.4);
  canopy.translate(0.4, 0.33, 0);
  // The windscreen bow, where the canopy's section is 0.354 wide.
  const frame = new TorusGeometry(0.354, 0.026, 8, 28, Math.PI);
  frame.scale(1, 0.85, 1);
  frame.rotateY(Math.PI / 2);
  frame.translate(0.68, 0.33, 0);
  const [s1, s2] = stripe(COCKPIT_PROFILE, -1.1, 0.78, 0.09);
  const seam = band(COCKPIT_PROFILE, -0.35, -0.33, 0.004);
  return [
    { geometry: body, paint: "white" },
    { geometry: cowl, paint: "orange" },
    { geometry: face, paint: "metal" },
    { geometry: back, paint: "white" },
    { geometry: canopy, paint: "glass" },
    { geometry: frame, paint: "white" },
    { geometry: s1, paint: "blue" },
    { geometry: s2, paint: "blue" },
    { geometry: seam, paint: "seam" },
  ];
}

const FUSELAGE_PROFILE: Profile = [
  [-1, BODY_R],
  [1, BODY_R],
];

function fuselage(): Piece[] {
  const body = lathe(FUSELAGE_PROFILE, 32);
  const caps = [1, -1].map((s) => {
    const c = new CircleGeometry(BODY_R, 28);
    c.rotateY((s * Math.PI) / 2);
    c.translate(s, 0, 0);
    return c;
  });
  const [s1, s2] = stripe(FUSELAGE_PROFILE, -1, 1, 0.09);
  return [
    { geometry: body, paint: "white" },
    { geometry: merge(caps), paint: "white" },
    { geometry: band(FUSELAGE_PROFILE, 0.94, 1, 0.005), paint: "seam" },
    { geometry: band(FUSELAGE_PROFILE, -1, -0.94, 0.005), paint: "seam" },
    { geometry: s1, paint: "blue" },
    { geometry: s2, paint: "blue" },
  ];
}

const NOSE_PROFILE: Profile = [
  [-0.4, BODY_R],
  [-0.2, 0.43],
  [0, 0.37],
  [0.15, 0.29],
  [0.27, 0.19],
  [0.35, 0.1],
  [0.4, 0.001],
];

function noseCone(): Piece[] {
  const base = new CircleGeometry(BODY_R, 28);
  base.rotateY(-Math.PI / 2);
  base.translate(-0.4, 0, 0);
  const tip: Profile = NOSE_PROFILE.filter(([x]) => x >= 0.15);
  return [
    {
      geometry: lathe(
        NOSE_PROFILE.filter(([x]) => x <= 0.15),
        32
      ),
      paint: "white",
    },
    { geometry: lathe(tip, 32), paint: "orange" },
    { geometry: base, paint: "white" },
  ];
}

const TAIL_PROFILE: Profile = [
  [-0.8, 0.14],
  [-0.5, 0.22],
  [-0.1, 0.31],
  [0.3, 0.37],
  [0.8, 0.4],
];
/** The tail cone's top runs level; its belly sweeps up. */
const tailRise = (x: number) => (0.4 - radiusAt(TAIL_PROFILE, x)) * 0.85;

function tailCone(): Piece[] {
  const body = bendY(lathe(TAIL_PROFILE, 28), tailRise);
  const end = new CircleGeometry(0.14, 20);
  end.rotateY(-Math.PI / 2);
  end.translate(-0.8, tailRise(-0.8), 0);
  const front = new CircleGeometry(0.4, 28);
  front.rotateY(Math.PI / 2);
  front.translate(0.8, 0, 0);
  const [s1, s2] = stripe(TAIL_PROFILE, 0.2, 0.8, 0.09);
  return [
    { geometry: body, paint: "white" },
    { geometry: end, paint: "orange" },
    { geometry: front, paint: "white" },
    { geometry: bendY(s1, tailRise), paint: "blue" },
    { geometry: bendY(s2, tailRise), paint: "blue" },
  ];
}

function wing(span: number, chord: number, thick: number): Piece[] {
  const half = span / 2;
  const pieces = wingWithTip(
    {
      z0: -half - 0.12,
      z1: half,
      rootChord: chord,
      tipChord: chord * 0.62,
      rootLe: chord / 2,
      tipLe: chord / 2 - chord * 0.16,
      rootThick: thick,
      tipThick: thick * 0.62,
    },
    0.09,
    "orange"
  );
  for (const p of pieces) p.geometry.rotateZ(WING_INCIDENCE);
  return pieces;
}

function tailFin(): Piece[] {
  // Laid out along z, then stood up: the root (tucked into the body below
  // the base at y -0.5) to the tip at +0.5, swept back.
  return wingWithTip(
    {
      z0: -0.62,
      z1: 0.5,
      rootChord: 0.9,
      tipChord: 0.42,
      rootLe: 0.45,
      tipLe: 0.02,
      rootThick: 0.09,
      tipThick: 0.06,
      section: SYMMETRIC,
    },
    0.16,
    "orange",
    true
  );
}

function tailplane(): Piece[] {
  return wingWithTip(
    {
      z0: -0.86,
      z1: 0.7,
      rootChord: 0.8,
      tipChord: 0.5,
      rootLe: 0.4,
      tipLe: 0.28,
      rootThick: 0.07,
      tipThick: 0.05,
      section: SYMMETRIC,
    },
    0.14,
    "orange"
  );
}

function propeller(): Piece[] {
  const spinnerProfile: Profile = [
    [-0.16, 0.24],
    [-0.06, 0.235],
    [0.04, 0.2],
    [0.12, 0.14],
    [0.17, 0.07],
    [0.2, 0.001],
  ];
  const spinner = lathe(spinnerProfile, 28);
  const plate = new CylinderGeometry(0.26, 0.26, 0.04, 28);
  plate.rotateZ(Math.PI / 2);
  plate.translate(-0.18, 0, 0);
  const blades: BufferGeometry[] = [];
  const tips: BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const shape = {
      rootChord: 0.2,
      tipChord: 0.12,
      rootLe: 0.1,
      tipLe: 0.07,
      rootThick: 0.05,
      tipThick: 0.025,
      section: CAMBERED,
    };
    const [main, tip] = wingWithTip(
      { ...shape, z0: 0.1, z1: 0.88 },
      0.1,
      "orange"
    ).map((p) => p.geometry);
    for (const g of [main, tip]) {
      // Chord along x becomes the blade's twist: pitch it ~22 degrees, set
      // it in the disc (y-z) and turn it to its place around the hub.
      g.rotateZ(-Math.PI / 2 + 0.38);
      g.translate(0.02, 0, 0);
      g.rotateX((i * 2 * Math.PI) / 3);
    }
    blades.push(main);
    tips.push(tip);
  }
  const disc = new CircleGeometry(0.88, 40);
  disc.rotateY(Math.PI / 2);
  disc.translate(0.03, 0, 0);
  return [
    { geometry: plate, paint: "metal" },
    { geometry: spinner, paint: "white", spins: true },
    { geometry: merge(blades), paint: "charcoal", spins: true },
    { geometry: merge(tips), paint: "orange", spins: true },
    { geometry: disc, paint: "glass", blur: true },
  ];
}

function tankSmall(): Piece[] {
  const r = 0.17;
  const profile: Profile = [
    [-0.5, 0.001],
    [-0.47, 0.08],
    [-0.4, 0.14],
    [-0.3, r],
    [0.25, r],
    [0.38, 0.15],
    [0.46, 0.1],
    [0.5, 0.001],
  ];
  const body = lathe(profile, 24);
  body.translate(0, -0.03, 0);
  const ring = band(profile, -0.06, 0.06, 0.006);
  ring.translate(0, -0.03, 0);
  const pylon = new RoundedBoxGeometry(0.46, 0.12, 0.06, 2, 0.025);
  pylon.translate(0, 0.15, 0);
  const cap = band(profile, 0.38, 0.5, 0.004);
  cap.translate(0, -0.03, 0);
  return [
    { geometry: body, paint: "white" },
    { geometry: ring, paint: "blue" },
    { geometry: cap, paint: "orange" },
    { geometry: pylon, paint: "metal" },
  ];
}

function wheelsSmall(): Piece[] {
  const tyres: BufferGeometry[] = [];
  const hubs: BufferGeometry[] = [];
  const caps: BufferGeometry[] = [];
  const legs: BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const z = side * 0.38;
    // A fat low-poly tyre: a lathed section around the axle (z).
    const tyre = new TorusGeometry(0.2, 0.1, 10, 24);
    tyre.translate(0, -0.1, z);
    tyres.push(tyre);
    const hub = new CylinderGeometry(0.14, 0.14, 0.16, 20);
    hub.rotateX(Math.PI / 2);
    hub.translate(0, -0.1, z);
    hubs.push(hub);
    const cap = new CylinderGeometry(0.05, 0.05, 0.2, 12);
    cap.rotateX(Math.PI / 2);
    cap.translate(0, -0.1, z);
    caps.push(cap);
    // A flat spring leg from the centre block down and out to the axle.
    const leg = new RoundedBoxGeometry(0.12, 0.05, 0.56, 2, 0.02);
    leg.rotateX(side * 0.86);
    leg.translate(0, 0.12, z * 0.52);
    legs.push(leg);
  }
  const block = new RoundedBoxGeometry(0.34, 0.12, 0.3, 2, 0.04);
  block.translate(0, 0.34, 0);
  return [
    { geometry: merge(tyres), paint: "tyre" },
    { geometry: merge(hubs), paint: "white" },
    { geometry: merge(caps), paint: "orange" },
    { geometry: merge(legs), paint: "white" },
    { geometry: block, paint: "metal" },
  ];
}

function cargoBox(): Piece[] {
  const box = new RoundedBoxGeometry(1, 0.5, 0.74, 3, 0.1);
  box.translate(0, -0.04, 0);
  const straps = [-0.28, 0.28].map((x) => {
    const s = new RoundedBoxGeometry(0.08, 0.52, 0.76, 2, 0.1);
    s.translate(x, -0.04, 0);
    return s;
  });
  const pylon = new RoundedBoxGeometry(0.5, 0.1, 0.1, 2, 0.03);
  pylon.translate(0, 0.24, 0);
  return [
    { geometry: box, paint: "cargo" },
    { geometry: merge(straps), paint: "blue" },
    { geometry: pylon, paint: "metal" },
  ];
}

/** A plain rounded box of the part's catalog size, until its own model (0.2) is drawn. */
function stand(id: PartId): () => Piece[] {
  return () => {
    const { x, y, z } = PARTS[id].size;
    const g = new RoundedBoxGeometry(x, y, z, 2, Math.min(x, y, z) * 0.2);
    return [{ geometry: g, paint: "white" }];
  };
}

const BUILDERS: Record<PartId, () => Piece[]> = {
  cockpit,
  fuselage,
  "nose-cone": noseCone,
  "tail-cone": tailCone,
  "wing-small": () => wing(3.6, 1.4, 0.13),
  "wing-big": () => wing(4.4, 1.8, 0.16),
  "tail-fin": tailFin,
  tailplane,
  propeller,
  "tank-small": tankSmall,
  "wheels-small": wheelsSmall,
  "cargo-box": cargoBox,
  "cockpit-big": stand("cockpit-big"),
  "fuselage-long": stand("fuselage-long"),
  wedge: stand("wedge"),
  "wing-delta": stand("wing-delta"),
  "wing-biplane": stand("wing-biplane"),
  "fin-big": stand("fin-big"),
  "twin-prop": stand("twin-prop"),
  jet: stand("jet"),
  "tank-big": stand("tank-big"),
  "tank-wing": stand("tank-wing"),
  "wheels-big": stand("wheels-big"),
  skid: stand("skid"),
  "cargo-big": stand("cargo-big"),
  balloon: stand("balloon"),
  booster: stand("booster"),
  parachute: stand("parachute"),
  floats: stand("floats"),
};

const cache = new Map<PartId, Piece[]>();

/** The part's pieces; made once and shared by every copy of the part. */
export function partPieces(id: PartId): Piece[] {
  let pieces = cache.get(id);
  if (!pieces) {
    pieces = BUILDERS[id]();
    for (const p of pieces) p.geometry.computeBoundingSphere();
    cache.set(id, pieces);
  }
  return pieces;
}
