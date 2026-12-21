// Wings and tail surfaces: tapered panels with a real airfoil section and
// an accent tip, the delta, the biplane pair and the fins. Wings are the
// right-hand wing (root at -z); a left wing is the same drawn mirrored.
import {
  CylinderGeometry,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  SYMMETRIC,
  WING_INCIDENCE,
  chordLine,
  merge,
  spanUp,
  wingWithTip,
  type Piece,
  type WingShape,
} from "./shared";

export function wing(span: number, chord: number, thick: number): Piece[] {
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

export function tailFin(): Piece[] {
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

export function tailplane(): Piece[] {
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

/**
 * A cropped delta: a long root, the leading edge swept back to a short tip
 * over the middle of the box (where its tip and under sockets are), a thin
 * trailing edge with an elevon line, and a blue stripe along the front.
 */
export function wingDelta(): Piece[] {
  const shape: WingShape = {
    z0: -1.62,
    z1: 1.5,
    rootChord: 2.9,
    tipChord: 0.55,
    rootLe: 1.45,
    tipLe: -0.2,
    rootThick: 0.12,
    tipThick: 0.05,
    section: SYMMETRIC,
  };
  const pieces: Piece[] = [
    ...wingWithTip(shape, 0.08, "orange"),
    { geometry: chordLine(shape, 0.06, 0.2, 0.06, 0.92), paint: "blue" },
    { geometry: chordLine(shape, 0.78, 0.8, 0.06, 0.92), paint: "seam" },
  ];
  for (const p of pieces) p.geometry.rotateZ(WING_INCIDENCE);
  return pieces;
}

/** A thin round rod from a to b. */
function rod(a: Vector3, b: Vector3, r: number): BufferGeometry {
  const d = new Vector3().subVectors(b, a);
  const g = new CylinderGeometry(r, r, d.length(), 6);
  g.applyQuaternion(
    new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize())
  );
  const mid = new Vector3().addVectors(a, b).multiplyScalar(0.5);
  g.translate(mid.x, mid.y, mid.z);
  return g;
}

/** Half the gap between the biplane's panels. */
const GAP = 0.72;

/**
 * Two stacked panels, the top one a little ahead and reaching in over the
 * body, held by a pair of struts at the root and out near the tip, with
 * crossed bracing wires between.
 */
export function wingBiplane(): Piece[] {
  const upper: WingShape = {
    z0: -2.25,
    z1: 1.8,
    rootChord: 1.24,
    tipChord: 1.08,
    rootLe: 0.68,
    tipLe: 0.6,
    rootThick: 0.12,
    tipThick: 0.1,
  };
  const lower: WingShape = {
    ...upper,
    z0: -1.92,
    z1: 1.62,
    rootLe: 0.6,
    tipLe: 0.52,
  };
  const top = wingWithTip(upper, 0.07, "orange");
  const bottom = wingWithTip(lower, 0.08, "orange");
  for (const p of top) p.geometry.translate(0, GAP, 0);
  for (const p of bottom) p.geometry.translate(0, -GAP, 0);
  const struts: BufferGeometry[] = [];
  for (const z of [-1.66, 1.3]) {
    for (const x of [0.3, -0.32]) {
      const s = new RoundedBoxGeometry(0.1, 2 * GAP, 0.045, 2, 0.02);
      s.translate(x + 0.04, 0, z);
      struts.push(s);
    }
  }
  const wires: BufferGeometry[] = [];
  for (const x of [0.32, -0.3]) {
    const lo = (z: number) => new Vector3(x, -GAP + 0.04, z);
    const hi = (z: number) => new Vector3(x + 0.06, GAP - 0.04, z);
    wires.push(
      rod(lo(-1.62), hi(1.26), 0.011),
      rod(hi(-1.62), lo(1.26), 0.011)
    );
  }
  const pieces: Piece[] = [
    ...top,
    ...bottom,
    { geometry: merge(struts), paint: "blue" },
    { geometry: merge(wires), paint: "metal" },
  ];
  for (const p of pieces) p.geometry.rotateZ(WING_INCIDENCE);
  return pieces;
}

/** A tall swept fin with a blue rudder down its back edge. */
export function finBig(): Piece[] {
  const shape: WingShape = {
    z0: -1.0,
    z1: 0.85,
    rootChord: 1.25,
    tipChord: 0.5,
    rootLe: 0.62,
    tipLe: -0.05,
    rootThick: 0.1,
    tipThick: 0.06,
    section: SYMMETRIC,
  };
  return [
    ...wingWithTip(shape, 0.14, "orange", true),
    {
      geometry: spanUp(chordLine(shape, 0.75, 0.97, 0.1, 0.86)),
      paint: "blue",
    },
  ];
}
