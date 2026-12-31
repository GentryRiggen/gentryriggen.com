import { BufferAttribute, BufferGeometry, Color } from "three";
import { rampRise } from "@/lib/tides-out/drive";
import type { Ride } from "@/lib/tides-out/rides";
import type { Ramp } from "@/lib/tides-out/shapes";
import type { Model } from "./models";

/** The tracks and the very big ramps, made along the same lines they drive. */

type V = readonly [x: number, y: number, z: number];

/** Flat-coloured four-cornered bits, one after another. */
class Boards {
  private readonly p: number[] = [];
  private readonly n: number[] = [];
  private readonly c: number[] = [];
  private readonly shine: number[] = [];
  private readonly color = new Color();

  /** Corners round it, either way; `toward`: the side it is seen from;
   *  `shine` 1: bare metal. */
  quad(a: V, b: V, c: V, d: V, hex: number, toward: V, shine = 0): void {
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = d[0] - a[0];
    const vy = d[1] - a[1];
    const vz = d[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const isBack = nx * toward[0] + ny * toward[1] + nz * toward[2] < 0;
    const l = (Math.hypot(nx, ny, nz) || 1) * (isBack ? -1 : 1);
    nx /= l;
    ny /= l;
    nz /= l;
    this.color.set(hex);
    for (const q of isBack ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) {
      this.p.push(q[0], q[1], q[2]);
      this.n.push(nx, ny, nz);
      this.c.push(this.color.r, this.color.g, this.color.b);
      this.shine.push(shine);
    }
  }
  /** A post from `top` down to `foot`, `r` thick. */
  post(
    x: number,
    z: number,
    top: number,
    foot: number,
    r: number,
    hex: number
  ) {
    const N = 7;
    for (let i = 0; i < N; i += 1) {
      const a = (i / N) * Math.PI * 2;
      const b = ((i + 1) / N) * Math.PI * 2;
      const way: V = [Math.cos(a), 0, Math.sin(a)];
      const at = (t: number, y: number, k: number): V => [
        x + Math.cos(t) * k,
        y,
        z + Math.sin(t) * k,
      ];
      this.quad(
        at(b, top, r),
        at(a, top, r),
        at(a, foot, r),
        at(b, foot, r),
        hex,
        way
      );
      // Its foot, in the sand.
      this.quad(
        at(b, foot + 1.6, r * 1.2),
        at(a, foot + 1.6, r * 1.2),
        at(a, foot - 1, r * 2.4),
        at(b, foot - 1, r * 2.4),
        0x8d979d,
        way
      );
    }
  }
  get isEmpty() {
    return this.p.length === 0;
  }
  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    const set = (name: string, list: number[], n = 3) =>
      g.setAttribute(name, new BufferAttribute(new Float32Array(list), n));
    set("position", this.p);
    set("normal", this.n);
    set("color", this.c);
    set("shine", this.shine, 1);
    g.computeBoundingSphere();
    return g;
  }
}

/** Road, its other colour, and the rails. */
const COATS = [
  [0xf2571a, 0xffb52e, 0x12a5a0],
  [0x1583c9, 0xfff3dc, 0xffb52e],
  [0xe23a6e, 0xfff3dc, 0x17a398],
  [0x6b3fa0, 0xffd23a, 0xef4c8b],
  [0x2f9e5b, 0xfff3dc, 0xf2571a],
] as const;
const STEEL = 0xaab4bc;
const DARK = 0x4a4038;
const NIGHT = [0x16203c, 0x2b3a66, 0x0b1020] as const;
const NEON = [0x39f0d8, 0xff4fa8, 0xffd84a] as const;

export function rideModel(
  r: Ride,
  k: number,
  ground: (x: number, z: number) => number
): Model {
  const [road, line, rail] = r.isNight ? NIGHT : COATS[k % COATS.length];
  const out = new Boards();
  const lit = new Boards();
  const { path: p } = r;
  const wide = r.wide / 2;
  const isSlide = r.kind === "slide";
  const wall = isSlide ? 2 : 1.1;
  // Across it: the lanes, then what stands at the side.
  const lanes = [-1, -0.62, -0.12, 0.12, 0.62, 1].map((s) => s * wide);
  const stride = Math.max(1, Math.round(2.6 / p.step));
  const at = (i: number, side: number, up: number): V => {
    const j = i * 3;
    const [ux, uy, uz] = [p.up[j], p.up[j + 1], p.up[j + 2]];
    const [wx, wy, wz] = [p.way[j], p.way[j + 1], p.way[j + 2]];
    // To the right of the way it goes.
    const rx = wy * uz - wz * uy;
    const ry = wz * ux - wx * uz;
    const rz = wx * uy - wy * ux;
    return [
      p.at[j] + rx * side + ux * up,
      p.at[j + 1] + ry * side + uy * up,
      p.at[j + 2] + rz * side + uz * up,
    ];
  };
  let since = 99;
  for (let a = 0, n = 0; a < p.n - 1; a += stride, n += 1) {
    const b = Math.min(p.n - 1, a + stride);
    const dash = Math.floor(n / 2) % 2 === 0;
    const [mx, my, mz] = at(a, 0, 0);
    /** Which way "up" and "right" are, just here. */
    const way = (side: number, up: number): V => {
      const q = at(a, side, up);
      return [q[0] - mx, q[1] - my, q[2] - mz];
    };
    const up = way(0, 1);
    const strip = (
      into: Boards,
      u: number,
      v: number,
      u2: number,
      v2: number,
      color: number,
      toward: V,
      shine = 0
    ) =>
      into.quad(
        at(a, u, v),
        at(b, u, v),
        at(b, u2, v2),
        at(a, u2, v2),
        color,
        toward,
        shine
      );
    for (let i = 0; i < lanes.length - 1; i += 1) {
      const isEdge = i === 0 || i === lanes.length - 2;
      const color = isEdge
        ? n % 2 || r.isNight
          ? line
          : 0xfff3dc
        : i === 2 && dash
          ? line
          : road;
      strip(out, lanes[i], 0.1, lanes[i + 1], 0.1, color, up);
    }
    for (const s of [-1, 1]) {
      const x = s * wide;
      const y = s * (wide + 0.55);
      strip(out, x, 0.1, x, wall, rail, way(-s, 0));
      strip(out, x, wall, y, wall, STEEL, up, 1);
      strip(out, y, wall, y, -0.75, rail, way(s, 0));
      if (!r.isNight) continue;
      const c = NEON[Math.floor(n / 3) % 3];
      const w = s * (wide + 0.61);
      strip(lit, s * (wide - 0.06), wall + 0.05, w, wall + 0.05, c, up);
      strip(lit, w, wall + 0.05, w, wall - 0.4, c, way(s, 0));
    }
    if (r.isNight && dash) strip(lit, -0.35, 0.14, 0.35, 0.14, NEON[0], up);
    // Beneath: boards on two steel beams, with a rib every so often.
    const under = way(0, -1);
    strip(out, wide + 0.55, -0.75, -wide - 0.55, -0.75, DARK, under);
    for (const u of [-0.55, 0.55].map((q) => q * wide)) {
      strip(out, u - 0.45, -1.5, u + 0.45, -1.5, STEEL, under, 1);
      for (const q of [-1, 1])
        strip(out, u + q * 0.45, -0.75, u + q * 0.45, -1.5, rail, way(q, 0));
    }
    if (n % 3 === 0) {
      const w = wide + 0.62;
      out.quad(
        at(a, -w, -1.15),
        at(a, w, -1.15),
        at(a, w, 0.2),
        at(a, -w, 0.2),
        rail,
        [-p.way[a * 3], -p.way[a * 3 + 1], -p.way[a * 3 + 2]]
      );
      const c2 = Math.min(p.n - 1, a + Math.max(1, stride >> 1));
      out.quad(
        at(a, -w, -1.15),
        at(a, w, -1.15),
        at(c2, w, -1.15),
        at(c2, -w, -1.15),
        rail,
        under
      );
    }
    since += stride * p.step;
    const [x, y, z] = at(a, 0, -0.8);
    const foot = ground(x, z);
    if (since < 24 || p.up[a * 3 + 1] < 0.8 || y - foot < 3) continue;
    // Not down through another part of the track.
    let isClear = true;
    for (let i = 0; i < p.n; i += 2)
      if (
        Math.abs(i - a) * p.step > 14 &&
        p.at[i * 3 + 1] < y &&
        Math.hypot(p.at[i * 3] - x, p.at[i * 3 + 2] - z) < wide + 1.5
      )
        isClear = false;
    if (!isClear) continue;
    since = 0;
    out.post(
      x,
      z,
      y,
      foot,
      0.55 + (y - foot) * 0.008,
      r.isNight ? 0x2b3a66 : 0xfff3dc
    );
  }
  return {
    body: out.geometry(),
    glow: lit.isEmpty ? undefined : lit.geometry(),
  };
}

/** A great big ramp, chequered, with an arrow or two up it. */
export function megaModel(
  r: Ramp & { foot: number },
  k: number,
  ground: (x: number, z: number) => number
): Model {
  const [road, line, side] = COATS[(k + 1) % COATS.length];
  const out = new Boards();
  const c = Math.cos(r.yaw);
  const s = Math.sin(r.yaw);
  const base = r.foot + (r.base ?? 0);
  const at = (u: number, w: number, y: number): V => [
    r.x + c * u - s * w,
    y,
    r.z + s * u + c * w,
  ];
  const N = Math.round(r.long / 3.4);
  const ACROSS = 8;
  const half = r.wide / 2;
  for (let i = 0; i < N; i += 1) {
    const a = i / N;
    const b = (i + 1) / N;
    const ua = (a - 0.5) * r.long;
    const ub = (b - 0.5) * r.long;
    const ya = base + rampRise(r.high, a) + 0.08;
    const yb = base + rampRise(r.high, b) + 0.08;
    for (let j = 0; j < ACROSS; j += 1) {
      const w0 = -half + (j / ACROSS) * r.wide;
      const w1 = w0 + r.wide / ACROSS;
      const isEdge = j === 0 || j === ACROSS - 1;
      // Arrowheads, pointing up.
      const v = Math.abs(j - 3.5);
      const isArrow = (i + Math.floor(v)) % 5 === 4 && v < 3;
      out.quad(
        at(ua, w0, ya),
        at(ua, w1, ya),
        at(ub, w1, yb),
        at(ub, w0, yb),
        isEdge ? (i % 2 ? 0xfff3dc : 0xc7271c) : isArrow ? line : road,
        [0, 1, 0]
      );
    }
    for (const q of [-1, 1]) {
      const w = q * half;
      const fa = Math.min(ya, ground(...flat(at(ua, w, 0))) - 1);
      const fb = Math.min(yb, ground(...flat(at(ub, w, 0))) - 1);
      const color = i % 2 ? side : 0xfff3dc;
      out.quad(
        at(ua, w, fa),
        at(ub, w, fb),
        at(ub, w, yb),
        at(ua, w, ya),
        color,
        [-s * q, 0, c * q]
      );
    }
  }
  // The back of it: planks, light and dark.
  const top = base + r.high + 0.08;
  const u = r.long / 2;
  const foot =
    Math.min(...[-half, 0, half].map((w) => ground(...flat(at(u, w, 0))))) - 1;
  const rows = Math.max(2, Math.round((top - foot) / 3));
  for (let i = 0; i < rows; i += 1) {
    const y0 = foot + ((top - foot) * i) / rows;
    const y1 = foot + ((top - foot) * (i + 1)) / rows;
    out.quad(
      at(u, half, y0),
      at(u, -half, y0),
      at(u, -half, y1),
      at(u, half, y1),
      i % 2 ? side : line,
      [c, 0, s]
    );
  }
  return { body: out.geometry() };
}
const flat = (v: V): [number, number] => [v[0], v[2]];
