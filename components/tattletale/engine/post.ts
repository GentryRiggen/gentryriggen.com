import {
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
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type Color,
  type IUniform,
  type PerspectiveCamera,
  type Texture,
  type WebGLRenderer,
} from "three";
import type { Set3 } from "../craft/stuff";
import { Lamplight } from "./lamplight";

/**
 * What the film and the lens do to the picture: lamps bloom, the edges go a
 * little soft and dark, shadows are blue and lights are amber, and there is
 * grain in it that changes with the poses. A device that can't keep up loses
 * the softness and the bloom first, and keeps the colours.
 */

const VERT = /* glsl */ `varying vec2 vU;
void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const DOWN = /* glsl */ `
uniform sampler2D tFrom;
uniform vec2 uStep;
uniform float uOver;
/** How much of it has a picture in it: see Post.draw. */
uniform vec2 uPart;
varying vec2 vU;
vec3 at(vec2 o) { return min(texture2D(tFrom, min(vU * uPart + o * uStep, uPart - uStep * 0.5)).rgb, vec3(9.0)); }
void main() {
  vec3 c = at(vec2(0.0)) * 0.25;
  c += (at(vec2(-1.0, -1.0)) + at(vec2(1.0, -1.0)) + at(vec2(-1.0, 1.0)) + at(vec2(1.0, 1.0))) * 0.125;
  c += (at(vec2(-2.0, 0.0)) + at(vec2(2.0, 0.0)) + at(vec2(0.0, -2.0)) + at(vec2(0.0, 2.0))) * 0.0625;
  if (uOver > 0.0) {
    float top = max(c.r, max(c.g, c.b));
    float soft = clamp(top - uOver + 0.4, 0.0, 0.8);
    c *= max(top - uOver, soft * soft / 1.6) / max(top, 1e-4);
  }
  gl_FragColor = vec4(c, texture2D(tFrom, vU * uPart).a);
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
uniform float uQuick;
uniform vec2 uPart;
uniform vec2 uStep;
uniform float uGlow;
uniform float uExposure;
/** How strong the lens is: what is well before or behind the house is soft. */
uniform float uLens;
/** The night's own colour, in the dark parts. */
uniform vec3 uCold;
uniform float uAspect;
/** The house telling what happened: lights out, and a torch on what matters:
 * there, and on her. How wide, and how bright each is. */
uniform float uOld;
uniform float uRush;
uniform vec4 uTorch;
uniform vec3 uBeam;
uniform float uFrame;
varying vec2 vU;
float blur(float z) {
  float back = smoothstep(2.4, 13.0, -z) * step(-24.0, z);
  return max(back, smoothstep(1.9, 6.5, z) * 0.9) * uLens;
}
float rub(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 film(vec3 c) {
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
  float r = length(q * vec2(min(uAspect, 1.9), 1.0) / max(1.0, uAspect * 0.72));
  // Running back, it slips sideways in the gate a little.
  vec2 at = vU;
  if (uRush > 0.01) {
    float row = floor(vU.y * 70.0);
    at.x += uRush * 0.012 * (rub(vec2(row, uFrame)) - 0.5) * step(0.55, rub(vec2(uFrame, row)));
  }
  vec4 here = texture2D(tScene, min(at * uPart, uPart - uStep * 0.5));
  vec3 c = clamp(here.rgb, 0.0, 64.0);
  float edge = smoothstep(0.55, 1.1, r) * 0.6 * uTilt;
  float off = max(edge, blur(here.a));
  if (off > 0.01) {
    float turn = rub(gl_FragCoord.xy) * 6.283;
    vec3 sum = c * 0.6;
    float all = 0.6;
    for (int i = 0; i < 12; i += 1) {
      if (i > 4 && uQuick > 0.5) break;
      float a = turn + float(i) * 2.39996;
      float d = sqrt((float(i) + 0.5) / (uQuick > 0.5 ? 5.0 : 12.0)) * off * 0.0075;
      vec4 s = texture2D(tSoft, vU + vec2(cos(a) / uAspect, sin(a)) * d);
      // What is sharp, and nearer, doesn't smear over what isn't.
      float w = s.a > here.a + 0.8 ? clamp((edge + blur(s.a)) * 3.0, 0.0, 1.0) : 1.0;
      // Lights out of focus are round, and bright.
      w *= 1.0 + min(2.5, dot(s.rgb, vec3(0.33)));
      sum += min(s.rgb, vec3(6.0)) * w;
      all += w;
    }
    c = mix(c, sum / all, smoothstep(0.0, 0.25, off));
  }
  // Light creeps into the film round a lamp, and comes back redder.
  c += texture2D(tGlow, vU).rgb * uGlow * vec3(1.12, 0.97, 0.84);
  c *= uExposure;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c *= mix(uCold, vec3(1.05, 1.0, 0.93), smoothstep(0.015, 0.42, l));
  c *= pow(max(l, 1e-4) / 0.2, 0.1);
  c = mix(vec3(l), c, 0.93);
  c = film(c);
  c *= 1.0 - 0.42 * smoothstep(0.4, 1.02, r);
  if (uOld > 0.0) {
    vec2 k = vec2(uAspect, 1.0);
    float a = smoothstep(1.3, 0.72, length((vU - uTorch.xy) * k) / uBeam.x) * uBeam.y;
    float b = smoothstep(1.3, 0.6, length((vU - uTorch.zw) * k * vec2(1.0, 0.72)) / uBeam.x) * uBeam.z;
    float lit = 1.0 - (1.0 - a) * (1.0 - b);
    float g = dot(c, vec3(0.3, 0.59, 0.11));
    vec3 dark = mix(vec3(g), c, 0.22) * vec3(0.3, 0.42, 0.86) * 0.82 + vec3(0.004, 0.007, 0.02);
    c = mix(c, mix(dark, c * vec3(1.1, 1.04, 0.95), lit), uOld);
    c += uOld * uRush * 0.05 * g * step(0.5, fract(vU.y * 70.0));
  }
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  float grain = rub(floor(gl_FragCoord.xy / 1.5) + fract(uFrame * 0.137) * 91.0) - 0.5;
  gl_FragColor.rgb += grain * (0.022 + uOld * 0.012) * (1.0 - 0.5 * l);
}`;

type P2 = readonly [number, number];

const STEPS = 5;
const GLOW = 0.17;

export class Post {
  private readonly scene: WebGLRenderTarget;
  private readonly down: WebGLRenderTarget[] = [];
  private readonly up: WebGLRenderTarget[] = [];
  /** For a photo, in place of the first of those. */
  private other: WebGLRenderTarget | null = null;
  private readonly quad: Mesh;
  private readonly room = new Scene();
  private readonly eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly downM: ShaderMaterial;
  private readonly upM: ShaderMaterial;
  private readonly lastM: ShaderMaterial;
  /** 0 to 1: how much the edges go out of focus. */
  tilt = 1;
  /** How much of the world is in the picture, if the camera can't say. */
  tall: number | null = null;
  private plain = false;
  private light: Lamplight | null = null;
  /** 0 to 1: how far the felt-out dark has come up. */
  private lit = 0;
  private isRich = true;
  private beat = 0;
  /** How much of the big picture is drawn in, each way. */
  private readonly part = new Vector2(1, 1);
  private size: [number, number] = [4, 4];
  private readonly set: Record<string, IUniform>;

  /** Null on a device that can't draw into a picture with that much light. */
  static make(r: WebGLRenderer, set: Set3): Post | null {
    if (
      !r.extensions.has("EXT_color_buffer_float") &&
      !r.extensions.has("EXT_color_buffer_half_float")
    )
      return null;
    const post = new Post(set);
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

  private constructor(private readonly on: Set3) {
    this.set = on.uniforms;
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
    this.downM = make(DOWN, {
      tFrom: v(),
      uStep: step(),
      uOver: v(0),
      uPart: v(new Vector2(1, 1)),
    });
    this.upM = make(UP, { tFrom: v(), tMore: v(), uStep: step() });
    this.lastM = make(LAST, {
      tScene: v(this.scene.texture),
      tSoft: v(this.down[0].texture),
      tGlow: v(),
      uTilt: v(1),
      uQuick: this.set.uQuick,
      uPart: v(this.part),
      uStep: step(),
      uGlow: v(GLOW),
      uExposure: v(1),
      uLens: v(1),
      uCold: v(new Vector3(0.86, 0.97, 1.16)),
      uAspect: v(1),
      uOld: v(0),
      uRush: v(0),
      uTorch: v(new Vector4(0.5, 0.5, 0.5, 0.5)),
      uBeam: v(new Vector3(0.3, 0, 0)),
      uFrame: v(0),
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
    this.size = [w, h];
    this.light?.resize(w, h);
  }

  /** Only the colours from now on: the softness fades out, then its work is left
   * undone. Half the samples along edges save more than all of that. */
  get isPlain(): boolean {
    return this.plain;
  }
  goPlain(): void {
    this.goFair();
    this.plain = true;
    this.scene.samples = 2;
    this.scene.dispose();
  }

  /** No more feeling about in the dark: the lamps go where they always went. */
  goFair(): void {
    this.isRich = false;
  }
  get isFair(): boolean {
    return !this.isRich;
  }

  /** The dark that was felt out comes up, or goes, and never at once. */
  private feel(
    r: WebGLRenderer,
    camera: PerspectiveCamera,
    isMoving: boolean
  ): void {
    const { set } = this;
    const to = this.isRich ? 1 : 0;
    this.lit += Math.max(-0.05, Math.min(0.05, to - this.lit));
    if (this.lit <= 0) {
      this.light?.dispose();
      this.light = null;
      set.uMirrorOn.value = 0;
      return;
    }
    if (!this.light) {
      this.light = new Lamplight(
        this.scene.texture,
        this.part,
        set,
        this.on.rooms,
        2
      );
      this.light.resize(...this.size);
    }
    // On the move, what is there mostly just goes along: the picture has to
    // stay under the finger.
    this.beat = isMoving ? (this.beat + 1) % 4 : 0;
    this.light.draw(camera, (m, into) => this.pass(r, m, into), this.beat > 0);
    set.uLitOn.value = this.lit;
    set.uMirror.value = this.down[0].texture;
    // The light is fitted to edges by that too, so neither goes without it.
    if (this.tilt <= 0.02) set.uLitOn.value = 0;
    set.uMirrorOn.value = this.tilt > 0.02 ? this.lit : 0;
  }

  /** Lights out for the telling (0 to 1), how fast it runs back, and which
   * picture of the film this is. */
  film(old: number, rush: number, frame: number): void {
    const { uOld, uRush, uFrame } = this.lastM.uniforms;
    uOld.value = old;
    uRush.value = rush;
    uFrame.value = frame % 997;
  }
  /** The torch, on two places (0 to 1 each way), so wide and so bright. */
  shine(a: P2, b: P2, wide: number, one: number, two: number): void {
    const { uTorch, uBeam } = this.lastM.uniforms;
    (uTorch.value as Vector4).set(a[0], a[1], b[0], b[1]);
    (uBeam.value as Vector3).set(wide, one, two);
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

  /**
   * One picture from somewhere else, between two of the film: what the next
   * one goes by, its light and what shines in it, is left as it was.
   */
  photo(r: WebGLRenderer, world: Scene, camera: PerspectiveCamera): void {
    const [soft] = this.down;
    const { tSoft } = this.lastM.uniforms;
    this.other ??= soft.clone();
    this.other.setSize(soft.width, soft.height);
    this.down[0] = this.other;
    tSoft.value = this.other.texture;
    this.draw(r, world, camera, false, true);
    this.down[0] = soft;
    tSoft.value = soft.texture;
  }

  draw(
    r: WebGLRenderer,
    world: Scene,
    camera: PerspectiveCamera,
    isMoving: boolean,
    isPhoto = false
  ): void {
    // Fewer dots on the move, in a corner of the same picture: nobody can tell
    // then, and everybody feels a house that lags behind their finger.
    const [w, h] = this.size;
    const k = isMoving
      ? Math.min(1, Math.max(0.72, 1.4 / r.getPixelRatio()))
      : 1;
    const a = Math.round(w * k);
    const b = Math.round(h * k);
    this.part.set(a / w, b / h);
    this.scene.viewport.set(0, 0, a, b);
    this.scene.scissor.set(0, 0, a, b);
    (this.lastM.uniforms.uStep.value as Vector2).set(1 / w, 1 / h);
    r.setRenderTarget(this.scene);
    this.set.uQuick.value = isMoving ? 1 : 0;
    this.set.uDeep.value = 1;
    r.render(world, camera);
    this.set.uDeep.value = 0;
    const u = this.lastM.uniforms;
    u.uExposure.value = r.toneMappingExposure;
    if (this.plain) this.tilt = Math.max(0, this.tilt - 0.03);
    const isSoft = this.tilt > 0.02;
    u.uTilt.value = isSoft ? this.tilt : 0;
    u.uGlow.value = GLOW * (this.plain ? Math.min(1, this.tilt * 3) : 1);
    // With nothing there, three reads black.
    u.tGlow.value = isSoft ? this.soften(r) : null;
    // Nearer, the lens is stronger, as it is with a real one.
    const tall =
      this.tall ??
      2 * (camera.position.z - 1) * Math.tan((camera.fov * Math.PI) / 360);
    u.uLens.value = isSoft
      ? this.tilt * Math.max(0.5, Math.min(1.5, 11 / tall))
      : 0;
    const key = this.set.uOutKey.value as Color;
    const most = Math.max(key.r, key.g, key.b, 1e-3);
    (u.uCold.value as Vector3).set(
      0.84 + (key.r / most) * 0.05,
      0.9 + (key.g / most) * 0.09,
      1.06 + (key.b / most) * 0.1
    );
    this.pass(r, this.lastM, null);
    if (isPhoto) return;
    this.feel(r, camera, isMoving);
    (this.set.uWayWas.value as Vector4).copy(this.set.uWay.value as Vector4);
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
      const { uPart } = this.downM.uniforms;
      if (i === 0) (uPart.value as Vector2).copy(this.part);
      else (uPart.value as Vector2).set(1, 1);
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
    this.light?.dispose();
    this.other?.dispose();
    for (const t of [this.scene, ...this.down, ...this.up]) t.dispose();
    for (const m of [this.downM, this.upM, this.lastM]) m.dispose();
    this.quad.geometry.dispose();
  }
}
