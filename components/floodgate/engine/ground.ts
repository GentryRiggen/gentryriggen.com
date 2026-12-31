import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  Mesh,
  ShaderMaterial,
} from "three";
import { N } from "@/lib/floodgate/grid";
import { FIELD, LIGHT, STRATA, TAIL, type Shared } from "./glsl";

export interface Grid {
  /** Two triangles a cell, for looking from near. */
  readonly fine: BufferGeometry;
  /** Every other corner: a quarter of the triangles, for the whole block. */
  readonly coarse: BufferGeometry;
}

/** The corners of the ground and the water, one a cell. */
export function gridGeometry(): Grid {
  const p = new Float32Array(N * N * 3);
  for (let i = 0; i < N * N; i += 1) {
    p[i * 3] = i % N;
    p[i * 3 + 2] = Math.floor(i / N);
  }
  const corners = new BufferAttribute(p, 3);
  const make = (step: number) => {
    const at: number[] = [];
    for (let i = 0; i < N - 1; i += step) at.push(i);
    at.push(N - 1);
    const index: number[] = [];
    // In narrow bands, so each corner is worked out once.
    const BAND = 15;
    for (let from = 0; from < at.length - 1; from += BAND)
      for (let z = 0; z < at.length - 1; z += 1)
        for (let x = from; x < Math.min(at.length - 1, from + BAND); x += 1) {
          const a = at[z] * N + at[x];
          const b = at[z] * N + at[x + 1];
          const c = at[z + 1] * N + at[x];
          index.push(a, c, b, b, c, at[z + 1] * N + at[x + 1]);
        }
    const g = new BufferGeometry();
    g.setAttribute("position", corners);
    g.setIndex(new BufferAttribute(new Uint32Array(index), 1));
    return g;
  };
  return { fine: make(1), coarse: make(2) };
}

/** Which way each cut side faces: north, south, west, east. */
export const SIDES: readonly (readonly [number, number])[] = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
];

/**
 * A strip right round the cut edge, `rows` high. `cell` is the cell it hangs
 * from, `way` which way it faces, `down` 0 at the top to 1 at the bottom.
 */
export function edgeGeometry(rows: number): BufferGeometry {
  const cell: number[] = [];
  const way: number[] = [];
  const down: number[] = [];
  const index: number[] = [];
  SIDES.forEach(([wx, wz], side) => {
    for (let i = 0; i < N; i += 1)
      for (let j = 0; j <= rows; j += 1) {
        const c = wx === 0 ? [i, wz < 0 ? 0 : N - 1] : [wx < 0 ? 0 : N - 1, i];
        cell.push(c[0], 0, c[1]);
        way.push(wx, wz, side);
        down.push(j / rows);
        if (i === N - 1 || j === rows) continue;
        const a = (side * N + i) * (rows + 1) + j;
        const b = a + rows + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(cell), 3));
  g.setAttribute("way", new BufferAttribute(new Float32Array(way), 3));
  g.setAttribute("down", new BufferAttribute(new Float32Array(down), 1));
  g.setIndex(index);
  return g;
}

const TOP_VERT = /* glsl */ `${FIELD}
/** Cells from one corner to the next: slopes are taken across as many. */
uniform int uApart;
varying vec3 vP;
varying vec3 vN;
varying vec4 vH;
varying float vFirst;
float top(ivec2 c) { vec4 h = cellH(c); return h.x + h.z; }
void main() {
  ivec2 c = ivec2(position.xz);
  vec4 h = cellH(c);
  vec2 p = cornerOf(c);
  vP = vec3(p.x, h.x + h.z, p.y);
  ivec2 e = ivec2(uApart, 0);
  vN = normalize(vec3(top(c - e.xy) - top(c + e.xy), float(uApart), top(c - e.yx) - top(c + e.yx)));
  vH = h;
  vFirst = texelFetch(tFirst, c, 0).x;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;

const TOP_FRAG = /* glsl */ `${FIELD}${LIGHT}${STRATA}
varying vec3 vP;
varying vec3 vN;
varying vec4 vH;
varying float vFirst;

/** The colour of one sort of ground. */
vec3 stuffColor(int s, vec2 p2, vec4 big, vec4 mid, vec4 small) {
  vec3 c = uPal[s];
  if (s == 6) {
    // Dry grass: straw, thin in places so the earth shows.
    float thin = smoothstep(0.5, 0.72, mid.g * 0.62 + small.g * 0.3 + small.b * 0.12);
    c = uDry * (0.62 + 0.62 * mid.r + 0.3 * (small.b - 0.5) + 0.3 * (big.r - 0.4));
    c = mix(c, uEarth * (0.8 + 0.5 * small.r), thin * 0.62);
    c = mix(c, c * vec3(1.12, 0.94, 0.72), smoothstep(0.45, 0.65, big.g) * 0.6);
  } else if (s == 2 || s == 7) {
    c *= 0.62 + 0.75 * mid.r;
    c *= 1.0 - 0.5 * smoothstep(0.82, 1.0, mid.a) * 0.7;
    if (s == 7) c = mix(c, uSand * vec3(1.0, 0.8, 0.66), smoothstep(0.55, 0.8, big.g) * 0.4);
  } else if (s == 3) {
    c *= 0.6 + 0.9 * small.b;
    c = mix(c, vec3(0.09, 0.075, 0.07), smoothstep(0.55, 0.75, mid.r) * 0.6);
  } else if (s == 5) {
    // Laid stones, each its own grey, with dark between.
    float joint = smoothstep(0.62, 0.92, small.a);
    c *= (0.75 + 0.7 * mid.r) * (0.75 + 0.5 * small.g) * mix(1.0, 0.36, joint);
  } else if (s == 4) {
    c *= 0.62 + 0.8 * small.g;
    // Loose, with a stone here and there.
    vec4 peb = texture2D(tPebble, p2 * 0.09);
    c = mix(c, mix(uRock, uSand, peb.b) * (0.4 + 0.4 * peb.r), peb.a * step(0.72, peb.g) * 0.8);
  } else if (s == 1) {
    // Blown into long ripples, darker in the troughs.
    float blown = sin((p2.x * 0.35 + p2.y) * 3.1 + mid.r * 9.0 + big.g * 14.0);
    c *= 0.72 + 0.36 * mid.r + 0.3 * (big.g - 0.35) + 0.07 * blown * smoothstep(0.35, 0.6, big.r) + 0.14 * (small.b - 0.5);
    c = mix(c, c * vec3(1.1, 0.92, 0.78), smoothstep(0.45, 0.7, mid.g) * 0.4);
  } else {
    c *= 0.66 + 0.7 * mid.r;
    c = mix(c, mix(uRock, uSand, 0.4), smoothstep(0.3, 0.12, small.a) * 0.4 * smoothstep(0.5, 0.65, big.r));
  }
  return c;
}

void main() {
  vec3 n0 = normalize(vN);
  vec2 p = vP.xz;
  float depth = max(0.0, vH.y);
  float lava = vH.z;
  float wet = smoothstep(0.01, 0.06, depth);
  vec4 m = texture2D(tM, onMap(p));
  vec2 v = flowAt(p);
  // Seen through moving water, the bed swims.
  vec3 at = vP;
  if (wet > 0.0) {
    vec2 r = texture2D(tRip, p * 0.09 - v * fract(uTime * 0.5) * 0.02 + vec2(uTime * 0.02, -uTime * 0.013)).rg - 0.5;
    at.xz += r * min(depth, 1.6) * 0.75 * wet;
  }
  vec4 big = noiseOn(at, n0, 0.017);
  vec4 mid = noiseOn(at, n0, 0.083);
  vec4 small = noiseOn(at, n0, 0.31);
  float near = 1.0 - smoothstep(30.0, 110.0, distance(cameraPosition, vP));
  vec4 tiny = near > 0.0 ? noiseOn(at, n0, 1.13) : vec4(0.5);

  // The sorts of ground meet in ragged edges, not along the cells.
  vec2 g = onMap(at.xz) * float(CELLS) - 0.5 + (mid.rg - 0.5) * 4.5 + (small.gr - 0.5) * 2.0;
  ivec2 i = ivec2(floor(g));
  vec2 k = smoothstep(0.0, 1.0, g - vec2(i));
  vec3 c = vec3(0.0);
  float hill = 0.0;
  float sandy = 0.0;
  float laid = 0.0;
  ivec4 sort1;
  for (int j = 0; j < 4; j += 1)
    sort1[j] = int(texelFetch(tM, clamp(i + ivec2(j & 1, j >> 1), ivec2(0), ivec2(CELLS - 1)), 0).r * 255.0 + 0.5);
  // Nearly everywhere all four are the same: worked out once.
  bool isOne = sort1.x == sort1.y && sort1.x == sort1.z && sort1.x == sort1.w;
  for (int j = 0; j < (isOne ? 1 : 4); j += 1) {
    float w = isOne ? 1.0 : ((j & 1) == 1 ? k.x : 1.0 - k.x) * (j > 1 ? k.y : 1.0 - k.y);
    if (w < 0.004) continue;
    int s = sort1[j];
    c += stuffColor(s, at.xz, big, mid, small) * w;
    if (s == 0 || s == 1 || s == 6 || s == 7 || s == 2) hill += w;
    if (s == 5) laid += w;
    if (s == 1) sandy += w;
  }

  // Too steep for grass or loose earth: the layers show.
  float steep = 1.0 - smoothstep(0.62, 0.8, n0.y + (mid.r - 0.5) * 0.24);
  float under = vFirst - vH.x;
  float isDug = smoothstep(0.05, 0.3, under + (small.r - 0.5) * 0.16);
  float bare = max(isDug, steep * 0.8) * hill;
  if (bare > 0.004)
    c = mix(c, strata(at, n0, max(under, steep * 1.7), big, small), bare);

  // A river's bed is stones, washed clean.
  vec4 shore = texture2D(tFoam, onMap(p));
  float bed = smoothstep(0.35, 0.8, shore.a) * smoothstep(0.02, 0.16, depth) * (1.0 - laid) * smoothstep(0.35, 0.6, n0.y);
  float dome = 0.5;
  if (bed > 0.0) {
    vec4 peb = texture2D(tPebble, at.xz * 0.13);
    vec4 far1 = texture2D(tPebble, at.zx * 0.047 + 0.3);
    vec3 stone = mix(mix(uRock, vec3(0.42, 0.4, 0.36), 0.5), mix(uSand, uEarth, 0.3), peb.b) * (0.5 + 0.85 * peb.g);
    stone = mix(mix(uSand, uEarth, 0.35) * 0.62, stone * (0.6 + 0.5 * peb.r), peb.a);
    stone = mix(stone, mix(uRock, uSand, far1.b * 0.6) * (0.5 + 0.7 * far1.g) * (0.6 + 0.5 * far1.r), far1.a * smoothstep(0.55, 0.75, mid.r));
    c = mix(c, stone, bed * mix(0.85, 0.5, smoothstep(0.5, 0.7, big.g)));
    dome = mix(0.5, peb.r * peb.a, bed);
  }

  // Grass, where the water has woken it.
  float green = m.b * (1.0 - isDug * 0.85) * (1.0 - steep * 0.75) * (1.0 - laid);
  green = smoothstep(0.08, 0.62, green + (mid.g - 0.5) * 0.45 * (1.0 - green));
  // On sand it comes up in patches, as on a dune.
  green *= mix(1.0, smoothstep(0.44, 0.6, mid.r * 0.6 + big.g * 0.4) * 0.75, sandy);
  vec3 grass = uGrass * mix(vec3(0.5, 0.62, 0.55), vec3(1.05, 1.0, 0.8), mid.r) * (0.66 + 0.5 * small.g);
  grass = mix(grass, uGrass * vec3(1.3, 1.0, 0.7), smoothstep(0.55, 0.75, big.r) * 0.35);
  c = mix(c, grass, green);
  c *= 0.78 + 0.44 * tiny.b;

  // Wet earth is dark and shines a little.
  // The bank drinks: a dark band just above the water.
  float damp = max(max(m.g, wet), smoothstep(0.0, 0.3, shore.a));
  float dark = smoothstep(0.05, 0.75, damp + (small.r - 0.5) * 0.3);
  c *= mix(1.0, mix(mix(0.47, 0.72, green), 0.92, bed), dark);

  float bump = small.b * 0.028 + small.r * 0.05 + mid.r * 0.2 + tiny.g * 0.018 * near + laid * (1.0 - smoothstep(0.4, 0.9, small.a)) * 0.12 + dome * 0.045;
  vec3 n = bumped(n0, vP, bump, 1.15 - 0.5 * green);

  vec4 relief = texture2D(tRelief, onMap(p));
  float sun = relief.r < 0.01 ? 0.0 : relief.r * shade(vP + n0 * 0.05);
  float ao = relief.g;
  // Some light goes round the edge of a hill.
  float nl = max(0.0, dot(n, uSun));
  vec3 light = uSunC * nl * sun + skyLight(n) * mix(0.62, 1.0, ao * ao);
  // The studio never lets a hillside go quite black.
  vec3 eye = normalize(cameraPosition - vP);
  light += uSkyA * 0.3 * max(0.0, dot(n, eye)) * mix(0.6, 1.0, ao);
  light += vec3(1.9, 0.42, 0.06) * relief.b * relief.b * 2.2 * (0.85 + 0.15 * sin(uTime * 2.3 + p.x));
  if (depth > 0.02) light += uSunC * caustic(p, depth) * sun;
  c *= light;
  vec3 half1 = normalize(eye + uSun);
  float gloss = pow(max(0.0, dot(n, half1)), 60.0) * dark * (1.0 - wet) * (1.0 - green * 0.7);
  c += uSunC * gloss * 0.5 * sun;
  c += skySeen(reflect(-eye, n)) * dark * (1.0 - wet) * pow(1.0 - max(0.0, dot(n, eye)), 4.0) * 0.35;

  float wave = waking(p);
  c += c * wave * 0.9 + vec3(0.1, 0.16, 0.03) * wave * 0.25;

  // Not smeared down a steep bank.
  c = mix(c, rings(c, p), smoothstep(0.55, 0.85, n0.y));

  // What the water over it takes away.
  c *= through(depth * 1.9, murkAt(p, m.a) * wet);

  // Lava: a skin of crust, torn where it moves.
  float over = smoothstep(0.02, 0.16, lava + (small.r - 0.5) * 0.1);
  if (over > 0.0) {
    vec2 way = n0.xz / max(0.2, n0.y);
    float fast = clamp(length(way) * 2.2, 0.0, 1.0) * smoothstep(0.05, 0.7, lava);
    vec2 s = way * 1.4;
    float t1 = fract(uTime * 0.12);
    float t2 = fract(uTime * 0.12 + 0.5);
    vec4 a = texture2D(tNoise, p * 0.075 - s * t1 * 0.55);
    vec4 b = texture2D(tNoise, p * 0.075 - s * t2 * 0.55 + 0.43);
    vec4 q = mix(a, b, abs(t1 * 2.0 - 1.0));
    vec4 fine = texture2D(tNoise, p * 0.24 - s * t1 * 0.9);
    // Some cracks have gone cold.
    float vein = max(smoothstep(0.62, 1.0, q.a) * smoothstep(0.34, 0.6, q.r * 0.6 + fine.g * 0.4), smoothstep(0.8, 1.0, fine.a) * 0.24 * smoothstep(0.5, 0.7, q.g));
    float heat = clamp(vein * (0.75 + fast) + fast * smoothstep(0.35, 0.65, q.r) * 0.85 + smoothstep(0.62, 0.8, q.g) * 0.35, 0.0, 1.3);
    // The rim cools first.
    heat *= smoothstep(0.02, 0.35, lava);
    vec3 crust = vec3(0.055, 0.045, 0.045) * (0.5 + 1.1 * fine.b) * (uSunC * max(0.0, dot(bumped(n0, vP, q.r * 0.35 + fine.b * 0.1, 1.0), uSun)) * sun + skyLight(n) * ao);
    vec3 hot = mix(vec3(0.7, 0.035, 0.0), vec3(1.5, 0.36, 0.006), smoothstep(0.15, 0.65, heat));
    hot = mix(hot, vec3(1.9, 1.05, 0.06), smoothstep(0.7, 1.25, heat));
    float beat = 0.88 + 0.12 * sin(uTime * 1.7 + q.g * 12.0);
    vec3 l = crust + hot * smoothstep(0.03, 0.4, heat) * beat;
    c = mix(c, l, over * (1.0 - wet * 0.7));
  }
  gl_FragColor = vec4(c, 1.0);
  ${TAIL}
}`;

const SIDE_VERT = /* glsl */ `${FIELD}
attribute vec3 way;
attribute float down;
varying vec3 vP;
varying vec3 vN;
varying vec4 vH;
varying float vFirst;
void main() {
  ivec2 c = ivec2(position.xz);
  vec4 h = cellH(c);
  vec2 p = cornerOf(c);
  float top = h.x + h.z;
  vP = vec3(p.x, mix(top, FLOOR, down), p.y);
  vN = vec3(way.x, 0.0, way.y);
  vH = h;
  vFirst = texelFetch(tFirst, c, 0).x;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;

const SIDE_FRAG = /* glsl */ `${FIELD}${LIGHT}${STRATA}
varying vec3 vP;
varying vec3 vN;
varying vec4 vH;
varying float vFirst;
void main() {
  vec3 n0 = normalize(vN);
  vec4 big = noiseOn(vP, n0, 0.02);
  vec4 small = noiseOn(vP, n0, 0.23);
  vec4 tiny = noiseOn(vP, n0, 0.9);
  float under = max(0.0, vFirst - vP.y);
  vec4 m = texture2D(tM, onMap(vP.xz));
  vec3 c = strata(vP, n0, under, big, small);
  float skin = vH.x - vP.y;
  // What was heaped on top since.
  float heaped = smoothstep(0.05, 0.2, vH.x - vFirst) * step(vFirst, vP.y);
  int s = int(texelFetch(tM, ivec2(clamp(onMap(vP.xz) * float(CELLS), vec2(0.0), vec2(float(CELLS) - 1.0))), 0).r * 255.0 + 0.5);
  c = mix(c, uPal[s] * (0.6 + 0.7 * small.g), heaped);
  if (s == 1) c = mix(uSand * (0.8 + 0.35 * small.r), c, smoothstep(1.4, 2.2, under + big.r));
  // The turf's own edge.
  float turf = 1.0 - smoothstep(0.1, 0.4, skin + (small.g - 0.5) * 0.5);
  vec3 rim = s == 6 || m.b > 0.3 ? mix(uDry, uGrass, smoothstep(0.1, 0.6, m.b)) * 0.7 : uPal[s] * 0.8;
  c = mix(c, rim, turf * step(vH.x - vFirst, 0.4));
  // Water soaks down from the wet places.
  float soak = max(m.g, smoothstep(0.01, 0.1, vH.y)) * smoothstep(3.6, 0.0, skin + (big.g - 0.5) * 3.0);
  c *= 1.0 - 0.48 * soak;
  c *= 0.78 + 0.44 * tiny.b;
  // Only the band of stones is lumpy; earth crumbles and rock has edges.
  float lumps = smoothstep(3.4, 3.8, under) * (1.0 - smoothstep(4.8, 5.4, under));
  float rough = small.b * 0.05 + big.r * 0.2 + tiny.g * 0.03 + small.r * 0.06;
  vec4 peb = pebbles(vP, n0);
  rough += lumps * peb.r * peb.a * 0.05;
  vec3 n = bumped(n0, vP, rough, 1.1);
  // A cut face is lit by the studio: the sun from its side, a lamp from yours.
  vec3 eye = normalize(cameraPosition - vP);
  float lamp = 0.35 + 0.65 * max(0.0, dot(n, normalize(eye + vec3(0.0, 0.5, 0.0))));
  vec3 light = uSunC * max(0.0, dot(n, uSun)) * 0.85 + uSkyA * 1.5 * lamp + uSunC * 0.3 * lamp;
  float sheen = pow(max(0.0, dot(n, normalize(eye + normalize(uSun + vec3(0.0, 0.3, 0.0))))), 24.0);
  c = c * light + uSunC * sheen * 0.05 * (1.0 + 4.0 * soak);
  // Lava seen from the side: hot under its skin.
  if (vH.z > 0.03 && vP.y > vH.x) {
    float in1 = (vH.x + vH.z - vP.y) / vH.z;
    c = mix(vec3(0.05), mix(vec3(3.4, 0.9, 0.08), vec3(1.6, 0.12, 0.0), smoothstep(0.3, 1.0, in1)), smoothstep(0.04, 0.22, in1 + (small.r - 0.5) * 0.2));
  }
  c *= mix(0.6, 1.0, smoothstep(FLOOR, FLOOR + 5.0, vP.y));
  gl_FragColor = vec4(c, 1.0);
  ${TAIL}
}`;

export class Ground {
  readonly group = new Group();
  private readonly top: Mesh;
  private readonly apart = { value: 1 };
  private readonly gone: { dispose(): void }[] = [];

  constructor(
    u: Shared,
    private readonly grid: Grid
  ) {
    const uniforms = { ...u };
    const top = new ShaderMaterial({
      uniforms: { ...u, uApart: this.apart },
      vertexShader: TOP_VERT,
      fragmentShader: TOP_FRAG,
    });
    const side = new ShaderMaterial({
      uniforms,
      vertexShader: SIDE_VERT,
      fragmentShader: SIDE_FRAG,
      side: DoubleSide,
    });
    const edge = edgeGeometry(1);
    const a = new Mesh(grid.fine, top);
    this.top = a;
    const b = new Mesh(edge, side);
    for (const m of [a, b]) {
      m.frustumCulled = false;
      this.group.add(m);
    }
    this.gone.push(top, side, edge);
  }

  setCoarse(is: boolean): void {
    this.top.geometry = is ? this.grid.coarse : this.grid.fine;
    this.apart.value = is ? 2 : 1;
  }

  dispose(): void {
    for (const g of this.gone) g.dispose();
  }
}
