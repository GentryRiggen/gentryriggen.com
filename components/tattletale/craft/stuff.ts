import {
  BackSide,
  Color,
  DataArrayTexture,
  DoubleSide,
  FrontSide,
  LinearFilter,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
  Vector4,
  type IUniform,
} from "three";
import type { House } from "@/lib/tattletale/types";
import { BACK, FRONT, STOREY, TALL } from "../engine/layout";
import { detailTexture } from "./detail";

/**
 * The one material everything is made of. It reads what each bit is (felt,
 * wood, brass...) from the mesh, and lights it with the lamps of the room it
 * is in: walls keep light in, as walls do, and corners are dark.
 */

export const LAMPS = 3;

const COMMON = /* glsl */ `
#define ROOMS ROOM_COUNT
#define LAMPS ${LAMPS}
`;

const VERT = /* glsl */ `
attribute vec4 stuff;
attribute vec3 print;
varying vec3 vWorld;
varying vec3 vOwn;
varying vec3 vOwnNormal;
varying vec3 vNormalW;
varying vec3 vTint;
varying vec4 vStuff;
varying vec3 vPrint;
#ifdef SHELL
uniform float uShell;
uniform float uFuzz;
#endif
#include <common>
#include <shadowmap_pars_vertex>
void main() {
  vTint = color;
  vStuff = stuff;
  vPrint = print;
  vOwn = position;
  vOwnNormal = normal;
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #ifdef SHELL
  // Only felt and wool have a nap.
  float nap = stuff.x < 0.5 || abs(stuff.x - 2.0) < 0.5 ? 1.0 : 0.0;
  transformed += normal * uShell * uFuzz * nap;
  transformed.y -= uShell * uShell * uFuzz * 0.35 * nap;
  if (nap < 0.5) transformed = vec3(0.0);
  #endif
  #include <project_vertex>
  vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);
  vWorld = worldPosition.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  #include <shadowmap_vertex>
}`;

const FRAG = /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray uDetail;
uniform sampler2DArray uPrints;
uniform vec4 uRooms[ROOMS];
uniform vec4 uLampAt[ROOMS * LAMPS];
uniform vec3 uLampColor[ROOMS * LAMPS];
uniform vec3 uBounce[ROOMS];
uniform vec3 uKeyDir;
uniform vec3 uKeyColor;
uniform vec3 uSky;
uniform vec3 uMix;
uniform float uMixAmount;
uniform float uGlowUp;
uniform float uLift;
uniform float uOutline;
uniform float uSee;
varying vec3 vWorld;
varying vec3 vOwn;
varying vec3 vOwnNormal;
varying vec3 vNormalW;
varying vec3 vTint;
varying vec4 vStuff;
varying vec3 vPrint;
#ifdef SHELL
uniform float uShell;
#endif
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>

float scaleOf(float s) {
  if (s < 0.5) return 1.9;
  if (s < 1.5) return 0.8;
  if (s < 2.5) return 2.1;
  if (s < 3.5) return 2.6;
  if (s < 4.5) return 1.5;
  return 1.1;
}

/** What a shiny thing sees round it: warm room, dark corners, a bright pane. */
vec3 around(vec3 r, float rough, vec3 warm) {
  float up = r.y * 0.5 + 0.5;
  vec3 c = mix(warm * 0.18, warm * 0.75, smoothstep(0.1, 0.95, up));
  float pane = smoothstep(0.35 + rough * 0.5, 0.6, r.x * -0.6 + r.y * 0.7) * smoothstep(-0.2, 0.5, r.z);
  return c + (uKeyColor * 0.55 + warm * 0.5) * pane * (1.0 - rough * 0.7);
}

void main() {
  // Every other dot: see-through, with nothing to sort.
  if (uSee > 0.5 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) < 1.0) discard;
  vec3 N = normalize(vNormalW);
  #ifdef DOUBLE_SIDED
  if (!gl_FrontFacing) N = -N;
  #endif
  float is = floor(vStuff.x + 0.5);
  float rough = vStuff.y;
  float metal = vStuff.z;
  float glow = vStuff.w;

  // The grain follows whichever way the piece mostly faces.
  vec3 a = abs(vOwnNormal);
  vec2 uv;
  vec3 tx, ty;
  if (a.z >= a.x && a.z >= a.y) { uv = vOwn.xy; tx = vec3(1.0, 0.0, 0.0); ty = vec3(0.0, 1.0, 0.0); }
  else if (a.x >= a.y) { uv = vOwn.zy; tx = vec3(0.0, 0.0, 1.0); ty = vec3(0.0, 1.0, 0.0); }
  else { uv = vOwn.xz; tx = vec3(1.0, 0.0, 0.0); ty = vec3(0.0, 0.0, 1.0); }
  // Planks and posts: the grain runs the long way.
  if (is > 0.5 && is < 1.5 && vPrint.z > -1.5 && vPrint.z < -0.5 && vPrint.y > 1.5) uv = uv.yx;
  vec3 d = texture(uDetail, vec3(uv * scaleOf(is), is)).rgb;
  #ifdef SHELL
  float hair = texture(uDetail, vec3(uv * 3.1, 0.0)).b;
  if (hair < 0.28 + uShell * 0.62) discard;
  #endif
  vec2 slope = (d.rg - 0.5) * (is < 0.5 ? 1.5 : 1.15);
  N = normalize(N + (tx * slope.x + ty * slope.y) * (1.0 - glow));

  vec3 albedo = vTint;
  if (vPrint.z > -0.5) {
    vec4 p = texture(uPrints, vec3(vPrint.xy, floor(vPrint.z + 0.5)));
    albedo *= p.rgb;
  }
  albedo *= is < 1.5 ? 0.66 + d.b * 0.55 : 0.72 + d.b * 0.42;
  albedo = mix(albedo, uMix, uMixAmount);

  // Which room is this in? A wall belongs to the side it faces.
  vec3 here = vWorld + N * 0.06;
  float level = clamp(floor((here.y + 0.05) / ${STOREY.toFixed(3)}), 0.0, 2.0);
  int room = -1;
  for (int i = 0; i < ROOMS; i += 1) {
    vec4 r = uRooms[i];
    if (r.z == level && here.x > r.x && here.x < r.y) room = i;
  }
  float y = here.y - level * ${STOREY.toFixed(3)};
  bool isOut = vWorld.y < -0.02 || (room >= 0 && (vWorld.z > ${(FRONT + 0.02).toFixed(3)} || y > ${(TALL + 0.9).toFixed(3)}));

  vec3 V = normalize(cameraPosition - vWorld);
  float nv = max(dot(N, V), 0.0);
  vec3 f0 = mix(vec3(0.045), albedo, metal);
  float al = max(rough * rough, 0.02);
  vec3 light = vec3(0.0);
  vec3 shine = vec3(0.0);
  vec3 warm = uSky * 0.6;
  float soft = is < 0.5 || (is > 1.5 && is < 2.5) ? 0.38 : 0.12;

  if (room >= 0 && !isOut) {
    vec4 r = uRooms[room];
    // Corners, skirting and the dark under the ceiling.
    vec3 w = 1.0 - abs(N);
    float dx = min(here.x - r.x, r.y - here.x);
    float ao = mix(1.0, mix(0.52, 1.0, smoothstep(0.0, 0.55, dx)), w.x);
    ao *= mix(1.0, mix(0.5, 1.0, smoothstep(0.0, 0.42, y)), w.y);
    ao *= mix(1.0, mix(0.55, 1.0, smoothstep(0.0, 0.5, ${TALL.toFixed(2)} + r.w - y)), w.y);
    ao *= mix(1.0, mix(0.6, 1.0, smoothstep(0.0, 0.6, here.z - ${BACK.toFixed(2)})), w.z);
    vec3 bounce = uBounce[room];
    light += bounce * ao * (0.75 + 0.25 * N.y * -1.0 + 0.25 * N.z);
    warm = bounce;
    for (int j = 0; j < LAMPS; j += 1) {
      int k = room * LAMPS + j;
      vec3 c = uLampColor[k];
      if (c.r + c.g + c.b < 0.001) continue;
      vec3 to = uLampAt[k].xyz - vWorld;
      float far2 = dot(to, to);
      vec3 L = to * inversesqrt(far2);
      float fall = 1.0 / (0.32 + far2 * uLampAt[k].w);
      float nl = clamp((dot(N, L) + soft) / (1.0 + soft), 0.0, 1.0);
      light += c * fall * nl * mix(1.0, ao, 0.65);
      warm += c * fall * 0.35;
      vec3 H = normalize(L + V);
      float nh = max(dot(N, H), 0.0);
      float dd = nh * nh * (al * al - 1.0) + 1.0;
      shine += c * fall * nl * min(6.0, al * al / (3.1416 * dd * dd)) * 0.3;
    }
  } else light += uSky * (0.55 + 0.45 * N.y);

  // The key light of the set: cool, from the front, and it throws shadows.
  float lit = getShadowMask() * (isOut || room < 0 ? 1.0 : 0.3 + 0.7 * smoothstep(-1.3, 0.3, vWorld.z));
  float nl = clamp((dot(N, uKeyDir) + soft * 0.5) / (1.0 + soft * 0.5), 0.0, 1.0);
  light += uKeyColor * nl * lit;
  vec3 H = normalize(uKeyDir + V);
  float nh = max(dot(N, H), 0.0);
  float dd = nh * nh * (al * al - 1.0) + 1.0;
  shine += uKeyColor * nl * lit * min(6.0, al * al / (3.1416 * dd * dd)) * 0.28;

  float fres = pow(1.0 - nv, 5.0);
  vec3 env = around(reflect(-V, N), rough, warm);
  vec3 spec = f0 + (1.0 - f0) * fres * (1.0 - rough);
  vec3 c = albedo * light * (1.0 - metal) + shine * (metal > 0.5 ? f0 * 3.0 : vec3(1.0)) * (1.0 - step(0.95, rough)) + env * spec * (1.0 - step(0.9, rough));
  // Light caught in the nap at the edges of felt and wool.
  if (is < 0.5 || (is > 1.5 && is < 2.5))
    c += albedo * (light + warm * 0.4) * pow(1.0 - nv, 2.2) * 0.75;
  #ifdef SHELL
  c *= 0.9 + uShell * 0.35;
  #endif
  c += vTint * glow * uGlowUp;
  c += uLift * (albedo * 0.5 + 0.06);
  c += uMix * uOutline * (pow(1.0 - nv, 1.6) + 0.07);
  gl_FragColor = vec4(c, 1.0);
}`;

export interface LampLight {
  x: number;
  y: number;
  z: number;
  color: string;
  power: number;
  /** How quickly it falls off. */
  fall: number;
}

export interface Set3 {
  /** The uniforms every piece of stuff shares. */
  uniforms: Record<string, IUniform>;
  rooms: number;
}

/** What is the same for everything in a house: its rooms and its lamps. */
export function makeSet(house: House, prints: DataArrayTexture): Set3 {
  const n = house.rooms.length;
  return {
    rooms: n,
    uniforms: {
      uDetail: { value: detailTexture() },
      uPrints: { value: prints },
      uRooms: {
        value: house.rooms.map((r) => new Vector4(r.x0, r.x1, r.f, 0)),
      },
      uLampAt: {
        value: Array.from({ length: n * LAMPS }, () => new Vector4(0, 0, 0, 1)),
      },
      uLampColor: {
        value: Array.from({ length: n * LAMPS }, () => new Color(0, 0, 0)),
      },
      uBounce: { value: house.rooms.map(() => new Color(0.02, 0.02, 0.03)) },
      uKeyDir: { value: new Vector3(-0.42, 0.62, 0.66).normalize() },
      uKeyColor: { value: new Color("#b4c3e2").multiplyScalar(0.62) },
      uSky: { value: new Color("#46607f").multiplyScalar(0.42) },
    },
  };
}

export interface Ways {
  isDouble?: boolean;
  /** 0 to 1: how far out this layer of fluff is. */
  shell?: number;
  fuzz?: number;
}

/** A material for one thing: its own tint and glow, and the set's light. */
export function stuffOf(set: Set3, ways: Ways = {}): ShaderMaterial {
  const mat = new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: COMMON.replace("ROOM_COUNT", String(set.rooms)) + FRAG,
    uniforms: UniformsUtils.merge([
      UniformsLib.lights,
      {
        uMix: { value: new Color("#ffcf70") },
        uMixAmount: { value: 0 },
        uLift: { value: 0 },
        uOutline: { value: 0 },
        uSee: { value: 0 },
        /** A lamp of its own: on, or off. */
        uGlowUp: { value: 1 },
        uShell: { value: ways.shell ?? 0 },
        uFuzz: { value: ways.fuzz ?? 0.03 },
      },
    ]),
    lights: true,
    vertexColors: true,
    side: ways.isDouble ? DoubleSide : FrontSide,
    defines: ways.shell === undefined ? {} : { SHELL: "" },
  });
  Object.assign(mat.uniforms, set.uniforms);
  return mat;
}

/**
 * A line of light round something: its own shape again, a hair bigger and
 * inside out, so that only the edge of it shows.
 */
export function edgeOf(color: Color): ShaderMaterial {
  return new ShaderMaterial({
    side: BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: color },
      uWide: { value: 0.03 },
      uPower: { value: 0 },
    },
    // Set back a little, so that it never shows through the thing itself.
    vertexShader: `uniform float uWide; void main(){ vec4 at = modelViewMatrix * vec4(position + normalize(normal) * uWide, 1.0); gl_Position = projectionMatrix * at; vec4 back = projectionMatrix * vec4(at.xy, at.z - 0.3, 1.0); gl_Position.z = back.z / back.w * gl_Position.w; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uPower; void main(){ gl_FragColor = vec4(uColor * 1.15, uPower); }`,
  });
}

/** Drawings on canvases, as one texture with a layer each. */
export function printTexture(
  pages: readonly HTMLCanvasElement[]
): DataArrayTexture {
  const n = pages[0].width;
  const data = new Uint8Array(n * n * 4 * pages.length);
  pages.forEach((page, i) => {
    data.set(
      page.getContext("2d")!.getImageData(0, 0, n, n).data,
      i * n * n * 4
    );
  });
  const t = new DataArrayTexture(data, n, n, pages.length);
  t.colorSpace = "srgb";
  t.wrapS = 1000;
  t.wrapT = 1000;
  t.magFilter = LinearFilter;
  t.minFilter = 1008;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
