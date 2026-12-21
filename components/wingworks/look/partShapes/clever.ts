// The clever parts: a gas balloon on its rigging, a slim booster rocket, a
// packed parachute (and its open canopy, drawn in flight above the pack)
// and a twin-step float on struts.
import {
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Shape,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  band,
  endCap,
  lathe,
  merge,
  rod,
  type Paint,
  type Piece,
  type Profile,
} from "./shared";

/** [radius, height] pairs, bottom first; revolved about y. */
type Upright = [number, number][];

/**
 * A surface of revolution about y cut into `gores` slices, painted in
 * turn. `inside` turns the faces in (the inside of a canopy).
 */
function gored(
  profile: Upright,
  gores: number,
  paints: Paint[],
  steps = 3,
  inside = false
): Map<Paint, BufferGeometry[]> {
  const pts = (inside ? [...profile].reverse() : profile).map(
    ([r, y]) => new Vector2(Math.max(r, 0.0001), y)
  );
  const out = new Map<Paint, BufferGeometry[]>();
  const slice = (Math.PI * 2) / gores;
  for (let i = 0; i < gores; i++) {
    const g = new LatheGeometry(pts, steps, i * slice, slice);
    const paint = paints[i % paints.length];
    out.set(paint, [...(out.get(paint) ?? []), g]);
  }
  return out;
}

// ---------------------------------------------------------------- balloon

/** The balloon's load ring: it fills and empties toward this height. */
export const BALLOON_RING_Y = -1.36;

const ENVELOPE: Upright = [
  [0.18, -0.55],
  [0.46, -0.34],
  [0.8, -0.04],
  [1.08, 0.3],
  [1.24, 0.66],
  [1.28, 0.96],
  [1.22, 1.22],
  [1.04, 1.42],
  [0.72, 1.55],
  [0.36, 1.6],
  [0, 1.61],
];

/**
 * A round gas envelope in white and orange gores, a load tape round its
 * middle with rigging lines down to a ring, and the ring's post and plate.
 * Everything above the ring grows with the fill (`inflates`).
 */
export function balloon(): Piece[] {
  const envelope = gored(ENVELOPE, 12, ["white", "orange"], 3);
  const tape = new TorusGeometry(1.085, 0.03, 6, 48);
  tape.rotateX(Math.PI / 2);
  tape.translate(0, 0.3, 0);
  const neck = new LatheGeometry(
    [new Vector2(0.17, -0.7), new Vector2(0.19, -0.55)],
    16
  );
  const mouth = new TorusGeometry(0.175, 0.025, 6, 20);
  mouth.rotateX(Math.PI / 2);
  mouth.translate(0, -0.7, 0);
  const lines: BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8 + Math.PI / 8;
    lines.push(
      rod(
        new Vector3(Math.cos(a) * 1.07, 0.29, Math.sin(a) * 1.07),
        new Vector3(Math.cos(a) * 0.27, BALLOON_RING_Y, Math.sin(a) * 0.27),
        0.014
      )
    );
  }
  const ring = new TorusGeometry(0.28, 0.035, 8, 28);
  ring.rotateX(Math.PI / 2);
  ring.translate(0, BALLOON_RING_Y, 0);
  const post = new CylinderGeometry(0.07, 0.09, 0.22, 12);
  post.translate(0, -1.47, 0);
  const plate = new RoundedBoxGeometry(0.46, 0.07, 0.46, 2, 0.025);
  plate.translate(0, -1.565, 0);
  const up = BALLOON_RING_Y;
  return [
    ...[...envelope].map(([paint, gs]) => ({
      geometry: merge(gs),
      paint,
      inflates: up,
    })),
    { geometry: merge([tape, mouth]), paint: "orange", inflates: up },
    { geometry: neck, paint: "white", inflates: up },
    { geometry: merge(lines), paint: "seam", inflates: up },
    { geometry: ring, paint: "metal" },
    { geometry: merge([post, plate]), paint: "white" },
  ];
}

// ---------------------------------------------------------------- booster

const ROCKET: Profile = [
  [-0.6, 0.15],
  [-0.42, 0.16],
  [0.48, 0.16],
];
const ROCKET_NOSE: Profile = [
  [0.48, 0.16],
  [0.6, 0.145],
  [0.7, 0.11],
  [0.77, 0.06],
  [0.8, 0.001],
];

/** Where the booster's flame starts (its nozzle's mouth), part-local x. */
export const BOOSTER_NOZZLE_X = -0.8;

/** A swept fin in the x-y plane (y out from the body), `t` thick. */
function fin(t: number): BufferGeometry {
  const s = new Shape();
  s.moveTo(-0.6, 0.12);
  s.lineTo(-0.2, 0.12);
  s.lineTo(-0.47, 0.3);
  s.lineTo(-0.62, 0.3);
  s.closePath();
  const g = new ExtrudeGeometry(s, {
    depth: t,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  g.translate(0, 0, -t / 2);
  return g;
}

/**
 * A slim white rocket with a blue nose and four blue fins set in an X (so
 * none meets its pylon), a metal bell nozzle with a dark throat, and a
 * pylon with clamp bands holding it under a wing or the body.
 */
export function booster(): Piece[] {
  const fins: BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const f = fin(0.022);
    f.rotateX(Math.PI / 4 + (i * Math.PI) / 2);
    fins.push(f);
  }
  const bell = lathe(
    [
      [BOOSTER_NOZZLE_X, 0.145],
      [-0.72, 0.12],
      [-0.6, 0.1],
    ],
    20
  );
  const throat = lathe(
    [
      [-0.62, 0.09],
      [BOOSTER_NOZZLE_X + 0.01, 0.135],
    ],
    20
  );
  const pylon = new RoundedBoxGeometry(0.62, 0.1, 0.07, 2, 0.03);
  pylon.translate(-0.02, 0.19, 0);
  return [
    { geometry: lathe(ROCKET, 24), paint: "white" },
    { geometry: lathe(ROCKET_NOSE, 24), paint: "blue" },
    { geometry: merge(fins), paint: "blue" },
    {
      geometry: merge([
        band(ROCKET, 0.22, 0.3, 0.008),
        band(ROCKET, -0.3, -0.22, 0.008),
      ]),
      paint: "metal",
    },
    { geometry: band(ROCKET, -0.1, -0.04, 0.005), paint: "orange" },
    { geometry: bell, paint: "metal" },
    {
      geometry: merge([throat, endCap(0.09, -0.62, -1, 16)]),
      paint: "charcoal",
    },
    { geometry: endCap(0.155, -0.6, -1, 24), paint: "metal" },
    { geometry: pylon, paint: "white" },
  ];
}

// -------------------------------------------------------------- parachute

/** A packed parachute: a white bag under a teal flap, strapped down. */
export function parachute(): Piece[] {
  const plate = new RoundedBoxGeometry(0.68, 0.05, 0.68, 2, 0.02);
  plate.translate(0, -0.175, 0);
  const bag = new RoundedBoxGeometry(0.6, 0.27, 0.6, 3, 0.09);
  bag.translate(0, -0.03, 0);
  const flap = new RoundedBoxGeometry(0.64, 0.08, 0.64, 2, 0.035);
  flap.translate(0, 0.12, 0);
  const straps = [
    new RoundedBoxGeometry(0.66, 0.31, 0.07, 2, 0.02),
    new RoundedBoxGeometry(0.07, 0.31, 0.66, 2, 0.02),
  ];
  for (const s of straps) s.translate(0, 0.01, 0);
  const handle = new TorusGeometry(0.07, 0.018, 6, 16);
  handle.rotateX(Math.PI / 2);
  handle.translate(0, 0.18, 0);
  return [
    { geometry: plate, paint: "metal" },
    { geometry: bag, paint: "white" },
    { geometry: flap, paint: "teal" },
    { geometry: merge(straps), paint: "blue" },
    { geometry: handle, paint: "orange" },
  ];
}

/** The open canopy's rim height above its pack, and its rim's radius, m. */
export const CANOPY_HEIGHT = 6.2;
export const CANOPY_RADIUS = 3.4;

const CANOPY: Upright = [
  [CANOPY_RADIUS, CANOPY_HEIGHT],
  [3.3, 6.78],
  [3.0, 7.28],
  [2.5, 7.68],
  [1.86, 7.97],
  [1.1, 8.14],
  [0.42, 8.2],
];

/** Where the lines meet above the pack (part-local). */
const CONFLUENCE = 0.7;

/**
 * The open parachute, drawn above its pack in flight: a low-poly dome of
 * teal and white gores (inside and out) with a vent at the top, sixteen
 * lines from its rim to a riser over the pack. In metres, the pack's
 * centre at the origin.
 */
export function chuteCanopy(): Piece[] {
  const gores = 16;
  const paints: Paint[] = ["teal", "white"];
  const out = gored(CANOPY, gores, paints, 2);
  const inner = gored(CANOPY, gores, paints, 2, true);
  const lines: BufferGeometry[] = [];
  for (let i = 0; i < gores; i++) {
    const a = (i * Math.PI * 2) / gores;
    lines.push(
      rod(
        new Vector3(
          Math.sin(a) * CANOPY_RADIUS,
          CANOPY_HEIGHT,
          Math.cos(a) * CANOPY_RADIUS
        ),
        new Vector3(0, CONFLUENCE, 0),
        0.02
      )
    );
  }
  lines.push(rod(new Vector3(0, 0.15, 0), new Vector3(0, CONFLUENCE, 0), 0.04));
  return [
    ...paints.map((paint) => ({
      geometry: merge([...out.get(paint)!, ...inner.get(paint)!]),
      paint,
    })),
    { geometry: merge(lines), paint: "seam" },
  ];
}

// ----------------------------------------------------------------- floats

/** The hull's side outline (x forward, y up), before its rounded edges. */
function hullOutline(from: number, to: number): Shape {
  // Deck at -0.12; the keel runs flat to the step just behind the middle,
  // then the after-body rises to the stern; the bow sweeps up.
  const deck = -0.12;
  const keel = -0.44;
  const s = new Shape();
  const pts: [number, number][] = [
    [-1.44, deck],
    [-1.44, -0.2],
    [-0.1, -0.36],
    [-0.1, keel],
    [0.9, keel],
    [1.18, -0.38],
    [1.36, -0.27],
    [1.44, -0.16],
    [1.44, deck],
  ];
  // Keep the points inside [from, to] (the bow is a separate piece).
  const clipped: [number, number][] = [];
  const yAt = (x: number, below: boolean) => {
    const line = pts.slice(1, -1);
    if (!below) return deck;
    for (let i = 1; i < line.length; i++) {
      const [x0, y0] = line[i - 1];
      const [x1, y1] = line[i];
      if (x >= Math.min(x0, x1) && x <= Math.max(x0, x1) && x1 !== x0)
        return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
    return keel;
  };
  clipped.push([from, deck], [from, yAt(from, true)]);
  for (const p of pts.slice(1, -1))
    if (p[0] > from && p[0] < to) clipped.push(p);
  clipped.push([to, yAt(to, true)], [to, deck]);
  s.moveTo(clipped[0][0], clipped[0][1]);
  for (const [x, y] of clipped.slice(1)) s.lineTo(x, y);
  s.closePath();
  return s;
}

/** `grow`: a hair bigger all round (the bow, over the hull it caps). */
function hull(from: number, to: number, grow = 0): BufferGeometry {
  const width = 0.44 + 2 * grow;
  const g = new ExtrudeGeometry(hullOutline(from, to), {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.055 + grow,
    bevelSegments: 3,
    curveSegments: 4,
  });
  g.translate(0, 0, -width / 2);
  return g;
}

/**
 * A twin-step pontoon: a white hull with an orange bow and a blue stripe,
 * a step under its middle, on two streamlined struts with a brace up to
 * the mount plate.
 */
export function floats(): Piece[] {
  const stripe = new RoundedBoxGeometry(2.3, 0.06, 0.58, 2, 0.02);
  stripe.translate(-0.12, -0.21, 0);
  const struts = [0.52, -0.5].map((x) => {
    const g = new RoundedBoxGeometry(0.16, 0.62, 0.07, 2, 0.03);
    g.translate(x, 0.18, 0);
    return g;
  });
  const brace = rod(
    new Vector3(0.48, -0.06, 0),
    new Vector3(-0.46, 0.44, 0),
    0.025
  );
  const plate = new RoundedBoxGeometry(1.3, 0.06, 0.26, 2, 0.025);
  plate.translate(0, 0.47, 0);
  const cleats = [0.95, -1.05].map((x) => {
    const c = new CylinderGeometry(0.03, 0.03, 0.06, 8);
    c.translate(x, -0.04, 0);
    return c;
  });
  return [
    { geometry: hull(-1.44, 1.06), paint: "white" },
    { geometry: hull(1.06, 1.44, 0.006), paint: "orange" },
    { geometry: stripe, paint: "blue" },
    { geometry: merge(struts), paint: "white" },
    { geometry: merge([brace, plate, ...cleats]), paint: "metal" },
  ];
}
