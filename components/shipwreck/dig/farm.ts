import {
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from "three";
import { Painter } from "@/components/shipwreck/bath/paint";
import { landAt, type YearsNow } from "@/lib/shipwreck/dig/years";
import {
  foliage,
  TREE_KINDS,
  treeAtlas,
  treeCards,
  woodStrip,
  woodWall,
} from "../scene/arabia/foliage";
import { hash, noise, smooth } from "../scene/arabia/noise";
import { dirtMaterial } from "./earthMesh";

/**
 * The land over the Arabia, from the river of 1856 to the farm of 1987, cut
 * open along z = 0 so she can be seen under it (`years.ts` says how it
 * stands at any moment). The farm is Kansas in July: rows of corn (painted
 * cards, one draw), a red barn, woods along the skyline. Metres; the land
 * runs away along −z.
 */

const NEAR_WATER_Z = 9.2;
const HALF_X = 280;
const ROWS = 74;
const COLS = 41;
const BASE_Y = -130;

/** The field's own look over its painted colours, and the river's top. */
export const FIELD_GLSL = {
  vertexPars: /* glsl */ `
    varying vec3 vFieldP;
  `,
  vertex: /* glsl */ `
    vFieldP = (modelMatrix * vec4(transformed, 1.0)).xyz;
  `,
  fragmentPars: /* glsl */ `
    varying vec3 vFieldP;
    float fieldHash(vec2 p) {
      p = fract(p * vec2(123.34, 345.45));
      p += dot(p, p + 34.345);
      return fract(p.x * p.y);
    }
    float fieldNoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(fieldHash(i), fieldHash(i + vec2(1.0, 0.0)), u.x),
                 mix(fieldHash(i + vec2(0.0, 1.0)), fieldHash(i + vec2(1.0, 1.0)), u.x), u.y);
    }
  `,
  color: /* glsl */ `
    {
      vec2 p = vFieldP.xz;
      float far = smoothstep(30.0, 160.0, length(vFieldP - cameraPosition));
      float fine = fieldNoise(p * 3.1) * 0.6 + fieldNoise(p * 9.7) * 0.4;
      float big = fieldNoise(p * 0.07) * 0.6 + fieldNoise(p * 0.23) * 0.4;
      diffuseColor.rgb *= mix(0.55 + 0.9 * fine, 1.0, far * 0.8) * (0.78 + 0.44 * big);
    }
  `,
  /** Rows of cut stalks, round the hole. */
  rows: /* glsl */ `
    diffuseColor.rgb *= 0.78 + 0.5 * smoothstep(-0.2, 0.9, sin(vFieldP.z * 4.13 + 0.5 * fieldNoise(vFieldP.xz * 0.7)));
  `,
  waterVertex: /* glsl */ `
    varying vec3 vW;
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0);
      vW = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }
  `,
  waterFragment: /* glsl */ `
    uniform float uTime;
    varying vec3 vW;
    float waterHash(vec2 p) {
      p = fract(p * vec2(123.34, 345.45));
      p += dot(p, p + 34.345);
      return fract(p.x * p.y);
    }
    float waterNoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(waterHash(i), waterHash(i + vec2(1.0, 0.0)), u.x),
                 mix(waterHash(i + vec2(0.0, 1.0)), waterHash(i + vec2(1.0, 1.0)), u.x), u.y);
    }
    void main() {
      vec2 p = vW.xz;
      float t = uTime;
      float a = waterNoise(vec2(p.x * 0.16 + t * 1.1, p.y * 0.55 + 0.3 * t));
      float b = waterNoise(vec2(p.x * 0.5 + t * 1.9, p.y * 1.4 - 0.2 * t));
      float r = a * 0.65 + b * 0.35;
      vec3 view = normalize(cameraPosition - vW);
      float graze = 1.0 - clamp(view.y, 0.0, 1.0);
      vec3 c = mix(vec3(0.27, 0.18, 0.09), vec3(0.42, 0.3, 0.17), r);
      // The Big Muddy: sky on it only a little, and brown under that.
      c = mix(c, vec3(0.45, 0.375, 0.27), graze * graze * graze * (0.2 + 0.45 * r));
      c += vec3(1.0, 0.9, 0.7) * smoothstep(0.8, 0.95, r) * 0.22;
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }
  `,
  /** The corn: sways, grows, and parts where we walk. */
  cornPars: /* glsl */ `
    uniform float uTime;
    uniform float uGrow;
    uniform vec2 uMe;
    uniform float uPart;
  `,
  corn: /* glsl */ `
    #ifdef USE_INSTANCING
    {
      vec4 foot = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float own = fract(foot.x * 12.9 + foot.z * 7.3);
      float up = clamp(uGrow * 1.5 - own * 0.5, 0.0, 1.0);
      vec2 away = foot.xz - uMe;
      float d = length(away);
      float flat_ = uPart * (1.0 - smoothstep(2.3, 4.6, d));
      transformed.y *= up * (1.0 - 0.86 * flat_);
      transformed.x *= up;
      float lean = 0.05 * sin(uTime * 1.7 + foot.x * 0.35 + foot.z * 0.2) * position.y;
      transformed.x += lean + flat_ * position.y * 0.5;
      transformed.z += 0.5 * lean;
    }
    #endif
  `,
} as const;

function skyTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 512;
  const g = c.getContext("2d");
  if (g) {
    const s = g.createLinearGradient(0, 0, 0, 512);
    s.addColorStop(0, "#2f78c4");
    s.addColorStop(0.55, "#74aee0");
    s.addColorStop(0.86, "#c5dcec");
    s.addColorStop(1, "#e9ead9");
    g.fillStyle = s;
    g.fillRect(0, 0, 2048, 512);
    // Fair-weather clouds: flat-bottomed, brighter on top.
    for (let k = 0; k < 26; k += 1) {
      const cx = hash(k, 91) * 2048;
      const cy = 180 + 250 * hash(k, 92) ** 0.7;
      const size = (1 - (cy - 180) / 330) * 0.9 + 0.25;
      const w = (70 + 130 * hash(k, 93)) * size;
      for (let i = 0; i < 70; i += 1) {
        const u = (hash(i, k + 1) - 0.5) * 2;
        const top = (1 - u * u) * 0.55 * w * hash(i, k + 40);
        const r = w * (0.09 + 0.13 * hash(i, k + 80)) * (1 - 0.45 * u * u);
        for (const off of [-2048, 0, 2048]) {
          const x = cx + u * w + off;
          if (x < -r || x > 2048 + r) continue;
          const y = cy - top;
          const f = g.createRadialGradient(x, y - r * 0.25, 0, x, y, r);
          const lit = Math.round(226 + 28 * (top / (0.55 * w)));
          f.addColorStop(0, `rgba(${lit},${lit},${lit + 1},0.32)`);
          f.addColorStop(0.6, `rgba(${lit - 6},${lit - 3},${lit},0.18)`);
          f.addColorStop(1, "rgba(235,240,246,0)");
          g.fillStyle = f;
          g.fillRect(x - r, y - r, r * 2, r * 2);
        }
      }
    }
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Two clumps of corn side by side, painted. */
function cornTexture(): CanvasTexture {
  const el = document.createElement("canvas");
  el.width = 512;
  el.height = 512;
  const c = el.getContext("2d");
  if (c)
    for (let cell = 0; cell < 2; cell += 1) {
      c.save();
      c.beginPath();
      c.rect(cell * 256, 0, 256, 512);
      c.clip();
      for (let s = 0; s < 4; s += 1) {
        const id = cell * 10 + s;
        const x0 = cell * 256 + 44 + s * 56 + 16 * (hash(id, 1) - 0.5);
        const tall = 400 + 70 * hash(id, 2);
        const lean = 22 * (hash(id, 3) - 0.5);
        const at = (u: number) => [x0 + lean * u * u, 512 - tall * u] as const;
        c.lineCap = "round";
        for (let i = 0; i < 9; i += 1) {
          c.strokeStyle = i % 2 ? "#6f8a34" : "#7f9a3f";
          c.lineWidth = 9 - i * 0.55;
          c.beginPath();
          c.moveTo(...at(i / 9));
          c.lineTo(...at((i + 1) / 9));
          c.stroke();
        }
        // Long leaves that arch over and hang.
        for (let i = 0; i < 11; i += 1) {
          const u = 0.1 + i * 0.075;
          const [x, y] = at(u);
          const side = (i + s) % 2 ? 1 : -1;
          const l =
            (74 + 40 * hash(id, 20 + i)) * (1 - 0.35 * Math.abs(u - 0.5));
          const lift = 46 + 26 * hash(id, 40 + i);
          const drop = 24 + 60 * hash(id, 60 + i);
          const w = 8 + 4 * hash(id, 70 + i);
          const tone = 0.62 + 0.5 * u + 0.18 * (hash(id, 80 + i) - 0.5);
          const rgb = (k: number) =>
            `rgb(${Math.round(94 * tone * k)},${Math.round(134 * tone * k)},${Math.round(42 * tone * k)})`;
          const [mx, my] = [x + side * l * 0.45, y - lift];
          const [ex, ey] = [x + side * l, y + drop - lift * 0.4];
          c.fillStyle = rgb(1);
          c.beginPath();
          c.moveTo(x, y);
          c.quadraticCurveTo(mx, my - w, ex, ey);
          c.quadraticCurveTo(mx, my + w * 1.2, x, y + w * 0.8);
          c.fill();
          c.strokeStyle = rgb(1.35);
          c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(x, y);
          c.quadraticCurveTo(mx, my, ex, ey);
          c.stroke();
        }
        // An ear with its silk, and the tassel on top.
        const [ex, ey] = at(0.5 + 0.08 * hash(id, 5));
        const es = s % 2 ? 1 : -1;
        c.save();
        c.translate(ex + es * 9, ey);
        c.rotate(es * 0.35);
        c.fillStyle = "#9bb04d";
        c.beginPath();
        c.ellipse(0, 0, 9, 27, 0, 0, 7);
        c.fill();
        c.fillStyle = "#c98a3c";
        c.beginPath();
        c.ellipse(0, -28, 5, 9, 0, 0, 7);
        c.fill();
        c.restore();
        const [tx, ty] = at(1);
        c.lineWidth = 2.6;
        for (let i = 0; i < 11; i += 1) {
          const a = -1.57 + (i - 5) * 0.17;
          const l = 30 + 16 * hash(id, 90 + i);
          c.strokeStyle = i % 2 ? "#d9bd69" : "#c4a24c";
          c.beginPath();
          c.moveTo(tx, ty + 10);
          c.quadraticCurveTo(
            tx + Math.cos(a) * l * 0.4,
            ty + Math.sin(a) * l,
            tx + Math.cos(a) * l * 1.2,
            ty + Math.sin(a) * l * 0.8 + 5
          );
          c.stroke();
        }
      }
      c.restore();
    }
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Two crossed cards, 1 m wide and tall, lit from above from every side. */
function cornCards(cell: number): BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (const [dx, dz] of [
    [1, 0.25],
    [0.3, 1],
  ]) {
    const at = pos.length / 3;
    for (const [s, y] of [
      [-0.5, 0],
      [0.5, 0],
      [0.5, 1],
      [-0.5, 1],
    ]) {
      pos.push(dx * s, y, dz * s);
      nor.push(0.1, 0.55 + 0.4 * y, 0.45);
      uv.push((cell + s + 0.5) / 2, y);
    }
    idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  return g;
}

const box = (x: number, y: number, z: number) => new BoxGeometry(x, y, z);

/** A big red Kansas barn, its silo, and a windmill pump's tower. */
function barn(): BufferGeometry {
  const p = new Painter();
  const RED = 0x8f2a20;
  const TRIM = 0xe9e3d4;
  const [W, L, H] = [13, 19, 6.2];
  p.add(box(W, H, L), RED, [0, H / 2, 0]);
  // The gambrel roof and its two gable ends.
  const line: readonly (readonly [number, number])[] = [
    [-W / 2 - 0.5, H - 0.4],
    [-W / 2 + 1.7, H + 3.7],
    [0, H + 5.9],
    [W / 2 - 1.7, H + 3.7],
    [W / 2 + 0.5, H - 0.4],
  ];
  for (let i = 0; i < 4; i += 1) {
    const [x0, y0] = line[i];
    const [x1, y1] = line[i + 1];
    const l = Math.hypot(x1 - x0, y1 - y0);
    p.add(
      box(l + 0.12, 0.22, L + 1.3),
      i === 1 || i === 2 ? 0x7d7a74 : 0x68655f,
      [(x0 + x1) / 2, (y0 + y1) / 2 + 0.12, 0],
      [1, 1, 1],
      [0, 0, Math.atan2(y1 - y0, x1 - x0)]
    );
  }
  for (const s of [-1, 1]) {
    // The gable end, in boards.
    const n = 18;
    for (let i = 0; i < n; i += 1) {
      const x = -W / 2 + ((i + 0.5) * W) / n;
      const a = Math.abs(x);
      const top =
        a > W / 2 - 1.7
          ? H + ((W / 2 + 0.5 - a) / 2.2) * 4.1 - 0.4
          : H + 3.7 + (1 - a / (W / 2 - 1.7)) * 2.2;
      p.add(box(W / n - 0.05, top, 0.12), i % 2 ? RED : 0x9b3126, [
        x,
        top / 2,
        s * (L / 2 + 0.03),
      ]);
    }
    // The big doors: white edges and crosses, a hay door over them.
    for (const d of [-1.65, 1.65]) {
      const z = s * (L / 2 + 0.13);
      p.add(box(3.1, 4.1, 0.1), 0x7a2119, [d, 2.1, z]);
      for (const [x, y, w, h, r] of [
        [0, 2.0, 3.1, 0.2, 0],
        [0, -2.0, 3.1, 0.2, 0],
        [-1.45, 0, 0.2, 4.1, 0],
        [1.45, 0, 0.2, 4.1, 0],
        [0, 0, 0.18, 4.7, 0.62],
        [0, 0, 0.18, 4.7, -0.62],
      ])
        p.add(
          box(w, h, 0.06),
          TRIM,
          [d + x, 2.1 + y, z + s * 0.07],
          [1, 1, 1],
          [0, 0, r]
        );
    }
    p.add(box(2.1, 2, 0.1), 0x2a1714, [0, H + 1.7, s * (L / 2 + 0.12)]);
    for (const x of [-1.15, 1.15])
      p.add(box(0.2, 2.3, 0.14), TRIM, [x, H + 1.7, s * (L / 2 + 0.15)]);
    p.add(box(2.5, 0.2, 0.14), TRIM, [0, H + 2.8, s * (L / 2 + 0.15)]);
    for (const x of [-W / 2, W / 2])
      p.add(box(0.26, H, 0.3), TRIM, [x, H / 2, (s * L) / 2]);
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i += 1) {
      const z = -L / 2 + 2.4 + i * 3.6;
      p.add(box(0.1, 1.3, 1.1), TRIM, [s * (W / 2 + 0.03), 2.7, z]);
      p.add(box(0.1, 1.05, 0.85), 0x26323a, [s * (W / 2 + 0.06), 2.7, z]);
    }
  // The silo.
  p.add(new CylinderGeometry(2.5, 2.5, 13, 22), 0xb9b4a8, [
    W / 2 + 4.2,
    6.5,
    -4,
  ]);
  for (let i = 0; i < 9; i += 1)
    p.add(new CylinderGeometry(2.54, 2.54, 0.12, 22, 1, true), 0x8d897f, [
      W / 2 + 4.2,
      1.2 + i * 1.4,
      -4,
    ]);
  p.add(
    new SphereGeometry(2.55, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    0xa9b2b5,
    [W / 2 + 4.2, 13, -4],
    [1, 0.75, 1]
  );
  return p.geometry();
}

function farmhouse(): BufferGeometry {
  const p = new Painter();
  const WHITE = 0xe9e6dc;
  p.add(box(9, 5.6, 7), WHITE, [0, 2.8, 0]);
  for (const s of [-1, 1]) {
    p.add(
      box(5.1, 0.2, 7.8),
      0x4f5358,
      [s * 2.3, 7.05, 0],
      [1, 1, 1],
      [0, 0, -s * 0.62]
    );
  }
  for (const z of [-3.4, 3.4])
    for (let i = 0; i < 9; i += 1) {
      const x = -4 + i;
      p.add(box(1, (4.5 - Math.abs(x)) * 0.68, 0.14), WHITE, [
        x,
        5.6 + ((4.5 - Math.abs(x)) * 0.68) / 2,
        z,
      ]);
    }
  // The porch, its posts, door and windows.
  p.add(box(9.4, 0.2, 2.4), 0x5b5f63, [0, 3.1, 4.6]);
  p.add(box(9.4, 0.3, 2.4), 0xa49c8c, [0, 0.35, 4.6]);
  for (const x of [-4.4, -1.6, 1.6, 4.4])
    p.add(box(0.18, 2.8, 0.18), WHITE, [x, 1.75, 5.6]);
  p.add(box(1.1, 2.2, 0.1), 0x6b3a2a, [0, 1.5, 3.54]);
  for (const [x, y] of [
    [-2.8, 1.8],
    [2.8, 1.8],
    [-2.8, 4.4],
    [0, 4.4],
    [2.8, 4.4],
  ])
    p.add(box(1, 1.4, 0.1), 0x33424c, [x, y, 3.54]);
  p.add(box(0.8, 2.4, 0.8), 0x8a4636, [2.6, 8.2, -1]);
  return p.geometry();
}

function fence(): BufferGeometry {
  const p = new Painter();
  for (let i = 0; i <= 46; i += 1) {
    const x = -92 + i * 4;
    p.add(box(0.16, 1.35, 0.16), 0x9b9081, [x, 0.6, 0.1 * hash(i, 5)]);
  }
  for (const y of [0.5, 1.05])
    p.add(box(184, 0.09, 0.06), 0xaaa091, [0, y, 0.1]);
  return p.geometry();
}

/** A farmhand from behind (no face), the detector held out in front. */
function searcher(): { body: BufferGeometry; coil: BufferGeometry } {
  const p = new Painter();
  const DENIM = 0x35506f;
  const SHIRT = 0xb7402f;
  const SKIN = 0xb98262;
  for (const s of [-1, 1]) {
    p.add(new CylinderGeometry(0.105, 0.085, 0.82, 10), DENIM, [
      s * 0.12,
      0.45,
      0,
    ]);
    p.add(box(0.15, 0.12, 0.3), 0x4a3220, [s * 0.12, 0.06, -0.05]);
    p.add(box(0.07, 0.5, 0.03), DENIM, [s * 0.12, 1.22, 0.175]);
  }
  p.add(
    new CylinderGeometry(0.21, 0.19, 0.56, 14),
    SHIRT,
    [0, 1.16, 0],
    [1.05, 1, 0.75]
  );
  p.add(
    new CylinderGeometry(0.2, 0.2, 0.2, 14),
    DENIM,
    [0, 0.88, 0],
    [1.05, 1, 0.78]
  );
  p.add(new CylinderGeometry(0.06, 0.07, 0.1, 10), SKIN, [0, 1.48, 0]);
  p.add(new SphereGeometry(0.125, 14, 10), SKIN, [0, 1.6, 0]);
  p.add(new CylinderGeometry(0.33, 0.35, 0.03, 22), 0xe1c17a, [0, 1.67, 0]);
  p.add(new CylinderGeometry(0.12, 0.165, 0.16, 18), 0xe6c987, [0, 1.75, 0]);
  p.add(
    new CylinderGeometry(0.167, 0.168, 0.045, 18, 1, true),
    0x7a2c20,
    [0, 1.7, 0]
  );
  // One arm out to the detector, one swinging.
  p.add(
    new CylinderGeometry(0.05, 0.06, 0.6, 8),
    SHIRT,
    [0.24, 1.18, -0.2],
    [1, 1, 1],
    [1.0, 0, 0]
  );
  p.add(new SphereGeometry(0.055, 8, 6), SKIN, [0.24, 1.02, -0.46]);
  p.add(
    new CylinderGeometry(0.05, 0.06, 0.58, 8),
    SHIRT,
    [-0.26, 1.12, 0.03],
    [1, 1, 1],
    [-0.15, 0, -0.12]
  );
  const c = new Painter();
  c.add(
    new CylinderGeometry(0.022, 0.022, 1.7, 8),
    0x2b2e33,
    [0.2, 0.56, -1.1],
    [1, 1, 1],
    [0.98, 0, 0]
  );
  c.add(box(0.13, 0.12, 0.26), 0xe0a020, [0.23, 1.04, -0.5]);
  c.add(
    new CylinderGeometry(0.34, 0.34, 0.05, 26),
    0xe8e4da,
    [0.18, 0.13, -1.82]
  );
  c.add(
    new CylinderGeometry(0.22, 0.22, 0.056, 22),
    0x2b2e33,
    [0.18, 0.13, -1.82]
  );
  return { body: p.geometry(), coil: c.geometry() };
}

export interface Farm {
  group: Group;
  /** The farmhand with the detector, and the flag over her. */
  me: Object3D;
  coil: Mesh;
  flag: Object3D;
  /** One beep's ring (0 to 1 through its life), bluer when cold. */
  ring(x: number, z: number, u: number, heat: number): void;
  update(now: YearsNow, t: number): void;
  /** Parts the corn where we walk (0: not at all). */
  part(x: number, z: number, k: number): void;
  /** What the pit stage shows of it: no cut, no corn near us. */
  setCut(isCut: boolean): void;
  dispose(): void;
}

const MUD = new Color(0x4c3925);
const SAND = new Color(0xb39768);
const GRASS = new Color(0x6f8433);
const SOIL = new Color(0x6d5534);
const LAWN = new Color(0x7f9440);

export function createFarm(isLow: boolean): Farm {
  const group = new Group();
  const cut = new Group();
  group.add(cut);
  const paint = new MeshLambertMaterial({ vertexColors: true });

  const skyMap = skyTexture();
  const sky = new Mesh(
    new SphereGeometry(900, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
    new MeshBasicMaterial({ map: skyMap, side: BackSide, fog: false })
  );
  sky.position.y = -30;
  sky.renderOrder = -2;
  group.add(sky);

  // The land: close rows near the cut, wide ones far away.
  const zAt = (j: number) => -(470 * (j / (ROWS - 1)) ** 2.1);
  const xAt = (i: number) => -HALF_X + (2 * HALF_X * i) / (COLS - 1);
  const landG = new BufferGeometry();
  const lp = new Float32Array(ROWS * COLS * 3);
  const lc = new Float32Array(ROWS * COLS * 3);
  const li: number[] = [];
  for (let j = 0; j < ROWS; j += 1)
    for (let i = 0; i < COLS; i += 1) {
      const n = j * COLS + i;
      lp[n * 3] = xAt(i);
      lp[n * 3 + 2] = zAt(j);
      if (j < ROWS - 1 && i < COLS - 1)
        li.push(n, n + 1, n + COLS, n + 1, n + COLS + 1, n + COLS);
    }
  const landP = new BufferAttribute(lp, 3);
  const landC = new BufferAttribute(lc, 3);
  landG.setAttribute("position", landP);
  landG.setAttribute("color", landC);
  landG.setIndex(li);
  landG.computeVertexNormals();
  const landM = new MeshLambertMaterial({ vertexColors: true });
  landM.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\n${FIELD_GLSL.vertexPars}`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\n${FIELD_GLSL.vertex}`
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\n${FIELD_GLSL.fragmentPars}`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>\n${FIELD_GLSL.color}`
      );
  };
  landM.customProgramCacheKey = () => "arabia-field";
  const land = new Mesh(landG, landM);
  land.receiveShadow = true;
  land.frustumCulled = false;
  group.add(land);

  // The cut face: its layers, up to wherever the land is now.
  const faceG = new BufferGeometry();
  const fp = new Float32Array(COLS * 2 * 3);
  const fn = new Float32Array(COLS * 2 * 3);
  const fi: number[] = [];
  for (let i = 0; i < COLS; i += 1) {
    for (const k of [0, 1]) {
      const n = i * 2 + k;
      fp[n * 3] = xAt(i);
      fp[n * 3 + 1] = k ? 0 : BASE_Y;
      fn[n * 3 + 2] = 1;
    }
    if (i < COLS - 1) {
      const a = i * 2;
      fi.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const faceP = new BufferAttribute(fp, 3);
  faceG.setAttribute("position", faceP);
  faceG.setAttribute("normal", new BufferAttribute(fn, 3));
  faceG.setIndex(fi);
  const dirt = dirtMaterial(1, 0.42, 0);
  const face = new Mesh(faceG, dirt.material);
  face.receiveShadow = true;
  face.frustumCulled = false;
  cut.add(face);
  // A lip of turf along the field's edge.
  const lip = new Mesh(new BoxGeometry(2 * HALF_X, 0.34, 0.5), paint);
  {
    const n = lip.geometry.getAttribute("position").count;
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) GRASS.toArray(c, i * 3);
    lip.geometry.setAttribute("color", new BufferAttribute(c, 3));
  }
  lip.position.z = 0.1;
  cut.add(lip);

  // The river: its top, and the pane of it we look through.
  const waterM = new ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: FIELD_GLSL.waterVertex,
    fragmentShader: FIELD_GLSL.waterFragment,
  });
  const water = new Mesh(
    new PlaneGeometry(2 * HALF_X, 1).rotateX(-Math.PI / 2),
    waterM
  );
  water.frustumCulled = false;
  const paneM = new MeshBasicMaterial({
    color: 0x7a5c37,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  const pane = new Mesh(new PlaneGeometry(2 * HALF_X, 1), paneM);
  pane.renderOrder = 3;
  cut.add(pane);
  group.add(water);

  // Woods: on the far bank, then along the skyline once the river has gone.
  const stripMap = woodStrip();
  const atlas = treeAtlas();
  const leaves = foliage(stripMap);
  const treeM = foliage(atlas);
  const edge = (z: number, bow: number) =>
    Array.from({ length: 17 }, (_, i): [number, number, number] => {
      const x = -HALF_X * 1.6 + (HALF_X * 3.2 * i) / 16;
      return [x, z - bow * (x / 200) ** 2 - 7 * hash(i, z), -0.4];
    });
  const bankWood = new Mesh(woodWall(edge(-116, 6), 17, [0, 1]), leaves);
  const skyline = new Mesh(woodWall(edge(-236, -14), 19, [0, 1], 0.3), leaves);
  const farWood = new Mesh(woodWall(edge(-452, -20), 24, [0, 1], 0.3), leaves);
  group.add(bankWood, skyline, farWood);

  // Trees that grow up where the river was.
  const places: { m: Matrix4; kind: number; from: number; at: Vector3 }[] = [];
  const trees: InstancedMesh[] = [];
  const TREES = isLow ? 34 : 64;
  for (let i = 0; i < TREES; i += 1) {
    const z = -84 - 140 * hash(i, 201) ** 0.8;
    const x = (hash(i, 202) * 2 - 1) * (90 - z * 0.75);
    // Not in front of the barn or the house.
    if (Math.abs(x + 34) < 17 && z > -100) continue;
    if (Math.abs(x - 44) < 11 && z > -108) continue;
    const h = 8 + 7 * hash(i, 203);
    places.push({
      m: new Matrix4(),
      kind: i % TREE_KINDS,
      from: 12.5 + 3 * hash(i, 204),
      at: new Vector3(x, h, z),
    });
  }
  const cards = Array.from({ length: TREE_KINDS }, (_, k) => treeCards(k, 3));
  for (let k = 0; k < TREE_KINDS; k += 1) {
    const n = places.filter((p) => p.kind === k).length;
    const mesh = new InstancedMesh(cards[k], treeM, Math.max(1, n));
    mesh.count = n;
    mesh.frustumCulled = false;
    trees.push(mesh);
    group.add(mesh);
  }

  // The farm.
  const barnMesh = new Mesh(barn(), paint);
  barnMesh.position.set(-34, 0, -72);
  barnMesh.rotation.y = 0.42;
  const house = new Mesh(farmhouse(), paint);
  house.position.set(44, 0, -84);
  house.rotation.y = -0.35;
  const rail = new Mesh(fence(), paint);
  rail.position.set(0, 0, -55.5);
  const farmParts = [barnMesh, house, rail];
  for (const m of farmParts) {
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }

  // The corn.
  const cornMap = cornTexture();
  const corn = {
    uTime: { value: 0 },
    uGrow: { value: 0 },
    uMe: { value: new Vector2(0, 999) },
    uPart: { value: 0 },
  };
  const cornM = new MeshLambertMaterial({
    map: cornMap,
    alphaTest: 0.45,
    side: DoubleSide,
  });
  cornM.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, corn);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\n${FIELD_GLSL.cornPars}`)
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\n${FIELD_GLSL.corn}`
      );
  };
  cornM.customProgramCacheKey = () => "arabia-corn";
  const spots: Matrix4[][] = [[], []];
  const q = new Quaternion();
  const yAxis = new Vector3(0, 1, 0);
  const across = isLow ? 1.45 : 1.12;
  for (let r = 0; r < 34; r += 1) {
    const z = -2.4 - r * 1.52;
    for (let i = 0; i < 152 / across; i += 1) {
      const x = -76 + (i + 0.4 * hash(i, r)) * across;
      const n = hash(i * 1.7, r * 3.1);
      q.setFromAxisAngle(yAxis, (n - 0.5) * 0.9 + (i % 2 ? Math.PI : 0));
      const h = 2.05 + 0.5 * noise(x * 0.12, z * 0.12) + 0.2 * n;
      spots[(i + r) % 2].push(
        new Matrix4().compose(
          new Vector3(x, -0.03, z + 0.25 * (n - 0.5)),
          q,
          new Vector3(1.45, h, 1.45)
        )
      );
    }
  }
  const cornMeshes = spots.map((list, cell) => {
    const mesh = new InstancedMesh(cornCards(cell), cornM, list.length);
    list.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.frustumCulled = false;
    mesh.receiveShadow = false;
    group.add(mesh);
    return mesh;
  });

  // The farmhand, the flag, the beep's ring.
  const who = searcher();
  const me = new Group();
  const body = new Mesh(who.body, paint);
  const coil = new Mesh(who.coil, paint);
  body.castShadow = true;
  me.add(body, coil);
  me.scale.setScalar(1.8);
  me.visible = false;
  const flagG = new Painter();
  flagG.add(new CylinderGeometry(0.05, 0.05, 4.2, 8), 0xf2eee2, [0, 2.1, 0]);
  flagG.add(
    new ConeGeometry(0.62, 1.7, 3),
    0xe0301e,
    [0.86, 3.65, 0],
    [1, 1, 0.12],
    [0, 0, -Math.PI / 2]
  );
  const flag = new Mesh(flagG.geometry(), paint);
  flag.visible = false;
  const ringM = new MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthTest: false,
    side: DoubleSide,
  });
  const ringMesh = new Mesh(
    new RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2),
    ringM
  );
  ringMesh.renderOrder = 6;
  ringMesh.visible = false;
  group.add(me, flag, ringMesh);

  const col = new Color();
  const v = new Vector3();
  const s3 = new Vector3();
  let isCut = true;
  let wasKey = "";

  const update = (now: YearsNow, t: number) => {
    waterM.uniforms.uTime.value = t;
    corn.uTime.value = t;
    corn.uGrow.value = now.corn;
    // Clearer while we look in at her bow.
    paneM.opacity = 0.5 - 0.36 * now.close;
    const key = [now.bed, now.near, now.far, now.green, now.farm]
      .map((k) => k.toFixed(3))
      .join();
    if (key !== wasKey) {
      wasKey = key;
      for (let j = 0; j < ROWS; j += 1)
        for (let i = 0; i < COLS; i += 1) {
          const n = j * COLS + i;
          const x = lp[n * 3];
          const z = lp[n * 3 + 2];
          // The banks wander.
          const wob = 9 * (noise(x * 0.02 + 4, 1) - 0.5);
          const y = landAt(now, z + wob * smooth(-z / 30));
          lp[n * 3 + 1] = y;
          // Mud under and by the water, then sand, then what grows.
          const dry = smooth((y - now.water) / 2.3);
          col.copy(MUD).lerp(SAND, smooth(dry * 1.6) * 0.9);
          const old = z < now.far ? 1 : now.green;
          const patch = noise(x * 0.05, z * 0.05);
          col.lerp(GRASS, dry * smooth(old * 1.8 - patch * 0.8));
          if (z > -54) col.lerp(SOIL, now.farm * dry);
          else col.lerp(LAWN, now.farm * dry * 0.6);
          col.toArray(lc, n * 3);
        }
      landP.needsUpdate = true;
      landC.needsUpdate = true;
      for (let i = 0; i < COLS; i += 1) fp[(i * 2 + 1) * 3 + 1] = lp[i * 3 + 1];
      faceP.needsUpdate = true;
      const y0 = landAt(now, 0);
      const wet = Math.max(0, now.water - y0);
      pane.visible = wet > 0.05;
      pane.scale.y = Math.max(0.01, wet);
      pane.position.set(0, now.water - wet / 2, NEAR_WATER_Z);
      const front = NEAR_WATER_Z * smooth(wet / 0.8);
      const back = now.far - 30;
      water.position.set(0, now.water, (front + back) / 2);
      water.scale.z = front - back;
      water.visible = now.far > -420;
      lip.visible = now.green > 0.3;
      lip.position.y = y0 - 0.1;
    }
    bankWood.scale.y = Math.max(0.001, 1 - smooth((-88 - now.far) / 26));
    bankWood.visible = bankWood.scale.y > 0.01;
    // It grows up behind the river as that goes by.
    const old = smooth((-205 - now.near) / 40);
    skyline.scale.y = Math.max(0.001, old);
    skyline.visible = old > 0.01;
    const age = now.green < 1 || now.farm < 1 ? now.tale : 99;
    const done = trees.map(() => 0);
    for (const p of places) {
      const k = smooth((age - p.from) / 2.4) * (now.green > 0 ? 1 : 0);
      v.set(p.at.x, -0.1, p.at.z);
      s3.setScalar(Math.max(0.001, p.at.y * k));
      p.m.compose(v, q.identity(), s3);
      trees[p.kind].setMatrixAt(done[p.kind], p.m);
      done[p.kind] += 1;
    }
    for (const m of trees) m.instanceMatrix.needsUpdate = true;
    farmParts.forEach((m, i) => {
      const k = smooth(now.farm * 1.8 - i * 0.35);
      m.visible = k > 0.01;
      // Up it goes, a little too far, and back.
      m.scale.setScalar(Math.max(0.01, k * (1 + 0.14 * Math.sin(k * Math.PI))));
    });
    for (const m of cornMeshes) m.visible = now.corn > 0.01;
  };

  return {
    group,
    me,
    coil,
    flag,
    ring: (x, z, u, heat) => {
      ringMesh.visible = u >= 0 && u < 1;
      ringMesh.position.set(x, 2.4, z);
      ringMesh.scale.setScalar(1 + (4 + 7 * heat) * u);
      ringM.opacity = 0.85 * (1 - u);
      ringM.color.setHSL(0.58 - 0.58 * heat, 0.95, 0.6);
    },
    update,
    part: (x, z, k) => {
      corn.uMe.value.set(x, z + group.position.z);
      corn.uPart.value = k;
    },
    setCut: (on) => {
      if (on === isCut) return;
      isCut = on;
      cut.visible = on;
    },
    dispose: () => {
      const geo = [
        sky,
        land,
        face,
        lip,
        water,
        pane,
        bankWood,
        skyline,
        farWood,
        barnMesh,
        house,
        rail,
        body,
        coil,
        flag,
        ringMesh,
        ...trees,
        ...cornMeshes,
      ];
      for (const m of geo) m.geometry.dispose();
      for (const m of [...trees, ...cornMeshes]) m.dispose();
      for (const m of [
        paint,
        landM,
        dirt.material,
        waterM,
        leaves,
        treeM,
        cornM,
        ringM,
        sky.material,
        pane.material,
      ])
        m.dispose();
      for (const t of [skyMap, stripMap, atlas, cornMap]) t.dispose();
    },
  };
}
