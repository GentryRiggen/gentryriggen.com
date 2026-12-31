import type { BufferGeometry } from "three";
import type { CarSpec } from "../cars/kinds";

/**
 * Where things go on a car nobody measured by hand: her body is felt all over
 * once, and a splitter, a skirt or a scoop asks how far out she is just there.
 * So every part sits right on every car, and a new car needs nothing said.
 */
const CELL = 0.25;
const HALF = 9;
const N = (HALF * 2) / CELL;
const TALL = 14;
const NY = TALL / CELL;
const at = (v: number) =>
  Math.max(0, Math.min(N - 1, Math.floor((v + HALF) / CELL)));
const up = (y: number) => Math.max(0, Math.min(NY - 1, Math.floor(y / CELL)));

export class Fit {
  /** The furthest side at (x, y), and the highest and lowest at (x, z). */
  private readonly wide = new Float32Array(N * NY);
  private readonly top = new Float32Array(N * N);
  private readonly low = new Float32Array(N * N).fill(99);
  /** The furthest forward and back at (z, y). */
  private readonly nose = new Float32Array(N * NY).fill(-99);
  private readonly tail = new Float32Array(N * NY).fill(99);
  /** Where her wheels are: outside them, there is no body to bolt to. */
  readonly front: number;
  readonly rear: number;
  readonly frontR: number;
  readonly rearR: number;
  readonly half: number;
  /** The bottom of her, between her wheels; and as high as her bonnet. */
  readonly sill: number;
  readonly waist: number;
  readonly door: number;
  readonly bonnet: { x: number; y: number; tilt: number };
  readonly long: readonly [back: number, front: number];

  constructor(
    readonly spec: CarSpec,
    g: BufferGeometry
  ) {
    this.feel(g);
    const { wheels, seat, nose } = spec;
    const mean = (
      list: readonly (typeof wheels)[number][],
      f: (w: (typeof wheels)[number]) => number,
      or: number
    ) => (list.length ? list.reduce((k, w) => k + f(w), 0) / list.length : or);
    // The axles nearest the ends, whatever is between them.
    const fx = Math.max(...wheels.map((w) => w.x), 2.5);
    const rx = Math.min(...wheels.map((w) => w.x), -2.5);
    this.front = fx;
    this.rear = rx;
    this.frontR = mean(
      wheels.filter((w) => w.x > fx - 0.3),
      (w) => w.r,
      1.3
    );
    this.rearR = mean(
      wheels.filter((w) => w.x < rx + 0.3),
      (w) => w.r,
      1.3
    );
    let back = 99;
    let far = -99;
    for (let z = at(-1.5); z <= at(1.5); z += 1)
      for (let y = 0; y < up(7); y += 1) {
        far = Math.max(far, this.nose[y * N + z]);
        back = Math.min(back, this.tail[y * N + z]);
      }
    this.long = [back, far];
    let low = 99;
    for (let x = rx + this.rearR + 0.2; x < fx - this.frontR; x += CELL)
      for (let z = -2; z <= 2; z += CELL) {
        const y = this.low[at(x) * N + at(z)];
        if (y < 90) low = Math.min(low, y);
      }
    this.sill = low > 90 ? 1.2 : low;
    this.bonnet = this.flattest(seat.at[0], nose[0]);
    this.waist = Math.max(this.sill + 1.4, this.bonnet.y + 0.25);
    this.door = (fx - this.frontR + rx + this.rearR) / 2;
    let wide = 0;
    for (let x = rx; x <= fx; x += CELL)
      wide = Math.max(wide, this.side(x, this.sill, this.waist));
    this.half = Math.max(wide, 1.2);
  }

  /** Every triangle, walked over. */
  private feel(g: BufferGeometry): void {
    const p = g.getAttribute("position");
    const ix = g.index;
    const n = ix ? ix.count : p.count;
    const v = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let t = 0; t < n; t += 3) {
      for (let k = 0; k < 3; k += 1) {
        const i = ix ? ix.getX(t + k) : t + k;
        v[k * 3] = p.getX(i);
        v[k * 3 + 1] = p.getY(i);
        v[k * 3 + 2] = p.getZ(i);
      }
      const long = Math.max(
        Math.hypot(v[3] - v[0], v[4] - v[1], v[5] - v[2]),
        Math.hypot(v[6] - v[0], v[7] - v[1], v[8] - v[2])
      );
      const steps = Math.min(60, Math.ceil(long / (CELL * 0.7)) + 1);
      for (let i = 0; i <= steps; i += 1)
        for (let j = 0; j <= steps - i; j += 1) {
          const a = i / steps;
          const b = j / steps;
          const c = 1 - a - b;
          const x = v[0] * c + v[3] * a + v[6] * b;
          const y = v[1] * c + v[4] * a + v[7] * b;
          const z = v[2] * c + v[5] * a + v[8] * b;
          const xi = at(x);
          const yi = up(y);
          const zi = at(z);
          const s = yi * N + xi;
          if (Math.abs(z) > this.wide[s]) this.wide[s] = Math.abs(z);
          const f = xi * N + zi;
          if (y > this.top[f]) this.top[f] = y;
          if (y < this.low[f]) this.low[f] = y;
          const e = yi * N + zi;
          if (x > this.nose[e]) this.nose[e] = x;
          if (x < this.tail[e]) this.tail[e] = x;
        }
    }
  }

  /** How far out her side is at x, anywhere from y0 to y1 up. */
  side(x: number, y0: number, y1: number): number {
    let out = 0;
    for (let y = up(y0); y <= up(y1); y += 1)
      out = Math.max(out, this.wide[y * N + at(x)]);
    return out;
  }
  /** How far forward (or back, `way` -1) she goes at z. */
  end(way: 1 | -1, z: number, y0: number, y1: number): number {
    let out = -99;
    for (let y = up(y0); y <= up(y1); y += 1) {
      const e = y * N + at(z);
      out = Math.max(out, way > 0 ? this.nose[e] : -this.tail[e]);
    }
    return out * way;
  }
  /** The top of her over (x, z), 0 where there is none of her. */
  over(x: number, z = 0): number {
    return this.top[at(x) * N + at(z)];
  }

  /** The underside of her over (x, z); 99 where there is none. */
  under(x: number, z = 0): number {
    return this.low[at(x) * N + at(z)];
  }

  /** The best bit of her nose to bolt a scoop to: flat, and in the middle. */
  private flattest(from: number, to: number): Fit["bonnet"] {
    let best = { x: (from + to) / 2, y: 0, tilt: 0 };
    let least = Infinity;
    for (let x = from + 1.7; x <= to - 1; x += CELL) {
      const ys = [-0.9, -0.45, 0, 0.45, 0.9].map((o) =>
        Math.max(this.over(x + o, 0.5), this.over(x + o, -0.5))
      );
      const y = Math.max(...ys);
      if (y <= 0) continue;
      const tilt = Math.atan2(ys[4] - ys[0], 1.8);
      const rough = ys.reduce(
        (k, h, i) => k + Math.abs(h - (ys[0] + ((ys[4] - ys[0]) * i) / 4)),
        0
      );
      const bad =
        rough * 2 +
        Math.abs(tilt) * 3 +
        0.25 * Math.abs(x - (from * 0.45 + to * 0.55));
      if (bad < least) {
        least = bad;
        best = {
          x,
          y: (ys[0] + ys[4]) / 2,
          tilt: Math.max(-0.35, Math.min(0.35, tilt)),
        };
      }
    }
    if (least === Infinity) best.y = this.spec.seat.at[1];
    return best;
  }
}
