import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SRGBColorSpace,
  type Material,
} from "three";
import type { Deck } from "@/lib/tides-out/lands";
import { rampRise } from "@/lib/tides-out/drive";
import { noise, smooth, TURN } from "@/lib/tides-out/math";
import type { Ramp } from "@/lib/tides-out/shapes";
import { buildToy } from "../toys";
import { crisp, drum, ball, GOLD } from "../models/kit";
import { fun } from "../toys/bits";
import type { Stock } from "../stock";
import type { LandModel } from "./types";

/** What every land has: slabs, ramps, the chequered flag, the gnomes. */


/** Points and triangles, each with a face of its own, or smooth. */
export function solid(
  points: readonly (readonly [number, number, number])[],
  faces: readonly (readonly [number, number, number])[]
): BufferGeometry {
  const p = new Float32Array(faces.length * 9);
  faces.forEach((f, i) => f.forEach((k, j) => p.set(points[k], i * 9 + j * 3)));
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * A slab to drive on: flat on top (that is the ground, exactly), a rounded
 * lip, and `deep` of ragged underside. `jag` 0 is a neat board.
 */
export function slab(k: Deck, deep: number, jag: number, draw = 0.55) {
  const round: [number, number][] = [];
  const yaw = k.yaw ?? 0;
  if (k.isRound) {
    const n = Math.max(20, Math.min(56, Math.round(k.long * 0.7)));
    for (let i = 0; i < n; i += 1)
      round.push([
        (Math.cos((i / n) * TURN) * k.long) / 2,
        (Math.sin((i / n) * TURN) * k.long) / 2,
      ]);
  } else {
    const [a, b] = [k.long / 2, k.wide / 2];
    const step = jag ? 5 : 1e9;
    const side = (x0: number, z0: number, x1: number, z1: number) => {
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / step));
      for (let i = 0; i < n; i += 1)
        round.push([x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n]);
    };
    side(-a, -b, a, -b);
    side(a, -b, a, b);
    side(a, b, -a, b);
    side(-a, b, -a, -b);
  }
  const n = round.length;
  const points: [number, number, number][] = [];
  const rise = (x: number) => ((k.rise ?? 0) * x) / k.long;
  // In towards the middle as it goes down.
  const rings: [number, number][] = jag
    ? [
        [1, 0],
        [1.012, -0.9],
        [0.96, -deep * 0.3],
        [0.78, -deep * 0.62],
        [draw, -deep],
      ]
    : [
        [1, 0],
        [1.004, -0.4],
        [1, -deep],
      ];
  rings.forEach(([s, y], j) =>
    round.forEach(([x, z]) => {
      const wob = noise(
        (x + k.x) / 6 + j * 3.1,
        (z + k.z) / 6 + j * 1.7 + yaw * 9
      );
      const by = jag && j > 0 ? (wob - 0.45) * jag : 0;
      const l = Math.max(1, Math.hypot(x, z));
      points.push([
        x * s + (x / l) * by,
        y + rise(x) - (jag && j > 1 ? Math.abs(by) * 1.2 : 0),
        z * s + (z / l) * by,
      ]);
    })
  );
  const faces: [number, number, number][] = [];
  const quad = (a: number, b: number, c: number, d: number) =>
    faces.push([a, b, c], [a, c, d]);
  for (let j = 0; j + 1 < rings.length; j += 1)
    for (let i = 0; i < n; i += 1) {
      const e = (i + 1) % n;
      quad(j * n + i, j * n + e, (j + 1) * n + e, (j + 1) * n + i);
    }
  const top = points.push([0, 0, 0]) - 1;
  const low = points.push([0, -deep * (jag ? 1.25 : 1), 0]) - 1;
  const end = (rings.length - 1) * n;
  for (let i = 0; i < n; i += 1) {
    const e = (i + 1) % n;
    faces.push([top, e, i], [low, end + i, end + e]);
  }
  return solid(points, faces);
}

/** A ramp to its own size, with chevrons up it: exactly what is driven on. */
export function ramp(r: Ramp, [a, b]: readonly [number, number]) {
  const N = 14;
  const p: number[] = [];
  const c: number[] = [];
  const A = new Color(a);
  const B = new Color(b);
  const DARK = new Color(a).multiplyScalar(0.6);
  const put = (q: readonly number[][], hue: Color) => {
    for (const k of [0, 1, 2, 0, 2, 3]) {
      p.push(...q[k]);
      c.push(hue.r, hue.g, hue.b);
    }
  };
  const at = (u: number) => [(u - 0.5) * r.long, rampRise(r.high, u) + 0.04];
  const w = r.wide / 2;
  const K = 6;
  for (let i = 0; i < N; i += 1) {
    const [x0, y0] = at(i / N);
    const [x1, y1] = at((i + 1) / N);
    for (let j = 0; j < K; j += 1) {
      const z0 = -w + (j / K) * r.wide;
      const z1 = z0 + r.wide / K;
      const v = Math.floor((i + Math.abs(j - (K - 1) / 2) * 0.9) / 2.4) % 2;
      const isRim = j === 0 || j === K - 1;
      put(
        [
          [x0, y0, z0],
          [x0, y0, z1],
          [x1, y1, z1],
          [x1, y1, z0],
        ],
        isRim ? B : v ? A : B
      );
    }
    for (const s of [-1, 1]) {
      const q = [
        [x0, -2, s * w],
        [x1, -2, s * w],
        [x1, y1, s * w],
        [x0, y0, s * w],
      ];
      put(s > 0 ? q : [q[1], q[0], q[3], q[2]], DARK);
    }
  }
  const [x, y] = at(1);
  put(
    [
      [x, -2, w],
      [x, -2, -w],
      [x, y, -w],
      [x, y, w],
    ],
    DARK
  );
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(c), 3));
  g.computeVertexNormals();
  g.rotateY(-r.yaw);
  return g;
}

/** Many into one. What only some of them have (`shine`, where there is bare
 *  metal) is 0 on the rest. */
export function weld(list: readonly BufferGeometry[]): BufferGeometry {
  const flat = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const n = flat.reduce((s, g) => s + g.getAttribute("position").count, 0);
  const out = new BufferGeometry();
  const sizes = new Map<string, number>();
  for (const g of flat)
    for (const [name, a] of Object.entries(g.attributes))
      sizes.set(name, a.itemSize);
  for (const [name, size] of sizes) {
    const data = new Float32Array(n * size);
    let k = 0;
    for (const g of flat) {
      const a = g.getAttribute(name);
      if (a) data.set(a.array as Float32Array, k * size);
      k += g.getAttribute("position").count;
    }
    out.setAttribute(name, new BufferAttribute(data, size));
  }
  for (const g of flat) g.dispose();
  return out;
}

/** All one colour, whatever it was: gold, or stone. */
export function tinted(g: BufferGeometry, hex: number): BufferGeometry {
  const out = g.clone();
  const n = out.getAttribute("position").count;
  const own = g.getAttribute("color");
  const c = new Color(hex);
  const data = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) {
    // Its folds and corners stay dark.
    const l = own
      ? 0.55 +
        0.45 * smooth(0, 0.5, Math.max(own.getX(i), own.getY(i), own.getZ(i)))
      : 1;
    data.set([c.r * l, c.g * l, c.b * l], i * 3);
  }
  out.setAttribute("color", new BufferAttribute(data, 3));
  return out;
}

/** The toy gnome, on his feet at y = 0. */
export const plainGnome = (): LandModel => {
  const { body } = buildToy.gnome();
  body.computeBoundingBox();
  return { body: body.translate(0, -body.boundingBox!.min.y, 0) };
};

const pole = fun((s) => {
  s.add(drum(0.34, 0.42, 17, 9), 0xf4ead2, [0, 8.5, 0]);
  s.add(ball(12, 8), GOLD, [0, 17.4, 0], 0.95);
  s.add(crisp(drum(1.5, 1.9, 0.8, 14)), 0xd8430c, [0, 0.4, 0]);
});

/** The chequered flag. It waves, wind or no wind. */
export class FlagView {
  readonly root = new Group();
  private readonly cloth: Mesh;
  private readonly m: MeshStandardMaterial;
  private readonly time = { value: 0 };

  constructor(stock: Stock) {
    const p = stock.get("land-pole", pole);
    const staff = new Mesh(p.body, stock.satin);
    staff.castShadow = true;
    const NX = 16;
    const NY = 10;
    const g = new PlaneGeometry(11, 7, NX, NY).toNonIndexed();
    const at = g.getAttribute("position");
    const c = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i += 3) {
      let x = 0;
      let y = 0;
      for (let k = 0; k < 3; k += 1) {
        x += at.getX(i + k) / 3;
        y += at.getY(i + k) / 3;
      }
      const on =
        (Math.floor(((x + 5.5) / 11) * 8) + Math.floor(((y + 3.5) / 7) * 5)) %
        2;
      for (let k = 0; k < 3; k += 1)
        c.set(on ? [0.02, 0.03, 0.04] : [1, 0.98, 0.94], (i + k) * 3);
    }
    g.setAttribute("color", new BufferAttribute(c, 3));
    g.translate(5.8, 13.2, 0);
    this.m = new MeshStandardMaterial({
      vertexColors: true,
      side: DoubleSide,
      roughness: 0.7,
      emissive: 0x333333,
    });
    this.m.onBeforeCompile = (s) => {
      s.uniforms.uTime = this.time;
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uTime;")
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
float flap = clamp(position.x / 11.0, 0.0, 1.0);
transformed.z += sin(position.x * 0.75 - uTime * 7.0 + position.y * 0.25) * 1.25 * flap;
transformed.y += sin(position.x * 0.5 - uTime * 5.0) * 0.5 * flap;`
        );
    };
    this.cloth = new Mesh(g, this.m);
    this.cloth.castShadow = true;
    this.root.add(staff, this.cloth);
  }
  update(t: number): void {
    this.time.value = t;
  }
  dispose(): void {
    this.cloth.geometry.dispose();
    this.m.dispose();
  }
}

/** Light standing up: over the flag, out of a door. */
export function glowMaterial(hex: number, power = 1): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: {
      uColor: { value: new Color(hex) },
      uTime: { value: 0 },
      uPower: { value: power },
    },
    vertexShader: `varying vec2 vU;
void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColor;
uniform float uTime;
uniform float uPower;
varying vec2 vU;
void main() {
  vec2 q = vU - vec2(0.5, 0.42);
  float swirl = 0.5 + 0.5 * sin(length(q) * 26.0 - uTime * 4.0 + atan(q.y, q.x) * 2.0);
  float mid = 1.0 - smoothstep(0.0, 0.62, length(q));
  vec3 c = mix(uColor, vec3(1.0, 0.98, 0.9), clamp(mid * 0.9 + 0.25 * swirl, 0.0, 1.0));
  gl_FragColor = vec4(c, uPower);
  #include <colorspace_fragment>
}`,
  });
}

/** Words on a board: `draw` in a canvas `w` by `h`. */
export function painted(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void
): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

/** The world's place, `vAt`, for a stuff that has no picture coordinates. */
export function withPlace<T extends Material>(
  m: T,
  uniforms: Record<string, { value: unknown }>,
  declare: string,
  color: string
): T {
  // Without this, three takes any two of these for the same stuff.
  m.customProgramCacheKey = () => declare + color;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vAt;\nvarying vec3 vUpw;"
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xyz;\nvUpw = normalize(mat3(modelMatrix) * normal);"
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vAt;\nvarying vec3 vUpw;\n${declare}`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>\n{\n${color}\n}`
      );
  };
  return m;
}
