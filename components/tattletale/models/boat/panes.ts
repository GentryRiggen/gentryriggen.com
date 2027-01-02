import {
  CircleGeometry,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
  type IUniform,
} from "three";
import { ball, block, brass, Craft, ring } from "../../craft/mesh";
import { BACK, floorY } from "../../engine/layout";
import type { Kit } from "./live";

/**
 * Portholes, seen from indoors: each no bigger than a dinner plate, with the
 * weather in it, and the sea staying level while the boat does not.
 */

interface Pane {
  f: number;
  x: number;
  y: number;
  r: number;
  /** Below the water there is somebody about. */
  isUnder?: boolean;
}

export const PANES: readonly Pane[] = [
  { f: 0, x: 1.62, y: 1.5, r: 0.16 },
  { f: 0, x: 7.8, y: 1.56, r: 0.24, isUnder: true },
  { f: 0, x: 11.42, y: 1.66, r: 0.2 },
  { f: 1, x: 0.78, y: 1.92, r: 0.17 },
  { f: 1, x: 9.84, y: 1.5, r: 0.2 },
  { f: 1, x: 10.46, y: 1.5, r: 0.2 },
  { f: 2, x: 6.5, y: 1.66, r: 0.21 },
  { f: 2, x: 7.1, y: 1.66, r: 0.21 },
  { f: 2, x: 12.5, y: 1.72, r: 0.18 },
];

const Z = BACK + 0.05;

/** The brass round them, screwed down, with a hinge and a clip. */
export function buildRims(): Craft {
  const c = new Craft();
  for (const { f, x, y, r } of PANES) {
    const at = [x, floorY(f) + y, Z] as const;
    c.add(ring(r + 0.02, 0.036), "#d8a94e", brass, {
      at: [at[0], at[1], Z + 0.02],
    });
    c.add(ring(r - 0.014, 0.012), "#f0c878", brass, {
      at: [at[0], at[1], Z + 0.05],
    });
    for (let i = 0; i < 8; i += 1) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      c.add(ball(0.011, 6), "#8a5a2a", brass, {
        at: [
          at[0] + Math.cos(a) * (r + 0.022),
          at[1] + Math.sin(a) * (r + 0.022),
          Z + 0.054,
        ],
      });
    }
    c.add(block(0.05, 0.09, 0.04, 0.01), "#d8a94e", brass, {
      at: [at[0] - r - 0.05, at[1] - 0.045, Z + 0.02],
    });
    c.add(ball(0.028, 8), "#d8a94e", brass, {
      at: [at[0] + r + 0.06, at[1], Z + 0.04],
    });
  }
  return c;
}

const VERT = /* glsl */ `
attribute vec4 aPane;
varying vec2 vP; varying vec3 vIs; varying float vZ; uniform vec4 uWay;
void main(){
  vP = position.xy; vIs = vec3(aPane.w < 0.0 ? 1.0 : 0.0, aPane.x, abs(aPane.w));
  vec3 p = vec3(aPane.xy + position.xy * abs(aPane.w), aPane.z);
  vZ = dot(p.xyz, uWay.xyz) + uWay.w;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;

const FRAG = /* glsl */ `
varying vec2 vP; varying vec3 vIs; varying float vZ;
uniform vec3 uTop, uMid, uLow, uDeepC, uLightC, uGlass, uFoam;
uniform float uDeep, uStars, uLean, uGo, uTwos, uHigh, uFlash;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 4375.5); }
void main(){
  float a = uLean * 2.0;
  vec2 p = mat2(cos(a), sin(a), -sin(a), cos(a)) * vP;
  p.y -= sin(uTwos * 0.62) * 0.16 * (0.4 + uHigh);
  vec3 c;
  if (vIs.x < 0.5) {
    c = mix(uLow * 1.15, uMid, smoothstep(-0.2, 0.55, p.y));
    c = mix(c, uTop * 1.2, smoothstep(0.35, 1.25, p.y));
    vec2 g = (p + vIs.y) * 9.0; vec2 f = fract(g) - 0.5;
    c += step(0.86, h(floor(g))) * smoothstep(0.16, 0.0, length(f)) * uStars * smoothstep(0.0, 0.4, p.y);
    c += vec3(0.4, 0.44, 0.7) * uFlash;
    for (int i = 0; i < 3; i += 1) {
      float k = float(i);
      float s = abs(sin(p.x * (2.6 - k * 0.3) + vIs.y * 3.0 + k * 1.9 + uGo * (0.5 + k * 0.2)));
      float top = -0.16 - k * 0.27 - s * (0.12 + 0.05 * k) * (0.6 + uHigh);
      vec3 w = mix(uLightC, uDeepC, clamp((top - p.y) * 1.6 + k * 0.1, 0.0, 1.0));
      w = mix(w, uFoam, smoothstep(0.05, 0.02, top - p.y) * 0.8);
      c = mix(c, w, smoothstep(0.0, 0.015, top - p.y));
    }
  } else {
    // Somebody going by has stopped to look in.
    c = mix(uDeepC * 0.9, uGlass * 0.9, smoothstep(-1.1, 1.0, vP.y));
    float ray = sin(vP.x * 7.0 + vP.y * 2.4 + uTwos * 0.4) * sin(vP.x * 3.1 - uTwos * 0.25);
    c += uGlass * max(0.0, ray) * 0.22 * smoothstep(-0.6, 0.9, vP.y);
    float t = mod(uTwos * 0.11, 2.0);
    float x = smoothstep(0.1, 0.42, t) - 1.0 + smoothstep(1.3, 1.75, t);
    vec2 q = vP - vec2(x * 2.2 + 0.08, -0.06 + sin(uTwos * 1.3) * 0.05);
    q.x = -q.x;
    float body = length(q * vec2(0.86, 1.18)) - 0.47;
    vec2 tl = q - vec2(-0.72, 0.0);
    float tail = max(abs(tl.y) - (0.06 - tl.x * 0.9), abs(tl.x) - 0.25);
    float d = min(body, tail);
    vec3 fish = mix(vec3(0.95, 0.42, 0.20), vec3(1.0, 0.78, 0.42), smoothstep(0.1, -0.36, q.y));
    fish = mix(fish, vec3(1.0, 0.93, 0.82), smoothstep(0.03, 0.0, abs(q.x + 0.05) - 0.07));
    c = mix(c, fish, smoothstep(0.02, 0.0, d));
    vec2 e = q - vec2(0.2, 0.12);
    c = mix(c, vec3(1.0, 0.98, 0.9), smoothstep(0.02, 0.0, length(e) - 0.15));
    c = mix(c, vec3(0.05), smoothstep(0.02, 0.0, length(e - vec2(-0.01, -0.03)) - 0.075));
    c = mix(c, vec3(0.55, 0.16, 0.08), smoothstep(0.02, 0.0, abs(length(q - vec2(0.41, -0.15)) - 0.05) - 0.018) * step(body, 0.02));
    for (int i = 0; i < 4; i += 1) {
      float k = float(i);
      vec2 b = vec2(0.45 + sin(k * 3.0 + uTwos) * 0.07, mod(uTwos * 0.3 + k * 0.5, 2.2) - 1.1);
      c = mix(c, uFoam, smoothstep(0.02, 0.0, abs(length(vP - b) - 0.04 - k * 0.008) - 0.008) * 0.8);
    }
  }
  // Thick glass, darker to the edge, with one bright curve on it.
  float r = length(vP);
  c *= 1.0 - 0.55 * smoothstep(0.55, 1.0, r);
  c += vec3(1.0, 0.86, 0.66) * 0.16 * smoothstep(0.05, 0.0, abs(r - 0.78) - 0.03) * smoothstep(0.3, 1.0, dot(normalize(vP + 1e-4), vec2(-0.6, 0.8)));
  gl_FragColor = vec4(c * 0.9, mix(1.0, vZ, uDeep));
}`;

export function buildPanes(
  kit: Kit,
  own: Readonly<Record<string, IUniform>>
): { mesh: Mesh; lean: IUniform<number> } {
  const disc = new CircleGeometry(1, 28);
  const g = new InstancedBufferGeometry();
  g.index = disc.index;
  g.setAttribute("position", disc.getAttribute("position"));
  g.setAttribute(
    "aPane",
    new InstancedBufferAttribute(
      new Float32Array(
        PANES.flatMap(({ f, x, y, r, isUnder }) => [
          x,
          floorY(f) + y,
          Z + 0.022,
          isUnder ? -r : r,
        ])
      ),
      4
    )
  );
  g.instanceCount = PANES.length;
  const lean: IUniform<number> = { value: 0 };
  const stuff = new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
  });
  Object.assign(stuff.uniforms, kit.air, own, {
    uDeep: kit.set.uDeep,
    uWay: kit.set.uWay,
    uLean: lean,
  });
  const mesh = new Mesh(g, stuff);
  mesh.frustumCulled = false;
  return { mesh, lean };
}
