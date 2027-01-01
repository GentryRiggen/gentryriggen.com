import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  AdditiveBlending,
} from "three";
import { dice } from "../craft/detail";
import {
  ball,
  bare,
  block,
  brass,
  clay,
  Craft,
  felt,
  paper,
  rod,
  turned,
} from "../craft/mesh";
import { egg, limb, melt, sculpt } from "../craft/sculpt";

/** Round the house: a painted night, felt hills, paper trees and cotton snow. */

const SKY_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const SKY_FRAG = `
varying vec2 vUv;
uniform vec3 uTop, uMid, uLow;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){
  float y = vUv.y;
  // Brushed on, not blended.
  float brush = n(vec2(vUv.x*9.0, vUv.y*120.0))*0.06 + n(vec2(vUv.x*30.0, vUv.y*420.0))*0.025 - 0.04;
  y += brush;
  vec3 c = mix(uLow, uMid, smoothstep(0.30, 0.52, y));
  c = mix(c, uTop, smoothstep(0.48, 0.86, y));
  vec2 m = (vUv - vec2(0.79, 0.735)) * vec2(1.9, 1.0);
  float r = length(m);
  c += vec3(0.30,0.34,0.44) * exp(-r*14.0) * 0.5;
  float moon = smoothstep(0.0285, 0.0272, r);
  float mark = n(vUv*vec2(90.0,50.0))*0.5 + n(vUv*vec2(200.0,110.0))*0.3;
  c = mix(c, vec3(0.93,0.88,0.72) * (0.82 + mark*0.22), moon);
  vec2 g = vUv*vec2(150.0, 84.0); vec2 i=floor(g); vec2 f=fract(g)-0.5;
  float s = h(i);
  vec2 off = vec2(h(i+3.0)-0.5, h(i+7.0)-0.5)*0.7;
  float star = smoothstep(0.1*h(i+1.0)+0.03, 0.0, length((f-off)*vec2(1.0,1.0)));
  c += star * step(0.93, s) * smoothstep(0.42,0.6,y) * vec3(0.85,0.85,0.75) * (1.0-moon);
  gl_FragColor = vec4(c, 1.0);
}`;

export function buildSky(): Mesh {
  const mat = new ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    depthWrite: false,
    uniforms: {
      uTop: { value: new Color("#0b1526") },
      uMid: { value: new Color("#1c2f4e") },
      uLow: { value: new Color("#4d6585") },
    },
  });
  const sky = new Mesh(new PlaneGeometry(112, 62), mat);
  sky.position.set(9.1, 9, -26);
  sky.renderOrder = -10;
  return sky;
}

const SNOW = "#cfdcf2";

function hill(
  c: Craft,
  z: number,
  base: number,
  high: number,
  wave: number,
  color: string,
  x0: number,
  x1: number
): (x: number) => number {
  const top = (x: number) =>
    base +
    high * (0.55 + 0.45 * Math.sin(x * wave + z)) +
    0.35 * Math.sin(x * wave * 2.7 + z * 3);
  const n = 90;
  const pos: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= n; i += 1) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = top(x);
    pos.push(
      x,
      -9,
      z + 2.2,
      x,
      y - 0.5,
      z + 0.6,
      x,
      y - 0.1,
      z + 0.12,
      x,
      y,
      z - 0.35
    );
    if (i)
      for (let j = 0; j < 3; j += 1) {
        const a = (i - 1) * 4 + j;
        index.push(a, a + 4, a + 1, a + 4, a + 5, a + 1);
      }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  c.add(g, color, felt);
  return top;
}

function tree(tall: number, seed: number, near: boolean): Craft {
  const c = new Craft();
  const roll = dice(seed);
  c.add(rod(0.06 * tall, 0.04 * tall, tall * 0.3, 7), "#3d2a20", bare);
  const tiers = near ? 5 : 3;
  for (let i = 0; i < tiers; i += 1) {
    const t = i / tiers;
    const r = tall * 0.3 * (1 - t * 0.8);
    const y = tall * (0.16 + t * 0.66);
    const h = tall * (0.34 - t * 0.1);
    const g = turned(
      [
        [r, 0],
        [r * 0.9, h * 0.06],
        [r * 0.45, h * 0.5],
        [0.002, h],
      ],
      near ? 14 : 9
    );
    const p = g.getAttribute("position");
    for (let k = 0; k < p.count; k += 1) {
      const a = Math.atan2(p.getX(k), p.getZ(k));
      const s = 1 + Math.cos(a * 7 + i) * 0.11;
      p.setXYZ(
        k,
        p.getX(k) * s,
        p.getY(k) - (1 - p.getY(k) / h) * Math.cos(a * 7 + i) * 0.05 * tall,
        p.getZ(k) * s
      );
    }
    g.computeVertexNormals();
    c.add(g, near ? ["#23453f", "#284f45"][i % 2] : "#22405a", felt, {
      at: [0, y, 0],
      turn: [0, roll() * 3, 0],
    });
    const s = turned(
      [
        [r * 0.74, h * 0.2],
        [r * 0.5, h * 0.47],
        [0.002, h * 1.05],
      ],
      near ? 12 : 8
    );
    s.scale(1.07, 1, 1.07);
    c.add(s, SNOW, felt, {
      at: [0, y + 0.012 * tall, 0],
      turn: [0, roll() * 3, 0],
    });
  }
  return c;
}

function cottage(w: number, h: number, seed: number): Craft {
  const c = new Craft();
  const roll = dice(seed);
  c.add(
    block(w, h, 1.2, 0.03),
    ["#4b4a66", "#57485c", "#3f5268"][seed % 3],
    paper
  );
  for (const s of [-1, 1])
    c.add(block(w * 0.64, 0.14, 1.5, 0.05), SNOW, felt, {
      at: [s * w * 0.26, h + w * 0.15, 0],
      turn: [0, 0, -s * 0.62],
    });
  const gable = turned(
    [
      [w * 0.5, 0],
      [0.002, w * 0.36],
    ],
    4
  );
  c.add(gable, "#4b4a66", paper, {
    at: [0, h, 0],
    size: [1.35, 1, 0.9],
    turn: [0, PI4, 0],
  });
  for (let i = 0; i < 4; i += 1) {
    if (roll() < 0.25) continue;
    c.add(block(w * 0.15, h * 0.2, 0.05, 0.01), "#ffbe62", paper, {
      at: [
        (i % 2 ? 1 : -1) * w * 0.22,
        h * (0.14 + Math.floor(i / 2) * 0.42),
        0.6,
      ],
      glow: 1.1,
    });
  }
  c.add(block(0.2, 0.5, 0.2, 0.02), "#4a3030", clay, {
    at: [w * 0.28, h + w * 0.16, -0.2],
  });
  return c;
}
const PI4 = Math.PI / 4;

export function buildOutside(): Craft {
  const c = new Craft();
  const roll = dice(11);
  const far = hill(c, -17, 1.1, 2.3, 0.16, "#3f5686", -45, 64);
  const mid = hill(c, -11, 0.1, 1.5, 0.21, "#6a82b4", -38, 56);
  const near = hill(c, -6, -0.5, 0.75, 0.24, "#9fb4da", -30, 48);
  // The ground the set stands on.
  c.add(
    sculpt(
      (x, y, z) => {
        const bump =
          Math.sin(x * 0.7) * 0.05 +
          Math.sin(x * 1.9 + z) * 0.03 +
          Math.sin(z * 1.3) * 0.04;
        const bank =
          0.35 * Math.exp(-((x + 1.1) ** 2) / 1.2) +
          0.4 * Math.exp(-((x - 19.4) ** 2) / 1.4);
        return (
          (y +
            0.3 -
            bump -
            bank * Math.exp(-((z - 0.2) ** 2) / 3) +
            Math.max(0, z - 4) * 0.36) *
          0.9
        );
      },
      [-22, -5, -6, 40, 0.5, 15],
      0.42
    ),
    SNOW,
    felt
  );
  for (let i = 0; i < 26; i += 1) {
    const x = -34 + i * 3.5 + roll() * 2;
    c.take(tree(1.7 + roll() * 1.3, i + 3, false), {
      at: [x, mid(x) - 0.25, -11.3],
    });
  }
  for (const [x, w, h, s] of [
    [-13.5, 2.2, 1.9, 1],
    [-9.8, 1.7, 1.5, 2],
    [25.2, 2.1, 1.8, 3],
    [29.5, 2.5, 1.6, 4],
  ] as const)
    c.take(cottage(w, h, s), { at: [x, near(x) - 0.45, -7] });
  for (const [x, z, t] of [
    [-3.5, -3.2, 3.5],
    [-6.3, -2, 4.6],
    [-9.6, -3.4, 3.8],
    [-13, -1.6, 5],
    [21.9, -3.1, 3.9],
    [24.9, -1.8, 5.1],
    [28.6, -3, 3.9],
    [32, -2, 4.7],
    [-17, -3, 4.2],
    [36, -2.6, 5],
  ] as const)
    c.take(tree(t, Math.round(x * 3 + 100), true), {
      at: [x, -0.35, z],
      turn: [0, x, 0],
    });
  void far;
  // A fence, a lantern and somebody's snowman, out of the cold light.
  for (let i = 0; i < 9; i += 1) {
    for (const [x0, s] of [
      [-2.1, -1],
      [20.3, 1],
    ]) {
      const x = x0 + s * i * 0.46;
      c.add(block(0.15, 0.72 + roll() * 0.07, 0.05, 0.02), "#b7a68c", bare, {
        at: [x, -0.28, 2.1],
        turn: [0, 0, (roll() - 0.5) * 0.09],
      });
      c.add(ball(0.09, 8), SNOW, felt, {
        at: [x, 0.47, 2.1],
        size: [1, 0.5, 0.8],
      });
    }
  }
  for (const [x0, s] of [
    [-2.1, -1],
    [20.3, 1],
  ])
    for (const y of [-0.05, 0.25])
      c.add(block(4.1, 0.07, 0.04, 0.012), "#a5947c", bare, {
        at: [x0 + s * 1.85, y, 2.06],
      });
  const man = new Craft();
  man.add(
    sculpt(
      melt(
        0.07,
        egg(0, 0.32, 0, 0.42, 0.36, 0.4),
        egg(0, 0.84, 0, 0.29, 0.27, 0.28),
        egg(0, 1.21, 0, 0.2, 0.19, 0.19)
      ),
      [-0.5, -0.1, -0.5, 0.5, 1.45, 0.5],
      0.05
    ),
    "#dbe5f6",
    felt
  );
  man.add(
    turned(
      [
        [0.028, 0],
        [0.002, 0.24],
      ],
      8
    ),
    "#dd7423",
    clay,
    { at: [0, 1.2, 0.17], turn: [PI4 * 1.9, 0, 0.2] }
  );
  for (const s of [-1, 1]) {
    man.add(ball(0.024, 7), "#1d1714", clay, { at: [s * 0.07, 1.28, 0.175] });
    man.add(rod(0.016, 0.008, 0.55, 5), "#3d2a20", bare, {
      at: [s * 0.24, 0.9, 0],
      turn: [0, 0, -s * 1.1],
    });
  }
  man.add(rod(0.17, 0.16, 0.2, 16), "#2b2a33", felt, {
    at: [0, 1.36, 0],
    turn: [0, 0, 0.08],
  });
  man.add(rod(0.26, 0.26, 0.03, 18), "#2b2a33", felt, {
    at: [0, 1.35, 0],
    turn: [0, 0, 0.08],
  });
  man.add(
    sculpt(
      melt(
        0.02,
        limb(-0.16, 1.04, 0.12, 0.05, 0.16, 1.04, 0.12, 0.05),
        limb(0.12, 1.02, 0.18, 0.05, 0.15, 0.72, 0.28, 0.06)
      ),
      [-0.3, 0.6, 0, 0.3, 1.15, 0.4],
      0.03
    ),
    "#b3322c",
    felt
  );
  c.take(man, { at: [-4.3, -0.28, 1.2], turn: [0, 0.35, 0] });
  // A lamp post by the gate.
  const post = new Craft();
  post.add(
    turned(
      [
        [0.11, 0],
        [0.09, 0.1],
        [0.04, 0.2],
        [0.035, 2.2],
        [0.07, 2.25],
        [0.03, 2.3],
      ],
      12
    ),
    "#22262e",
    clay
  );
  post.add(rod(0.1, 0.15, 0.32, 4), "#ffbe62", paper, {
    at: [0, 2.3, 0],
    glow: 1.9,
  });
  post.add(
    turned(
      [
        [0.2, 0],
        [0.03, 0.15],
        [0.002, 0.22],
      ],
      4
    ),
    "#22262e",
    clay,
    { at: [0, 2.62, 0] }
  );
  post.add(ball(0.15, 9), SNOW, felt, { at: [0, 2.72, 0], size: [1, 0.5, 1] });
  c.take(post, { at: [22.3, -0.3, 1.5] });
  void brass;
  return c;
}

/** Snow, falling a little sideways; drawn as soft dots. */
export function buildSnow(many: number): {
  points: Points;
  uniforms: { uTime: { value: number }; uScale: { value: number } };
} {
  const g = new BufferGeometry();
  const roll = dice(99);
  const a = new Float32Array(many * 3);
  const b = new Float32Array(many * 2);
  for (let i = 0; i < many; i += 1) {
    a[i * 3] = -16 + roll() * 50;
    a[i * 3 + 1] = roll() * 20;
    a[i * 3 + 2] = -9 + roll() * 15;
    b[i * 2] = roll() * 6.3;
    b[i * 2 + 1] = 0.5 + roll() * 0.9;
  }
  g.setAttribute("position", new BufferAttribute(a, 3));
  g.setAttribute("way", new BufferAttribute(b, 2).setUsage(DynamicDrawUsage));
  const uniforms = { uTime: { value: 0 }, uScale: { value: 1 } };
  const mat = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute vec2 way; uniform float uTime; uniform float uScale; varying float vA;
void main(){ vec3 p = position; p.y = mod(p.y - uTime*0.55*way.y, 20.0) - 1.5; p.x += sin(uTime*0.6*way.y + way.x)*0.35;
 // None of it falls indoors.
 float in1 = step(-0.9,p.x)*step(p.x,19.1)*step(p.y,9.9)*step(p.z,1.9);
 vec4 v = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*v; gl_PointSize = (1.0-in1)*way.y*uScale*0.24/-v.z; vA = 0.85; }`,
    fragmentShader: `varying float vA; void main(){ float r = length(gl_PointCoord-0.5); gl_FragColor = vec4(vec3(0.86,0.91,1.0)*0.9, vA*smoothstep(0.5,0.18,r)); }`,
  });
  const points = new Points(g, mat);
  points.frustumCulled = false;
  return { points, uniforms };
}

/** A soft pool of light: a lamp's halo in the air. */
export function buildHalo(color: string, size: number): Mesh {
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uColor: { value: new Color(color) }, uPower: { value: 1 } },
    vertexShader: SKY_VERT,
    fragmentShader: `varying vec2 vUv; uniform vec3 uColor; uniform float uPower; void main(){ float r = length(vUv-0.5)*2.0; float a = pow(max(0.0,1.0-r),2.4); gl_FragColor = vec4(uColor*a*uPower, a); }`,
  });
  return new Mesh(new PlaneGeometry(size, size), mat);
}

export const nothing = (): Group => new Group();
export type Flat = Mesh<PlaneGeometry, MeshBasicMaterial>;
