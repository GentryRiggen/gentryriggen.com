// Engines: the propeller, the twin pod with its contra-rotating pair, and
// the jet. Spinning pieces turn about x; each prop has a blur disc that is
// drawn instead of its blades when it spins fast.
import {
  BoxGeometry,
  CylinderGeometry,
  TorusGeometry,
  type BufferGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  band,
  blades,
  blurDisc,
  endCap,
  lathe,
  merge,
  mirrorZ,
  type Piece,
  type Profile,
} from "./shared";

export function propeller(): Piece[] {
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
  const prop = blades(0.88, 0.02);
  return [
    { geometry: plate, paint: "metal" },
    { geometry: spinner, paint: "white", spins: true },
    { geometry: prop.blades, paint: "charcoal", spins: true },
    { geometry: prop.tips, paint: "orange", spins: true },
    { geometry: blurDisc(0.88, 0.03), paint: "glass", blur: true },
  ];
}

/** A slim nacelle that tapers to a point at the back. */
const POD: Profile = [
  [-0.7, 0.03],
  [-0.62, 0.1],
  [-0.4, 0.2],
  [-0.1, 0.26],
  [0.2, 0.27],
  [0.4, 0.26],
];

/**
 * A pod with two three-blade propellers one behind the other: the back one
 * turns the usual way, the front one (its mirror image, so opposite pitch)
 * the other way.
 */
export function twinProp(): Piece[] {
  const body = lathe(POD, 24);
  const scoop = new RoundedBoxGeometry(0.34, 0.1, 0.18, 2, 0.04);
  scoop.translate(0.12, -0.25, 0);
  // A low fairing along the top, sunk into the nacelle.
  const pylon = new RoundedBoxGeometry(0.62, 0.14, 0.07, 2, 0.03);
  pylon.translate(-0.2, 0.25, 0);
  const stubs = [1, -1].map((s) => {
    const c = new CylinderGeometry(0.03, 0.035, 0.14, 8);
    c.rotateZ(Math.PI / 2 + 0.2);
    c.translate(-0.02, 0.06, s * 0.255);
    return c;
  });
  const hubProfile: Profile = [
    [0.4, 0.2],
    [0.53, 0.195],
  ];
  const spinnerProfile: Profile = [
    [0.53, 0.19],
    [0.6, 0.175],
    [0.65, 0.13],
    [0.68, 0.07],
    [0.7, 0.001],
  ];
  const back = blades(0.5, 0.46, 0.12, 0.7);
  const front = blades(0.5, 0.6, 0.12, 0.7);
  return [
    { geometry: body, paint: "white" },
    { geometry: band(POD, 0.3, 0.4, 0.006), paint: "orange" },
    { geometry: band(POD, -0.32, -0.28, 0.005), paint: "seam" },
    { geometry: scoop, paint: "charcoal" },
    { geometry: pylon, paint: "white" },
    { geometry: merge(stubs), paint: "metal" },
    { geometry: lathe(hubProfile, 24), paint: "white", spins: true },
    { geometry: back.blades, paint: "charcoal", spins: true },
    { geometry: back.tips, paint: "orange", spins: true },
    { geometry: lathe(spinnerProfile, 24), paint: "white", spinsBack: true },
    { geometry: mirrorZ(front.blades), paint: "charcoal", spinsBack: true },
    { geometry: mirrorZ(front.tips), paint: "orange", spinsBack: true },
    {
      geometry: merge([blurDisc(0.5, 0.46), blurDisc(0.5, 0.6)]),
      paint: "glass",
      blur: true,
    },
  ];
}

const JET: Profile = [
  [-0.78, 0.235],
  [-0.5, 0.28],
  [0.1, 0.31],
  [0.6, 0.31],
  [0.85, 0.295],
  [0.96, 0.28],
];

/** An inside wall (a short lathe whose faces look in). */
function liner(x0: number, r0: number, x1: number, r1: number) {
  // A profile read back to front turns the faces inward.
  return lathe(
    [
      [x1, r1],
      [x0, r0],
    ],
    24
  );
}

/**
 * Intake lip, a dark intake with the compressor face inside, the nacelle,
 * a metal nozzle with the exhaust glow deep in it, and a pylon on top.
 */
export function jet(): Piece[] {
  const lip = new TorusGeometry(0.255, 0.03, 8, 28);
  lip.rotateY(Math.PI / 2);
  lip.translate(0.965, 0, 0);
  const fan: BufferGeometry[] = [];
  for (let i = 0; i < 14; i++) {
    const b = new BoxGeometry(0.012, 0.17, 0.05);
    b.rotateY(0.6);
    b.translate(0.74, 0.145, 0);
    b.rotateX((i * 2 * Math.PI) / 14);
    fan.push(b);
  }
  const hub = lathe(
    [
      [0.72, 0.09],
      [0.79, 0.075],
      [0.84, 0.04],
      [0.86, 0.001],
    ],
    16
  );
  const nozzle = lathe(
    [
      [-1.0, 0.2],
      [-0.78, 0.235],
    ],
    28
  );
  const plug = lathe(
    [
      [-0.97, 0.001],
      [-0.92, 0.05],
      [-0.84, 0.085],
      [-0.8, 0.09],
    ],
    16
  );
  const pylon = new RoundedBoxGeometry(0.9, 0.14, 0.08, 2, 0.035);
  pylon.translate(-0.15, 0.29, 0);
  return [
    { geometry: lathe(JET, 28), paint: "white" },
    { geometry: band(JET, 0.74, 0.86, 0.006), paint: "orange" },
    {
      geometry: merge([
        band(JET, 0.08, 0.11, 0.004),
        band(JET, -0.42, -0.39, 0.004),
      ]),
      paint: "seam",
    },
    { geometry: band(JET, -0.3, -0.18, 0.005), paint: "blue" },
    { geometry: lip, paint: "metal" },
    { geometry: liner(0.72, 0.245, 0.97, 0.255), paint: "charcoal" },
    { geometry: endCap(0.245, 0.72, 1), paint: "charcoal" },
    { geometry: merge(fan), paint: "metal" },
    { geometry: hub, paint: "white" },
    { geometry: nozzle, paint: "metal" },
    { geometry: liner(-1.0, 0.19, -0.8, 0.2), paint: "charcoal" },
    { geometry: endCap(0.2, -0.8, -1), paint: "glow", glow: true },
    { geometry: plug, paint: "metal" },
    { geometry: pylon, paint: "white" },
  ];
}
