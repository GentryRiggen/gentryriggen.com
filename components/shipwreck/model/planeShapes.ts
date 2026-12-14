/**
 * Propeller planes of 1941–42, one source for every plane Shipwreck draws
 * (pure: no three.js): the Lexington's air group parked on her flight deck
 * (`lexingtonRecipe.ts`), the planes found beside her on the dive
 * (`findShapes.ts`) and the plain attacking planes over the Arizona, the
 * Lexington and the Andrea Doria (`AirRaid.tsx` `planeGeometry`).
 *
 * Each plane is a round, tapering fuselage (rings of eight sides), its
 * engine's cowl with the dark engine face and a propeller, wings,
 * tailplane and fin cut to the type's outline, the canopy in side view,
 * and, on deck, its wheels. Sizes are the types' [WP]: the Grumman F4F-3
 * Wildcat (8.8 m long, 11.6 m across, a mid wing with square tips), the
 * Douglas SBD Dauntless (10.1 m, 12.7 m, a low wing with rounded tips and
 * a long two-seat canopy) and the Douglas TBD-1 Devastator (10.7 m,
 * 15.2 m, a broad low wing whose outer panels folded straight up, a very
 * long three-seat canopy). Their outlines are ours, from photographs.
 * "raider" is the attacking plane: no type and no markings (the
 * Arizona's convention), a low wing with rounded tips and a long canopy.
 *
 * Plane frame: metres, x forward (the nose), y to the left (port), z up
 * from the deck under its wheels (`airborne`: from the fuselage's centre
 * line, wheels up). The parked planes sit tail-down: their caller pitches
 * them.
 */

export type V3 = [number, number, number];
export type PlaneKind = "F4F" | "SBD" | "TBD" | "raider";
/** A part's paint: the caller maps it to colours. */
export type PlanePaint =
  "top" | "under" | "dark" | "glass" | "white" | "red" | "prop";

/** A flat outline with a thickness (`Prism`'s shape: n = u × v). */
export interface PlanePrism {
  o: V3;
  u: V3;
  v: V3;
  pts: [number, number][];
  depth: number;
  paint: PlanePaint;
  /** Left out below this detail level (0 low, 1 medium, 2 high). */
  lod?: 0 | 1 | 2;
}

/** A four-cornered panel facing `n` (the fuselage's skin). */
export interface PlaneQuad {
  pts: [V3, V3, V3, V3];
  n: V3;
  paint: PlanePaint;
  lod?: 0 | 1 | 2;
}

export interface PlaneParts {
  prisms: PlanePrism[];
  quads: PlaneQuad[];
}

/** Where a plane carries its stars (the caller draws them). */
export interface PlaneMarks {
  /** On each wing's upper surface (the left one; mirrored), its radius. */
  wing: { at: V3; r: number; folded: boolean; tilt?: number };
  /** On each side of the fuselage (the left one; mirrored), its radius. */
  side: { at: V3; r: number };
  /** The rudder: its hinge x, foot and top z (stripes across it). */
  rudder: { x: number; z0: number; z1: number; aftX: number };
}

/** A fuselage station: x, half-width, half-height, centre height. */
type Station = readonly [x: number, hw: number, hh: number, zc: number];

interface PlaneDesign {
  stations: readonly Station[];
  /** The canopy's side outline (x, z) and its half-width. */
  canopy: readonly [number, number][];
  canopyHw: number;
  /** A raised spine behind the canopy (the Wildcat's), side outline. */
  spine?: readonly [number, number][];
  /** The wing: height, dihedral (rad), left half's outline (x, y). */
  wingZ: number;
  dihedral: number;
  wing: readonly [number, number][];
  /** Folding outer panels: the fold's y and the panel's outline (x, along). */
  fold?: { y: number; panel: readonly [number, number][] };
  tailZ: number;
  tail: readonly [number, number][];
  /** The fin and rudder in side view (x, z). */
  fin: readonly [number, number][];
  /** The rudder's hinge x (stripes aft of it). */
  rudderX: number;
  /** Main wheels: y, radius; their legs' top z. */
  wheels: { y: number; r: number; legTop: number };
  blades: number;
  propR: number;
  marks: PlaneMarks;
}

const DESIGNS: Record<Exclude<PlaneKind, "raider">, PlaneDesign> = {
  // Grumman F4F-3: a short deep barrel of a body, the mid wing with square
  // tips, the small canopy on a raised spine, the narrow-track gear.
  F4F: {
    stations: [
      [4.3, 0.56, 0.56, 1.86],
      [4.05, 0.66, 0.66, 1.86],
      [3.15, 0.68, 0.7, 1.86],
      [2.3, 0.62, 0.76, 1.92],
      [0.8, 0.56, 0.72, 1.98],
      [-1.0, 0.44, 0.56, 2.02],
      [-2.6, 0.28, 0.4, 2.08],
      [-3.95, 0.05, 0.08, 2.25],
    ],
    canopy: [
      [1.75, 2.62],
      [1.35, 3.08],
      [0.45, 3.12],
      [0.25, 2.7],
    ],
    canopyHw: 0.34,
    spine: [
      [0.45, 2.7],
      [0.45, 3.0],
      [-2.2, 2.52],
      [-2.4, 2.3],
    ],
    wingZ: 1.72,
    dihedral: 0.05,
    wing: [
      [1.8, 0.3],
      [1.4, 5.8],
      [0.15, 5.8],
      [-0.4, 0.3],
    ],
    tailZ: 2.1,
    tail: [
      [-3.05, 0.1],
      [-3.35, 1.95],
      [-3.85, 2.0],
      [-4.0, 0.1],
    ],
    fin: [
      [-3.1, 2.35],
      [-3.7, 3.45],
      [-4.05, 3.52],
      [-4.3, 3.25],
      [-4.25, 2.15],
    ],
    rudderX: -3.85,
    wheels: { y: 1.1, r: 0.33, legTop: 1.35 },
    blades: 3,
    propR: 1.4,
    marks: {
      wing: { at: [0.75, 4.4, 1.86], r: 0.58, folded: false },
      side: { at: [-1.5, 0.5, 2.02], r: 0.46 },
      rudder: { x: -3.85, z0: 2.15, z1: 3.5, aftX: -4.28 },
    },
  },
  // Douglas SBD Dauntless: long and slim, a low wing with rounded tips,
  // the long two-seat greenhouse.
  SBD: {
    stations: [
      [5.0, 0.56, 0.56, 1.95],
      [4.7, 0.66, 0.68, 1.95],
      [3.85, 0.66, 0.72, 1.98],
      [2.7, 0.58, 0.74, 2.05],
      [0.4, 0.52, 0.7, 2.14],
      [-1.9, 0.4, 0.55, 2.2],
      [-3.6, 0.25, 0.38, 2.3],
      [-4.95, 0.05, 0.08, 2.5],
    ],
    canopy: [
      [2.35, 2.76],
      [1.95, 3.22],
      [-1.0, 3.26],
      [-1.55, 2.86],
    ],
    canopyHw: 0.36,
    wingZ: 1.45,
    dihedral: 0.1,
    wing: [
      [2.0, 0.4],
      [1.0, 6.05],
      [0.45, 6.33],
      [-0.25, 6.3],
      [-0.85, 5.75],
      [-1.4, 0.4],
    ],
    tailZ: 2.42,
    tail: [
      [-3.55, 0.1],
      [-3.95, 2.2],
      [-4.55, 2.32],
      [-4.85, 0.1],
    ],
    fin: [
      [-3.7, 2.6],
      [-4.45, 3.95],
      [-4.95, 4.05],
      [-5.2, 3.65],
      [-5.05, 2.4],
    ],
    rudderX: -4.6,
    wheels: { y: 1.7, r: 0.38, legTop: 1.35 },
    blades: 3,
    propR: 1.6,
    marks: {
      wing: { at: [0.3, 4.6, 1.62], r: 0.64, folded: false },
      side: { at: [-2.1, 0.44, 2.2], r: 0.46 },
      rudder: { x: -4.6, z0: 2.4, z1: 3.95, aftX: -5.15 },
    },
  },
  // Douglas TBD-1 Devastator: a broad low wing (its outer panels fold
  // straight up for the deck), the very long three-seat greenhouse.
  TBD: {
    stations: [
      [5.35, 0.58, 0.58, 2.2],
      [5.0, 0.7, 0.72, 2.2],
      [4.1, 0.72, 0.75, 2.22],
      [3.0, 0.62, 0.78, 2.3],
      [0.0, 0.56, 0.72, 2.45],
      [-2.5, 0.42, 0.56, 2.55],
      [-4.0, 0.28, 0.4, 2.65],
      [-5.3, 0.05, 0.08, 2.9],
    ],
    canopy: [
      [2.75, 3.02],
      [2.3, 3.52],
      [-2.0, 3.56],
      [-2.6, 3.12],
    ],
    canopyHw: 0.38,
    wingZ: 1.62,
    dihedral: 0.03,
    wing: [
      [2.15, 0.4],
      [2.05, 3.3],
      [-1.15, 3.3],
      [-1.35, 0.4],
    ],
    fold: {
      y: 3.3,
      panel: [
        [2.05, 0],
        [1.15, 4.0],
        [0.55, 4.3],
        [-0.3, 4.25],
        [-0.85, 3.65],
        [-1.15, 0],
      ],
    },
    tailZ: 2.78,
    tail: [
      [-3.9, 0.1],
      [-4.3, 2.5],
      [-4.95, 2.62],
      [-5.25, 0.1],
    ],
    fin: [
      [-4.0, 3.0],
      [-4.9, 4.4],
      [-5.4, 4.52],
      [-5.72, 4.05],
      [-5.5, 2.8],
    ],
    rudderX: -5.05,
    wheels: { y: 1.9, r: 0.4, legTop: 1.5 },
    blades: 3,
    propR: 1.65,
    marks: {
      // On the folded panels' upper surfaces, now facing outboard.
      wing: { at: [0.5, 3.4, 3.6], r: 0.72, folded: true },
      side: { at: [-2.9, 0.46, 2.6], r: 0.5 },
      rudder: { x: -5.05, z0: 2.85, z1: 4.45, aftX: -5.65 },
    },
  },
};

/** The attacking plane: a low wing with rounded tips, a long canopy. */
const RAIDER: PlaneDesign = {
  ...DESIGNS.SBD,
  wing: [
    [2.0, 0.4],
    [1.2, 5.6],
    [0.6, 6.6],
    [-0.2, 6.75],
    [-0.9, 6.2],
    [-1.35, 0.4],
  ],
};

/** A folded panel leans in this far from upright (rad; ours, photographs). */
const FOLD_LEAN = 0.08;
/** A wing's thickness (m). */
const WING_DEPTH = 0.2;

/**
 * The marks of a deck plane (for the caller's stars and stripes), the
 * wing's star put on the wing's upper surface (or a folded panel's).
 */
export function planeMarks(kind: Exclude<PlaneKind, "raider">): PlaneMarks {
  const d = DESIGNS[kind];
  const m = d.marks;
  const [x, y, z] = m.wing.at;
  if (m.wing.folded && d.fold) {
    const fz = d.wingZ + d.fold.y * Math.sin(d.dihedral);
    const h = (z - fz) / Math.cos(FOLD_LEAN);
    const yy =
      d.fold.y * Math.cos(d.dihedral) -
      h * Math.sin(FOLD_LEAN) +
      WING_DEPTH / 2;
    return { ...m, wing: { ...m.wing, at: [x, yy, z] } };
  }
  const zz = d.wingZ + y * Math.tan(d.dihedral) + WING_DEPTH / 2;
  return { ...m, wing: { ...m.wing, at: [x, y, zz], tilt: d.dihedral } };
}

/** A type's design (tests). */
export function planeDesign(kind: PlaneKind) {
  return kind === "raider" ? RAIDER : DESIGNS[kind];
}

/**
 * A plane's parts in its own frame. `folded`: a Devastator's outer wing
 * panels up (on deck); `airborne`: wheels up, centred on its fuselage's
 * line (z 0 there).
 */
export function planeParts(
  kind: PlaneKind,
  opts: { folded?: boolean; airborne?: boolean } = {}
): PlaneParts {
  const d = planeDesign(kind);
  // The raiders are far off and many: a six-sided body.
  const SIDES = kind === "raider" ? 6 : 8;
  const prisms: PlanePrism[] = [];
  const quads: PlaneQuad[] = [];
  const midZ = d.stations[3][3];
  const dz = opts.airborne ? -midZ : 0;
  const Z = (z: number) => z + dz;

  // The fuselage: rings of eight round the stations, panels between them.
  const ring = (s: Station): V3[] =>
    Array.from({ length: SIDES }, (_, i) => {
      const a = ((i + 0.5) / SIDES) * Math.PI * 2;
      return [s[0], s[1] * Math.cos(a), Z(s[3] + s[2] * Math.sin(a))];
    });
  const rings = d.stations.map(ring);
  for (let k = 0; k + 1 < rings.length; k += 1) {
    const a = rings[k];
    const b = rings[k + 1];
    const sa = d.stations[k];
    const sb = d.stations[k + 1];
    for (let i = 0; i < SIDES; i += 1) {
      const j = (i + 1) % SIDES;
      const mid = ((i + 1) / SIDES) * Math.PI * 2;
      // Outward: the ring's normal at the panel's middle (an ellipse's).
      const ny = Math.cos(mid) / Math.max(0.05, (sa[1] + sb[1]) / 2);
      const nz = Math.sin(mid) / Math.max(0.05, (sa[2] + sb[2]) / 2);
      const len = Math.hypot(ny, nz) || 1;
      // The cowl is the first span: blue-grey above, light grey below.
      const below = Math.sin(mid) < -0.3 && k > 0;
      quads.push({
        pts: [a[i], b[i], b[j], a[j]],
        n: [0, ny / len, nz / len],
        paint: below ? "under" : "top",
      });
    }
  }
  // The engine's face inside the cowl, the spinner and the propeller.
  const nose = d.stations[0];
  prisms.push({
    o: [nose[0], 0, Z(nose[3])],
    u: [0, 1, 0],
    v: [0, 0, 1],
    pts: ngon(8, nose[1] * 0.98, nose[2] * 0.98),
    depth: 0.06,
    paint: "dark",
  });
  const hub: V3 = [nose[0] + 0.12, 0, Z(nose[3])];
  prisms.push({
    o: hub,
    u: [0, 1, 0],
    v: [0, 0, 1],
    pts: ngon(6, 0.2),
    depth: 0.22,
    paint: "prop",
  });
  for (let b = 0; b < d.blades; b += 1) {
    const a = (b / d.blades) * Math.PI * 2 + 0.4;
    // In its disc: u across the blade, v out along it.
    prisms.push({
      o: [hub[0] + 0.05, 0, hub[2]],
      u: [0, -Math.sin(a), Math.cos(a)],
      v: [0, Math.cos(a), Math.sin(a)],
      pts: [
        [-0.09, 0.14],
        [0.11, 0.14],
        [0.07, d.propR],
        [-0.08, d.propR],
      ],
      depth: 0.05,
      paint: "prop",
    });
  }

  // The canopy in side view, and the Wildcat's spine.
  prisms.push({
    o: [0, 0, dz],
    u: [1, 0, 0],
    v: [0, 0, 1],
    pts: d.canopy.map(([x, z]) => [x, z] as [number, number]),
    depth: d.canopyHw * 2,
    paint: "glass",
  });
  if (d.spine)
    prisms.push({
      o: [0, 0, dz],
      u: [1, 0, 0],
      v: [0, 0, 1],
      pts: d.spine.map(([x, z]) => [x, z] as [number, number]),
      depth: 0.5,
      paint: "top",
    });

  // The wings: each half its outline, tilted up by the dihedral.
  const wing = (
    outline: readonly [number, number][],
    y0: number,
    z0: number,
    up: number,
    side: 1 | -1
  ) =>
    prisms.push({
      o: [0, side * y0, Z(z0)],
      u: [1, 0, 0],
      v: [0, side * Math.cos(up), Math.sin(up)],
      pts: outline.map(([x, y]) => [x, y] as [number, number]),
      depth: WING_DEPTH,
      paint: "top",
    });
  const folded = opts.folded === true && d.fold !== undefined;
  for (const s of [1, -1] as const) {
    wing(d.wing, 0, d.wingZ, d.dihedral, s);
    if (d.fold) {
      const fz = d.wingZ + d.fold.y * Math.sin(d.dihedral);
      // Folded: the outer panel stands up off its hinge, leaning in a
      // little (ours, photographs).
      wing(
        d.fold.panel,
        d.fold.y * Math.cos(d.dihedral),
        fz,
        folded ? Math.PI / 2 + FOLD_LEAN : d.dihedral,
        s
      );
    }
    // The tailplane.
    wing(d.tail, 0, d.tailZ, 0, s);
  }

  // The fin and rudder in side view, the rudder's stripes on it.
  prisms.push({
    o: [0, 0, dz],
    u: [1, 0, 0],
    v: [0, 0, 1],
    pts: d.fin.map(([x, z]) => [x, z] as [number, number]),
    depth: 0.14,
    paint: "top",
  });

  // On deck: the main wheels on their legs.
  if (!opts.airborne) {
    for (const s of [1, -1]) {
      const w = d.wheels;
      prisms.push({
        o: [0.8, s * w.y, w.r],
        u: [1, 0, 0],
        v: [0, 0, 1],
        pts: ngon(6, w.r),
        depth: 0.18,
        paint: "dark",
        lod: 1,
      });
      // The leg: a thin upright plate from the wheel's hub up.
      prisms.push({
        o: [0.8, s * w.y * 0.85, 0],
        u: [1, 0, 0],
        v: [0, 0, 1],
        pts: [
          [-0.08, w.r],
          [0.08, w.r],
          [0.12, w.legTop],
          [-0.12, w.legTop],
        ],
        depth: 0.1,
        paint: "dark",
        lod: 1,
      });
    }
  }
  return { prisms, quads };
}

/** A regular outline, `n` corners, radius `r` (and `rv` up). */
export function ngon(n: number, r: number, rv = r): [number, number][] {
  return Array.from({ length: n }, (_, i): [number, number] => {
    const t = (i / n) * Math.PI * 2;
    return [r * Math.cos(t), rv * Math.sin(t)];
  });
}
