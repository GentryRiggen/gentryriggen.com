import { CELL, HALF, N } from "../grid";
import { STUFF, type Field, type Sea, type Valley } from "../types";
import { bareOf } from "./bare";

/**
 * What a field remembers besides what everybody may read. The ground is in
 * layers: the valley itself (up to `nat`), hard things laid on it (stone, cold
 * lava, up to `firm`), and loose earth on top (up to `ground`). Taking the top
 * one away shows the next one down.
 */
export interface Under {
  readonly sea: Sea | null;
  /** Where the sea lies when the valley opens. */
  readonly isSea: Uint8Array;
  readonly stuff0: Uint8Array;
  readonly hard0: Float32Array;
  readonly nat: Float32Array;
  readonly firm: Float32Array;
  readonly firmStuff: Uint8Array;
  readonly firmHard: Float32Array;
  /** How much of the valley's own ground went by itself here: a river bed
   * keeps its big stones, so the deeper it has cut the harder it gets. */
  readonly worn: Float32Array;
  /** 1 where the player dug or blasted; more, up to `NEAT` more, the finer the
   * hand: a careful cut has walls that stand. */
  readonly dug: Uint8Array;
  /** 1 where the valley's own ground is rock through and through: a few stones
   * in the grass are none, and a bit of earth in a crag is. */
  readonly solid: Uint8Array;
  /** How hard piled earth is (clay from the town is harder), and how much the
   * floods of the years wear down what was built: 0 as it says on it. */
  heapHard: number;
  fury: number;
  /** The spade came down on a wall, and takes laid stones out again; one that
   * only comes by leaves them standing. Never in a dare. */
  isStoneLoose: boolean;
  /** The layers have been worked out since the land was laid. */
  isRead: boolean;
  /** Water in the soil, 0 to 1. Reaches further than `damp` and feeds `green`. */
  readonly soil: Float32Array;
  /** Cells that may slide, a ring, each in it once. */
  readonly slide: Int32Array;
  readonly isSliding: Uint8Array;
  slideFrom: number;
  slideCount: number;
  /** Blasts the water hasn't felt yet: x, z, r. */
  kicks: number[];
  /** Goes up when water or lava may be where there was none. */
  wakes: number;
}

const unders = new WeakMap<Field, Under>();

const isLoose = (stuff: number): boolean =>
  stuff !== STUFF.rock && stuff !== STUFF.basalt && stuff !== STUFF.stone;

/** Cells to each side that say whether it is rock there. */
const ROUND = 3;

function solidOf(stuff: Uint8Array): Uint8Array {
  const solid = new Uint8Array(N * N);
  // Sums along the rows first, then down the columns.
  const rows = new Uint8Array(N * N);
  for (let z = 0; z < N; z++)
    for (let x = 0; x < N; x++)
      for (let k = Math.max(0, x - ROUND); k <= Math.min(N - 1, x + ROUND); k++)
        if (!isLoose(stuff[z * N + k])) rows[z * N + x]++;
  const most = (2 * ROUND + 1) ** 2;
  for (let z = 0; z < N; z++)
    for (let x = 0; x < N; x++) {
      let sum = 0;
      for (let k = z - ROUND; k <= z + ROUND; k++)
        sum += rows[Math.min(N - 1, Math.max(0, k)) * N + x];
      solid[z * N + x] = sum > most / 2 ? 1 : 0;
    }
  return solid;
}

/** Thinner cold lava than this breaks under the spade. */
const CRUST = 0.4;

/** Is the hard layer here more than a spade can cut? */
export function isSolid(under: Under, i: number): boolean {
  if (under.firm[i] <= under.nat[i]) return under.solid[i] === 1;
  if (under.firmStuff[i] === STUFF.stone) return !under.isStoneLoose;
  return under.firm[i] - under.nat[i] > CRUST;
}

function makeUnder(field: Field, sea: Sea | null): Under {
  const size = N * N;
  return {
    sea,
    isSea: new Uint8Array(size),
    stuff0: field.stuff.slice(),
    hard0: field.hard.slice(),
    nat: field.ground.slice(),
    firm: field.ground.slice(),
    firmStuff: field.stuff.slice(),
    firmHard: field.hard.slice(),
    worn: new Float32Array(size),
    dug: new Uint8Array(size),
    solid: solidOf(field.stuff),
    heapHard: LOOSE_HARD,
    fury: 0,
    isStoneLoose: false,
    isRead: false,
    soil: new Float32Array(size),
    slide: new Int32Array(size),
    isSliding: new Uint8Array(size),
    slideFrom: 0,
    slideCount: 0,
    kicks: [],
    wakes: 0,
  };
}

export function underOf(field: Field): Under {
  let under = unders.get(field);
  if (!under) {
    under = makeUnder(field, null);
    unders.set(field, under);
  }
  return under;
}

/** The sea lies in everything below its level that it can get to. */
function fillSea(field: Field, isSea: Uint8Array, sea: Sea): void {
  const { ground, water } = field;
  isSea.fill(0);
  const todo: number[] = [];
  const visit = (i: number) => {
    if (water[i] > 0 || ground[i] >= sea.level) return;
    water[i] = sea.level - ground[i];
    isSea[i] = 1;
    todo.push(i);
  };
  for (const side of sea.sides)
    for (let k = 0; k < N; k++)
      visit(
        side === "north"
          ? k
          : side === "south"
            ? (N - 1) * N + k
            : side === "west"
              ? k * N
              : k * N + N - 1
      );
  while (todo.length > 0) {
    const i = todo.pop() as number;
    const x = i % N;
    if (x > 0) visit(i - 1);
    if (x < N - 1) visit(i + 1);
    if (i >= N) visit(i - N);
    if (i < N * (N - 1)) visit(i + N);
  }
}

export function createField(shape: Valley["shape"], sea: Sea | null): Field {
  const size = N * N;
  const { ground, bed, hard, stuff } = bareOf(shape);
  const field: Field = {
    ground: ground.slice(),
    first: ground.slice(),
    bed: bed.slice(),
    hard: hard.slice(),
    stuff: stuff.slice(),
    water: new Float32Array(size),
    lava: new Float32Array(size),
    silt: new Float32Array(size),
    vx: new Float32Array(size),
    vz: new Float32Array(size),
    damp: new Float32Array(size),
    green: new Float32Array(size),
  };
  const under = makeUnder(field, sea);
  unders.set(field, under);
  if (sea) fillSea(field, under.isSea, sea);
  return field;
}

export function putBack(field: Field): void {
  const under = underOf(field);
  field.ground.set(field.first);
  field.hard.set(under.hard0);
  field.stuff.set(under.stuff0);
  under.nat.set(field.first);
  under.firm.set(field.first);
  under.firmStuff.set(under.stuff0);
  under.firmHard.set(under.hard0);
  for (const list of [
    field.water,
    field.lava,
    field.silt,
    field.vx,
    field.vz,
    field.damp,
    field.green,
    under.worn,
    under.dug,
    under.soil,
    under.isSliding,
  ])
    list.fill(0);
  under.slideFrom = under.slideCount = 0;
  under.kicks = [];
  under.heapHard = LOOSE_HARD;
  under.fury = 0;
  if (under.sea) fillSea(field, under.isSea, under.sea);
  under.wakes++;
}

/**
 * Land that was written straight into the lists (a saved game): work out the
 * layers from what lies on top.
 */
export function readLayers(field: Field): void {
  const under = underOf(field);
  if (under.isRead) return;
  under.isRead = true;
  const { nat, firm, firmStuff, firmHard, stuff0, hard0, sea } = under;
  const { ground, stuff, hard, bed, first, water } = field;
  if (!ground.some((g, i) => g !== first[i])) return;
  if (sea) {
    water.fill(0);
    fillSea(field, under.isSea, sea);
  }
  for (let i = 0; i < N * N; i++) {
    const g = ground[i];
    const kind = stuff[i];
    if (kind !== stuff0[i] && g < nat[i]) nat[i] = bed[i];
    else if (g < nat[i]) nat[i] = g;
    if (kind !== stuff0[i] && !isLoose(kind)) {
      if (firm[i] === g && firmStuff[i] === kind) continue;
      firm[i] = g;
      firmStuff[i] = kind;
      firmHard[i] = hard[i];
    } else if (firm[i] > g || firmStuff[i] === stuff0[i]) {
      firm[i] = nat[i];
      firmStuff[i] = stuff0[i];
      firmHard[i] = hard0[i];
    }
  }
}

/** Lands a dare on the fresh valley: its lakes stay, the sea finds its level. */
export function layLand(field: Field, lay: (field: Field) => void): void {
  const { water } = field;
  const sea = water.slice();
  lay(field);
  const lakes = water.slice();
  const under = underOf(field);
  under.isRead = false;
  readLayers(field);
  for (let i = 0; i < N * N; i++)
    if (lakes[i] !== sea[i] && lakes[i] > water[i]) water[i] = lakes[i];
  under.wakes++;
}

/** This cell is the valley's own ground again, and now as high as this. */
export function settleAt(field: Field, i: number, high: number): void {
  const under = underOf(field);
  const at = Math.max(field.bed[i], high);
  field.ground[i] = under.nat[i] = under.firm[i] = at;
  field.stuff[i] = under.firmStuff[i] = under.stuff0[i];
  field.hard[i] = under.firmHard[i] = under.hard0[i];
  under.worn[i] = under.dug[i] = 0;
  wakeSlide(under, i);
}

/** And this one is rock, as high as it is. */
export function layRock(field: Field, i: number): void {
  const under = underOf(field);
  field.stuff[i] = under.firmStuff[i] = STUFF.rock;
  field.hard[i] = under.firmHard[i] = ROCK_HARD;
  under.solid[i] = 1;
}
const ROCK_HARD = 0.93;

export function wakeSlide(under: Under, i: number): void {
  if (under.isSliding[i]) return;
  under.isSliding[i] = 1;
  under.slide[(under.slideFrom + under.slideCount++) % (N * N)] = i;
}

/** Take up to `much` off the top; gives back how much it was. */
export function cut(
  field: Field,
  under: Under,
  i: number,
  much: number
): number {
  const { ground, bed, stuff, hard } = field;
  const from = ground[i];
  const to = Math.max(bed[i], from - much);
  if (!(to < from)) return 0;
  ground[i] = to;
  const { nat, firm } = under;
  if (to <= firm[i]) {
    firm[i] = to;
    if (to <= nat[i]) {
      nat[i] = to;
      under.firmStuff[i] = under.stuff0[i];
      under.firmHard[i] = under.hard0[i];
    }
    stuff[i] = under.firmStuff[i];
    hard[i] = under.firmHard[i];
  }
  return from - to;
}

/** No water and no slide takes more than this of the valley's own ground at any
 * one place, or a few great floods would wash the whole valley flat. */
const MOST_WORN = 2;

/** The same when it goes by itself: remembers how much was the valley's own. */
export function wearOff(
  field: Field,
  under: Under,
  i: number,
  much: number
): number {
  const was = under.nat[i];
  const left = MOST_WORN - under.worn[i];
  const most = field.ground[i] - was + (left > 0 ? left : 0);
  if (most <= 0) return 0;
  const took = cut(field, under, i, much < most ? much : most);
  under.worn[i] += was - under.nat[i];
  return took;
}

/** Under this a skin of silt doesn't change what the ground looks like. */
const SKIN = 0.08;

/** Put earth, stone or cold lava on top. */
export function lay(
  field: Field,
  under: Under,
  i: number,
  much: number,
  kind: number,
  hardness: number
): void {
  const { ground, stuff, hard } = field;
  const { firm, firmStuff, firmHard } = under;
  ground[i] += much;
  if (!isLoose(kind)) {
    firm[i] = ground[i];
    firmStuff[i] = kind;
    firmHard[i] = hardness;
  } else if (ground[i] - firm[i] < SKIN && kind !== STUFF.heap) return;
  stuff[i] = kind;
  hard[i] = hardness;
}

/** What earth from here is once it has moved. */
export const looseFrom = (stuff: number): number =>
  stuff === STUFF.sand || stuff === STUFF.red || stuff === STUFF.heap
    ? stuff
    : STUFF.earth;
export const LOOSE_HARD = 0.12;
export const looseHard = (under: Under, stuff: number): number =>
  stuff === STUFF.heap ? under.heapHard : LOOSE_HARD;

const REST = new Float32Array(8);
REST[STUFF.earth] = REST[STUFF.grass] = 0.85;
REST[STUFF.heap] = 0.9;
REST[STUFF.sand] = 0.6;
REST[STUFF.red] = 0.8;
/** The harder the ground, the steeper a wall it holds. */
const HOLDS = 2.6;
/** How much steeper than it was, step for step, before it goes. */
const LEAN = 0.2;
/** Dry sand runs back into a hole, down to this slope, slowly enough to see. */
const SLUMP = 0.36;
const SLUMPS = 0.08;
const MOST_SLIDES = 2500;
/** The finest cut there can be is this much more than 1 in `dug`. */
export const NEAT = 10;
/** Its walls stand this much steeper, for each of those. */
const STANDS = 0.3;

/** Loose ground that stands too steep slides down, a bit each step. */
export function slideGround(field: Field, under: Under): void {
  const { ground, first, stuff, hard, water, green } = field;
  const { slide, isSliding, dug } = under;
  let left = Math.min(under.slideCount, MOST_SLIDES);
  while (left-- > 0) {
    const i = slide[under.slideFrom];
    under.slideFrom = (under.slideFrom + 1) % (N * N);
    under.slideCount--;
    isSliding[i] = 0;
    const kind = stuff[i];
    if (REST[kind] === 0 || hard[i] > 0.85) continue;
    const g = ground[i];
    let rest = REST[kind] * CELL;
    const isWhole = g <= under.firm[i];
    if (isWhole) rest *= 1 + HOLDS * hard[i];
    else if (water[i] > 0.1) rest *= 0.8;
    const x = i % N;
    const z = (i - x) / N;
    // What sticks out falls first, or a bank would wear into a comb.
    const beside =
      ((x > 0 ? ground[i - 1] : g) +
        (x < N - 1 ? ground[i + 1] : g) +
        (z > 0 ? ground[i - N] : g) +
        (z < N - 1 ? ground[i + N] : g)) /
      4;
    if (g > beside) rest -= Math.min(rest * 0.4, (g - beside) * 0.9);
    let most = 0;
    let to = -1;
    let isSlump = false;
    let toX = 0;
    let toZ = 0;
    for (let dz = -1; dz <= 1; dz++) {
      if (z + dz < 0 || z + dz >= N) continue;
      for (let dx = -1; dx <= 1; dx++) {
        if ((dx === 0 && dz === 0) || x + dx < 0 || x + dx >= N) continue;
        const j = i + dz * N + dx;
        let holds = rest * (dx !== 0 && dz !== 0 ? 1.414 : 1);
        // A slope that stood when the valley opened goes on standing.
        if (isWhole && first[i] - first[j] + LEAN > holds)
          holds = first[i] - first[j] + LEAN;
        const steep = g - ground[j];
        const neat = dug[j] > 1 ? 1 + (dug[j] - 1) * STANDS : 1;
        let over = steep - holds * neat;
        let isRunning = false;
        if (over <= 0 && kind === STUFF.sand && dug[j] > 0) {
          const most = SLUMP * neat * CELL;
          over = steep - most * (dx !== 0 && dz !== 0 ? 1.414 : 1);
          isRunning = true;
        }
        if (over > most) {
          isSlump = isRunning;
          most = over;
          to = j;
          toX = dx;
          toZ = dz;
        }
      }
    }
    if (to < 0 || most < 0.004) continue;
    let moved = wearOff(
      field,
      under,
      i,
      Math.min(most * (isSlump ? SLUMPS : 0.35), 0.25)
    );
    if (moved === 0) continue;
    // The rim gives way, and then what stood behind it.
    if (isSlump) dug[i] = 1;
    // What stands higher to its left and right comes along a little.
    for (let side = -1; side <= 1; side += 2) {
      const sx = x - toZ * side;
      const sz = z + toX * side;
      if (sx < 0 || sx >= N || sz < 0 || sz >= N) continue;
      const j = sz * N + sx;
      const higher = ground[j] - ground[i];
      if (higher < 0.03 || REST[stuff[j]] === 0 || hard[j] > 0.85) continue;
      moved += wearOff(field, under, j, Math.min(higher * 0.3, 0.25));
      wakeSlide(under, j);
    }
    const as = looseFrom(kind);
    lay(field, under, to, moved, as, looseHard(under, as));
    if (moved > 0.02) green[i] = green[to] = 0;
    wakeSlide(under, i);
    wakeSlide(under, to);
    wakeAround(under, x, z);
  }
}

/** The cells round this one may slide now. */
export function wakeAround(under: Under, x: number, z: number): void {
  const i = z * N + x;
  if (x > 0) wakeSlide(under, i - 1);
  if (x < N - 1) wakeSlide(under, i + 1);
  if (z > 0) wakeSlide(under, i - N);
  if (z < N - 1) wakeSlide(under, i + N);
}

/** Where `x`, `z` lies between the middles of the cells. */
export function sample(list: Float32Array, x: number, z: number): number {
  const fx = Math.min(N - 1, Math.max(0, (x + HALF) / CELL - 0.5));
  const fz = Math.min(N - 1, Math.max(0, (z + HALF) / CELL - 0.5));
  const cx = Math.min(N - 2, Math.floor(fx));
  const cz = Math.min(N - 2, Math.floor(fz));
  const u = fx - cx;
  const v = fz - cz;
  const i = cz * N + cx;
  return (
    (list[i] * (1 - u) + list[i + 1] * u) * (1 - v) +
    (list[i + N] * (1 - u) + list[i + N + 1] * u) * v
  );
}
