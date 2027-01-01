import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
} from "three";
import { HALF, indexAt, N } from "@/lib/floodgate/grid";
import { STUFF, type Field } from "@/lib/floodgate/types";
import { DEPTHS, FIELD, LIGHT, TAIL, type Shared } from "./glsl";

/** Tufts that come up where the ground wakes, and flowers among them. */

const TUFTS = 30000;
const FLOWERS = 4200;

const VERT = /* glsl */ `${FIELD}${DEPTHS}
uniform float uLively;
uniform vec4 uWave;
uniform vec3 uGrass;
uniform vec3 uDry;
uniform vec3 uSkyA;
uniform vec2 uPx;
uniform sampler2D tNoise;
attribute vec2 spot;
attribute vec4 luck;
#ifdef FLOWER
attribute float isHead;
#endif
varying vec3 vP;
varying vec3 vC;
varying vec3 vN;
float top(vec2 p) { vec4 h = groundAt(p); return h.x + h.z; }
void main() {
  vec2 cellAt = onMap(spot);
  vec4 m = texture2D(tM, cellAt);
  int stuff = int(texelFetch(tM, ivec2(cellAt * float(CELLS)), 0).r * 255.0 + 0.5);
  vec4 h = groundAt(spot);
  float y = h.x;
  float first = texelFetch(tFirst, ivec2(cellAt * float(CELLS)), 0).x;
  float dug = smoothstep(0.12, 0.5, abs(first - h.x));
  float green = m.b;
  // Straw stands on dry meadow; new grass anywhere that has woken.
  float straw = stuff == 6 ? 0.62 * step(luck.y, 0.85) : 0.0;
  float tall = max(straw, smoothstep(0.12 + luck.y * 0.5, 0.4 + luck.y * 0.6, green));
  tall *= (1.0 - dug * (1.0 - smoothstep(0.55, 0.95, green)));
  if (stuff == 1) tall *= step(luck.y, 0.45);
  tall *= 1.0 - smoothstep(0.1, 0.7, h.y);
  tall *= 1.0 - smoothstep(0.0, 0.05, h.z);
  // From high up a blade is thinner than a dot of the screen and a field of
  // them only speckles: most lie down and the ground's own colour does it.
  float dot1 = -2.0 * (viewMatrix * vec4(spot.x, y, spot.y, 1.0)).z / (projectionMatrix[1][1] * uPx.y);
  float afar = smoothstep(0.035, 0.085, dot1);
  // They jump up as the wave goes by.
  float d = length(spot - uWave.xy) - uWave.z;
  float hop = uWave.w * hump((d + 2.0) / 3.5);
  #ifdef FLOWER
    tall *= smoothstep(0.5, 0.85, green) * 1.1;
    tall *= smoothstep(afar * 0.8 - 0.1, afar * 0.8, luck.y);
  #endif
  tall *= 1.0 + hop * 0.9;
  tall *= 1.0 - afar * mix(0.55, 0.25, smoothstep(0.1, 0.55, green));
  tall *= 1.0 - depthsAt(spot);
  if (tall < 0.05) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float e = 0.5;
  vec3 n = normalize(vec3(h.x - top(spot + vec2(e, 0.0)), e, h.x - top(spot + vec2(0.0, e))));
  tall *= smoothstep(0.6, 0.78, n.y);
  float turn = luck.x * 6.283;
  float c = cos(turn), s = sin(turn);
  vec3 q = position;
  q.xz = mat2(c, -s, s, c) * q.xz;
  float size = tall * (0.65 + 0.7 * luck.z);
  q *= size;
  // Wind, and the water where it runs through.
  float up = position.y;
  float gust = sin(uTime * 1.3 + spot.x * 0.13 + spot.y * 0.09) * 0.5 + sin(uTime * 2.7 + spot.x * 0.4 - spot.y * 0.3 + luck.x * 4.0) * 0.25;
  q.x += gust * 0.16 * up * uLively * size;
  q.z += gust * 0.08 * up * uLively * size;
  q.xz += flowAt(spot) * 0.05 * up * smoothstep(0.03, 0.2, h.y);
  vP = vec3(spot.x, y - 0.04, spot.y) + q;
  vN = normalize(n + vec3(q.x, 0.0, q.z) * 0.35);
  float isGreen = smoothstep(0.1, 0.55, green);
  float odd = mix(luck.w, 0.4, afar * 0.8);
  vec4 wide = textureLod(tNoise, spot * 0.0067 + 0.17, 0.0);
  vec3 straw1 = uDry * (0.86 + 0.42 * odd);
  straw1 *= mix(vec3(1.0), vec3(0.76, 0.88, 0.68), smoothstep(0.4, 0.66, wide.r));
  vec3 blade = mix(straw1, uGrass * mix(vec3(0.6, 0.72, 0.62), vec3(1.15, 1.05, 0.8), odd), isGreen);
  vC = blade * mix(mix(0.85, mix(0.5, 0.75, afar), isGreen), mix(1.28, 1.08, afar), clamp(up / 0.9, 0.0, 1.0));
  #ifdef FLOWER
    if (isHead > 0.5) {
      vec3 f = luck.w < 0.3 ? vec3(0.95, 0.93, 0.86) : luck.w < 0.52 ? vec3(0.98, 0.72, 0.09) : luck.w < 0.74 ? vec3(0.42, 0.2, 0.75) : vec3(0.9, 0.13, 0.08);
      vC = mix(f, uGrass * 1.3, afar * 0.35) * (0.75 + 0.35 * isHead);
    }
  #endif
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`;

const FRAG = /* glsl */ `${FIELD}${LIGHT}
varying vec3 vP;
varying vec3 vC;
varying vec3 vN;
void main() {
  vec4 relief = texture2D(tRelief, onMap(vP.xz));
  float sun = relief.r * shade(vP + vec3(0.0, 0.1, 0.0));
  vec3 n = normalize(vN);
  vec3 eye = normalize(cameraPosition - vP);
  // The low sun comes through the blades.
  float back = pow(max(0.0, dot(-eye, uSun)), 3.0) * 0.55;
  vec3 light = uSunC * (max(0.0, dot(n, uSun)) + back) * sun + skyLight(n) * mix(0.6, 1.0, relief.g);
  float wave = waking(vP.xz);
  gl_FragColor = vec4(vC * light * (1.0 + wave * 0.9), 1.0);
  ${TAIL}
}`;

/** Six thin blades that lean out. */
function tuftGeometry(): BufferGeometry {
  const p: number[] = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + (i % 2) * 0.35;
    const lean = 0.18 + 0.2 * (i % 3);
    const high = 0.95 - 0.14 * (i % 3);
    const w = 0.075;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const r = 0.07;
    p.push(c * r - s * w, 0, s * r + c * w);
    p.push(c * r + s * w, 0, s * r - c * w);
    p.push(c * (r + lean), high, s * (r + lean));
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  return g;
}

/** A stalk, and five petals that lie open to the sky. */
function flowerGeometry(): BufferGeometry {
  const p: number[] = [-0.03, 0, 0, 0.03, 0, 0, 0, 0.85, 0];
  const head: number[] = [0, 0, 0];
  const y = 0.85;
  const R = 0.17;
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const w = 0.5;
    p.push(0, y, 0);
    p.push(Math.cos(a + w) * R, y + 0.07, Math.sin(a + w) * R);
    p.push(Math.cos(a - w) * R, y + 0.07, Math.sin(a - w) * R);
    head.push(0.6, 1, 1);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute("isHead", new BufferAttribute(new Float32Array(head), 1));
  return g;
}

/** How many looks it takes to go round all the tufts. */
const LOOKS = 24;

/**
 * One sort of plant, sown all over the map. Most of them don't show (rock,
 * bare earth, deep water): those aren't handed to the graphics chip at all,
 * which would work out eighteen corners for each and throw them away.
 */
class Sown {
  readonly mesh: Mesh;
  private readonly g = new InstancedBufferGeometry();
  private readonly spot: Float32Array;
  private readonly luck: Float32Array;
  private readonly cell: Int32Array;
  private readonly isUp: Uint8Array;
  private readonly spots: InstancedBufferAttribute;
  private readonly lucks: InstancedBufferAttribute;
  /** Only the first so many are used, on a device that can't keep up. */
  private most: number;
  private look = 0;
  private hasChanged = true;

  constructor(
    from: BufferGeometry,
    m: ShaderMaterial,
    private readonly n: number,
    at: number,
    private readonly isFlower: boolean
  ) {
    for (const name of Object.keys(from.attributes))
      this.g.setAttribute(name, from.getAttribute(name));
    this.spot = new Float32Array(n * 2);
    this.luck = new Float32Array(n * 4);
    this.cell = new Int32Array(n);
    this.isUp = new Uint8Array(n);
    this.most = n;
    // Spread evenly by the golden ratio's cousin, so there are no clumps.
    for (let i = 0; i < n; i += 1) {
      for (const [k, by] of [0.7548776662, 0.5698402909].entries())
        this.spot[i * 2 + k] =
          ((((i + at) * by) % 1) * 2 - 1) * HALF * 0.995 +
          (Math.random() - 0.5) * 0.9;
      for (let k = 0; k < 4; k += 1) this.luck[i * 4 + k] = Math.random();
      this.cell[i] = indexAt(this.spot[i * 2], this.spot[i * 2 + 1]);
    }
    const list = (size: number) => {
      const a = new InstancedBufferAttribute(new Float32Array(n * size), size);
      a.setUsage(DynamicDrawUsage);
      return a;
    };
    this.spots = list(2);
    this.lucks = list(4);
    this.g.setAttribute("spot", this.spots);
    this.g.setAttribute("luck", this.lucks);
    this.mesh = new Mesh(this.g, m);
    this.mesh.frustumCulled = false;
  }

  thin(much: number): void {
    this.most = Math.floor(this.n * much);
    this.hasChanged = true;
  }

  /** \`isAll\`: look at every one of them now. */
  update(f: Field, green: Uint8Array, isWaking: boolean, isAll: boolean): void {
    const { cell, isUp, isFlower, most } = this;
    const from = isAll ? 0 : this.look;
    for (let i = from; i < most; i += isAll ? 1 : LOOKS) {
      const is = canShow(f, green, cell[i], isFlower, isWaking) ? 1 : 0;
      if (is === isUp[i]) continue;
      isUp[i] = is;
      this.hasChanged = true;
    }
    this.look = (this.look + 1) % LOOKS;
    if (this.hasChanged && (isAll || this.look === 0 || isWaking)) this.fill();
  }

  private fill(): void {
    const { spot, luck, isUp, most } = this;
    const spots = this.spots.array;
    const lucks = this.lucks.array;
    let n = 0;
    for (let i = 0; i < most; i += 1) {
      if (isUp[i] === 0) continue;
      spots[n * 2] = spot[i * 2];
      spots[n * 2 + 1] = spot[i * 2 + 1];
      for (let k = 0; k < 4; k += 1) lucks[n * 4 + k] = luck[i * 4 + k];
      n += 1;
    }
    for (const a of [this.spots, this.lucks]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * a.itemSize);
      a.needsUpdate = true;
    }
    this.g.instanceCount = n;
    this.mesh.visible = n > 0;
    this.hasChanged = false;
  }

  dispose(): void {
    this.g.dispose();
  }
}

/**
 * Could anything be seen of a plant in this cell? The shader has the last
 * word; this only says no where it is sure, with room for what may change
 * before the next look. \`green\`: bytes, one in four.
 */
function canShow(
  f: Field,
  green: Uint8Array,
  i: number,
  isFlower: boolean,
  isWaking: boolean
): boolean {
  if (f.water[i] > 1.1 || f.lava[i] > 0.08) return false;
  const kind = f.stuff[i];
  if (isWaking) return kind !== STUFF.rock && kind !== STUFF.stone;
  // The shader reads it smooth: from the cells beside it too.
  const x = i & (N - 1);
  let g = green[i * 4 + 2];
  if (x > 0) g = Math.max(g, green[i * 4 - 2]);
  if (x < N - 1) g = Math.max(g, green[i * 4 + 6]);
  if (i >= N) g = Math.max(g, green[(i - N) * 4 + 2]);
  if (i < N * (N - 1)) g = Math.max(g, green[(i + N) * 4 + 2]);
  if (isFlower) return g > 90;
  return kind === STUFF.grass || g > 20;
}

export class Grass {
  readonly group = new Group();
  private readonly tufts: Sown;
  private readonly flowers: Sown;
  private readonly gone: { dispose(): void }[] = [];
  private isFresh = true;

  constructor(u: Shared) {
    const make = (defines: Record<string, string>) =>
      new ShaderMaterial({
        uniforms: { ...u },
        vertexShader: VERT,
        fragmentShader: FRAG,
        side: DoubleSide,
        defines,
      });
    const a = make({});
    const b = make({ FLOWER: "" });
    this.tufts = new Sown(tuftGeometry(), a, TUFTS, 0.5, false);
    this.flowers = new Sown(flowerGeometry(), b, FLOWERS, 9000.5, true);
    this.group.add(this.tufts.mesh, this.flowers.mesh);
    this.gone.push(this.tufts, this.flowers, a, b);
  }

  /** Another valley, or the land was put back. */
  open(): void {
    this.isFresh = true;
  }

  /** \`isWaking\`: green is running out over the land right now. */
  update(f: Field, green: Uint8Array, isWaking: boolean): void {
    // As it starts, all at once: they jump up as the wave goes by.
    const isAll = this.isFresh || isWaking !== this.wasWaking;
    this.isFresh = false;
    this.wasWaking = isWaking;
    this.tufts.update(f, green, isWaking, isAll);
    this.flowers.update(f, green, isWaking, isAll);
  }
  private wasWaking = false;

  /** Fewer of them on a device that can't keep up. */
  thin(much: number): void {
    this.tufts.thin(much);
  }

  dispose(): void {
    for (const g of this.gone) g.dispose();
  }
}
