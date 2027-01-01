import {
  AddEquation,
  CustomBlending,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedBufferGeometry,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  ShaderMaterial,
  Vector4,
  type BufferGeometry,
} from "three";
import { waterAt } from "@/lib/floodgate/sim";
import { KINDS } from "@/lib/floodgate/things";
import { N } from "@/lib/floodgate/grid";
import type { Field, Sea, Session, ThingId } from "@/lib/floodgate/types";
import { DEPTHS, FIELD, LIGHT, TAIL, type Shared } from "./glsl";
import { edgeGeometry, type Grid } from "./ground";

/**
 * The water: its top, its face where the block is cut, and the falls over the
 * open edges. All of it lays light over the ground (which has already been
 * dimmed by the water above it), so what is under the water shows through.
 */

/** The water goes under or past these. */
const FLAT: ReadonlySet<ThingId> = new Set([
  "bridge",
  "fence",
  "signpost",
  "jetty",
]);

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
  // The same, but the deeper water beside it has more say.
  float pool = 0.0;
  float all = 0.0;
  vec4 side;
  for (int i = 0; i < 8; i += 1) {
    ivec2 o = i < 4 ? ivec2((i & 1) * 2 - 1, (i >> 1) * 2 - 1) : i < 6 ? ivec2(i * 2 - 9, 0) : ivec2(0, i * 2 - 13);
    vec4 q = cellH(c + o * uApart);
    float l = q.x + q.y + q.z;
    if (q.y > ${THIN}) {
      sum += l;
      n += 1.0;
      float k = min(q.y * q.y, 1.0);
      pool += l * k;
      all += k;
    }
    if (i >= 4) side[i - 4] = q.y > ${THIN} ? l : mine;
  }
  lean = vec2(side.x - side.y, side.z - side.w) / float(uApart);
  if (all > 0.0) pool /= all;
  if (h.y > ${THIN}) {
    // Small steps from cell to cell are smoothed out; in deep water, larger
    // ones too, or a high wave would have a saw for a back.
    float y = n > 5.0 ? mix(mine, sum / n, clamp(1.0 - 2.5 * abs(sum / n - mine) / (1.0 + 2.0 * h.y), 0.0, 0.6 + 0.3 * min(1.0, h.y * 0.5))) : mine;
    // A wet film up the bank isn't the river's edge: that is lower down.
    float film = (1.0 - smoothstep(0.12, 0.55, h.y)) * smoothstep(0.08, 0.35, mine - pool) * step(1e-5, all);
    lean *= 1.0 - film;
    return mix(y, pool, film) - lipOf(c, h.y);
  }
  lean = vec2(0.0);
  if (n < 1.0) return base - 0.7;
  // On a gentle bank it thins out over the ground, where its end is drawn, not
  // modelled; into a steep one it goes level. Never from one to the other in
  // a jump: that would cut teeth.
  float gap = base - pool;
  return pool + (gap + 0.05) * (1.0 - smoothstep(0.04, 0.34, gap));
}
`;

/** Things standing in the water, or swimming: it rings round them. */
const BLOCKS = 12;

const TOP_VERT = /* glsl */ `${FIELD}${LEVEL}
uniform sampler2D tRip;
uniform sampler2D tFoam;
uniform sampler2D tNoise;
/** x, z, how wide, how hard the water runs into it. */
uniform vec4 uBlock[${BLOCKS}];
varying vec3 vP;
varying vec2 vLean;
varying float vDeep;
varying float vHeave;
varying float vCrest;
varying float vFront;
/** Nearest thing in the water: how far off, how strong, before or behind. */
varying vec3 vBlock;
void main() {
  ivec2 c = ivec2(position.xz);
  vec4 h = cellH(c);
  vec2 lean;
  float y = levelOf(c, lean);
  vec2 p = cornerOf(c);
  vec2 v = flowOf(c);
  float s = length(v);
  vec2 way = s > 0.01 ? v / s : vec2(0.0);
  float body = clamp(h.y * 1.7, 0.0, 1.0);
  bool isEdge = c.x == 0 || c.y == 0 || c.x == CELLS - 1 || c.y == CELLS - 1;
  // Where it comes down a step, or a wave runs over lower water: it stands up
  // there and leans over what is before it.
  vFront = isEdge ? 0.0 : smoothstep(0.3, 1.3, dot(lean, way)) * smoothstep(3.0, 9.0, s) * smoothstep(0.08, 0.5, h.y);
  // Hard water stands up in waves; a flood's are as high as a door.
  float wild = smoothstep(0.03, 0.4, texture2D(tFoam, onMap(p)).g) * smoothstep(2.0, 8.0, s);
  vHeave = (0.05 * smoothstep(1.5, 8.0, s) + 0.3 * wild) * body;
  vCrest = 0.0;
  if (vHeave > 0.002) {
    float ph = texture2D(tNoise, p * 0.013).r * 3.0;
    float t1 = fract(uTime * 0.7 + ph);
    float t2 = fract(t1 + 0.5);
    float a = texture2D(tRip, (p - v * (t1 - 0.5) * 0.6) * 0.045).b;
    float b = texture2D(tRip, (p - v * (t2 - 0.5) * 0.6) * 0.045 + 0.37).b;
    vCrest = mix(a, b, abs(t1 * 2.0 - 1.0));
    y += (vCrest - 0.45) * 2.0 * vHeave;
  }
  y += vFront * min(h.y, 1.6) * (0.26 + 0.3 * (vCrest - 0.4));
  vBlock = vec3(9.0, 0.0, 0.0);
  if (h.y > 0.02) for (int i = 0; i < ${BLOCKS}; i += 1) {
    vec4 q = uBlock[i];
    vec2 o = p - q.xy;
    float d = length(o) - q.z;
    if (q.w <= 0.0 || d > vBlock.x) continue;
    vBlock = vec3(d, q.w, dot(o, way) / max(0.2, length(o)));
  }
  // It piles up before what stands in it, and dips behind.
  if (vBlock.y > 0.0) y -= vBlock.z * exp(-max(vBlock.x, 0.0) * 1.3) * min(0.03 * s * vBlock.y, 0.22) * body;
  vP = vec3(p.x, y, p.y);
  if (h.y > 0.1) vP.xz += way * vFront * 0.4 * smoothstep(0.3, 0.6, vCrest + 0.15);
  vDeep = y - h.x - h.z;
  vLean = lean;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;

const BODY = /* glsl */ `
/** The water's own colour in this light: what it scatters back. */
vec3 bodyOf(float depth, float murk, float sun) {
  vec3 c = mix(uShallow * vec3(0.36, 0.62, 0.58), uDeep * vec3(0.85, 1.25, 1.2), 1.0 - exp(-depth * 0.5 - depth * depth * 0.09));
  c = mix(c, murkColor() * vec3(1.62, 1.3, 1.0), murk);
  // Sun in the water warms it.
  return c * (uSunC * 0.34 * (0.25 + 0.75 * sun) + uSkyA * 0.62);
}
vec3 foamLight(vec3 n, float sun) {
  return vec3(0.88, 0.92, 0.92) * (uSunC * (0.16 + 0.34 * max(0.0, dot(n, uSun))) * (0.3 + 0.7 * sun) + uSkyA * 0.68);
}
/** The sky as water sees it: no lamps, they would lie on it like plates. */
vec3 skyOn(vec3 r) {
  float up = clamp(r.y, 0.0, 1.0);
  vec3 low = mix(uSkyLow, uSkyTop, 0.45);
  return mix(low * 0.95, uSkyTop * 1.1, smoothstep(0.05, 0.7, up));
}
`;

const TOP_FRAG = /* glsl */ `${FIELD}${LIGHT}${BODY}${DEPTHS}
uniform float uSeaLevel;
uniform float uEvery;
varying vec3 vP;
varying vec2 vLean;
varying float vDeep;
varying float vHeave;
varying float vCrest;
varying float vFront;
varying vec3 vBlock;

vec2 gX;
vec2 gY;
/** Reads a picture at a scale; safe where not every pixel comes by. */
vec4 at(sampler2D t, vec2 uv, float k) { return textureGrad(t, uv, gX * k, gY * k); }
const mat2 ASKEW = mat2(0.8, 0.6, -0.6, 0.8);

void main() {
  vec2 p = vP.xz;
  gX = dFdx(p);
  gY = dFdy(p);
  // White water, mud, the threads of the current, and how near the shore is.
  vec4 run = texture2D(tFoam, onMap(p));
  vec4 grain = texture2D(tNoise, p * 0.21);
  float rim = smoothstep(0.0, 0.05, vDeep) * smoothstep(0.4, 0.56, run.a + (grain.g - 0.5) * 0.16);
  if (rim < 0.01) discard;
  vec4 slow = texture2D(tNoise, p * 0.017);
  vec3 eye = cameraPosition - vP;
  float far = length(eye);
  eye /= far;
  float wide = smoothstep(55.0, 160.0, far);
  vec2 v = flowAt(p);
  float s = length(v);
  vec2 way = s > 0.02 ? v / s : vec2(0.0);
  float depth = max(0.0, vDeep);
  float hard = smoothstep(0.6, 8.0, s);
  float murk = murkAt(p);
  vec4 relief = texture2D(tRelief, onMap(p));
  float sun = relief.r * shade(vP);

  // Ripples go with the current: two pictures, each let go and begun again
  // before it is pulled out of shape. Every place at its own time, or the
  // whole river would beat.
  float t1 = fract(uTime * 0.9 + slow.g * 1.8);
  float t2 = fract(t1 + 0.5);
  float k = abs(t1 * 2.0 - 1.0);
  vec2 p1 = p - v * (t1 - 0.5) * 0.95;
  vec2 p2 = p - v * (t2 - 0.5) * 0.95;
  vec2 idle = vec2(uTime * 0.17, uTime * 0.11);
  vec4 a = mix(at(tRip, p1 * 0.071 + idle * 0.05, 0.071), at(tRip, p2 * 0.071 + 0.37 + idle * 0.05, 0.071), k);
  float rough = mix(0.055, 0.3, hard) * smoothstep(0.0, 0.35, depth + 0.05);
  vec2 lean = (a.rg - 0.5) * rough * (1.0 - 0.45 * wide);
  // The second lies askew to the first, or the two would weave a cloth.
  vec4 b = vec4(0.5);
  if (wide < 0.95) {
    b = mix(at(tRip, ASKEW * p1 * 0.173 - idle.yx * 0.06, 0.173), at(tRip, ASKEW * p2 * 0.173 + 0.71 - idle.yx * 0.06, 0.173), k);
    lean += ASKEW * (b.rg - 0.5) * rough * 0.85 * (1.0 - wide);
  }
  // Long slow swells, so a wide water isn't a flat sheet.
  float open1 = smoothstep(0.7, 2.6, depth) * (1.0 - hard);
  float lane = 0.5;
  if (open1 > 0.0) {
    vec2 w = p + (slow.rg - 0.5) * 22.0;
    vec2 swell = at(tRip, ASKEW * w * 0.0137 + idle * 0.03, 0.0137).rg - 0.5;
    swell += (at(tRip, w.yx * 0.0291 - idle * 0.05, 0.0291).gr - 0.5) * 0.7;
    lean += swell * 0.17 * open1;
    // The wind lies on it in soft lanes that wander.
    lane = at(tNoise, ASKEW * w * vec2(0.0071, 0.021) + idle * vec2(0.013, -0.03), 0.021).r;
  }
  // The waves that stand in a flood, as in the corners' own heights.
  if (vHeave > 0.02) {
    float w1 = fract(uTime * 0.7 + texture2D(tNoise, p * 0.013).r * 3.0);
    float w2 = fract(w1 + 0.5);
    vec2 h1 = at(tRip, (p - v * (w1 - 0.5) * 0.6) * 0.045, 0.045).rg;
    vec2 h2 = at(tRip, (p - v * (w2 - 0.5) * 0.6) * 0.045 + 0.37, 0.045).rg;
    lean += (mix(h1, h2, abs(w1 * 2.0 - 1.0)) - 0.5) * vHeave * 1.5;
  }
  // Rings stand before whatever is in its way, and open out behind.
  float ring = 0.0;
  if (vBlock.y > 0.0 && vBlock.x < 5.0) {
    float d = max(vBlock.x, 0.0);
    float still = mix(1.0, 0.3, hard);
    float wave = sin(d * mix(4.2, 7.5, vBlock.z < 0.0 ? 1.0 : 0.0) - uTime * 3.2 * still * uLively + (slow.r - 0.5) * 5.0);
    ring = wave * exp(-d * 0.75) * vBlock.y * (0.35 + 0.65 * smoothstep(0.3, 4.0, s)) * smoothstep(0.02, 0.2, depth);
    lean += (vBlock.z < 0.0 ? -way : way.yx * vec2(-1.0, 1.0)) * ring * 0.16;
  }

  // How the current is drawn: soft light and dark, pulled out along it.
  float drawn = smoothstep(0.7, 5.0, s) * smoothstep(0.04, 0.3, depth);
  float streak = 0.5;
  if (drawn > 0.01) {
    float pull = min(0.35 + s * 0.16, 1.5);
    streak = 0.0;
    for (int i = 0; i < 3; i += 1) {
      vec2 o = way * (float(i) - 1.0) * pull;
      streak += mix(at(tNoise, (p1 + o) * 0.092, 0.092).r, at(tNoise, (p2 + o) * 0.092 + 0.41, 0.092).r, k) * 0.333;
    }
    streak = mix(0.5, clamp((streak - 0.5) * 2.6 + 0.5, 0.0, 1.0), drawn);
  }
  float thread = smoothstep(0.26, 0.58, run.b) * drawn;

  vec3 n = normalize(vec3(vLean.x + lean.x, 1.0, vLean.y + lean.y));
  float up = clamp(dot(n, eye), 0.02, 1.0);
  float fres = 0.045 + 0.955 * pow(1.0 - up, 5.0);
  // Its waves lit from the side: what gives a brown flood its shape.
  vec2 sunWay = normalize(uSun.xz);
  float lit = clamp(dot(lean, sunWay) * 2.2 + dot(vLean, sunWay) * 0.35, -0.5, 0.7);

  // How much of the bed the water itself hides.
  // From afar more of it: a river is seen by its colour there.
  float hide = 1.0 - exp(-depth * mix(0.42 + 0.7 * wide, 5.0, murk) - depth * depth * 0.13);
  vec3 c = bodyOf(depth, murk, sun);
  c *= 1.0 + lit * 0.45 * mix(0.35, 1.0, sun);
  c *= 1.0 + (streak - 0.5) * mix(0.55, 0.85, murk) + (thread - 0.3) * drawn * mix(0.26, 0.5, murk);
  if (open1 > 0.0) c *= 1.0 + (lane - 0.5) * 1.1 * open1;
  c *= hide;
  float veil = hide;
  // Air in fast water: a pale bloom where it is drawn thin.
  float milk = drawn * smoothstep(0.52, 0.95, streak * 0.75 + thread * 0.35) * mix(0.3, 0.22, murk);
  vec3 pale = mix(uShallow * vec3(0.62, 0.8, 0.78), murkColor() * vec3(2.7, 2.45, 2.15), murk) * (uSunC * 0.4 * (0.3 + 0.7 * sun) + uSkyA * 0.7);
  c = mix(c, pale, milk);
  veil = mix(veil, 1.0, milk);

  // The sky in it, less of it down between high banks.
  vec3 r = reflect(-eye, n);
  r.y = abs(r.y);
  vec3 sky = skyOn(r) * mix(0.4, 1.35, relief.g) * (0.55 + 0.45 * sun);
  // Muddy water shines like wet clay, not like glass.
  float grey = dot(sky, vec3(0.3, 0.6, 0.1));
  sky = mix(sky, grey * mix(vec3(1.0), murkColor() * 4.2, 0.3), murk * 0.85);
  float f = min(fres * mix(1.0, 1.5, murk) + murk * hard * 0.1 * smoothstep(0.05, 0.4, lit), 0.62) * smoothstep(0.0, 0.12, depth);
  c = c * (1.0 - f) + sky * f;
  veil = 1.0 - (1.0 - veil) * (1.0 - f);
  // Sun on the faces of the ripples that are turned to it: it comes and goes
  // as they do, so it travels with the water.
  float face = dot(lean, sunWay) / max(rough, 0.02);
  float near = smoothstep(0.34, 0.62, face + (b.b - 0.5) * 0.35) * smoothstep(0.42, 0.66, a.b);
  float spark = mix(near, smoothstep(0.62, 0.8, a.b * 0.6 + grain.r * 0.55) * 0.5, wide);
  float half1 = pow(max(0.0, dot(reflect(-eye, normalize(vec3(lean.x * 0.6, 1.0, lean.y * 0.6))), uSun)), 14.0);
  spark *= (0.32 + 1.3 * half1) * smoothstep(0.03, 0.3, depth) * (1.0 - 0.25 * murk);
  c += uSunC * (spark * 0.85 + half1 * 0.09) * sun;

  // Foam: how much comes with the current; its lace is drawn here.
  float much = run.r * 1.15 * smoothstep(0.03, 0.4, depth);
  // Where it goes over a step or a wave's lip it is white, and torn below.
  // Its face stays dark glass between the streaks.
  much += vFront * (0.18 + 0.62 * smoothstep(0.34, 0.7, streak) + 0.5 * smoothstep(0.4, 0.65, vCrest));
  // A flood is white on its crests, and carries froth along in lines.
  much += murk * hard * smoothstep(0.56, 0.86, streak) * 0.42;
  much += smoothstep(0.5, 0.72, vCrest) * smoothstep(0.05, 0.22, vHeave) * (0.3 + 0.5 * grain.g);
  much += smoothstep(0.12, 0.4, vHeave) * 0.16;
  much += smoothstep(0.3, 1.0, ring) * hard * 0.55;
  if (vBlock.y > 0.0) much += exp(-max(vBlock.x, 0.0) * 3.4) * vBlock.y * smoothstep(1.0, 6.0, s) * 0.5;
  // Where it laps the bank: a thread of white, here and there.
  float lap = smoothstep(0.02, 0.07, depth) * (1.0 - smoothstep(0.07, 0.26, depth));
  float some = smoothstep(0.44, 0.68, slow.b * 0.3 + grain.r * 0.7 + 0.07 * sin(uTime * 0.9 + slow.g * 40.0));
  much += lap * some * mix(0.34, 0.62, hard) * (1.0 - 0.6 * wide);
  // Breakers: lines of white that run in from the deep and die on the sand.
  if (uEvery > 0.0) {
    float isSea = (1.0 - smoothstep(0.5, 1.4, abs(vP.y - uSeaLevel))) * (1.0 - smoothstep(1.0, 4.0, s));
    for (int i = 0; i < 2; i += 1) {
      float go = fract(uTime / uEvery + float(i) * 0.5 + (slow.r - 0.5) * 0.5 + (grain.r - 0.5) * 0.1);
      float at1 = 1.5 * (1.0 - go) * (1.0 - go);
      float gap = depth - at1;
      // Steep in front, trailing off behind.
      float crest = gap < 0.0 ? smoothstep(-0.07, 0.0, gap) : exp(-gap * 5.5);
      much += crest * isSea * smoothstep(0.12, 0.5, go) * (1.0 - smoothstep(0.86, 1.0, go)) * (0.5 + 0.7 * grain.g);
    }
  }
  // Foam that has gathered is lace, however much of it: only where it breaks
  // is it white all over.
  float breaks = vFront + smoothstep(0.5, 0.72, vCrest) * smoothstep(0.05, 0.22, vHeave);
  much = clamp(much, 0.0, max(mix(0.68, 0.42, murk), min(breaks, 1.0)));
  if (much > 0.02) {
    vec2 o = way * (0.12 + 0.05 * s) * hard;
    float lace = mix(at(tRip, p1 * 0.11, 0.11).a, at(tRip, p2 * 0.11 + 0.53, 0.11).a, k);
    // Fine froth, pulled along the current.
    float fizz = mix(at(tRip, (p1 - o) * 0.33, 0.33).a + at(tRip, (p1 + o) * 0.33, 0.33).a, at(tRip, (p2 - o) * 0.33 + 0.29, 0.33).a + at(tRip, (p2 + o) * 0.33 + 0.29, 0.33).a, k) * 0.5;
    float web = mix(lace * 0.55 + fizz * 0.45, fizz * 0.45 + thread * 0.3 + streak * 0.35, 0.6 * hard);
    web = mix(web, 0.42 + 0.3 * (streak - 0.5), wide * 0.55);
    float foam = smoothstep(0.86 - much * 0.92, 1.18 - much * 0.72, web + 0.14) * smoothstep(0.03, 0.3, much);
    // From afar its holes are too small to see: it only looks thinner.
    foam *= 1.0 - 0.5 * wide * (1.0 - min(breaks, 1.0)) * smoothstep(0.1, 0.5, run.r);
    foam = clamp(foam, 0.0, 0.94) * smoothstep(0.0, 0.05, depth);
    vec3 white = foamLight(n, sun) * (0.74 + 0.5 * fizz + 0.3 * lit);
    // A flood's foam is the colour of milky tea.
    white = mix(white, white * (murkColor() * 2.4 + 0.34), min(1.0, murk * 1.1));
    c = mix(c, white, foam);
    veil = mix(veil, 1.0, foam);
  }

  c += vec3(0.2, 0.42, 0.2) * waking(p) * 0.22 * exp(-depth * 2.0);
  // The depths: pale where it is shallow, blue where it is deep, and still
  // seen to run. The layers of its bed show through.
  float shown = depthsAt(p);
  if (shown > 0.0) {
    vec3 blue = mix(vec3(0.34, 0.86, 0.84), vec3(0.03, 0.42, 0.78), smoothstep(0.0, 1.8, depth));
    blue = mix(blue, vec3(0.008, 0.1, 0.46), smoothstep(1.4, 5.0, depth));
    blue *= 0.86 + 0.28 * streak + 0.12 * smoothstep(0.55, 0.75, a.b);
    float cover = mix(0.66, 0.9, smoothstep(0.0, 4.0, depth));
    c = mix(c, blue * cover, shown);
    veil = mix(veil, cover, shown);
  }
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
  float murk = murkAt(vP.xz);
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
  // Behind the falls there is no face to see.
  a *= vStill;
  gl_FragColor = vec4(c, 1.0);
  ${TAIL}
  gl_FragColor = vec4(gl_FragColor.rgb * a, a);
}`;

const FALL_ROWS = 22;

/** The falls are looked at in parts this many columns wide. */
const FALL_WIDE = 15;
const FALL_PARTS = (4 * (N - 1)) / FALL_WIDE;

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
  // It wanders sideways a little as it comes apart.
  x += (texture2D(tNoise, vec2(x * 0.03, go * 0.11 + 0.5)).g - 0.5) * 2.2 * t;
  // Ropes and threads of water, let go together and drawn out as they fall.
  float a = texture2D(tNoise, vec2(x * 0.055, go * 0.1)).r;
  float b = texture2D(tNoise, vec2(x * 0.19, go * 0.21)).g;
  float e = texture2D(tNoise, vec2(x * 0.55, go * 0.3)).r;
  float rope = a * 0.4 + b * 0.35 + e * 0.25;
  // Lower down each thread comes apart in runs of drops.
  float drops = texture2D(tNoise, vec2(x * 0.8, go * 1.15)).g * 0.6 + texture2D(tNoise, vec2(x * 1.7, go * 2.3 + 0.3)).r * 0.4;
  float apart = smoothstep(0.35, 1.25, t);
  float murk = murkAt(clamp(vP.xz, vec2(-HALF + 1.0), vec2(HALF - 1.0)));
  // Whole at the lip, torn lower down, and torn sooner at its thin ends.
  float torn = mix(0.1, 0.5, smoothstep(0.08, 1.2, t)) + (1.0 - vMuch) * 0.22;
  float body = smoothstep(torn, torn + 0.1, rope + (drops - 0.5) * 0.55 * apart);
  body *= mix(1.0, smoothstep(0.36, 0.56, drops), apart * 0.75);
  // Clear as glass going over, then white from the threads outward.
  float froths = smoothstep(-0.12, 0.42, t);
  float white = smoothstep(0.66 - 0.34 * froths, 0.84 - 0.24 * froths, rope + (drops - 0.5) * 0.25 * froths);
  float sun = 0.8;
  vec3 glass = bodyOf(0.7, murk, sun) * (0.6 + 1.3 * smoothstep(0.35, 0.65, rope));
  vec3 froth = foamLight(vec3(0.0, 1.0, 0.0), sun) * (0.42 + 1.0 * smoothstep(0.36, 0.7, rope));
  froth = mix(froth, froth * (murkColor() * 2.4 + 0.38), murk * 0.75);
  vec3 c = mix(glass, froth, white * 0.92);
  // The light on the round of the lip.
  c += (uSkyLow * 0.3 + uSunC * 0.1) * hump((t - 0.12) / 0.07) * smoothstep(0.42, 0.6, b) * (1.0 - vBack);
  c *= mix(1.0, 0.55, vBack);
  // It goes to mist before it lands.
  float low = smoothstep(FLOOR - 1.5, FLOOR + 7.0, vP.y);
  float alpha = body * mix(0.62, 0.92, white) * low * smoothstep(0.02, 0.3, vMuch);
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
  private readonly block = {
    value: Array.from({ length: BLOCKS }, () => new Vector4()),
  };
  private readonly gone: { dispose(): void }[] = [];

  constructor(
    private readonly u: Shared,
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
          uBlock: this.block,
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
    this.long = long;
    this.whole = Uint32Array.from(strip.getIndex()!.array);
    long.getIndex()!.setUsage(DynamicDrawUsage);
    long.setDrawRange(0, 0);
    this.top = add(grid.fine, top, 3);
    add(edge, face, 4);
    add(long, fall, 5);
    this.gone.push(top, face, fall, edge, long);
  }

  /** Nothing falls over an edge where there is sea. */
  setSea(sea: Sea | null): void {
    const has = (s: Sea["sides"][number]) => (sea?.sides.includes(s) ? 1 : 0);
    this.level.value = sea ? sea.level : -999;
    this.u.uCloud.value.set(0, this.level.value);
    this.seen = 0;
    this.every.value = sea?.wave?.every ?? 0;
    this.sea.value.set(has("north"), has("south"), has("west"), has("east"));
  }

  private readonly long: InstancedBufferGeometry;
  /** All the falls' triangles, column by column round the block. */
  private readonly whole: Uint32Array;
  private readonly pours = new Uint8Array(FALL_PARTS);

  /** Only where water goes over the edge is there a fall to work out. */
  private findFalls({ water }: Field): void {
    const { pours, whole } = this;
    let hasChanged = false;
    for (let part = 0; part < FALL_PARTS; part += 1) {
      const side = Math.floor((part * FALL_WIDE) / (N - 1));
      // Nothing falls where there is sea.
      const isSea = this.sea.value.getComponent(side) > 0.5;
      const first = part * FALL_WIDE - side * (N - 1);
      let is = 0;
      // A little to both sides: the shader looks as far.
      const to = Math.min(N - 1, first + FALL_WIDE + 2);
      for (let k = Math.max(0, first - 2); k <= to && !is && !isSea; k += 1) {
        const i =
          side < 2
            ? (side ? N * (N - 1) : 0) + k
            : k * N + (side > 2 ? N - 1 : 0);
        if (water[i] > 0.01) is = 1;
      }
      if (is !== pours[part]) hasChanged = true;
      pours[part] = is;
    }
    if (!hasChanged) return;
    const index = this.long.getIndex()!;
    const size = FALL_WIDE * FALL_ROWS * 6;
    let n = 0;
    for (let part = 0; part < FALL_PARTS; part += 1) {
      if (!pours[part]) continue;
      index.array.set(whole.subarray(part * size, (part + 1) * size), n);
      n += size;
    }
    index.needsUpdate = true;
    this.long.setDrawRange(0, n);
  }

  /** The session's time when it was last looked at. */
  private seen = 0;
  /** What a flood does to the water, and what stands or swims in it now: a
   * dozen things at most. */
  watch(s: Session): void {
    this.findFalls(s.field);
    const cloud = this.u.uCloud.value;
    const dt = Math.min(5, Math.max(0, s.t - this.seen));
    this.seen = s.t;
    const isFlood = s.gate === 2;
    // Soon a little brown everywhere, and the longer it lasts the more: clear
    // water beside a brown river would show a seam.
    const slow = !isFlood ? 7 : cloud.x < 1 ? 3 : 14;
    cloud.x += ((isFlood ? 1.7 : 0) - cloud.x) * (1 - Math.exp(-dt / slow));
    let n = 0;
    for (const t of s.things) {
      if (n === BLOCKS) break;
      if (t.state === "gone" || FLAT.has(t.kind)) continue;
      if (waterAt(s.field, t.x, t.z) < 0.12) continue;
      const r = KINDS[t.kind].r * t.size;
      this.block.value[n].set(
        t.x,
        t.z,
        r * 0.85,
        t.state === "loose" ? 0.6 : 1
      );
      n += 1;
    }
    for (; n < BLOCKS; n += 1) this.block.value[n].w = 0;
  }

  setCoarse(is: boolean): void {
    this.apart.value = is ? 2 : 1;
    this.top.geometry = is ? this.grid.coarse : this.grid.fine;
  }

  dispose(): void {
    for (const g of this.gone) g.dispose();
  }
}
