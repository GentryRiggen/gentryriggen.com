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
  UnsignedByteType,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type Camera,
  type IUniform,
  type Texture,
  type WebGLRenderer,
} from "three";

/**
 * What a camera does to a picture: bright things glow, the sun's rays come
 * past what stands in front of it, and the whole of it is graded. The world
 * is drawn into a picture with light in it far brighter than white, then laid
 * on the screen. A device that can't keep up skips all of it: the same
 * materials then draw straight to the screen.
 */

const VERT = /* glsl */ `varying vec2 vU;
void main() { vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/** Half the size, only what is brighter than white the first time. */
const DOWN = /* glsl */ `
uniform sampler2D tFrom;
uniform vec2 uStep;
uniform float uOver;
varying vec2 vU;
vec3 at(vec2 o) {
  // One dot of blinding light must not flicker.
  return min(texture2D(tFrom, vU + o * uStep).rgb, vec3(8.0));
}
void main() {
  vec3 c = at(vec2(0.0)) * 0.25;
  c += (at(vec2(-1.0, -1.0)) + at(vec2(1.0, -1.0)) + at(vec2(-1.0, 1.0)) + at(vec2(1.0, 1.0))) * 0.125;
  c += (at(vec2(-2.0, 0.0)) + at(vec2(2.0, 0.0)) + at(vec2(0.0, -2.0)) + at(vec2(0.0, 2.0))) * 0.0625;
  if (uOver > 0.0) {
    float top = max(c.r, max(c.g, c.b));
    float soft = clamp(top - uOver + 0.45, 0.0, 0.9);
    c *= max(top - uOver, soft * soft / 1.8) / max(top, 1e-4);
  }
  gl_FragColor = vec4(c, 1.0);
}`;

/** Back up again, wider each time. */
const UP = /* glsl */ `
uniform sampler2D tFrom;
uniform sampler2D tMore;
uniform vec2 uStep;
uniform float uMix;
varying vec2 vU;
void main() {
  vec3 c = texture2D(tFrom, vU).rgb * 0.25;
  for (int i = 0; i < 4; i += 1) {
    vec2 o = vec2(i < 2 ? -1.0 : 1.0, i == 0 || i == 2 ? -1.0 : 1.0);
    c += texture2D(tFrom, vU + o * uStep).rgb * 0.1875;
  }
  gl_FragColor = vec4(texture2D(tMore, vU).rgb + c * uMix, 1.0);
}`;

/** From everywhere towards the sun, picking up what shines there. */
const RAYS = /* glsl */ `
uniform sampler2D tFrom;
uniform vec2 uSunAt;
varying vec2 vU;
void main() {
  vec2 way = (uSunAt - vU) / 14.0;
  float l = length(way);
  way *= min(1.0, 0.045 / max(l, 1e-4));
  vec2 p = vU + way * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  vec3 c = vec3(0.0);
  float k = 1.0;
  for (int i = 0; i < 14; i += 1) {
    c += min(texture2D(tFrom, p).rgb, vec3(3.0)) * k;
    k *= 0.9;
    p += way;
  }
  gl_FragColor = vec4(c / 8.0, 1.0);
}`;

const LAST = /* glsl */ `
uniform sampler2D tScene;
uniform sampler2D tGlow;
uniform sampler2D tRays;
uniform float uGlow;
uniform float uRays;
uniform vec3 uSunC;
uniform float uExposure;
uniform float uRush;
uniform float uAspect;
varying vec2 vU;
vec3 film(vec3 c) {
  // Khronos's neutral curve: bright toys keep their colours.
  float x = min(c.r, min(c.g, c.b));
  c -= x < 0.08 ? x - 6.25 * x * x : 0.04;
  float peak = max(c.r, max(c.g, c.b));
  if (peak < 0.76) return c;
  float to = 1.0 - 0.0576 / (peak - 0.52);
  c *= to / peak;
  return mix(c, vec3(to), 1.0 - 1.0 / (0.15 * (peak - to) + 1.0));
}
void main() {
  vec2 q = vU - 0.5;
  float r = length(q * vec2(uAspect, 1.0) / max(1.0, uAspect * 0.72));
  vec3 c = clamp(texture2D(tScene, vU).rgb, 0.0, 64.0);
  if (uRush > 0.01) {
    // The edges rush by.
    float much = uRush * smoothstep(0.2, 0.75, r);
    float jig = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    for (int i = 0; i < 8; i += 1) c += texture2D(tScene, vU - q * much * (float(i) + jig) * 0.0085).rgb;
    c /= 9.0;
  }
  c += texture2D(tGlow, vU).rgb * uGlow;
  c += texture2D(tRays, vU).rgb * uSunC * uRays;
  c *= uExposure;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // Cool shadows, warm lights, and a little more of every colour.
  c *= mix(vec3(0.94, 0.99, 1.07), vec3(1.02, 1.0, 0.975), smoothstep(0.02, 0.7, l));
  c = max(vec3(0.0), mix(vec3(l), c, 1.12));
  c = 0.2 * pow(c / 0.2, vec3(1.07));
  c = film(c);
  c *= 1.0 - 0.26 * smoothstep(0.42, 1.0, r);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  // No bands in the sky.
  gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
}`;

const STEPS = 5;

export class Post {
  private readonly scene: WebGLRenderTarget;
  private readonly down: WebGLRenderTarget[] = [];
  private readonly up: WebGLRenderTarget[] = [];
  private readonly rays: WebGLRenderTarget;
  private readonly quad: Mesh;
  private readonly room = new Scene();
  private readonly eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly downM: ShaderMaterial;
  private readonly upM: ShaderMaterial;
  private readonly raysM: ShaderMaterial;
  private readonly lastM: ShaderMaterial;
  private readonly sun = new Vector3();
  private rayHeld = 0;
  /** 0 to 1: how fast it all goes by. */
  rush = 0;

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
    const target = (samples = 0, type = HalfFloatType) =>
      new WebGLRenderTarget(4, 4, {
        type: type as typeof HalfFloatType,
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
      if (i < STEPS - 1) this.up.push(target());
    }
    this.rays = target(0, UnsignedByteType as unknown as typeof HalfFloatType);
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
    this.downM = make(DOWN, {
      tFrom: v(),
      uStep: v(new Vector2()),
      uOver: v(0),
    });
    this.upM = make(UP, {
      tFrom: v(),
      tMore: v(),
      uStep: v(new Vector2()),
      uMix: v(1),
    });
    this.raysM = make(RAYS, { tFrom: v(), uSunAt: v(new Vector2()) });
    this.lastM = make(LAST, {
      tScene: v(this.scene.texture),
      tGlow: v(),
      tRays: v(this.rays.texture),
      uGlow: v(0.16),
      uRays: v(0),
      uSunC: v(new Vector3(1, 1, 1)),
      uExposure: v(1),
      uRush: v(0),
      uAspect: v(1),
    });
    this.quad = new Mesh(new PlaneGeometry(2, 2), this.downM);
    this.quad.frustumCulled = false;
    this.room.add(this.quad);
  }

  resize(w: number, h: number): void {
    this.scene.setSize(w, h);
    for (let i = 0; i < STEPS; i += 1) {
      const k = 2 ** (i + 1);
      const [a, b] = [Math.max(2, w / k), Math.max(2, h / k)].map(Math.floor);
      this.down[i].setSize(a, b);
      this.up[i]?.setSize(a, b);
    }
    this.rays.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
    this.lastM.uniforms.uAspect.value = w / h;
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

  draw(
    r: WebGLRenderer,
    world: Scene,
    camera: Camera,
    light: {
      way: Vector3;
      hue: { r: number; g: number; b: number };
      day: number;
    }
  ): void {
    r.setRenderTarget(this.scene);
    r.render(world, camera);
    const isAuto = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false;

    const from = (t: WebGLRenderTarget, m: ShaderMaterial) => {
      m.uniforms.tFrom.value = t.texture as Texture;
      (m.uniforms.uStep?.value as Vector2 | undefined)?.set(
        1 / t.width,
        1 / t.height
      );
    };
    let last = this.scene;
    this.down.forEach((to, i) => {
      from(last, this.downM);
      this.downM.uniforms.uOver.value = i === 0 ? 1.25 : 0;
      this.pass(r, this.downM, to);
      last = to;
    });
    for (let i = STEPS - 2; i >= 0; i -= 1) {
      from(last, this.upM);
      this.upM.uniforms.tMore.value = this.down[i].texture;
      this.upM.uniforms.uMix.value = 0.95;
      this.pass(r, this.upM, this.up[i]);
      last = this.up[i];
    }

    // Is the sun in the picture, or nearly?
    const s = this.sun.copy(light.way).multiplyScalar(1000);
    s.applyMatrix4(camera.matrixWorldInverse);
    const isAhead = s.z < 0;
    s.applyMatrix4(camera.projectionMatrix);
    const off = Math.max(Math.abs(s.x), Math.abs(s.y));
    const want = isAhead
      ? Math.max(0, Math.min(1, (1.5 - off) / 0.6)) * light.day
      : 0;
    this.rayHeld += (want - this.rayHeld) * 0.12;
    const u = this.lastM.uniforms;
    if (this.rayHeld > 0.01) {
      this.raysM.uniforms.tFrom.value = this.down[1].texture;
      (this.raysM.uniforms.uSunAt.value as Vector2).set(
        s.x * 0.5 + 0.5,
        s.y * 0.5 + 0.5
      );
      this.pass(r, this.raysM, this.rays);
    }
    u.uRays.value = this.rayHeld > 0.01 ? 0.5 * this.rayHeld : 0;
    (u.uSunC.value as Vector3).set(light.hue.r, light.hue.g, light.hue.b);
    u.tGlow.value = last.texture;
    u.uExposure.value = r.toneMappingExposure;
    u.uRush.value = this.rush;
    this.pass(r, this.lastM, null);
    r.shadowMap.autoUpdate = isAuto;
  }

  dispose(): void {
    for (const t of [this.scene, this.rays, ...this.down, ...this.up])
      t.dispose();
    for (const m of [this.downM, this.upM, this.raysM, this.lastM]) m.dispose();
    this.quad.geometry.dispose();
  }
}
