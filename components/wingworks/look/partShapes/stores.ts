// Stores that hang under the plane: fuel tanks and cargo boxes. Tanks are
// lathed with pointed ends; boxes are rounded with straps or ribs.
import { CylinderGeometry, type BufferGeometry } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { band, lathe, merge, type Piece, type Profile } from "./shared";

export function tankSmall(): Piece[] {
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

/** A little round filler cap standing on a tank's top at (x, y). */
function filler(x: number, y: number): BufferGeometry {
  const c = new CylinderGeometry(0.05, 0.055, 0.05, 14);
  c.translate(x, y, 0);
  return c;
}

export function tankBig(): Piece[] {
  const r = 0.26;
  const dy = -0.04;
  const profile: Profile = [
    [-0.9, 0.001],
    [-0.86, 0.1],
    [-0.76, 0.18],
    [-0.6, 0.24],
    [-0.44, r],
    [0.44, r],
    [0.62, 0.23],
    [0.76, 0.16],
    [0.86, 0.08],
    [0.9, 0.001],
  ];
  const shift = (g: BufferGeometry) => g.translate(0, dy, 0);
  const pylon = new RoundedBoxGeometry(0.8, 0.12, 0.08, 2, 0.03);
  pylon.translate(-0.08, 0.24, 0);
  return [
    { geometry: shift(lathe(profile, 28)), paint: "white" },
    {
      geometry: shift(
        merge([
          band(profile, -0.3, -0.24, 0.006),
          band(profile, 0.24, 0.3, 0.006),
        ])
      ),
      paint: "blue",
    },
    { geometry: shift(band(profile, 0.7, 0.9, 0.004)), paint: "orange" },
    { geometry: filler(0.46, r + dy + 0.01), paint: "orange" },
    { geometry: pylon, paint: "metal" },
  ];
}

/** A tip tank: a slim torpedo that sits on the wing tip by its side. */
export function tankWing(): Piece[] {
  const r = 0.16;
  const profile: Profile = [
    [-0.8, 0.001],
    [-0.73, 0.06],
    [-0.58, 0.12],
    [-0.38, r],
    [0.3, r],
    [0.5, 0.135],
    [0.66, 0.08],
    [0.76, 0.03],
    [0.8, 0.001],
  ];
  return [
    { geometry: lathe(profile, 24), paint: "white" },
    { geometry: band(profile, 0.56, 0.8, 0.004), paint: "orange" },
    { geometry: band(profile, -0.16, -0.1, 0.006), paint: "blue" },
    { geometry: filler(0.12, r + 0.01), paint: "orange" },
  ];
}

export function cargoBox(): Piece[] {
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

/** A ribbed container with blue end frames and latches on its doors. */
export function cargoBig(): Piece[] {
  const dy = -0.05;
  const box = new RoundedBoxGeometry(1.7, 0.78, 1.04, 2, 0.08);
  box.translate(0, dy, 0);
  const ribs = [-0.5, -0.17, 0.17, 0.5].map((x) => {
    const g = new RoundedBoxGeometry(0.05, 0.8, 1.06, 1, 0.02);
    g.translate(x, dy, 0);
    return g;
  });
  // Each end's frame: four rounded bars round the door edge.
  const frame: BufferGeometry[] = [];
  for (const x of [-0.84, 0.84]) {
    for (const y of [-0.385, 0.385]) {
      const g = new RoundedBoxGeometry(0.08, 0.1, 1.08, 1, 0.03);
      g.translate(x, dy + y, 0);
      frame.push(g);
    }
    for (const z of [-0.49, 0.49]) {
      const g = new RoundedBoxGeometry(0.08, 0.82, 0.1, 1, 0.03);
      g.translate(x, dy, z);
      frame.push(g);
    }
  }
  const latches: BufferGeometry[] = [];
  for (const z of [-0.535, 0.535])
    for (const x of [-0.335, 0.335]) {
      const g = new RoundedBoxGeometry(0.12, 0.14, 0.03, 1, 0.01);
      g.translate(x, dy, z);
      latches.push(g);
    }
  const pylon = new RoundedBoxGeometry(0.9, 0.12, 0.12, 2, 0.03);
  pylon.translate(0, 0.39, 0);
  return [
    { geometry: box, paint: "cargo" },
    { geometry: merge(ribs), paint: "seam" },
    { geometry: merge(frame), paint: "blue" },
    { geometry: merge(latches), paint: "orange" },
    { geometry: pylon, paint: "metal" },
  ];
}
