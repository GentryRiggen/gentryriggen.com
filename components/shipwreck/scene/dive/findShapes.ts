import { toyGeometry } from "../toys/toyGeometry";
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  LatheGeometry,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { FindLook, V3 } from "@/lib/shipwreck/dive";
import { planeMeshGeometry } from "../planeMesh";
import { DIVE_LAMP } from "./diveLight";

/**
 * The finds you can see (spec R21): one low-poly shape per `FindLook`
 * (three.js axes, y up: the face the find rests on or looks out from;
 * metres, about real size), each one draw for every find of that look,
 * and the glint and glow rules. Pure (three.js geometry, no React).
 * A find her model already draws (`DiveFind.inModel`: her anchors, her
 * name) shows only its glint and glow.
 */

/** No find's shape is heavier than this (triangles). */
export const FIND_SHAPE_MAX_TRIANGLES = 2000;

/** Each look's colour (sRGB) under the silt: bronze, brass, rust, china. */
export const FIND_COLOR: Record<FindLook, number> = {
  anchor: 0x5b3a26,
  propeller: 0x8a6a3a,
  bell: 0xa07a3a,
  wheel: 0x9a7438,
  whistle: 0x8e7a4a,
  plate: 0xe8e2d4,
  porthole: 0xb08a40,
  boiler: 0x5a3422,
  name: 0x6a5a40,
  rock: 0x77746c,
  pellets: 0x4a2c22,
  mast: 0x5e3b25,
  funnel: 0x5a3626,
  rudder: 0x5e3a24,
  chain: 0x4f3020,
  winch: 0x553624,
  hatch: 0x5c3a26,
  plaque: 0x9a7a40,
  window: 0x3d3a34,
  shell: 0x8d6e58,
  bow: 0x5e3a26,
  ledge: 0x6f6b62,
  // The Endurance's bright yellow sea lily [LS], dimmed by the dark.
  lily: 0xc9a22a,
  // Bronze gone dark, and dark oak (the Vasa's).
  cannon: 0x6b5a32,
  chest: 0x4e3826,
  gold: 0xffc53a,
  // (Drawn by `Treasure.tsx`.)
  treasure: 0xffc53a,
  // A 1942 navy plane's blue-grey under the silt (the Lexington's).
  plane: 0x56606a,
  diveBomber: 0x56606a,
  torpedoPlane: 0x56606a,
  // Bright plastic, as good as new (the Tokio Express's toys).
  toyBrick: 0xe3231b,
  toyOctopus: 0xe0338f,
  toyDragon: 0x27b34f,
  cone: 0xe0a050,
  spoon: 0xc9d2da,
};

/** The glow's colour: a soft warm gold. */
export const GLOW_COLOR = 0xffd27a;

const m4 = new Matrix4();
const q = new Quaternion();
const v = new Vector3();
const s = new Vector3();

/** A part placed: moved, turned (Euler XYZ, rad) and scaled. */
function put(
  g: BufferGeometry,
  pos: readonly number[] = [0, 0, 0],
  rot: readonly number[] = [0, 0, 0],
  scale: readonly number[] = [1, 1, 1]
): BufferGeometry {
  q.setFromAxisAngle(v.set(1, 0, 0), rot[0]);
  const qy = new Quaternion().setFromAxisAngle(v.set(0, 1, 0), rot[1]);
  const qz = new Quaternion().setFromAxisAngle(v.set(0, 0, 1), rot[2]);
  q.premultiply(qy).premultiply(qz);
  m4.compose(
    v.set(pos[0], pos[1], pos[2]),
    q,
    s.set(scale[0], scale[1], scale[2])
  );
  g.applyMatrix4(m4);
  return g;
}

/** Merges parts into one non-indexed geometry with positions and normals only. */
function merge(parts: BufferGeometry[]): BufferGeometry {
  const flat = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p;
    if (g !== p) p.dispose();
    g.deleteAttribute("uv");
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    return g;
  });
  const out = mergeGeometries(flat);
  for (const g of flat) g.dispose();
  if (!out) throw new Error("Could not build a find's shape");
  out.computeBoundingSphere();
  return out;
}

/** Corners pushed in or out by a fixed hash of where they are (a lumpy rock). */
function lumpy(
  g: BufferGeometry,
  amount: number,
  seed: number
): BufferGeometry {
  const pos = g.getAttribute("position") as BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const h =
      Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + seed) * 43758.5453;
    const k = 1 + amount * ((h - Math.floor(h)) * 2 - 1);
    pos.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}

const cyl = (rt: number, rb: number, h: number, seg = 10, open = false) =>
  new CylinderGeometry(rt, rb, h, seg, 1, open);

function anchor(): BufferGeometry {
  // A stockless anchor hanging shank up: shank, crown and two flukes.
  return merge([
    put(cyl(0.18, 0.22, 3.4, 8), [0, 1.7, 0]),
    put(new TorusGeometry(0.28, 0.08, 5, 10), [0, 3.5, 0]),
    put(new BoxGeometry(2.4, 0.5, 0.6), [0, 0.25, 0]),
    put(new BoxGeometry(0.5, 1.6, 0.4), [-1.1, 0.8, 0], [0, 0, 0.35]),
    put(new BoxGeometry(0.5, 1.6, 0.4), [1.1, 0.8, 0], [0, 0, -0.35]),
  ]);
}

function propeller(): BufferGeometry {
  const parts = [put(cyl(0.35, 0.55, 1.2, 12), [0, 0.6, 0])];
  for (let k = 0; k < 4; k += 1) {
    const a = (k / 4) * Math.PI * 2;
    parts.push(
      put(
        new BoxGeometry(0.12, 1.8, 0.9),
        [Math.cos(a) * 1.3, 0.6, Math.sin(a) * 1.3],
        [0.35, -a, Math.PI / 2]
      )
    );
  }
  return merge(parts);
}

function bell(): BufferGeometry {
  // A ship's bell under its yoke.
  const outline = [
    [0.02, 0],
    [0.3, 0.02],
    [0.26, 0.1],
    [0.2, 0.3],
    [0.17, 0.48],
    [0.1, 0.55],
    [0.02, 0.56],
  ].map(([x, y]) => new Vector2(x, y));
  return merge([
    put(new LatheGeometry(outline, 12), [0, 0.35, 0]),
    put(new BoxGeometry(0.9, 0.08, 0.1), [0, 1, 0]),
    put(new BoxGeometry(0.08, 1, 0.1), [-0.42, 0.5, 0]),
    put(new BoxGeometry(0.08, 1, 0.1), [0.42, 0.5, 0]),
  ]);
}

function wheel(): BufferGeometry {
  // The telemotor: a bronze pedestal, its wheel long gone.
  return merge([
    put(cyl(0.3, 0.4, 0.12, 12), [0, 0.06, 0]),
    put(cyl(0.16, 0.2, 1.0, 10), [0, 0.6, 0]),
    put(cyl(0.26, 0.26, 0.4, 12), [0, 1.2, 0], [Math.PI / 2, 0, 0]),
    put(cyl(0.06, 0.06, 0.3, 6), [0, 1.2, 0.3], [Math.PI / 2, 0, 0]),
  ]);
}

function whistle(): BufferGeometry {
  // A triple-chime whistle lying half in the sand.
  return merge([
    put(cyl(0.22, 0.22, 1.5, 10), [0, 0.18, 0], [0, 0, Math.PI / 2]),
    put(cyl(0.16, 0.16, 1.1, 8), [0.1, 0.18, 0.36], [0, 0, Math.PI / 2]),
    put(cyl(0.16, 0.16, 0.8, 8), [0.2, 0.18, -0.36], [0, 0, Math.PI / 2]),
    put(cyl(0.3, 0.22, 0.25, 10), [-0.8, 0.18, 0], [0, 0, Math.PI / 2]),
  ]);
}

function plate(): BufferGeometry {
  // China in the silt: plates, a saucer and two cups.
  const parts: BufferGeometry[] = [];
  const spots = [
    [0, 0, 0.26],
    [0.5, 0.25, 0.24],
    [-0.45, 0.35, 0.22],
    [0.2, -0.5, 0.26],
    [-0.3, -0.35, 0.16],
  ];
  spots.forEach(([x, z, r], i) =>
    parts.push(put(cyl(r, r * 0.8, 0.03, 14), [x, 0.015, z], [i * 0.07, 0, 0]))
  );
  parts.push(put(cyl(0.06, 0.045, 0.08, 10, true), [-0.3, 0.07, -0.35]));
  parts.push(
    put(cyl(0.06, 0.045, 0.08, 10, true), [0.62, 0.06, -0.1], [0, 0, 1.3])
  );
  return merge(parts);
}

function porthole(): BufferGeometry {
  // A brass rim flush with her side, its glass dark (faces +y, out).
  return merge([
    put(
      new TorusGeometry(0.24, 0.05, 6, 16),
      [0, 0.03, 0],
      [Math.PI / 2, 0, 0]
    ),
    put(cyl(0.22, 0.22, 0.02, 16), [0, 0.01, 0]),
    put(new BoxGeometry(0.1, 0.04, 0.08), [0.3, 0.02, 0]),
  ]);
}

function boiler(): BufferGeometry {
  // Two big boilers on their sides, one half behind the other.
  return merge([
    put(cyl(2.3, 2.3, 3.4, 16), [0, 2.3, 0], [Math.PI / 2, 0, 0]),
    put(cyl(0.5, 0.5, 0.2, 10), [0, 1.6, 1.8], [Math.PI / 2, 0, 0]),
    put(cyl(2.3, 2.3, 3.4, 16), [4.2, 2, -1.2], [Math.PI / 2, 0.4, 0.15]),
  ]);
}

function nameBoard(): BufferGeometry {
  // Raised letters on a board (faces +y, out from her side).
  const parts = [put(new BoxGeometry(5, 0.06, 0.9), [0, 0.03, 0])];
  for (let k = 0; k < 8; k += 1)
    parts.push(put(new BoxGeometry(0.4, 0.1, 0.6), [-2.1 + k * 0.6, 0.08, 0]));
  return merge(parts);
}

function rock(): BufferGeometry {
  return merge([lumpy(new IcosahedronGeometry(1.2, 1), 0.25, 3)]);
}

function pellets(): BufferGeometry {
  // A low spill of taconite pellets: a lumpy flattened mound.
  const g = lumpy(new IcosahedronGeometry(1, 2), 0.18, 7);
  return merge([put(g, [0, 0.1, 0], [0, 0, 0], [1.4, 0.3, 1.1])]);
}

function mast(): BufferGeometry {
  return merge([
    put(cyl(0.3, 0.35, 8, 10), [0, 0, 0], [0, 0, Math.PI / 2]),
    put(cyl(0.7, 0.7, 1.2, 10, true), [2.6, 0.7, 0]),
  ]);
}

function funnel(): BufferGeometry {
  return merge([
    put(cyl(3, 3.4, 7, 16, true), [0, 3, 0], [0, 0, Math.PI / 2], [1, 1, 0.75]),
  ]);
}

function rudder(): BufferGeometry {
  return merge([
    put(new BoxGeometry(0.5, 6, 3), [0, 3, 0]),
    put(cyl(0.3, 0.3, 6.6, 8), [0, 3.1, -1.5]),
  ]);
}

function chain(): BufferGeometry {
  // Anchor chain links across her deck (each bigger than a hand).
  const parts: BufferGeometry[] = [];
  for (let k = 0; k < 9; k += 1)
    parts.push(
      put(
        new TorusGeometry(0.2, 0.06, 4, 8),
        [k * 0.32 - 1.3, 0.1, Math.sin(k * 0.6) * 0.15],
        [k % 2 === 0 ? Math.PI / 2 : 0, 0, 0],
        [1.4, 1, 1]
      )
    );
  return merge(parts);
}

function winch(): BufferGeometry {
  return merge([
    put(cyl(0.45, 0.45, 1.4, 12), [0, 0.7, 0], [Math.PI / 2, 0, 0]),
    put(new BoxGeometry(0.2, 1.3, 1.2), [0, 0.65, -0.8]),
    put(new BoxGeometry(0.2, 1.3, 1.2), [0, 0.65, 0.8]),
    put(new BoxGeometry(1.6, 0.15, 2), [0, 0.07, 0]),
  ]);
}

function hatch(): BufferGeometry {
  // A twisted steel hatch cover with its ribs.
  const g = new PlaneGeometry(7, 3, 8, 3);
  g.rotateX(-Math.PI / 2);
  const pos = g.getAttribute("position") as BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, 0.12 + 0.05 * x * z + 0.03 * x * x);
  }
  g.computeVertexNormals();
  const parts: BufferGeometry[] = [g];
  for (let k = 0; k < 5; k += 1)
    parts.push(put(new BoxGeometry(0.12, 0.2, 2.9), [-2.8 + k * 1.4, 0.2, 0]));
  return merge(parts);
}

function plaque(): BufferGeometry {
  return merge([
    put(new BoxGeometry(0.7, 0.05, 0.5), [0, 0.025, 0]),
    put(new BoxGeometry(0.76, 0.03, 0.04), [0, 0.06, 0.25]),
    put(new BoxGeometry(0.76, 0.03, 0.04), [0, 0.06, -0.25]),
  ]);
}

function windowFrame(): BufferGeometry {
  // A row of wheelhouse windows (faces +y, out).
  const parts = [put(new BoxGeometry(4, 0.08, 1.2), [0, 0.04, 0])];
  for (let k = 0; k <= 4; k += 1)
    parts.push(put(new BoxGeometry(0.1, 0.16, 1.2), [-2 + k, 0.08, 0]));
  return merge(parts);
}

function shell(): BufferGeometry {
  // A fan mussel standing up in the seagrass, its point in the sand.
  return merge([
    put(cyl(0.02, 0.24, 0.7, 10), [0, 0.35, 0], [0, 0, Math.PI], [1, 1, 0.35]),
  ]);
}

function bow(): BufferGeometry {
  return merge([
    put(cyl(0.01, 2.5, 6, 4), [0, 3, 0], [0, Math.PI / 4, 0], [1, 1, 0.5]),
  ]);
}

function ledge(): BufferGeometry {
  const g = lumpy(new IcosahedronGeometry(1, 1), 0.2, 11);
  return merge([put(g, [0, 0.6, 0], [0, 0, 0], [4, 0.8, 2.5])]);
}

function lily(): BufferGeometry {
  // A stalked sea lily (a crinoid): a thin stalk and a crown of five
  // feathery arms curling up and out.
  const parts = [put(cyl(0.03, 0.04, 0.6, 6), [0, 0.3, 0])];
  for (let k = 0; k < 5; k += 1) {
    const a = (k / 5) * Math.PI * 2;
    parts.push(
      put(
        new BoxGeometry(0.05, 0.36, 0.03),
        [Math.cos(a) * 0.12, 0.72, Math.sin(a) * 0.12],
        [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6]
      )
    );
  }
  return merge(parts);
}

function cannon(): BufferGeometry {
  // A bronze muzzle-loader's barrel looking out (+y) through a gunport:
  // the breech inside her, the muzzle out past her side, its swell and
  // rings (a 24-pounder's barrel is nearly 3 m; the part that shows).
  return merge([
    put(cyl(0.16, 0.22, 2.2, 12), [0, 0, 0]),
    put(cyl(0.2, 0.2, 0.14, 12), [0, 1.05, 0]),
    put(cyl(0.24, 0.24, 0.1, 12), [0, 0.2, 0]),
    put(cyl(0.25, 0.25, 0.12, 12), [0, -0.9, 0]),
  ]);
}

function chest(): BufferGeometry {
  // A sea chest with its sloped lid and rope handles.
  return merge([
    put(new BoxGeometry(0.9, 0.42, 0.5), [0, 0.21, 0]),
    put(new BoxGeometry(0.94, 0.08, 0.54), [0, 0.46, 0], [0.08, 0, 0]),
    put(
      new TorusGeometry(0.07, 0.02, 4, 8),
      [-0.47, 0.3, 0],
      [0, Math.PI / 2, 0]
    ),
    put(
      new TorusGeometry(0.07, 0.02, 4, 8),
      [0.47, 0.3, 0],
      [0, Math.PI / 2, 0]
    ),
  ]);
}

function goldDust(): BufferGeometry {
  // A handful of grains on the sand, drawn far bigger than they were (the
  // real ones are like sugar), or nobody could see them.
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < 34; i += 1) {
    const a = i * 2.4;
    const r = 0.055 * Math.sqrt(i);
    const size = 0.018 + 0.02 * ((i * 7) % 5) * 0.25;
    parts.push(
      put(
        new BoxGeometry(size, size, size),
        [Math.cos(a) * r, 0.02 + size * 0.4, Math.sin(a) * r],
        [a, a * 1.7, 0]
      )
    );
  }
  return merge(parts);
}

/**
 * Her planes on the sea floor (the Lexington's), each its type's shape
 * from `planeShapes.ts` (the same as on her deck): a Wildcat, a Dauntless
 * or a Devastator, wings spread, sitting on its wheels in the sand. Nose
 * +x, wings across z, resting on y = 0.
 */
function plane(): BufferGeometry {
  return planeMeshGeometry("F4F");
}
function diveBomber(): BufferGeometry {
  return planeMeshGeometry("SBD");
}
function torpedoPlane(): BufferGeometry {
  return planeMeshGeometry("TBD");
}

/** Her toys (the storm's shapes, `toys/toyGeometry.ts`), 1 to 2 m long. */
function toy(kind: "brick" | "octopus" | "dragon"): BufferGeometry {
  const g = toyGeometry(kind);
  g.deleteAttribute("color");
  return merge([put(g, [0, 0.1, 0], [0, 0, 0], [0.22, 0.22, 0.22])]);
}

/** A dropped cone, lying in the sand, its scoop beside its rim. */
function iceCreamCone(): BufferGeometry {
  return merge([
    put(
      new CylinderGeometry(0.42, 0.05, 1.3, 14),
      [0, 0.38, 0],
      [0, 0, Math.PI / 2 - 0.25]
    ),
    put(new IcosahedronGeometry(0.5, 2), [-0.78, 0.4, 0]),
    put(
      new TorusGeometry(0.44, 0.09, 6, 16),
      [-0.6, 0.52, 0],
      [0, Math.PI / 2, -0.25]
    ),
  ]);
}

/** A spoon as long as a bed, stuck in the sand by its handle. */
function spoon(): BufferGeometry {
  return merge([
    put(new CylinderGeometry(0.05, 0.08, 1.5, 8), [0, 0.7, 0], [0, 0, 0.3]),
    put(
      new IcosahedronGeometry(0.36, 2),
      [-0.33, 1.72, 0],
      [0, 0, 0.3],
      [0.8, 1.25, 0.28]
    ),
  ]);
}

const BUILDERS: Record<FindLook, () => BufferGeometry> = {
  anchor,
  propeller,
  bell,
  wheel,
  whistle,
  plate,
  porthole,
  boiler,
  name: nameBoard,
  rock,
  pellets,
  mast,
  funnel,
  rudder,
  chain,
  winch,
  hatch,
  plaque,
  window: windowFrame,
  shell,
  bow,
  ledge,
  lily,
  cannon,
  chest,
  gold: goldDust,
  treasure: chest,
  plane,
  diveBomber,
  torpedoPlane,
  toyBrick: () => toy("brick"),
  toyOctopus: () => toy("octopus"),
  toyDragon: () => toy("dragon"),
  cone: iceCreamCone,
  spoon,
};

/** Builds a look's shape (the caller owns and disposes it). */
export function buildFindShape(look: FindLook): BufferGeometry {
  return BUILDERS[look]();
}

/** A geometry's triangles. */
export function triangleCount(g: BufferGeometry): number {
  return g.index ? g.index.count / 3 : g.getAttribute("position").count / 3;
}

/**
 * The glint: three crossed squares (a soft star from any side), 1 m
 * across, uv 0..1 for the round soft spot drawn on them.
 */
export function buildGlint(): BufferGeometry {
  const a = new PlaneGeometry(1, 1);
  const b = new PlaneGeometry(1, 1).rotateY(Math.PI / 2);
  const c = new PlaneGeometry(1, 1).rotateX(Math.PI / 2);
  const planes: BufferGeometry[] = [a, b, c];
  const parts = planes.map((g) => g.toNonIndexed());
  const out = mergeGeometries(parts);
  for (const g of [...planes, ...parts]) g.dispose();
  if (!out) throw new Error("Could not build the glint");
  return out;
}

/**
 * How strongly the lamp lights a find (0..1, R21's glint before it is
 * found): inside the lamp's cone (`DIVE_LAMP.angle` of the look) and
 * within the water's visibility, strongest straight ahead and near.
 * Earth frame, yaw about z, pitch + up.
 */
export function lampOn(
  eye: V3,
  yaw: number,
  pitch: number,
  p: V3,
  visibilityM: number
): number {
  const dx = p[0] - eye[0];
  const dy = p[1] - eye[1];
  const dz = p[2] - eye[2];
  const d = Math.hypot(dx, dy, dz);
  const vis = Number.isFinite(visibilityM) ? Math.max(0, visibilityM) : 0;
  if (!(d <= vis)) return 0;
  if (d < 1e-6) return 1;
  const cp = Math.cos(pitch);
  const along =
    (dx * cp * Math.cos(yaw) + dy * cp * Math.sin(yaw) + dz * Math.sin(pitch)) /
    d;
  const cosEdge = Math.cos(DIVE_LAMP.angle);
  if (along <= cosEdge) return 0;
  const centred = (along - cosEdge) / (1 - cosEdge);
  const near = 1 - d / Math.max(vis, 1e-6);
  return Math.min(1, Math.sqrt(centred) * (0.35 + 0.65 * near));
}

/** How long a new find's one pulse takes (s, R21). */
export const FOUND_PULSE_S = 1.4;
/** A found find's steady glow (the emissive's share of GLOW_COLOR). */
export const FOUND_GLOW = 0.55;

/** What `findGlow` reads about a find this frame. */
export interface FindGlowIn {
  found: boolean;
  /** Seconds since it was found this dive (null: found before, or not). */
  sinceFoundS: number | null;
  /** 0..1: `lampOn`. */
  lamp: number;
  /** The beam is holding it (the runtime's `lit`). */
  held: boolean;
  tS: number;
  reducedMotion: boolean;
}

/** `findGlow`'s answer: the shape's glow and the glint's spark. */
export interface FindGlowOut {
  glow: number;
  spark: number;
}

/**
 * A find's glow this frame (R21, R29): `glow` lights the shape (the
 * emissive's share of GLOW_COLOR), `spark` the glint over it.
 *
 * - Found: a steady soft glow (one pulse first, on finding, unless
 *   reduced motion), a faint steady spark so it reads in the murk.
 * - Not found, in the lamp: a soft glint, twinkling slowly (steady with
 *   reduced motion); brightest when it is the one the beam is holding.
 *
 * Written into `out` (a scratch the caller keeps: the frame loop
 * allocates nothing) and returned.
 */
export function findGlow(
  o: FindGlowIn,
  out: FindGlowOut = { glow: 0, spark: 0 }
): FindGlowOut {
  if (o.found) {
    let pulse = 0;
    const since = o.sinceFoundS;
    if (
      !o.reducedMotion &&
      since !== null &&
      since >= 0 &&
      since < FOUND_PULSE_S
    )
      pulse = 0.7 * Math.sin((Math.PI * since) / FOUND_PULSE_S);
    out.glow = FOUND_GLOW + pulse;
    out.spark = 0.35 + pulse;
    return out;
  }
  const lit = o.held ? Math.max(0.8, o.lamp) : o.lamp;
  if (!(lit > 0)) {
    out.glow = 0;
    out.spark = 0;
    return out;
  }
  const twinkle = o.reducedMotion
    ? 0.75
    : 0.6 + 0.4 * Math.sin(o.tS * 3.1 + (o.held ? 0 : 1.3));
  out.glow = 0.3 * lit * twinkle;
  out.spark = lit * twinkle;
  return out;
}
