import {
  BackSide,
  Mesh,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  type Texture,
  type Vector3,
  type WebGLRenderer,
} from "three";
import { GLOW, SUN_GLOW } from "./air";
import type { Mood } from "./look";

const FRAG = /* glsl */ `
uniform sampler2D uNoise;
uniform vec3 uZenith;
uniform vec3 uHaze;
uniform vec3 uSunC;
uniform vec3 uSun;
uniform vec3 uFloor;
uniform float uTime;
uniform float uClouds;
uniform float uNight;
uniform float uDisc;
varying vec3 vP;
${GLOW}
void main() {
  vec3 d = normalize(vP);
  float h = max(d.y, 0.0);
  float s = max(dot(d, uSun), 0.0);
  // Deep above, pale lower down, and the haze itself along the bottom.
  // Blue and peach make mauve: half way up it is a paler blue instead.
  float pale = dot(uHaze, vec3(0.3, 0.5, 0.2));
  vec3 mid = mix(uZenith * 1.5 + 0.03, vec3(0.72, 0.97, 1.12) * pale, mix(0.42, 0.12, uNight));
  vec3 c = mix(uZenith, mid, exp(-h * 3.1));
  c = mix(c, uHaze, exp(-h * 11.0));
  // The sun warms the sky round it.
  c = mix(c, uSunC * ${SUN_GLOW}, airGlow(s, h) * (1.0 - 0.6 * uNight));
  if (uNight > 0.02) {
    vec3 cell = floor(d * 170.0);
    float r = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    float dotty = smoothstep(0.55, 0.1, length(fract(d * 170.0) - 0.5));
    c += vec3(0.8, 0.9, 1.0) * step(0.9935, r) * dotty * smoothstep(0.04, 0.3, h) * uNight * 2.2 * (0.55 + 0.45 * sin(uTime * 2.0 + r * 900.0));
    // Curtains of light, very slow, finer towards their feet.
    float a = atan(d.z, d.x);
    float n = texture2D(uNoise, vec2(a * 0.34 + uTime * 0.0035, h * 0.12 + 0.2)).r;
    float ray = texture2D(uNoise, vec2(a * 2.6 + n * 0.3 + uTime * 0.004, 0.4)).r;
    float band = smoothstep(0.5, 0.72, n) * (0.45 + 1.1 * smoothstep(0.35, 0.7, ray)) * smoothstep(0.05, 0.2, h) * smoothstep(0.66, 0.24, h);
    c += mix(vec3(0.04, 0.75, 0.5), vec3(0.42, 0.14, 0.8), smoothstep(0.16, 0.5, h)) * band * uNight * 0.8;
  }
  // Two decks of cloud: big heaps, and thin streaks far above them.
  vec2 q = d.xz / (d.y + 0.12) * 0.062 + vec2(uTime * 0.0008, 0.0);
  vec2 bend = texture2D(uNoise, q * 0.7 + 0.11).rg - 0.5;
  vec2 e = q + bend * 0.12;
  float cl = texture2D(uNoise, e).r * 0.62 + texture2D(uNoise, e * 2.9 + 0.3).g * 0.26 + texture2D(uNoise, e * 8.0 + 0.7).r * 0.12;
  float edge = mix(0.7, 0.44, uClouds);
  float cover = smoothstep(edge, edge + 0.13, cl) * smoothstep(0.015, 0.12, d.y);
  // Lit from the sun's side, grey beneath.
  vec2 to = normalize(uSun.xz + 1e-4) * 0.02;
  float lit = texture2D(uNoise, e + to).r * 0.7 + texture2D(uNoise, (e + to) * 2.9 + 0.3).g * 0.3;
  float day = clamp(0.62 + (cl - lit) * 4.0 - 0.5 * smoothstep(edge + 0.06, edge + 0.32, cl), 0.0, 1.0);
  vec3 dark = mix(mix(uZenith, uHaze, 0.55), vec3(dot(uHaze, vec3(0.33))), 0.35) * 0.86;
  vec3 cloud = mix(dark, mix(vec3(1.12), uSunC * 1.2, 0.35 + 0.4 * pow(s, 3.0)), day);
  // A bright rim, near the sun.
  cloud += uSunC * pow(s, 10.0) * (1.0 - smoothstep(0.0, 0.7, cover)) * 0.9;
  c = mix(c, mix(cloud, uHaze, exp(-h * 7.0) * 0.75), cover * 0.92 * (1.0 - uNight));
  float wisp = texture2D(uNoise, d.xz / (d.y + 0.3) * vec2(0.05, 0.16) + bend * 0.1 + uTime * 0.0004).g;
  c = mix(c, mix(vec3(1.05), uSunC, 0.3), smoothstep(0.5, 0.82, wisp) * smoothstep(0.1, 0.4, d.y) * 0.4 * uClouds * (1.0 - cover) * (1.0 - uNight));
  c += uSunC * uDisc * (smoothstep(0.99925, 0.9996, s) * 14.0 + pow(s, 900.0) * 1.6) * (1.0 - cover * 0.75);
  // For the light on things: the ground under the sky, a hard line between.
  // That line is what makes chrome look like chrome.
  if (uDisc < 0.5) {
    c += uSunC * pow(s, 260.0) * 7.0 * (1.0 - uNight);
    vec3 low = mix(uFloor * 0.55, uFloor * 0.2, smoothstep(0.0, -0.75, d.y)) * mix(1.0, 0.5, uNight);
    c = mix(c, low, smoothstep(0.012, -0.012, d.y));
  }
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export interface Sky {
  mesh: Mesh;
  /** The sky as light and shine on everything. */
  env: Texture;
  /** Takes the mood's colours. */
  set(): void;
  /** Takes its light again, once it has changed. */
  bake(): void;
  update(t: number, eye: Vector3): void;
  dispose(): void;
}

export function makeSky(
  mood: Mood,
  noise: Texture,
  renderer: WebGLRenderer
): Sky {
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      uNoise: { value: noise },
      uZenith: { value: mood.zenith },
      uHaze: { value: mood.horizon },
      uSunC: { value: mood.sun },
      uSun: { value: mood.sunWay },
      uFloor: { value: mood.sandHigh },
      uTime: { value: 0 },
      uClouds: { value: 0 },
      uNight: { value: 0 },
      uDisc: { value: 0 },
    },
    vertexShader: `varying vec3 vP;
void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: FRAG,
  });
  const u = material.uniforms;
  const geometry = new SphereGeometry(2400, 32, 24);
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -5;
  // The same sky again, in a room of its own, to take the light from.
  const twin = new Mesh(geometry, material);
  const room = new Scene();
  room.add(twin);
  const pmrem = new PMREMGenerator(renderer);
  const take = () => {
    // Without the sun's own disc: that is the sun.
    u.uDisc.value = 0;
    const target = pmrem.fromScene(room, 0, 1, 5000, { size: 256 });
    u.uDisc.value = 1;
    return target;
  };
  const set = () => {
    u.uClouds.value = mood.clouds;
    u.uNight.value = mood.night;
  };
  set();
  let target = take();
  return {
    mesh,
    get env() {
      return target.texture;
    },
    set,
    bake() {
      const old = target;
      target = take();
      old.dispose();
    },
    update(t, eye) {
      u.uTime.value = t;
      mesh.position.set(eye.x, 0, eye.z);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      target.dispose();
      pmrem.dispose();
    },
  };
}
