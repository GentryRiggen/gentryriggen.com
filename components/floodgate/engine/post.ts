import {
  Color,
  HalfFloatType,
  LinearFilter,
  Mesh,
  NoBlending,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type Camera,
  type IUniform,
  type Texture,
  type WebGLRenderer,
} from "three";

/**
 * What a camera does to a picture of a small thing close by: what is nearer or
 * further than its middle goes soft, bright water and lava glow, and it is all
 * graded a little warm. A device that can't keep up loses the softness and the
 * glow first, and keeps the colours: those are missed at once.
 */

const VERT = /* glsl */ `varying vec2 vU;
void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const DOWN = /* glsl */ `
uniform sampler2D tFrom;
uniform vec2 uStep;
uniform float uOver;
varying vec2 vU;
vec3 at(vec2 o) { return min(texture2D(tFrom, vU + o * uStep).rgb, vec3(9.0)); }
void main() {
  vec3 c = at(vec2(0.0)) * 0.25;
  c += (at(vec2(-1.0, -1.0)) + at(vec2(1.0, -1.0)) + at(vec2(-1.0, 1.0)) + at(vec2(1.0, 1.0))) * 0.125;
  c += (at(vec2(-2.0, 0.0)) + at(vec2(2.0, 0.0)) + at(vec2(0.0, -2.0)) + at(vec2(0.0, 2.0))) * 0.0625;
  if (uOver > 0.0) {
    float top = max(c.r, max(c.g, c.b));
    float soft = clamp(top - uOver + 0.4, 0.0, 0.8);
    c *= max(top - uOver, soft * soft / 1.6) / max(top, 1e-4);
  }
  gl_FragColor = vec4(c, 1.0);
}`;

const UP = /* glsl */ `
uniform sampler2D tFrom;
uniform sampler2D tMore;
uniform vec2 uStep;
varying vec2 vU;
void main() {
  vec3 c = texture2D(tFrom, vU).rgb * 0.25;
  for (int i = 0; i < 4; i += 1) {
    vec2 o = vec2(i < 2 ? -1.0 : 1.0, i == 0 || i == 2 ? -1.0 : 1.0);
    c += texture2D(tFrom, vU + o * uStep).rgb * 0.1875;
  }
  gl_FragColor = vec4(texture2D(tMore, vU).rgb + c, 1.0);
}`;

const LAST = /* glsl */ `
uniform sampler2D tScene;
uniform sampler2D tSoft;
uniform sampler2D tGlow;
uniform float uTilt;
uniform float uGlow;
uniform float uMid;
uniform float uExposure;
uniform float uAspect;
/** 0 asleep and dusty, 1 awake and golden. */
uniform float uDawn;
uniform vec3 uHaze;
varying vec2 vU;
float rub(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 film(vec3 c) {
  // Khronos's neutral curve: colours stay themselves.
  float x = min(c.r, min(c.g, c.b));
  c -= x < 0.08 ? x - 6.25 * x * x : 0.04;
  float peak = max(c.r, max(c.g, c.b));
  if (peak < 0.76) return c;
  float to = 1.0 - 0.0576 / (peak - 0.52);
  c *= to / peak;
  return mix(c, vec3(to), 1.0 - 1.0 / (0.05 * (peak - to) + 1.0));
}
void main() {
  vec2 q = vU - 0.5;
  vec3 c = clamp(texture2D(tScene, vU).rgb, 0.0, 64.0);
  // Out of focus above and below a band across the middle.
  float off = smoothstep(0.24, 0.66, abs(vU.y - uMid)) * uTilt;
  if (off > 0.01) {
    float turn = rub(gl_FragCoord.xy) * 6.283;
    vec3 sum = c * 0.6;
    float all = 0.6;
    for (int i = 0; i < 9; i += 1) {
      float a = turn + float(i) * 2.39996;
      float r = sqrt((float(i) + 0.5) / 9.0) * off * 0.0085;
      sum += min(texture2D(tSoft, vU + vec2(cos(a) / uAspect, sin(a)) * r).rgb, vec3(6.0));
      all += 1.0;
    }
    c = mix(c, sum / all, smoothstep(0.0, 0.25, off));
  }
  c += texture2D(tGlow, vU).rgb * uGlow;
  c *= uExposure;
  // Dust hangs in the air before the river comes: blacks lift, colours fade.
  float dusty = 1.0 - uDawn;
  float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(c, vec3(grey) * vec3(1.05, 1.0, 0.92), dusty * 0.2);
  c = mix(c, uHaze * (0.3 + 0.5 * vU.y), dusty * 0.09);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // Cool in the dark, warm in the light.
  c *= mix(vec3(0.93, 0.98, 1.08), mix(vec3(1.01, 1.0, 0.98), vec3(1.045, 1.0, 0.94), uDawn), smoothstep(0.01, 0.55, l));
  // Contrast by brightness, so the colours don't run away with it.
  c *= pow(max(l, 1e-4) / 0.2, mix(0.08, 0.1, uDawn));
  c = film(c);
  float r = length(q * vec2(min(uAspect, 1.7), 1.0) / max(1.0, uAspect * 0.8));
  c *= 1.0 - 0.32 * smoothstep(0.36, 0.95, r);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (rub(gl_FragCoord.xy) - 0.5) / 255.0;
}`;

const STEPS = 5;
const GLOW = 0.13;

export class Post {
  private readonly scene: WebGLRenderTarget;
  private readonly down: WebGLRenderTarget[] = [];
  private readonly up: WebGLRenderTarget[] = [];
  private readonly quad: Mesh;
  private readonly room = new Scene();
  private readonly eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly downM: ShaderMaterial;
  private readonly upM: ShaderMaterial;
  private readonly lastM: ShaderMaterial;
  /** 0 to 1: how much goes out of focus, and how high up the sharp band is. */
  tilt = 1;
  mid = 0.5;
  private plain = false;

  /** Null on a device that can't draw into a picture with that much light. */
  static make(r: WebGLRenderer): Post | null {
    if (
      !r.extensions.has("EXT_color_buffer_float") &&
      !r.extensions.has("EXT_color_buffer_half_float")
    )
      return null;
    const post = new Post();
    // Some say they can, and then can't.
    r.setRenderTarget(post.scene);
    const gl = r.getContext();
    const isFine =
      gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    r.setRenderTarget(null);
    if (isFine) return post;
    post.dispose();
    return null;
  }

  private constructor() {
    const target = (samples = 0) =>
      new WebGLRenderTarget(4, 4, {
        type: HalfFloatType,
        format: RGBAFormat,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        depthBuffer: samples > 0,
        samples,
        generateMipmaps: false,
      });
    this.scene = target(4);
    for (let i = 0; i < STEPS; i += 1) {
      this.down.push(target());
      if (i > 0 && i < STEPS - 1) this.up.push(target());
    }
    const make = (fragmentShader: string, uniforms: Record<string, IUniform>) =>
      new ShaderMaterial({
        vertexShader: VERT,
        fragmentShader,
        uniforms,
        depthTest: false,
        depthWrite: false,
        blending: NoBlending,
        toneMapped: false,
      });
    const v = (value: unknown = null) => ({ value });
    const step = () => v(new Vector2());
    this.downM = make(DOWN, { tFrom: v(), uStep: step(), uOver: v(0) });
    this.upM = make(UP, { tFrom: v(), tMore: v(), uStep: step() });
    this.lastM = make(LAST, {
      tScene: v(this.scene.texture),
      tSoft: v(this.down[0].texture),
      tGlow: v(),
      uTilt: v(1),
      uGlow: v(GLOW),
      uMid: v(0.5),
      uExposure: v(1),
      uAspect: v(1),
      uDawn: v(0.6),
      uHaze: v(new Color()),
    });
    this.quad = new Mesh(new PlaneGeometry(2, 2), this.downM);
    this.quad.frustumCulled = false;
    this.room.add(this.quad);
  }

  resize(w: number, h: number): void {
    this.scene.setSize(w, h);
    this.down.forEach((d, i) => {
      const k = 2 ** (i + 1);
      const [a, b] = [Math.max(2, w / k), Math.max(2, h / k)].map(Math.floor);
      d.setSize(a, b);
      if (i > 0) this.up[i - 1]?.setSize(a, b);
    });
    this.lastM.uniforms.uAspect.value = w / h;
  }

  /** Only the colours from now on: the softness fades out, then its work is left
   * undone. Half the samples along edges save more than all of that. */
  get isPlain(): boolean {
    return this.plain;
  }
  goPlain(): void {
    this.plain = true;
    this.scene.samples = 2;
    this.scene.dispose();
  }

  /** How clear the air is, and what colour the dust in it. */
  air(dawn: number, haze: Color): void {
    this.lastM.uniforms.uDawn.value = dawn;
    (this.lastM.uniforms.uHaze.value as Color).copy(haze);
  }

  private pass(
    r: WebGLRenderer,
    m: ShaderMaterial,
    into: WebGLRenderTarget | null
  ): void {
    this.quad.material = m;
    r.setRenderTarget(into);
    r.render(this.room, this.eye);
  }

  draw(r: WebGLRenderer, world: Scene, camera: Camera): void {
    r.setRenderTarget(this.scene);
    r.render(world, camera);
    const u = this.lastM.uniforms;
    u.uExposure.value = r.toneMappingExposure;
    u.uMid.value = this.mid;
    const isSoft = !this.plain || this.tilt > 0.02;
    u.uTilt.value = isSoft ? this.tilt : 0;
    u.uGlow.value = GLOW * (this.plain ? Math.min(1, this.tilt * 3) : 1);
    // With nothing there, three reads black.
    u.tGlow.value = isSoft ? this.soften(r) : null;
    this.pass(r, this.lastM, null);
  }

  /** The soft picture, and from it the glow. */
  private soften(r: WebGLRenderer): Texture {
    const from = (t: WebGLRenderTarget, m: ShaderMaterial) => {
      m.uniforms.tFrom.value = t.texture;
      (m.uniforms.uStep.value as Vector2).set(1 / t.width, 1 / t.height);
    };
    let last = this.scene;
    this.down.forEach((to, i) => {
      from(last, this.downM);
      // The first is the soft picture; only what is very bright goes on.
      this.downM.uniforms.uOver.value = i === 1 ? 1.15 : 0;
      this.pass(r, this.downM, to);
      last = to;
    });
    for (let i = STEPS - 2; i >= 1; i -= 1) {
      from(last, this.upM);
      this.upM.uniforms.tMore.value = this.down[i].texture;
      this.pass(r, this.upM, this.up[i - 1]);
      last = this.up[i - 1];
    }
    return last.texture;
  }

  dispose(): void {
    for (const t of [this.scene, ...this.down, ...this.up]) t.dispose();
    for (const m of [this.downM, this.upM, this.lastM]) m.dispose();
    this.quad.geometry.dispose();
  }
}
