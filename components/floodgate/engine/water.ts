import {
  AddEquation,
  CustomBlending,
  DoubleSide,
  Group,
  InstancedBufferGeometry,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  ShaderMaterial,
  Vector4,
  type BufferGeometry,
} from "three";
import type { Sea } from "@/lib/floodgate/types";
import { FIELD, LIGHT, TAIL, type Shared } from "./glsl";
import { edgeGeometry, type Grid } from "./ground";

/**
 * The water: its top, its face where the block is cut, and the falls over the
 * open edges. All of it lays light over the ground (which has already been
 * dimmed by the water above it), so what is under the water shows through.
 */

/** Shallower than this is only wet ground. */
const THIN = "0.018";

const LEVEL = /* glsl */ `
uniform vec4 uSea;
uniform float uSeaLevel;
/** Cells from one corner of the grid to the next. */
uniform int uApart;
/** Where the sea itself is cut it stands like glass; a river pours. */
bool isSeaAt(ivec2 c, int side) {
  return uSea[side] > 0.5 || texelFetch(tFirst, c, 0).x < uSeaLevel - 0.15;
}
/** How far the water has sunk already, near an edge it pours over. */
float lipOf(ivec2 c, float deep) {
  ivec4 d = ivec4(c.y, CELLS - 1 - c.y, c.x, CELLS - 1 - c.x);
  float drop = 0.0;
  for (int side = 0; side < 4; side += 1) {
    if (d[side] > 7 || isSeaAt(c, side)) continue;
    float k = 1.0 - float(d[side]) / 8.0;
    drop = max(drop, k * k * k);
  }
  return drop * deep * 0.55;
}
/** The water's top at a corner. Where it is dry it goes on level into the
    bank, so the shore is where the two meet and not along the cells. */
float levelOf(ivec2 c, out vec2 lean) {
  vec4 h = cellH(c);
  float base = h.x + h.z;
  float mine = base + h.y;
  float sum = 0.0;
  float n = 0.0;
  vec4 side;
  for (int i = 0; i < 8; i += 1) {
    ivec2 o = i < 4 ? ivec2((i & 1) * 2 - 1, (i >> 1) * 2 - 1) : i < 6 ? ivec2(i * 2 - 9, 0) : ivec2(0, i * 2 - 13);
    vec4 q = cellH(c + o * uApart);
    float l = q.x + q.y + q.z;
    if (q.y > ${THIN}) { sum += l; n += 1.0; }
    if (i >= 4) side[i - 4] = q.y > ${THIN} ? l : mine;
  }
  lean = vec2(side.x - side.y, side.z - side.w) / float(uApart);
  if (h.y > ${THIN}) {
    // Small steps from cell to cell are smoothed out.
    float y = n > 5.0 ? mix(mine, sum / n, clamp(1.0 - 2.5 * abs(sum / n - mine), 0.0, 0.6)) : mine;
    return y - lipOf(c, h.y);
  }
  lean = vec2(0.0);
  if (n < 1.0) return base - 0.7;
  // A thin skin up a gentle bank: where it ends is drawn, not modelled.
  return sum / n > base - 0.45 ? base + 0.05 : sum / n;
}
`;

const TOP_VERT = /* glsl */ `${FIELD}${LEVEL}
uniform sampler2D tRip;
uniform sampler2D tFoam;
varying vec3 vP;
varying vec3 vN;
varying float vDeep;
varying float vHeave;
varying float vCrest;
void main() {
  ivec2 c = ivec2(position.xz);
  vec4 h = cellH(c);
  vec2 lean;
  float y = levelOf(c, lean);
  vec2 p = cornerOf(c);
  // Hard water stands up in waves; a flood's are as high as a door.
  vec2 v = flowOf(c);
  float s = length(v);
  float wild = smoothstep(0.03, 0.4, texture2D(tFoam, onMap(p)).g) * smoothstep(2.0, 8.0, s);
  vHeave = (0.035 * smoothstep(1.5, 8.0, s) + 0.46 * wild) * clamp(h.y * 1.7, 0.0, 1.0);
  vCrest = 0.0;
  if (vHeave > 0.002) {
    float t1 = fract(uTime * 0.7);
    float t2 = fract(uTime * 0.7 + 0.5);
    float a = texture2D(tRip, (p - v * (t1 - 0.5) * 0.6) * 0.045).b;
    float b = texture2D(tRip, (p - v * (t2 - 0.5) * 0.6) * 0.045 + 0.37).b;
    vCrest = mix(a, b, abs(t1 * 2.0 - 1.0));
    y += (vCrest - 0.45) * 2.0 * vHeave;
  }
  vP = vec3(p.x, y, p.y);
  vDeep = y - h.x - h.z;
  vN = normalize(vec3(lean.x, 1.0, lean.y));
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;

const BODY = /* glsl */ `
/** The water's own colour in this light: what it scatters back. */
vec3 bodyOf(float depth, float murk, float sun) {
  vec3 c = mix(uShallow * vec3(0.5, 1.08, 1.06), uDeep * vec3(0.7, 1.25, 1.2), 1.0 - exp(-depth * 0.7 - depth * depth * 0.25));
  c = mix(c, murkColor() * vec3(1.5, 1.2, 0.95), murk);
  // Sun in the water warms it.
  return c * (uSunC * 0.34 * (0.25 + 0.75 * sun) + uSkyA * 0.62);
}
vec3 foamLight(vec3 n, float sun) {
  return vec3(0.9, 0.93, 0.93) * (uSunC * (0.18 + 0.28 * max(0.0, dot(n, uSun))) * (0.3 + 0.7 * sun) + uSkyA * 0.72);
}
`;

const TOP_FRAG = /* glsl */ `${FIELD}${LIGHT}${BODY}
uniform float uSeaLevel;
uniform float uEvery;
varying vec3 vP;
varying vec3 vN;
varying float vDeep;
varying float vHeave;
varying float vCrest;

void main() {
  vec2 p = vP.xz;
  // White water, mud, the threads of the current, and how near the shore is.
  vec4 run = texture2D(tFoam, onMap(p));
  vec4 grain = texture2D(tNoise, p * 0.21);
  float rim = smoothstep(0.0, 0.04, vDeep) * smoothstep(0.42, 0.56, run.a + (grain.g - 0.5) * 0.14);
  if (rim < 0.01) discard;
  float far = distance(cameraPosition, vP);
  float wide = smoothstep(60.0, 170.0, far);
  vec2 v = flowAt(p);
  float s = length(v);
  float depth = max(0.0, vDeep);
  float murk = murkAt(p, texture2D(tM, onMap(p)).a);

  // Ripples go with the current: two pictures, each let go and begun again
  // before it is pulled out of shape.
  float t1 = fract(uTime * 1.1);
  float t2 = fract(uTime * 1.1 + 0.5);
  float k = abs(t1 * 2.0 - 1.0);
  vec2 d1 = v * (t1 - 0.5) * 0.8;
  vec2 d2 = v * (t2 - 0.5) * 0.8;
  vec2 idle = vec2(uTime * 0.17, uTime * 0.11);
  vec4 a = mix(texture2D(tRip, (p - d1) * 0.071 + idle * 0.05), texture2D(tRip, (p - d2) * 0.071 + 0.37 + idle * 0.05), k);
  // The second lies askew to the first, or the two would weave a cloth.
  mat2 askew = mat2(0.8, 0.6, -0.6, 0.8);
  vec2 q1 = askew * (p - d1) * 0.163 - idle.yx * 0.06;
  vec2 q2 = askew * (p - d2) * 0.163 + 0.71 - idle.yx * 0.06;
  vec4 b = mix(texture2D(tRip, q1), texture2D(tRip, q2), k);
  // Long slow swells, so a wide water isn't a flat sheet.
  vec2 swell = texture2D(tRip, askew * p * 0.0117 + vec2(uTime * 0.006, uTime * 0.004)).rg - 0.5;
  swell += (texture2D(tRip, p * 0.0231 - vec2(uTime * 0.009, uTime * -0.005)).gr - 0.5) * 0.7;
  swell *= 0.16 * smoothstep(0.4, 2.5, depth);
  float hard = smoothstep(0.5, 8.0, s);
  float rough = mix(0.07, 0.26, hard) * smoothstep(0.0, 0.3, depth + 0.06) * (1.0 - 0.6 * wide);
  vec2 lean = (a.rg - 0.5) * rough;
  // The waves that stand in a flood, as in the corners' own heights.
  if (vHeave > 0.01) {
    float w1 = fract(uTime * 0.7);
    float w2 = fract(uTime * 0.7 + 0.5);
    vec2 h1 = texture2D(tRip, (p - v * (w1 - 0.5) * 0.6) * 0.045).rg;
    vec2 h2 = texture2D(tRip, (p - v * (w2 - 0.5) * 0.6) * 0.045 + 0.37).rg;
    lean += (mix(h1, h2, abs(w1 * 2.0 - 1.0)) - 0.5) * vHeave * 3.4;
  }
  vec3 calm = normalize(vN + vec3(lean.x + swell.x, 0.0, lean.y + swell.y));
  vec2 small = (askew * (b.rg - 0.5)) * rough * 0.8 * (1.0 - wide);
  vec3 n = normalize(calm + vec3(small.x, 0.0, small.y));

  vec3 eye = normalize(cameraPosition - vP);
  float up = clamp(dot(n, eye), 0.02, 1.0);
  float fres = 0.03 + 0.97 * pow(1.0 - up, 5.0);
  float sun = texture2D(tRelief, onMap(p)).r * shade(vP);

  // How much of the bed the water itself hides.
  float hide = 1.0 - exp(-depth * mix(0.75, 5.0, murk) - depth * depth * 0.4);
  vec3 c = bodyOf(depth, murk, sun) * hide;
  float veil = hide;

  // The current shows as long threads, pale on top and deep between.
  float drawn = smoothstep(1.0, 6.5, s) * smoothstep(0.05, 0.3, depth);
  float thread = smoothstep(0.24, 0.52, run.b) * drawn;
  float trough = smoothstep(0.24, 0.08, run.b) * drawn;
  vec3 pale = mix(vec3(0.42, 0.72, 0.68), murkColor() * vec3(3.1, 2.7, 2.3), murk) * (uSunC * 0.4 * (0.3 + 0.7 * sun) + uSkyA * 0.7);
  float shows = mix(0.32, 0.8, wide);
  c = mix(c, pale, thread * shows);
  veil = mix(veil, 1.0, thread * shows);
  c *= 1.0 - trough * 0.3;
  veil = mix(veil, 1.0, trough * 0.2);

  // On open water the wind lies in long soft lanes that wander.
  float open1 = smoothstep(0.8, 2.6, depth) * (1.0 - murk);
  if (open1 > 0.0) {
    vec2 w = askew * p * vec2(0.0062, 0.019);
    float lane = texture2D(tNoise, w + vec2(uTime * 0.0021, -uTime * 0.0034)).r * 0.6;
    lane += texture2D(tNoise, w * 2.3 - vec2(uTime * 0.0042, uTime * 0.0017)).g * 0.4;
    c = mix(c, c * vec3(1.45, 1.42, 1.3) + uSkyLow * 0.02, smoothstep(0.42, 0.68, lane) * open1 * 0.6);
    c *= 1.0 - smoothstep(0.5, 0.3, lane) * open1 * 0.22;
  }

  // The sky in it.
  vec3 r = reflect(-eye, n);
  // Never the very foot of the sky: its colour would lie on the sea in blots.
  r.y = abs(r.y) * 0.65 + 0.35;
  float f = min(fres * 0.9, 0.4);
  vec3 sky = skySeen(r);
  // A warm sky on blue water would only look like rust.
  sky = mix(sky, dot(sky, vec3(0.3, 0.6, 0.1)) * vec3(0.72, 1.0, 1.16), 0.7);
  c = c * (1.0 - f) + sky * f;
  veil = 1.0 - (1.0 - veil) * (1.0 - f);
  // The sun in it: a few broad slow glints, off the big waves alone.
  vec3 r2 = reflect(-eye, normalize(mix(calm, vec3(0.0, 1.0, 0.0), 0.25)));
  float hit = max(0.0, dot(r2, uSun));
  float glint = smoothstep(0.972, 0.996, hit) * smoothstep(0.5, 0.66, grain.r * 0.4 + a.b * 0.6) * (1.0 - 0.75 * murk);
  c += uSunC * (glint * 0.5 * smoothstep(0.02, 0.2, depth) + pow(hit, 24.0) * 0.05) * sun;

  // Foam: how much comes with the current; its lace is drawn here.
  float much = run.r * 1.25;
  // A flood is white on every crest.
  much += smoothstep(0.5, 0.72, vCrest) * smoothstep(0.08, 0.3, vHeave) * 0.8;
  much += smoothstep(0.1, 0.36, vHeave) * (0.2 + 0.4 * grain.g);
  // A thin line where it laps the bank.
  float line = 1.0 - smoothstep(0.5, 0.74, run.a + (grain.r - 0.5) * 0.12);
  much += line * mix(0.3, 0.6, hard) * (0.45 + 1.1 * grain.g) * (1.0 - 0.4 * wide);
  // Breakers: lines of white that run in from the deep and die on the sand.
  if (uEvery > 0.0) {
    float isSea = 1.0 - smoothstep(0.5, 1.4, abs(vP.y - uSeaLevel));
    for (int i = 0; i < 2; i += 1) {
      float go = fract(uTime / uEvery + float(i) * 0.5 + (grain.r - 0.5) * 0.16 + sin(p.x * 0.05 + float(i)) * 0.05);
      float at = 1.5 * (1.0 - go) * (1.0 - go);
      float gap = depth - at;
      // Steep in front, trailing off behind.
      float crest = gap < 0.0 ? smoothstep(-0.07, 0.0, gap) : exp(-gap * 6.5);
      much += crest * isSea * smoothstep(0.12, 0.5, go) * (1.0 - smoothstep(0.86, 1.0, go)) * 0.85;
    }
  }
  much = clamp(much, 0.0, 1.0);
  float lace = mix(texture2D(tRip, (p - d1) * 0.11).a, texture2D(tRip, (p - d2) * 0.11 + 0.53).a, k);
  float fizz = mix(texture2D(tRip, (p - d1) * 0.31).a, texture2D(tRip, (p - d2) * 0.31 + 0.29).a, k);
  // Fast foam is drawn out along the current, slow foam opens into lace.
  float web = mix(lace * 0.6 + fizz * 0.4, run.b * 1.25, 0.55 * hard);
  web = mix(web, 0.5, wide * 0.6);
  float foam = smoothstep(0.96 - much * 1.0, 1.2 - much * 0.8, web + 0.12) * smoothstep(0.06, 0.3, much);
  foam = clamp(foam, 0.0, 0.95);
  vec3 white = mix(foamLight(n, sun), murkColor() * 3.4 * (uSunC * 0.3 * (0.4 + 0.6 * sun) + uSkyA * 0.6), murk * 0.45);
  c = mix(c, white, foam);
  veil = mix(veil, 1.0, foam);

  c += rings(vec3(0.0), p) * 0.8;
  c += vec3(0.2, 0.42, 0.2) * waking(p) * 0.3 * exp(-depth);
  gl_FragColor = vec4(c, 1.0);
  ${TAIL}
  gl_FragColor = vec4(gl_FragColor.rgb * rim, veil * rim);
}`;

const FACE_VERT = /* glsl */ `${FIELD}${LEVEL}
attribute vec3 way;
attribute float down;
varying vec3 vP;
varying vec3 vN;
varying float vDeep;
varying float vDown;
varying float vStill;
void main() {
  ivec2 c = ivec2(position.xz);
  vec4 h = cellH(c);
  vec2 lean;
  float base = h.x + h.z;
  float y = max(base, levelOf(c, lean));
  vStill = isSeaAt(c, int(way.z + 0.5)) ? 1.0 : 1.0 - smoothstep(0.1, 0.8, dot(flowOf(c), way.xy));
  vec2 p = cornerOf(c);
  vDeep = y - base;
  vDown = down * vDeep;
  // A hair outside the earth's own face.
  vP = vec3(p.x + way.x * 0.02, mix(y, base, down), p.y + way.y * 0.02);
  vN = vec3(way.x, 0.0, way.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;

const FACE_FRAG = /* glsl */ `${FIELD}${LIGHT}${BODY}
varying vec3 vP;
varying vec3 vN;
varying float vDeep;
varying float vDown;
varying float vStill;
void main() {
  // From behind it is only the back of the glass: the top hides it.
  if (vDeep < 0.02 || dot(cameraPosition - vP, vN) < 0.0) discard;
  float murk = murkAt(vP.xz, texture2D(tM, onMap(vP.xz)).a);
  vec2 q = vec2(vP.x * abs(vN.z) + vP.z * abs(vN.x), vP.y);
  // Light comes down through the top in slow shafts.
  float shaft = texture2D(tNoise, vec2(q.x * 0.045 + q.y * 0.03 + uTime * 0.006, 0.3 + uTime * 0.004)).r;
  shaft = smoothstep(0.42, 0.7, shaft) * exp(-vDown * 0.32);
  vec3 c = mix(uShallow, uDeep, 1.0 - exp(-vDown * 0.3));
  c = mix(c, murkColor() * 0.9, murk);
  c *= uSunC * (0.17 + 0.3 * shaft) + uSkyA * 0.8;
  c *= mix(1.0, 0.5, smoothstep(0.0, 9.0, vDown));
  vec3 eye = normalize(cameraPosition - vP);
  float f = 0.04 + 0.96 * pow(1.0 - clamp(dot(eye, normalize(vN)), 0.0, 1.0), 5.0);
  c += skySeen(reflect(-eye, normalize(vN + vec3(0.0, 0.25, 0.0)))) * f * 0.7;
  // The bright line along the top, as in a glass.
  float w = max(fwidth(vP.y), 0.01);
  // Not where it pours: there is no edge to it there.
  float line = (1.0 - smoothstep(0.05, 0.05 + 2.0 * w + 0.05, vDown)) * vStill;
  c += (uSkyLow * 0.55 + uSunC * 0.08) * line;
  float a = clamp(0.62 + 0.28 * (1.0 - exp(-vDeep * 0.4)) + murk * 0.2 + line * 0.3, 0.0, 0.97) * smoothstep(0.02, 0.1, vDeep);
  gl_FragColor = vec4(c, 1.0);
  ${TAIL}
  gl_FragColor = vec4(gl_FragColor.rgb * a, a);
}`;

const FALL_ROWS = 22;

/** Two sheets, one behind the other, so there is some body to it. */
const SHEETS = 2;

const FALL_VERT = /* glsl */ `${FIELD}${LEVEL}
uniform sampler2D tNoise;
attribute vec3 way;
attribute float down;
varying vec3 vP;
varying float vMuch;
varying float vT;
varying float vAlong;
varying float vBack;
void main() {
  ivec2 c = ivec2(position.xz);
  ivec2 o = way.x == 0.0 ? ivec2(1, 0) : ivec2(0, 1);
  float deep = 0.0;
  float out1 = 0.0;
  for (int i = -2; i <= 2; i += 1) {
    ivec2 e = clamp(c + o * i, ivec2(0), ivec2(CELLS - 1));
    float w = i == 0 ? 0.36 : abs(i) == 1 ? 0.22 : 0.1;
    deep += cellH(e).y * w;
    out1 += max(0.0, dot(flowOf(e), way.xy)) * w;
  }
  vMuch = smoothstep(0.015, 0.26, deep) * smoothstep(0.02, 0.6, out1 + deep * 0.5);
  if (vMuch < 0.001 || isSeaAt(c, int(way.z + 0.5))) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec2 lean;
  float level = levelOf(c, lean);
  vBack = float(gl_InstanceID);
  // It falls as things fall: evenly in time, not in height.
  float g = 15.0;
  float all = sqrt(2.0 * max(1.0, level - FLOOR + 1.6) / g);
  vT = down * all;
  vec2 p = cornerOf(c);
  vAlong = way.x == 0.0 ? p.x : p.y;
  // The deep middle runs fastest and leaps furthest; the thin ends drop.
  float push = (0.35 + out1 * 0.5 * (0.45 + 0.55 * min(1.0, deep * 1.3))) * mix(1.0, 0.6, vBack);
  // Ropes in it stand out from the rest and travel down with it.
  float rope = texture2D(tNoise, vec2(vAlong * 0.075 + vBack * 0.4, (vT - uTime) * 0.16)).r - 0.5;
  push *= 1.0 + rope * 0.9;
  vP = vec3(p.x, level - vBack * deep * 0.5 - 0.5 * g * vT * vT, p.y);
  vP.xz += way.xy * (0.02 + push * vT);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;

const FALL_FRAG = /* glsl */ `${FIELD}${LIGHT}${BODY}
varying vec3 vP;
varying float vMuch;
varying float vT;
varying float vAlong;
varying float vBack;
void main() {
  if (vMuch < 0.02) discard;
  float t = vT;
  float go = t - uTime;
  float x = vAlong + vBack * 13.7;
  // Ropes and threads of water, let go together and drawn out as they fall.
  float a = texture2D(tNoise, vec2(x * 0.075, go * 0.16)).r;
  float b = texture2D(tNoise, vec2(x * 0.26, go * 0.27)).g;
  float e = texture2D(tNoise, vec2(x * 0.62, go * 0.36)).r;
  float rope = a * 0.42 + b * 0.36 + e * 0.22;
  float murk = murkAt(vP.xz * 0.985, texture2D(tM, onMap(clamp(vP.xz, vec2(-HALF + 0.5), vec2(HALF - 0.5)))).a);
  // Whole at the lip, torn lower down, and torn sooner at its thin ends.
  float torn = 0.2 + 0.21 * smoothstep(0.1, 1.2, t) + (1.0 - vMuch) * 0.24;
  float body = smoothstep(torn, torn + 0.13, rope);
  // Clear as glass going over, then white from the threads outward.
  float froths = smoothstep(0.0, 0.5, t);
  float white = smoothstep(0.62 - 0.36 * froths, 0.76 - 0.26 * froths, rope);
  float sun = 0.8;
  vec3 glass = bodyOf(0.5, murk, sun) * (0.8 + 0.9 * smoothstep(0.35, 0.65, rope));
  vec3 froth = foamLight(vec3(0.0, 1.0, 0.0), sun) * (0.62 + 0.62 * smoothstep(0.35, 0.68, rope));
  froth = mix(froth, froth * murkColor() * 3.4, murk * 0.5);
  vec3 c = mix(glass, froth, white * 0.95);
  // The lamp on the round of the lip.
  c += (uSkyLow * 0.35 + uSunC * 0.1) * hump((t - 0.14) / 0.07) * smoothstep(0.4, 0.6, b) * (1.0 - vBack);
  c *= mix(1.0, 0.6, vBack);
  // It goes to mist before it lands.
  float low = smoothstep(FLOOR - 1.0, FLOOR + 6.5, vP.y);
  float alpha = body * mix(0.72, 0.95, white) * low * smoothstep(0.02, 0.3, vMuch);
  gl_FragColor = vec4(c, 1.0);
  ${TAIL}
  gl_FragColor = vec4(gl_FragColor.rgb * alpha, alpha);
}`;

export class WaterView {
  readonly group = new Group();
  private readonly top: Mesh;
  private readonly sea = { value: new Vector4() };
  private readonly level = { value: -999 };
  /** Seconds from one wave to the next; 0 with no waves. */
  private readonly every = { value: 0 };
  private readonly apart = { value: 1 };
  private readonly gone: { dispose(): void }[] = [];

  constructor(
    u: Shared,
    private readonly grid: Grid
  ) {
    const make = (
      vertexShader: string,
      fragmentShader: string,
      apart = { value: 1 }
    ) =>
      new ShaderMaterial({
        uniforms: {
          ...u,
          uSea: this.sea,
          uSeaLevel: this.level,
          uEvery: this.every,
          uApart: apart,
        },
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        blending: CustomBlending,
        blendEquation: AddEquation,
        blendSrc: OneFactor,
        blendDst: OneMinusSrcAlphaFactor,
      });
    const top = make(TOP_VERT, TOP_FRAG, this.apart);
    // What is behind a wave mustn't show through its front.
    top.depthWrite = true;
    const face = make(FACE_VERT, FACE_FRAG);
    const fall = make(FALL_VERT, FALL_FRAG);
    const edge = edgeGeometry(1);
    const long = new InstancedBufferGeometry();
    const strip = edgeGeometry(FALL_ROWS);
    for (const name of Object.keys(strip.attributes))
      long.setAttribute(name, strip.getAttribute(name));
    long.setIndex(strip.getIndex());
    long.instanceCount = SHEETS;
    const add = (g: BufferGeometry, m: ShaderMaterial, order: number) => {
      const mesh = new Mesh(g, m);
      mesh.frustumCulled = false;
      mesh.renderOrder = order;
      this.group.add(mesh);
      return mesh;
    };
    this.top = add(grid.fine, top, 3);
    add(edge, face, 4);
    add(long, fall, 5);
    this.gone.push(top, face, fall, edge, long);
  }

  /** Nothing falls over an edge where there is sea. */
  setSea(sea: Sea | null): void {
    const has = (s: Sea["sides"][number]) => (sea?.sides.includes(s) ? 1 : 0);
    this.level.value = sea ? sea.level : -999;
    this.every.value = sea?.wave?.every ?? 0;
    this.sea.value.set(has("north"), has("south"), has("west"), has("east"));
  }

  setCoarse(is: boolean): void {
    this.apart.value = is ? 2 : 1;
    this.top.geometry = is ? this.grid.coarse : this.grid.fine;
  }

  dispose(): void {
    for (const g of this.gone) g.dispose();
  }
}
