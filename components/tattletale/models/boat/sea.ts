import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  type IUniform,
} from "three";
import { dice } from "../../craft/detail";
import {
  ball,
  block,
  bare,
  clay,
  Craft,
  curvy,
  felt,
  iron,
  paint,
  paper,
  rod,
} from "../../craft/mesh";
import { egg, melt, sculpt } from "../../craft/sculpt";
import { OVER, SHINE } from "../../craft/stuff";
import { BOAT, CUT } from "./lines";
import type { Kit, Live, Now } from "./live";
import { SEAS, type Sea } from "./skies";

/**
 * The sea, as they do it in a theatre: rows of cut cloth waves, one behind the
 * other, each on its own rail. And the painted sky over it, a lighthouse, gulls
 * and whatever the wind brings. All of it stays level while the boat leans.
 */

const TAU = Math.PI * 2;

const NOISE = /* glsl */ `
float h(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 91.37); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
`;

const SKY_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;

const SKY = /* glsl */ `
varying vec2 vUv;
uniform vec3 uTop, uMid, uLow, uBlush;
uniform vec4 uMoon, uWish;
uniform float uStars, uCloud, uDrift, uFlash, uTwos, uSun;
uniform vec2 uFlashAt;
${NOISE}
float wool(vec2 p){ return n(p) * 0.52 + n(p * 2.2 + 7.0) * 0.27 + n(p * 4.6 + 3.0) * 0.14 + n(p * 11.0) * 0.07; }
void main(){
  vec2 q = vUv * vec2(1.806, 1.0);
  // Brushed on in long strokes, the way a backcloth is.
  float y = vUv.y + (n(vec2(vUv.x * 7.0, vUv.y * 90.0)) - 0.5) * 0.022 + (n(vec2(vUv.x * 26.0, vUv.y * 360.0)) - 0.5) * 0.01;
  vec2 m = (vUv - uMoon.xy) * vec2(1.806, 1.0);
  float r = length(m);
  vec3 c = mix(uLow, uMid, smoothstep(0.385, 0.475, y));
  c = mix(c, uTop, smoothstep(0.445, 0.62, y));
  // Round the sun it is brighter, all along the sea.
  float glow = exp(-max(0.0, length(m * vec2(0.42, 1.0)) - uMoon.z * 0.4) * 11.0);
  c += uLow * glow * 0.62 * uSun * uMoon.w;

  vec2 g = vUv * vec2(190.0, 105.0); vec2 i = floor(g); vec2 f = fract(g) - 0.5;
  float s = h(i);
  vec2 off = vec2(h(i + 3.0) - 0.5, h(i + 7.0) - 0.5) * 0.7;
  float big = h(i + 1.0);
  float star = smoothstep(0.05 + 0.15 * big * big, 0.0, length(f - off));
  star *= 0.72 + 0.28 * sin(uTwos * (1.0 + big * 2.0) + s * 40.0);
  // The milky way, from the mast to the funnel.
  float band = exp(-pow((q.y - 0.60 + (q.x - 0.9) * 0.16 + (n(q * 6.0) - 0.5) * 0.05) * 15.0, 2.0));
  float dust = band * (0.45 + 0.9 * n(q * 17.0) * n(q * 5.0 + 3.0));
  c += star * step(0.91 - band * 0.10, s) * smoothstep(0.43, 0.53, y) * mix(vec3(0.75, 0.86, 1.0), vec3(1.0, 0.86, 0.68), h(i + 5.0)) * 1.25 * uStars;
  c += mix(vec3(0.10, 0.17, 0.30), vec3(0.26, 0.18, 0.32), n(q * 9.0)) * dust * 0.85 * max(0.0, uStars - 0.5) * 2.0;

  // The sun is a disc of silk with a lamp behind it; the moon is paper.
  float disc = smoothstep(uMoon.z, uMoon.z * 0.97, r);
  vec2 o = m / uMoon.z;
  float seas = smoothstep(0.5, 0.68, n(o * 1.7 + 4.2) * 0.72 + n(o * 4.6 + 1.0) * 0.28);
  vec3 moon = mix(vec3(1.0, 0.95, 0.82), vec3(0.76, 0.74, 0.70), seas * 0.7) * (0.93 + n(o * 26.0) * 0.12);
  vec3 sun = mix(vec3(1.9, 0.72, 0.30), vec3(2.3, 1.45, 0.62), smoothstep(-0.9, 0.8, o.y));
  float shine = exp(-max(0.0, r - uMoon.z) * 15.0) * 0.5 + exp(-max(0.0, r - uMoon.z) * 46.0) * 0.5;
  c += mix(vec3(0.34, 0.40, 0.56), uLow * 0.9, uSun) * shine * uMoon.w;
  c = mix(c, mix(moon * 1.05, sun, uSun), disc * (0.35 + 0.65 * uMoon.w));

  if (uWish.x >= 0.0) {
    vec2 way = normalize(vec2(uWish.w, -0.42));
    vec2 d = (vUv - uWish.yz) * vec2(1.806, 1.0) - way * uWish.x * 0.2;
    float along = dot(d, -way);
    float side = abs(dot(d, vec2(way.y, -way.x)));
    float tail = smoothstep(0.085, 0.0, along) * step(0.0, along);
    c += vec3(0.95, 0.95, 0.85) * tail * smoothstep(0.0011 * (1.0 - along * 9.0) + 0.0002, 0.0, side) * sin(uWish.x * 3.1416) * 1.8;
  }

  // Long clouds, lit from below where the sun is.
  float strike = uFlash * exp(-length((vUv - uFlashAt) * vec2(2.2, 2.6)) * 3.4);
  for (int k = 0; k < 2; k += 1) {
    float a = float(k);
    vec2 p = vec2(q.x * (2.3 - a * 0.7) - uDrift * (0.016 + a * 0.02) + a * 4.0, q.y * (15.0 - a * 5.5) + a * 3.0);
    p.x += n(vec2(q.y * 9.0, a)) * 0.7;
    float v = wool(p);
    float cover = uCloud * (1.0 - a * 0.12);
    float thick = smoothstep(0.80 - cover * 0.50, 1.0 - cover * 0.40, v + 0.10 * smoothstep(0.62, 0.45, vUv.y));
    thick *= smoothstep(0.385, 0.43, vUv.y);
    float under = clamp(0.5 + (wool(p + vec2(0.0, 0.34)) - v) * 3.0, 0.0, 1.0);
    float near = exp(-length(m * vec2(0.5, 1.0)) * 3.4);
    vec3 dark = mix(uMid, uTop, 0.45 + a * 0.2) * (0.92 - a * 0.2);
    vec3 lit = mix(dark, uBlush, 0.25 + 0.75 * near);
    vec3 col = mix(dark, lit, under * (0.55 + 0.45 * near)) + vec3(0.62, 0.66, 0.95) * strike * (1.4 - a * 0.6);
    c = mix(c, col, thick * (0.8 + a * 0.08));
  }
  float bx = uFlashAt.x + (n(vec2(vUv.y * 60.0, uFlashAt.x * 91.0)) - 0.5) * 0.018 + (n(vec2(vUv.y * 190.0, 3.0)) - 0.5) * 0.006;
  c += vec3(0.95, 0.9, 0.8) * smoothstep(0.0007, 0.0, abs(vUv.x - bx)) * step(vUv.y, uFlashAt.y + 0.05) * smoothstep(0.55, 1.0, uFlash) * 0.9;
  gl_FragColor = vec4(c, -26.0);
}`;

const WAVE = /* glsl */ `
/** Peaks like a cut paper edge: pointed on top, round below. */
float crest(float a){ float s = abs(sin(a)); return 1.0 - s * (1.35 - 0.35 * s); }
float wave(float x, vec4 row, float go){
  float way = row.w > 0.0 ? 1.0 : -1.0;
  float seed = abs(row.w);
  float k = 1.15 - 0.05 * min(6.0, abs(row.x) * 0.3);
  float a = x * k + seed * 7.0 - way * go * (0.55 + seed * 0.2);
  float slow = 0.72 + 0.28 * sin(x * 0.31 + seed * 11.0 + go * 0.23);
  return (crest(a) * slow + 0.20 * crest(a * 2.37 + seed * 3.0 + go * 0.4)) * row.z;
}`;

const SEA_VERT = /* glsl */ `
attribute vec4 row;
uniform float uGo, uHigh;
varying vec3 vWorld;
varying float vDown, vSlope, vRow, vTop;
varying float vAt;
${WAVE}
/** The boat sits in a hollow: at her ends the near rows climb her sides. */
float hollow(float x, float z){
  float out2 = max(0.0, abs(x - ${((BOAT.bow + BOAT.stern) / 2).toFixed(2)}) - ${((BOAT.stern - BOAT.bow) / 2 - 2.1).toFixed(2)});
  return z > 0.0 ? min(1.15, out2 * out2 * 0.16) * exp(-(z - 1.2) * 0.32) : 0.0;
}
void main(){
  float x = position.x;
  float lift = mix(0.55, 1.0, step(row.x, 0.0)) * uHigh;
  float y = row.y + hollow(x, row.x) + wave(x, row, uGo) * lift;
  float e = 0.06;
  vSlope = (wave(x + e, row, uGo) - wave(x - e, row, uGo)) * lift / (2.0 * e);
  // A rounded lip, and then down and forward into the next trough.
  float t = position.y;
  float down = t * t * position.z;
  vec3 p = vec3(x, y - down, row.x + 0.1 * sin(min(1.0, t * 5.0) * 1.57) + down * 0.22);
  vDown = down;
  vTop = y;
  vRow = row.x;
  vAt = x;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const SEA = /* glsl */ `
precision highp sampler2DArray;
uniform sampler2DArray uDetail;
uniform vec3 uDeepC, uLightC, uGlass, uFoam, uLow, uMid, uHaze, uOutSky, uOutKey;
uniform vec3 uBounce[ROOMS];
uniform vec4 uRooms[ROOMS];
uniform vec4 uMoon;
uniform vec4 uWay;
uniform float uTwos, uSun, uMist, uFlash, uSpark, uGo, uDeep, uHigh, uAcross;
varying vec3 vWorld;
varying float vDown, vSlope, vRow, vTop;
varying float vAt;
${NOISE}
void main(){
  bool isNear = vRow > 0.0;
  // It is cloth: a weave, and threads of another colour in it.
  vec3 d = texture(uDetail, vec3(vec2(vAt, vDown) * 1.5, 3.0)).rgb;
  vec3 wool2 = texture(uDetail, vec3(vec2(vAt * 0.35, vDown * 1.9 + vRow), 0.0)).rgb;
  float far = clamp(-vRow / 24.0, 0.0, 1.0);
  float way = isNear ? 0.62 : mix(0.5, 0.17, sqrt(far));
  float k = clamp(vDown / way, 0.0, 1.0);
  vec3 N = normalize(vec3(-vSlope * 0.8 + (d.r - 0.5) * 0.7, 0.42 + (d.g - 0.5) * 0.7, 0.8));

  vec3 c = mix(uGlass, uLightC, smoothstep(0.0, 0.34, k));
  c = mix(c, uDeepC, smoothstep(0.22, 0.95, k));
  c *= 0.74 + d.b * 0.42;
  // Ripples stitched along it, a little way down.
  float stitch = sin(vDown * 46.0 + sin(vAt * 2.6 + vRow) * 1.6);
  float dash = smoothstep(0.1, 0.5, sin(vAt * 7.0 + floor(vDown * 7.3) * 2.1 + vRow * 3.0));
  c = mix(c, c * 1.3 + uLightC * 0.05, smoothstep(0.72, 0.98, stitch) * dash * (1.0 - k) * (1.0 - far) * 0.8);

  // The last light comes from behind: through the crests, and along the tops.
  float up = 0.5 + 0.5 * N.y;
  vec3 light = uOutSky * (0.55 + up) + uOutKey * (0.35 + 0.9 * max(0.0, dot(N, normalize(vec3(0.45, 0.55, 0.35)))));
  float back = exp(-vDown * 7.0) * (0.35 + 0.65 * smoothstep(-0.5, 0.9, -vSlope * sign(vWorld.x - 16.0)));
  vec3 col = c * light * 1.55;
  col += uGlass * uLow * back * 0.42 * (0.35 + 0.65 * uMoon.w);

  // Lace along the edge.
  float lace = n(vec2(vAt * 9.0, vRow * 3.0)) * 0.5 + n(vec2(vAt * 23.0, vRow)) * 0.3;
  float high2 = smoothstep(-0.1, 0.35, vTop - (isNear ? -1.2 : 0.6)) ;
  float wide = (0.022 + lace * 0.055 * (0.5 + uHigh * 0.7)) * (1.0 - far * 0.55);
  float foam = smoothstep(wide, wide * 0.55, vDown);
  float second = smoothstep(0.012, 0.004, abs(vDown - wide * 1.9 - 0.02 - lace * 0.03)) * smoothstep(0.35, 0.6, n(vec2(vAt * 3.1, vRow * 5.0)));
  foam = max(foam, second * 0.55 * (1.0 - far));
  vec3 white = uFoam * (uOutSky * 1.0 + uOutKey * 1.35) * (0.82 + d.b * 0.3);
  col = mix(col, white * 1.25, foam * (0.72 - far * 0.35));
  col += uFoam * uSpark * (foam * 0.65 + exp(-vDown * 9.0) * 0.16) * (0.5 + 0.5 * n(vec2(vAt * 1.1 - uTwos * 0.35, vRow)));

  // A road of light to the sun, or the moon.
  float sx = (uMoon.x - 0.5) * 112.0 + 9.1;
  float eye = 9.1 + (sx - 9.1) * ((34.0 - vRow) / 60.0);
  float road = exp(-pow((vWorld.x - eye) / (1.1 + (1.0 - far) * 1.7), 2.0)) * (isNear ? 0.35 : 1.0);
  // Each glint is a short stroke lying along the wave, none under another.
  float line = floor(vDown * 15.0 + vRow * 3.0);
  vec2 cell = vec2(vAt * 2.1 + h(vec2(line, vRow * 7.0 + 0.5)) * 9.0, vDown * 15.0 + vRow * 3.0);
  float tw = h(floor(cell) + floor(uTwos * 2.0) * 0.13);
  vec2 dot2 = fract(cell) - 0.5;
  float glit = smoothstep(0.52, 0.9, tw) * smoothstep(0.24, 0.0, dot2.x * dot2.x * 1.3 + dot2.y * dot2.y * 3.2) * 1.3;
  vec3 gold = mix(uOutKey * 1.6 + uLow * 0.5, vec3(1.7, 0.92, 0.42), uSun);
  col += gold * road * uMoon.w * (glit * 0.9 + 0.16 * exp(-vDown * 5.0));

  // In front of her, all her rooms are on the water.
  if (isNear) {
    float off = vWorld.z - 1.2;
    vec3 sum = vec3(0.0);
    for (int i = 0; i < ROOMS; i += 1) {
      vec4 r = uRooms[i];
      if (r.z > 0.5) continue;
      float soft = 0.4 + off * 0.5;
      sum += uBounce[i] * smoothstep(r.x - soft, r.x + soft, vAt) * smoothstep(r.y + soft, r.y - soft, vAt);
    }
    float streak = 0.55 + 0.9 * smoothstep(0.45, 0.8, n(vec2(vAt * 2.3, vDown * 30.0 + vRow * 9.0 + uTwos * 0.6)));
    col += (c * 1.5 + 0.03) * sum * vec3(1.35, 1.0, 0.66) * exp(-off * 0.5) * streak * (0.35 + 0.65 * exp(-vDown * 3.0)) * 1.5;
  }
  // Each row throws a shadow on the one behind it.
  col *= mix(1.0, 0.42, smoothstep(0.35, 1.15, k));
  col += vec3(0.30, 0.33, 0.55) * uFlash * 0.10 * (1.0 - k);
  // And far rows go the colour of the air.
  float deep = max(0.0, -2.0 - vWorld.z);
  vec3 air = mix(uHaze, uLow, 0.3 + 0.3 * uSun) ;
  col = mix(col, air * 0.9, (1.0 - exp(-deep * (0.035 + uMist * 0.07))) * 0.92);
  if (uMist > 0.02) {
    float lie = texture(uDetail, vec3(vWorld.x * 0.014 + uTwos * 0.003, vWorld.y * 0.09 + vRow * 0.07, 4.0)).b;
    col = mix(col, uHaze * 0.85, uMist * smoothstep(0.38, 0.62, lie) * (isNear ? 0.35 : 0.6));
  }
  gl_FragColor = vec4(col, mix(1.0, dot(vWorld, uWay.xyz) + uWay.w, uDeep));
}`;

/** z, how high it lies, how far it runs up and down, and a seed (less than 0:
 * it goes the other way). */
const ROWS: readonly (readonly [number, number, number, number])[] = [
  [-24, 0.62, 0.3, 0.31],
  [-20, 0.62, 0.34, -0.77],
  [-16.5, 0.62, 0.38, 0.13],
  [-13.5, 0.62, 0.42, -0.53],
  [-10.8, 0.62, 0.46, 0.91],
  [-8.4, 0.62, 0.5, -0.27],
  [-6.3, 0.62, 0.52, 0.65],
  [-4.5, 0.6, 0.52, -0.41],
  [-3, 0.56, 0.5, 0.19],
  [1.42, -0.86, 0.5, -0.83],
  [2.3, -1.2, 0.62, 0.37],
  [3.4, -1.62, 0.66, -0.15],
  [4.8, -2.15, 0.7, 0.59],
  [6.5, -2.85, 0.76, -0.97],
  [8.6, -3.8, 0.8, 0.23],
  [11, -5, 0.8, -0.45],
];

function rows(): BufferGeometry {
  const DOWN = [0, 0.07, 0.15, 0.26, 0.42, 0.66, 1];
  const pos: number[] = [];
  const row: number[] = [];
  const index: number[] = [];
  for (const r of ROWS) {
    const half = r[0] < 0 ? 16 + (34 - r[0]) * 0.62 : 20;
    const n = Math.round(half * (r[0] < -12 ? 4.4 : 7));
    const deep = r[0] > -8 ? 2.8 : 1.5;
    const first = pos.length / 3;
    for (let i = 0; i <= n; i += 1)
      DOWN.forEach((t, j) => {
        pos.push(9.1 - half + (i / n) * half * 2, t, deep);
        row.push(...r);
        if (i && j) {
          const o = first + i * DOWN.length + j;
          const u = o - DOWN.length;
          index.push(u - 1, u, o, u - 1, o, o - 1);
        }
      });
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("row", new BufferAttribute(new Float32Array(row), 4));
  g.setIndex(index);
  return g;
}

/** Headlands of felt, and the lighthouse that looks over the captain's roof. */
const LIGHT = [-3.6, 8.15, -18.5] as const;

function farAway(): Craft {
  const c = new Craft();
  const land = (
    color: string,
    z: number,
    lumps: readonly (readonly [number, number, number, number])[],
    box: readonly [number, number, number, number, number, number]
  ) =>
    c.add(
      sculpt(
        melt(1.1, ...lumps.map(([x, y, w, h]) => egg(x, y, 0, w, h, 1.1))),
        box,
        0.34
      ),
      color,
      felt,
      { at: [0, 0, z] }
    );
  land(
    "#6a5a86",
    -19,
    [
      [-12, -0.4, 7, 4.6],
      [-5, -0.8, 4.6, 5.6],
      [-2.4, -1, 3, 5.2],
      [-18, -1, 7, 6.4],
      [-27, -1, 9, 4.4],
    ],
    [-38, -1.4, -1.4, 1.4, 6.2, 1.4]
  );
  land(
    "#57698a",
    -21.5,
    [
      [34, -1, 8, 3.6],
      [43, -1, 9, 5.2],
      [27, -1.2, 5, 2.6],
    ],
    [20, -1.4, -1.4, 54, 4.8, 1.4]
  );
  const t = new Craft();
  const banded = { ...paint, rough: 0.6 };
  const at = (k: number) => 0.62 - k * 0.24;
  for (let i = 0; i < 5; i += 1)
    t.add(
      rod(at(i / 5), at((i + 1) / 5), 0.72, 16),
      i % 2 ? "#c8503e" : "#f2e6d0",
      banded,
      { at: [0, i * 0.72, 0] }
    );
  t.add(rod(0.58, 0.58, 0.08, 16), "#2c2a38", iron, { at: [0, 3.6, 0] });
  t.add(rod(0.3, 0.3, 0.5, 12), "#ffdc8c", paper, {
    at: [0, 3.68, 0],
    glow: 2.4,
  });
  t.add(
    curvy(
      [
        [0.44, 0],
        [0.34, 0.2],
        [0.04, 0.4],
      ],
      8,
      16
    ),
    "#c8503e",
    banded,
    { at: [0, 4.18, 0] }
  );
  t.add(ball(0.08, 8), "#2c2a38", iron, { at: [0, 4.62, 0] });
  // Somebody keeps it, and is still up.
  t.add(block(1.3, 0.7, 0.8, 0.05), "#f2e6d0", clay, { at: [1.1, -0.1, 0.1] });
  t.add(block(1.5, 0.3, 0.95, 0.1), "#8a4a48", clay, { at: [1.1, 0.55, 0.1] });
  t.add(block(0.2, 0.24, 0.05, 0.01), "#ffc46a", paper, {
    at: [0.95, 0.12, 0.51],
    glow: 1.6,
  });
  c.take(t, { at: [LIGHT[0], LIGHT[1] - 3.95, LIGHT[2]] });
  // A little wood on the headland, all leaning one way.
  const roll = dice(6);
  for (let i = 0; i < 9; i += 1)
    c.add(egg3(0.34 + roll() * 0.3), i % 2 ? "#4f5578" : "#5a5a80", felt, {
      at: [-7.2 - i * 1.15 - roll() * 0.6, 4.1 - i * 0.05, -18.9],
    });
  c.add(rod(0.06, 0.05, 1.2, 6), "#3a3448", bare, { at: [-7, 3.8, -18.9] });
  return c;
}
const egg3 = (r: number) => ball(r, 9).scale(0.8, 1.25, 0.8);

/** Two long beams, going slowly round. */
function beam(uniforms: Record<string, IUniform>): Mesh {
  const mat = new ShaderMaterial({
    ...SHINE,
    side: DoubleSide,
    uniforms: { uTurn: { value: 0 }, uBeam: { value: 1 }, ...uniforms },
    vertexShader: /* glsl */ `
varying vec2 vAt;
void main(){ vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
uniform float uTurn, uBeam, uMist;
varying vec2 vAt;
${NOISE}
void main(){
  float all = 0.0;
  for (int i = 0; i < 2; i += 1) {
    float a = uTurn + float(i) * 3.14159;
    // Seen from the side it is long and thin; coming at you, short and wide.
    float along = cos(a), to = sin(a);
    float x = vAt.x * sign(along);
    float reach = 34.0 * abs(along) + 0.8;
    float wide = 0.16 + x * (0.035 + 0.30 * max(0.0, to) * (1.0 - abs(along))) ;
    float in2 = step(0.0, x) * exp(-pow(vAt.y / max(0.05, wide), 2.0)) * exp(-x / reach * 2.2);
    all += in2 * (0.35 + 0.65 * max(0.0, to * 0.5 + 0.5));
  }
  float r = length(vAt);
  float facing = pow(max(0.0, abs(sin(uTurn))), 30.0);
  all += exp(-r * 1.5) * (0.5 + 1.3 * facing);
  all *= 0.85 + 0.3 * n(vAt * vec2(0.5, 2.0));
  gl_FragColor = vec4(vec3(1.0, 0.86, 0.56) * all * uBeam * (0.5 + uMist * 0.35), 1.0);
}`,
  });
  const m = new Mesh(new PlaneGeometry(76, 9), mat);
  m.position.set(LIGHT[0], LIGHT[1], LIGHT[2] + 0.9);
  m.renderOrder = 11;
  m.frustumCulled = false;
  return m;
}

/** Gulls of folded felt: one draw, each on a round of its own. */
const GULLS = 7;
function gulls(air: Kit["air"]): Mesh {
  const pos: number[] = [];
  const who: number[] = [];
  const index: number[] = [];
  const shape: [number, number, number][] = [
    // along the wing, along the body, up
    [0, 0.17, 0.0],
    [0, -0.16, 0.0],
    [0.3, 0.11, 0.0],
    [0.3, -0.06, 0.0],
    [0.68, 0.0, 0.0],
    [0.64, -0.08, 0.0],
  ];
  for (let i = 0; i < GULLS; i += 1)
    for (const s of [-1, 1]) {
      const o = pos.length / 3;
      for (const [a, b, c] of shape) {
        pos.push(a * s, b, c);
        who.push(i, a);
      }
      index.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
      index.push(o + 2, o + 3, o + 4, o + 4, o + 3, o + 5);
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("who", new BufferAttribute(new Float32Array(who), 2));
  g.setIndex(index);
  const mat = new ShaderMaterial({
    side: DoubleSide,
    vertexShader: /* glsl */ `
attribute vec2 who;
uniform float uTwos, uWind;
varying float vTip; varying float vZ; uniform vec4 uWay;
void main(){
  float i = who.x;
  float seed = fract(i * 0.618 + 0.13);
  float t = uTwos * (0.10 + seed * 0.05) * (i < 3.5 ? 1.0 : -1.0) + seed * 30.0;
  // Long lazy rounds, over the funnel and out to sea.
  vec3 at = vec3(9.1 + cos(t) * (9.0 + seed * 9.0), 9.0 + seed * 3.4 + sin(t * 1.7) * 0.9, -8.0 - seed * 8.0 + sin(t) * 5.0);
  vec2 way = normalize(vec2(-sin(t), cos(t) * 0.5));
  // A few beats, then a glide.
  float beat = smoothstep(0.2, 0.8, sin(uTwos * 0.7 + seed * 20.0));
  float flap = sin(uTwos * (7.0 + seed * 2.0)) * beat * 0.75 + 0.22 - uWind * 0.1;
  float w = who.y;
  float up = w < 0.35 ? w * flap : 0.3 * flap + (w - 0.3) * (flap * 1.5 - 0.35);
  vec3 p = at;
  float side = position.x;
  p.x += way.x * position.y * 1.15 + way.y * side * 0.5 + side * 0.42;
  p.y += up + position.y * 0.1;
  p.z += way.y * position.y - way.x * side;
  vTip = smoothstep(0.45, 0.66, w);
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vZ = dot(wp.xyz, uWay.xyz) + uWay.w;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`,
    fragmentShader: /* glsl */ `
uniform vec3 uOutSky, uOutKey, uHaze; uniform float uDeep;
varying float vTip; varying float vZ;
void main(){
  vec3 c = mix(vec3(1.0, 0.97, 0.9), vec3(0.16, 0.16, 0.22), vTip);
  c *= (gl_FrontFacing ? 1.1 : 0.72) * (uOutSky * 1.1 + uOutKey * 1.25);
  gl_FragColor = vec4(mix(c, uHaze, 0.22), mix(1.0, vZ, uDeep));
}`,
  });
  Object.assign(mat.uniforms, air);
  const m = new Mesh(g, mat);
  m.frustumCulled = false;
  return m;
}

/** Rain behind her and before her, and spray off the bow: never indoors. */
function wet(many: number, kit: Kit, own: Record<string, IUniform>): Points {
  const roll = dice(17);
  const a = new Float32Array(many * 3);
  const b = new Float32Array(many * 4);
  for (let i = 0; i < many; i += 1) {
    const isSpray = i % 4 === 0;
    a[i * 3] = roll() * 54;
    a[i * 3 + 1] = roll() * 22;
    a[i * 3 + 2] = isSpray
      ? (i % 8 ? -2.6 : 1.5) + roll() * 0.6
      : i % 3
        ? -12 + roll() * 9.4
        : 2 + roll() * 7;
    b.set(
      [roll(), 0.6 + roll() * 0.8, (i + 0.5) / many, isSpray ? 1 : 0],
      i * 4
    );
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(a, 3));
  g.setAttribute("way", new BufferAttribute(b, 4));
  const mat = new ShaderMaterial({
    ...OVER,
    vertexShader: /* glsl */ `
attribute vec4 way;
uniform float uDown, uAcross, uScale, uTwos, uWind, uRain, uSpray;
varying float vA, vIs;
void main(){
  vec3 p = position;
  float is = 0.0;
  vIs = way.w;
  if (way.w > 0.5) {
    // Thrown up where she meets a wave, at either end of her.
    float t = fract(uTwos * (0.34 + way.x * 0.2) + way.x * 7.0);
    float bow = way.y > 0.84 ? 1.0 : -1.0;
    float from = bow > 0.0 ? ${(BOAT.bow + 0.35).toFixed(2)} : ${(BOAT.stern - 0.2).toFixed(2)};
    p.x = from - bow * (t * (0.7 + way.x * 1.5)) + uWind * t * t * 1.6;
    p.y = 0.75 + (way.y - 0.6) * 3.4 * uWind * (t * 2.4 - t * t * 2.5);
    is = uSpray * (1.0 - t) * smoothstep(0.0, 0.08, t) * (0.5 + 0.5 * sin(uTwos * 1.3 + bow));
  } else {
    p.y = mod(p.y - uDown * 9.0 * way.y, 22.0) - 6.0;
    p.x = mod(p.x + uAcross * 1.2 + p.y * 0.12 * uWind, 54.0) - 18.0;
    vec2 at = mix(cameraPosition.xy, p.xy, (1.2 - cameraPosition.z) / (p.z - cameraPosition.z));
    bool isHers = at.x > ${(BOAT.bow - 0.1).toFixed(2)} && at.x < ${(BOAT.stern + 0.1).toFixed(2)} && at.y > -0.4 && at.y < 8.9;
    is = p.z > 0.0 && isHers ? 0.0 : uRain * step(way.z, uRain) * 0.5;
  }
  vec4 v = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * v;
  vA = is;
  gl_PointSize = is < 0.02 ? 0.0 : (way.w > 0.5 ? 0.05 + way.x * 0.06 : 0.34) * uScale * 2.99 / -v.z;
}`,
    fragmentShader: /* glsl */ `
uniform vec3 uFoam, uOutKey, uOutSky; uniform float uWind;
varying float vA, vIs;
void main(){
  vec2 q = gl_PointCoord - 0.5;
  float a;
  if (vIs > 0.5) a = smoothstep(0.5, 0.2, length(q));
  else a = smoothstep(0.035, 0.0, abs(q.x + q.y * 0.13 * uWind)) * smoothstep(0.5, 0.1, abs(q.y)) * 0.75;
  gl_FragColor = vec4(uFoam * (uOutSky + uOutKey * 1.6) * 1.2, a * vA);
}`,
  });
  Object.assign(mat.uniforms, kit.air, own, { uScale: kit.scale });
  const p = new Points(g, mat);
  p.frustumCulled = false;
  p.renderOrder = 12;
  return p;
}

const HUES = ["deep", "light", "glass", "foam", "blush"] as const;
const LEVELS = ["high", "sun", "spray", "rain", "spark", "beam"] as const;

/** A sea of smoke and little lamps besides, from `hull.ts`. */
export function buildSea(kit: Kit): Live & { own: Record<string, IUniform> } {
  const seaOf = (n: number): Sea =>
    SEAS[Math.max(0, Math.min(SEAS.length - 1, Math.round(n) - 1))];
  const first = seaOf(1);
  const hues = Object.fromEntries(
    HUES.map((k) => [k, new Color(first[k])])
  ) as Record<(typeof HUES)[number], Color>;
  const is = Object.fromEntries(LEVELS.map((k) => [k, first[k]])) as Record<
    (typeof LEVELS)[number],
    number
  >;
  const own: Record<string, IUniform> = {
    uDeepC: { value: hues.deep },
    uLightC: { value: hues.light },
    uGlass: { value: hues.glass },
    uFoam: { value: hues.foam },
    uBlush: { value: hues.blush },
    uHigh: { value: is.high },
    uSun: { value: is.sun },
    uSpray: { value: 0 },
    uRain: { value: 0 },
    uSpark: { value: 0 },
    uGo: { value: 0 },
  };
  const group = new Group();

  const sky = new ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY,
    depthWrite: false,
  });
  Object.assign(sky.uniforms, kit.air, own);
  const back = new Mesh(new PlaneGeometry(124, 70), sky);
  // The same middle and the same scale as Gran's, so a moon is where it says.
  back.geometry.getAttribute("uv").array.forEach((v, i, all) => {
    (all as Float32Array)[i] =
      i % 2 ? 0.5 + (v - 0.5) * (70 / 62) : 0.5 + (v - 0.5) * (124 / 112);
  });
  back.position.set(9.1, 9, -26);
  back.renderOrder = 10;

  const rooms = (kit.set.uRooms.value as unknown[]).length;
  const water = new ShaderMaterial({
    vertexShader: SEA_VERT,
    fragmentShader: `#define ROOMS ${rooms}\n${SEA}`,
    side: DoubleSide,
  });
  Object.assign(water.uniforms, kit.air, kit.set, own);
  const sea = new Mesh(rows(), water);
  sea.frustumCulled = false;
  const light = beam({ uMist: kit.air.uMist as IUniform });
  const rain = wet(1200, kit, own);
  const flock = gulls({
    ...kit.air,
    uDeep: kit.set.uDeep,
    uWay: kit.set.uWay,
  });
  const land = kit.piece(farAway(), "set");
  land.castShadow = false;
  group.add(back, land, sea, light, flock, rain);
  group.position.set(9.1, CUT.water, 0);
  for (const o of group.children) {
    o.position.x -= 9.1;
    o.position.y -= CUT.water;
  }

  const hue = new Color();
  let beamOn = first.beam;
  let isPlain = false;
  return {
    group,
    own,
    swung: () => 0,
    goPlain: () => {
      rain.geometry.setDrawRange(0, 400);
      isPlain = true;
    },
    step(now: Now) {
      const to = seaOf(now.night);
      const k = now.isNow ? 1 : 1 - Math.exp(-now.dt * 1.9);
      for (const h of HUES) hues[h].lerp(hue.set(to[h]), k);
      for (const l of LEVELS) is[l] += (to[l] - is[l]) * k;
      const calm = now.isCalm ? 0.35 : 1;
      own.uHigh.value = is.high * (now.isCalm ? 0.6 : 1);
      own.uSun.value = is.sun;
      own.uSpray.value = now.isCalm ? 0 : is.spray;
      own.uRain.value = is.rain * (now.isCalm ? 0.4 : 1);
      own.uSpark.value = is.spark;
      rain.visible = is.rain + is.spray > 0.02;
      // Gulls go home when it rains.
      flock.visible = !isPlain && is.rain < 0.4;
      // The rails go round on twos, as everything here does.
      own.uGo.value += now.dt * (0.8 + is.high * 0.5) * calm;
      beamOn += (is.beam - beamOn) * k;
      const { uTurn, uBeam } = (light.material as ShaderMaterial).uniforms;
      uTurn.value = (now.time * 0.34 * calm) % TAU;
      uBeam.value = beamOn;
      group.rotation.z = now.lean;
      group.position.y =
        CUT.water + Math.sin(now.time * 0.62) * 0.07 * is.high * calm;
    },
  };
}
