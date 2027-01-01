import { CELL, N, SIZE, worldOf } from "../grid";
import { STUFF, type Field, type Sea, type Source } from "../types";
import { growRows } from "./growth";
import { LavaFlow } from "./lava";
import {
  lay,
  LOOSE_HARD,
  looseFrom,
  readLayers,
  slideGround,
  underOf,
  wakeAround,
  wakeSlide,
  wearOff,
  type Under,
} from "./state";

export interface WaterEvent {
  readonly kind: "steam" | "wave" | "burst";
  readonly x: number;
  readonly z: number;
  /** 0 to 1. */
  readonly size: number;
}

/*
 * The water is a grid of pipes: `qx` and `qz` are what runs between two cells
 * that lie side by side (depth times speed). Each step the slope of the water
 * pushes them, the ground holds them back, no cell gives more than it has, and
 * then the depths follow. So water is never made or lost.
 */
const STEP = 1 / 60;
const PER_CELL = STEP / CELL;
/** Stronger than on earth: the valley is a model, and this looks right. */
const PULL = 100;
const PUSH = PULL * PER_CELL;
/** Deeper water pushes no harder than this, or the steps would be too big. */
const DEEPEST_PUSH = 3.2;
/** A little evening out, or fast water goes choppy cell by cell. */
const EVEN = 0.04;
/** Half, for the middle of two cells. */
const CARRY_ACROSS = 0.5 * PER_CELL;
/** Units a second. */
const FASTEST = 19;
/** A steeper drop than this pulls no harder: it is a waterfall. */
const STEEPEST = 1.1 * CELL;
/** The ground's drag, for deep water and for a film. */
const ROUGH = 0.0003 * STEP;
const STICKY = 0.018 * STEP;
/** Shallower than this it lies still, and thinner than `SOAKS` it dries. */
const FILM = 0.012;
const SOAKS = 0.05;
const SOAK = 0.02 * STEP;

/* Wear. Ground gives way over a speed, and the harder it is the faster. */
const WEAR = 0.13;
const SAFE_SPEED = 3.2;
const SAFE_HARD = 23;
const SAFEST = 16;
/** How much faster the water must be for each unit it has cut already. */
const ARMOUR = 10;
/* The floods of the years wear whatever was built, beside them and under them,
 * and more the deeper and the faster they run: no wall stands for ever. */
const EATS_FROM = 0.12;
const EATS = 2;
/** Deeper than this against a wall eats no faster. */
const EATS_DEEP = 1.2;
/** Still water eats this much of what water at `EATS_FAST` does. */
const EATS_STILL = 0.6;
const EATS_FAST = 8;
/** Going over the top it cuts a notch, so many times faster. */
const CUTS = 1.5;
/** The hardest wall wears at this part of what soft earth would. */
const EATS_LEAST = 0.3;
/** Most mud a unit of water holds. */
const MUDDIEST = 0.55;
/** Slower than this it lets the mud go. */
const DROPS_AT = 3.4;
const DROP = 0.9;
/** The bottom of a stream is never much deeper than what is beside it. */
const PIT = 0.12;

/* Bursts are looked for in squares of 16 by 16 cells. */
const SQUARE = 16;
const SQUARES = N / SQUARE;
const BURST_AT = 2.2;
const BURST_REST = 9;
const DUG_COUNTS = 0.2;

const WAVE_TIME = 1.3;

/** Units a second that a flood has as it leaves the gate. */
const JET = 14;
/* The great wave. More than this many gates comes through the whole width of
 * the gate as a wall with a level top, or it would heap up in a spike. What
 * finds no room under that top comes a moment later. */
const WALL_FROM = 3;
/** Half as wide as the gate, and how far down the valley it is let in. */
const WALL_WIDE = 5.5;
const WALL_LONG = 8;
/** How high above the river bed it stands, for a small one and a full tank at
 * so many gates; how much lower at its sides. */
const WALL_LEAST = 1.6;
const WALL_MOST = 5;
const WALL_FULL = 18;
const WALL_ROUND = 1;
/** Units a second: how fast it goes, and how fast the wall itself may rise and
 * sink again. */
const WALL_FAST = 14;
const WALL_RISES = 11;
const WALL_SINKS = 2;

interface Pour {
  readonly isLava: boolean;
  readonly cells: Int32Array;
  /** Depth a step at gate 1, for each cell. */
  readonly much: Float32Array;
}

function pourOf(source: Source): Pour {
  const cells: number[] = [];
  const parts: number[] = [];
  let sum = 0;
  const r = Math.max(source.r, CELL);
  for (let z = 0; z < N; z++)
    for (let x = 0; x < N; x++) {
      const d = Math.hypot(worldOf(x) - source.x, worldOf(z) - source.z) / r;
      if (d >= 1) continue;
      cells.push(z * N + x);
      parts.push(1 - d * d);
      sum += 1 - d * d;
    }
  const depth = (source.rate * STEP) / (CELL * CELL * (sum || 1));
  return {
    isLava: source.kind === "lava",
    cells: Int32Array.from(cells),
    much: Float32Array.from(parts, (p) => p * depth),
  };
}

/** Where the great wave is let in, and how high its top may be there. */
interface Wall {
  readonly cells: Int32Array;
  readonly top: Float32Array;
  readonly rate: number;
}

function wallOf(field: Field, source: Source, yaw: number): Wall {
  const [dx, dz] = [Math.sin(yaw), Math.cos(yaw)];
  const cells: number[] = [];
  const top: number[] = [];
  let bed = Infinity;
  for (let z = 0; z < N; z++)
    for (let x = 0; x < N; x++) {
      const [ox, oz] = [worldOf(x) - source.x, worldOf(z) - source.z];
      const along = ox * dx + oz * dz;
      const across = (ox * dz - oz * dx) / WALL_WIDE;
      if (along < -1 || along > WALL_LONG || Math.abs(across) >= 1) continue;
      const i = z * N + x;
      if (Math.hypot(ox, oz) < 2) bed = Math.min(bed, field.ground[i]);
      cells.push(i);
      top.push(-WALL_ROUND * across * across);
    }
  return {
    cells: Int32Array.from(cells),
    top: Float32Array.from(top, (t) => t + bed),
    rate: (source.rate * STEP) / (CELL * CELL),
  };
}

export class Water {
  /** How hard the water runs anywhere, 0 to 1. */
  rush = 0;
  /** What happened in the last step. */
  readonly events: WaterEvent[] = [];

  private readonly under: Under;
  private readonly pours: readonly Pour[];
  private readonly lavaFlow: LavaFlow | null;
  /** Flow into a cell from the west, and from the north. */
  private readonly qx = new Float32Array(N * N + 1);
  private readonly qz = new Float32Array(N * N + N);
  /** The row of `qz` above, as it was before this step. */
  private readonly above = new Float32Array(N);
  private readonly mud = new Float32Array(N * N);
  /** What the water runs over: the ground, and lava where there is some. */
  private readonly floor: Float32Array;
  /** Wet cells in each row, first and last; what is worked out this step; and
   * the wet ones with a cell round them, as they were the step before. */
  private readonly from = new Int32Array(N).fill(0);
  private readonly to = new Int32Array(N).fill(N - 1);
  private readonly left = new Int32Array(N).fill(N);
  private readonly right = new Int32Array(N).fill(-1);
  private readonly left0 = new Int32Array(N).fill(N);
  private readonly right0 = new Int32Array(N).fill(-1);

  private readonly taken = new Float32Array(SQUARES * SQUARES);
  private readonly takenX = new Float32Array(SQUARES * SQUARES);
  private readonly takenZ = new Float32Array(SQUARES * SQUARES);
  private readonly restUntil = new Float32Array(SQUARES * SQUARES);

  private readonly jet: { x: number; z: number } | null = null;
  private readonly walls: readonly Wall[] = [];
  /** How high the wall of water stands now, and what still waits behind it. */
  private wallHigh = 0;
  private waits = 0;
  private turn = 0;
  private time = 0;
  private wakes: number;
  private wave = -1;
  private steamRest = 0;
  private steamSum = 0;

  constructor(
    private readonly field: Field,
    sources: readonly Source[],
    private readonly sea: Sea | null,
    /** Which way the gate sends it, radians: 0 is south. */
    yaw: number | null = null
  ) {
    if (yaw !== null) {
      this.jet = { x: Math.sin(yaw), z: Math.cos(yaw) };
      this.walls = sources
        .filter((s) => s.kind === "water")
        .map((s) => wallOf(field, s, yaw));
    }
    this.under = underOf(field);
    this.wakes = this.under.wakes;
    this.pours = sources.map(pourOf);
    const hasLava = sources.some((s) => s.kind === "lava");
    this.lavaFlow = hasLava ? new LavaFlow(field, this.under) : null;
    this.floor = hasLava ? new Float32Array(N * N) : field.ground;
  }

  /** Ground or water was changed from outside. */
  touched(x: number, z: number, r: number): void {
    this.lavaFlow?.scan();
    const x0 = Math.max(0, Math.floor((x - r + SIZE / 2) / CELL));
    const x1 = Math.min(N - 1, Math.ceil((x + r + SIZE / 2) / CELL));
    const z0 = Math.max(0, Math.floor((z - r + SIZE / 2) / CELL));
    const z1 = Math.min(N - 1, Math.ceil((z + r + SIZE / 2) / CELL));
    for (let cz = z0; cz <= z1; cz++) {
      if (x0 < this.from[cz]) this.from[cz] = x0;
      if (x1 > this.to[cz]) this.to[cz] = x1;
      for (let cx = x0; cx <= x1; cx++) wakeSlide(this.under, cz * N + cx);
    }
  }

  private lookAgain(): void {
    this.from.fill(0);
    this.to.fill(N - 1);
    this.lavaFlow?.scan();
  }

  /** `lava`: it may run at another rate than the water. */
  step(gate: number, t: number, lava = gate): void {
    this.time = t;
    this.events.length = 0;
    if (this.turn === 0) {
      // Saved land is laid after the valley is made.
      readLayers(this.field);
      this.lookAgain();
    }
    if (this.wakes !== this.under.wakes) {
      this.wakes = this.under.wakes;
      this.lookAgain();
    }
    this.pour(gate, lava);
    this.lavaFlow?.step();
    this.steam();
    this.spans();
    if (this.under.kicks.length > 0) this.kick();
    this.push();
    this.limit();
    this.move();
    if (this.sea) this.tide(this.sea);
    this.drain();
    this.wear();
    slideGround(this.field, this.under);
    this.bursts();
    growRows(this.field, this.under, this.sea, this.turn);
    this.turn++;
  }

  private pour(all: number, lava: number): void {
    const gate =
      this.walls.length > 0 && all > WALL_FROM ? WALL_FROM : Math.max(0, all);
    for (const wall of this.walls) this.pourWall(wall, all);
    if (gate <= 0) return;
    const { water } = this.field;
    const { jet, qx, qz } = this;
    // More than a river comes out with a shove, down the valley.
    const shove = jet && gate > 1 ? JET * (1 - 1 / gate) : 0;
    for (const pour of this.pours) {
      const { cells, much } = pour;
      for (let k = 0; k < cells.length; k++) {
        const i = cells[k];
        if (pour.isLava) this.lavaFlow?.pour(i, much[k] * lava);
        else {
          water[i] += much[k] * gate;
          if (jet && shove > 0) {
            qx[i] += much[k] * gate * shove * jet.x;
            qz[i] += much[k] * gate * shove * jet.z;
          }
          const x = i % N;
          const z = (i - x) / N;
          if (x < this.from[z]) this.from[z] = x;
          if (x > this.to[z]) this.to[z] = x;
        }
      }
    }
  }

  private pourWall(wall: Wall, gate: number): void {
    const { cells, top, rate } = wall;
    if (gate <= 0) {
      this.waits = this.wallHigh = 0;
      return;
    }
    const more = gate - WALL_FROM;
    if (more > 0) this.waits += more * rate;
    if (this.waits <= 0) {
      this.wallHigh = 0;
      return;
    }
    const part = Math.min(1, Math.max(0, more) / WALL_FULL);
    const goal = WALL_LEAST + (WALL_MOST - WALL_LEAST) * part;
    this.wallHigh =
      this.wallHigh < goal
        ? Math.min(goal, this.wallHigh + WALL_RISES * STEP)
        : Math.max(goal, this.wallHigh - WALL_SINKS * STEP);
    const { water, ground } = this.field;
    const { jet, qx, qz, wallHigh, from, to } = this;
    let room = 0;
    for (let k = 0; k < cells.length; k++) {
      const i = cells[k];
      const free = top[k] + wallHigh - ground[i] - water[i];
      if (free > 0) room += free;
    }
    if (room <= 0 || !jet) return;
    const share = Math.min(1, this.waits / room);
    this.waits = Math.max(0, this.waits - room);
    for (let k = 0; k < cells.length; k++) {
      const i = cells[k];
      const free = top[k] + wallHigh - ground[i] - water[i];
      if (free <= 0) continue;
      const much = free * share;
      water[i] += much;
      qx[i] += much * WALL_FAST * jet.x;
      qz[i] += much * WALL_FAST * jet.z;
      const x = i % N;
      const z = (i - x) / N;
      if (x < from[z]) from[z] = x;
      if (x > to[z]) to[z] = x;
    }
  }

  private steam(): void {
    const flow = this.lavaFlow;
    if (!flow) return;
    this.steamSum += flow.steam;
    this.steamRest -= STEP;
    if (flow.steamAt < 0 || this.steamRest > 0 || this.steamSum < 0.05) return;
    const x = flow.steamAt % N;
    this.events.push({
      kind: "steam",
      x: worldOf(x),
      z: worldOf((flow.steamAt - x) / N),
      size: Math.min(1, 0.2 + this.steamSum / 6),
    });
    this.steamRest = 0.3;
    this.steamSum = 0;
  }

  /** Which cells to work out: the wet ones, one more all round, and those of
   * the step before, so nothing is left running where it dried. */
  private spans(): void {
    const { from, to, left, right, left0, right0 } = this;
    const isLava = this.lavaFlow !== null;
    const { ground, lava } = this.field;
    const { floor } = this;
    let l0 = N;
    let r0 = -1;
    let l1 = from[0];
    let r1 = to[0];
    for (let z = 0; z < N; z++) {
      const l2 = z < N - 1 ? from[z + 1] : N;
      const r2 = z < N - 1 ? to[z + 1] : -1;
      let l = l0 < l1 ? l0 : l1;
      if (l2 < l) l = l2;
      let r = r0 > r1 ? r0 : r1;
      if (r2 > r) r = r2;
      l = l > 0 ? l - 1 : 0;
      r = r < 0 ? -1 : r < N - 1 ? r + 1 : N - 1;
      if (r < 0) l = N;
      left[z] = l < left0[z] ? l : left0[z];
      right[z] = r > right0[z] ? r : right0[z];
      left0[z] = l;
      right0[z] = r;
      l0 = l1;
      r0 = r1;
      l1 = l2;
      r1 = r2;
      if (isLava)
        for (let i = z * N + l; i <= z * N + r; i++)
          floor[i] = ground[i] + lava[i];
    }
  }

  /** The slope of the water pushes it from cell to cell. */
  private push(): void {
    const { water, vx, vz } = this.field;
    const { qx, qz, floor, left, right, above } = this;
    for (let z = 0; z < N; z++) {
      const l = left[z];
      const r = right[z];
      if (r < 0 && (z === 0 || right[z - 1] < 0)) continue;
      const row = z * N;
      if (r >= 0) {
        const start = row + (l > 0 ? l : 1);
        const end = row + (r < N - 1 ? r + 1 : N - 1);
        let f0 = floor[start - 1];
        let l0 = f0 + water[start - 1];
        let q0 = start - 1 > row ? qx[start - 1] : 0;
        for (let i = start; i <= end; i++) {
          const f1 = floor[i];
          const l1 = f1 + water[i];
          const q = qx[i];
          const deep = (l0 > l1 ? l0 : l1) - (f0 > f1 ? f0 : f1);
          if (deep <= FILM) qx[i] = 0;
          else {
            let drop = l0 - l1;
            if (drop > STEEPEST) drop = STEEPEST;
            else if (drop < -STEEPEST) drop = -STEEPEST;
            // What comes from behind and from beside brings its own speed.
            const q2 = i < end ? qx[i + 1] : 0;
            const by = PER_CELL / deep;
            const across = (vz[i - 1] + vz[i]) * CARRY_ACROSS;
            let mixed = q + (q0 + q2 - q - q) * EVEN;
            if (q0 > 0) mixed += (q0 * by < 0.5 ? q0 * by : 0.5) * (q0 - q);
            if (q2 < 0) mixed += (q2 * by > -0.5 ? -q2 * by : 0.5) * (q2 - q);
            if (across > 0) {
              if (z > 0) mixed += across * (qx[i - N] - q);
            } else if (z < N - 1) mixed -= across * (qx[i + N] - q);
            const size = mixed < 0 ? -mixed : mixed;
            const d2 = deep * deep;
            let next =
              (mixed +
                PUSH * (deep > DEEPEST_PUSH ? DEEPEST_PUSH : deep) * drop) /
              (1 + (PULL * ROUGH * size + STICKY) / d2);
            const most = deep * FASTEST;
            if (next > most) next = most;
            else if (next < -most) next = -most;
            qx[i] = next;
          }
          q0 = q;
          f0 = f1;
          l0 = l1;
        }
      }
      if (z === 0) continue;
      const l2 = left[z - 1] < l && right[z - 1] >= 0 ? left[z - 1] : l;
      const r2 = right[z - 1] > r ? right[z - 1] : r;
      for (let i = row + l2, end = row + r2; i <= end; i++) {
        const f0 = floor[i - N];
        const f1 = floor[i];
        const l0 = f0 + water[i - N];
        const l1 = f1 + water[i];
        const deep = (l0 > l1 ? l0 : l1) - (f0 > f1 ? f0 : f1);
        if (deep <= FILM) {
          above[i - row] = qz[i];
          qz[i] = 0;
          continue;
        }
        let drop = l0 - l1;
        if (drop > STEEPEST) drop = STEEPEST;
        else if (drop < -STEEPEST) drop = -STEEPEST;
        const q = qz[i];
        const q0 = z > 1 ? above[i - row] : 0;
        const q2 = z < N - 1 ? qz[i + N] : 0;
        above[i - row] = q;
        const by = PER_CELL / deep;
        const across = (vx[i - N] + vx[i]) * CARRY_ACROSS;
        let mixed = q + (q0 + q2 - q - q) * EVEN;
        if (q0 > 0) mixed += (q0 * by < 0.5 ? q0 * by : 0.5) * (q0 - q);
        if (q2 < 0) mixed += (q2 * by > -0.5 ? -q2 * by : 0.5) * (q2 - q);
        if (across > 0) {
          if (i > row) mixed += across * (qz[i - 1] - q);
        } else if (i < row + N - 1) mixed -= across * (qz[i + 1] - q);
        const size = mixed < 0 ? -mixed : mixed;
        const d2 = deep * deep;
        let next =
          (mixed + PUSH * (deep > DEEPEST_PUSH ? DEEPEST_PUSH : deep) * drop) /
          (1 + (PULL * ROUGH * size + STICKY) / d2);
        const most = deep * FASTEST;
        if (next > most) next = most;
        else if (next < -most) next = -most;
        qz[i] = next;
      }
    }
  }

  /** No cell gives more than it has. */
  private limit(): void {
    const { water, silt } = this.field;
    const { qx, qz, mud, left, right } = this;
    for (let z = 0; z < N; z++) {
      const row = z * N;
      for (let i = row + left[z], end = row + right[z]; i <= end; i++) {
        const deep = water[i];
        if (deep <= 0) {
          mud[i] = 0;
          if (qx[i] < 0) qx[i] = 0;
          if (qx[i + 1] > 0) qx[i + 1] = 0;
          if (qz[i] < 0) qz[i] = 0;
          if (qz[i + N] > 0) qz[i + N] = 0;
          continue;
        }
        mud[i] = silt[i] / deep;
        const w = qx[i];
        const e = qx[i + 1];
        const n = qz[i];
        const s = qz[i + N];
        const out =
          ((w < 0 ? -w : 0) +
            (e > 0 ? e : 0) +
            (n < 0 ? -n : 0) +
            (s > 0 ? s : 0)) *
          PER_CELL;
        if (out <= deep) continue;
        const part = deep / out;
        if (w < 0) qx[i] = w * part;
        if (e > 0) qx[i + 1] = e * part;
        if (n < 0) qz[i] = n * part;
        if (s > 0) qz[i + N] = s * part;
      }
    }
  }

  /** The depths follow, the mud goes along, and we see how fast it runs. */
  private move(): void {
    const { water, silt, vx, vz } = this.field;
    const { qx, qz, mud, left, right, from, to } = this;
    let power = 0;
    for (let z = 0; z < N; z++) {
      let first = N;
      let last = -1;
      const row = z * N;
      for (let i = row + left[z], end = row + right[z]; i <= end; i++) {
        const w = qx[i];
        const e = qx[i + 1];
        const n = qz[i];
        const s = qz[i + N];
        const was = water[i];
        let deep = was + (w - e + n - s) * PER_CELL;
        if (deep < SOAKS) deep -= SOAK;
        if (!(deep > 0)) {
          if (was > 0 || vx[i] !== 0 || vz[i] !== 0) {
            water[i] = 0;
            vx[i] = 0;
            vz[i] = 0;
          }
          if (silt[i] > 0) this.settle(i, silt[i]);
          continue;
        }
        const own = mud[i];
        if (own > 0 || silt[i] > 0 || w !== 0 || e !== 0 || n !== 0 || s !== 0)
          silt[i] = Math.max(
            0,
            silt[i] +
              (w * (w > 0 ? mud[i - 1] : own) -
                e * (e < 0 ? mud[i + 1] : own) +
                n * (n > 0 ? mud[i - N] : own) -
                s * (s < 0 ? mud[i + N] : own)) *
                PER_CELL
          );
        water[i] = deep;
        const per = 0.5 / (deep > 0.06 ? deep : 0.06);
        let ux = (w + e) * per;
        let uz = (n + s) * per;
        const fast = ux * ux + uz * uz;
        if (fast > FASTEST * FASTEST) {
          const less = FASTEST / Math.sqrt(fast);
          ux *= less;
          uz *= less;
        }
        vx[i] += (ux - vx[i]) * 0.3;
        vz[i] += (uz - vz[i]) * 0.3;
        if (fast > 9) power += deep * fast;
        if (first === N) first = i - row;
        last = i - row;
      }
      from[z] = first;
      to[z] = last;
    }
    power *= CELL * CELL;
    this.rush = power / (power + RUSH_HALF);
  }

  /** Sea edges are held at the tide, and let waves out as well as in. */
  private tide(sea: Sea): void {
    let swell = 0;
    let since = -1;
    if (sea.wave) {
      const { every, height } = sea.wave;
      // The first one comes soon, so nobody waits for the sea.
      const n = Math.floor(this.time / every + 0.6);
      since = (this.time / every + 0.6 - n) * every;
      if (n !== this.wave) {
        if (this.wave !== -1 || since < 0.1) {
          const side = sea.sides[n % sea.sides.length];
          this.events.push({
            kind: "wave",
            x: side === "west" ? -SIZE / 2 : side === "east" ? SIZE / 2 : 0,
            z: side === "north" ? -SIZE / 2 : side === "south" ? SIZE / 2 : 0,
            size: Math.min(1, height / 1.5),
          });
        }
        this.wave = n;
      }
      swell = height;
    }
    for (const side of sea.sides) {
      const isRow = side === "north" || side === "south";
      const start =
        side === "south" ? (N - 1) * N : side === "east" ? N - 1 : 0;
      const by = isRow ? 1 : N;
      for (let k = 0; k < N; k++) {
        let level = sea.level;
        if (swell > 0) {
          // The crest comes in a little bent, not like a ruler.
          const at = since - 0.5 * (1 + Math.sin(k * 0.031 + this.wave * 2.1));
          if (at > 0 && at < WAVE_TIME) {
            const s = Math.sin((at / WAVE_TIME) * Math.PI);
            // Half of it goes out again; it grows as it runs up the shore.
            level += 1.1 * swell * s * s;
          }
          level += swell * 0.08 * Math.sin(this.time * 1.3 + k * 0.05);
        }
        this.edge(start + k * by, k, isRow, level);
      }
    }
  }

  private edge(i: number, k: number, isRow: boolean, level: number): void {
    const { water, silt } = this.field;
    const g = this.floor[i];
    const here = g + water[i];
    const deep = Math.min((here > level ? here : level) - g, DEEPEST_PUSH);
    if (deep <= 0) return;
    const change = Math.sqrt(PULL * deep) * (level - here) * PER_CELL;
    const next = Math.max(0, water[i] + change);
    if (next < water[i]) silt[i] *= next / water[i];
    water[i] = next;
    if (next === 0) return;
    const z = isRow ? (i - k) / N : k;
    const x = i - z * N;
    if (x < this.from[z]) this.from[z] = x;
    if (x > this.to[z]) this.to[z] = x;
  }

  /** Where there is no sea it pours off the edge of the block. */
  private drain(): void {
    const sides = this.sea ? this.sea.sides : NO_SIDES;
    if (sides.indexOf("north") < 0) this.pourOff(0, 1, N, -1, false);
    if (sides.indexOf("south") < 0) this.pourOff((N - 1) * N, 1, 0, 1, false);
    if (sides.indexOf("west") < 0) this.pourOff(0, N, 1, -1, true);
    if (sides.indexOf("east") < 0) this.pourOff(N - 1, N, 0, 1, true);
  }

  /** `face`: from the edge cell to the pipe that comes to it from inside, and
   * `sign`: which way in that pipe is out. */
  private pourOff(
    start: number,
    by: number,
    face: number,
    sign: number,
    isX: boolean
  ): void {
    const { water, silt } = this.field;
    const { isSea } = this.under;
    const q = isX ? this.qx : this.qz;
    for (let k = 0, i = start; k < N; k++, i += by) {
      const deep = water[i];
      // Where the sea goes on past the block it doesn't pour away.
      if (deep <= FILM || isSea[i] === 1) continue;
      const coming = q[i + face] * sign;
      const falls = deep * Math.sqrt(PULL * deep) * 0.8;
      const out = Math.min(
        (coming > falls ? coming : falls) * PER_CELL,
        deep * 0.6
      );
      silt[i] *= 1 - out / deep;
      water[i] = deep - out;
    }
  }

  /** A blast pushes the water away all round. */
  private kick(): void {
    const { water } = this.field;
    const { kicks } = this.under;
    for (let k = 0; k < kicks.length; k += 3) {
      const wide = kicks[k + 2] * 2.2;
      const x0 = Math.max(1, Math.floor((kicks[k] - wide + SIZE / 2) / CELL));
      const x1 = Math.min(
        N - 1,
        Math.ceil((kicks[k] + wide + SIZE / 2) / CELL)
      );
      const z0 = Math.max(
        1,
        Math.floor((kicks[k + 1] - wide + SIZE / 2) / CELL)
      );
      const z1 = Math.min(
        N - 1,
        Math.ceil((kicks[k + 1] + wide + SIZE / 2) / CELL)
      );
      for (let z = z0; z <= z1; z++)
        for (let x = x0; x <= x1; x++) {
          const dx = worldOf(x) - kicks[k];
          const dz = worldOf(z) - kicks[k + 1];
          const d = Math.hypot(dx, dz);
          if (d >= wide || d < CELL) continue;
          const i = z * N + x;
          const push = (Math.min(water[i], 3) * 11 * (1 - d / wide)) / d;
          this.qx[i] += push * dx;
          this.qz[i] += push * dz;
        }
    }
    kicks.length = 0;
  }

  /** Mud comes to rest. */
  private settle(i: number, much: number): void {
    const { stuff, silt } = this.field;
    silt[i] -= much;
    const kind = stuff[i];
    lay(
      this.field,
      this.under,
      i,
      much,
      looseFrom(kind === STUFF.rock ? STUFF.sand : kind),
      LOOSE_HARD
    );
  }

  /** Fast water takes the ground along, slow water lets it fall. Every other
   * row each step. */
  private wear(): void {
    const { field, under, left, right, taken, takenX, takenZ } = this;
    const { ground, water, silt, vx, vz, hard, stuff, green } = field;
    const { firm, nat, worn, dug, fury } = under;
    const dt = STEP * 2;
    const { sea } = this;
    const splash = sea
      ? sea.level + (sea.wave ? sea.wave.height * 1.5 : 0)
      : -Infinity;
    for (let z = this.turn & 1; z < N; z += 2) {
      const row = z * N;
      for (let i = row + left[z], end = row + right[z]; i <= end; i++) {
        const deep = water[i];
        if (deep <= 0) continue;
        if (fury > 0 && deep > EATS_FROM) this.eat(i, i - row, z, dt);
        const v2 = vx[i] * vx[i] + vz[i] * vz[i];
        const load = silt[i];
        if (load > 0 && v2 < DROPS_AT * DROPS_AT) {
          const v = Math.sqrt(v2);
          const much = load * DROP * dt * (1 - v / DROPS_AT);
          if (load < 1e-5) this.settle(i, load);
          else this.settle(i, much);
          continue;
        }
        if (v2 < SAFE_SPEED * SAFE_SPEED || deep < 0.03) continue;
        let h = hard[i];
        if (fury > 0 && ground[i] > nat[i]) h *= fury < 0.8 ? 1 - fury : 0.2;
        if (h >= 1) continue;
        const isLoose = ground[i] > firm[i];
        const safe = SAFE_SPEED + SAFE_HARD * h;
        const over =
          Math.sqrt(v2) -
          (safe < SAFEST ? safe : SAFEST) -
          (isLoose ? 0 : worn[i] * ARMOUR);
        if (over <= 0 || load > deep * MUDDIEST) continue;
        const x = i - row;
        const g = ground[i];
        // Never a pit: only down to a little under the lowest cell beside it.
        let least = g;
        if (x > 0 && ground[i - 1] < least) least = ground[i - 1];
        if (x < N - 1 && ground[i + 1] < least) least = ground[i + 1];
        if (z > 0 && ground[i - N] < least) least = ground[i - N];
        if (z < N - 1 && ground[i + N] < least) least = ground[i + N];
        const room = g - least + PIT;
        const thin = deep < 0.2 ? deep * 5 : 1;
        let much = WEAR * over * (1 - h) * (1 - h) * thin * dt;
        // Waves come for ever: a beach that they took would be gone by noon.
        if (g < splash) much *= 0.2;
        if (much > room) much = room;
        // One layer at a time: what lies under it may be harder.
        if (isLoose && much > g - firm[i]) much = g - firm[i];
        const kind = stuff[i];
        much = wearOff(field, under, i, much);
        if (much === 0) continue;
        silt[i] = load + much;
        green[i] = Math.max(0, green[i] - much * 8);
        wakeSlide(under, i);
        wakeAround(under, x, z);
        // Only what the player built or dug can burst: a river bed that wears
        // by itself is no news.
        if (kind !== STUFF.heap && kind !== STUFF.stone && dug[i] === 0)
          continue;
        const b = ((z / SQUARE) | 0) * SQUARES + ((x / SQUARE) | 0);
        // A bank that was only dug into gives way far more quietly.
        const part =
          much *
          (kind === STUFF.heap ? 1 : kind === STUFF.stone ? 0.5 : DUG_COUNTS);
        taken[b] += part;
        takenX[b] += part * x;
        takenZ[b] += part * z;
      }
    }
  }

  /** A flood of the years wears what was built beside it, from the wet side in,
   * and what it runs over. Clay and stone only wear slower. */
  private eat(i: number, x: number, z: number, dt: number): void {
    const { ground, water, vx, vz } = this.field;
    const { nat, fury } = this.under;
    const deep = water[i] < EATS_DEEP ? water[i] : EATS_DEEP;
    const fast = Math.sqrt(vx[i] * vx[i] + vz[i] * vz[i]) / EATS_FAST;
    const much = fury * EATS * dt * deep * (EATS_STILL + fast);
    if (ground[i] > nat[i]) this.eatAt(i, i, much * CUTS * fast);
    const wall = ground[i] + 0.3;
    if (x > 0 && ground[i - 1] > wall) this.eatAt(i, i - 1, much);
    if (x < N - 1 && ground[i + 1] > wall) this.eatAt(i, i + 1, much);
    if (z > 0 && ground[i - N] > wall) this.eatAt(i, i - N, much);
    if (z < N - 1 && ground[i + N] > wall) this.eatAt(i, i + N, much);
  }

  /** The water in `i` takes some of what was built at `j`. */
  private eatAt(i: number, j: number, much: number): void {
    const { field, under } = this;
    if (field.ground[j] <= under.nat[j] || much <= 0) return;
    const soft = 1 - 1.1 * field.hard[j];
    field.silt[i] += wearOff(
      field,
      under,
      j,
      much * (soft > EATS_LEAST ? soft : EATS_LEAST)
    );
    wakeSlide(under, j);
    const x = j % N;
    wakeAround(under, x, (j - x) / N);
  }

  /** A dam gives way where a lot of it goes at once. */
  private bursts(): void {
    const { taken, takenX, takenZ, restUntil, time } = this;
    const fade = 1 - STEP / 0.4;
    for (let b = 0; b < taken.length; b++) {
      const sum = taken[b];
      if (sum === 0) continue;
      // Cubic units a second, over the last half second or so.
      const rate = (sum * CELL * CELL) / 0.4;
      if (rate > BURST_AT * 0.4 && restUntil[b] > time)
        this.rest(b, BURST_REST * 0.5);
      else if (rate > BURST_AT) {
        const x = Math.round(takenX[b] / sum);
        const z = Math.round(takenZ[b] / sum);
        const held = this.heldBy(x, z);
        if (held > 12) {
          this.events.push({
            kind: "burst",
            x: worldOf(x),
            z: worldOf(z),
            size: Math.min(1, 0.25 + held / 500),
          });
          this.rest(b, BURST_REST);
        }
      }
      taken[b] = sum < 1e-4 ? 0 : sum * fade;
      takenX[b] *= sum < 1e-4 ? 0 : fade;
      takenZ[b] *= sum < 1e-4 ? 0 : fade;
    }
  }

  /** The same breach, and what it does further down, is said only once. */
  private rest(b: number, seconds: number): void {
    const bx = b % SQUARES;
    const bz = (b - bx) / SQUARES;
    const until = this.time + seconds;
    for (let z = Math.max(0, bz - 1); z <= Math.min(SQUARES - 1, bz + 1); z++)
      for (let x = Math.max(0, bx - 1); x <= Math.min(SQUARES - 1, bx + 1); x++)
        if (this.restUntil[z * SQUARES + x] < until)
          this.restUntil[z * SQUARES + x] = until;
  }

  /** The water near a breach that stands higher than its floor. */
  private heldBy(x: number, z: number): number {
    const { ground, water } = this.field;
    const floor = ground[z * N + x] + 0.3;
    let sum = 0;
    for (let cz = Math.max(0, z - 24); cz <= Math.min(N - 1, z + 24); cz++)
      for (let cx = Math.max(0, x - 24); cx <= Math.min(N - 1, x + 24); cx++) {
        const i = cz * N + cx;
        const above = ground[i] + water[i] - floor;
        if (above > 0 && water[i] > 0) sum += Math.min(above, water[i]);
      }
    return sum * CELL * CELL;
  }
}

/** Water power at which `rush` is a half. */
const RUSH_HALF = 90000;
const NO_SIDES: Sea["sides"] = [];
