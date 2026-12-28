import {
  BackSide,
  BufferAttribute,
  Color,
  ConeGeometry,
  CylinderGeometry,
  BoxGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  ShaderMaterial,
  ShadowMaterial,
  SphereGeometry,
  type BufferGeometry,
  type Material,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * The beach itself, all made in code: golden sand going dark and shiny
 * where the sea runs up it, the last of the storm's waves, granite cliffs
 * with green tops and an old tin mine's engine house (Cornwall is full of
 * them), and the evening sun through the clouds. Metres; the sea is −z.
 */

const NOISE = /* glsl */ `
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 345.45));
    p += dot(p, p + 34.345);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; }
    return v;
  }
  // How far up the sand (z) the water reaches now, along x.
  float runUp(float x, float t) {
    float a = sin(t * 0.55 + x * 0.05) * 0.5 + 0.5;
    return -5.4 + 1.5 * a * a + 0.45 * sin(x * 0.35 + 1.7) + 0.25 * noise(vec2(x * 0.9, t * 0.12));
  }
`;
const SUN = "vec3(0.32, 0.23, -0.92)";

const SAND_VERTEX = /* glsl */ `
  varying vec3 vP;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vP = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const SAND_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec3 vP;
  ${NOISE}
  void main() {
    vec2 p = vP.xz;
    float grain = noise(p * 95.0) * 0.6 + noise(p * 210.0) * 0.4;
    float ripple = sin(p.y * 9.0 + 2.4 * fbm(p * 0.8) + sin(p.x * 0.7)) * 0.5 + 0.5;
    float big = fbm(p * 0.35);
    vec3 dry = mix(vec3(0.80, 0.60, 0.36), vec3(0.95, 0.77, 0.50), big);
    dry *= 0.86 + 0.16 * grain + 0.08 * ripple;
    // Pebbles and broken shell here and there.
    float peb = smoothstep(0.80, 0.86, noise(p * 31.0 + 3.0)) * smoothstep(0.45, 0.6, fbm(p * 0.6 + 4.0));
    dry = mix(dry, mix(vec3(0.42, 0.38, 0.36), vec3(0.95, 0.91, 0.85), hash(floor(p * 13.0))), peb * 0.75);
    // Wet where the sea has just been, and shiny with the sky.
    float edge = runUp(p.x, uTime);
    float wet = 1.0 - smoothstep(-3.6, -2.4, p.y + 0.6 * fbm(p * 0.7));
    vec3 view = normalize(cameraPosition - vP);
    float graze = pow(1.0 - max(view.y, 0.0), 3.0);
    vec3 wetC = dry * vec3(0.52, 0.47, 0.44);
    wetC = mix(wetC, vec3(1.0, 0.80, 0.56), graze * 0.62);
    vec3 half3 = normalize(view + normalize(${SUN}));
    wetC += vec3(1.0, 0.72, 0.36) * pow(max(half3.y - 0.02 * grain, 0.0), 160.0) * 1.1;
    vec3 c = mix(dry, wetC, wet);
    // A thin old line of foam the last wave left.
    float line = abs(p.y - edge - 0.5 - 0.15 * noise(p * 4.0));
    c = mix(c, vec3(1.0, 0.96, 0.9), (1.0 - smoothstep(0.02, 0.09, line)) * 0.35 * noise(p * 14.0));
    float far = smoothstep(14.0, 60.0, length(vP - cameraPosition));
    c = mix(c, vec3(0.98, 0.76, 0.53), far * 0.55);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`;
const SEA_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uStill;
  varying vec3 vP;
  varying float vH;
  varying vec3 vN;
  float swell(vec2 p, float t) {
    float far = smoothstep(-7.0, -20.0, p.y);
    float s = 0.0;
    float a = p.y * 0.62 + t * 1.25 + 0.5 * sin(p.x * 0.13);
    // Rollers coming in, sharper at the top.
    s += pow(sin(a) * 0.5 + 0.5, 4.0) * 0.72 * smoothstep(-5.0, -9.5, p.y);
    s += 0.09 * sin(p.x * 0.8 + p.y * 1.3 + t * 1.4) * far;
    s += 0.06 * sin(-p.x * 1.4 + p.y * 0.9 + t * 1.9) * far;
    return s;
  }
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    float t = uTime;
    vH = swell(w.xz, t);
    float e = 0.12;
    float hx = swell(w.xz + vec2(e, 0.0), t);
    float hz = swell(w.xz + vec2(0.0, e), t);
    vN = normalize(vec3((vH - hx) / e, 1.0, (vH - hz) / e));
    w.y += vH;
    vP = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const SEA_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec3 vP;
  varying float vH;
  varying vec3 vN;
  ${NOISE}
  void main() {
    vec2 p = vP.xz;
    float edge = runUp(p.x, uTime);
    if (p.y > edge) discard;
    float depth = edge - p.y;
    vec3 view = normalize(cameraPosition - vP);
    vec2 q = p * 2.6 + vec2(uTime * 0.25, uTime * 0.6);
    vec3 n = normalize(vN + vec3(noise(q) - 0.5, 0.0, noise(q + 9.0) - 0.5) * 0.42);
    float fres = pow(1.0 - max(dot(n, view), 0.0), 3.0);
    vec3 shallow = vec3(0.30, 0.55, 0.50);
    vec3 deep = vec3(0.05, 0.24, 0.31);
    vec3 c = mix(shallow, deep, smoothstep(0.6, 11.0, depth));
    // Light through the rollers' tops.
    c += vec3(0.10, 0.34, 0.26) * smoothstep(0.25, 0.7, vH);
    c = mix(c, vec3(1.0, 0.75, 0.50), fres * 0.72);
    vec3 sun = normalize(${SUN});
    float spec = pow(max(dot(reflect(-view, n), sun), 0.0), 60.0);
    c += vec3(1.0, 0.74, 0.40) * spec * 1.5;
    // Foam: the lacy edge, and the rollers breaking.
    float lace = fbm(p * vec2(2.2, 3.1) + vec2(0.0, uTime * 0.35));
    float f = (1.0 - smoothstep(0.0, 0.22, depth));
    f = max(f, (1.0 - smoothstep(0.1, 2.6, depth)) * smoothstep(0.44, 0.60, lace));
    f = max(f, smoothstep(0.50, 0.70, vH + 0.25 * (lace - 0.5)) * 0.95);
    f = max(f, smoothstep(0.62, 0.72, lace) * (1.0 - smoothstep(3.0, 13.0, depth)) * 0.7);
    c = mix(c, vec3(1.0, 0.95, 0.88), clamp(f, 0.0, 1.0));
    float far = smoothstep(16.0, 130.0, length(vP - cameraPosition));
    c = mix(c, vec3(0.98, 0.76, 0.53), far * 0.6);
    float a = mix(0.55, 1.0, smoothstep(0.0, 1.6, depth));
    gl_FragColor = vec4(c, max(a, f));
    #include <colorspace_fragment>
  }
`;
const SKY_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec3 vP;
  ${NOISE}
  void main() {
    vec3 d = normalize(vP);
    float h = max(d.y, 0.0);
    vec3 c = mix(vec3(1.0, 0.78, 0.52), vec3(0.93, 0.62, 0.52), smoothstep(0.0, 0.16, h));
    c = mix(c, vec3(0.42, 0.52, 0.72), smoothstep(0.1, 0.62, h));
    vec3 sun = normalize(${SUN});
    float s = max(dot(d, sun), 0.0);
    c += vec3(1.0, 0.66, 0.30) * (pow(s, 9.0) * 0.32 + pow(s, 90.0) * 0.5);
    // The storm's last clouds, lit from under.
    vec2 q = d.xz / (d.y + 0.16) * 1.05 + vec2(uTime * 0.006, 0.0);
    float cl = smoothstep(0.46, 0.80, fbm(q * vec2(0.9, 1.7)));
    float lit = smoothstep(0.45, 0.8, fbm(q * vec2(0.9, 1.7) + 0.12));
    vec3 cc = mix(vec3(0.55, 0.45, 0.55), vec3(1.0, 0.83, 0.63), 1.0 - lit * 0.75);
    c = mix(c, cc, cl * smoothstep(0.03, 0.14, d.y) * 0.85);
    c = mix(c, vec3(1.0, 0.95, 0.80), smoothstep(0.9986, 0.9991, s) * (1.0 - 0.6 * cl));
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`;

/** How far up the sand the water reaches at x, m (the shader's `runUp`,
 *  without its small noise). */
export function seaEdge(x: number, t: number): number {
  const a = Math.sin(t * 0.55 + x * 0.05) * 0.5 + 0.5;
  return -5.3 + 1.5 * a * a + 0.45 * Math.sin(x * 0.35 + 1.7);
}

function rand(n: number): number {
  const s = Math.sin(n * 127.1 + 3.3) * 43758.5453;
  return s - Math.floor(s);
}

function painted(g: BufferGeometry, paint: (y: number, up: number) => number) {
  const flat = g.index ? g.toNonIndexed() : g;
  if (flat !== g) g.dispose();
  flat.deleteAttribute("uv");
  flat.computeVertexNormals();
  const pos = flat.getAttribute("position");
  const nor = flat.getAttribute("normal");
  const col = new Float32Array(pos.count * 3);
  const c = new Color();
  for (let i = 0; i < pos.count; i += 1) {
    c.setHex(paint(pos.getY(i), nor.getY(i)));
    c.offsetHSL(0, 0, (rand(Math.floor(i / 3)) - 0.5) * 0.07);
    c.toArray(col, i * 3);
  }
  flat.setAttribute("color", new BufferAttribute(col, 3));
  return flat;
}

/** A granite headland: blocky steps rising from `from` to `to`. */
function headland(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  high: number,
  seed: number
): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const n = 26;
  for (let i = 0; i < n; i += 1) {
    const u = i / (n - 1);
    const h =
      high * (0.35 + 0.65 * (1 - u) ** 0.8) * (0.8 + 0.4 * rand(seed + i));
    const w = 7 + 6 * rand(seed + i * 3);
    const g = new IcosahedronGeometry(1, 2);
    const p = g.getAttribute("position");
    for (let k = 0; k < p.count; k += 1) {
      const a = Math.round(p.getX(k) * 97 + p.getY(k) * 57 + p.getZ(k) * 31);
      const j = 0.82 + 0.34 * rand(a + seed);
      // Flat on top, upright at the sides, like split granite.
      const y = Math.max(-0.4, Math.min(0.72, p.getY(k) * 1.25));
      const f = 1 + 0.18 * (0.72 - y);
      p.setXYZ(k, p.getX(k) * j * f, y, p.getZ(k) * j * f);
    }
    g.scale(w, h, w * 0.9);
    g.translate(
      x0 + (x1 - x0) * u + (rand(seed + i * 7) - 0.5) * 6,
      h * 0.18,
      z0 + (z1 - z0) * u + (rand(seed + i * 5) - 0.5) * 6
    );
    parts.push(
      painted(g, (y, up) =>
        up > 0.72 && y > h * 0.55 ? 0x7d8a45 : y < 0.9 ? 0x4b403c : 0x8d7566
      )
    );
  }
  const out = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return out;
}

/** An old Cornish engine house with its chimney, a silhouette up there. */
function engineHouse(): BufferGeometry {
  const stone = () => 0x5b4b45;
  const parts = [
    new BoxGeometry(4.2, 6.4, 5).translate(0, 3.2, 0),
    new ConeGeometry(3.6, 2.2, 4).rotateY(Math.PI / 4).translate(0, 7.4, 0),
    new CylinderGeometry(0.7, 1.05, 9.5, 10).translate(3.2, 4.75, 1.6),
    new CylinderGeometry(0.85, 0.85, 0.5, 10).translate(3.2, 9.5, 1.6),
  ].map((g) => painted(g, stone));
  const out = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return out;
}

/** Seaweed, driftwood and shells along the tide's line. */
function tideline(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < 150; i += 1) {
    const x = (rand(i + 3) - 0.5) * 40;
    const z =
      -2 +
      0.5 * Math.sin(x * 0.5) +
      (rand(i * 3) - 0.5) * 1.1 -
      (i % 5 === 0 ? 0.9 : 0);
    const r = 0.1 + 0.2 * rand(i * 7);
    const g = new SphereGeometry(1, 6, 4)
      .scale(r * (1.4 + rand(i)), 0.045 + 0.05 * rand(i * 2), r * 0.45)
      .rotateY(rand(i * 5) * Math.PI)
      .translate(x, 0.02, z);
    const c = [0x4a3b1e, 0x5d4a22, 0x37401f, 0x6b3a22][i % 4];
    parts.push(painted(g, () => c));
  }
  for (let i = 0; i < 7; i += 1) {
    const g = new CylinderGeometry(0.05, 0.1, 1 + rand(i) * 1.2, 7)
      .rotateZ(Math.PI / 2 + 0.05)
      .rotateY(rand(i * 9) * 3)
      .translate((rand(i * 11 + 1) - 0.5) * 30, 0.09, -0.4 + rand(i * 4) * 2.6);
    parts.push(painted(g, () => 0xb49a7c));
  }
  for (let i = 0; i < 46; i += 1) {
    const g = new SphereGeometry(
      0.045 + 0.05 * rand(i * 6),
      7,
      4,
      0,
      6.3,
      0,
      1.6
    )
      .rotateY(i)
      .translate((rand(i * 13 + 5) - 0.5) * 32, 0, -2.4 + rand(i * 8) * 5);
    parts.push(painted(g, () => [0xf6e7d3, 0xe8b9a0, 0xd9d2c6][i % 3]));
  }
  for (let i = 0; i < 16; i += 1) {
    const s = 0.16 + 0.42 * rand(i * 21) ** 2;
    const side = i % 2 ? 1 : -1;
    const g = new IcosahedronGeometry(s, 1)
      .scale(1.3, 0.7, 1)
      .translate(
        side * (6 + 12 * rand(i * 17)),
        s * 0.2,
        -3.4 + 5.5 * rand(i * 19)
      );
    parts.push(painted(g, () => 0x7f716a));
  }
  const out = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return out;
}

/** A mound of sand (about 1 m across), a heap of seaweed, and a rock pool's
 *  ring of stones: what the toys hide in. */
export function hideGeometry(kind: "sand" | "weed" | "pool"): BufferGeometry {
  const parts: BufferGeometry[] = [];
  if (kind === "sand") {
    const g = new SphereGeometry(0.5, 26, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    const p = g.getAttribute("position");
    for (let i = 0; i < p.count; i += 1) {
      const r = Math.hypot(p.getX(i), p.getZ(i)) / 0.5;
      p.setY(i, 0.24 * Math.max(0, 1 - r * r) ** 1.6 - 0.004);
    }
    const c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i += 1)
      new Color(0xf0c78d)
        .offsetHSL(0, 0, (rand(i) - 0.5) * 0.05)
        .toArray(c, i * 3);
    g.setAttribute("color", new BufferAttribute(c, 3));
    g.computeVertexNormals();
    return g;
  }
  if (kind === "weed")
    for (let i = 0; i < 30; i += 1) {
      const a = rand(i) * Math.PI * 2;
      const r = 0.42 * Math.sqrt(rand(i * 3 + 1));
      const c = [0x4a3b1e, 0x5d4a22, 0x37401f, 0x6b3a22][i % 4];
      parts.push(
        painted(
          new SphereGeometry(1, 7, 4)
            .scale(0.24 + 0.16 * rand(i * 7), 0.05, 0.07)
            .rotateZ((rand(i * 5) - 0.5) * 0.7)
            .rotateY(rand(i * 9) * Math.PI)
            .translate(
              Math.cos(a) * r,
              0.06 + 0.24 * (1 - r / 0.46),
              Math.sin(a) * r
            ),
          () => c
        )
      );
    }
  else
    for (let i = 0; i < 13; i += 1) {
      const a = (i / 13) * Math.PI * 2;
      const s = 0.13 + 0.09 * rand(i * 5 + 2);
      parts.push(
        painted(
          new IcosahedronGeometry(s, 1)
            .scale(1.35, 0.85, 1)
            .rotateY(rand(i) * 3)
            .translate(Math.cos(a) * 0.72, s * 0.3, Math.sin(a) * 0.52),
          () => (i % 3 ? 0x7f716a : 0x6a5f5c)
        )
      );
    }
  const out = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return out;
}

export interface BeachWorld {
  group: Group;
  update(t: number): void;
  dispose(): void;
}

export function createBeachWorld(): BeachWorld {
  const group = new Group();
  const uTime = { value: 0 };
  const geometries: BufferGeometry[] = [];
  const materials: Material[] = [];
  const add = (g: BufferGeometry, m: Material, order = 0) => {
    geometries.push(g);
    if (!materials.includes(m)) materials.push(m);
    const mesh = new Mesh(g, m);
    mesh.renderOrder = order;
    group.add(mesh);
    return mesh;
  };
  const shader = (v: string, f: string, extra = {}) =>
    new ShaderMaterial({
      vertexShader: v,
      fragmentShader: f,
      uniforms: { uTime },
      ...extra,
    });

  add(
    new SphereGeometry(400, 32, 20),
    shader(SAND_VERTEX.replace("vP = w.xyz", "vP = position"), SKY_FRAGMENT, {
      side: BackSide,
      depthWrite: false,
    }),
    -2
  ).frustumCulled = false;
  const sand = add(
    new PlaneGeometry(130, 60).rotateX(-Math.PI / 2).translate(0, 0, 14),
    shader(SAND_VERTEX, SAND_FRAGMENT)
  );
  sand.position.y = 0;
  const shade = add(
    new PlaneGeometry(60, 20).rotateX(-Math.PI / 2).translate(0, 0.004, 1),
    new ShadowMaterial({ color: 0x4a2a12, opacity: 0.42 })
  );
  shade.receiveShadow = true;
  add(
    new PlaneGeometry(420, 240, 150, 260)
      .rotateX(-Math.PI / 2)
      .translate(0, 0.02, -122),
    shader(SEA_VERTEX, SEA_FRAGMENT, { transparent: true }),
    1
  ).frustumCulled = false;

  const rock = new MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
  });
  add(headland(-74, -8, -30, -72, 17, 11), rock);
  add(headland(78, -26, 52, -96, 11, 57), rock);
  const house = add(engineHouse(), rock);
  house.position.set(-61, 14.5, -24);
  house.rotation.y = 0.5;
  add(tideline(), new MeshLambertMaterial({ vertexColors: true })).castShadow =
    true;

  return {
    group,
    update(t) {
      uTime.value = t;
    },
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
