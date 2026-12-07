"use client";

import { useEffect, useMemo } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  DirectionalLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  ShaderMaterial,
} from "three";
import { useStore } from "zustand";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { FIRE_COUNTS } from "./fireEffects";
import {
  pierLayout,
  skylineBlocks,
  STREET_Z,
  type PierLayout,
  type SkylineBlock,
} from "./pierLayout";

/**
 * Pier 88 and Manhattan (spec R14; README "The Normandie's night at Pier
 * 88"): the long low pier shed beside her starboard side with lamps along
 * its apron and a row of lit windows facing her, the streets past the pier
 * head, and Manhattan's blocks with lit windows behind her bow. Three
 * draws: the pier and the land (one lit material), its lamps and windows
 * (one unlit material), the city (one merged mesh, its windows worked out
 * in the shader; lower tiers draw fewer blocks). One warm directional
 * light stands for the pier's lamps and the city's glow on her.
 */

interface Pier88Props {
  store: PlaybackStore;
  spec: ShipSpec;
}

/** Level frame (x along her, y + port, z up) to three.js (x, z, −y). */
function put(out: number[], x: number, y: number, z: number): void {
  out.push(x, z, -y);
}

interface Lists {
  pos: number[];
  col: number[];
  idx: number[];
}

/**
 * An axis-aligned box (level frame) of one colour, five faces (no floor),
 * each wound to face out (three.js's front faces).
 */
function pushBox(
  l: Lists,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  c: readonly [number, number, number]
): void {
  const faces: [number, number, number][][] = [
    // +y (port), −y, +x, −x, top.
    [
      [x0, y1, z0],
      [x1, y1, z0],
      [x1, y1, z1],
      [x0, y1, z1],
    ],
    [
      [x1, y0, z0],
      [x0, y0, z0],
      [x0, y0, z1],
      [x1, y0, z1],
    ],
    [
      [x1, y1, z0],
      [x1, y0, z0],
      [x1, y0, z1],
      [x1, y1, z1],
    ],
    [
      [x0, y0, z0],
      [x0, y1, z0],
      [x0, y1, z1],
      [x0, y0, z1],
    ],
    [
      [x0, y1, z1],
      [x1, y1, z1],
      [x1, y0, z1],
      [x0, y0, z1],
    ],
  ];
  for (const f of faces) {
    const base = l.pos.length / 3;
    for (const [x, y, z] of f) {
      put(l.pos, x, y, z);
      l.col.push(c[0], c[1], c[2]);
    }
    l.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
}

function geometryOf(l: Lists): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(l.pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(l.col), 3));
  g.setIndex(l.idx);
  g.computeVertexNormals();
  return g;
}

/** Colours (linear): weathered concrete, the shed's dark walls, its roof. */
const DECK = [0.05, 0.048, 0.045] as const;
const SHED = [0.07, 0.065, 0.06] as const;
const ROOF = [0.035, 0.035, 0.038] as const;
const STREET = [0.03, 0.03, 0.032] as const;
const POST = [0.02, 0.02, 0.02] as const;
/** A lamp on its post (bright enough to bloom), a lit window. */
const LAMP = [5, 3.6, 2] as const;
const WINDOW = [0.9, 0.62, 0.3] as const;

/** The pier: deck, shed, roof, lamp posts and the land past its head. */
export function buildPier(p: PierLayout, seaDepthM: number): BufferGeometry {
  const l: Lists = { pos: [], col: [], idx: [] };
  // The deck to the slip's floor (a pier on piles reads as solid from the
  // water; under it is mud and dark).
  pushBox(l, p.x0, p.x1, p.farY, p.apronY, -seaDepthM, p.deckZ, DECK);
  // The two-storey shed, set back behind the apron.
  pushBox(l, p.x0 + 6, p.x1, p.shedFarY, p.shedNearY, p.deckZ, p.shedZ, SHED);
  // Its low gabled roof as a raised ridge block.
  const mid = (p.shedNearY + p.shedFarY) / 2;
  const span = (p.shedNearY - p.shedFarY) / 2;
  pushBox(
    l,
    p.x0 + 6,
    p.x1,
    mid - span * 0.55,
    mid + span * 0.55,
    p.shedZ,
    p.ridgeZ,
    ROOF
  );
  // Lamp posts along the apron.
  for (const x of p.lampXs)
    pushBox(
      l,
      x - 0.15,
      x + 0.15,
      p.apronY - 1.1,
      p.apronY - 0.8,
      p.deckZ,
      p.deckZ + 6,
      POST
    );
  // The streets and the land past the pier head (12th Avenue on).
  pushBox(l, p.x1, p.x1 + 3400, -3200, 3200, -seaDepthM, STREET_Z, STREET);
  return geometryOf(l);
}

/** The lamps on their posts and the lit windows of the shed facing her. */
export function buildPierLights(p: PierLayout): BufferGeometry {
  const l: Lists = { pos: [], col: [], idx: [] };
  for (const x of p.lampXs)
    pushBox(
      l,
      x - 0.45,
      x + 0.45,
      p.apronY - 1.4,
      p.apronY - 0.5,
      p.deckZ + 6,
      p.deckZ + 6.8,
      LAMP
    );
  // Upper-storey windows along the shed's wall facing her.
  for (let x = p.x0 + 12; x < p.x1 - 6; x += 14) {
    const near = p.shedNearY + 0.08;
    pushBox(
      l,
      x,
      x + 7,
      near - 0.06,
      near,
      p.shedZ - 4.4,
      p.shedZ - 2.6,
      WINDOW
    );
  }
  return geometryOf(l);
}

// ---------------------------------------------------------------------------
// Manhattan.

const SKY_VERTEX = /* glsl */ `
  attribute vec2 aWin;
  attribute float aSeed;
  varying vec2 vWin;
  varying float vSeed;
  varying float vShade;
  varying float vDist;
  void main() {
    vWin = aWin;
    vSeed = aSeed;
    // Faces turned toward the river and the fire a little lighter.
    vShade = 0.55 + 0.45 * max(0.0, dot(normal, normalize(vec3(-0.6, 0.3, 0.4))));
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 uWall;
  uniform vec3 uWarm;
  uniform vec3 uHaze;
  varying vec2 vWin;
  varying float vSeed;
  varying float vShade;
  varying float vDist;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec3 col = uWall * vShade;
    if (vWin.y > 0.0) {
      vec2 g = vWin * vec2(0.2778, 0.303);
      vec2 cell = floor(g);
      vec2 f = fract(g);
      float inWin = step(0.22, f.x) * step(f.x, 0.78) * step(0.3, f.y) * step(f.y, 0.82);
      // Each block its own share of lit windows (1942: offices dark by
      // night, the wartime dim-out coming), most of them dark.
      float rate = 0.04 + 0.16 * h(vec2(vSeed * 7.0, 1.3));
      float lit = step(h(cell + vSeed * 91.0), rate);
      float tone = h(cell.yx + vSeed * 13.0);
      vec3 light = mix(uWarm, vec3(0.75, 0.82, 0.95), step(0.88, tone)) * (0.55 + 0.9 * tone);
      vec3 win = inWin * lit * light;
      // Far off, a window is under a pixel: its block's average glow (the
      // lit share times a window's part of its cell), not a shimmer.
      float px = length(fwidth(g));
      float far = smoothstep(0.15, 0.5, px);
      col += mix(win, uWarm * (rate * 0.22), far);
    }
    col = mix(col, uHaze, clamp(vDist / 12000.0, 0.0, 0.5));
    gl_FragColor = vec4(col, 1.0);
  }
`;

/** The city's shaders, for the NaN guards (`shaderGuards.test.ts`). */
export const SKYLINE_GLSL = {
  vertex: SKY_VERTEX,
  fragment: SKY_FRAGMENT,
} as const;

/** The city: every block as five faces, its windows' coordinates in `aWin`. */
export function buildSkyline(blocks: readonly SkylineBlock[]): BufferGeometry {
  const pos: number[] = [];
  const win: number[] = [];
  const seed: number[] = [];
  const idx: number[] = [];
  for (const b of blocks) {
    const x0 = b.x - b.w / 2;
    const x1 = b.x + b.w / 2;
    const y0 = b.y - b.d / 2;
    const y1 = b.y + b.d / 2;
    const z0 = STREET_Z - 1;
    const z1 = b.h;
    // Each side: four corners (x, y), its width along.
    const sides: [number, number, number, number, number][] = [
      [x0, y1, x1, y1, b.w],
      [x1, y0, x0, y0, b.w],
      [x1, y1, x1, y0, b.d],
      [x0, y0, x0, y1, b.d],
    ];
    for (const [ax, ay, bx, by, len] of sides) {
      const base = pos.length / 3;
      put(pos, ax, ay, z0);
      put(pos, bx, by, z0);
      put(pos, bx, by, z1);
      put(pos, ax, ay, z1);
      // Windows from the second storey up (the street front is shops).
      win.push(0, 0, len, 0, len, z1 - z0, 0, z1 - z0);
      for (let k = 0; k < 4; k += 1) seed.push(b.seed);
      idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    }
    const base = pos.length / 3;
    put(pos, x0, y1, z1);
    put(pos, x1, y1, z1);
    put(pos, x1, y0, z1);
    put(pos, x0, y0, z1);
    win.push(0, -1, 0, -1, 0, -1, 0, -1);
    for (let k = 0; k < 4; k += 1) seed.push(b.seed);
    idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("aWin", new BufferAttribute(new Float32Array(win), 2));
  g.setAttribute("aSeed", new BufferAttribute(new Float32Array(seed), 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Indices per block (four sides and a roof, two triangles each). */
const BLOCK_INDICES = 5 * 6;

export default function Pier88({ store, spec }: Pier88Props) {
  const quality = useStore(store, (s) => s.quality);
  const layout = useMemo(() => pierLayout(spec), [spec]);
  const pier = useMemo(() => {
    const geo = buildPier(layout, spec.seaDepthM);
    const mat = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0,
    });
    const m = new Mesh(geo, mat);
    m.name = "pier-88";
    const lightsGeo = buildPierLights(layout);
    const lightsMat = new MeshBasicMaterial({ vertexColors: true });
    const lights = new Mesh(lightsGeo, lightsMat);
    lights.name = "pier-88-lamps";
    return { m, geo, mat, lights, lightsGeo, lightsMat };
  }, [layout, spec.seaDepthM]);
  const city = useMemo(() => {
    const geo = buildSkyline(skylineBlocks(layout.x1));
    const mat = new ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      uniforms: {
        uWall: { value: [0.018, 0.018, 0.022] },
        uWarm: { value: [1.0, 0.68, 0.32] },
        uHaze: { value: [0.02, 0.024, 0.034] },
      },
    });
    const m = new Mesh(geo, mat);
    m.name = "manhattan";
    // One mesh 3 km across: always in view behind her bow.
    m.frustumCulled = false;
    return { m, geo, mat };
  }, [layout]);
  useEffect(() => {
    city.geo.setDrawRange(0, FIRE_COUNTS[quality].skyline * BLOCK_INDICES);
  }, [city, quality]);
  // The pier's lamps and the city on her: a warm light from the pier side
  // (her starboard, three +z) and above, ahead of her (ours: a look).
  const lamp = useMemo(() => {
    const l = new DirectionalLight(0xffcf9a, 0.55);
    l.name = "pier-lamps";
    l.position.set(120, 90, 160);
    l.target.position.set(0, 10, 0);
    return l;
  }, []);
  useEffect(
    () => () => {
      pier.geo.dispose();
      pier.mat.dispose();
      pier.lightsGeo.dispose();
      pier.lightsMat.dispose();
    },
    [pier]
  );
  useEffect(
    () => () => {
      city.geo.dispose();
      city.mat.dispose();
    },
    [city]
  );
  return (
    <>
      <primitive object={pier.m} />
      <primitive object={pier.lights} />
      <primitive object={city.m} />
      <primitive object={lamp} />
      <primitive object={lamp.target} />
    </>
  );
}
