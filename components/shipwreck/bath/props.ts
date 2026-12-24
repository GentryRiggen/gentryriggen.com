import {
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  type Object3D,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { outlineAt, TUB, tubHalf } from "@/lib/shipwreck/bath/tub";
import { addWaterLook, type WaterUniforms } from "./look";

/** The bath itself, made in code (cm): the tub, its taps and plug, the duck
 *  and the ice cube. The room round it is `room.ts`. */

function plastic(
  water: WaterUniforms,
  color: number,
  roughness = 0.35,
  metalness = 0
): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ color, roughness, metalness });
  addWaterLook(m, water);
  return m;
}

function put(
  parent: Object3D,
  geometry: BufferGeometry,
  material: MeshStandardMaterial,
  at: [number, number, number],
  scale?: [number, number, number]
): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(...at);
  if (scale) mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** Frees everything under `root` made here. */
export function disposeProps(root: Object3D): void {
  root.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    m.geometry.dispose();
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      (mat as MeshStandardMaterial).map?.dispose();
      mat.dispose();
    }
  });
}

/** The camera's side of the tub, to cut the rim away in front of it. */
export interface CutUniforms {
  uCutDir: { value: Vector2 };
  /** 0 whole to 1 cut. */
  uCut: { value: number };
}

/**
 * The tub, seen from inside only: its faces point in, so from outside the
 * near wall is not drawn and the bath is an aquarium.
 */
export function createTub(water: WaterUniforms, cut: CutUniforms): Mesh {
  const around = 144;
  /** Each ring: height, half length, half width. */
  const levels: [number, number, number][] = [];
  const bottom = -TUB.depth;
  const fillet = 9;
  for (const u of [0.001, 0.35, 0.7])
    levels.push([
      bottom,
      (TUB.floorHalfL - fillet) * u,
      (TUB.floorHalfW - fillet) * u,
    ]);
  for (let i = 0; i <= 9; i += 1) {
    const a = ((i / 9) * Math.PI) / 2;
    const out = fillet * Math.sin(a);
    levels.push([
      bottom + fillet * (1 - Math.cos(a)),
      TUB.floorHalfL - fillet + out + (i / 9) * 2.4,
      TUB.floorHalfW - fillet + out + (i / 9) * 1.8,
    ]);
  }
  for (let i = 1; i <= 8; i += 1) {
    const y = bottom + fillet + ((TUB.rim - bottom - fillet) * i) / 8;
    const { l, w } = tubHalf(y);
    levels.push([y, l, w]);
  }
  const { l, w } = tubHalf(TUB.rim);
  for (const [out, up] of [
    [0.6, 0.8],
    [1.6, 1.4],
    [TUB.lip * 0.6, 1.6],
    [TUB.lip * 0.85, 1.2],
    [TUB.lip, 0.2],
    [TUB.lip, -2.5],
  ])
    levels.push([TUB.rim + up, l + out, w + out]);
  const position: number[] = [];
  const index: number[] = [];
  levels.forEach(([y, hl, hw], i) => {
    for (let k = 0; k <= around; k += 1) {
      const [x, z] = outlineAt((k / around) * Math.PI * 2, hl, hw);
      position.push(x, y, z);
      if (i === 0 || k === 0) continue;
      const row = around + 1;
      const a = (i - 1) * row + k - 1;
      const b = i * row + k - 1;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(position), 3)
  );
  g.setIndex(index);
  g.computeVertexNormals();
  const m = plastic(water, 0xf7fbfb, 0.16);
  const own = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    own.call(m, shader, renderer);
    Object.assign(shader.uniforms, cut);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform vec2 uCutDir;\nuniform float uCut;"
      )
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
if (vBath.y > ${(TUB.rim - TUB.lip - 1).toFixed(1)} && uCut > 0.0) {
  float near = dot(normalize(vBath.xz / vec2(${TUB.halfL.toFixed(1)}, ${TUB.halfW.toFixed(1)})), uCutDir);
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  if (smoothstep(-0.05, 0.3, near) * uCut > grain) discard;
}`
      );
  };
  const key = m.customProgramCacheKey;
  m.customProgramCacheKey = () => `${key.call(m)}-cut`;
  const tub = new Mesh(g, m);
  tub.receiveShadow = true;
  tub.name = "bath-tub";
  return tub;
}

const chromeOf = (water: WaterUniforms) => plastic(water, 0xdfe7ea, 0.12, 0.95);

/** The taps, on the wall over the tub's end. */
export function createTaps(water: WaterUniforms): Group {
  const room = new Group();
  room.name = "bath-taps";
  const chrome = chromeOf(water);
  const spout = put(
    room,
    new CylinderGeometry(1.9, 1.9, 15, 20),
    chrome,
    [-69, 24, 0]
  );
  spout.rotation.z = Math.PI / 2;
  put(room, new SphereGeometry(1.9, 20, 14), chrome, [-61.5, 24, 0]);
  put(room, new CylinderGeometry(1.7, 1.9, 5, 20), chrome, [-61.5, 21.6, 0]);
  for (const [z, color] of [
    [-10, 0x3d8fe0],
    [10, 0xe8504a],
  ] as const) {
    const stem = put(room, new CylinderGeometry(1.5, 2.6, 6, 18), chrome, [
      -73,
      25,
      z,
    ]);
    stem.rotation.z = -Math.PI / 2;
    const knob = plastic(water, color, 0.3);
    const cross = put(room, new CapsuleGeometry(1.05, 6, 6, 12), knob, [
      -69.4,
      25,
      z,
    ]);
    const bar = put(room, new CapsuleGeometry(1.05, 6, 6, 12), knob, [
      -69.4,
      25,
      z,
    ]);
    bar.rotation.x = Math.PI / 2;
    cross.rotation.x = 0;
  }
  return room;
}

/** The plug hole and its plug (the drain is at the taps' end). */
export const PLUG = { x: -38, z: 0 } as const;

export function createPlug(water: WaterUniforms): { ring: Group; plug: Group } {
  const chrome = chromeOf(water);
  const ring = new Group();
  const torus = put(
    ring,
    new TorusGeometry(2.3, 0.4, 10, 30),
    chrome,
    [0, 0, 0]
  );
  torus.rotation.x = Math.PI / 2;
  const dark = put(
    ring,
    new CylinderGeometry(2.2, 2.2, 0.1, 26),
    plastic(water, 0x16262c, 0.8),
    [0, 0.05, 0]
  );
  dark.castShadow = false;
  ring.position.set(PLUG.x, -TUB.depth + 0.1, PLUG.z);
  const plug = new Group();
  put(
    plug,
    new CylinderGeometry(2.1, 1.7, 1.4, 26),
    plastic(water, 0x2d3438, 0.7),
    [0, 0.5, 0]
  );
  put(plug, new TorusGeometry(0.7, 0.16, 8, 20), chrome, [0, 1.7, 0]);
  const chain = plastic(water, 0xdfe7ea, 0.2, 0.9);
  for (let i = 0; i < 9; i += 1)
    put(plug, new SphereGeometry(0.24, 8, 6), chain, [0, 2.6 + i * 0.62, 0]);
  plug.position.copy(ring.position);
  return { ring, plug };
}

/** The rubber duck, 11 cm long, looking along +x, floating at its origin. */
export function createDuck(water: WaterUniforms): Group {
  const duck = new Group();
  duck.name = "bath-duck";
  const yellow = plastic(water, 0xffc917, 0.3);
  const orange = plastic(water, 0xff7a1a, 0.32);
  const black = plastic(water, 0x14161a, 0.15);
  const white = plastic(water, 0xffffff, 0.3);
  const ball = () => new SphereGeometry(1, 36, 24);
  put(duck, ball(), yellow, [-0.4, 0.9, 0], [5.2, 3.3, 4]);
  const tail = put(duck, ball(), yellow, [-5, 2.7, 0], [2.7, 1.1, 1.9]);
  tail.rotation.z = -0.75;
  put(duck, ball(), yellow, [2.5, 5.7, 0], [2.9, 2.8, 2.7]);
  put(duck, ball(), yellow, [1.9, 3.3, 0], [2.4, 1.8, 2.3]);
  for (const s of [-1, 1]) {
    const wing = put(
      duck,
      ball(),
      yellow,
      [-1.3, 1.9, s * 3.5],
      [2.8, 1.7, 0.9]
    );
    wing.rotation.z = -0.25;
    put(duck, ball(), white, [4.35, 6.5, s * 1.35], [0.62, 0.75, 0.55]);
    put(duck, ball(), black, [4.72, 6.52, s * 1.42], [0.4, 0.52, 0.4]);
    put(duck, ball(), white, [5, 6.78, s * 1.4], [0.14, 0.16, 0.14]);
  }
  put(duck, ball(), orange, [5.7, 5.55, 0], [1.6, 0.42, 1.35]);
  put(duck, ball(), orange, [5.4, 5.05, 0], [1.15, 0.36, 1]);
  return duck;
}

export function createIceCube(water: WaterUniforms): Mesh {
  const m = new MeshStandardMaterial({
    color: 0xbfeaff,
    roughness: 0.06,
    metalness: 0.05,
    transparent: true,
    opacity: 0.84,
    emissive: new Color(0x1d5a70),
    emissiveIntensity: 0.25,
  });
  addWaterLook(m, water);
  const cube = new Mesh(new RoundedBoxGeometry(5.6, 5.2, 5.4, 4, 0.8), m);
  cube.castShadow = true;
  // Its frosty heart.
  const heart = new Mesh(
    new SphereGeometry(1.5, 14, 10),
    new MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1,
      transparent: true,
      opacity: 0.55,
    })
  );
  heart.scale.set(1.2, 0.8, 1);
  cube.add(heart);
  cube.name = "bath-ice";
  return cube;
}
