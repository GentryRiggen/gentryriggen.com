import {
  AddEquation,
  CustomBlending,
  DoubleSide,
  Group,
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
/** The water's top at a corner; under the ground where it is dry. */
float levelOf(ivec2 c, out float soft, out vec2 lean) {
  vec4 h = cellH(c);
  float base = h.x + h.z;
  float mine = base + h.y;
  float sum = 0.0;
  float n = 0.0;
  soft = h.y * 2.0;
  vec4 side;
  for (int i = 0; i < 8; i += 1) {
    ivec2 o = i < 4 ? ivec2((i & 1) * 2 - 1, (i >> 1) * 2 - 1) : i < 6 ? ivec2(i * 2 - 9, 0) : ivec2(0, i * 2 - 13);
    vec4 q = cellH(c + o);
    float l = q.x + q.y + q.z;
    soft += q.y;
    if (q.y > ${THIN}) { sum += l; n += 1.0; }
    if (i >= 4) side[i - 4] = q.y > ${THIN} ? l : mine;
  }
  soft /= 10.0;
  lean = vec2(side.x - side.y, side.z - side.w);
  if (h.y > ${THIN}) {
    // Small steps from cell to cell are smoothed out.
    return n > 5.0 ? mix(mine, sum / n, clamp(1.0 - 2.5 * abs(sum / n - mine), 0.0, 0.6)) : mine;
  }
  lean = vec2(0.0);
  return n > 0.0 ? min(sum / n, base - 0.03) : base - 0.7;
}
`;

const TOP_VERT = /* glsl */ `${FIELD}${LEVEL}
varying vec3 vP;
varying vec3 vN;
varying float vDeep;
varying float vSoft;
void main() {
  ivec2 c = ivec2(position.xz);
  vec4 h = cellH(c);
  vec2 lean;
  float y = levelOf(c, vSoft, lean);
  vec2 p = cornerOf(c);
  vP = vec3(p.x, y, p.y);
  vDeep = y - h.x - h.z;
  vN = normalize(vec3(lean.x, 1.0, lean.y));
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;

const BODY = /* glsl */ `
/** The water's own colour in this light: what it scatters back. */
vec3 bodyOf(float depth, float murk, float sun) {
  vec3 c = mix(uShallow, uDeep, 1.0 - exp(-depth * 0.34));
  c = mix(c, murkColor(), murk);
  return c * (uSunC * 0.2 * (0.35 + 0.65 * sun) + uSkyA * 0.72);
}
vec3 foamLight(vec3 n, float sun) {
  return vec3(0.86, 0.9, 0.92) * (uSunC * (0.16 + 0.24 * max(0.0, dot(n, uSun))) * (0.3 + 0.7 * sun) + uSkyA * 0.75);
}
`;

const TOP_FRAG = /* glsl */ `${FIELD}${LIGHT}${BODY}
uniform sampler2D tFoam;
uniform float uSeaLevel;
uniform float uEvery;
varying vec3 vP;
varying vec3 vN;
varying float vDeep;
varying float vSoft;

void main() {
  float far = distance(cameraPosition, vP);
  vec2 p = vP.xz;
  vec4 grain = texture2D(tNoise, p * 0.21);
  // Its rim: thin, a little ragged, never a row of steps.
  float rim = smoothstep(0.004, 0.07, min(vDeep, vSoft * 1.6) + (grain.g - 0.5) * 0.035);
  if (rim < 0.01) discard;
  vec2 v = flowAt(p);
  float s = length(v);
  float depth = max(0.0, vDeep);
  vec4 m = texture2D(tM, onMap(p));
  float murk = clamp(m.a * smoothstep(0.02, 0.25, depth), 0.0, 1.0);

  // Ripples go with the current: two pictures, each let go and begun again.
  float t1 = fract(uTime * 0.55);
  float t2 = fract(uTime * 0.55 + 0.5);
  float k = abs(t1 * 2.0 - 1.0);
  vec2 d1 = v * (t1 - 0.5) * 1.82;
  vec2 d2 = v * (t2 - 0.5) * 1.82;
  vec2 idle = vec2(uTime * 0.17, uTime * 0.11);
  vec4 a = mix(texture2D(tRip, (p - d1) * 0.071 + idle * 0.05), texture2D(tRip, (p - d2) * 0.071 + 0.37 + idle * 0.05), k);
  vec4 b = mix(texture2D(tRip, (p - d1) * 0.193 - idle.yx * 0.06), texture2D(tRip, (p - d2) * 0.193 + 0.71 - idle.yx * 0.06), k);
  vec2 rip = (a.rg - 0.5) * 1.0 + (b.rg - 0.5) * 0.9;
  float close = 1.0 - smoothstep(24.0, 70.0, far);
  if (close > 0.0) {
    vec4 e = mix(texture2D(tRip, (p - d1) * 0.55), texture2D(tRip, (p - d2) * 0.55 + 0.19), k);
    rip += (e.rg - 0.5) * 0.6 * close;
  }
  // Long slow swells, so a wide water isn't a flat sheet.
  vec2 swell = texture2D(tRip, p * 0.017 + vec2(uTime * 0.006, uTime * 0.004)).rg - 0.5;
  swell += texture2D(tRip, p * 0.031 - vec2(uTime * 0.009, uTime * -0.005)).gr - 0.5;
  float rough = mix(0.1, 0.34, smoothstep(0.2, 7.0, s)) * smoothstep(0.0, 0.35, depth + 0.08);
  swell *= 0.3 * smoothstep(0.4, 2.5, depth);
  vec3 n = normalize(vN + vec3(rip.x * rough + swell.x, 0.0, rip.y * rough + swell.y));

  vec3 eye = normalize(cameraPosition - vP);
  float up = clamp(dot(n, eye), 0.02, 1.0);
  float fres = 0.045 + 0.955 * pow(1.0 - up, 5.0);
  float sun = texture2D(tRelief, onMap(p)).r * shade(vP);

  // How much of the bed the water itself hides.
  float hide = 1.0 - exp(-depth * mix(0.85, 3.2, murk));
  vec3 c = bodyOf(depth, murk, sun) * hide;
  float veil = hide;

  // Long pale threads on fast water, so it runs even from far off.
  float thread = smoothstep(0.56, 0.86, b.b * 0.6 + a.b * 0.5) * smoothstep(1.2, 6.0, s) * smoothstep(0.08, 0.4, depth);
  c = mix(c, foamLight(n, sun) * mix(vec3(1.0), murkColor() * 3.4, murk), thread * 0.42);
  veil = max(veil, thread * 0.42);

  // The sky in it, and the sun: a road of glitter.
  vec3 r = reflect(-eye, n);
  r.y = abs(r.y);
  float f = clamp(fres * 0.95, 0.0, 1.0);
  c = c * (1.0 - f) + skySeen(r) * f;
  veil = 1.0 - (1.0 - veil) * (1.0 - f);
  float hit = max(0.0, dot(r, uSun));
  // Only here and there does a ripple catch it.
  float wink = smoothstep(0.52, 0.74, texture2D(tNoise, p * 0.12 - d1 * 0.12 + uTime * 0.01).g + b.b * 0.18);
  float spark = pow(hit, 600.0) * 7.0 * wink + pow(hit, 40.0) * 0.07;
  c += uSunC * spark * sun * smoothstep(0.02, 0.2, depth);

  // Foam: how much comes with the current; its lace is drawn here.
  float much = texture2D(tFoam, onMap(p)).r;
  float shore = (1.0 - smoothstep(0.03, 0.3, vSoft)) * (0.1 + 0.36 * smoothstep(0.5, 4.0, s));
  // Breakers: lines of white that run in from the deep and die on the sand.
  if (uEvery > 0.0) {
    float isSea = 1.0 - smoothstep(0.5, 1.4, abs(vP.y - uSeaLevel));
    for (int i = 0; i < 2; i += 1) {
      float run = fract(uTime / uEvery + float(i) * 0.5 + (grain.r - 0.5) * 0.16 + sin(p.x * 0.05 + float(i)) * 0.05);
      float at = 1.5 * (1.0 - run) * (1.0 - run);
      float gap = depth - at;
      // Steep in front, trailing off behind.
      float crest = gap < 0.0 ? smoothstep(-0.07, 0.0, gap) : exp(-gap * 6.5);
      shore += crest * isSea * smoothstep(0.12, 0.5, run) * (1.0 - smoothstep(0.86, 1.0, run)) * 0.85;
    }
  }
  much = clamp(much + shore, 0.0, 1.0);
  float lace = mix(texture2D(tRip, (p - d1) * 0.13).a, texture2D(tRip, (p - d2) * 0.13 + 0.53).a, k);
  float fizz = mix(texture2D(tRip, (p - d1) * 0.37).a, texture2D(tRip, (p - d2) * 0.37 + 0.29).a, k);
  float web = lace * 0.6 + fizz * 0.4;
  // From far off, a web of threads would only shimmer.
  web = mix(web, grain.r * 0.5 + b.b * 0.5, smoothstep(60.0, 150.0, far) * 0.8);
  float foam = smoothstep(0.92 - much * 0.95, 1.18 - much * 0.72, web + 0.12);
  foam *= smoothstep(0.02, 0.12, much);
  foam = clamp(foam, 0.0, 0.94);
  vec3 white = mix(foamLight(n, sun), murkColor() * 3.2, murk * 0.5);
  c = mix(c, white, foam);
  veil = mix(veil, 1.0, foam);

  vec3 lit = rings(vec3(0.0), p);
  c += lit * 0.8;
  c += vec3(0.2, 0.42, 0.2) * waking(p) * 0.3;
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
void main() {
  ivec2 c = ivec2(position.xz);
  vec4 h = cellH(c);
  float soft;
  vec2 lean;
  float base = h.x + h.z;
  float y = max(base, levelOf(c, soft, lean));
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
void main() {
  // From behind it is only the back of the glass: the top hides it.
  if (vDeep < 0.02 || dot(cameraPosition - vP, vN) < 0.0) discard;
  float murk = texture2D(tM, onMap(vP.xz)).a;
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
  float line = 1.0 - smoothstep(0.05, 0.05 + 2.0 * w + 0.05, vDown);
  c += (uSkyLow * 0.55 + uSunC * 0.08) * line;
  float a = clamp(0.62 + 0.28 * (1.0 - exp(-vDeep * 0.4)) + murk * 0.2 + line * 0.3, 0.0, 0.97) * smoothstep(0.02, 0.1, vDeep);
  gl_FragColor = vec4(c, 1.0);
  ${TAIL}
  gl_FragColor = vec4(gl_FragColor.rgb * a, a);
}`;

const FALL_ROWS = 22;

const FALL_VERT = /* glsl */ `${FIELD}
uniform vec4 uSea;
uniform float uSeaLevel;
attribute vec3 way;
attribute float down;
varying vec3 vP;
varying float vMuch;
varying float vT;
varying float vAlong;
varying float vMurk;
void main() {
  ivec2 c = ivec2(position.xz);
  ivec2 o = way.x == 0.0 ? ivec2(1, 0) : ivec2(0, 1);
  float deep = 0.0;
  float level = -999.0;
  float out1 = 0.0;
  for (int i = -2; i <= 2; i += 1) {
    ivec2 e = clamp(c + o * i, ivec2(0), ivec2(CELLS - 1));
    vec4 h = cellH(e);
    float w = i == 0 ? 0.36 : abs(i) == 1 ? 0.22 : 0.1;
    deep += h.y * w;
    if (i == 0) level = h.x + h.y + h.z;
    out1 += max(0.0, dot(flowOf(e), way.xy)) * w;
  }
  int side = int(way.z + 0.5);
  // Where the sea itself is cut, it stands like glass.
  bool isSea = uSea[side] > 0.5 || texelFetch(tFirst, c, 0).x < uSeaLevel - 0.15;
  vMuch = isSea ? 0.0 : smoothstep(0.03, 0.55, deep) * smoothstep(0.02, 0.6, out1 + deep * 0.5);
  vMurk = texelFetch(tM, c, 0).a;
  float high = max(1.0, level - FLOOR + 1.6);
  // It falls as things fall: evenly in time, not in height.
  float g = 15.0;
  float all = sqrt(2.0 * high / g);
  vT = down * all;
  vec2 p = cornerOf(c);
  float push = 0.5 + out1 * 0.62;
  vAlong = way.x == 0.0 ? p.x : p.y;
  float wob = sin(vAlong * 1.7 + uTime * 2.0 - vT * 5.0) * 0.16 * vT;
  vP = vec3(p.x, level - deep * 0.35 - 0.5 * g * vT * vT, p.y);
  vP.xz += way.xy * (0.03 + push * vT + wob);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;

const FALL_FRAG = /* glsl */ `${FIELD}${LIGHT}${BODY}
varying vec3 vP;
varying float vMuch;
varying float vT;
varying float vAlong;
varying float vMurk;
void main() {
  if (vMuch < 0.02) discard;
  float t = vT;
  // Strings of water, drawn out longer as they fall.
  vec4 a = texture2D(tNoise, vec2(vAlong * 0.16, (t - uTime) * 0.34));
  vec4 b = texture2D(tNoise, vec2(vAlong * 0.47 + 0.3, (t - uTime * 1.06) * 0.72));
  vec4 e = texture2D(tNoise, vec2(vAlong * 1.3, (t - uTime * 1.02) * 0.95));
  float torn = a.r * 0.5 + b.g * 0.35 + e.b * 0.25;
  float thin = t * 0.34 + (1.0 - vMuch) * 0.4;
  float body = smoothstep(thin, thin + 0.24, torn + 0.18);
  float white = smoothstep(0.4, 0.62, a.r * 0.45 + b.g * 0.45 + e.r * 0.2 + t * 0.12);
  float sun = 0.75;
  vec3 c = mix(bodyOf(1.6, vMurk, sun) * 1.15, foamLight(vec3(0.0, 1.0, 0.0), sun) * 1.05, white * (0.2 + 0.7 * smoothstep(0.0, 0.6, t)));
  c = mix(c, c * murkColor() * 2.6, vMurk * 0.4);
  // It goes to mist before it lands.
  float low = smoothstep(FLOOR - 1.0, FLOOR + 6.5, vP.y);
  float alpha = body * mix(0.92, 0.6, smoothstep(0.0, 0.9, t)) * low * smoothstep(0.02, 0.25, vMuch);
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
  private readonly gone: { dispose(): void }[] = [];

  constructor(
    u: Shared,
    private readonly grid: Grid
  ) {
    const make = (vertexShader: string, fragmentShader: string) =>
      new ShaderMaterial({
        uniforms: {
          ...u,
          uSea: this.sea,
          uSeaLevel: this.level,
          uEvery: this.every,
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
    const top = make(TOP_VERT, TOP_FRAG);
    // What is behind a wave mustn't show through its front.
    top.depthWrite = true;
    const face = make(FACE_VERT, FACE_FRAG);
    const fall = make(FALL_VERT, FALL_FRAG);
    const edge = edgeGeometry(1);
    const long = edgeGeometry(FALL_ROWS);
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
    this.top.geometry = is ? this.grid.coarse : this.grid.fine;
  }

  dispose(): void {
    for (const g of this.gone) g.dispose();
  }
}
