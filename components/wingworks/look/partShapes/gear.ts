// Landing gear: the small and big wheels and the ski. Each hangs from its
// top face (the mount) and keeps wheels-down on any socket.
import {
  CylinderGeometry,
  ExtrudeGeometry,
  Quaternion,
  Shape,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { merge, type Piece } from "./shared";

export function wheelsSmall(): Piece[] {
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

/**
 * Fat low-pressure tyres for grass (outer radius 0.55, the sim's), on a
 * sturdy sprung V and an axle between them.
 */
export function wheelsBig(): Piece[] {
  const tyres: BufferGeometry[] = [];
  const rims: BufferGeometry[] = [];
  const caps: BufferGeometry[] = [];
  const legs: BufferGeometry[] = [];
  const axleY = -0.1;
  for (const side of [-1, 1]) {
    const z = side * 0.48;
    const tyre = new TorusGeometry(0.36, 0.19, 12, 30);
    tyre.scale(1, 1, 1.15);
    tyre.translate(0, axleY, z);
    tyres.push(tyre);
    const rim = new CylinderGeometry(0.25, 0.25, 0.3, 24);
    rim.rotateX(Math.PI / 2);
    rim.translate(0, axleY, z);
    rims.push(rim);
    const cap = new CylinderGeometry(0.09, 0.09, 0.36, 14);
    cap.rotateX(Math.PI / 2);
    cap.translate(0, axleY, z);
    caps.push(cap);
    // From the block down and out to the axle.
    const from = new Vector3(0, 0.52, side * 0.1);
    const to = new Vector3(0, axleY, side * 0.36);
    const d = new Vector3().subVectors(to, from);
    const leg = new RoundedBoxGeometry(0.16, d.length(), 0.08, 2, 0.03);
    leg.applyQuaternion(
      new Quaternion().setFromUnitVectors(
        new Vector3(0, 1, 0),
        d.clone().normalize()
      )
    );
    const mid = new Vector3().addVectors(from, to).multiplyScalar(0.5);
    leg.translate(mid.x, mid.y, mid.z);
    legs.push(leg);
  }
  const axle = new CylinderGeometry(0.045, 0.045, 0.74, 12);
  axle.rotateX(Math.PI / 2);
  axle.translate(0, axleY, 0);
  const block = new RoundedBoxGeometry(0.42, 0.14, 0.34, 2, 0.04);
  block.translate(0, 0.58, 0);
  return [
    { geometry: merge(tyres), paint: "tyre" },
    { geometry: merge(rims), paint: "white" },
    { geometry: merge(caps), paint: "orange" },
    { geometry: merge(legs), paint: "white" },
    { geometry: axle, paint: "metal" },
    { geometry: block, paint: "metal" },
  ];
}

/** A rod of radius r from a to b. */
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

/** A ski with an upturned toe on a short strut, and its check cable. */
export function skid(): Piece[] {
  // The ski's side outline (x forward, y up), extruded across z.
  const side = new Shape();
  side.moveTo(-0.57, -0.145);
  side.lineTo(0.28, -0.145);
  side.quadraticCurveTo(0.5, -0.145, 0.58, -0.02);
  side.lineTo(0.55, 0);
  side.quadraticCurveTo(0.47, -0.105, 0.28, -0.105);
  side.lineTo(-0.57, -0.105);
  side.quadraticCurveTo(-0.6, -0.125, -0.57, -0.145);
  const ski = new ExtrudeGeometry(side, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 8,
  });
  ski.translate(0, 0, -0.1);
  const strut = new RoundedBoxGeometry(0.11, 0.24, 0.07, 2, 0.025);
  strut.translate(0, 0.0, 0);
  const pad = new RoundedBoxGeometry(0.28, 0.04, 0.14, 2, 0.015);
  pad.translate(0, 0.13, 0);
  const bolt = new CylinderGeometry(0.03, 0.03, 0.13, 10);
  bolt.rotateX(Math.PI / 2);
  bolt.translate(0, -0.08, 0);
  const cable = rod(
    new Vector3(0.42, -0.09, 0),
    new Vector3(0.05, 0.1, 0),
    0.012
  );
  return [
    { geometry: ski, paint: "blue" },
    { geometry: strut, paint: "white" },
    { geometry: pad, paint: "metal" },
    { geometry: merge([bolt, cable]), paint: "orange" },
  ];
}
