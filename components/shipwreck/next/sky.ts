import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  CubeCamera,
  Group,
  HalfFloatType,
  LinearFilter,
  Mesh,
  Points,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  WebGLCubeRenderTarget,
  type WebGLRenderer,
} from "three";
import { LIGHT_GLSL, seeded, type SharedUniforms } from "./shared";

/**
 * A moonless night, "the stars right down to the sea": the Milky Way, a
 * faint airglow, and low in the north the aurora the Carpathia's officers
 * wrote of. Painted once into a cube; the stars are points, so they stay
 * sharp, and the sea mirrors them.
 */

const PAINT = /* glsl */ `
varying vec3 vDir;
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = 0.5; float s = 0.0; for (int i = 0; i < 6; i++) { s += a * n3(p); p = p * 2.03 + 3.1; a *= 0.52; } return s; }
void main() {
  vec3 d = normalize(vDir);
  float up = max(d.y, 0.0);
  vec3 c = mix(vec3(0.0058, 0.0125, 0.0225), vec3(0.0012, 0.0026, 0.0068), smoothstep(0.0, 0.55, up));
  // Airglow: a breath of green over the haze.
  c += vec3(0.0035, 0.0085, 0.0075) * exp(-up * 9.0);
  // The Milky Way's band and its dark lanes.
  vec3 pole = normalize(vec3(0.62, 0.38, 0.69));
  float b = dot(d, pole);
  float cloud = fbm(d * 3.1);
  float band = exp(-pow((b + (cloud - 0.5) * 0.22) * 4.6, 2.0));
  float core = 0.45 + 0.75 * pow(max(0.0, dot(d, normalize(vec3(-0.55, 0.42, -0.6)))), 2.0);
  float lanes = smoothstep(0.42, 0.68, fbm(d * 6.3 + 9.0)) * exp(-b * b * 60.0);
  float grain = 0.55 + 0.9 * fbm(d * 15.0);
  vec3 milk = mix(vec3(0.010, 0.014, 0.026), vec3(0.030, 0.023, 0.021), clamp(core * band, 0.0, 1.0));
  c += milk * band * core * grain * (1.0 - 0.78 * lanes);
  // The northern lights, low and still.
  float az = atan(d.x, -d.z);
  float ray = 0.5 + 0.5 * n3(vec3(az * 26.0, up * 2.0, 1.0));
  float arc = exp(-pow((up - 0.085 - 0.03 * sin(az * 2.2 + 0.6)) * 13.0, 2.0)) * smoothstep(1.5, 0.2, abs(az + 0.5));
  c += vec3(0.004, 0.022, 0.014) * arc * ray;
  gl_FragColor = vec4(c, 1.0);
}`;

export interface NightSky {
  group: Group;
  update(x: number, y: number, z: number, under: boolean): void;
  dispose(): void;
}

export function createSky(gl: WebGLRenderer, shared: SharedUniforms): NightSky {
  const target = new WebGLCubeRenderTarget(1024, {
    type: HalfFloatType,
    minFilter: LinearFilter,
    generateMipmaps: false,
  });
  const sphere = new SphereGeometry(50, 48, 32);
  const painter = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    vertexShader:
      "varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: PAINT,
  });
  const paintScene = new Scene();
  paintScene.add(new Mesh(sphere, painter));
  new CubeCamera(1, 100, target).update(gl, paintScene);
  painter.dispose();

  const group = new Group();
  const dome = new Mesh(
    new SphereGeometry(9000, 48, 32),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { ...shared, uSky: { value: target.texture } },
      vertexShader:
        "varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `${LIGHT_GLSL}
uniform samplerCube uSky;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  if (cameraPosition.y < 0.0 && uMirror < 0.5) {
    vec3 c = seaColour(cameraPosition + d * 40.0);
    c *= 0.45 + 1.3 * smoothstep(-0.4, 1.0, d.y);
    gl_FragColor = vec4(c, 1.0);
    return;
  }
  // Cube maps are left-handed: three flips x when it paints one.
  vec3 c = textureCube(uSky, vec3(-d.x, max(d.y, 0.0), d.z)).rgb;
  // Below the horizon it is the deep sea, seen through the surface.
  c = mix(c, vec3(0.0004, 0.0016, 0.0026), smoothstep(0.0, -0.004, d.y));
  // Eyes used to the dark see more of it.
  c *= 1.0 + 55.0 * max(0.0, uNight.r - 0.012);
  if (uDawn > 0.0) {
    // The sun not up yet: rose and gold low in the east (-z), blue above.
    float up = max(d.y, 0.0);
    float east = pow(0.5 - 0.5 * d.z / max(0.05, length(d.xz)), 2.2);
    vec3 first = mix(vec3(0.075, 0.10, 0.17), vec3(0.018, 0.035, 0.085), smoothstep(0.0, 0.6, up));
    first += vec3(0.62, 0.20, 0.10) * exp(-up * 7.5) * (0.12 + 0.88 * east);
    first += vec3(0.75, 0.42, 0.12) * exp(-up * 22.0) * east;
    // Thin bars of cloud, lit from under.
    float bar = texture2D(uNoise, vec2(atan(d.x, -d.z) * 0.35, up * 3.2)).r;
    first += vec3(0.42, 0.14, 0.10) * smoothstep(0.52, 0.75, bar) * exp(-pow((up - 0.16) * 9.0, 2.0)) * east;
    first *= step(-0.004, d.y);
    c = mix(c, first, uDawn);
  }
  // A rocket lights the haze round it.
  c += uFlash * 0.0016 * pow(max(0.0, dot(d, normalize(uFlashPos - cameraPosition))), 6.0);
  gl_FragColor = vec4(c, 1.0);
}`,
    })
  );
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  group.add(dome);

  // About as many as the eye sees, most of them faint.
  const rand = seeded(1912);
  const n = 5200;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const size = new Float32Array(n);
  const c = new Color();
  for (let i = 0; i < n; i += 1) {
    const y = Math.pow(rand(), 0.9);
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y);
    pos.set(
      [Math.cos(a) * r * 8800, y * 8800 + 12, Math.sin(a) * r * 8800],
      i * 3
    );
    const mag = Math.pow(rand(), 7);
    const warm = rand();
    c.setRGB(1, 0.86 + 0.1 * warm, 0.7 + 0.3 * warm);
    if (warm > 0.45) c.setRGB(0.72 + 0.2 * rand(), 0.84, 1);
    c.multiplyScalar(0.1 + 2.6 * mag);
    c.toArray(col, i * 3);
    size[i] = 1.35 + 2.4 * mag;
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("aCol", new BufferAttribute(col, 3));
  g.setAttribute("aSize", new BufferAttribute(size, 1));
  const stars = new Points(
    g,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uTime: shared.uTime,
        uMirror: shared.uMirror,
        uDawn: shared.uDawn,
        uDpr: { value: gl.getPixelRatio() },
      },
      vertexShader: `attribute vec3 aCol; attribute float aSize; uniform float uTime; uniform float uDpr; uniform float uMirror; uniform float uDawn; varying vec3 vCol;
void main() {
  float low = 1.0 - smoothstep(0.0, 2600.0, position.y);
  float tw = 1.0 + (0.15 + 0.45 * low) * sin(uTime * (3.0 + aSize) + position.x * 0.37);
  vCol = aCol * tw * smoothstep(0.0, 260.0, position.y) * (uMirror > 0.5 ? 0.22 : 1.0) * (1.0 - 0.85 * uDawn);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uDpr;
}`,
      fragmentShader:
        "varying vec3 vCol; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vCol * exp(-r * r * 3.0), 1.0); }",
    })
  );
  stars.frustumCulled = false;
  stars.renderOrder = -9;
  group.add(stars);

  return {
    group,
    update(x, y, z, under) {
      group.position.set(x, under ? y : 0, z);
      stars.visible = !under;
    },
    dispose() {
      target.dispose();
      sphere.dispose();
      dome.geometry.dispose();
      (dome.material as ShaderMaterial).dispose();
      g.dispose();
      (stars.material as ShaderMaterial).dispose();
    },
  };
}
