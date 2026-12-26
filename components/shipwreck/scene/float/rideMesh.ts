import {
  BoxGeometry,
  BufferAttribute,
  CylinderGeometry,
  Euler,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { RideKind } from "@/lib/shipwreck/float";

/**
 * The wreckage's big pieces, seen from a metre away: one merged geometry
 * each, its colours in its vertices. y = 0 is the water line, x its length.
 */

type RGB = readonly [number, number, number];
type P3 = readonly [number, number, number];

const OAK: RGB = [0.3, 0.145, 0.055];
const OAK_LIGHT: RGB = [0.43, 0.23, 0.095];
const OAK_DARK: RGB = [0.15, 0.065, 0.025];
const PINE: RGB = [0.46, 0.32, 0.17];
const PINE_DARK: RGB = [0.33, 0.21, 0.1];
const BRASS: RGB = [0.62, 0.42, 0.12];
const IRON: RGB = [0.05, 0.052, 0.058];
const CANVAS: RGB = [0.55, 0.5, 0.4];
const WHITE: RGB = [0.85, 0.84, 0.8];
const RED: RGB = [0.7, 0.05, 0.03];
const BLUE: RGB = [0.04, 0.2, 0.5];
const YELLOW: RGB = [0.95, 0.62, 0.02];

class Shape {
  private readonly parts: BufferGeometry[] = [];

  add(g: BufferGeometry, c: RGB, at: P3, turn: P3 = [0, 0, 0]): this {
    const flat = g.index ? g.toNonIndexed() : g;
    if (flat !== g) g.dispose();
    flat.deleteAttribute("uv");
    flat.applyMatrix4(
      new Matrix4().compose(
        new Vector3(...at),
        new Quaternion().setFromEuler(new Euler(...turn)),
        new Vector3(1, 1, 1)
      )
    );
    const n = flat.getAttribute("position").count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) col.set(c, i * 3);
    flat.setAttribute("color", new BufferAttribute(col, 3));
    this.parts.push(flat);
    return this;
  }

  box(c: RGB, at: P3, size: P3, turn?: P3): this {
    return this.add(new BoxGeometry(...size), c, at, turn);
  }

  /** A round bar or drum, standing up unless turned. */
  drum(c: RGB, at: P3, r: number, h: number, turn?: P3, r1 = r, n = 14): this {
    return this.add(new CylinderGeometry(r1, r, h, n), c, at, turn);
  }

  /** A ring lying flat unless turned. */
  ring(c: RGB, at: P3, r: number, tube: number, turn?: P3, arc = 7): this {
    return this.add(
      new TorusGeometry(r, tube, 5, 22, Math.min(arc, Math.PI * 2)),
      c,
      at,
      turn ?? [-Math.PI / 2, 0, 0]
    );
  }

  ball(c: RGB, at: P3, r: P3): this {
    const g = new SphereGeometry(1, 16, 11);
    g.scale(...r);
    return this.add(g, c, at);
  }

  done(): BufferGeometry {
    const g = mergeGeometries(this.parts);
    this.parts.forEach((p) => p.dispose());
    return g;
  }
}

/** A shade of `c`, so a row of boards does not look like one. */
function shade(c: RGB, i: number): RGB {
  const k = 0.82 + 0.36 * (((i * 37) % 11) / 10);
  return [c[0] * k, c[1] * k, c[2] * k];
}

/** The carved oak door: a thick frame, two sunk panels, an arch and scrolls. */
function door(): BufferGeometry {
  const s = new Shape();
  const top = 0.1;
  s.box(OAK, [0, 0.0, 0], [2.5, 0.16, 1.25]);
  // The frame, raised round two panels.
  for (const z of [-0.53, 0.53])
    s.box(OAK_LIGHT, [0, top, z], [2.5, 0.07, 0.19]);
  for (const x of [-1.15, -0.1, 1.15])
    s.box(shade(OAK_LIGHT, x * 10 + 12), [x, top, 0], [0.2, 0.068, 0.9]);
  // Mouldings round each panel.
  for (const [x, w] of [
    [-0.62, 0.8],
    [0.52, 0.98],
  ]) {
    for (const z of [-0.38, 0.38])
      s.box(OAK_DARK, [x, 0.095, z], [w, 0.05, 0.05]);
    for (const e of [-1, 1])
      s.box(
        OAK_DARK,
        [x + (e * w) / 2 - e * 0.02, 0.095, 0],
        [0.05, 0.05, 0.8]
      );
    s.box(shade(OAK, 3), [x, 0.085, 0], [w * 0.62, 0.04, 0.46]);
  }
  // The carving: a wreath and scrolls in the long panel, a rose in the other.
  const flat: P3 = [-Math.PI / 2, 0, 0];
  s.ring(OAK_LIGHT, [0.52, 0.115, 0], 0.17, 0.028, flat);
  s.ball(OAK_LIGHT, [0.52, 0.11, 0], [0.08, 0.04, 0.08]);
  for (const e of [-1, 1])
    for (const z of [-1, 1])
      s.ring(
        OAK_LIGHT,
        [0.52 + e * 0.29, 0.112, z * 0.09],
        0.075,
        0.02,
        [-Math.PI / 2, 0, e * z * 0.9],
        4.6
      );
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    s.ball(
      OAK_LIGHT,
      [-0.62 + Math.cos(a) * 0.1, 0.108, Math.sin(a) * 0.1],
      [0.055, 0.03, 0.055]
    );
  }
  s.ball(BRASS, [-0.62, 0.115, 0], [0.045, 0.035, 0.045]);
  // Its knob and hinges.
  s.drum(BRASS, [-0.1, 0.17, 0.53], 0.035, 0.1);
  s.ball(BRASS, [-0.1, 0.235, 0.53], [0.055, 0.045, 0.055]);
  for (const x of [-0.85, 0.85])
    s.box(BRASS, [x, 0.12, -0.6], [0.24, 0.05, 0.07]);
  return s.done();
}

function hatch(): BufferGeometry {
  const s = new Shape();
  for (let i = 0; i < 8; i += 1)
    s.box(
      shade(PINE, i),
      [0, 0.12, -1.05 + i * 0.3],
      [3.2 - (i % 3) * 0.05, 0.16, 0.285]
    );
  for (const x of [-1.2, 0, 1.2])
    s.box(PINE_DARK, [x, 0.0, 0], [0.2, 0.14, 2.3]);
  for (const x of [-1.52, 1.52]) s.box(IRON, [x, 0.13, 0], [0.09, 0.19, 2.42]);
  // Two rope handles.
  for (const x of [-0.9, 0.9])
    for (const z of [-0.9, 0.9])
      s.ring(CANVAS, [x, 0.2, z], 0.13, 0.024, [0, 0.5, 0], Math.PI);
  return s.done();
}

/** One steamer chair: slats, a raised back, arms. */
function chair(s: Shape, z: number, k: number): void {
  for (let i = 0; i < 9; i += 1)
    s.box(
      shade(OAK_LIGHT, i + k),
      [0.88 - i * 0.15, 0.24, z],
      [0.11, 0.035, 0.52]
    );
  for (let i = 0; i < 6; i += 1)
    s.box(
      shade(OAK_LIGHT, i + k + 4),
      [-0.5 - i * 0.095, 0.29 + i * 0.075, z],
      [0.08, 0.03, 0.52],
      [0, 0, -0.67]
    );
  for (const e of [-0.27, 0.27]) {
    s.box(OAK, [0.22, 0.2, z + e], [1.5, 0.07, 0.045]);
    s.box(OAK, [-0.72, 0.42, z + e], [0.72, 0.055, 0.045], [0, 0, -0.67]);
    s.box(OAK, [-0.12, 0.44, z + e], [0.6, 0.035, 0.07]);
    s.box(OAK, [0.15, 0.32, z + e], [0.05, 0.24, 0.045]);
  }
}

function chairs(): BufferGeometry {
  const s = new Shape();
  [-0.63, 0, 0.63].forEach((z, i) => chair(s, z, i * 3));
  for (const x of [-0.45, 0.6])
    s.box(OAK_DARK, [x, 0.08, 0], [0.13, 0.18, 1.9]);
  for (const x of [-0.45, 0.6])
    for (const z of [-0.32, 0.32])
      s.ring(CANVAS, [x, 0.17, z], 0.11, 0.024, [0, 0, 0]);
  // A blanket left on one.
  s.box(RED, [0.45, 0.275, 0.63], [0.6, 0.035, 0.5]);
  s.box(YELLOW, [0.3, 0.297, 0.63], [0.06, 0.012, 0.5]);
  return s.done();
}

function trunk(): BufferGeometry {
  const s = new Shape();
  const hide: RGB = [0.22, 0.1, 0.05];
  s.box(hide, [0, 0.1, 0], [1.3, 0.5, 0.8]);
  s.box(shade(hide, 4), [0, 0.37, 0], [1.32, 0.07, 0.82]);
  for (const x of [-0.42, 0.42]) {
    s.box(PINE, [x, 0.41, 0], [0.09, 0.04, 0.84]);
    s.box(PINE, [x, 0.12, 0], [0.09, 0.54, 0.84]);
  }
  for (const x of [-0.62, 0.62])
    for (const z of [-0.37, 0.37])
      s.box(BRASS, [x, 0.33, z], [0.12, 0.18, 0.12]);
  s.box(BRASS, [0, 0.27, 0.42], [0.16, 0.16, 0.03]);
  s.ring(IRON, [0.67, 0.2, 0], 0.1, 0.02, [0, Math.PI / 2, 0]);
  // Where it has been: a few labels.
  s.box(WHITE, [0.14, 0.41, 0.16], [0.24, 0.01, 0.16], [0, 0.3, 0]);
  s.box(BLUE, [-0.1, 0.41, -0.15], [0.2, 0.01, 0.2], [0, -0.4, 0]);
  s.box(RED, [0.2, 0.41, -0.2], [0.18, 0.012, 0.09], [0, 0.1, 0]);
  return s.done();
}

function crate(): BufferGeometry {
  const s = new Shape();
  const h = 0.86;
  const y = 0.55 - h / 2;
  s.box(PINE_DARK, [0, y, 0], [1.24, h - 0.06, 1.24]);
  for (let i = 0; i < 5; i += 1)
    s.box(shade(PINE, i), [0, 0.53, -0.52 + i * 0.26], [1.3, 0.04, 0.24]);
  for (const e of [-1, 1]) {
    for (const f of [-1, 1])
      s.box(PINE, [e * 0.63, y, f * 0.63], [0.13, h, 0.13]);
    for (const at of [0.44, 0.02]) {
      s.box(shade(PINE, at * 9 + 2), [0, at, e * 0.645], [1.26, 0.17, 0.06]);
      s.box(shade(PINE, at * 9 + 5), [e * 0.645, at, 0], [0.06, 0.17, 1.26]);
    }
  }
  // This way up.
  for (const x of [-0.16, 0.16]) {
    s.box(OAK_DARK, [x, 0.555, 0.06], [0.05, 0.012, 0.3]);
    for (const e of [-1, 1])
      s.box(
        OAK_DARK,
        [x + e * 0.05, 0.555, -0.08],
        [0.05, 0.012, 0.17],
        [0, e * 0.75, 0]
      );
  }
  return s.done();
}

function barrel(): BufferGeometry {
  const s = new Shape();
  const lie: P3 = [0, 0, Math.PI / 2];
  const y = 0.09;
  const at = [-0.62, -0.36, 0, 0.36, 0.62];
  const r = [0.33, 0.395, 0.42, 0.395, 0.33];
  // Staves: a stripe of shades round it.
  for (let i = 0; i < 4; i += 1) {
    const mid = (at[i] + at[i + 1]) / 2;
    s.drum(
      i % 2 ? OAK_LIGHT : shade(OAK_LIGHT, 5),
      [mid, y, 0],
      r[i + 1],
      at[i + 1] - at[i],
      lie,
      r[i],
      18
    );
  }
  for (let i = 0; i < 18; i += 1) {
    const a = ((i + 0.5) / 18) * Math.PI * 2;
    s.box(
      OAK_DARK,
      [0, y + Math.cos(a) * 0.405, Math.sin(a) * 0.405],
      [0.7, 0.018, 0.016],
      [a, 0, 0]
    );
  }
  for (const [x, w] of [
    [-0.58, 0.345],
    [-0.3, 0.41],
    [0.3, 0.41],
    [0.58, 0.345],
  ])
    s.drum(IRON, [x, y, 0], w, 0.055, lie, w, 18);
  return s.done();
}

function piano(): BufferGeometry {
  const s = new Shape();
  const black: RGB = [0.018, 0.016, 0.018];
  // The case: straight at the keys, curving in along its tail.
  s.box(black, [-0.55, 0.28, 0], [0.8, 0.36, 1.5]);
  s.box(black, [0.1, 0.28, -0.12], [0.6, 0.36, 1.26]);
  s.box(black, [0.5, 0.28, -0.26], [0.5, 0.36, 0.98]);
  s.drum(black, [0.62, 0.28, -0.3], 0.46, 0.36, undefined, 0.46, 20);
  // A shut lid with a brass hinge, a shade brighter where it is wet.
  s.box([0.045, 0.042, 0.05], [0, 0.475, -0.14], [1.2, 0.03, 1.2]);
  s.box(BRASS, [0, 0.492, -0.7], [1.15, 0.012, 0.03]);
  // The keys.
  s.box(WHITE, [-0.93, 0.36, 0], [0.24, 0.05, 1.24]);
  for (let i = 0; i < 17; i += 1) {
    if (i % 7 === 2 || i % 7 === 6) continue;
    s.box(black, [-0.88, 0.395, -0.56 + i * 0.07], [0.14, 0.035, 0.034]);
  }
  for (let i = 1; i < 18; i += 1)
    s.box(
      [0.3, 0.3, 0.3],
      [-0.93, 0.386, -0.62 + i * 0.07],
      [0.24, 0.004, 0.006]
    );
  for (const z of [-0.69, 0.69])
    s.box(black, [-0.93, 0.36, z], [0.26, 0.2, 0.13]);
  return s.done();
}

function lounger(): BufferGeometry {
  const s = new Shape();
  for (const z of [-0.42, 0.42])
    s.drum(WHITE, [0.1, 0.12, z], 0.035, 1.9, [0, 0, Math.PI / 2]);
  for (let i = 0; i < 10; i += 1)
    s.box(i % 2 ? WHITE : BLUE, [0.98 - i * 0.14, 0.19, 0], [0.142, 0.1, 0.82]);
  for (let i = 0; i < 5; i += 1)
    s.box(
      i % 2 ? WHITE : BLUE,
      [-0.43 - i * 0.11, 0.24 + i * 0.09, 0],
      [0.142, 0.1, 0.82],
      [0, 0, -0.69]
    );
  s.ball(WHITE, [-0.84, 0.66, 0], [0.11, 0.08, 0.3]);
  s.box(WHITE, [0.1, 0.02, 0], [1.6, 0.1, 0.7]);
  return s.done();
}

function ring(): BufferGeometry {
  const s = new Shape();
  // Fat and stripy, in eight pieces.
  for (let i = 0; i < 8; i += 1) {
    const g = new TorusGeometry(0.6, 0.25, 10, 4, Math.PI / 4);
    s.add(
      g,
      i % 2 ? WHITE : RED,
      [0, 0.1, 0],
      [-Math.PI / 2, 0, (i * Math.PI) / 4]
    );
  }
  return s.done();
}

function duck(): BufferGeometry {
  const s = new Shape();
  s.ball(YELLOW, [-0.05, 0.22, 0], [1.05, 0.44, 0.78]);
  s.ball(YELLOW, [-0.95, 0.5, 0], [0.3, 0.22, 0.3]);
  s.ball(YELLOW, [0.72, 0.98, 0], [0.42, 0.42, 0.4]);
  s.ball(YELLOW, [0.66, 0.6, 0], [0.34, 0.34, 0.34]);
  s.ball([0.95, 0.2, 0.01], [1.14, 0.92, 0], [0.2, 0.07, 0.2]);
  for (const z of [-1, 1]) {
    s.ball(WHITE, [1.0, 1.11, z * 0.2], [0.075, 0.09, 0.075]);
    s.ball(IRON, [1.055, 1.115, z * 0.215], [0.04, 0.055, 0.045]);
    s.ball([0.86, 0.5, 0.01], [-0.2, 0.36, z * 0.7], [0.5, 0.2, 0.14]);
  }
  return s.done();
}

const BUILD: Record<Exclude<RideKind, "boat">, () => BufferGeometry> = {
  door,
  hatch,
  chairs,
  trunk,
  crate,
  barrel,
  piano,
  lounger,
  ring,
  duck,
};

export function rideGeometry(kind: Exclude<RideKind, "boat">): BufferGeometry {
  return BUILD[kind]();
}

export interface RideUniforms {
  /** The moonlight round the player at night (their eyes are used to the
   *  dark): where, and how strong. */
  uEye: { value: Vector3 };
  uGlow: { value: number };
}

export function createRideMaterial(u: RideUniforms): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vRideAt;\nvarying vec3 vRideUp;"
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
{
  mat4 rideTo = modelMatrix;
#ifdef USE_INSTANCING
  rideTo = modelMatrix * instanceMatrix;
#endif
  vRideAt = (rideTo * vec4(transformed, 1.0)).xyz;
  vRideUp = normalize(mat3(rideTo) * objectNormal + vec3(0.0, 1e-5, 0.0));
}`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vRideAt;\nvarying vec3 vRideUp;\nuniform vec3 uEye;\nuniform float uGlow;"
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
{
  vec3 off = vRideAt - uEye;
  float near = 1.0 / (1.0 + 0.012 * dot(off, off));
  float face = 0.3 + 0.7 * clamp(dot(vRideUp, normalize(vec3(0.35, 0.85, 0.4))), 0.0, 1.0);
  totalEmissiveRadiance += diffuseColor.rgb * vec3(0.72, 0.84, 1.0) * near * face * uGlow;
}`
      );
  };
  m.customProgramCacheKey = () => "shipwreck-rides";
  return m;
}
