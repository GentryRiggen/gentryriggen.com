import type {
  BoxPart,
  DetailLevel,
  Panel,
  RoundPart,
  Solid,
  V3,
} from "./titanicRecipe";

/**
 * Parts a warship is made of (the Arizona's, the Lexington's island): plated
 * shapes from an outline in plan, splinter-shielded platforms, rows of
 * windows, tapered barrels and spars. Pure data, like the recipes: a
 * `ShapeList` collects them and a recipe hands its lists on (`ShipRecipe`,
 * or `MastRecipe.shapes` for what goes with a mast).
 *
 * An outline is a list of (x, y) corners in order round its edge, either
 * way round (the builder turns them to face out).
 */
export type Outline = [number, number][];

interface Opts {
  lod?: DetailLevel;
}

const at = (o: Outline, z: number): V3[] => o.map(([x, y]) => [x, y, z]);

/** A block with cut corners, its middle at (cx, cy). */
export function octagon(
  cx: number,
  cy: number,
  hx: number,
  hy: number,
  cut: number
): Outline {
  return [
    [cx + hx, cy - hy + cut],
    [cx + hx, cy + hy - cut],
    [cx + hx - cut, cy + hy],
    [cx - hx + cut, cy + hy],
    [cx - hx, cy + hy - cut],
    [cx - hx, cy - hy + cut],
    [cx - hx + cut, cy - hy],
    [cx + hx - cut, cy - hy],
  ];
}

export function oval(
  cx: number,
  cy: number,
  a: number,
  b: number,
  n = 16
): Outline {
  return Array.from({ length: n }, (_, i): [number, number] => {
    const t = ((i + 0.5) / n) * Math.PI * 2;
    return [cx + a * Math.cos(t), cy + b * Math.sin(t)];
  });
}

/** Both sides of a shape from its port half, bow to stern. */
export function mirrored(half: Outline): Outline {
  return [
    ...half,
    ...half
      .filter(([, y]) => y > 0.001)
      .reverse()
      .map(([x, y]): [number, number] => [x, -y]),
  ];
}

/** The outline drawn in by about `t` m toward its middle. */
export function inset(o: Outline, t: number): Outline {
  const cx = o.reduce((a, p) => a + p[0], 0) / o.length;
  const cy = o.reduce((a, p) => a + p[1], 0) / o.length;
  return o.map(([x, y]) => {
    const d = Math.hypot(x - cx, y - cy) || 1;
    const k = Math.max(0, 1 - t / d);
    return [cx + (x - cx) * k, cy + (y - cy) * k];
  });
}

export class ShapeList {
  readonly boxes: BoxPart[] = [];
  readonly solids: Solid[] = [];
  readonly rounds: RoundPart[] = [];
  readonly panels: Panel[] = [];

  box(
    c: V3,
    size: V3,
    color: number,
    o: Opts & { yaw?: number; pitch?: number } = {}
  ): void {
    this.boxes.push({ c, size, color, ...o });
  }

  /** A square bar from `a` to `b`. */
  bar(a: V3, b: V3, w: number, color: number, o: Opts = {}): void {
    const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const flat = Math.hypot(d[0], d[1]);
    this.box(
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      [Math.hypot(flat, d[2]), w, w],
      color,
      { ...o, yaw: Math.atan2(d[1], d[0]), pitch: Math.atan2(d[2], flat) }
    );
  }

  /** A round bar from `a` to `b`, `r1` its far end's radius. */
  rod(
    a: V3,
    b: V3,
    r: number,
    color: number,
    o: Opts & { r1?: number; seg?: number } = {}
  ): void {
    const { r1 = r, ...rest } = o;
    this.rounds.push({ a, b, r0: r, r1, color, ...rest });
  }

  /** Upright plates round `o` from z0 to z1, its top in `top`. */
  slab(
    o: Outline,
    z0: number,
    z1: number,
    color: number,
    opts: Opts & { top?: number } = {}
  ): void {
    this.solids.push({ rings: [at(o, z0), at(o, z1)], color, ...opts });
  }

  /** Sloping plates from one outline up to another (as many corners). */
  taper(
    o0: Outline,
    z0: number,
    o1: Outline,
    z1: number,
    color: number,
    opts: Opts & { top?: number } = {}
  ): void {
    this.solids.push({ rings: [at(o0, z0), at(o1, z1)], color, ...opts });
  }

  /**
   * A platform with a splinter shield round it: its floor (`thick` deep,
   * its top at `z`) and a shield `h` m high you look down into.
   */
  tub(
    o: Outline,
    z: number,
    h: number,
    color: number,
    opts: Opts & { floor?: number; thick?: number; wall?: number } = {}
  ): void {
    const { floor = color, thick = 0.3, wall = 0.12, lod } = opts;
    const inner = inset(o, wall);
    this.solids.push({
      rings: [at(o, z - thick), at(o, z + h), at(inner, z + h), at(inner, z)],
      color,
      top: floor,
      ...(lod && { lod }),
    });
  }

  /**
   * A row of windows on every side of `o` longer than one: each `w` × `h`,
   * their middles at `z`, about `gap` m apart.
   */
  windows(
    o: Outline,
    z: number,
    w: number,
    h: number,
    gap: number,
    color: number,
    opts: Opts & { keep?: (x: number, y: number) => boolean } = {}
  ): void {
    const area = o.reduce((s, [x, y], i) => {
      const [x1, y1] = o[(i + 1) % o.length];
      return s + x * y1 - x1 * y;
    }, 0);
    const turn = area > 0 ? 1 : -1;
    o.forEach(([x0, y0], i) => {
      const [x1, y1] = o[(i + 1) % o.length];
      const len = Math.hypot(x1 - x0, y1 - y0);
      const n = Math.floor((len - 0.15) / (w + gap));
      if (n < 1) return;
      const u = [(x1 - x0) / len, (y1 - y0) / len];
      const out = [turn * u[1], -turn * u[0]];
      for (let k = 0; k < n; k += 1) {
        const d = ((k + 0.5) / n) * len;
        const mx = x0 + u[0] * d + out[0] * 0.03;
        const my = y0 + u[1] * d + out[1] * 0.03;
        if (opts.keep && !opts.keep(mx, my)) continue;
        const p = (s: number, t: number): V3 => [
          mx + (u[0] * s * w) / 2,
          my + (u[1] * s * w) / 2,
          z + (t * h) / 2,
        ];
        this.panels.push({
          pts: [p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)],
          n: [out[0], out[1], 0],
          color,
          ...(opts.lod && { lod: opts.lod }),
        });
      }
    });
  }

  /**
   * An open boat with its canvas cover on, its keel's middle at `p`,
   * lying fore and aft.
   */
  boat(
    p: V3,
    len: number,
    beam: number,
    depth: number,
    hull: number,
    cover: number,
    o: Opts = {}
  ): void {
    const stations = [-0.5, -0.4, -0.15, 0.15, 0.36, 0.5];
    const wide = [0.62, 0.86, 1, 0.98, 0.7, 0.06];
    const lift = [0.18, 0.04, 0, 0, 0.12, 0.5];
    this.solids.push({
      rings: stations.map((u, i): V3[] => {
        const b = (beam / 2) * wide[i];
        const x = p[0] + u * len;
        const keel = p[2] + depth * lift[i];
        const top = p[2] + depth * (1 + 0.5 * Math.abs(u) ** 2);
        const bilge = keel + (top - keel) * 0.35;
        return [
          [x, p[1] + b, top],
          [x, p[1] + b * 0.8, bilge],
          [x, p[1], keel],
          [x, p[1] - b * 0.8, bilge],
          [x, p[1] - b, top],
        ];
      }),
      color: hull,
      ...o,
    });
    const plan = mirrored([
      [p[0] + len * 0.47, 0.05],
      [p[0] + len * 0.34, beam * 0.36],
      [p[0], beam * 0.47],
      [p[0] - len * 0.38, beam * 0.41],
      [p[0] - len * 0.48, beam * 0.3],
    ]).map(([x, y]): [number, number] => [x, y + p[1]]);
    const ridge = inset(plan, beam * 0.4);
    this.taper(plan, p[2] + depth * 1.02, ridge, p[2] + depth * 1.3, cover, o);
  }
}
