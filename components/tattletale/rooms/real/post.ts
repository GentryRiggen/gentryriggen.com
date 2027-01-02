import * as THREE from "three";

const quadVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const HEAD = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  #define saturate(a) clamp(a, 0.0, 1.0)
  float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;
const DEPTH = /* glsl */ `
  uniform highp sampler2D tDepth;
  uniform vec2 uNearFar;
  uniform mat4 uInvProj, uInvView;
  float viewZ(float d) { return uNearFar.x * uNearFar.y / (uNearFar.y - d * (uNearFar.y - uNearFar.x)); }
  vec3 viewAt(vec2 uv, float d) {
    vec4 p = uInvProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
    return p.xyz / p.w;
  }
`;

const AO = /* glsl */ `
  ${HEAD}
  ${DEPTH}
  uniform vec2 uTexel, uScale;
  void main() {
    float d = texture2D(tDepth, vUv).r;
    vec3 p = viewAt(vUv, d);
    // The flatter neighbour on each side gives the truer normal at edges.
    vec3 l = viewAt(vUv - vec2(uTexel.x, 0.0), texture2D(tDepth, vUv - vec2(uTexel.x, 0.0)).r);
    vec3 r = viewAt(vUv + vec2(uTexel.x, 0.0), texture2D(tDepth, vUv + vec2(uTexel.x, 0.0)).r);
    vec3 b = viewAt(vUv - vec2(0.0, uTexel.y), texture2D(tDepth, vUv - vec2(0.0, uTexel.y)).r);
    vec3 t = viewAt(vUv + vec2(0.0, uTexel.y), texture2D(tDepth, vUv + vec2(0.0, uTexel.y)).r);
    vec3 dx = abs(r.z - p.z) < abs(p.z - l.z) ? r - p : p - l;
    vec3 dy = abs(t.z - p.z) < abs(p.z - b.z) ? t - p : p - b;
    vec3 n = normalize(cross(dx, dy));
    float turn = ign(gl_FragCoord.xy) * 6.2831853;
    const float R = 0.16;
    vec2 rad = uScale * R / -p.z * 0.5;
    float o = 0.0;
    for (int i = 0; i < 10; i++) {
      float k = (float(i) + 0.5) / 10.0;
      float a = turn + float(i) * 2.3999632;
      vec2 q = vUv + vec2(cos(a), sin(a)) * sqrt(k) * rad;
      vec3 s = viewAt(q, texture2D(tDepth, q).r) - p;
      float dd = dot(s, s);
      float w = max(0.0, 1.0 - dd / (R * R));
      o += w * max(0.0, dot(s, n) - 0.004 + 0.0012 * p.z) / (dd + 0.0006) * 0.06;
    }
    gl_FragColor = vec4(saturate(1.0 - o * 0.95), -p.z * 0.05, 0.0, 1.0);
  }
`;
const AO_BLUR = /* glsl */ `
  ${HEAD}
  uniform sampler2D tMap;
  uniform vec2 uStep;
  void main() {
    vec2 c = texture2D(tMap, vUv).rg;
    float s = c.r, w = 1.0;
    for (int i = -3; i <= 3; i++) {
      if (i == 0) continue;
      vec2 q = texture2D(tMap, vUv + uStep * float(i)).rg;
      float k = exp(-abs(q.g - c.g) * 320.0);
      s += q.r * k;
      w += k;
    }
    gl_FragColor = vec4(s / w, c.g, 0.0, 1.0);
  }
`;

/**
 * Light hanging in the air. Each lamp's glow has an exact answer; the moon is
 * walked through, asking at every step whether the window lets it in.
 */
const AIR = /* glsl */ `
  ${HEAD}
  ${DEPTH}
  uniform vec3 uEye, uMoon;
  uniform vec4 uLamps[5];
  uniform vec3 uLampColor[5];
  uniform float uTime;
  float lamp(vec3 o, vec3 d, float far, vec3 at) {
    vec3 q = o - at;
    float b = dot(d, q), c = dot(q, q);
    float s = 1.0 / sqrt(max(c - b * b, 0.0009));
    return s * (atan((far + b) * s) - atan(b * s));
  }
  float pane(vec3 p) {
    float t = (6.1 - p.x) / uMoon.x;
    vec2 e = vec2(0.02 + 0.035 * t);
    vec2 w = p.yz + uMoon.yz * t; // where this ray of moon crossed the glass
    vec2 a = smoothstep(vec2(0.79, 2.04) - e, vec2(0.79, 2.04) + e, w) * (1.0 - smoothstep(vec2(2.24, 3.10) - e, vec2(2.24, 3.10) + e, w));
    float in_ = a.x * a.y;
    float m = min(abs(w.y - 2.57) - 0.045, min(abs(w.y - 2.145), abs(w.y - 2.995)) - 0.011);
    float r = min(abs(w.x - 1.28), abs(w.x - 1.77)) - 0.011;
    return in_ * smoothstep(-e.x * 0.4, e.x, min(m, r));
  }
  float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  void main() {
    float z = texture2D(tDepth, vUv).r;
    vec3 v = viewAt(vUv, z);
    vec3 w = (uInvView * vec4(v, 1.0)).xyz;
    vec3 d = w - uEye;
    float far = length(d);
    d /= far;
    vec3 c = vec3(0.0);
    for (int i = 0; i < 5; i++) c += uLampColor[i] * lamp(uEye, d, far, uLamps[i].xyz);
    float m = 0.0;
    float j = ign(gl_FragCoord.xy);
    const int N = 18;
    float end = min(far, 7.0);
    for (int i = 0; i < N; i++) {
      vec3 p = uEye + d * end * (float(i) + j) / float(N);
      if (p.x > 6.0 || p.x < 0.0) continue;
      float dust = 0.55 + 0.9 * noise(p * 2.1 + vec3(uTime * 0.03, -uTime * 0.02, 0.0));
      m += pane(p) * dust;
    }
    c += vec3(0.30, 0.50, 1.0) * m * end / float(N) * 0.0065;
    gl_FragColor = vec4(c, far * 0.05);
  }
`;

const DOWN = /* glsl */ `
  ${HEAD}
  uniform sampler2D tMap;
  uniform vec2 uTexel;
  uniform float uFirst;
  vec3 s(vec2 o) {
    // One bad dot would grow into a black hole here.
    vec3 c = clamp(texture2D(tMap, vUv + o * uTexel).rgb, 0.0, 64.0);
    if (uFirst > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(0.25, 2.2, l) / (1.0 + l * 0.06); }
    return c;
  }
  void main() {
    vec3 c = s(vec2(0.0)) * 4.0 + s(vec2(-1.0, -1.0)) + s(vec2(1.0, -1.0)) + s(vec2(-1.0, 1.0)) + s(vec2(1.0, 1.0));
    gl_FragColor = vec4(c / 8.0, 1.0);
  }
`;
const UP = /* glsl */ `
  ${HEAD}
  uniform sampler2D tMap, tAdd;
  uniform vec2 uTexel;
  uniform float uMix;
  void main() {
    vec2 h = uTexel;
    vec3 c = texture2D(tMap, vUv + vec2(-h.x * 2.0, 0.0)).rgb + texture2D(tMap, vUv + vec2(h.x * 2.0, 0.0)).rgb
      + texture2D(tMap, vUv + vec2(0.0, h.y * 2.0)).rgb + texture2D(tMap, vUv - vec2(0.0, h.y * 2.0)).rgb
      + (texture2D(tMap, vUv + vec2(-h.x, h.y)).rgb + texture2D(tMap, vUv + h).rgb
      + texture2D(tMap, vUv - h).rgb + texture2D(tMap, vUv + vec2(h.x, -h.y)).rgb) * 2.0;
    gl_FragColor = vec4(mix(texture2D(tAdd, vUv).rgb, c / 12.0, uMix), 1.0);
  }
`;

const COC = /* glsl */ `
  uniform float uFocus, uLens, uNear;
  float coc(float z) { return clamp((1.0 - uFocus / z) * uLens, -uNear, 1.0); }
`;
/** Half-size copy with the blur's radius in alpha, AO and the air already in. */
const GATHER_IN = /* glsl */ `
  ${HEAD}
  ${DEPTH}
  ${COC}
  uniform sampler2D tMap;
  void main() {
    vec3 c = texture2D(tMap, vUv).rgb;
    gl_FragColor = vec4(clamp(c, 0.0, 9.0), coc(viewZ(texture2D(tDepth, vUv).r)));
  }
`;
const BLUR = /* glsl */ `
  ${HEAD}
  uniform sampler2D tMap;
  uniform vec2 uTexel;
  uniform float uMax;
  void main() {
    vec4 c0 = texture2D(tMap, vUv);
    vec3 s = c0.rgb;
    float w = 1.0;
    float turn = ign(gl_FragCoord.xy) * 6.2831853;
    float near = 0.0;
    for (int i = 0; i < 20; i++) {
      float k = sqrt((float(i) + 0.6) / 20.0);
      float a = turn + float(i) * 2.3999632;
      vec4 c = texture2D(tMap, vUv + vec2(cos(a), sin(a)) * k * uMax * uTexel);
      // Sharp things in front never smear; blurred things in front always do.
      float reach = c.a < 0.0 ? -c.a : min(c.a, max(c0.a, 0.0) + 0.05);
      float q = smoothstep(k - 0.12, k + 0.08, reach);
      s += c.rgb * q;
      w += q;
      near = max(near, c.a < 0.0 ? q * -c.a : 0.0);
    }
    gl_FragColor = vec4(s / w, max(abs(c0.a), near));
  }
`;

/** From light to what a screen shows. */
const TONE = /* glsl */ `
  // AgX, as in three.js (after Troy Sobotka), with a look of our own.
  vec3 curve(vec3 x) {
    vec3 x2 = x * x, x4 = x2 * x2;
    return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
  }
  const mat3 IN = mat3(0.856627153315983, 0.137318972929847, 0.11189821299995, 0.0951212405381588, 0.761241990602591, 0.0767994186031903, 0.0482516061458583, 0.101439036467562, 0.811302368396859);
  const mat3 OUT = mat3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826, -0.11060664309660323, 1.157823702216272, -0.11060664309660294, -0.016493938717834573, -0.016493938717834257, 1.2519364065950405);
  const mat3 TO2020 = mat3(0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.0880, 0.0433, 0.0113, 0.8956);
  const mat3 TO709 = mat3(1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187);
  vec3 agx(vec3 c) {
    c = IN * (TO2020 * c);
    c = clamp(log2(max(c, 1e-10)), -12.47393, 4.026069);
    c = curve((c + 12.47393) / 16.5);
    // Look: a little more bite, shadows kept cool, lamplight kept honey.
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = pow(c, vec3(1.08));
    c = l + (c - l * 0.985) * 1.22;
    c *= 1.07;
    c = OUT * max(c, 0.0);
    c = pow(max(c, 0.0), vec3(2.2));
    return saturate(TO709 * c);
  }
  vec3 print(vec3 c) {
    c = agx(max(c, 0.0));
    return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  }
`;

/** The same light and colours, and nothing done to them. */
const PLAIN = /* glsl */ `
  ${HEAD}
  ${TONE}
  uniform sampler2D tMap;
  uniform float uExposure;
  void main() { gl_FragColor = vec4(print(texture2D(tMap, vUv).rgb * uExposure), 1.0); }
`;

const FINAL = /* glsl */ `
  ${HEAD}
  ${DEPTH}
  ${COC}
  uniform sampler2D tMap, tAo, tAir, tBloom, tBlur;
  uniform vec2 uAirTexel, uBlurTexel;
  uniform float uExposure, uTime, uBloom, uGrain, uHasBlur, uCorners;
  ${TONE}
  void main() {
    float d = texture2D(tDepth, vUv).r;
    float z = viewZ(d);
    vec3 c = texture2D(tMap, vUv).rgb;
    if (uHasBlur > 0.5) {
      vec4 b = texture2D(tBlur, vUv) * 0.25;
      for (int i = 0; i < 4; i++) {
        vec2 o = vec2(i < 2 ? -1.0 : 1.0, mod(float(i), 2.0) * 2.0 - 1.0);
        b += texture2D(tBlur, vUv + o * uBlurTexel * vec2(0.9, 0.45)) * 0.1;
        b += texture2D(tBlur, vUv + o * uBlurTexel * vec2(0.6, 1.3)) * 0.0875;
      }
      float k = smoothstep(0.03, 0.24, max(abs(coc(z)), b.a));
      c = mix(c, b.rgb, k);
    }
    float ao = texture2D(tAo, vUv).r;
    c *= mix(1.0, ao, 0.8);
    // The air was drawn small: take the neighbours that are as far away as this.
    vec3 air = vec3(0.0);
    float w = 0.0;
    vec2 j = vec2(ign(gl_FragCoord.xy), ign(gl_FragCoord.yx + 17.0)) - 0.5;
    for (int y = -1; y <= 1; y++)
      for (int x = -1; x <= 1; x++) {
        vec4 a = texture2D(tAir, vUv + (vec2(float(x), float(y)) + j) * uAirTexel);
        float k = exp(-abs(a.a - z * 0.05) * 26.0) + 0.002;
        air += a.rgb * k;
        w += k;
      }
    c += air / w;
    c += (texture2D(tBloom, vUv).rgb - c * 0.5) * uBloom;
    c = max(c, 0.0) * uExposure;
    vec2 q = vUv - 0.5;
    c *= 1.0 - dot(q, q) * uCorners;
    c = print(c);
    float g = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    float l = dot(c, vec3(0.333));
    c += g * uGrain * (0.35 + 1.1 * sqrt(l) * (1.0 - l));
    gl_FragColor = vec4(c, 1.0);
  }
`;

export interface Lens {
  /** Metres to what is sharp. */
  focus: number;
  /** 0 is a pinhole; 1 is a portrait lens. */
  blur: number;
  /** The most that near things may blur. */
  near?: number;
  /** Grain, as on film. */
  grain: number;
  /** How much darker the corners are. */
  corners: number;
}

/** What one size of picture is made in. */
interface Trays {
  main: THREE.WebGLRenderTarget;
  /** Only for one with a lens: the rest is the same light and colours. */
  fine?: {
    ao: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
    air: THREE.WebGLRenderTarget;
    blur: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
    bloom: THREE.WebGLRenderTarget[];
    up: THREE.WebGLRenderTarget[];
  };
  bytes: number;
}

const all = ({ main, fine }: Trays): THREE.WebGLRenderTarget[] => [
  main,
  ...(fine
    ? [...fine.ao, fine.air, ...fine.blur, ...fine.bloom, ...fine.up]
    : []),
];

/** Everything between the drawn room and the picture of it. */
export class Post {
  private scene = new THREE.Scene();
  private cam = new THREE.Camera();
  private quad: THREE.Mesh;
  private trays = new Map<string, Trays>();
  private mats: Record<string, THREE.ShaderMaterial>;
  exposure = 1;

  constructor(
    private r: THREE.WebGLRenderer,
    lamps: { at: THREE.Vector3; color: THREE.Color }[],
    moon: THREE.Vector3
  ) {
    const tri = new THREE.BufferGeometry();
    tri.setAttribute(
      "position",
      new THREE.BufferAttribute(
        new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]),
        3
      )
    );
    this.quad = new THREE.Mesh(tri);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    const depth = () => ({
      tDepth: { value: null },
      uNearFar: { value: new THREE.Vector2() },
      uInvProj: { value: new THREE.Matrix4() },
      uInvView: { value: new THREE.Matrix4() },
    });
    const lens = () => ({
      uFocus: { value: 3 },
      uLens: { value: 0 },
      uNear: { value: 1 },
    });
    const make = (
      fragmentShader: string,
      uniforms: Record<string, THREE.IUniform>
    ) =>
      new THREE.ShaderMaterial({
        vertexShader: quadVertex,
        fragmentShader,
        uniforms,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      });
    const v2 = () => ({ value: new THREE.Vector2() });
    this.mats = {
      ao: make(AO, { ...depth(), uTexel: v2(), uScale: v2() }),
      aoBlur: make(AO_BLUR, { tMap: { value: null }, uStep: v2() }),
      air: make(AIR, {
        ...depth(),
        uEye: { value: new THREE.Vector3() },
        uMoon: { value: moon },
        uTime: { value: 0 },
        uLamps: {
          value: lamps.map((l) => new THREE.Vector4(l.at.x, l.at.y, l.at.z, 0)),
        },
        uLampColor: { value: lamps.map((l) => l.color) },
      }),
      down: make(DOWN, {
        tMap: { value: null },
        uTexel: v2(),
        uFirst: { value: 0 },
      }),
      up: make(UP, {
        tMap: { value: null },
        tAdd: { value: null },
        uTexel: v2(),
        uMix: { value: 0.6 },
      }),
      gatherIn: make(GATHER_IN, {
        ...depth(),
        ...lens(),
        tMap: { value: null },
      }),
      blur: make(BLUR, {
        tMap: { value: null },
        uTexel: v2(),
        uMax: { value: 9 },
      }),
      final: make(FINAL, {
        ...depth(),
        ...lens(),
        tMap: { value: null },
        tAo: { value: null },
        tAir: { value: null },
        tBloom: { value: null },
        tBlur: { value: null },
        uAirTexel: v2(),
        uBlurTexel: v2(),
        uExposure: { value: 1 },
        uTime: { value: 0 },
        uBloom: { value: 0.16 },
        uGrain: { value: 0.034 },
        uHasBlur: { value: 1 },
        uCorners: { value: 0.85 },
      }),
      plain: make(PLAIN, { tMap: { value: null }, uExposure: { value: 1 } }),
    };
  }

  /** Bytes on the graphics card. */
  get bytes(): number {
    return [...this.trays.values()].reduce((n, t) => n + t.bytes, 0);
  }

  private make(w: number, h: number, isFine: boolean): Trays {
    let bytes = 0;
    const rt = (x: number, y: number, more: THREE.RenderTargetOptions = {}) => {
      const t = new THREE.WebGLRenderTarget(Math.max(2, x), Math.max(2, y), {
        type: THREE.HalfFloatType,
        depthBuffer: false,
        ...more,
      });
      t.texture.generateMipmaps = false;
      bytes += t.width * t.height * 8;
      return t;
    };
    const main = rt(w, h, { samples: 4, depthBuffer: true });
    main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    // Its own, and four of everything until they are put together.
    bytes += w * h * (4 + 4 * 12);
    if (!isFine) return { main, bytes };
    const hw = Math.ceil(w / 2),
      hh = Math.ceil(h / 2);
    const bloom: THREE.WebGLRenderTarget[] = [];
    const up: THREE.WebGLRenderTarget[] = [];
    let x = hw,
      y = hh;
    for (let i = 0; i < 6; i++) {
      bloom.push(rt(x, y));
      if (i < 5) up.push(rt(x, y));
      x = Math.ceil(x / 2);
      y = Math.ceil(y / 2);
    }
    const fine: Trays["fine"] = {
      ao: [rt(hw, hh), rt(hw, hh)],
      air: rt(Math.ceil(w / 4), Math.ceil(h / 4)),
      blur: [rt(hw, hh), rt(hw, hh)],
      bloom,
      up,
    };
    return { main, fine, bytes };
  }

  /** What `name` is made in, at this size from now on. */
  size(name: string, w: number, h: number, isFine: boolean): Trays {
    const had = this.trays.get(name);
    if (had && had.main.width === w && had.main.height === h) return had;
    this.drop(name);
    const t = this.make(w, h, isFine);
    this.trays.set(name, t);
    return t;
  }

  drop(name: string): void {
    const t = this.trays.get(name);
    if (!t) return;
    t.main.depthTexture?.dispose();
    for (const one of all(t)) one.dispose();
    this.trays.delete(name);
  }

  private pass(
    name: string,
    to: THREE.WebGLRenderTarget | null,
    set: Record<string, unknown>
  ) {
    const m = this.mats[name];
    for (const [k, v] of Object.entries(set)) {
      const u = m.uniforms[k];
      if (u.value instanceof THREE.Vector2 && Array.isArray(v))
        u.value.set(v[0], v[1]);
      else u.value = v;
    }
    this.quad.material = m;
    this.r.setRenderTarget(to);
    this.r.render(this.scene, this.cam);
  }

  /**
   * The picture: `scene`, and `over` in the same air (flames, steam), and then
   * the lens. Without one it is only light put on a screen.
   */
  render(
    name: string,
    scene: THREE.Scene,
    over: THREE.Scene | null,
    camera: THREE.PerspectiveCamera,
    to: THREE.WebGLRenderTarget | null,
    time: number,
    lens: Lens | null
  ): void {
    const { r } = this;
    const trays = this.trays.get(name)!;
    const { main, fine } = trays;
    r.setRenderTarget(main);
    r.clear();
    const was = r.autoClear;
    r.autoClear = false;
    r.render(scene, camera);
    if (over) r.render(over, camera);
    r.autoClear = was;
    if (!fine || !lens) {
      this.pass("plain", to, {
        tMap: main.texture,
        uExposure: this.exposure,
      });
      return;
    }
    const tDepth = main.depthTexture;
    const eye = {
      tDepth,
      uNearFar: [camera.near, camera.far],
      uInvProj: camera.projectionMatrixInverse,
      uInvView: camera.matrixWorld,
    };
    const [a0, a1] = fine.ao;
    const p = camera.projectionMatrix.elements;
    this.pass("ao", a0, {
      ...eye,
      uTexel: [1 / a0.width, 1 / a0.height],
      uScale: [p[0], p[5]],
    });
    this.pass("aoBlur", a1, { tMap: a0.texture, uStep: [1 / a0.width, 0] });
    this.pass("aoBlur", a0, { tMap: a1.texture, uStep: [0, 1 / a0.height] });
    this.pass("air", fine.air, {
      ...eye,
      uEye: camera.position,
      uTime: time,
    });
    const blurred = lens.blur > 0.01;
    const focus = {
      uFocus: lens.focus,
      uLens: lens.blur,
      uNear: lens.near ?? 1,
    };
    const [b0, b1] = fine.blur;
    if (blurred) {
      this.pass("gatherIn", b0, { ...eye, ...focus, tMap: main.texture });
      this.pass("blur", b1, {
        tMap: b0.texture,
        uTexel: [1 / b0.width, 1 / b0.height],
        uMax: b0.height * 0.02,
      });
    }
    let from: THREE.WebGLRenderTarget = main;
    fine.bloom.forEach((t, i) => {
      this.pass("down", t, {
        tMap: from.texture,
        uTexel: [1 / from.width, 1 / from.height],
        uFirst: i === 0 ? 1 : 0,
      });
      from = t;
    });
    for (let i = fine.up.length - 1; i >= 0; i--) {
      this.pass("up", fine.up[i], {
        tMap: from.texture,
        tAdd: fine.bloom[i].texture,
        uTexel: [0.5 / from.width, 0.5 / from.height],
      });
      from = fine.up[i];
    }
    this.pass("final", to, {
      ...eye,
      ...focus,
      tMap: main.texture,
      tAo: a0.texture,
      tAir: fine.air.texture,
      tBloom: from.texture,
      tBlur: b1.texture,
      uAirTexel: [1 / fine.air.width, 1 / fine.air.height],
      uBlurTexel: [1 / b0.width, 1 / b0.height],
      uExposure: this.exposure,
      uTime: time,
      uHasBlur: blurred ? 1 : 0,
      uGrain: lens.grain,
      uCorners: lens.corners,
    });
  }

  dispose() {
    for (const name of [...this.trays.keys()]) this.drop(name);
    this.quad.geometry.dispose();
    for (const m of Object.values(this.mats)) m.dispose();
  }
}
