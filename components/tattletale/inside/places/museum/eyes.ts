import {
  BufferAttribute,
  BufferGeometry,
  CustomBlending,
  Matrix4,
  Mesh,
  OneFactor,
  ShaderMaterial,
  SrcAlphaFactor,
  ZeroFactor,
} from "three";
import { SEE_THROUGH } from "../../engine/look";

/**
 * A small light in each of his eye holes: it is what makes a skull somebody.
 * They turn to whoever looks at him, so that his face is a friendly one from
 * the front, from the side and from above.
 */

/** Where they are in his skull, in his own metres. */
const AT = [0.118, 0.066, 0.352] as const;
const SIZE = 0.1;
/** So far they come out of their holes towards you. */
const PROUD = 0.1;

export interface Look {
  /** 0 shut, 1 as they are, more is wide. */
  open: number;
  /** Smiling: the lower lid comes up. */
  happy: number;
  lit: number;
}

export class Eyes {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;

  constructor() {
    const g = new BufferGeometry();
    const at: number[] = [];
    const corner: number[] = [];
    for (const side of [-1, 1])
      for (const [x, y] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        at.push(AT[0] * side, AT[1], AT[2]);
        corner.push(x, y);
      }
    g.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
    g.setAttribute("corner", new BufferAttribute(new Float32Array(corner), 2));
    this.mesh = new Mesh(
      g,
      new ShaderMaterial({
        uniforms: {
          uSkull: { value: new Matrix4() },
          uSize: { value: SIZE },
          uOpen: { value: 0 },
          uHappy: { value: 0 },
          uLit: { value: 0 },
        },
        vertexShader: /* glsl */ `
          attribute vec2 corner;
          uniform mat4 uSkull;
          uniform float uSize;
          varying vec2 vAt;
          void main() {
            vAt = corner;
            vec3 c = (viewMatrix * uSkull * vec4(position, 1.0)).xyz;
            // Upright in his head, whichever way he holds it.
            vec2 up = (viewMatrix * uSkull * vec4(0.0, 1.0, 0.0, 0.0)).xy;
            vec2 fore = (viewMatrix * uSkull * vec4(0.0, 0.0, -1.0, 0.0)).xy;
            up = normalize(up * 1.0 + fore * 0.35 + vec2(0.0, 0.02));
            vec2 side = vec2(up.y, -up.x);
            float s = length(uSkull[0].xyz);
            c -= normalize(c) * ${PROUD.toFixed(3)} * s;
            c.xy += (side * corner.x + up * corner.y) * uSize * s;
            gl_Position = projectionMatrix * vec4(c, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform float uOpen, uHappy, uLit;
          varying vec2 vAt;
          void main() {
            vec2 p = vAt;
            float r = length(p);
            // A lid from above, and one from below when he is pleased.
            float top = mix(-0.5, 0.62, clamp(uOpen, 0.0, 1.0)) - p.y - p.x * p.x * 0.4;
            float low = p.y - mix(-0.8, -0.12 - p.x * p.x * 0.8, uHappy);
            float lid = smoothstep(0.0, 0.08, top) * smoothstep(0.0, 0.08, low);
            float ball = smoothstep(0.6, 0.54, r) * lid;
            // Round and dark and large in the middle: a puppy's.
            float wide = mix(0.33, 0.25, clamp(uOpen - 0.9, 0.0, 0.4) * 2.5);
            float pupil = smoothstep(wide + 0.06, wide, r);
            float glint = smoothstep(0.15, 0.09, length(p - vec2(0.13, 0.17)));
            glint += 0.5 * smoothstep(0.08, 0.04, length(p + vec2(0.14, 0.13)));
            vec3 c = vec3(0.4, 0.31, 0.17) * (1.0 - 0.45 * smoothstep(0.35, 0.6, r));
            c = mix(c, vec3(0.03, 0.016, 0.008), pupil) + vec3(0.7, 0.66, 0.56) * glint;
            float halo = exp(-r * r * 4.0) * (1.0 - smoothstep(0.7, 1.0, r)) * lid;
            // Shut, they are two small smiles.
            float shut = (1.0 - smoothstep(0.03, 0.2, uOpen)) * smoothstep(0.09, 0.03, abs(p.y + 0.16 - p.x * p.x * 0.7)) * smoothstep(0.55, 0.45, abs(p.x));
            c = mix(c, vec3(0.5, 0.4, 0.24), shut);
            ball = max(ball, shut);
            gl_FragColor = vec4((c * ball + vec3(0.07, 0.05, 0.025) * halo) * uLit, 1.0 - ball * uLit);
          }`,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        side: 2,
        blending: CustomBlending,
        blendSrc: OneFactor,
        blendDst: SrcAlphaFactor,
        blendSrcAlpha: ZeroFactor,
        blendDstAlpha: OneFactor,
      })
    );
    this.mesh.frustumCulled = false;
    this.mesh.userData[SEE_THROUGH] = true;
    this.mesh.renderOrder = 4;
  }

  update(skull: Matrix4, { open, happy, lit }: Look): void {
    const { uniforms: u } = this.mesh.material;
    (u.uSkull.value as Matrix4).copy(skull);
    u.uOpen.value = open;
    u.uHappy.value = happy;
    u.uLit.value = lit;
    this.mesh.visible = lit > 0.01;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
