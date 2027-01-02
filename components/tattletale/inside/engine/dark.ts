import {
  CustomBlending,
  DepthTexture,
  DoubleSide,
  Matrix4,
  MeshBasicMaterial,
  NotEqualStencilFunc,
  PerspectiveCamera,
  ReplaceStencilOp,
  ShaderMaterial,
  SrcColorFactor,
  UnsignedIntType,
  Vector2,
  WebGLRenderTarget,
  ZeroFactor,
  type PerspectiveCamera as Eye,
  type Scene,
  type WebGLRenderer,
} from "three";
import { HALF_TALL, HALF_WIDE } from "@/lib/tattletale/inside/sight";
import type { Gaze } from "@/lib/tattletale/inside/types";

/**
 * The house from outside, as somebody who is looking for you may see it: lit
 * is what those eyes see this moment, and all the rest is dark. Whatever the
 * room looks like, it is drawn as ever, and then everything not in front of
 * the eyes is darkened, dot by dot. What stands there in the dark is the
 * rules' business: see `seenBy`.
 */

const NEAR = 0.08;
const FAR = 14;
const W = 768;
const H = 614;

const VERT = /* glsl */ `
varying vec4 vLit;
varying float vFar;
uniform mat4 uEye;
uniform mat4 uSee;
void main() {
  #include <begin_vertex>
  #include <project_vertex>
  vec4 at = uEye * modelMatrix * vec4(transformed, 1.0);
  vFar = -at.z;
  vLit = uSee * at;
}
`;
const FRAG = /* glsl */ `
varying vec4 vLit;
varying float vFar;
uniform sampler2D uDepth;
uniform vec2 uDot;
const float NEAR = ${NEAR.toFixed(3)};
const float FAR = ${FAR.toFixed(3)};
float farAt(vec2 at) {
  float d = texture2D(uDepth, at).r;
  return NEAR * FAR / (FAR - d * (FAR - NEAR));
}
void main() {
  float lit = 0.0;
  if (vLit.w > 0.0) {
    vec2 at = vLit.xy / vLit.w;
    vec2 edge = 1.0 - smoothstep(0.9, 1.0, abs(at));
    vec2 uv = at * 0.5 + 0.5;
    float clear = 0.0;
    for (int i = 0; i < 4; i++) {
      vec2 o = vec2(mod(float(i), 2.0) - 0.5, floor(float(i) * 0.5) - 0.5);
      clear += step(vFar - 0.035 - vFar * 0.006, farAt(uv + o * uDot));
    }
    lit = clear * 0.25 * edge.x * edge.y;
  }
  gl_FragColor = vec4(mix(vec3(0.13, 0.15, 0.23), vec3(1.0), lit), 1.0);
}
`;

export class Dark {
  private readonly eye = new PerspectiveCamera(
    (HALF_TALL * 2 * 180) / Math.PI,
    Math.tan(HALF_WIDE) / Math.tan(HALF_TALL),
    NEAR,
    FAR
  );
  private readonly target = new WebGLRenderTarget(W, H, {
    depthTexture: new DepthTexture(W, H, UnsignedIntType),
  });
  private readonly solid = new MeshBasicMaterial({
    side: DoubleSide,
    colorWrite: false,
  });
  private readonly shade = new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uDepth: { value: this.target.depthTexture },
      uDot: { value: new Vector2(1.5 / W, 1.5 / H) },
      uEye: { value: new Matrix4() },
      uSee: { value: new Matrix4() },
    },
    blending: CustomBlending,
    blendSrc: ZeroFactor,
    blendDst: SrcColorFactor,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    // Each dot is darkened once, whatever lies on top of what.
    stencilWrite: true,
    stencilRef: 2,
    stencilFunc: NotEqualStencilFunc,
    stencilZPass: ReplaceStencilOp,
  });

  /** What is in front of the eyes: with every wall in its place. */
  see(gl: WebGLRenderer, scene: Scene, eye: Gaze): void {
    aim(this.eye, eye);
    const { uniforms: u } = this.shade;
    u.uEye.value.copy(this.eye.matrixWorldInverse);
    u.uSee.value.copy(this.eye.projectionMatrix);
    plainly(gl, scene, this.solid, () => {
      gl.setRenderTarget(this.target);
      gl.clear();
      gl.render(scene, this.eye);
      gl.setRenderTarget(null);
    });
  }

  /** Over the picture that has just been drawn with that camera. */
  cover(gl: WebGLRenderer, scene: Scene, camera: Eye): void {
    const was = gl.autoClear;
    gl.autoClear = false;
    plainly(gl, scene, this.shade, () => gl.render(scene, camera));
    gl.autoClear = was;
  }

  dispose(): void {
    this.target.depthTexture?.dispose();
    this.target.dispose();
    this.solid.dispose();
    this.shade.dispose();
  }
}

/** All of it in that one material, and no shadows worked out for it. */
function plainly(
  gl: WebGLRenderer,
  scene: Scene,
  material: MeshBasicMaterial | ShaderMaterial,
  draw: () => void
): void {
  const { autoUpdate, needsUpdate } = gl.shadowMap;
  const back = scene.background;
  scene.overrideMaterial = material;
  scene.background = null;
  gl.shadowMap.autoUpdate = false;
  gl.shadowMap.needsUpdate = false;
  draw();
  scene.overrideMaterial = null;
  scene.background = back;
  gl.shadowMap.autoUpdate = autoUpdate;
  gl.shadowMap.needsUpdate = needsUpdate;
}

/** Where those eyes look: 0 is +z, and up is up. */
export function aim(camera: Eye, { x, y, z, turn, tilt }: Gaze): void {
  camera.position.set(x, y, z);
  const flat = Math.cos(tilt);
  camera.lookAt(
    x + Math.sin(turn) * flat,
    y + Math.sin(tilt),
    z + Math.cos(turn) * flat
  );
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

/** At least as wide as what a seeker is told of, whatever the screen's shape. */
export const fovFor = (aspect: number): number =>
  (2 * Math.max(HALF_TALL, Math.atan(Math.tan(HALF_WIDE) / aspect)) * 180) /
  Math.PI;
