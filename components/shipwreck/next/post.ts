import {
  DepthTexture,
  HalfFloatType,
  LinearFilter,
  Matrix4,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  UnsignedIntType,
  Vector2,
  Vector4,
  WebGLRenderTarget,
  type PerspectiveCamera,
  type WebGLRenderer,
} from "three";
import { LIGHT_GLSL, type SharedUniforms } from "./shared";

/**
 * From the drawn scene to the picture: her light hanging in the cold air
 * (worked out exactly along each line of sight and stopped by whatever it
 * meets, so it wraps round her), then glare, then a film's own curve,
 * grain and dark corners.
 */

const QUAD =
  "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
export const AIR_LAMPS = 9;

const AIR = /* glsl */ `
${LIGHT_GLSL}
varying vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uDepth;
uniform mat4 uInvProj;
uniform mat4 uCamWorld;
uniform vec4 uAir[${AIR_LAMPS}];
uniform vec3 uEye;
// Light from a point, gathered along a ray of this length.
float gather(vec3 o, vec3 d, float len, vec3 l) {
  vec3 q = l - o;
  float b = dot(q, d);
  float h = sqrt(max(dot(q, q) - b * b, 6.0));
  return (atan((len - b) / h) + atan(b / h)) / (h * (1.0 + h * h * 0.0009));
}
void main() {
  vec4 c = texture2D(uScene, vUv);
  float z = texture2D(uDepth, vUv).r;
  vec4 v = uInvProj * vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
  v.xyz /= v.w;
  float len = min(length(v.xyz), 4000.0);
  vec3 d = normalize(mat3(uCamWorld) * v.xyz);
  bool under = uEye.y < 0.0;
  if (under) len = min(len, 160.0);
  float s = 0.0;
  for (int i = 0; i < ${AIR_LAMPS}; i++) s += uAir[i].w * gather(uEye, d, len, uAir[i].xyz);
  // The haze lies low and in banks.
  float bank = 0.75 + 0.5 * texture2D(uNoise, d.xz * 0.6 + d.y * 0.4 + uTime * 0.001).r;
  vec3 tint = under ? vec3(0.05, 0.42, 0.36) : LAMP;
  c.rgb += tint * s * uPower * bank * (under ? 0.30 : 0.13);
  if (!under) {
    // A rocket lights far more of the haze than a lamp does.
    vec3 q = uFlashPos - uEye; float b = dot(q, d); float h = sqrt(max(dot(q, q) - b * b, 90.0));
    c.rgb += uFlash * (atan((len - b) / h) + atan(b / h)) / h * 0.55 * bank;
  }
  gl_FragColor = vec4(min(c.rgb, vec3(60.0)), 1.0);
}`;

const DOWN = /* glsl */ `
varying vec2 vUv; uniform sampler2D uTex; uniform vec2 uPx; uniform float uFirst;
vec3 s(vec2 o) {
  vec3 c = texture2D(uTex, vUv + o * uPx).rgb;
  if (uFirst > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(0.35, 1.6, l) / (1.0 + l * 0.12); }
  return c;
}
void main() {
  vec3 c = s(vec2(0.0)) * 0.125;
  c += (s(vec2(-1, -1)) + s(vec2(1, -1)) + s(vec2(-1, 1)) + s(vec2(1, 1))) * 0.125;
  c += (s(vec2(-2, 0)) + s(vec2(2, 0)) + s(vec2(0, -2)) + s(vec2(0, 2))) * 0.0625;
  c += (s(vec2(-2, -2)) + s(vec2(2, -2)) + s(vec2(-2, 2)) + s(vec2(2, 2))) * 0.03125;
  gl_FragColor = vec4(c, 1.0);
}`;

const UP = /* glsl */ `
varying vec2 vUv; uniform sampler2D uTex; uniform sampler2D uAdd; uniform vec2 uPx; uniform float uMix;
void main() {
  vec3 c = texture2D(uTex, vUv).rgb * 4.0;
  c += (texture2D(uTex, vUv + vec2(-1, 0) * uPx).rgb + texture2D(uTex, vUv + vec2(1, 0) * uPx).rgb + texture2D(uTex, vUv + vec2(0, -1) * uPx).rgb + texture2D(uTex, vUv + vec2(0, 1) * uPx).rgb) * 2.0;
  c += texture2D(uTex, vUv + vec2(-1, -1) * uPx).rgb + texture2D(uTex, vUv + vec2(1, -1) * uPx).rgb + texture2D(uTex, vUv + vec2(-1, 1) * uPx).rgb + texture2D(uTex, vUv + vec2(1, 1) * uPx).rgb;
  gl_FragColor = vec4(c / 16.0 * uMix + texture2D(uAdd, vUv).rgb, 1.0);
}`;

const FINAL = /* glsl */ `
varying vec2 vUv; uniform sampler2D uTex; uniform sampler2D uBloom; uniform float uTime; uniform float uFade; uniform float uExposure; uniform float uAspect;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// ACES, Hill's fit.
vec3 film(vec3 v) {
  const mat3 a = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  const mat3 b = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  v = a * v;
  v = (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081);
  return clamp(b * v, 0.0, 1.0);
}
void main() {
  vec2 q = vUv - 0.5;
  vec2 ca = q * dot(q, q) * 0.0035;
  vec3 c = vec3(texture2D(uTex, vUv + ca).r, texture2D(uTex, vUv).g, texture2D(uTex, vUv - ca).b);
  c += texture2D(uBloom, vUv).rgb * 0.085;
  c *= uExposure;
  float r = length(q * vec2(min(uAspect, 1.6), 1.0));
  c *= 1.0 - 0.42 * smoothstep(0.35, 1.0, r);
  c = film(c);
  c = pow(c, vec3(1.0 / 2.2));
  // Cold in the shadows, warm in the lights.
  float l = dot(c, vec3(0.3, 0.59, 0.11));
  c += mix(vec3(-0.006, 0.0, 0.010), vec3(0.008, 0.002, -0.006), smoothstep(0.05, 0.6, l));
  c += (hash(vUv * 913.0 + fract(uTime) * 37.0) - 0.5) * 0.022 * (1.0 - l * 0.6);
  gl_FragColor = vec4(c * uFade, 1.0);
}`;

const LEVELS = 6;

export interface Post {
  target: WebGLRenderTarget;
  air: Vector4[];
  exposure: { value: number };
  fade: { value: number };
  resize(w: number, h: number): void;
  render(gl: WebGLRenderer, camera: PerspectiveCamera): void;
  dispose(): void;
}

export function createPost(shared: SharedUniforms, samples = 4): Post {
  const hdr = (opt = {}) =>
    new WebGLRenderTarget(4, 4, {
      type: HalfFloatType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      depthBuffer: false,
      ...opt,
    });
  const target = hdr({ depthBuffer: true, samples });
  target.depthTexture = new DepthTexture(4, 4, UnsignedIntType);
  const lit = hdr();
  const down = Array.from({ length: LEVELS }, () => hdr());
  const up = Array.from({ length: LEVELS - 1 }, () => hdr());
  const pass = (fragmentShader: string, uniforms: ShaderMaterial["uniforms"]) =>
    new ShaderMaterial({
      vertexShader: QUAD,
      fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
  const air = Array.from({ length: AIR_LAMPS }, () => new Vector4());
  const airPass = pass(AIR, {
    ...shared,
    uScene: { value: target.texture },
    uDepth: { value: target.depthTexture },
    uInvProj: { value: new Matrix4() },
    uCamWorld: { value: new Matrix4() },
    uAir: { value: air },
    uEye: { value: null },
  });
  const downPass = pass(DOWN, {
    uTex: { value: null },
    uPx: { value: new Vector2() },
    uFirst: { value: 0 },
  });
  const upPass = pass(UP, {
    uTex: { value: null },
    uAdd: { value: null },
    uPx: { value: new Vector2() },
    uMix: { value: 1 },
  });
  const exposure = { value: 1 };
  const fade = { value: 1 };
  const finalPass = pass(FINAL, {
    uTex: { value: lit.texture },
    uBloom: { value: up[0].texture },
    uTime: shared.uTime,
    uFade: fade,
    uExposure: exposure,
    uAspect: { value: 1.6 },
  });
  const scene = new Scene();
  const quad = new Mesh(new PlaneGeometry(2, 2), airPass);
  quad.frustumCulled = false;
  scene.add(quad);
  const ortho = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const draw = (
    gl: WebGLRenderer,
    m: ShaderMaterial,
    to: WebGLRenderTarget | null
  ) => {
    quad.material = m;
    gl.setRenderTarget(to);
    gl.render(scene, ortho);
  };
  return {
    target,
    air,
    exposure,
    fade,
    resize(w, h) {
      target.setSize(w, h);
      lit.setSize(w, h);
      let bw = w;
      let bh = h;
      down.forEach((t, i) => {
        bw = Math.max(2, Math.round(bw / 2));
        bh = Math.max(2, Math.round(bh / 2));
        t.setSize(bw, bh);
        if (i < LEVELS - 1) up[i].setSize(bw, bh);
      });
      finalPass.uniforms.uAspect.value = w / h;
    },
    render(gl, camera) {
      airPass.uniforms.uInvProj.value.copy(camera.projectionMatrixInverse);
      airPass.uniforms.uCamWorld.value.copy(camera.matrixWorld);
      airPass.uniforms.uEye.value = camera.position;
      draw(gl, airPass, lit);
      let from = lit;
      down.forEach((t, i) => {
        downPass.uniforms.uTex.value = from.texture;
        downPass.uniforms.uPx.value.set(1 / from.width, 1 / from.height);
        downPass.uniforms.uFirst.value = i === 0 ? 1 : 0;
        draw(gl, downPass, t);
        from = t;
      });
      for (let i = LEVELS - 2; i >= 0; i -= 1) {
        upPass.uniforms.uTex.value = from.texture;
        upPass.uniforms.uAdd.value = down[i].texture;
        upPass.uniforms.uPx.value.set(1 / from.width, 1 / from.height);
        draw(gl, upPass, up[i]);
        from = up[i];
      }
      draw(gl, finalPass, null);
    },
    dispose() {
      for (const t of [target, lit, ...down, ...up]) t.dispose();
      target.depthTexture?.dispose();
      for (const m of [airPass, downPass, upPass, finalPass]) m.dispose();
      quad.geometry.dispose();
    },
  };
}
