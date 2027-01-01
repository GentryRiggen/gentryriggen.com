import {
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
  type BufferGeometry,
} from "three";
import type { Shared } from "./glsl";
import { PAINT_FRAG } from "./things";

/** Many of one animal in one draw, each walked by the shader. */

const VERT = /* glsl */ `
attribute vec3 color;
attribute float part;
attribute vec3 joint;
/** Where, and which way it faces. */
attribute vec4 place;
/** Its stride, how much it walks, how low its head is, how it lies: 1 down. */
attribute vec4 pose;
/** Size, how far its wings are open, how it leans over the ground, a turn of the head. */
attribute vec4 more;
attribute vec3 tint;
varying vec3 vP;
varying vec3 vN;
varying vec3 vC;
varying float vLit;
uniform float uTime;
void about(inout vec3 p, inout vec3 n, vec3 at, int axis, float a) {
  float c = cos(a), s = sin(a);
  p -= at;
  if (axis == 0) { p.yz = mat2(c, s, -s, c) * p.yz; n.yz = mat2(c, s, -s, c) * n.yz; }
  else if (axis == 1) { p.xz = mat2(c, -s, s, c) * p.xz; n.xz = mat2(c, -s, s, c) * n.xz; }
  else { p.xy = mat2(c, s, -s, c) * p.xy; n.xy = mat2(c, s, -s, c) * n.xy; }
  p += at;
}
void main() {
  vec3 p = position;
  vec3 n = normal;
  int k = int(part + 0.5);
  float stride = pose.x, walk = pose.y, low = pose.z, lie = pose.w;
  if (k >= 1 && k <= 4) {
    // Two by two across; folded away under it as it lies down.
    float turn = (k == 1 || k == 4) ? 0.0 : 3.1416;
    about(p, n, joint, 0, sin(stride + turn) * 0.62 * walk);
    p.y = mix(p.y, max(p.y, joint.y * 0.75 + p.y * 0.25), lie);
  } else if (k == 5) {
    about(p, n, joint, 0, low * 1.15 + sin(stride * 2.0) * 0.05 * walk + (1.0 - walk) * sin(uTime * 1.3 + place.x) * 0.03);
    about(p, n, joint, 1, more.w);
  } else if (k == 6) {
    about(p, n, joint, 1, sin(uTime * 7.0 + place.x * 3.0) * 0.4 * smoothstep(0.35, 0.95, sin(uTime * 0.6 + place.z)));
  } else if (k >= 7) {
    float side = k == 7 ? -1.0 : 1.0;
    float open1 = more.y;
    // Shut, the wing hangs along the body and is short.
    p.x = joint.x + (p.x - joint.x) * mix(0.5, 1.0, open1);
    p.z = joint.z + (p.z - joint.z) * mix(1.25, 1.0, open1) - (1.0 - open1) * 0.06;
    about(p, n, joint, 2, side * mix(-1.35, sin(stride) * 0.85, open1));
  }
  // It bobs as it goes, and sinks to the ground to rest.
  p.y += abs(sin(stride)) * 0.045 * walk - lie * 0.16;
  float c = cos(more.z), s = sin(more.z);
  p.yz = mat2(c, s, -s, c) * p.yz;
  n.yz = mat2(c, s, -s, c) * n.yz;
  c = cos(place.w); s = sin(place.w);
  p.xz = mat2(c, -s, s, c) * p.xz;
  n.xz = mat2(c, -s, s, c) * n.xz;
  vP = place.xyz + p * more.x;
  vN = n;
  vC = color * tint;
  vLit = 0.0;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;

export interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  stride: number;
  walk: number;
  low: number;
  lie: number;
  size: number;
  wings: number;
  lean: number;
  look: number;
}

export class Beasts {
  readonly mesh: Mesh;
  private readonly g: InstancedBufferGeometry;
  private readonly m: ShaderMaterial;
  private readonly lists: InstancedBufferAttribute[];
  private readonly tints: InstancedBufferAttribute;

  constructor(
    u: Shared,
    from: BufferGeometry,
    private readonly most: number
  ) {
    const g = new InstancedBufferGeometry();
    for (const name of Object.keys(from.attributes))
      g.setAttribute(name, from.getAttribute(name));
    this.lists = ["place", "pose", "more"].map((name) => {
      const a = new InstancedBufferAttribute(new Float32Array(most * 4), 4);
      a.setUsage(DynamicDrawUsage);
      g.setAttribute(name, a);
      return a;
    });
    this.tints = new InstancedBufferAttribute(
      new Float32Array(most * 3).fill(1),
      3
    );
    g.setAttribute("tint", this.tints);
    g.instanceCount = 0;
    this.g = g;
    this.m = new ShaderMaterial({
      uniforms: {
        ...u,
        uGlowing: { value: 0 },
        uOwn: { value: -1 },
        uFound: { value: 0 },
      },
      vertexShader: VERT,
      fragmentShader: PAINT_FRAG,
      side: DoubleSide,
    });
    this.mesh = new Mesh(g, this.m);
    this.mesh.frustumCulled = false;
  }

  tint(i: number, r: number, g: number, b: number): void {
    this.tints.setXYZ(i, r, g, b);
    this.tints.needsUpdate = true;
  }

  /** The first `most` of them. */
  show(list: readonly Pose[], most: number): void {
    const n = Math.min(this.most, most);
    const [place, pose, more] = this.lists;
    for (let i = 0; i < n; i += 1) {
      const p = list[i];
      place.setXYZW(i, p.x, p.y, p.z, p.yaw);
      pose.setXYZW(i, p.stride, p.walk, p.low, p.lie);
      more.setXYZW(i, p.size, p.wings, p.lean, p.look);
    }
    for (const a of this.lists) a.needsUpdate = true;
    this.g.instanceCount = n;
    this.mesh.visible = n > 0;
  }

  dispose(): void {
    this.g.dispose();
    this.m.dispose();
  }
}
