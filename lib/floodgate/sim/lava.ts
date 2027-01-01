import { CELL, N } from "../grid";
import { STUFF, type Field } from "../types";
import { lay, wakeSlide, type Under } from "./state";

const PULL = 32;
/** How thick it is: a big number crawls. */
const THICK = 5;
/** It takes this much of a slope to move it at all, so it piles up. */
const STIFF = 0.035;
const STEP = 1 / 60;
/** Units a second that go hard in water, and in air. */
const QUENCH = 2.6;
const CRUST = 0.007;
/** Once it hardly moves it goes over faster: half a minute for a flow. */
const LAZY = 0.06;
const LAZY_CRUST = 0.035;
/** New land comes this far out of the water; then the next lava runs over it
 * and on into the sea, instead of shutting itself in behind a wall. */
const SHORE = 0.15;
/** Thin edges cool fast: the flow keeps a shape instead of a film. */
const THIN = 0.12;
const THIN_CRUST = 0.06;
/** Water boiled away for each unit of rock. */
const BOIL = 0.25;
export const BASALT_HARD = 1;

/** Lava runs like water does, only thick, and turns to rock. */
export class LavaFlow {
  private readonly qx = new Float32Array(N * N + 1);
  private readonly qz = new Float32Array(N * N + N);
  private readonly from = new Int32Array(N).fill(N);
  private readonly to = new Int32Array(N).fill(-1);
  private top = N;
  private bottom = -1;
  /** Where it met water in the last step, and how much went hard there. */
  steamAt = -1;
  steam = 0;
  private turn = 0;

  constructor(
    private readonly field: Field,
    private readonly under: Under
  ) {}

  /** Look for lava everywhere: it may have been changed from outside. */
  scan(): void {
    const { lava } = this.field;
    this.top = N;
    this.bottom = -1;
    for (let z = 0; z < N; z++) {
      let from = N;
      let to = -1;
      for (let x = 0; x < N; x++)
        if (lava[z * N + x] > 0) {
          if (from === N) from = x;
          to = x;
        }
      this.from[z] = from;
      this.to[z] = to;
      if (to >= 0) {
        if (this.top === N) this.top = z;
        this.bottom = z;
      }
    }
  }

  pour(i: number, much: number): void {
    this.field.lava[i] += much;
    const x = i % N;
    const z = (i - x) / N;
    if (x < this.from[z]) this.from[z] = x;
    if (x > this.to[z]) this.to[z] = x;
    if (z < this.top) this.top = z;
    if (z > this.bottom) this.bottom = z;
  }

  step(): void {
    this.steam = 0;
    this.steamAt = -1;
    if (this.bottom < 0) return;
    const { ground, lava } = this.field;
    const { qx, qz } = this;
    const z0 = Math.max(0, this.top - 1);
    const z1 = Math.min(N - 1, this.bottom + 1);
    let x0 = N;
    let x1 = -1;
    for (let z = this.top; z <= this.bottom; z++) {
      if (this.from[z] < x0) x0 = this.from[z];
      if (this.to[z] > x1) x1 = this.to[z];
    }
    x0 = Math.max(0, x0 - 1);
    x1 = Math.min(N - 1, x1 + 1);

    for (let z = z0; z <= z1; z++)
      for (let i = z * N + x0; i <= z * N + x1; i++) {
        const g = ground[i];
        const l = g + lava[i];
        if (i > z * N) {
          const g2 = ground[i - 1];
          qx[i] = flow(qx[i], g2, g2 + lava[i - 1], g, l);
        }
        if (z > 0) {
          const g2 = ground[i - N];
          qz[i] = flow(qz[i], g2, g2 + lava[i - N], g, l);
        }
      }
    const k = STEP / CELL;
    for (let z = z0; z <= z1; z++) {
      // Nothing flows in or out past the edge of what is worked out.
      qx[z * N + x1 + 1] = 0;
      for (let i = z * N + x0; i <= z * N + x1; i++) {
        if (z === z1) qz[i + N] = 0;
        const w = qx[i] < 0 ? -qx[i] : 0;
        const e = qx[i + 1] > 0 ? qx[i + 1] : 0;
        const n = qz[i] < 0 ? -qz[i] : 0;
        const s = qz[i + N] > 0 ? qz[i + N] : 0;
        const out = (w + e + n + s) * k;
        if (out <= lava[i]) continue;
        const part = lava[i] / out;
        if (w > 0) qx[i] *= part;
        if (e > 0) qx[i + 1] *= part;
        if (n > 0) qz[i] *= part;
        if (s > 0) qz[i + N] *= part;
      }
    }
    this.top = N;
    this.bottom = -1;
    for (let z = z0; z <= z1; z++) {
      let from = N;
      let to = -1;
      for (let x = x0; x <= x1; x++) {
        const i = z * N + x;
        let d = lava[i] + (qx[i] - qx[i + 1] + qz[i] - qz[i + N]) * k;
        // It drops off the edge of the block.
        if (d > 0 && (x === 0 || x === N - 1 || z === 0 || z === N - 1))
          d *= 0.97;
        if (d > 0) d = this.harden(i, x, z, d);
        lava[i] = d;
        if (d > 0) {
          if (from === N) from = x;
          to = x;
        }
      }
      this.from[z] = from;
      this.to[z] = to;
      if (to >= 0) {
        if (this.top === N) this.top = z;
        this.bottom = z;
      }
    }
  }

  /** What goes to rock here, in water and in air; gives back what still runs. */
  private harden(i: number, x: number, z: number, deep: number): number {
    const { ground, water, lava, green } = this.field;
    let wet = i;
    if (x > 0 && water[i - 1] > water[wet]) wet = i - 1;
    if (x < N - 1 && water[i + 1] > water[wet]) wet = i + 1;
    if (z > 0 && water[i - N] > water[wet]) wet = i - N;
    if (z < N - 1 && water[i + N] > water[wet]) wet = i + N;
    const runs = Math.abs(this.qx[i]) + Math.abs(this.qz[i]);
    let much =
      (deep < THIN ? THIN_CRUST : runs < LAZY ? LAZY_CRUST : CRUST) * STEP;
    if (
      water[wet] > 0.03 &&
      ground[i] < ground[wet] + lava[wet] + water[wet] + SHORE
    ) {
      much = QUENCH * STEP;
      if (much > deep) much = deep;
      water[wet] = Math.max(0, water[wet] - much * BOIL);
      this.steam += much;
      // Another place each time, so the steam goes up all along the shore.
      if (this.steamAt < 0 || (this.turn = (this.turn * 73 + 41) % 1009) < 200)
        this.steamAt = wet;
    }
    if (much > deep || deep - much < 0.002) much = deep;
    lay(this.field, this.under, i, much, STUFF.basalt, BASALT_HARD);
    green[i] = 0;
    wakeSlide(this.under, i);
    return deep - much;
  }
}

function flow(
  q: number,
  g0: number,
  l0: number,
  g1: number,
  l1: number
): number {
  const high = l0 > l1 ? l0 : l1;
  let deep = high - (g0 > g1 ? g0 : g1);
  if (deep <= 0.01) return 0;
  if (deep > 6) deep = 6;
  let drop = l0 - l1;
  if (drop > STIFF) drop -= STIFF;
  else if (drop < -STIFF) drop += STIFF;
  else drop = 0;
  if (drop > CELL) drop = CELL;
  else if (drop < -CELL) drop = -CELL;
  return (
    (q + (PULL * deep * drop * STEP) / CELL) /
    (1 + (THICK * STEP) / (deep * deep))
  );
}
