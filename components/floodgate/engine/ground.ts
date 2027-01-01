import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Group,
  Mesh,
  ShaderMaterial,
} from "three";
import { N } from "@/lib/floodgate/grid";
import { DEPTHS, FIELD, LIGHT, STRATA, TAIL, type Shared } from "./glsl";
import { ROCK } from "./rock";

export interface Grid {
  /** Two triangles a cell, for looking from near. */
  readonly fine: BufferGeometry;
  /** Every other corner: a quarter of the triangles, for the whole block. */
  readonly coarse: BufferGeometry;
  /**
   * Cuts each square into two the way its ground runs. All cut the same way, a
   * cliff that runs the other way has an edge like a comb.
   */
  fit(high: Float32Array): void;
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
    const index = new Uint32Array((at.length - 1) ** 2 * 6);
    const g = new BufferGeometry();
    g.setAttribute("position", corners);
    g.setIndex(new BufferAttribute(index, 1));
    // In narrow bands, so each corner is worked out once.
    const BAND = 15;
    const cut = (high: Float32Array | null) => {
      let n = 0;
      for (let from = 0; from < at.length - 1; from += BAND)
        for (let z = 0; z < at.length - 1; z += 1)
          for (let x = from; x < Math.min(at.length - 1, from + BAND); x += 1) {
            const a = at[z] * N + at[x];
            const b = at[z] * N + at[x + 1];
            const c = at[z + 1] * N + at[x];
            const d = at[z + 1] * N + at[x + 1];
            const isOther =
              high !== null &&
              Math.abs(high[a] - high[d]) < Math.abs(high[b] - high[c]);
            index[n] = a;
            index[n + 1] = c;
            index[n + 2] = isOther ? d : b;
            index[n + 3] = isOther ? a : b;
            index[n + 4] = isOther ? d : c;
            index[n + 5] = isOther ? b : d;
            n += 6;
          }
      g.index!.needsUpdate = true;
    };
    cut(null);
    return { g, cut };
  };
  const [fine, coarse] = [make(1), make(2)];
  return {
    fine: fine.g,
    coarse: coarse.g,
    fit: (high) => {
      fine.cut(high);
      coarse.cut(high);
    },
  };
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
void main() {
  ivec2 c = ivec2(position.xz);
  vec4 h = cellH(c);
  vec2 p = cornerOf(c);
  ivec2 e = ivec2(uApart, 0);
  vec4 w1 = cellH(c - e.xy);
  vec4 w2 = cellH(c + e.xy);
  vec4 w3 = cellH(c - e.yx);
  vec4 w4 = cellH(c + e.yx);
  // The corners between have a say too, or a slanting edge would be a zigzag.
  vec4 q1 = cellH(c - e.xx);
  vec4 q2 = cellH(c + e.xx);
  vec4 q3 = cellH(c + ivec2(-uApart, uApart));
  vec4 q4 = cellH(c + ivec2(uApart, -uApart));
  float d1 = q1.x + q1.z;
  float d2 = q2.x + q2.z;
  float d3 = q3.x + q3.z;
  float d4 = q4.x + q4.z;
  vN = normalize(vec3(
    (w1.x + w1.z - w2.x - w2.z) * 0.5 + (d1 + d3 - d2 - d4) * 0.25, float(uApart),
    (w3.x + w3.z - w4.x - w4.z) * 0.5 + (d1 + d4 - d2 - d3) * 0.25));
  // Lava lies cell by cell: its edge is rounded off, or it would show teeth.
  float hot = max(max(max(w1.z, w2.z), max(w3.z, w4.z)), h.z);
  if (hot > 0.02) h = mix(h, (h * 3.0 + (w1 + w2 + w3 + w4) * 2.0 + q1 + q2 + q3 + q4) / 15.0, smoothstep(0.02, 0.2, hot));
  vP = vec3(p.x, h.x + h.z, p.y);
  vH = h;
  vFirst = texelFetch(tFirst, c, 0).x;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;

const TOP_FRAG = /* glsl */ `${FIELD}${LIGHT}${STRATA}${ROCK}${DEPTHS}
varying vec3 vP;
varying vec3 vN;
varying vec4 vH;
varying float vFirst;

/** The colour of one sort of ground. */
vec3 stuffColor(int s, vec2 p2, vec4 big, vec4 mid, vec4 small, vec4 wide) {
  vec3 c = uPal[s];
  if (s == 6) {
    // A dry meadow: pale where it is thick, olive in the low places, worn
    // through to the earth on the knolls, in patches as big as a field.
    c = uDry * (0.8 + 0.3 * mid.r + 0.2 * (small.b - 0.5));
    c = mix(c, uDry * vec3(0.7, 0.84, 0.62), smoothstep(0.4, 0.66, wide.r * 0.75 + mid.g * 0.25) * 0.75);
    c = mix(c, uDry * vec3(1.16, 1.12, 1.1), smoothstep(0.5, 0.72, wide.g * 0.7 + big.r * 0.3) * 0.7);
    float thin = smoothstep(0.52, 0.68, big.g * 0.55 + mid.g * 0.33 + small.g * 0.12);
    c = mix(c, mix(uEarth, uDry, 0.35) * (0.92 + 0.3 * small.r), thin * 0.6);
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
    c *= 0.78 + 0.26 * mid.r + 0.3 * (big.g - 0.35) + 0.1 * (small.b - 0.5);
    c = mix(c, c * vec3(1.1, 0.92, 0.78), smoothstep(0.45, 0.7, mid.g) * 0.4);
  } else {
    // Bare earth: soft, uneven, dusted with sand; nothing hard about it.
    c *= 0.78 + 0.36 * mid.r + 0.16 * (small.g - 0.5);
    c = mix(c, mix(uEarth, uSand, 0.42), smoothstep(0.45, 0.68, wide.r * 0.6 + big.g * 0.4) * 0.6);
    c = mix(c, c * vec3(0.8, 0.74, 0.72), smoothstep(0.5, 0.7, wide.g * 0.5 + mid.g * 0.5) * 0.5);
  }
  return c;
}
/** Sand blown into ripples: a long back and a short steep front. */
float ripples(vec2 p, vec4 big, vec4 mid) {
  float t = (p.x * 0.4 + p.y) * 0.72 + mid.r * 1.5 + big.g * 3.2;
  float u = fract(t);
  return (u < 0.72 ? smoothstep(0.0, 0.72, u) : smoothstep(1.0, 0.72, u)) * smoothstep(0.3, 0.55, big.r + 0.2 * mid.g);
}

/** How much of the ground here is rock, or laid stone: no spade cuts it. */
float rockyAt(vec2 p) {
  vec2 g = onMap(p) * float(CELLS) - 0.5;
  ivec2 i = ivec2(floor(g));
  vec2 k = g - vec2(i);
  float sum = 0.0;
  for (int j = 0; j < 4; j += 1) {
    ivec2 o = ivec2(j & 1, j >> 1);
    int s = int(texelFetch(tM, clamp(i + o, ivec2(0), ivec2(CELLS - 1)), 0).r * 255.0 + 0.5);
    if (s == 2 || s == 3 || s == 5 || s == 7) sum += (o.x == 1 ? k.x : 1.0 - k.x) * (o.y == 1 ? k.y : 1.0 - k.y);
  }
  return smoothstep(0.35, 0.65, sum);
}
vec3 depthsColor(vec3 n0) {
  vec2 p = vP.xz;
  float y = vH.x;
  vec3 c = layers(y, length(vec2(dFdx(y), dFdy(y))));
  // Rock is hatched, as on a map.
  float wide = length(vec2(length(dFdx(p)), length(dFdy(p))));
  float hatch = abs(fract((p.x + p.y) * 0.5) - 0.5) * 2.0;
  hatch = smoothstep(0.62, 0.78, hatch) * (1.0 - smoothstep(0.35, 0.8, wide));
  c = mix(c, c * 0.68, hatch * rockyAt(p));
  vec4 relief = texture2D(tRelief, onMap(p));
  float sun = relief.r * shade(vP + n0 * 0.05);
  c *= (0.5 + 0.9 * max(0.0, dot(n0, uSun)) * (0.35 + 0.65 * sun)) * mix(0.7, 1.08, relief.g);
  if (vH.z > 0.05) c = mix(c, lavaSkin(p, n0, vH.z, vec3(1.0)), smoothstep(0.06, 0.24, vH.z));
  return c;
}

void main() {
  vec3 n0 = normalize(vN);
  vec2 p = vP.xz;
  float shown = depthsAt(p);
  vec3 flat1 = shown > 0.0 ? depthsColor(n0) : vec3(0.0);
  if (shown > 0.996) {
    gl_FragColor = vec4(flat1, 1.0);
    ${TAIL}
    return;
  }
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
  vec4 wide = texture2D(tNoise, at.xz * 0.0067 + 0.17);
  // How much ground one dot of the screen covers: what is finer than that
  // would only be specks, so it goes as the eye goes up.
  float dot1 = length(vec2(length(dFdx(vP)), length(dFdy(vP)))) * 0.7;
  float afar = smoothstep(0.03, 0.1, dot1);
  float tall = length(vec2(dFdx(vP.y), dFdy(vP.y)));
  small.rgb = mix(small.rgb, vec3(0.5), afar * 0.6);
  float near = 1.0 - smoothstep(30.0, 110.0, distance(cameraPosition, vP));
  vec4 tiny = near > 0.0 ? noiseOn(at, n0, 1.13) : vec4(0.5);

  // The sorts of ground meet in ragged edges, not along the cells.
  // Down a wall that is one place on the map: there they wander more.
  float wall = 1.0 - smoothstep(0.45, 0.8, n0.y);
  vec2 g = onMap(at.xz) * float(CELLS) - 0.5 + (mid.rg - 0.5) * (4.5 + 2.5 * wall) + (small.gr - 0.5) * 2.0;
  ivec2 i = ivec2(floor(g));
  vec2 k = smoothstep(0.0, 1.0, g - vec2(i));
  vec3 c = vec3(0.0);
  float hill = 0.0;
  float sandy = 0.0;
  float laid = 0.0;
  float rocky = 0.0;
  float rockHigh = 0.0;
  ivec4 sort1;
  for (int j = 0; j < 4; j += 1)
    sort1[j] = int(texelFetch(tM, clamp(i + ivec2(j & 1, j >> 1), ivec2(0), ivec2(CELLS - 1)), 0).r * 255.0 + 0.5);
  // Each sort is worked out once, for all its corners: rock is dear, and
  // nearly everywhere all four are the same.
  vec4 much = vec4((1.0 - k.x) * (1.0 - k.y), k.x * (1.0 - k.y), (1.0 - k.x) * k.y, k.x * k.y);
  for (int j = 3; j > 0; j -= 1)
    for (int q = 0; q < j; q += 1)
      if (sort1[j] == sort1[q]) { much[q] += much[j]; much[j] = 0.0; break; }
  // A wall with rock at one of its corners is rock: no holes with earth in.
  if (wall > 0.0) {
    vec4 isRock = vec4(equal(sort1, ivec4(2))) + vec4(equal(sort1, ivec4(7)));
    float some = dot(much, isRock);
    much *= mix(vec4(1.0), isRock * (1.0 / max(some, 0.01)), wall * smoothstep(0.08, 0.3, some));
  }
  for (int j = 0; j < 4; j += 1) {
    float w = much[j];
    if (w < 0.004) continue;
    int s = sort1[j];
    if (s == 2 || s == 7 || s == 3) {
      Rock q = rockAt(at, n0, s, big, mid, small, afar, tall);
      c += q.c * w;
      rockHigh += q.high * w;
      rocky += w;
      continue;
    }
    c += stuffColor(s, at.xz, big, mid, small, wide) * w;
    if (s == 0 || s == 1 || s == 6) hill += w;
    if (s == 5) laid += w;
    if (s == 1) sandy += w;
  }

  // Too steep for grass or loose earth: the layers show.
  float steep = 1.0 - smoothstep(0.62, 0.76, n0.y + (mid.r - 0.5) * 0.24 + (small.g - 0.5) * 0.14);
  float under = vFirst - vH.x;
  float isDug = smoothstep(0.05, 0.3, under + (small.r - 0.5) * 0.16);
  if (isDug * hill > 0.004) c = mix(c, strata(at, n0, under, big, small), isDug * hill);
  // Sand slips rather than stands, unless it is as steep as a wall.
  float bank = steep * hill * (1.0 - isDug) * (1.0 - 0.75 * sandy * smoothstep(0.3, 0.55, n0.y));
  float bankHigh = 0.0;
  if (bank > 0.004) {
    vec4 q = bankOf(at, n0, big, mid, small, tall);
    c = mix(c, q.rgb, bank);
    bankHigh = q.a * bank;
  }
  // Just cut, it is dark with damp and shines a little; blasted rock is pale.
  float fresh = isDug * hill * (1.0 - 0.6 * sandy);
  c *= mix(vec3(1.0), vec3(0.8, 0.73, 0.7), fresh);
  c *= 1.0 + 0.22 * isDug * rocky;
  float blown = sandy > 0.0 ? ripples(at.xz, big, mid) * sandy * (1.0 - isDug) * (1.0 - smoothstep(0.1, 0.24, dot1)) : 0.0;
  c *= 1.0 + 0.11 * (blown - 0.4) * sandy;

  // A river's bed is stones, washed clean.
  vec4 shore = texture2D(tFoam, onMap(p));
  float isSea = 1.0 - smoothstep(-0.3, 0.7, vH.x - uCloud.y);
  float bed = smoothstep(0.35, 0.8, shore.a) * (1.0 - 0.94 * sandy * isSea) * smoothstep(0.02, 0.16, depth) * (1.0 - laid) * smoothstep(0.35, 0.6, n0.y);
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
  float green = m.b * (1.0 - isDug * 0.85) * (1.0 - steep) * (1.0 - laid);
  green = smoothstep(0.08, 0.62, green + (mid.g - 0.5) * 0.45 * (1.0 - green));
  // On sand it comes up in patches, as on a dune.
  green *= mix(1.0, smoothstep(0.44, 0.6, mid.r * 0.6 + big.g * 0.4) * 0.75, sandy);
  vec3 grass = uGrass * mix(vec3(0.5, 0.62, 0.55), vec3(1.05, 1.0, 0.8), mid.r) * (0.66 + 0.5 * small.g);
  grass = mix(grass, uGrass * vec3(1.3, 1.0, 0.7), smoothstep(0.55, 0.75, big.r) * 0.35);
  // Sunny slopes and deep hollows, each a field wide; where the flowers are
  // thick their colour is in it.
  grass *= mix(vec3(0.74, 0.86, 0.8), vec3(1.0), smoothstep(0.32, 0.56, wide.r));
  grass = mix(grass, grass * vec3(1.5, 1.14, 0.72), smoothstep(0.46, 0.7, wide.g) * 0.6);
  vec3 bloom = wide.b < 0.5 ? vec3(0.66, 0.5, 0.08) : vec3(0.62, 0.3, 0.26);
  float drift = smoothstep(0.52, 0.76, big.g * 0.6 + mid.r * 0.4);
  grass = mix(grass, bloom * (0.6 + 0.4 * small.g), drift * 0.13);
  c = mix(c, grass, green);
  c *= 1.0 + 0.44 * (tiny.b - 0.5) * (1.0 - afar);

  // Wet earth is dark and shines a little.
  // The bank drinks: a dark band just above the water.
  float damp = max(max(m.g, wet), smoothstep(0.0, 0.3, shore.a));
  float dark = smoothstep(0.05, 0.75, damp + (small.r - 0.5) * 0.3);
  c *= mix(1.0, mix(mix(0.47, 0.72, green), 0.92, bed), dark);

  float bump = small.b * 0.028 + small.r * 0.05 + mid.r * 0.2 + tiny.g * 0.018 * near + laid * (1.0 - smoothstep(0.4, 0.9, small.a)) * 0.12 + dome * 0.045;
  bump *= 1.0 - 0.45 * afar * (1.0 - rocky);
  bump += rockHigh * (1.0 - green) + bankHigh + blown * 0.07 + fresh * (small.r * 0.12 + tiny.b * 0.03);
  vec3 n = bumped(n0, vP, bump, 1.15 - 0.5 * green);

  vec4 relief = texture2D(tRelief, onMap(p));
  float sun = relief.r < 0.01 ? 0.0 : relief.r * shade(vP + n0 * 0.05);
  float ao = relief.g;
  // Ridges stand in the open light, the feet of hills and the beds of valleys
  // see little of the sky: what gives the land its shape from high up.
  float form = relief.a * 2.0 - 1.0;
  ao *= 1.0 + 0.5 * min(form, 0.0);
  c *= 1.0 + 0.24 * form;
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
  // Half as bumpy as it is lit: every grain shining for itself is glitter.
  float gloss = pow(max(0.0, dot(normalize(mix(n0, n, 0.4)), half1)), 26.0) * max(dark, fresh * 0.35) * (1.0 - wet) * (1.0 - green * 0.7);
  c += uSunC * gloss * 0.2 * sun;
  c += skySeen(reflect(-eye, n)) * dark * (1.0 - wet) * pow(1.0 - max(0.0, dot(n, eye)), 4.0) * 0.35;

  float wave = waking(p);
  c += c * wave * 0.9 + vec3(0.1, 0.16, 0.03) * wave * 0.25;

  // What the water over it takes away.
  c *= through(depth * 1.9, murkAt(p) * wet);

  // Lava: a skin of crust, torn where it moves.
  float over = smoothstep(0.06, 0.24, lava + (mid.r - 0.5) * 0.2 + (small.r - 0.5) * 0.1);
  if (over > 0.0) {
    vec3 l = lavaSkin(p, n0, lava, uSunC * max(0.0, dot(n, uSun)) * sun + skyLight(n) * ao);
    c = mix(c, l, over * (1.0 - wet * 0.7));
  }
  // A bright seam where the one turns into the other.
  c = mix(c, flat1, shown) + vec3(1.0, 0.86, 0.6) * shown * (1.0 - shown) * 1.6;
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

const SIDE_FRAG = /* glsl */ `${FIELD}${LIGHT}${STRATA}${DEPTHS}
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
  // The same layers go on down the cut: they are the key to the rest.
  c = mix(c, layers(vP.y, length(vec2(dFdx(vP.y), dFdy(vP.y)))) * 0.62, depthsAt(vP.xz));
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
