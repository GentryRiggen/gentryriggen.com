import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  DataUtils,
  Group,
  HalfFloatType,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  LinearFilter,
  Mesh,
  MeshStandardMaterial,
  RedFormat,
  Sphere,
  Vector3,
  Vector4,
  type Texture,
} from "three";
import { smooth } from "@/lib/tides-out/math";
import { OPEN_EDGE, REGIONS, VOLCANO, zoneAt } from "@/lib/tides-out/regions";
import { REACH, ROAD } from "@/lib/tides-out/road";
import type { World } from "@/lib/tides-out/world";
import { inAir } from "./air";
import type { SeaLook } from "./look";

/** The bottom of the sea, in squares so that what is behind costs nothing. */

export interface LandUniforms {
  uNoise: { value: Texture };
  uTime: { value: number };
  /** The sea's top. */
  uLevel: { value: number };
  /** A ping going out over the sand: x, z, how far, how strong. */
  uPing: { value: Vector4 };
}

export interface Land {
  group: Group;
  /** Heights as a picture, so the water knows how deep it is. */
  map: DataTexture;
  /** x0, z0, width, length of that picture. */
  frame: [number, number, number, number];
  dispose(): void;
}

export function makeLand(
  world: World,
  looks: readonly SeaLook[],
  uniforms: LandUniforms
): Land {
  const isMixed = looks.length > 1;
  const SIDE = isMixed ? 40 : 25;
  const { nx, nz, cell, x0, z0, h } = world.land;
  const group = new Group();
  const bin: { dispose(): void }[] = [];
  const laid = world.open?.roadMap ?? null;
  const material = landMaterial(looks, uniforms, laid !== null);
  bin.push(material);

  // The dark at the foot of what stands on it.
  const dark = new Float32Array(nx * nz);
  const stood = new Set<Parameters<typeof shadeFoot>[0]>();
  for (let x = x0; x < x0 + nx * cell; x += 40)
    for (let z = z0; z < z0 + nz * cell; z += 40)
      for (const o of world.solidsNear(x, z)) stood.add(o);
  const shadeFoot = (o: { x: number; z: number; r: number; h: number }) => {
    const out = o.r + Math.min(9, 3 + o.h * 0.3);
    const lo = (v: number, v0: number) => Math.ceil((v - out - v0) / cell);
    const hi = (v: number, v0: number) => Math.floor((v + out - v0) / cell);
    for (
      let j = Math.max(0, lo(o.z, z0));
      j <= Math.min(nz - 1, hi(o.z, z0));
      j += 1
    )
      for (
        let i = Math.max(0, lo(o.x, x0));
        i <= Math.min(nx - 1, hi(o.x, x0));
        i += 1
      ) {
        const far = Math.hypot(x0 + i * cell - o.x, z0 + j * cell - o.z);
        const k = j * nx + i;
        dark[k] = Math.max(dark[k], 0.55 * smooth(out, o.r * 0.7, far));
      }
  };
  stood.forEach(shadeFoot);

  // Slopes and slippery bits, once for the whole grid.
  const normals = new Float32Array(nx * nz * 3);
  const ice = new Float32Array(nx * nz);
  const n = new Vector3();
  for (let j = 0; j < nz; j += 1)
    for (let i = 0; i < nx; i += 1) {
      const k = j * nx + i;
      const l = h[j * nx + Math.max(0, i - 1)];
      const r = h[j * nx + Math.min(nx - 1, i + 1)];
      const d = h[Math.max(0, j - 1) * nx + i];
      const u = h[Math.min(nz - 1, j + 1) * nx + i];
      n.set(l - r, 2 * cell, d - u)
        .normalize()
        .toArray(normals, k * 3);
      ice[k] = world.ice(x0 + i * cell, z0 + j * cell);
    }

  // Two triangles a square: the same list for every tile of one size.
  const lists = new Map<number, BufferAttribute>();
  const listOf = (w: number, l: number) => {
    const old = lists.get(w * 1000 + l);
    if (old) return old;
    const index: number[] = [];
    for (let j = 0; j < l - 1; j += 1)
      for (let i = 0; i < w - 1; i += 1) {
        const k = j * w + i;
        index.push(k, k + w, k + 1, k + 1, k + w, k + w + 1);
      }
    const made = new BufferAttribute(new Uint16Array(index), 1);
    lists.set(w * 1000 + l, made);
    return made;
  };
  // Small numbers, a byte or two each: it is a very big sea bed.
  const byte = (v: number) => Math.round(255 * Math.min(1, Math.max(0, v)));
  const short = (v: number) => Math.round(32767 * v);

  for (let b = 0; b < nz - 1; b += SIDE)
    for (let a = 0; a < nx - 1; a += SIDE) {
      const w = Math.min(SIDE, nx - 1 - a) + 1;
      const l = Math.min(SIDE, nz - 1 - b) + 1;
      // The corners of the square, behind the hills that end the open sea.
      if (isMixed) {
        const off = (v0: number, at: number, n: number) =>
          Math.max(0, v0 + at * cell, -(v0 + (at + n - 1) * cell));
        if (Math.hypot(off(x0, a, w), off(z0, b, l)) > OPEN_EDGE + 70) continue;
      }
      const p = new Float32Array(w * l * 3);
      const q = new Int16Array(w * l * 4);
      const s = new Uint8Array(w * l * 4);
      const zones = isMixed ? new Uint8Array(w * l * ZONES) : null;
      // The sand road: from its middle to here, and how far that is.
      const road = laid ? new Int16Array(w * l * 4) : null;
      let low = 1e9;
      let high = -1e9;
      for (let j = 0; j < l; j += 1)
        for (let i = 0; i < w; i += 1) {
          const from = (b + j) * nx + a + i;
          const to = j * w + i;
          p[to * 3] = x0 + (a + i) * cell;
          p[to * 3 + 1] = h[from];
          p[to * 3 + 2] = z0 + (b + j) * cell;
          for (let c = 0; c < 3; c += 1)
            q[to * 4 + c] = short(normals[from * 3 + c]);
          s[to * 4] = byte(ice[from]);
          s[to * 4 + 2] = byte(dark[from]);
          if (road && laid) {
            const far = laid.far[from];
            const isNear = far < REACH;
            road[to * 4] = isNear ? short(laid.off[from * 2] / REACH) : 32767;
            road[to * 4 + 1] = isNear
              ? short(laid.off[from * 2 + 1] / REACH)
              : 0;
            road[to * 4 + 2] = short(far / REACH);
          }
          if (zones) {
            const x = p[to * 3];
            const z = p[to * 3 + 2];
            zoneAt(x, z, SHARE);
            for (let c = 0; c < REGIONS; c += 1)
              zones[to * ZONES + c] = byte(SHARE[c]);
            // Red hot down inside the volcano.
            s[to * 4 + 1] = byte(
              smooth(
                VOLCANO.rim - 2,
                8,
                Math.hypot(x - VOLCANO.x, z - VOLCANO.z)
              )
            );
          }
          low = Math.min(low, h[from]);
          high = Math.max(high, h[from]);
        }
      const g = new BufferGeometry();
      g.setAttribute("position", new BufferAttribute(p, 3));
      g.setAttribute("normal", new BufferAttribute(q, 4, true));
      g.setAttribute("ice", new BufferAttribute(s, 4, true));
      if (road) g.setAttribute("road", new BufferAttribute(road, 4, true));
      if (zones) {
        const all = new InterleavedBuffer(zones, ZONES);
        ZONE_NAMES.forEach((name, i) =>
          g.setAttribute(
            name,
            new InterleavedBufferAttribute(all, 4, i * 4, true)
          )
        );
      }
      g.setIndex(listOf(w, l));
      const cx = x0 + (a + (w - 1) / 2) * cell;
      const cz = z0 + (b + (l - 1) / 2) * cell;
      g.boundingSphere = new Sphere(
        new Vector3(cx, (low + high) / 2, cz),
        Math.hypot((w * cell) / 2, (high - low) / 2, (l * cell) / 2)
      );
      const mesh = new Mesh(g, material);
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
      bin.push(g);
    }

  const half = new Uint16Array(nx * nz);
  for (let k = 0; k < half.length; k += 1)
    half[k] = DataUtils.toHalfFloat(h[k]);
  const map = new DataTexture(half, nx, nz, RedFormat, HalfFloatType);
  map.minFilter = LinearFilter;
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  bin.push(map);
  return {
    group,
    map,
    frame: [x0 - cell / 2, z0 - cell / 2, nx * cell, nz * cell],
    dispose() {
      for (const x of bin) x.dispose();
    },
  };
}

const SHARE = new Float32Array(REGIONS);
/** How much of each place a point is: four to an attribute. */
const ZONE_NAMES = ["zoneA", "zoneB", "zoneC"] as const;
const ZONES = ZONE_NAMES.length * 4;

const VARYINGS = /* glsl */ `
varying vec4 vLand;
varying vec3 vIce;
#ifdef MIXED
varying vec4 vC0;
varying vec4 vC1;
varying vec4 vC2;
varying vec4 vC3;
varying vec4 vC4;
varying vec4 vC5;
#endif
#ifdef ROAD
varying vec4 vRoad;
#endif`;
const HUES = [
  "sandLow",
  "sandHigh",
  "stone",
  "stoneTop",
  "life",
  "lifeTop",
] as const;

/** Half the road's width, as glsl. */
const HALF = (ROAD.wide / 2).toFixed(1);

function landMaterial(
  looks: readonly SeaLook[],
  uniforms: LandUniforms,
  hasRoad: boolean
): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  const isMixed = looks.length > 1;
  if (isMixed) m.defines = { ...m.defines, MIXED: "" };
  // The road is only ever in the open, where the looks are mixed.
  if (isMixed && hasRoad) m.defines = { ...m.defines, ROAD: "" };
  const list = <T>(of: (l: SeaLook) => T) => ({
    value: isMixed ? looks.map(of) : of(looks[0]),
  });
  const own = Object.fromEntries([
    ...HUES.map((h, i) => [`uC${i}`, list((l) => new Color(l[h]))]),
    // How much grows, how wet it is, how hot.
    ["uK", list((l) => new Vector3(l.growth, l.wet, l.embers))],
    // The road's packed sand, and how its edges glow.
    [
      "uRd",
      list((l) => {
        const c = new Color(l.road ?? l.sandLow);
        return new Vector4(c.r, c.g, c.b, l.roadGlow ?? 0);
      }),
    ],
  ]);
  const many = isMixed ? `[${looks.length}]` : "";
  const DECLARE = [
    ...HUES.map((_, i) => `uniform vec3 uC${i}${many};`),
    `uniform vec3 uK${many};`,
    `uniform vec4 uRd${many};`,
  ].join("\n");
  const mixed = (name: string) =>
    looks
      .map((_, i) => `${name}[${i}] * ${ZONE_NAMES[i >> 2]}[${i % 4}]`)
      .join(" + ");
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, own);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
attribute vec3 ice;${VARYINGS}
#ifdef MIXED
${ZONE_NAMES.map((n) => `attribute vec4 ${n};`).join("\n")}
${isMixed ? DECLARE : ""}
#endif
#ifdef ROAD
attribute vec3 road;
#endif`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vLand = vec4(position, normal.y);
// Lava is a little more than all of it, so its edge is sharp.
vIce = ice * vec3(1.0, 1.6, 1.0);
#ifdef MIXED
{
  vec3 k = ${isMixed ? mixed("uK") : "uK"};
  vC0 = vec4(${mixed("uC0")}, k.x);
  vC1 = vec4(${mixed("uC1")}, k.y);
  vC2 = vec4(${mixed("uC2")}, k.z);
  vC3 = vec4(${mixed("uC3")}, 0.0);
  vC4 = vec4(${mixed("uC4")}, 0.0);
  vC5 = vec4(${mixed("uC5")}, 0.0);
#ifdef ROAD
  // Spare room in those: no more of them than there must be.
  vC3.a = road.x * ${REACH.toFixed(1)};
  vC4.a = road.y * ${REACH.toFixed(1)};
  vC5.a = road.z * ${REACH.toFixed(1)};
  vRoad = ${mixed("uRd")};
#endif
}
#endif`
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>${VARYINGS}
uniform sampler2D uNoise;
uniform float uTime;
uniform float uLevel;
uniform vec4 uPing;
${isMixed ? "" : DECLARE}
vec3 gGlow;
float gWet;
vec3 gBump;
float gGlint = 0.0;`
      )
      .replace(
        "#include <color_fragment>",
        /* glsl */ `
{
#ifdef MIXED
  vec3 uSandLow = vC0.rgb, uSandHigh = vC1.rgb, uStone = vC2.rgb, uStoneTop = vC3.rgb, uLife = vC4.rgb, uLifeTop = vC5.rgb;
  float uGrowth = vC0.a, uWetness = vC1.a, uEmbers = vC2.a;
#else
  vec3 uSandLow = uC0, uSandHigh = uC1, uStone = uC2, uStoneTop = uC3, uLife = uC4, uLifeTop = uC5;
  float uGrowth = uK.x, uWetness = uK.y, uEmbers = uK.z;
#endif
  float vUp = vLand.w;
  vec2 p = vLand.xz;
  vec3 N = inverseTransformDirection(normalize(vNormal), viewMatrix);
  float away = distance(cameraPosition, vLand.xyz);
  float near = 1.0 - smoothstep(30.0, 170.0, away);
  vec4 big = texture2D(uNoise, p * 0.0017);
  vec4 mid = texture2D(uNoise, p * 0.0093 + 0.37);
  vec4 fine = texture2D(uNoise, p * 0.071);
  float steep = 1.0 - clamp(vUp, 0.0, 1.0);

  // Sand: broad soft drifts of two colours, and the wind's ripples, which
  // are only slopes: the light draws them.
  float bend = mid.g * 7.0 + big.r * 16.0;
  float w1 = dot(p, vec2(0.92, 0.39)) * 2.5 + bend * 2.2;
  float w2 = dot(p, vec2(0.80, 0.60)) * 0.42 + bend;
  float flat01 = 1.0 - smoothstep(0.03, 0.12, steep);

  // The sand road: packed flat between two crumbly edges, two ruts worn
  // down the middle of it. lane: on it; verge: on it or its edges.
  float lane = 0.0, verge = 0.0, kerb = 0.0, rd = 99.0, pebble = 0.0, chance = 0.0;
  vec3 laneBump = vec3(0.0);
#ifdef ROAD
  if (vC5.a < 24.0) {
    vec2 from = vec2(vC3.a, vC4.a);
    // Near its middle the arrow is exact; between two ways only the
    // distance is.
    rd = mix(length(from), vC5.a, smoothstep(5.0, 9.0, vC5.a));
    vec2 out2 = from / max(0.001, length(from));
    float ragged = rd + (mid.b - 0.5) * 2.6 + (fine.r - 0.5) * 1.5 * near;
    lane = 1.0 - smoothstep(${HALF} - 1.6, ${HALF} - 0.2, ragged);
    verge = 1.0 - smoothstep(${HALF} + 2.0, ${HALF} + 6.0, ragged);
    float u = (ragged - ${HALF} - 0.3) / 1.1;
    kerb = exp(-u * u);
    // Shells and stones lie along it.
    vec2 q = p * 0.6;
    chance = fract(sin(dot(floor(q), vec2(12.9898, 78.233))) * 43758.5453);
    float size = 0.07 + 0.11 * fract(chance * 7.0);
    pebble = step(0.5, chance)
      * (1.0 - smoothstep(size, size + 0.05, length(fract(q) - 0.5 - (vec2(chance, fract(chance * 57.0)) - 0.5) * 0.45)))
      * smoothstep(${HALF} - 0.9, ${HALF} + 0.2, rd) * (1.0 - smoothstep(${HALF} + 2.8, ${HALF} + 4.6, rd));
    float v1 = (rd - 3.3) / 1.15;
    float rut = exp(-v1 * v1) * (0.75 + 0.5 * mid.g);
    laneBump = vec3(out2.x, 0.0, out2.y) * (u * kerb * 0.75 - v1 * rut * 0.4 * near);
    flat01 *= 1.0 - verge;
  }
#endif
  // Finer than a dot, they are gone (or they would crawl).
  float r1 = flat01 * (1.0 - smoothstep(0.35, 1.3, fwidth(w1))) * smoothstep(0.3, 0.62, mid.r + 0.2 * big.g);
  float r2 = flat01 * (1.0 - smoothstep(0.3, 1.2, fwidth(w2)));
  float crest = sin(w1 + 0.7 * sin(w1)) * 0.5 + 0.5;
  vec3 col = mix(uSandLow, uSandHigh, smoothstep(0.28, 0.66, big.r * 0.7 + mid.r * 0.3));
#ifdef ROAD
  if (verge > 0.0) {
    float v1 = (rd - 3.3) / 1.15;
    float rut = exp(-v1 * v1) * (0.75 + 0.5 * mid.g);
    float crown = exp(-rd * rd / 3.0);
    vec3 firm = vRoad.rgb * (0.94 + 0.12 * big.g) * (1.0 - 0.2 * rut + 0.07 * crown);
    col = mix(col, firm, lane);
    // The edge: loose pale crumbs, thrown up and left there.
    vec3 crumb = mix(uSandHigh * 1.1, vec3(1.0), 0.14) * (0.8 + 0.4 * fine.g);
    col = mix(col, crumb, kerb * mix(0.55, smoothstep(0.34, 0.6, fine.g * 0.6 + mid.r * 0.4), near));
    vec3 shell = chance > 0.82 ? vec3(0.96, 0.94, 0.9) : mix(uStone, uStoneTop, fract(chance * 31.0)) * 0.9;
    col = mix(col, shell, pebble * (1.0 - smoothstep(40.0, 110.0, away)));
  }
#endif
  col *= 1.0 + 0.16 * (fine.b - 0.5) * near * (1.0 - 0.5 * lane) + 0.09 * (crest - 0.5) * r1 + 0.05 * sin(w2) * r2;
  gBump = vec3(0.92, 0.0, 0.39) * cos(w1 + 0.7 * sin(w1)) * 0.2 * r1
    + vec3(0.80, 0.0, 0.60) * cos(w2) * 0.07 * r2
    + vec3(fine.r - 0.5, 0.0, fine.g - 0.5) * 0.42 * near * (1.0 - 0.6 * lane)
    + laneBump;

  // Stone where it is steep: beds of it, one upon another, worn into
  // gullies. Drawn on the wall, not from above, so nothing is smeared.
  float rock = smoothstep(0.1, 0.22, steep + (mid.r - 0.5) * 0.14) * (1.0 - 0.9 * lane);
  if (rock > 0.01) {
    float wx = N.x * N.x / max(1e-4, N.x * N.x + N.z * N.z);
    float along = mix(p.x, p.y, wx);
    vec4 wall = mix(texture2D(uNoise, vec2(p.x, vLand.y * 1.5) * 0.03), texture2D(uNoise, vec2(p.y, vLand.y * 1.5) * 0.03), wx);
    vec4 grit = mix(texture2D(uNoise, vec2(p.x, vLand.y) * 0.13), texture2D(uNoise, vec2(p.y, vLand.y) * 0.13), wx);
    float bed = vLand.y * 0.034 + (big.g - 0.5) * 0.35 + (wall.r - 0.5) * 0.05;
    float beds = texture2D(uNoise, vec2(0.21, bed)).r * 0.55 + texture2D(uNoise, vec2(0.63, bed * 3.7)).g * 0.45;
    float gully = texture2D(uNoise, vec2(along * 0.011, vLand.y * 0.0022)).g;
    vec3 stone = mix(uStone, uStoneTop, smoothstep(0.36, 0.62, beds));
    stone *= 0.62 + 0.55 * smoothstep(0.3, 0.6, gully) + 0.3 * (wall.g - 0.5) + 0.35 * (grit.r - 0.5) * near;
    // Dust lies on the ledges.
    stone = mix(stone, uSandHigh * 0.92, smoothstep(0.62, 0.9, vUp + 0.3 * (wall.r - 0.5)) * 0.7);
    col = mix(col, stone, rock);
    float edge = smoothstep(0.36, 0.62, beds);
    vec3 rough = vec3(grit.r - 0.5, (beds - 0.5) * 1.2 + (edge - 0.5) * 0.3, grit.g - 0.5) * 0.8 + vec3(wall.r - 0.5, 0.0, wall.g - 0.5) * 0.7;
    gBump = mix(gBump, rough * (0.35 + 0.65 * near), rock);
  }

  // What grows on it: mats, thick in the middle and gone to dots at the edge.
  float field = texture2D(uNoise, p * 0.0052 + 0.6).r * 0.62 + big.g * 0.25 + mid.g * 0.13;
  float thick = smoothstep(0.545, 0.68, field) * uGrowth * (1.0 - 0.75 * rock) * (1.0 - verge);
  float dotty = texture2D(uNoise, p * 0.19 + 0.3).r * 0.6 + fine.g * 0.4;
  float grow = thick * mix(0.62, smoothstep(0.62 - 0.4 * thick, 0.7 - 0.3 * thick, dotty), near);
  vec3 life = mix(uLife, uLifeTop, smoothstep(0.5, 0.62, texture2D(uNoise, p * 0.0063 + 0.17).g + (fine.g - 0.5) * 0.12) * 0.85);
  col = mix(col, life * (0.72 + 0.55 * dotty), grow * 0.9);
  gBump += vec3(fine.g - 0.5, 0.0, fine.b - 0.5) * grow * near * 1.1;

  // Left wet: damp round about, then a pool that holds the sky.
  float low = 1.0 - smoothstep(4.0, 34.0, vLand.y);
  float lie = big.g * 0.6 + mid.r * 0.4 + 0.006 * (crest - 0.5) * r1 + 0.007 * (fine.r - 0.5);
  float crisp = max(0.0012, fwidth(lie) * 1.2);
  float at = 0.625 - 0.1 * uWetness - 0.04 * low;
  float level = (1.0 - smoothstep(0.004, 0.03, steep)) * step(0.01, uWetness) * (1.0 - verge);
  float damp = smoothstep(at - 0.05, at + 0.01, lie) * level * uWetness;
  float pool = smoothstep(at + 0.008, at + 0.008 + crisp, lie) * level;
  col *= 1.0 - 0.5 * damp;
  col = mix(col, mix(col, vec3(0.05, 0.36, 0.38) * (0.35 + 0.9 * dot(uSandHigh, vec3(0.33))), smoothstep(at, at + 0.13, lie)), pool);
  // A thread of foam round it.
  col = mix(col, vec3(0.92, 0.93, 0.9), pool * (1.0 - smoothstep(0.0, crisp + 0.004, lie - at - 0.008)) * (0.12 + 0.4 * smoothstep(0.4, 0.62, fine.g)));
  gWet = max(0.55 * damp, pool);

  // Ice: clear blue, cracked, swept clean.
  float ice = smoothstep(0.35, 0.65, vIce.x + (mid.r - 0.5) * 0.5);
  if (ice > 0.0) {
    float crack = smoothstep(0.86, 0.97, texture2D(uNoise, p * 0.0085).a) + 0.5 * smoothstep(0.9, 0.98, texture2D(uNoise, p * 0.021 + 0.2).a);
    vec3 sheet = mix(vec3(0.03, 0.2, 0.36), vec3(0.2, 0.56, 0.72), smoothstep(0.3, 0.7, mid.g));
    sheet = mix(sheet, vec3(0.82, 0.93, 0.97), clamp(crack, 0.0, 1.0) * 0.8 + 0.2 * smoothstep(0.55, 0.75, fine.r));
    // Swept and scuffed where the road goes over it.
    sheet = mix(sheet, vec3(0.74, 0.88, 0.94), 0.4 * lane);
    sheet = mix(sheet, vec3(0.95, 0.98, 1.0), kerb * 0.85);
    col = mix(col, sheet, ice);
    gBump *= 1.0 - 0.9 * ice;
    gWet = max(gWet, ice * 0.95);
  }
  gBump *= 1.0 - 0.97 * smoothstep(0.5, 0.9, gWet);
  gBump += vec3(mid.g - 0.5, 0.0, mid.b - 0.5) * 0.05 * pool;

  // Grains that catch the sun.
  if (near > 0.0 && rock < 0.5) {
    vec2 cell = floor(p * 5.0);
    float spot = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
    float lit = fract(spot * 91.0 + dot(normalize(cameraPosition - vLand.xyz), vec3(5.0, 3.0, 7.0)));
    gGlint = step(0.985, spot) * smoothstep(0.86, 1.0, lit) * (1.0 - smoothstep(0.1, 0.45, length(fract(p * 5.0) - 0.5))) * (1.0 - smoothstep(18.0, 75.0, away));
  }

  // Fire down in the cracks.
  float seam = smoothstep(0.8, 0.97, texture2D(uNoise, p * 0.0067 + 0.11).a + 0.1 * (fine.r - 0.5)) * smoothstep(0.5, 0.62, big.r) * (1.0 - verge);
  gGlow = uEmbers * seam * mix(vec3(1.0, 0.12, 0.01), vec3(1.0, 0.62, 0.12), smoothstep(0.9, 1.0, seam)) * (1.5 + 0.5 * sin(uTime * 1.4 + mid.r * 20.0));
  col *= 1.0 - 0.6 * uEmbers * seam;
#ifdef ROAD
  // Pebbles that glow, along both edges: far off, two soft lines.
  if (vRoad.a > 0.01 && verge > 0.0) {
    float band = smoothstep(${HALF} - 0.9, ${HALF} + 0.2, rd) * (1.0 - smoothstep(${HALF} + 2.8, ${HALF} + 4.6, rd));
    vec3 hue = mix(vec3(0.1, 1.0, 0.75), vec3(0.45, 0.6, 1.0), fract(chance * 13.0));
    gGlow += vRoad.a * mix(pebble * 1.9, band * 0.22, smoothstep(50.0, 190.0, away)) * hue;
  }
#endif
  // Lava: a bright crust, moving.
  if (vIce.y > 0.01) {
    float hot = texture2D(uNoise, p * 0.02 + vec2(uTime * 0.012, uTime * 0.007)).a * 0.6 + texture2D(uNoise, p * 0.05 - uTime * 0.01).r * 0.6;
    float k = clamp(vIce.y, 0.0, 1.0);
    col = mix(col, vec3(0.05, 0.01, 0.01), k);
    gGlow += k * mix(vec3(0.7, 0.04, 0.0), vec3(2.6, 1.1, 0.2), smoothstep(0.35, 0.75, hot));
  }

  if (uPing.w > 0.0) {
    float off = distance(p, uPing.xy) - uPing.z;
    gGlow += vec3(0.25, 1.0, 0.9) * uPing.w * (smoothstep(3.0, 0.0, abs(off)) + 0.35 * smoothstep(-34.0, 0.0, off) * step(off, 0.0));
  }

  // Under the sea, and along its edge.
  float under = uLevel - vLand.y;
  if (under > 0.0) {
    float net = texture2D(uNoise, p * 0.016 + vec2(uTime * 0.021, 0.0)).a * texture2D(uNoise, p * 0.021 - vec2(0.0, uTime * 0.017)).a;
    col *= mix(vec3(0.78, 0.95, 0.94), vec3(0.2, 0.52, 0.62), clamp(under / 34.0, 0.0, 1.0));
    gGlow += vec3(0.55, 0.85, 0.75) * net * 0.5 * exp(-under * 0.04) * (1.0 - uEmbers * 0.5);
    gWet = 0.0;
  } else {
    float soak = 1.0 - smoothstep(0.0, 2.4 + 1.6 * mid.r, -under);
    col *= 1.0 - 0.4 * soak;
    gWet = max(gWet, soak * 0.85);
  }
  diffuseColor.rgb = col * (1.0 - vIce.z);
}`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.07, smoothstep(0.0, 1.0, gWet));"
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
normal = normalize(normal + (viewMatrix * vec4(gBump, 0.0)).xyz);`
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += gGlow;"
      )
      .replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
reflectedLight.directSpecular += gGlint * reflectedLight.directDiffuse * 9.0;`
      );
    inAir(s);
  };
  return m;
}
