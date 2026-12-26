/**
 * The parts every bug is built from: shells, legs, wings, fuzz and eyes.
 *
 * A bug faces +Z with its feet on y = 0 and is about one unit long. Patterns
 * are painted on small canvases as seen from above (a shell) or flat (a
 * wing), so a ladybug's seven spots are seven circles.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Vec = readonly [number, number, number];
export type Painter = (
  g: CanvasRenderingContext2D,
  w: number,
  h: number
) => void;

export interface Leg {
  pivot: THREE.Group;
  /** 1 on the bug's left (+x), -1 on its right. */
  side: 1 | -1;
  /** Where it is in the walking wave, 0 to 1. */
  phase: number;
  mesh: THREE.Mesh;
}

export interface Wing {
  pivot: THREE.Group;
  side: 1 | -1;
  /** Turn about the body's long axis at rest, and how far a flap goes. */
  rest: number;
  /** Where a flap is centred while flying (defaults to 0, flat). */
  mid: number;
  flap: number;
  /** Flaps a second. */
  speed: number;
  /** Swing back along the body at rest (about y), 0 when spread. */
  fold: number;
  /** Tip the folded wing like a roof (its outer edge down, or up if < 0). */
  roll: number;
}

/** A hard wing cover, hinged at its front. */
export interface Cover {
  pivot: THREE.Group;
  side: 1 | -1;
}

export interface BugModel {
  root: THREE.Group;
  legs: Leg[];
  /** What to count, when some legs are folded arms and don't walk. */
  counted?: THREE.Mesh[];
  wings: Wing[];
  covers: Cover[];
  /** Named places on the body (see Bug.spots). */
  anchors: Record<string, THREE.Vector3>;
  /** Extra movement of its own (antennae, a light, rolling up). */
  tick?: (t: number, motion: Motion) => void;
  /** Never drawn on the ground: how high its body rests when flying. */
  dispose: () => void;
}

export interface Motion {
  /** 0 still, 1 at full walking speed. */
  walk: number;
  /** 0 at rest, 1 flying. */
  fly: number;
  /** 0 calm, 1 startled (rolls up, pulls its eyes in). */
  shy: number;
}

export const STILL: Motion = { walk: 0, fly: 0, shy: 0 };

// ------------------------------------------------------------- materials

export function matte(
  color: THREE.ColorRepresentation,
  extra: THREE.MeshStandardMaterialParameters = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...extra });
}

/** A beetle's shine: a hard coloured shell under clear lacquer. */
export function shell(
  color: THREE.ColorRepresentation,
  extra: THREE.MeshPhysicalMaterialParameters = {}
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.42,
    clearcoat: 1,
    clearcoatRoughness: 0.16,
    ...extra,
  });
}

export function paint(size: number, painter: Painter, height = size) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = height;
  const g = canvas.getContext("2d");
  if (g) painter(g, size, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** The same scatter of numbers every time, so a bug never changes. */
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- shapes

const SPHERE = new THREE.SphereGeometry(1, 32, 24);
const SMALL_SPHERE = new THREE.SphereGeometry(1, 16, 12);

const SHARED = new Set<THREE.BufferGeometry>([SPHERE, SMALL_SPHERE]);

function shadowed(mesh: THREE.Mesh): THREE.Mesh {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function ball(
  r: Vec | number,
  at: Vec,
  material: THREE.Material,
  isSmall = false
): THREE.Mesh {
  const mesh = shadowed(
    new THREE.Mesh(isSmall ? SMALL_SPHERE : SPHERE, material)
  );
  if (typeof r === "number") mesh.scale.setScalar(r);
  else mesh.scale.set(r[0], r[1], r[2]);
  mesh.position.set(at[0], at[1], at[2]);
  // Too small for its shadow to be missed.
  if (isSmall) mesh.castShadow = false;
  return mesh;
}

/**
 * Joins every still mesh in a group into one per material, so a beard of
 * sixty hairs is one thing to draw.
 */
export function fuse(group: THREE.Group): THREE.Group {
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert();
  const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
  group.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    const geometry = mesh.geometry.index
      ? mesh.geometry.toNonIndexed()
      : mesh.geometry.clone();
    geometry.applyMatrix4(inverse.clone().multiply(mesh.matrixWorld));
    const material = mesh.material as THREE.Material;
    byMaterial.set(material, [...(byMaterial.get(material) ?? []), geometry]);
  });
  const out = new THREE.Group();
  for (const [material, parts] of byMaterial) {
    out.add(shadowed(new THREE.Mesh(mergeGeometries(parts), material)));
    parts.forEach((part) => part.dispose());
  }
  out.position.copy(group.position);
  out.quaternion.copy(group.quaternion);
  out.scale.copy(group.scale);
  return out;
}

/** The same for two materials that look alike; a painted one is its own. */
function lookKey(material: THREE.Material): string {
  if ((material as THREE.MeshStandardMaterial).map) return material.uuid;
  return JSON.stringify({ ...material.toJSON(), uuid: "" });
}

/** Turns a triangle's points round, for a mirrored part. */
function turnOver(geometry: THREE.BufferGeometry) {
  const index = geometry.index as THREE.BufferAttribute;
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i);
    index.setX(i, index.getX(i + 2));
    index.setX(i + 2, a);
  }
}

/**
 * Joins everything that never moves on its own: the parts between two things
 * that do are drawn as one per material, so an old iPad has far fewer things
 * to draw. What moves is found by moving it (`shake` is called for
 * each moment), so a new model needs nothing special; `apart` are meshes
 * that must stay themselves (a leg lit up while counting).
 */
export function joinStill(
  root: THREE.Object3D,
  shake: (moment: number) => void,
  moments: number,
  apart: ReadonlySet<THREE.Object3D> = new Set()
) {
  const nodes: THREE.Object3D[] = [];
  root.traverse((node) => {
    if (node !== root) nodes.push(node);
  });
  const placeOf = (n: THREE.Object3D) => [
    ...n.position.toArray(),
    ...n.quaternion.toArray(),
    ...n.scale.toArray(),
    n.visible ? 1 : 0,
  ];
  shake(0);
  const before = nodes.map(placeOf);
  const movers = new Set<THREE.Object3D>([root]);
  for (let moment = 1; moment < moments; moment += 1) {
    shake(moment);
    nodes.forEach((node, i) => {
      if (movers.has(node)) return;
      const now = placeOf(node);
      if (now.some((v, j) => Math.abs(v - before[i][j]) > 1e-6))
        movers.add(node);
    });
  }
  shake(0);
  root.updateMatrixWorld(true);
  const groups = new Map<string, THREE.Mesh[]>();
  for (const node of nodes) {
    const mesh = node as THREE.Mesh;
    if (
      !mesh.isMesh ||
      (mesh as THREE.InstancedMesh).isInstancedMesh ||
      Array.isArray(mesh.material) ||
      mesh.children.length > 0 ||
      movers.has(mesh) ||
      apart.has(mesh)
    )
      continue;
    let home: THREE.Object3D = mesh;
    let isShown = true;
    while (!movers.has(home)) {
      isShown = isShown && home.visible;
      home = home.parent as THREE.Object3D;
    }
    if (!isShown) continue;
    const key = [
      home.uuid,
      lookKey(mesh.material),
      mesh.castShadow,
      mesh.receiveShadow,
      mesh.renderOrder,
      Object.keys(mesh.geometry.attributes).sort().join(),
    ].join("|");
    groups.set(key, [...(groups.get(key) ?? []), mesh]);
  }
  for (const [key, meshes] of groups) {
    if (meshes.length < 2) continue;
    const homeId = key.slice(0, key.indexOf("|"));
    const home =
      root.uuid === homeId
        ? root
        : (nodes.find((node) => node.uuid === homeId) as THREE.Object3D);
    const inverse = home.matrixWorld.clone().invert();
    const parts = meshes.map((mesh) => {
      const part = mesh.geometry.clone();
      part.morphAttributes = {};
      if (!part.index)
        part.setIndex(
          Array.from({ length: part.attributes.position.count }, (_, i) => i)
        );
      const matrix = inverse.clone().multiply(mesh.matrixWorld);
      part.applyMatrix4(matrix);
      if (matrix.determinant() < 0) turnOver(part);
      return part;
    });
    const merged = mergeGeometries(parts);
    parts.forEach((part) => part.dispose());
    if (!merged) continue;
    const [first] = meshes;
    const joined = new THREE.Mesh(merged, first.material);
    joined.castShadow = first.castShadow;
    joined.receiveShadow = first.receiveShadow;
    joined.renderOrder = first.renderOrder;
    for (const mesh of meshes) {
      mesh.removeFromParent();
      if (!SHARED.has(mesh.geometry)) mesh.geometry.dispose();
    }
    home.add(joined);
  }
}

/** Flat top-down UVs: u across the bug, v from tail (0) to head (1). */
function topDownUv(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox as THREE.Box3;
  const pos = geometry.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i += 1) {
    uv[i * 2] = (pos.getX(i) - box.min.x) / (box.max.x - box.min.x);
    uv[i * 2 + 1] = (pos.getZ(i) - box.min.z) / (box.max.z - box.min.z);
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geometry;
}

/** An egg shape whose pattern is painted as seen from above. */
export function painted(
  r: Vec,
  at: Vec,
  material: THREE.MeshStandardMaterial,
  /** Fatter toward the tail (negative) or the head (positive). */
  taper = 0
): THREE.Mesh {
  const geometry = new THREE.SphereGeometry(1, 40, 28);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const z = pos.getZ(i);
    const k = 1 + taper * z;
    pos.setXYZ(i, pos.getX(i) * r[0] * k, pos.getY(i) * r[1] * k, z * r[2]);
  }
  topDownUv(geometry);
  geometry.computeVertexNormals();
  const mesh = shadowed(new THREE.Mesh(geometry, material));
  mesh.position.set(at[0], at[1], at[2]);
  return mesh;
}

/**
 * Half of a domed back, hinged at the front: one wing cover. The painter
 * sees both covers from above, head at the top, and each half shows its
 * side.
 */
export function wingCovers(
  r: Vec,
  at: Vec,
  material: THREE.MeshStandardMaterial,
  taper = 0
): Cover[] {
  return ([1, -1] as const).map((side) => {
    const geometry = new THREE.SphereGeometry(
      1,
      28,
      20,
      Math.PI / 2,
      Math.PI,
      0,
      Math.PI * 0.56
    );
    const pos = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const k = 1 + taper * z;
      uv.setXY(i, 0.5 + (side * x * k) / 2, 0.5 + z / 2);
      // A hair of a gap down the middle, so the two covers read as two.
      const seam = 0.012 + 0.988 * Math.max(0, x);
      const dip = 1 - 0.05 * Math.exp(-x * 14);
      pos.setXYZ(
        i,
        seam * r[0] * k * side,
        pos.getY(i) * r[1] * dip * k,
        z * r[2] - r[2]
      );
    }
    if (side === -1) turnOver(geometry);
    geometry.computeVertexNormals();
    material.side = THREE.DoubleSide;
    const pivot = new THREE.Group();
    pivot.position.set(at[0], at[1], at[2] + r[2]);
    pivot.add(shadowed(new THREE.Mesh(geometry, material)));
    return { pivot, side };
  });
}

/** A jointed tube through points, with a knob at each joint. */
export function limbGeometry(
  points: readonly Vec[],
  radii: readonly number[],
  sides = 8
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = new THREE.Vector3(...points[i]);
    const b = new THREE.Vector3(...points[i + 1]);
    const dir = b.clone().sub(a);
    const length = dir.length();
    const tube = new THREE.CylinderGeometry(
      radii[i + 1],
      radii[i],
      length,
      sides,
      1,
      true
    );
    tube.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(up, dir.normalize())
    );
    tube.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    parts.push(tube);
  }
  points.forEach((p, i) => {
    const knob = new THREE.SphereGeometry(radii[i] * 1.06, sides, 6);
    knob.translate(p[0], p[1], p[2]);
    parts.push(knob);
  });
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return merged;
}

export function limb(
  points: readonly Vec[],
  radii: readonly number[],
  material: THREE.Material
): THREE.Mesh {
  return shadowed(new THREE.Mesh(limbGeometry(points, radii), material));
}

/** A smooth tube along a curve (antennae, horns, a snail's stalk). */
export function curl(
  points: readonly Vec[],
  from: number,
  to: number,
  material: THREE.Material,
  segments = 24
): THREE.Mesh {
  const path = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p))
  );
  const geometry = new THREE.TubeGeometry(path, segments, 1, 8, false);
  const pos = geometry.attributes.position;
  const centre = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let ring = 0; ring <= segments; ring += 1) {
    const t = ring / segments;
    path.getPointAt(t, centre);
    const r = from + (to - from) * t;
    for (let j = 0; j <= 8; j += 1) {
      const i = ring * 9 + j;
      v.fromBufferAttribute(pos, i).sub(centre).multiplyScalar(r).add(centre);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
  }
  geometry.computeVertexNormals();
  return shadowed(new THREE.Mesh(geometry, material));
}

export interface LegSpec {
  /** Where the leg joins the body, on the left (+x) side. */
  hip: Vec;
  /** Joints from the hip outwards, relative to it, on the left side. */
  joints: readonly Vec[];
  radii: readonly number[];
}

/** Pairs of legs, front pair first, stepping in turn as real ones do. */
export function legPairs(
  specs: readonly LegSpec[],
  material: THREE.Material
): Leg[] {
  return specs.flatMap((spec, pair) =>
    ([1, -1] as const).map((side) => {
      const mirror = (p: Vec): Vec => [p[0] * side, p[1], p[2]];
      const pivot = new THREE.Group();
      pivot.position.set(...mirror(spec.hip));
      const mesh = limb(
        [[0, 0, 0] as Vec, ...spec.joints.map(mirror)],
        spec.radii,
        material
      );
      pivot.add(mesh);
      // Alternating tripods: a leg steps with the opposite one of its
      // neighbours.
      const phase = ((pair + (side === 1 ? 0 : 1)) % 2) * 0.5;
      return { pivot, side, phase, mesh };
    })
  );
}

export interface WingSpec {
  hinge: Vec;
  /** The outline, x out from the hinge and y toward the head. */
  outline: (shape: THREE.Shape) => void;
  painter: Painter;
  material?: THREE.MeshPhysicalMaterialParameters;
  rest?: number;
  mid?: number;
  flap?: number;
  speed?: number;
  fold?: number;
  roll?: number;
  textureSize?: number;
}

/** A left and right wing from one outline. */
export function wingPair(spec: WingSpec): Wing[] {
  const shape = new THREE.Shape();
  spec.outline(shape);
  const geometry = new THREE.ShapeGeometry(shape, 24);
  geometry.computeBoundingBox();
  const box = geometry.boundingBox as THREE.Box3;
  const w = box.max.x - box.min.x;
  const h = box.max.y - box.min.y;
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i += 1) {
    uv.setXY(i, (pos.getX(i) - box.min.x) / w, (pos.getY(i) - box.min.y) / h);
  }
  // Lay it flat: the outline's y runs toward the head (+z).
  geometry.rotateX(Math.PI / 2);
  geometry.computeVertexNormals();
  const size = spec.textureSize ?? 512;
  const map = paint(size, spec.painter, Math.round((size * h) / w));
  const material = new THREE.MeshPhysicalMaterial({
    map,
    side: THREE.DoubleSide,
    roughness: 0.7,
    transparent: true,
    alphaTest: 0.02,
    ...spec.material,
  });
  return ([1, -1] as const).map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(spec.hinge[0] * side, spec.hinge[1], spec.hinge[2]);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.x = side;
    mesh.castShadow = true;
    pivot.add(mesh);
    return {
      pivot,
      side,
      rest: spec.rest ?? 0,
      mid: spec.mid ?? 0.25,
      flap: spec.flap ?? 0.9,
      speed: spec.speed ?? 6,
      fold: spec.fold ?? 0,
      roll: spec.roll ?? 0,
    };
  });
}

/** Wings of clear glass with dark veins, for a bee or a dragonfly. */
export function veined(tint: string, vein: string, extra?: Painter): Painter {
  return (g, w, h) => {
    g.fillStyle = tint;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = vein;
    g.lineCap = "round";
    const rand = rng(7);
    for (let i = 0; i < 7; i += 1) {
      g.lineWidth = i === 0 ? 7 : 3;
      const y = h * (0.06 + i * 0.14);
      g.beginPath();
      g.moveTo(0, h * 0.4);
      g.bezierCurveTo(w * 0.3, y, w * 0.6, y, w, y + h * 0.04);
      g.stroke();
    }
    g.lineWidth = 1.6;
    for (let i = 0; i < 70; i += 1) {
      const x = w * (0.12 + rand() * 0.86);
      const y = h * rand();
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (rand() - 0.5) * 16, y + h * 0.12);
      g.stroke();
    }
    extra?.(g, w, h);
  };
}

/** Fine hairs all over an egg shape, coloured by where they grow. */
export function fuzz(
  r: Vec,
  at: Vec,
  count: number,
  length: number,
  color: (x: number, y: number, z: number) => string,
  seed = 1,
  thick = 0.006
): THREE.InstancedMesh {
  const hair = new THREE.ConeGeometry(thick, 1, 4, 1, true);
  hair.translate(0, 0.5, 0);
  const mesh = new THREE.InstancedMesh(
    hair,
    new THREE.MeshStandardMaterial({ roughness: 1 }),
    count
  );
  const rand = rng(seed);
  const up = new THREE.Vector3(0, 1, 0);
  const n = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    const y = 1 - 2 * ((i + 0.5) / count);
    const a = i * 2.399963;
    const ring = Math.sqrt(1 - y * y);
    const x = Math.cos(a) * ring;
    const z = Math.sin(a) * ring;
    p.set(x * r[0], y * r[1], z * r[2]);
    n.set(x / r[0], y / r[1], z / r[2])
      .normalize()
      .add(s.set(rand() - 0.5, rand() - 0.5, rand() - 0.9).multiplyScalar(0.55))
      .normalize();
    q.setFromUnitVectors(up, n);
    const len = length * (0.6 + rand() * 0.7);
    m.compose(p, q, s.set(1, len, 1));
    mesh.setMatrixAt(i, m);
    c.set(color(x, y, z)).offsetHSL(0, 0, (rand() - 0.5) * 0.1);
    mesh.setColorAt(i, c);
  }
  mesh.position.set(at[0], at[1], at[2]);
  mesh.castShadow = false;
  return mesh;
}

export const EYE_BLACK: THREE.MeshPhysicalMaterialParameters = {
  color: "#0b0a10",
  roughness: 0.12,
  clearcoat: 1,
  clearcoatRoughness: 0.02,
};

/** Two shiny eyes, with a tiny painted sparkle so a small one looks alive. */
export function eyes(
  r: Vec | number,
  at: Vec,
  material: THREE.Material = new THREE.MeshPhysicalMaterial(EYE_BLACK)
): THREE.Group {
  const group = new THREE.Group();
  const size = typeof r === "number" ? r : Math.min(r[0], r[1], r[2]);
  const glint = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  for (const side of [1, -1]) {
    const eye = ball(r, [at[0] * side, at[1], at[2]], material, true);
    group.add(eye);
    const g = ball(
      size * 0.2,
      [
        at[0] * side + size * 0.42 * side,
        at[1] + size * 0.66,
        at[2] + size * 0.5,
      ],
      glint,
      true
    );
    g.castShadow = false;
    group.add(g);
  }
  return group;
}

/** Left and right copies of something built for the left. */
export function both(make: (side: 1 | -1) => THREE.Object3D): THREE.Group {
  const group = new THREE.Group();
  group.add(make(1), make(-1));
  return group;
}

// -------------------------------------------------------------- assembly

export interface BugParts {
  body: THREE.Object3D[];
  legs?: Leg[];
  /** Legs already on the body (a pill bug's ride on its plates). */
  ridingLegs?: Leg[];
  counted?: BugModel["counted"];
  wings?: Wing[];
  covers?: Cover[];
  anchors: Record<string, Vec>;
  tick?: BugModel["tick"];
}

/** Still, walking, flying and startled: every way a part can move. */
const SHAKES = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
] as const;

export function assemble(parts: BugParts): BugModel {
  const root = new THREE.Group();
  root.add(...parts.body);
  const placed = parts.legs ?? [];
  const legs = [...placed, ...(parts.ridingLegs ?? [])];
  const wings = parts.wings ?? [];
  const covers = parts.covers ?? [];
  for (const { pivot } of [...placed, ...wings, ...covers]) root.add(pivot);
  const anchors: Record<string, THREE.Vector3> = {};
  for (const [name, at] of Object.entries(parts.anchors)) {
    anchors[name] = new THREE.Vector3(...at);
  }
  const model: BugModel = {
    root,
    legs,
    counted: parts.counted,
    wings,
    covers,
    anchors,
    tick: parts.tick,
    dispose: () => disposeTree(root),
  };
  joinStill(
    root,
    (moment) => {
      const [walk, fly, shy] = SHAKES[moment % SHAKES.length];
      pose(model, moment * 0.13, { walk, fly, shy });
    },
    100,
    new Set([...(parts.counted ?? []), ...legs.map((leg) => leg.mesh)])
  );
  pose(model, 0, STILL);
  return model;
}

export function disposeTree(root: THREE.Object3D) {
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (!SHARED.has(mesh.geometry)) mesh.geometry.dispose();
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of list) {
      (material as THREE.MeshStandardMaterial).map?.dispose();
      material.dispose();
    }
    if ((mesh as THREE.InstancedMesh).isInstancedMesh) {
      (mesh as THREE.InstancedMesh).dispose();
    }
  });
}

/** Moves the legs, wings and covers for this moment. */
export function pose(model: BugModel, t: number, motion: Motion) {
  for (const leg of model.legs) {
    const a = (t * 2.6 + leg.phase) * Math.PI * 2;
    const step = Math.sin(a) * motion.walk;
    const lift = Math.max(0, Math.cos(a)) * motion.walk;
    leg.pivot.rotation.y = step * 0.32 * leg.side;
    leg.pivot.rotation.z =
      lift * 0.22 * leg.side - motion.fly * 0.25 * leg.side;
    leg.pivot.rotation.x = motion.fly * 0.35;
  }
  for (const wing of model.wings) {
    const beat = Math.sin(t * wing.speed * Math.PI * 2) * wing.flap;
    const breathe = Math.sin(t * 1.3) * 0.05;
    const flying = wing.mid + beat;
    const angle =
      wing.rest + breathe + (flying - wing.rest - breathe) * motion.fly;
    wing.pivot.rotation.set(
      wing.roll * (1 - motion.fly),
      wing.fold * (1 - motion.fly) * wing.side,
      angle * wing.side,
      "YXZ"
    );
  }
  for (const cover of model.covers) {
    cover.pivot.rotation.set(
      0.75 * motion.fly,
      -0.85 * motion.fly * cover.side,
      0.35 * motion.fly * cover.side
    );
  }
  model.tick?.(t, motion);
}
