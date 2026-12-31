import { BufferAttribute, BufferGeometry } from "three";
import { crease, Sculpt, type At, type Tint } from "../../models/kit";
import type { CarModel } from "../kinds";
import { CarSculpt, chip, MAIN, type Corner } from "../road/kit";
import { curve, fill, seam, type Face, type Fill, type Knots } from "./skin";

/**
 * A coachbuilder: real cars are all made the same way, from a few curves
 * along the car (how wide, where the sill, the shoulder and the bonnet are),
 * with round holes for the wheels, and everything else (glass, lamps,
 * grilles, shut lines) laid exactly on the metal afterwards.
 */

export const BLACK = 0x17191c;
export const COAL = 0x24282d;
/** Unlit, so these are the colours themselves. */
export const LIGHT = { tail: 0xb3120d, brake: 0xff3a22, amber: 0xff9416 };

export interface Plan {
  /** Where its front and back corners are, along x. */
  nose: number;
  tail: number;
  axles: readonly [front: number, rear: number];
  /** Round the wheel: how big the hole is, and how high its middle. */
  arch: readonly [r: number, y: number];
  rearArch?: readonly [r: number, y: number];
  /** Along the car: half its width, its bottom edge, its shoulder, and how
   *  high its middle line is (the bonnet and the boot). */
  half: Knots;
  sill: Knots;
  belt: Knots;
  deck: Knots;
  /** Up its side, 0 at the sill and 1 at the shoulder: how far in it goes. */
  side: Knots;
  /** How square the bonnet is across: 2 is round, 6 nearly flat. */
  crown?: number;
  /** Its nose and tail from the side: how far they stick out at a height. */
  prow: Knots;
  stern: Knots;
  /** How rounded they are from above. */
  bow?: readonly [front: number, rear: number];
  /** Wings swelling round the wheels, and how far that reaches. */
  flare?: readonly [front: number, rear: number, reach: number];
  /** Scoops and humps: how much higher, at x and t (0 the middle, 1 the
   *  shoulder). */
  hump?: (x: number, t: number) => number;
  /** More places to bend it at, along x and across. */
  ribs?: readonly number[];
  /** No arches: its wheels stand outside it. */
  isBare?: boolean;
  across?: readonly number[];
}

export interface Cabin {
  /** From the foot of the windscreen over the roof to the foot of the back
   *  window. */
  rail: readonly (readonly [x: number, y: number])[];
  /** Which of those are the top of the screen and of the back window. */
  top: readonly [front: number, rear: number];
  /** Half its width at the shoulder, how much it leans in for each unit up,
   *  and how much more higher up. */
  base: Knots;
  lean: number;
  bend?: number;
  crown: number;
  /** How far the screens bulge out in the middle. */
  bow: readonly [front: number, rear: number];
  /** Side windows, in x and y. */
  windows: readonly (readonly Corner[])[];
  /** The screens, in t (-1 to 1) and u (0 the foot, 1 the top); none if there
   *  is no window. */
  front?: readonly Corner[];
  rear?: readonly Corner[];
  roof?: number;
  pillars?: number;
  lining?: number;
}

const HALF = Math.PI / 180;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};

type Where = "side" | "left" | "right" | "top" | "front" | "rear";

export class Coach {
  readonly s = new CarSculpt();
  /** Headlamps, tail lamps, and what comes on when she slows. */
  readonly head = new Sculpt();
  readonly tail = new Sculpt();
  readonly brake = new Sculpt();
  private readonly glass: BufferGeometry[] = [];
  private readonly half: (x: number) => number;
  private readonly sill: (x: number) => number;
  readonly belt: (x: number) => number;
  private readonly deck: (x: number) => number;
  private readonly inset: (v: number) => number;
  private readonly prow: (y: number) => number;
  private readonly stern: (y: number) => number;
  private base: ((x: number) => number) | null = null;
  private hole: [number, number] = [0, 0];
  private beds: [number, number][] = [];
  private cab: Cabin | null = null;
  private rail!: { x: (s: number) => number; y: (s: number) => number };
  private marks: number[] = [];
  private swell!: { up: (s: number) => number; out: (s: number) => number };

  constructor(readonly plan: Plan) {
    this.half = curve(plan.half);
    this.sill = curve(plan.sill);
    this.belt = curve(plan.belt);
    this.deck = curve(plan.deck);
    this.prow = curve(plan.prow);
    this.stern = curve(plan.stern);
    // Its creases stay creases.
    const { side } = plan;
    this.inset = (v) => {
      const i = Math.max(
        0,
        side.findIndex(([at]) => at >= v)
      );
      if (v >= 1) return side[side.length - 1][1];
      if (i === 0) return side[0][1];
      const [[a, p], [b, q]] = [side[i - 1], side[i]];
      return p + ((q - p) * (v - a)) / (b - a);
    };
  }

  private archAt(x: number): number {
    const { axles, arch, rearArch = arch, isBare } = this.plan;
    let y = 0;
    if (isBare) return y;
    axles.forEach((cx, i) => {
      const [r, cy] = i ? rearArch : arch;
      const d = Math.abs(x - cx);
      if (d < r) y = Math.max(y, cy + Math.sqrt(r * r - d * d));
    });
    return y;
  }

  /** Half its width at a place on its side. */
  wide = (x: number, y: number): number => {
    const { axles, arch, rearArch = arch, flare } = this.plan;
    const low = this.sill(x);
    const v = (y - low) / (this.belt(x) - low);
    let z = this.half(x) - this.inset(clamp(v));
    if (flare)
      axles.forEach((cx, i) => {
        const [r, cy] = i ? rearArch : arch;
        const d = Math.hypot(x - cx, Math.max(0, y - cy)) - r;
        z += flare[i] * (1 - smooth(0, flare[2], d));
      });
    return z;
  };
  /** How high its top is, t from the middle (0) to the shoulder (1). */
  high = (x: number, t: number): number => {
    const { crown = 3, hump } = this.plan;
    const a = Math.min(1, Math.abs(t));
    const low = this.belt(x);
    return (
      low + (this.deck(x) - low) * (1 - a ** crown) + (hump ? hump(x, a) : 0)
    );
  };
  /** The nose and the tail pull what is near them along. */
  private shift(x: number, y: number, t: number): number {
    const { nose, tail, bow = [0, 0] } = this.plan;
    const c = 1 - t * t;
    const f = clamp((x - nose + 1.6) / 1.6) ** 2;
    const r = clamp((tail + 1.6 - x) / 1.6) ** 2;
    return f * (this.prow(y) + bow[0] * c) - r * (this.stern(y) + bow[1] * c);
  }

  /** Along x and up y. */
  private sideFace(z: 1 | -1): Face {
    return {
      out: [0, 0, z],
      on: (x, y) => [x + this.shift(x, y, 1), y, z * this.wide(x, y)],
      ridges: (x) => {
        const [lo, hi] = [this.sill(x), this.belt(x)];
        return this.plan.side.map(([v]) => lo + (hi - lo) * v);
      },
    };
  }
  /** Along x and across z. */
  readonly top: Face = {
    out: [0, 1, 0],
    on: (x, z) => {
      const t = z / this.wide(x, this.belt(x));
      const y = this.high(x, t);
      return [x + this.shift(x, y, t), y, z];
    },
  };
  /** Across z and up y. */
  readonly front: Face = {
    out: [1, 0, 0],
    on: (z, y) => this.end(this.plan.nose, z, y),
  };
  readonly rear: Face = {
    out: [-1, 0, 0],
    on: (z, y) => this.end(this.plan.tail, z, y),
  };
  private end(x: number, z: number, y: number): At {
    const t = z / this.wide(x, Math.min(y, this.belt(x)));
    return [x + this.shift(x, y, Math.min(1, Math.abs(t))), y, z];
  }

  private facesOf(where: Where): Face[] {
    if (where === "side") return [this.sideFace(1), this.sideFace(-1)];
    if (where === "left") return [this.sideFace(-1)];
    if (where === "right") return [this.sideFace(1)];
    return [this[where]];
  }

  /** No lid from x0 to x1: a truck's bed. Before `shell`. */
  open(x0: number, x1: number): this {
    this.beds.push([x0, x1]);
    return this;
  }

  /** The body: sides, top, nose and tail, with holes for wheels and people. */
  shell(paint: number | Tint = MAIN): this {
    const { plan } = this;
    const { nose, tail, axles, arch, rearArch = arch, side } = plan;
    // Round each wheel by angle, elsewhere every so often.
    const fixed = [nose, nose - 0.1, nose - 0.3, nose - 0.65, nose - 1.1];
    fixed.push(tail, tail + 0.1, tail + 0.3, tail + 0.65, tail + 1.1);
    axles.forEach((cx, i) => {
      const [r] = i ? rearArch : arch;
      if (plan.isBare) return;
      for (let k = 0; k <= 14; k += 1)
        fixed.push(cx + r * Math.cos((k / 14) * Math.PI));
      fixed.push(cx + r + 0.004, cx - r - 0.004);
    });
    fixed.push(...(plan.ribs ?? []));
    const holes = this.cab ? [this.hole, ...this.beds] : this.beds;
    fixed.push(...holes.flat());
    const xs = fixed.filter((x) => x >= tail && x <= nose);
    for (let x = tail; x < nose; x += 0.36)
      if (xs.every((o) => Math.abs(o - x) > 0.17)) xs.push(x);
    xs.sort((a, b) => a - b);
    const X = xs.filter((x, i) => i === 0 || x - xs[i - 1] > 0.002);

    const V: number[] = [];
    side.forEach(([v], i) => {
      const was = side[i - 1]?.[0];
      if (was !== undefined && v - was > 0.34) V.push((v + was) / 2);
      V.push(v);
    });
    const across = plan.across ?? [0.97, 0.86, 0.66, 0.44, 0.22];
    const T = [1, ...across, 0];
    const LEDGE = 2;

    const p: number[] = [];
    const ix: number[] = [];
    const put = (at: At) => p.push(...at) / 3 - 1;
    const quad = (a: number, b: number, c: number, d: number, flip: boolean) =>
      flip ? ix.push(a, c, b, a, d, c) : ix.push(a, b, c, a, c, d);
    const rows = (x: number) => {
      const [lo, hi] = [this.sill(x), this.belt(x)];
      const over = this.archAt(x);
      return V.map((v) => Math.min(hi, Math.max(lo + (hi - lo) * v, over)));
    };
    /** Where across it the cabin starts. */
    const tAt = (x: number, k: number) => {
      if (k !== LEDGE || !this.base) return T[k];
      const [a, b] = this.hole;
      if (x < a - 0.01 || x > b + 0.01) return T[k];
      const t = (this.base(x) - 0.1) / this.wide(x, this.belt(x));
      return Math.min(0.96, Math.max(T[k + 1] + 0.02, t));
    };
    for (const z of [1, -1] as const) {
      const face = this.sideFace(z);
      let was: number[] | null = null;
      for (const x of X) {
        const ys = rows(x);
        const edge = face.on(x, ys[0]);
        const now = [
          put([edge[0], edge[1], edge[2] - z * 0.2]),
          ...ys.map((y) => put(face.on(x, y))),
        ];
        if (was)
          for (let j = 0; j + 1 < now.length; j += 1)
            quad(was[j], now[j], now[j + 1], was[j + 1], z < 0);
        was = now;
      }
      let line: number[] | null = null;
      X.forEach((x, i) => {
        const now = T.map((_, k) => {
          const t = tAt(x, k);
          const y = this.high(x, t);
          const w = this.wide(x, this.belt(x));
          return put([x + this.shift(x, y, t), y, z * t * w]);
        });
        const isOpen = holes.some(
          ([a, b]) => X[i - 1] >= a - 0.003 && x <= b + 0.003
        );
        if (line)
          for (let k = 0; k + 1 < T.length; k += 1)
            if (!isOpen || k < LEDGE)
              quad(line[k], now[k], now[k + 1], line[k + 1], z < 0);
        line = now;
      });
      for (const [x, way] of [
        [nose, 1],
        [tail, -1],
      ] as const) {
        const [lo, hi] = [this.sill(x), this.belt(x)];
        let row: number[] | null = null;
        for (const y0 of rows(x)) {
          const now = T.map((t) => {
            const y = lo + ((this.high(x, t) - lo) * (y0 - lo)) / (hi - lo);
            return put([x + this.shift(x, y, t), y, z * t * this.wide(x, y0)]);
          });
          if (row)
            for (let k = 0; k + 1 < T.length; k += 1)
              quad(row[k], now[k], now[k + 1], row[k + 1], z * way > 0);
          row = now;
        }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
    g.setIndex(ix);
    this.s.add(crease(g, 0.5), paint);
    if (!plan.isBare) this.wells();
    return this;
  }

  /** The dark inside of each wheel arch, and the floor. */
  private wells(): void {
    const { axles, arch, rearArch = arch, nose, tail } = this.plan;
    const deep = 1.35;
    const p: number[] = [];
    const ix: number[] = [];
    axles.forEach((cx, i) => {
      const [r, cy] = i ? rearArch : arch;
      for (const z of [1, -1]) {
        const base = p.length / 3;
        const N = 12;
        const low = this.sill(cx) + 0.02;
        const ring: [number, number][] = [[cx + r, low]];
        for (let k = 0; k <= N; k += 1) {
          const a = (k / N) * 180 * HALF;
          ring.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
        }
        ring.push([cx - r, low]);
        for (const [x, y] of ring) {
          const w = this.wide(x, y) - 0.16;
          p.push(x, y, z * w, x, y, z * (this.half(cx) - deep));
        }
        const mid = p.length / 3;
        p.push(cx, cy, z * (this.half(cx) - deep));
        for (let k = 0; k + 1 < ring.length; k += 1) {
          const [a, b, c, d] = [0, 1, 2, 3].map((o) => base + k * 2 + o);
          // Seen from outside, looking in.
          if (z < 0) ix.push(a, b, d, a, d, c, mid, d, b);
          else ix.push(a, d, b, a, c, d, mid, b, d);
        }
      }
    });
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    this.s.add(g, 0x101214);
    // Under the floor: between the wheels, and out to the sills.
    const [f, b] = axles;
    const y = this.sill((f + b) / 2);
    const thin = this.half(f) - deep;
    this.s.add(chip(nose - tail - 0.7, 0.34, thin * 2), BLACK, [
      (nose + tail) / 2,
      y + 0.12,
      0,
    ]);
    const long = f - b - arch[0] - rearArch[0];
    this.s.add(chip(long, 0.24, (this.half((f + b) / 2) - 0.3) * 2), BLACK, [
      (f + b + rearArch[0] - arch[0]) / 2,
      y + 0.13,
      0,
    ]);
    for (const [x0, x1] of [
      [f + arch[0], nose - 0.25],
      [tail + 0.25, b - rearArch[0]],
    ])
      if (x1 - x0 > 0.3) {
        const at = (x0 + x1) / 2;
        this.s.add(
          chip(x1 - x0, 0.2, (this.wide(at, this.sill(at)) - 0.22) * 2),
          BLACK,
          [at, this.sill(at) + 0.12, 0]
        );
      }
  }

  /** Says where the cabin will stand; before `shell`, which leaves a hole. */
  cabin(cab: Cabin, isOpen = true): this {
    this.cab = isOpen ? cab : null;
    const { rail, top, crown, bow } = cab;
    this.base = curve(cab.base);
    const s = [0];
    for (let i = 1; i < rail.length; i += 1)
      s.push(
        s[i - 1] +
          Math.hypot(rail[i][0] - rail[i - 1][0], rail[i][1] - rail[i - 1][1])
      );
    this.marks = s;
    const last = s[s.length - 1];
    this.rail = {
      x: curve(rail.map(([x], i) => [s[i], x])),
      y: curve(rail.map(([, y], i) => [s[i], y])),
    };
    const [x0, y0] = rail[0];
    const [x1, y1] = rail[rail.length - 1];
    const foot = (x: number, y: number) => this.high(x, 0) - 0.05 - y;
    this.swell = {
      up: curve([
        [0, foot(x0 + bow[0], y0)],
        [s[top[0]], crown],
        [s[top[1]], crown],
        [last, foot(x1 - bow[1], y1)],
      ]),
      out: curve([
        [0, bow[0]],
        [s[top[0]], bow[0] * 0.55],
        [s[top[1]], -bow[1] * 0.55],
        [last, -bow[1]],
      ]),
    };
    this.hole = [x1 + 0.12, x0 - 0.12];
    return this;
  }

  private cabWide = (x: number, y: number): number => {
    const { lean, bend = 0 } = this.cab!;
    const up = Math.max(0, y - this.belt(x));
    return this.base!(x) - lean * up - bend * up * up;
  };
  private cabSide(z: 1 | -1): Face {
    return {
      out: [0, 0, z],
      on: (x, y) => [x, y, z * this.cabWide(x, y)],
    };
  }
  /** Across (-1 to 1) and along the rail. */
  readonly over: Face = {
    out: [0, 1, 0],
    on: (t, s) => {
      const c = 1 - Math.abs(t) ** 2.6;
      const [x, y] = [this.rail.x(s), this.rail.y(s)];
      return [
        x + c * this.swell.out(s),
        y + c * this.swell.up(s),
        t * this.cabWide(x, y),
      ];
    },
  };

  /** Pillars, roof, glass. */
  house(): this {
    const cab = this.cab!;
    const { s, marks, rail } = this;
    const {
      windows,
      top,
      roof = MAIN,
      pillars = MAIN,
      lining = COAL,
      front,
      rear,
    } = cab;
    const last = marks[marks.length - 1];
    const line: Corner[] = [];
    const N = 18;
    for (let i = 0; i <= N; i += 1) {
      const at = (last * i) / N;
      line.push([rail.x(at), rail.y(at)]);
    }
    const foot = (x: number): Corner => [
      x,
      Math.min(this.belt(x), this.top.on(x, this.base!(x))[1]) - 0.12,
    ];
    const [a, b] = [line[0][0], line[N][0]];
    const under = Array.from({ length: 6 }, (_, i) =>
      foot(b + ((a - b) * i) / 5)
    );
    const wall = [...line, ...under];
    for (const z of [1, -1] as const) {
      const face = this.cabSide(z);
      s.add(fill(face, wall, { holes: windows, deep: 0.1 }), pillars);
      s.add(
        fill(face, shrunk(wall, 0.12), {
          holes: windows,
          lift: -0.1,
          da: 1.4,
          db: 1.4,
          isBack: true,
        }),
        lining
      );
      for (const w of windows) this.pane(face, w);
    }
    // The screens' drawings, from the foot up, put along the rail.
    const ahead = front?.map(([t, u, r = 0]): Corner => [
      t,
      u * marks[top[0]],
      r,
    ]);
    const back = rear?.map(([t, u, r = 0]): Corner => [
      t,
      last - u * (last - marks[top[1]]),
      r,
    ]);
    const holes = [ahead, back].filter((h) => h !== undefined);
    // A hair wider than the walls: a gutter, and no gap.
    const all: Corner[] = [
      [-1.016, 0],
      [1.016, 0],
      [1.016, last],
      [-1.016, last],
    ];
    const step = { da: 0.26, db: 0.55 };
    s.add(fill(this.over, all, { holes, deep: 0.1, ...step }), roof);
    s.add(
      fill(
        this.over,
        all.map(([t, u]): Corner => [t * 0.88, u]),
        { holes, lift: -0.1, isBack: true, da: 0.45, db: 1.2 }
      ),
      lining
    );
    for (const h of holes) this.pane(this.over, h, step);
    return this;
  }

  private pane(face: Face, hole: readonly Corner[], step: Fill = {}): void {
    this.glass.push(fill(face, hole, { lift: -0.035, ...step }));
    // The black edge every window has.
    const isOver = face === this.over;
    this.s.add(
      fill(face, hole, {
        holes: [shrunk(hole, isOver ? 0.035 : 0.06, isOver ? 0.09 : 0.06)],
        lift: -0.02,
        ...step,
      }),
      BLACK
    );
  }
  /** More glass, wherever. */
  pour(g: BufferGeometry): this {
    this.glass.push(g);
    return this;
  }

  /** Something flat on the metal. */
  panel(
    where: Where | Face,
    corners: readonly Corner[],
    paint: number | Tint,
    look: Fill & { to?: Sculpt; isBoth?: boolean } = {}
  ): this {
    const { to = this.s, isBoth, ...rest } = look;
    const faces = typeof where === "string" ? this.facesOf(where) : [where];
    const drawings = [corners];
    // On the nose and the tail, the same on the other side.
    if (isBoth) {
      const isTop = where === "top";
      drawings.push(
        corners.map(([a, b, r]): Corner => (isTop ? [a, -b, r] : [-a, b, r]))
      );
    }
    for (const face of faces)
      for (const d of drawings)
        to.add(
          fill(face, d, {
            lift: 0.045,
            deep: 0.09,
            da: 0.4,
            db: 0.4,
            ...rest,
          }),
          paint
        );
    return this;
  }
  /** Where two panels meet. */
  line(
    where: Where | Face,
    points: readonly (readonly [number, number])[],
    { wide = 0.05, paint = BLACK as number, isLoop = false, lift = 0.014 } = {}
  ): this {
    const faces = typeof where === "string" ? this.facesOf(where) : [where];
    for (const f of faces)
      this.s.add(seam(f, points, wide, lift, 0.45, isLoop), paint);
    return this;
  }
  /** The same, with its corners rounded, all the way round. */
  shut(where: Where | Face, corners: readonly Corner[], wide = 0.05): this {
    return this.line(
      where,
      corners.flatMap((c, i) => {
        const [x, y, r = 0] = c;
        if (!r) return [[x, y] as const];
        const [b, a] = [
          corners[(i + corners.length - 1) % corners.length],
          corners[(i + 1) % corners.length],
        ];
        const to = (q: Corner, k: number) => {
          const l = Math.hypot(q[0] - x, q[1] - y);
          const m = Math.min(k, l * 0.49) / l;
          return [x + (q[0] - x) * m, y + (q[1] - y) * m] as const;
        };
        const [p, q] = [to(b, r), to(a, r)];
        return [0, 0.33, 0.67, 1].map((t) => {
          const [i0, i1, i2] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
          return [
            i0 * p[0] + i1 * x + i2 * q[0],
            i0 * p[1] + i1 * y + i2 * q[1],
          ] as const;
        });
      }),
      { wide, isLoop: true }
    );
  }
  /** A band round every wheel arch. */
  lips(
    paint: number | Tint,
    wide = 0.24,
    look: Fill = { lift: 0.07, deep: 0.16, da: 0.5 }
  ): this {
    const { axles, arch, rearArch = arch } = this.plan;
    axles.forEach((cx, i) => {
      const [r, cy] = i ? rearArch : arch;
      const N = 9;
      const at = (k: number, q: number): Corner => {
        const a = (k / N) * Math.PI;
        return [cx + Math.cos(a) * q, cy + Math.sin(a) * q];
      };
      const ks = Array.from({ length: N + 1 }, (_, k) => k);
      this.panel(
        "side",
        [
          ...ks.map((k) => at(k, r + wide)),
          ...ks.reverse().map((k) => at(k, r)),
        ],
        paint,
        look
      );
    });
    return this;
  }
  /** Wide arches bolted on over the wheels, standing `out` from the metal. */
  arches(paint: number | Tint, wide: number, out: number): this {
    const { axles, arch, rearArch = arch } = this.plan;
    const N = 12;
    axles.forEach((cx, i) => {
      const [r, cy] = i ? rearArch : arch;
      const ks = Array.from({ length: N + 1 }, (_, k) => (k / N) * Math.PI);
      const at = (a: number, q: number) =>
        [cx + Math.cos(a) * q, cy + Math.sin(a) * q] as const;
      const far = Math.max(...ks.map((a) => this.wide(...at(a, r)))) + out;
      this.both((z) => {
        const p: number[] = [];
        const ix: number[] = [];
        ks.forEach((a, k) => {
          for (const [q, w] of [
            [r, far - out - 0.25],
            [r - 0.02, far],
            [r + wide * 0.45, far],
            [r + wide * 0.62, far - 0.06],
            [r + wide, this.wide(...at(a, r + wide)) - 0.06],
          ])
            p.push(...at(a, q), z * w);
          if (k)
            for (let j = 0; j < 4; j += 1) {
              const [b, c] = [(k - 1) * 5 + j, k * 5 + j];
              if (z > 0) ix.push(b, b + 1, c + 1, b, c + 1, c);
              else ix.push(b, c + 1, b + 1, b, c, c + 1);
            }
        });
        // Their two feet.
        for (const [from, way] of [
          [0, 1],
          [N * 5, -1],
        ])
          for (let j = 1; j < 4; j += 1)
            if (way * z > 0) ix.push(from, from + j + 1, from + j);
            else ix.push(from, from + j, from + j + 1);
        const g = new BufferGeometry();
        g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
        g.setIndex(ix);
        this.s.add(crease(g, 0.5), paint);
        for (const a of [0.5, 1.21, 1.93, 2.64]) {
          const [x, y] = at(a, r + wide * 0.24);
          this.s.add(chip(0.09, 0.09, 0.06), 0xaab4ba, [
            x,
            y,
            z * (far + 0.02),
          ]);
        }
      });
    });
    return this;
  }
  /** Both sides at once, for anything that is not flat. */
  both(build: (z: 1 | -1) => void): this {
    build(1);
    build(-1);
    return this;
  }

  done(): CarModel {
    const lit = (s: Sculpt) => (s.triangles > 0 ? s.bare() : undefined);
    return {
      body: this.s.car(),
      glow: lit(this.tail),
      lamps: lit(this.head),
      brakes: lit(this.brake),
      glass: this.glass.length > 0 ? merged(this.glass) : undefined,
    };
  }
}

/** A rectangle round a middle, `w` along and `h` up, its corners rounded. */
export const oblong = (
  a: number,
  b: number,
  w: number,
  h: number,
  r = 0.06
): Corner[] => [
  [a - w / 2, b - h / 2, r],
  [a + w / 2, b - h / 2, r],
  [a + w / 2, b + h / 2, r],
  [a - w / 2, b + h / 2, r],
];

/** A drawing a bit smaller all round: `a` along, `b` up. */
export function shrunk(corners: readonly Corner[], a: number, b = a): Corner[] {
  const n = corners.length;
  let area = 0;
  corners.forEach(([x, y], i) => {
    const [u, v] = corners[(i + 1) % n];
    area += (x / a) * (v / b) - (u / a) * (y / b);
  });
  const way = area > 0 ? 1 : -1;
  // Worked out in steps of a and b, where in is 1 everywhere.
  return corners.map(([x, y, r = 0], i): Corner => {
    const [px, py] = corners[(i + n - 1) % n];
    const [qx, qy] = corners[(i + 1) % n];
    const d1 = [(x - px) / a, (y - py) / b];
    const d2 = [(qx - x) / a, (qy - y) / b];
    const [l1, l2] = [Math.hypot(...d1) || 1, Math.hypot(...d2) || 1];
    const n1 = [(-d1[1] / l1) * way, (d1[0] / l1) * way];
    const n2 = [(-d2[1] / l2) * way, (d2[0] / l2) * way];
    const k = 1 / Math.max(0.3, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [
      x + (n1[0] + n2[0]) * k * a,
      y + (n1[1] + n2[1]) * k * b,
      Math.max(0, r - Math.min(a, b)),
    ];
  });
}

/** Many panes as one: place and normal only. */
function merged(all: BufferGeometry[]): BufferGeometry {
  const p: number[] = [];
  const n: number[] = [];
  const ix: number[] = [];
  for (const g of all) {
    const from = p.length / 3;
    for (const x of g.getAttribute("position").array) p.push(x);
    for (const x of g.getAttribute("normal").array) n.push(x);
    for (const i of g.index!.array) ix.push(i + from);
    g.dispose();
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(n), 3));
  g.setIndex(ix);
  return g;
}
