import { CELL, HALF, indexAt, N, worldOf } from "../grid";
import { STUFF, type Field } from "../types";
import {
  cut,
  isSolid,
  lay,
  LOOSE_HARD,
  looseFrom,
  NEAT,
  underOf,
  wakeSlide,
  type Under,
} from "./state";

/** Units a second in the middle of the finger. */
const DIG = 7.5;
const PILE = 8.5;
const STONE = 7;
const STONE_HARD = 0.95;
/** Nobody builds a tower to the sky. */
const TALLEST = 13;
const AREA = CELL * CELL;

const low = (world: number, r: number): number =>
  Math.max(0, Math.ceil((world - r + HALF) / CELL - 0.5));
const high = (world: number, r: number): number =>
  Math.min(N - 1, Math.floor((world + r + HALF) / CELL - 0.5));

/** 1 in the middle, still 1 at `flat`, softly down to 0 at the rim. */
function soft(d: number, flat: number): number {
  if (d <= flat) return 1;
  const k = (1 - d) / (1 - flat);
  return k <= 0 ? 0 : k * k * (3 - 2 * k);
}

/** A spade leaves this much of a mark on rock, once, and that is all. */
const SCRATCH = 0.1;

/** What a spade takes off the top here; rock gives it a scratch. */
function spade(
  field: Field,
  under: Under,
  i: number,
  much: number,
  neat: number
): number {
  const { ground, first, hard } = field;
  if (!isSolid(under, i)) {
    // Stones are hard to wear down and easy to pick up.
    const isLaid =
      under.firmStuff[i] === STUFF.stone && under.firm[i] > under.nat[i];
    const gives = isLaid ? 1 : 1 - 0.6 * hard[i];
    const took = cut(field, under, i, much * gives);
    if (took > 0) under.dug[i] = neat;
    return took;
  }
  const { firm, nat } = under;
  const loose = ground[i] - firm[i];
  if (loose > 0) return cut(field, under, i, Math.min(much, loose));
  // The mark is no earth in the bucket, and nothing to take back.
  if (firm[i] <= nat[i] && firm[i] > first[i] - SCRATCH)
    cut(field, under, i, Math.min(much, SCRATCH / 2));
  return 0;
}

/** How neatly a hand of this size cuts, for `dug`. */
const neatOf = (size: number): number => 1 + Math.round((1 - size) * NEAT);

/** Rock that a spade does nothing to: only a blast gets through. */
export function isTooHard(field: Field, x: number, z: number): boolean {
  const under = underOf(field);
  const i = indexAt(x, z);
  return isSolid(under, i) && field.ground[i] - under.firm[i] < 0.3;
}

export function brush(
  field: Field,
  tool: "dig" | "pile" | "stone",
  x: number,
  z: number,
  r: number,
  dt: number,
  size = 1
): number {
  const under = underOf(field);
  const neat = neatOf(size);
  const { ground, first, green, damp } = field;
  const x0 = low(x, r);
  const x1 = high(x, r);
  const z0 = low(z, r);
  const z1 = high(z, r);
  const isDig = tool === "dig";
  const flat = isDig ? 0.45 : tool === "stone" ? 0.6 : 0.25;
  // The height under the finger, so a trench gets a level floor and a dam a
  // level top, however rough the stroke.
  let sum = 0;
  let weight = 0;
  for (let cz = z0; cz <= z1; cz++)
    for (let cx = x0; cx <= x1; cx++) {
      const s = soft(Math.hypot(worldOf(cx) - x, worldOf(cz) - z) / r, flat);
      sum += ground[cz * N + cx] * s;
      weight += s;
    }
  if (weight === 0) return 0;
  const mean = sum / weight;
  const speed = (isDig ? DIG : tool === "stone" ? STONE : PILE) * dt;
  let moved = 0;
  for (let cz = z0; cz <= z1; cz++)
    for (let cx = x0; cx <= x1; cx++) {
      const s = soft(Math.hypot(worldOf(cx) - x, worldOf(cz) - z) / r, flat);
      if (s === 0) continue;
      const i = cz * N + cx;
      const off = ground[i] - mean;
      const even = 1 + (isDig ? off : -off) * (tool === "pile" ? 0.5 : 0.8);
      let much = speed * s * Math.min(2, Math.max(0.1, even));
      if (isDig) {
        much = spade(field, under, i, much, neat);
      } else {
        much = Math.min(much, first[i] + TALLEST - ground[i]);
        if (much <= 0) continue;
        if (tool === "stone")
          lay(field, under, i, much, STUFF.stone, STONE_HARD);
        else lay(field, under, i, much, STUFF.heap, under.heapHard);
        damp[i] *= 0.9;
      }
      if (much === 0) continue;
      moved += much * AREA;
      green[i] = Math.max(0, green[i] - much * 12);
      wakeSlide(under, i);
    }
  wakeRim(under, x0 - 1, x1 + 1, z0 - 1, z1 + 1);
  return moved;
}

/** The usual height round `x`, `z` in a list of heights. */
export function surfaceOf(
  heights: Float32Array,
  x: number,
  z: number,
  r: number
): number {
  let sum = 0;
  let n = 0;
  for (let cz = low(z, r); cz <= high(z, r); cz++)
    for (let cx = low(x, r); cx <= high(x, r); cx++) {
      if (Math.hypot(worldOf(cx) - x, worldOf(cz) - z) > r) continue;
      sum += heights[cz * N + cx];
      n++;
    }
  return n ? sum / n : 0;
}

/**
 * One place along a stroke, at once: the ground is dug down to `level`, or
 * built up to it, with soft sides. However fast the finger, it leaves a whole
 * trench or a whole wall. Gives back the cubic units moved.
 */
export function shapeTo(
  field: Field,
  tool: "dig" | "pile" | "stone",
  x: number,
  z: number,
  r: number,
  level: number,
  size = 1
): number {
  const under = underOf(field);
  const neat = neatOf(size);
  const { ground, first, green, damp } = field;
  const [x0, x1, z0, z1] = [low(x, r), high(x, r), low(z, r), high(z, r)];
  const isDig = tool === "dig";
  let moved = 0;
  for (let cz = z0; cz <= z1; cz++)
    for (let cx = x0; cx <= x1; cx++) {
      const i = cz * N + cx;
      const s = soft(
        Math.hypot(worldOf(cx) - x, worldOf(cz) - z) / r,
        isDig ? 0.5 : 0.4
      );
      let much = (isDig ? ground[i] - level : level - ground[i]) * s;
      if (much <= 0) continue;
      if (isDig) {
        much = spade(field, under, i, much, neat);
      } else {
        much = Math.min(much, first[i] + TALLEST - ground[i]);
        if (much <= 0) continue;
        if (tool === "stone")
          lay(field, under, i, much, STUFF.stone, STONE_HARD);
        else lay(field, under, i, much, STUFF.heap, under.heapHard);
        damp[i] *= 0.9;
      }
      if (much === 0) continue;
      moved += much * AREA;
      green[i] = Math.max(0, green[i] - much * 12);
      wakeSlide(under, i);
    }
  wakeRim(under, x0 - 1, x1 + 1, z0 - 1, z1 + 1);
  return moved;
}

/** Ground beside a new hole may slide into it. */
function wakeRim(
  under: Under,
  x0: number,
  x1: number,
  z0: number,
  z1: number
): void {
  for (let z = Math.max(0, z0); z <= Math.min(N - 1, z1); z++)
    for (let x = Math.max(0, x0); x <= Math.min(N - 1, x1); x++)
      wakeSlide(under, z * N + x);
}

/** How far out thrown earth and water land, in blast widths. */
const THROW = 1.8;
/** How much of its bowl a blast clears: nearly all, in rock as in earth. */
const GIVES = 0.9;

export function blast(field: Field, x: number, z: number, r: number): void {
  const under = underOf(field);
  const { ground, stuff, water, lava, silt, green } = field;
  const wide = r * THROW;
  const x0 = low(x, wide);
  const x1 = high(x, wide);
  const z0 = low(z, wide);
  const z1 = high(z, wide);
  // Out of the hole. It is as deep below the middle as the blast is strong, so
  // a dam is cut right down and not only dented.
  const middle = ground[indexAt(x, z)];
  let earth = 0;
  let wet = 0;
  let mud = 0;
  let ring = 0;
  let kind: number = STUFF.earth;
  const land = (d: number) => {
    const k = (d - 0.85) / (THROW - 0.85);
    return k <= 0 || k >= 1 ? 0 : Math.sqrt(k) * (1 - k) * (1 - k);
  };
  for (let cz = z0; cz <= z1; cz++)
    for (let cx = x0; cx <= x1; cx++) {
      const i = cz * N + cx;
      const d = Math.hypot(worldOf(cx) - x, worldOf(cz) - z) / r;
      ring += land(d);
      if (d >= 1) continue;
      const bowl = middle - 0.75 * r * (1 - d * d);
      const give = stuff[i] === STUFF.stone ? 0.85 : GIVES;
      const was = stuff[i];
      const took = cut(field, under, i, Math.max(0, ground[i] - bowl) * give);
      if (took > 0.1) kind = looseFrom(was);
      if (took > 0) under.dug[i] = 1;
      earth += took;
      const out = 0.85 * (1 - d * d);
      wet += water[i] * out;
      mud += silt[i] * out;
      water[i] -= water[i] * out;
      silt[i] -= silt[i] * out;
      green[i] = 0;
    }
  if (ring === 0) return;
  for (let cz = z0; cz <= z1; cz++)
    for (let cx = x0; cx <= x1; cx++) {
      const i = cz * N + cx;
      const k = land(Math.hypot(worldOf(cx) - x, worldOf(cz) - z) / r) / ring;
      if (k === 0) continue;
      water[i] += wet * k;
      silt[i] += mud * k;
      // Some of the earth is dust in the wind, or the rim would dam the hole.
      const much = earth * k * 0.35;
      if (much > 0.01 && lava[i] < 0.05) {
        lay(field, under, i, much, kind, LOOSE_HARD);
        green[i] = Math.max(0, green[i] - much * 4);
      }
    }
  wakeRim(under, x0, x1, z0, z1);
  under.kicks.push(x, z, r);
  under.wakes++;
}
