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
import type { Mood } from "./look";

const FRAG = /* glsl */ `
uniform sampler2D uNoise;
uniform vec3 uZenith;
uniform vec3 uHaze;
uniform vec3 uSunC;
uniform vec3 uSun;
uniform float uTime;
uniform float uClouds;
uniform float uNight;
uniform float uDisc;
varying vec3 vP;
void main() {
  vec3 d = normalize(vP);
  float h = max(d.y, 0.0);
  float s = max(dot(d, uSun), 0.0);
  float low = exp(-h * 5.5);
  vec3 c = mix(uZenith, uHaze, low);
  // The sun warms the sky round it.
  c = mix(c, uSunC, (0.55 * pow(s, 6.0) * exp(-h * 2.6) + 0.35 * pow(s, 40.0)) * (1.0 - 0.6 * uNight));
  if (uNight > 0.02) {
    vec3 cell = floor(d * 170.0);
    float r = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    float dotty = smoothstep(0.55, 0.1, length(fract(d * 170.0) - 0.5));
    c += vec3(0.8, 0.9, 1.0) * step(0.9935, r) * dotty * smoothstep(0.04, 0.3, h) * uNight * (0.55 + 0.45 * sin(uTime * 2.0 + r * 900.0));
    // Curtains of light, very slow.
    float a = atan(d.z, d.x);
    float n = texture2D(uNoise, vec2(a * 0.34 + uTime * 0.0035, h * 0.12 + 0.2)).r;
    float band = smoothstep(0.52, 0.72, n) * smoothstep(0.06, 0.22, h) * smoothstep(0.62, 0.26, h);
    c += mix(vec3(0.05, 0.65, 0.5), vec3(0.35, 0.16, 0.7), smoothstep(0.16, 0.5, h)) * band * uNight * 0.6;
  }
  vec2 q = d.xz / (d.y + 0.16) * 0.085 + vec2(uTime * 0.0009, 0.0);
  float cl = texture2D(uNoise, q).r * 0.66 + texture2D(uNoise, q * 2.7 + 0.3).g * 0.34;
  float edge = mix(0.72, 0.42, uClouds);
  float cover = smoothstep(edge, edge + 0.2, cl) * smoothstep(0.02, 0.17, d.y);
  float lit = texture2D(uNoise, q + uSun.xz * 0.018).r;
  vec3 cloud = mix(mix(uHaze, uZenith, 0.35) * 0.82, mix(vec3(1.0), uSunC, 0.45), clamp(0.55 + (cl - lit) * 3.2 + 0.4 * pow(s, 3.0), 0.0, 1.0));
  c = mix(c, cloud, cover * 0.85 * (1.0 - uNight));
  c += uSunC * uDisc * (smoothstep(0.99935, 0.99965, s) * 5.0 + pow(s, 700.0) * 0.8) * (1.0 - cover * 0.7);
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
    const target = pmrem.fromScene(room, 0, 1, 5000, { size: 128 });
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
