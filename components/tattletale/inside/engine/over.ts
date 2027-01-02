import {
  AlwaysDepth,
  CustomBlending,
  Matrix4,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  SrcColorFactor,
  Vector2,
  Vector3,
  ZeroFactor,
  type DepthTexture,
  type PerspectiveCamera,
  type WebGLRenderer,
} from "three";
import { DARK, LIT, type Dark } from "./dark";

/**
 * What goes over a picture that a room's look has drawn its own way. That
 * leaves only colours on the screen: how far off everything was is put back
 * first, so that the pale shape of you still knows what it is behind.
 */

const QUAD = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/** Only on your own screen: a camera has to ask for it. */
export const MINE = 1;

export class Over {
  private readonly pane = new Scene();
  private readonly flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly quad = new Mesh(new PlaneGeometry(2, 2));
  private readonly far = new ShaderMaterial({
    vertexShader: QUAD,
    fragmentShader: /* glsl */ `
varying vec2 vUv;
uniform sampler2D uDepth;
void main() {
  gl_FragColor = vec4(0.0);
  gl_FragDepth = texture2D(uDepth, vUv).r;
}`,
    uniforms: { uDepth: { value: null } },
    depthFunc: AlwaysDepth,
    colorWrite: false,
  });
  private readonly shade = new ShaderMaterial({
    vertexShader: QUAD,
    fragmentShader: /* glsl */ `
varying vec2 vUv;
uniform sampler2D uFar;
uniform sampler2D uDepth;
uniform vec2 uDot;
uniform mat4 uBack;
uniform mat4 uEye;
uniform mat4 uSee;
uniform vec3 uMe;
${LIT}
void main() {
  float d = texture2D(uFar, vUv).r;
  vec4 at = uBack * vec4(vec3(vUv, d) * 2.0 - 1.0, 1.0);
  vec3 here = at.xyz / at.w;
  // Whoever it is is always there to be seen, in the dark too.
  float me = smoothstep(0.42, 0.3, length(here.xz - uMe.xz)) * step(here.y, uMe.y + 0.35);
  at = uEye * vec4(here, 1.0);
  gl_FragColor = vec4(mix(${DARK}, vec3(1.0), d < 1.0 ? max(me, litAt(uSee * at, -at.z)) : 0.0), 1.0);
}`,
    uniforms: {
      uFar: { value: null },
      uDepth: { value: null },
      uDot: { value: new Vector2() },
      uBack: { value: new Matrix4() },
      uEye: { value: new Matrix4() },
      uSee: { value: new Matrix4() },
      uMe: { value: new Vector3() },
    },
    blending: CustomBlending,
    blendSrc: ZeroFactor,
    blendDst: SrcColorFactor,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });

  constructor() {
    this.quad.frustumCulled = false;
    this.pane.add(this.quad);
  }

  private pass(gl: WebGLRenderer, material: ShaderMaterial): void {
    this.quad.material = material;
    const was = gl.autoClear;
    gl.autoClear = false;
    gl.render(this.pane, this.flat);
    gl.autoClear = was;
  }

  /** How far off it all is, back on the screen. */
  lay(gl: WebGLRenderer, depth: DepthTexture): void {
    gl.setRenderTarget(null);
    gl.clear(false, true, true);
    this.far.uniforms.uDepth.value = depth;
    this.pass(gl, this.far);
  }

  /** Dark, but for what those eyes see: as `Dark` does for a plain picture. */
  cover(
    gl: WebGLRenderer,
    camera: PerspectiveCamera,
    depth: DepthTexture,
    dark: Dark
  ): void {
    const { uniforms: u } = this.shade;
    const d = dark.uniforms;
    u.uFar.value = depth;
    u.uDepth.value = d.uDepth.value;
    u.uDot.value.copy(d.uDot.value);
    u.uEye.value.copy(d.uEye.value);
    u.uSee.value.copy(d.uSee.value);
    u.uMe.value.copy(dark.at);
    u.uBack.value
      .copy(camera.matrixWorld)
      .multiply(camera.projectionMatrixInverse);
    this.pass(gl, this.shade);
  }

  dispose(): void {
    this.quad.geometry.dispose();
    this.far.dispose();
    this.shade.dispose();
  }
}
