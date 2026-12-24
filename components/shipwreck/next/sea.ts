import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  DoubleSide,
  Group,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type WebGLRenderer,
} from "three";
import { LIGHT_GLSL, type SharedUniforms } from "./shared";

/**
 * A flat calm that answers her. A height field (the wave equation on the
 * GPU, 640 m square, following the ship) is pushed by everything that
 * touches the water: the hull going under, a funnel coming down, the stern
 * falling back. It carries foam and churned, airy water with it. The
 * surface mirrors the scene (a second drawing from under the sea), lets you
 * see down through it to her lit portholes, and shows her light in the foam.
 */

const GRID = 512;
export const SEA_SPAN = 640;
const CELL = SEA_SPAN / GRID;
export const MAX_SPLATS = 28;

/** A push on the water: place, radius, how hard, and foam, churn made. */
export interface Splat {
  x: number;
  z: number;
  r: number;
  push: number;
  foam: number;
  churn: number;
}

const QUAD =
  "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

const STEP = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uPrev;
uniform vec2 uShift;
uniform float uDt;
uniform vec4 uSplat[${MAX_SPLATS}];
uniform vec2 uSplatB[${MAX_SPLATS}];
uniform int uCount;
void main() {
  vec2 px = vec2(${(1 / GRID).toFixed(8)});
  vec2 uv = vUv + uShift;
  vec4 c = texture2D(uPrev, uv);
  vec4 l = texture2D(uPrev, uv - vec2(px.x, 0.0));
  vec4 r = texture2D(uPrev, uv + vec2(px.x, 0.0));
  vec4 d = texture2D(uPrev, uv - vec2(0.0, px.y));
  vec4 u = texture2D(uPrev, uv + vec2(0.0, px.y));
  float lap = l.r + r.r + d.r + u.r - 4.0 * c.r;
  float v = c.g + lap * ${(((9 * 9) / (CELL * CELL)) as number).toFixed(4)} * uDt;
  v *= 1.0 - 0.32 * uDt;
  // A little stiffness, so a push does not leave a hollow behind.
  v -= c.r * 0.35 * uDt;
  float h = c.r + v * uDt;
  vec4 blur = 0.25 * (l + r + d + u);
  float foam = mix(c.b, blur.b, 1.1 * uDt) * (1.0 - 0.12 * uDt);
  foam = max(0.0, foam - 0.012 * uDt);
  float churn = mix(c.a, blur.a, 2.4 * uDt) * (1.0 - 0.075 * uDt);
  vec2 w = (vUv - 0.5) * ${SEA_SPAN.toFixed(1)};
  for (int i = 0; i < ${MAX_SPLATS}; i++) {
    if (i >= uCount) break;
    vec4 s = uSplat[i];
    vec2 q = (w - s.xy) / s.z;
    float g = exp(-dot(q, q));
    v += s.w * g * uDt;
    foam += uSplatB[i].x * g * uDt;
    churn += uSplatB[i].y * g * uDt;
  }
  // Nothing comes back from the edge.
  vec2 e = abs(vUv - 0.5) * 2.0;
  float edge = 1.0 - smoothstep(0.86, 1.0, max(e.x, e.y));
  gl_FragColor = vec4(clamp(h, -5.0, 7.0), clamp(v, -24.0, 24.0), min(foam, 1.6), min(churn, 1.6)) * mix(0.9, 1.0, edge);
}`;

const VERT = /* glsl */ `
uniform sampler2D uField;
uniform vec2 uCentre;
uniform mat4 uMirrorProj;
varying vec3 vW;
varying vec4 vM;
varying vec2 vF;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vF = (w.xz - uCentre) / ${SEA_SPAN.toFixed(1)} + 0.5;
  vec2 e = abs(vF - 0.5) * 2.0;
  float inside = 1.0 - smoothstep(0.8, 0.95, max(e.x, e.y));
  float h = inside > 0.0 ? texture2D(uField, vF).r * inside : 0.0;
  vM = uMirrorProj * vec4(w.x, 0.0, w.z, 1.0);
  w.y += h;
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
${LIGHT_GLSL}
uniform sampler2D uField;
uniform sampler2D uReflect;
uniform vec2 uCentre;
varying vec3 vW;
varying vec4 vM;
varying vec2 vF;
vec2 ripple(vec2 p, float t) {
  vec2 a = texture2D(uNoise, p * 0.0215 + vec2(t * 0.0060, t * 0.0021)).rg - 0.5;
  vec2 b = texture2D(uNoise, p.yx * 0.0083 - vec2(t * 0.0026, t * 0.0037)).gb - 0.5;
  vec2 c = texture2D(uNoise, p * 0.092 - vec2(t * 0.011, -t * 0.014)).br - 0.5;
  return a * 0.55 + b * 0.75 + c * 0.35;
}
void main() {
  if (uMirror > 0.5) discard;
  vec3 V = cameraPosition - vW;
  float dist = length(V);
  V /= dist;
  vec2 e = abs(vF - 0.5) * 2.0;
  float inside = 1.0 - smoothstep(0.75, 0.93, max(e.x, e.y));
  vec4 f = texture2D(uField, vF) * inside;
  vec2 px = vec2(${(1 / GRID).toFixed(8)}, 0.0);
  float hx = texture2D(uField, vF + px.xy).r - texture2D(uField, vF - px.xy).r;
  float hz = texture2D(uField, vF + px.yx).r - texture2D(uField, vF - px.yx).r;
  vec2 slope = vec2(hx, hz) * inside / ${(2 * CELL).toFixed(4)};
  float far = exp(-dist * 0.0011);
  // Cat's-paws: patches where the calm is broken, and glassy lanes.
  float paws = smoothstep(0.35, 0.75, texture2D(uNoise, vW.xz * 0.0011 + uTime * 0.0004).g);
  vec2 rip = ripple(vW.xz, uTime) * (0.055 + 0.075 * paws + 0.25 * min(f.a, 1.0)) * mix(0.35, 1.0, far);
  vec3 N = normalize(vec3(-slope.x - rip.x, 1.0, -slope.y - rip.y));

  vec3 glow = envLight(vW);
  float lace = texture2D(uNoise, vW.xz * 0.045 + f.a * 0.03).r;
  float fine = texture2D(uNoise, vW.xz * 0.19 + uTime * 0.004).g;
  float foam = smoothstep(0.62, 0.05, lace * 0.75 + fine * 0.45 - min(f.b, 0.7) * 1.08 + 0.08) * smoothstep(0.02, 0.2, f.b);
  foam = clamp(foam, 0.0, 1.0) * clamp(0.35 + f.b, 0.0, 1.0);

  if (cameraPosition.y < vW.y) {
    // From below: a bright window overhead, a mirror of the deep beyond.
    vec3 T = refract(-V, -N, 1.333);
    float win = dot(T, T) > 0.5 ? 1.0 : 0.0;
    vec3 c = seaColour(vW - vec3(0.0, 3.0, 0.0)) * 1.6;
    c += win * (glow * 0.10 + vec3(0.002, 0.005, 0.008));
    c += pow(max(0.0, 1.0 - abs(N.y - 0.985) * 60.0), 4.0) * glow * 0.2;
    c = mix(c, glow * vec3(0.10, 0.2, 0.2), foam);
    gl_FragColor = vec4(throughSea(c, vW - vec3(0.0, 0.01, 0.0)), 1.0);
    return;
  }

  float cosT = max(0.0, dot(N, V));
  float F = 0.02 + 0.98 * pow(1.0 - cosT, 5.0);
  F = mix(F, 0.92, smoothstep(700.0, 5000.0, dist) * 0.5);
  // The mirror, broken up by the ripples: long down the view, narrow across.
  vec2 base = vM.xy / vM.w;
  vec2 off = N.xz * vec2(0.22, 0.5) * mix(1.0, 0.45, 1.0 - far);
  vec3 vd = normalize(vec3(V.x, 0.0, V.z));
  float along = dot(vec2(N.x, N.z), vd.xz);
  float across = dot(vec2(N.x, N.z), vec2(-vd.z, vd.x));
  vec3 refl = vec3(0.0);
  float jitter = texture2D(uNoise, gl_FragCoord.xy / 256.0).a;
  for (int i = 0; i < 5; i++) {
    float k = (float(i) + jitter) / 5.0;
    vec2 at = base + vec2(across * 0.30, -abs(along) * 0.62 - along * 0.25) * (0.35 + 1.05 * k);
    refl += min(textureLod(uReflect, clamp(at, 0.002, 0.998), 0.4 + 1.6 * k).rgb, vec3(9.0));
  }
  refl /= 5.0;
  // Airy, churned water glows milk-green in her light.
  float milk = clamp(f.a * 0.85, 0.0, 0.85);
  vec3 churn = (glow + uNight * 1.2) * vec3(0.16, 0.36, 0.32) * (0.55 + 0.6 * fine);
  vec3 white = (glow + uNight * 1.8) * (0.62 + 0.5 * fine);
  float a = milk * (1.0 - F);
  vec3 c = refl * F + churn * a;
  float alpha = F + a;
  // A shine down the near water where the lamps look straight at it.
  c += shipGlow(vW) * 0.018 * (0.4 + paws);
  c = mix(c, white, foam);
  alpha = mix(alpha, 1.0, foam);
  // Far off, the sea and the haze are one.
  float haze = 1.0 - exp(-dist * 0.00013);
  c = mix(c, vec3(0.0052, 0.0118, 0.0195), haze * 0.75);
  alpha = mix(alpha, 1.0, haze);
  gl_FragColor = vec4(c, alpha);
}`;

export interface NightSea {
  group: Group;
  /** Keeps the field round the ship; `cut` clears it. */
  centre(x: number, z: number, cut: boolean): void;
  step(gl: WebGLRenderer, dt: number, splats: readonly Splat[]): void;
  /** Draws the mirror image of the scene. */
  mirror(gl: WebGLRenderer, scene: Scene, camera: PerspectiveCamera): void;
  resize(w: number, h: number): void;
  dispose(): void;
}

/** A flat ring from the grid's edge to the horizon. */
function farSea(): BufferGeometry {
  const half = SEA_SPAN / 2;
  const rings = [half, 700, 1400, 3000, 8900];
  const seg = 96;
  const pos: number[] = [];
  const index: number[] = [];
  rings.forEach((r, k) => {
    for (let i = 0; i <= seg; i += 1) {
      const a = (i / seg) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      // The first ring is the grid's own square.
      const q = k === 0 ? 1 / Math.max(Math.abs(c), Math.abs(s)) : 1;
      pos.push(c * r * q, 0, s * r * q);
    }
  });
  for (let k = 0; k < rings.length - 1; k += 1)
    for (let i = 0; i < seg; i += 1) {
      const a = k * (seg + 1) + i;
      const b = a + seg + 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(index);
  return g;
}

export function createSea(shared: SharedUniforms): NightSea {
  const field = () =>
    new WebGLRenderTarget(GRID, GRID, {
      type: HalfFloatType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      depthBuffer: false,
    });
  let a = field();
  let b = field();
  const reflect = new WebGLRenderTarget(16, 16, {
    type: HalfFloatType,
    minFilter: LinearMipmapLinearFilter,
    generateMipmaps: true,
    samples: 0,
  });
  const splatA = Array.from({ length: MAX_SPLATS }, () => new Vector4());
  const splatB = Array.from({ length: MAX_SPLATS }, () => new Vector2());
  const stepper = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uPrev: { value: a.texture },
      uShift: { value: new Vector2() },
      uDt: { value: 1 / 60 },
      uSplat: { value: splatA },
      uSplatB: { value: splatB },
      uCount: { value: 0 },
    },
    vertexShader: QUAD,
    fragmentShader: STEP,
  });
  const quadScene = new Scene();
  const quad = new Mesh(new PlaneGeometry(2, 2), stepper);
  quad.frustumCulled = false;
  quadScene.add(quad);
  const ortho = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    ...shared,
    uField: { value: a.texture },
    uReflect: { value: reflect.texture },
    uCentre: { value: new Vector2() },
    uMirrorProj: { value: new Matrix4() },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: true,
    side: DoubleSide,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
  const near = new Mesh(
    new PlaneGeometry(SEA_SPAN, SEA_SPAN, 400, 400).rotateX(-Math.PI / 2),
    material
  );
  const far = new Mesh(farSea(), material);
  const group = new Group();
  for (const m of [near, far]) {
    m.frustumCulled = false;
    m.renderOrder = 5;
    group.add(m);
  }

  const centre = uniforms.uCentre.value;
  const shift = new Vector2();
  let wipe = true;
  const cam = new PerspectiveCamera();
  const dir = new Vector3();
  const up = new Vector3();
  const look = new Vector3();
  const bias = new Matrix4().set(
    0.5,
    0,
    0,
    0.5,
    0,
    0.5,
    0,
    0.5,
    0,
    0,
    0.5,
    0.5,
    0,
    0,
    0,
    1
  );

  return {
    group,
    centre(x, z, cut) {
      const cx = Math.round(x / CELL) * CELL;
      const cz = Math.round(z / CELL) * CELL;
      if (cut) wipe = true;
      else {
        shift.x += (cx - centre.x) / SEA_SPAN;
        shift.y += (cz - centre.y) / SEA_SPAN;
        if (Math.abs(shift.x) > 0.5 || Math.abs(shift.y) > 0.5) wipe = true;
      }
      centre.set(cx, cz);
      group.position.set(cx, 0, cz);
    },
    step(gl, dt, splats) {
      const old = gl.getRenderTarget();
      if (wipe) {
        for (const t of [a, b]) {
          gl.setRenderTarget(t);
          gl.setClearColor(0x000000, 0);
          gl.clear();
        }
        shift.set(0, 0);
        wipe = false;
      }
      const n = Math.min(MAX_SPLATS, splats.length);
      for (let i = 0; i < n; i += 1) {
        const s = splats[i];
        // The plane's v runs up the texture as z runs down the world.
        splatA[i].set(s.x - centre.x, s.z - centre.y, s.r, s.push);
        splatB[i].set(s.foam, s.churn);
      }
      stepper.uniforms.uCount.value = n;
      stepper.uniforms.uDt.value = dt;
      stepper.uniforms.uShift.value.copy(shift);
      stepper.uniforms.uPrev.value = a.texture;
      gl.setRenderTarget(b);
      gl.render(quadScene, ortho);
      gl.setRenderTarget(old);
      shift.set(0, 0);
      [a, b] = [b, a];
      uniforms.uField.value = a.texture;
    },
    mirror(gl, scene, camera) {
      if (camera.position.y <= 0.05) return;
      camera.updateMatrixWorld();
      camera.getWorldDirection(dir);
      up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      cam.position.set(
        camera.position.x,
        -camera.position.y,
        camera.position.z
      );
      look.set(
        cam.position.x + dir.x,
        cam.position.y - dir.y,
        cam.position.z + dir.z
      );
      cam.up.set(up.x, -up.y, up.z);
      cam.lookAt(look);
      cam.projectionMatrix.copy(camera.projectionMatrix);
      cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      cam.updateMatrixWorld();
      uniforms.uMirrorProj.value
        .copy(bias)
        .multiply(cam.projectionMatrix)
        .multiply(cam.matrixWorldInverse);
      const old = gl.getRenderTarget();
      shared.uMirror.value = 1;
      group.visible = false;
      gl.setRenderTarget(reflect);
      gl.clear();
      gl.render(scene, cam);
      gl.setRenderTarget(old);
      group.visible = true;
      shared.uMirror.value = 0;
    },
    resize(w, h) {
      reflect.setSize(Math.max(16, Math.round(w)), Math.max(16, Math.round(h)));
    },
    dispose() {
      a.dispose();
      b.dispose();
      reflect.dispose();
      stepper.dispose();
      quad.geometry.dispose();
      material.dispose();
      near.geometry.dispose();
      far.geometry.dispose();
    },
  };
}
