// Bodies: the cockpits, fuselages, nose and tail cones and the wedge.
// Rounded bodies are lathed profiles about x; the wedge is lofted from
// chined sections. Each meets its neighbours at the catalog's sockets.
import {
  BufferGeometry,
  CircleGeometry,
  Float32BufferAttribute,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import {
  BODY_R,
  band,
  bendY,
  endCap,
  lathe,
  merge,
  mirrorZ,
  radiusAt,
  stripe,
  type Piece,
  type Profile,
} from "./shared";

const COCKPIT_PROFILE: Profile = [
  [-1.1, 0.45],
  [-0.6, 0.52],
  [0, 0.55],
  [0.45, 0.54],
  [0.8, 0.49],
  [1.0, 0.43],
  [1.1, 0.4],
];

export function cockpit(): Piece[] {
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

export function fuselage(): Piece[] {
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

export function noseCone(): Piece[] {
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

export function tailCone(): Piece[] {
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

// ------------------------------------------------------------ big cockpit

/** Ends at the standard body radius, so normal noses and tails fit it. */
const BIG_COCKPIT_PROFILE: Profile = [
  [-1.5, 0.47],
  [-1.05, 0.62],
  [-0.4, 0.72],
  [0.3, 0.74],
  [0.85, 0.7],
  [1.2, 0.61],
  [1.4, 0.52],
  [1.5, 0.48],
];
const BIG_STRETCH = 1.04;

/** Round cabin windows along the right side (mirrored for the left). */
function cabinWindows(xs: number[], up: number): BufferGeometry {
  const one = xs.map((x) => {
    const r = radiusAt(BIG_COCKPIT_PROFILE, x);
    const w = new CircleGeometry(0.07, 16);
    w.scale(0.9, 1.25, 1);
    w.rotateX(-up);
    const n = new Vector3(0, Math.sin(up), Math.cos(up));
    w.translate(
      x,
      BIG_STRETCH * r * Math.sin(up) + n.y * 0.012,
      r * Math.cos(up) + n.z * 0.012
    );
    return w;
  });
  const right = merge(one);
  return merge([right, mirrorZ(right)]);
}

export function cockpitBig(): Piece[] {
  const P = BIG_COCKPIT_PROFILE;
  const body = lathe(P, 36);
  body.scale(1, BIG_STRETCH, 1);
  const cowl = band(P, 1.16, 1.5, 0.008);
  cowl.scale(1, BIG_STRETCH, 1);
  // A wide canopy over two seats, with its windscreen bow and a centre bar.
  const canopy = new SphereGeometry(1, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  canopy.scale(0.86, 0.4, 0.5);
  canopy.translate(0.48, 0.5, 0);
  const bow = (x: number) => {
    const f = Math.sqrt(1 - ((x - 0.48) / 0.86) ** 2);
    const t = new TorusGeometry(0.5 * f, 0.028, 8, 28, Math.PI);
    t.scale(1, 0.4 / 0.5, 1);
    t.rotateY(Math.PI / 2);
    t.translate(x, 0.5, 0);
    return t;
  };
  const [s1, s2] = stripe(P, -1.5, 1.16, 0.08);
  return [
    { geometry: body, paint: "white" },
    { geometry: cowl, paint: "orange" },
    { geometry: endCap(0.48, 1.5, 1), paint: "metal" },
    { geometry: endCap(0.47, -1.5, -1), paint: "white" },
    { geometry: canopy, paint: "glass" },
    { geometry: merge([bow(0.88), bow(0.12)]), paint: "white" },
    // The cabin's row of windows behind the canopy, above the cheat line.
    {
      geometry: cabinWindows([-1.12, -0.88, -0.64, -0.4, -0.16], 0.3),
      paint: "glass",
    },
    { geometry: s1, paint: "blue" },
    { geometry: s2, paint: "blue" },
    {
      geometry: merge([
        band(P, -0.66, -0.64, 0.004),
        band(P, 0.9, 0.92, 0.004),
      ]),
      paint: "seam",
    },
  ];
}

// ---------------------------------------------------------- long fuselage

const LONG_PROFILE: Profile = [
  [-1.8, BODY_R],
  [1.8, BODY_R],
];

export function fuselageLong(): Piece[] {
  const P = LONG_PROFILE;
  const [s1, s2] = stripe(P, -1.8, 1.8, 0.09);
  return [
    { geometry: lathe(P, 32), paint: "white" },
    {
      geometry: merge([endCap(BODY_R, 1.8, 1), endCap(BODY_R, -1.8, -1)]),
      paint: "white",
    },
    // End seams like the short body's, and two panel bands between.
    {
      geometry: merge([
        band(P, 1.74, 1.8, 0.005),
        band(P, -1.8, -1.74, 0.005),
        band(P, 0.36, 0.4, 0.005),
        band(P, -0.4, -0.36, 0.005),
      ]),
      paint: "seam",
    },
    { geometry: s1, paint: "blue" },
    { geometry: s2, paint: "blue" },
  ];
}

// ------------------------------------------------------------------ wedge

interface Section {
  x: number;
  /** Half width at the chine. */
  w: number;
  top: number;
  bottom: number;
  /** Height of the chine (the sharp side edge). */
  chine: number;
  /** 1 rounds the section into an oval (to meet a round body), 0 a lens. */
  round: number;
}

/**
 * Round at the front where it meets a body, chined and widest at the
 * middle where the wings go, the top raked down to a low, wide tail.
 */
const WEDGE: Section[] = [
  { x: 0.8, w: 0.44, top: 0.35, bottom: -0.35, chine: 0, round: 1 },
  { x: 0.55, w: 0.52, top: 0.35, bottom: -0.35, chine: -0.01, round: 0.5 },
  { x: 0.25, w: 0.58, top: 0.35, bottom: -0.35, chine: -0.02, round: 0.15 },
  { x: 0.02, w: 0.6, top: 0.35, bottom: -0.35, chine: -0.02, round: 0 },
  { x: -0.02, w: 0.6, top: 0.348, bottom: -0.35, chine: -0.02, round: 0 },
  { x: -0.4, w: 0.6, top: 0.28, bottom: -0.33, chine: -0.03, round: 0 },
  { x: -0.8, w: 0.56, top: 0.16, bottom: -0.3, chine: -0.04, round: 0 },
];
const WEDGE_N = 20;

/** Points across one skin, chine to chine (+z to -z). */
function skinRing(s: Section, upper: boolean): Vector3[] {
  const p = 1 + s.round;
  const q = upper ? 2 : 3.2;
  const out: Vector3[] = [];
  for (let i = 0; i <= WEDGE_N; i++) {
    const phi = (i / WEDGE_N) * Math.PI;
    const c = Math.cos(phi);
    const f = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(c), q)), 1 / p);
    const y = upper
      ? s.chine + (s.top - s.chine) * f
      : s.chine - (s.chine - s.bottom) * f;
    out.push(new Vector3(s.x, y, s.w * c));
  }
  return out;
}

type WedgePaint = "white" | "blue" | "seam";

/**
 * One smooth skin split by paint: normals are averaged over the whole skin
 * where positions meet, so the paints' borders don't show as creases.
 */
function smoothSkin(
  tris: { t: Vector3[]; paint: WedgePaint }[],
  out: Record<WedgePaint, { pos: number[]; nrm: number[] }>
): void {
  const key = (v: Vector3) =>
    `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`;
  const sum = new Map<string, Vector3>();
  for (const { t } of tris) {
    const [a, b, c] = t;
    const n = new Vector3()
      .subVectors(b, a)
      .cross(new Vector3().subVectors(c, a));
    for (const v of t) {
      const k = key(v);
      sum.set(k, (sum.get(k) ?? new Vector3()).add(n));
    }
  }
  for (const { t, paint } of tris) {
    for (const v of t) {
      const n = sum.get(key(v))!.clone().normalize();
      out[paint].pos.push(v.x, v.y, v.z);
      out[paint].nrm.push(n.x, n.y, n.z);
    }
  }
}

function geometryOf(a: { pos: number[]; nrm: number[] }): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(a.pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(a.nrm, 3));
  return g;
}

/** Winds a triangle to face away from `inside`. */
function outward(t: Vector3[], inside: Vector3): Vector3[] {
  const [a, b, c] = t;
  const n = new Vector3()
    .subVectors(b, a)
    .cross(new Vector3().subVectors(c, a));
  const mid = new Vector3().add(a).add(b).add(c).divideScalar(3).sub(inside);
  return n.dot(mid) >= 0 ? t : [a, c, b];
}

export function wedge(): Piece[] {
  const out: Record<WedgePaint, { pos: number[]; nrm: number[] }> = {
    white: { pos: [], nrm: [] },
    blue: { pos: [], nrm: [] },
    seam: { pos: [], nrm: [] },
  };
  for (const upper of [true, false]) {
    const rings = WEDGE.map((s) => skinRing(s, upper));
    const skin: { t: Vector3[]; paint: WedgePaint }[] = [];
    for (let k = 0; k < WEDGE.length - 1; k++) {
      const s = WEDGE[k];
      // The panel line across the middle, and blue chines along the top.
      const seam = s.x === 0.02;
      for (let i = 0; i < WEDGE_N; i++) {
        const a = rings[k][i];
        const b = rings[k][i + 1];
        const c = rings[k + 1][i + 1];
        const d = rings[k + 1][i];
        const inside = new Vector3((a.x + d.x) / 2, s.chine, 0);
        const edge = Math.abs(Math.cos(((i + 0.5) / WEDGE_N) * Math.PI)) > 0.9;
        const paint: WedgePaint = seam
          ? "seam"
          : upper && edge && k > 0
            ? "blue"
            : "white";
        skin.push({ t: outward([a, b, c], inside), paint });
        skin.push({ t: outward([a, c, d], inside), paint });
      }
    }
    smoothSkin(skin, out);
  }
  const capOf = (s: Section, dir: 1 | -1): BufferGeometry => {
    const ring = [...skinRing(s, true), ...skinRing(s, false)];
    const centre = new Vector3(s.x, (s.top + s.bottom) / 2, 0);
    const pos: number[] = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      const t = outward([centre, a, b], centre.clone().setX(s.x - dir));
      for (const v of t) pos.push(v.x, v.y, v.z);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  };
  return [
    { geometry: geometryOf(out.white), paint: "white" },
    { geometry: geometryOf(out.blue), paint: "blue" },
    { geometry: geometryOf(out.seam), paint: "seam" },
    {
      geometry: merge([capOf(WEDGE[0], 1), capOf(WEDGE[WEDGE.length - 1], -1)]),
      paint: "white",
    },
  ];
}
