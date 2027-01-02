import {
  BufferAttribute,
  BufferGeometry,
  type Color,
  Mesh,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  type IUniform,
} from "three";
import { FRONT } from "../engine/layout";
import { dice } from "./detail";
import { OVER, SHINE } from "./stuff";

/** The painted sky, and everything in the air: clouds, snow, smoke and glow. */

const NOISE = /* glsl */ `
float h(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 91.37); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
`;

const SKY_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const SKY_FRAG = /* glsl */ `
varying vec2 vUv;
uniform vec3 uTop, uMid, uLow;
uniform vec4 uMoon, uWish;
uniform float uStars, uCloud, uDrift, uAurora, uFlash, uNight, uTwos;
uniform vec2 uFlashAt;
${NOISE}
float wool(vec2 p){
  float v = n(p) * 0.5 + n(p * 2.1 + 7.0) * 0.27 + n(p * 4.3 + 3.0) * 0.15;
  return v + n(p * 11.0) * 0.08;
}
/** Two sheets of cotton wool, one behind the other; y is how thick. */
float sheet(vec2 q, float s, float go, float cover){
  float v = wool(vec2(q.x * s - go, q.y * s * 2.1));
  float low = smoothstep(0.30, 0.46, vUv.y) * 0.16 + (1.0 - smoothstep(0.5, 0.95, vUv.y)) * 0.12;
  return smoothstep(0.80 - cover * 0.52, 0.98 - cover * 0.42, v + low * cover);
}
void main(){
  vec2 q = vUv * vec2(1.806, 1.0);
  // Brushed on, not blended.
  float y = vUv.y + n(vec2(vUv.x*9.0, vUv.y*120.0))*0.03 + n(vec2(vUv.x*30.0, vUv.y*420.0))*0.014 - 0.02;
  vec3 c = mix(uLow, uMid, smoothstep(0.34, 0.50, y));
  c = mix(c, uTop, smoothstep(0.46, 0.68, y));

  // Stars, each with its own time to twinkle.
  vec2 g = vUv*vec2(190.0, 105.0); vec2 i = floor(g); vec2 f = fract(g) - 0.5;
  float s = h(i);
  vec2 off = vec2(h(i+3.0)-0.5, h(i+7.0)-0.5) * 0.7;
  float big = h(i + 1.0);
  float star = smoothstep(0.05 + 0.13 * big * big, 0.0, length(f - off));
  star *= 0.75 + 0.25 * sin(uTwos * (1.0 + big * 2.0) + s * 40.0);
  float dust = smoothstep(0.35, 0.8, n(q * 4.0 + vec2(q.y * 5.0, 0.0)));
  c += star * step(0.90 - dust * 0.06, s) * smoothstep(0.42, 0.56, y) * mix(vec3(0.75,0.85,1.0), vec3(1.0,0.86,0.66), h(i+5.0)) * 1.15 * uStars;
  c += vec3(0.10, 0.13, 0.22) * dust * 0.32 * uStars * smoothstep(0.45, 0.62, y);

  // The moon: a paper lantern with seas on it.
  vec2 m = (vUv - uMoon.xy) * vec2(1.806, 1.0);
  float r = length(m);
  float shine = exp(-max(0.0, r - uMoon.z) * 13.0) * 0.55 + exp(-max(0.0, r - uMoon.z) * 42.0) * 0.5;
  vec2 o = m / uMoon.z;
  float seas = smoothstep(0.5, 0.68, n(o * 1.7 + 4.2) * 0.72 + n(o * 4.6 + 1.0) * 0.28);
  float grain = n(o * 26.0);
  vec3 face = mix(vec3(1.0, 0.93, 0.76), vec3(0.79, 0.74, 0.66), seas * 0.75) * (0.93 + grain * 0.12);
  face *= 0.72 + 0.34 * sqrt(max(0.0, 1.0 - dot(o, o) * 0.86));
  float disc = smoothstep(uMoon.z, uMoon.z * 0.985, r);
  c += vec3(0.34, 0.40, 0.56) * shine * uMoon.w;
  c = mix(c, face * 1.12, disc * smoothstep(0.1, 0.6, uMoon.w) * (0.35 + 0.65 * uMoon.w));

  // A shooting star.
  if (uWish.x >= 0.0) {
    vec2 way = normalize(vec2(uWish.w, -0.42));
    vec2 d = (vUv - uWish.yz) * vec2(1.806, 1.0) - way * uWish.x * 0.2;
    float along = dot(d, -way);
    float side = abs(dot(d, vec2(way.y, -way.x)));
    float tail = smoothstep(0.085, 0.0, along) * step(0.0, along);
    c += vec3(0.95, 0.95, 0.85) * tail * smoothstep(0.0011 * (1.0 - along * 9.0) + 0.0002, 0.0, side) * sin(uWish.x * 3.1416) * 1.8;
  }

  // Northern lights: curtains with the light coming up through them.
  if (uAurora > 0.01) {
    vec3 all = vec3(0.0);
    for (int k = 0; k < 3; k += 1) {
      float a = float(k);
      float t = uNight * (0.035 + a * 0.012);
      float fold = n(vec2(q.x * (2.6 + a) + t * 3.0, a * 9.0 + t)) * 0.16 + n(vec2(q.x * (8.0 + a * 2.0) - t * 4.0, a * 5.0)) * 0.05;
      float foot = 0.475 + a * 0.042 + fold;
      float up = vUv.y - foot;
      float ray = 0.5 + 0.5 * n(vec2(q.x * 95.0 + fold * 260.0, uNight * 0.3 + a * 7.0));
      ray *= 0.45 + 0.55 * n(vec2(q.x * 13.0 - t * 9.0 + fold * 30.0, a));
      float body = smoothstep(-0.012, 0.012, up) * exp(-max(0.0, up) * (11.0 + a * 3.0));
      vec3 tone = mix(vec3(0.10, 0.95, 0.52), vec3(0.45, 0.25, 0.95), smoothstep(0.02, 0.17, up));
      all += tone * body * ray * (0.95 - a * 0.22);
    }
    c += all * uAurora * 0.95;
  }

  // Clouds, lit from wherever the light is.
  float far = sheet(q, 3.4, uDrift * 0.018, uCloud);
  float near = sheet(q + 4.0, 2.1, uDrift * 0.034, uCloud * 0.92);
  float at = exp(-r * 4.5) * uMoon.w;
  float edge = wool(vec2(q.x * 3.4 - uDrift * 0.018, q.y * 7.1 + 0.16)) - wool(vec2(q.x * 3.4 - uDrift * 0.018, q.y * 7.1));
  vec3 dark = mix(uMid, uLow, 0.42);
  vec3 lightC = mix(uLow, vec3(0.86, 0.88, 0.95), 0.25);
  float strike = uFlash * exp(-length((vUv - uFlashAt) * vec2(2.2, 2.6)) * 3.4);
  vec3 fc = mix(dark, lightC, clamp(0.25 + edge * -2.4 + at * 1.5, 0.0, 1.0)) + vec3(0.62, 0.66, 0.95) * strike * 1.5;
  c = mix(c, fc, far * 0.82);
  float edge2 = wool(vec2(q.x * 2.1 + 8.4 - uDrift * 0.034, (q.y + 4.0) * 4.41 + 0.2)) - wool(vec2(q.x * 2.1 + 8.4 - uDrift * 0.034, (q.y + 4.0) * 4.41));
  vec3 nc = mix(dark * 0.66, lightC * 0.8, clamp(0.16 + edge2 * -2.2 + at, 0.0, 1.0)) + vec3(0.55, 0.58, 0.9) * strike * 0.8;
  c = mix(c, nc, near * 0.86);
  // A bolt a long way off, as thin as thread, behind the hills.
  float bx = uFlashAt.x + (n(vec2(vUv.y * 60.0, uFlashAt.x * 91.0)) - 0.5) * 0.018 + (n(vec2(vUv.y * 190.0, 3.0)) - 0.5) * 0.006;
  float bolt = smoothstep(0.0007, 0.0, abs(vUv.x - bx)) * step(vUv.y, uFlashAt.y + 0.05) * smoothstep(0.55, 1.0, uFlash);
  c += vec3(0.95, 0.9, 0.8) * bolt * 0.9;
  gl_FragColor = vec4(c, -26.0);
}`;

type Shared = Readonly<Record<string, IUniform>>;

export function buildSky(weather: Shared): Mesh {
  const mat = new ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    depthWrite: false,
  });
  Object.assign(mat.uniforms, weather);
  const sky = new Mesh(new PlaneGeometry(112, 62), mat);
  sky.position.set(9.1, 9, -26);
  // Last of the solid things: only where there is nothing in front of it.
  sky.renderOrder = 10;
  return sky;
}

/** In front of a room, and not of the roof or the night. */
const INDOORS = /* glsl */ `
float indoors(vec2 p){
  float two = smoothstep(-0.42, -0.16, p.x) * smoothstep(18.62, 18.36, p.x) * smoothstep(-0.3, -0.04, p.y) * smoothstep(5.72, 5.5, p.y);
  float top = smoothstep(1.2, 1.44, p.x) * smoothstep(17.0, 16.76, p.x) * smoothstep(5.3, 5.5, p.y) * smoothstep(8.42, 8.2, p.y);
  return max(two, top);
}
/** Where the line from your eye to it goes through the front of the house. */
vec2 through(vec3 p){
  float k = (${FRONT.toFixed(2)} - cameraPosition.z) / (p.z - cameraPosition.z);
  return mix(cameraPosition.xy, p.xy, k);
}`;

/** Snow, as soft dots; drawn out along its way when it blows. */
export function buildSnow(
  many: number,
  weather: Shared
): { points: Points; uniforms: { uScale: IUniform } } {
  const g = new BufferGeometry();
  const roll = dice(99);
  const a = new Float32Array(many * 3);
  const b = new Float32Array(many * 3);
  for (let i = 0; i < many; i += 1) {
    a[i * 3] = roll() * 54;
    a[i * 3 + 1] = roll() * 22;
    // Most of it behind the house and beside it, and a few big ones near.
    a[i * 3 + 2] = i % 3 ? -12 + roll() * 11 : 1.6 + roll() * 9;
    b[i * 3] = roll() * 6.3;
    b[i * 3 + 1] = 0.5 + roll() * 0.9;
    b[i * 3 + 2] = (i + 0.5) / many;
  }
  g.setAttribute("position", new BufferAttribute(a, 3));
  g.setAttribute("way", new BufferAttribute(b, 3));
  const uniforms = { uScale: { value: 1 } };
  const mat = new ShaderMaterial({
    ...OVER,
    vertexShader: /* glsl */ `
attribute vec3 way;
uniform float uDown, uAcross, uSnow, uFlake, uScale, uNight, uWind;
varying float vA; varying vec2 vWay;
${INDOORS}
void main(){
  vec3 p = position;
  p.y = mod(p.y - uDown * 1.1 * way.y, 22.0) - 5.0;
  p.x = mod(p.x + uAcross * (0.7 + way.y * 0.6) + sin(uNight * 0.6 * way.y + way.x) * 0.35, 54.0) - 18.0;
  // None of it falls indoors, and none of it is seen in front of a room.
  float is = p.z > ${FRONT.toFixed(2)} ? 1.0 - indoors(through(p)) : 1.0 - step(-0.9, p.x) * step(p.x, 19.1) * step(p.y, 9.9) * step(-1.9, p.z);
  is *= smoothstep(way.z - 0.02, way.z + 0.02, uSnow);
  vec4 v = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * v;
  float near = p.z > 1.0 ? 0.8 : 1.0;
  gl_PointSize = is < 0.02 ? 0.0 : way.y * uFlake * uScale * 0.235 * near * (1.0 + uWind * 0.9) / -v.z;
  vA = is * 0.9;
  vWay = normalize(vec2(uWind * 2.6, 0.9));
}`,
    fragmentShader: /* glsl */ `
uniform float uWind;
varying float vA; varying vec2 vWay;
void main(){
  vec2 q = gl_PointCoord - 0.5;
  vec2 w = vec2(dot(q, vWay), dot(q, vec2(-vWay.y, vWay.x)) * (1.0 + uWind * 2.2));
  float r = length(w);
  gl_FragColor = vec4(vec3(0.80, 0.87, 1.0) * 0.92, vA * smoothstep(0.5, 0.16, r) * (1.0 - uWind * 0.25));
}`,
  });
  Object.assign(mat.uniforms, weather, uniforms);
  const points = new Points(g, mat);
  points.frustumCulled = false;
  points.renderOrder = 12;
  return { points, uniforms };
}

/** Somewhere a lamp burns out of doors. */
export interface Glow {
  at: readonly [number, number, number];
  /** How wide it shines, and how strongly. */
  size: number;
  power: number;
  /** It hangs this far below its hook, and swings. */
  hang?: number;
}

/** The light round lamps out in the cold: wider and softer in a mist. */
export function buildGlows(
  glows: readonly Glow[],
  weather: Shared,
  scale: IUniform
): Points {
  const g = new BufferGeometry();
  g.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(glows.flatMap((o) => [...o.at])), 3)
  );
  g.setAttribute(
    "way",
    new BufferAttribute(
      new Float32Array(glows.flatMap((o) => [o.size, o.power, o.hang ?? 0])),
      3
    )
  );
  const mat = new ShaderMaterial({
    ...SHINE,
    vertexShader: /* glsl */ `
attribute vec3 way;
uniform float uScale, uMist, uWind, uTwos;
varying float vA;
${INDOORS}
void main(){
  vec3 p = position;
  p.x += way.z * uWind * (0.35 + 0.65 * sin(uTwos * 2.9 + p.x));
  p.z += 0.12;
  vec4 v = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * v;
  gl_PointSize = min(500.0, way.x * (1.0 + uMist * 0.9) * uScale * 2.99 / -v.z);
  vA = way.y * (1.0 + uMist * 0.55) * (1.0 - 0.06 * uWind * sin(uTwos * 11.0 + p.x * 3.0));
}`,
    fragmentShader: /* glsl */ `
varying float vA;
void main(){
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float a = pow(max(0.0, 1.0 - r), 2.6);
  gl_FragColor = vec4(vec3(1.0, 0.58, 0.22) * a * vA, 1.0);
}`,
  });
  Object.assign(mat.uniforms, weather, { uScale: scale });
  const points = new Points(g, mat);
  points.frustumCulled = false;
  points.renderOrder = 13;
  return points;
}

const PUFFS = 22;

/** Smoke from two chimney pots: tufts of wool that grow, lean and come apart. */
export function buildSmoke(
  from: readonly (readonly [number, number, number])[],
  weather: Shared,
  scale: IUniform
): Points {
  const g = new BufferGeometry();
  const roll = dice(41);
  const pos: number[] = [];
  const way: number[] = [];
  from.forEach((at, j) => {
    for (let i = 0; i < PUFFS; i += 1) {
      pos.push(...at);
      way.push((i + j * 0.5) / PUFFS, roll(), 0.75 + roll() * 0.5);
    }
  });
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("way", new BufferAttribute(new Float32Array(way), 3));
  const mat = new ShaderMaterial({
    ...OVER,
    vertexShader: /* glsl */ `
attribute vec3 way;
uniform float uScale, uTwos, uWind;
varying float vT; varying float vSeed;
void main(){
  float t = fract(way.x + uTwos * 0.075);
  vT = t; vSeed = way.y;
  vec3 p = position;
  float bend = 0.16 + uWind * 1.5;
  p.y += t * mix(3.4, 1.15, min(1.0, uWind * 1.15)) + 0.02;
  p.x += bend * t * t * 3.0 + bend * t * 0.9 + sin(t * 9.0 + way.y * 2.0 - uTwos * 0.5) * 0.11 * t;
  vec4 v = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * v;
  gl_PointSize = (0.2 + t * 1.15) * way.z * uScale * 2.99 / -v.z;
}`,
    fragmentShader: /* glsl */ `
uniform vec3 uLow, uOutKey, uMid;
uniform float uTwos;
varying float vT; varying float vSeed;
${NOISE}
void main(){
  vec2 q = gl_PointCoord - 0.5; q.y = -q.y;
  float turn = vSeed * 6.0 + vT * 1.2;
  vec2 w = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * q;
  float tuft = n(w * 6.0 + vSeed * 30.0) * 0.6 + n(w * 15.0 + vSeed * 9.0) * 0.28 + n(w * 34.0) * 0.14;
  float r = length(q) * 2.0;
  float a = smoothstep(1.0, 0.25, r + (0.55 - tuft) * 0.95);
  a *= smoothstep(0.0, 0.06, vT) * pow(1.0 - vT, 1.35);
  float up = clamp(0.5 + q.y * 1.3 - q.x * 0.5 + (tuft - 0.5) * 0.7, 0.0, 1.0);
  vec3 c = mix(mix(uMid, uLow, 0.4) * 0.8, uLow * 0.9 + uOutKey * 0.75, up);
  c += vec3(0.5, 0.2, 0.06) * smoothstep(0.16, 0.0, vT);
  gl_FragColor = vec4(c, a * 0.62);
}`,
  });
  Object.assign(mat.uniforms, weather, { uScale: scale });
  const points = new Points(g, mat);
  points.frustumCulled = false;
  points.renderOrder = 11;
  return points;
}

/** A soft pool of light: a lamp's halo in the air. */
export function buildHalo(color: Color, size: number): Mesh {
  const mat = new ShaderMaterial({
    ...SHINE,
    uniforms: { uColor: { value: color }, uPower: { value: 1 } },
    vertexShader: SKY_VERT,
    fragmentShader: `varying vec2 vUv; uniform vec3 uColor; uniform float uPower; void main(){ float r = length(vUv-0.5)*2.0; float a = pow(max(0.0,1.0-r),2.4); gl_FragColor = vec4(uColor*a*uPower, a*0.25); }`,
  });
  return new Mesh(new PlaneGeometry(size, size), mat);
}

const MOTES = 260;

/**
 * Dust in the lamplight, indoors. It is the same round every lamp, whatever
 * stands under it and whoever is hiding there.
 */
export function buildMotes(
  lamps: readonly (readonly [number, number, number])[],
  weather: Shared,
  scale: IUniform
): { points: Points; power: IUniform } {
  const g = new BufferGeometry();
  const roll = dice(7);
  const pos: number[] = [];
  const way: number[] = [];
  for (let i = 0; i < MOTES; i += 1) {
    const [x, y, z] = lamps[i % lamps.length];
    pos.push(x, y, z);
    way.push(roll(), roll(), roll());
  }
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("way", new BufferAttribute(new Float32Array(way), 3));
  const power = { value: 0 };
  const mat = new ShaderMaterial({
    ...SHINE,
    vertexShader: /* glsl */ `
attribute vec3 way;
uniform float uScale, uNight, uPower;
varying float vA;
void main(){
  float t = uNight * 0.05;
  vec3 o = vec3(
    (way.x - 0.5) * 3.0 + sin(t * (1.0 + way.y) + way.z * 40.0) * 0.35,
    -fract(way.y + t * 0.16 * (0.4 + way.x)) * 2.0 + 0.15,
    (way.z - 0.5) * 1.5 + cos(t * 1.3 + way.x * 30.0) * 0.2);
  vec3 p = position + o;
  vec4 v = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * v;
  // Turning over as it goes: seen, and then not.
  float turn = 0.5 + 0.5 * sin(uNight * (0.5 + way.y) + way.x * 50.0);
  vA = turn * turn * uPower * 0.55 / (0.5 + dot(o, o) * 1.3) * smoothstep(0.15, -0.1, o.y) * smoothstep(-1.85, -1.5, o.y);
  gl_PointSize = (0.014 + 0.018 * way.x) * uScale * 2.99 / -v.z;
}`,
    fragmentShader: /* glsl */ `
varying float vA;
void main(){
  float r = length(gl_PointCoord - 0.5) * 2.0;
  gl_FragColor = vec4(vec3(1.0, 0.78, 0.5), vA * smoothstep(1.0, 0.1, r));
}`,
  });
  Object.assign(mat.uniforms, weather, { uScale: scale, uPower: power });
  const points = new Points(g, mat);
  points.frustumCulled = false;
  points.renderOrder = 14;
  return { points, power };
}
