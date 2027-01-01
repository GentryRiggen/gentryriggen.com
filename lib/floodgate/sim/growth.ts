import { N } from "../grid";
import { STUFF, type Field, type Sea } from "../types";
import type { Under } from "./state";

/** Rows done each step: the whole valley about four times a second. */
const ROWS = 16;
const PASS = N / ROWS / 60;
/** Dry again after about a minute and a half. */
const DRY = PASS / 90;
/** How far water creeps through the soil: 1 / this, in cells. */
const REACH = 0.02;
const UPHILL = 0.05;
const SOAK = PASS * 0.9;
const GROW = PASS / 9;

/** Wet ground, the water in the soil, and the green that comes of it. */
export function growRows(
  field: Field,
  under: Under,
  sea: Sea | null,
  turn: number
): void {
  const { ground, water, lava, stuff, damp, green } = field;
  const { soil } = under;
  const round = N / ROWS;
  const at = (turn % round) * ROWS;
  // Down one time and up the next, or it would creep faster to the south.
  const isDown = (Math.floor(turn / round) & 1) === 0;
  const salt = sea
    ? sea.level + (sea.wave ? sea.wave.height * 2 : 0) + 0.5
    : -1e9;
  const shore = salt + 0.6;
  for (let k = 0; k < ROWS; k++) {
    const z = isDown ? at + k : N - 1 - at - k;
    const start = z * N;
    for (let c = 0; c < N; c++) {
      const x = isDown ? c : N - 1 - c;
      const i = start + x;
      const deep = water[i];
      const g = ground[i];
      let near = 0;
      let dampest = 0;
      if (x > 0) {
        near = soil[i - 1] - uphill(g - ground[i - 1]);
        dampest = damp[i - 1];
      }
      if (x < N - 1) {
        const s = soil[i + 1] - uphill(g - ground[i + 1]);
        if (s > near) near = s;
        if (damp[i + 1] > dampest) dampest = damp[i + 1];
      }
      if (z > 0) {
        const s = soil[i - N] - uphill(g - ground[i - N]);
        if (s > near) near = s;
        if (damp[i - N] > dampest) dampest = damp[i - N];
      }
      if (z < N - 1) {
        const s = soil[i + N] - uphill(g - ground[i + N]);
        if (s > near) near = s;
        if (damp[i + N] > dampest) dampest = damp[i + N];
      }
      const kind = stuff[i];
      const isRock =
        kind === STUFF.rock || kind === STUFF.basalt || kind === STUFF.stone;

      if (deep > 0.015) {
        damp[i] += (1 - damp[i]) * 0.6;
        // Nothing grows on sea water.
        if (g + deep > salt) near = 1;
      } else {
        const seep = isRock ? 0 : dampest - 0.16;
        if (seep > damp[i]) damp[i] += (seep - damp[i]) * 0.12;
        else damp[i] = damp[i] > DRY ? damp[i] - DRY : 0;
        near -= REACH;
      }
      const wet = soil[i];
      if (near > wet) soil[i] = near - wet > SOAK ? wet + SOAK : near;
      else soil[i] = wet > DRY ? wet - DRY : 0;

      if (lava[i] > 0) {
        green[i] = 0;
        damp[i] = 0;
      } else if (!isRock && deep < 0.35 && soil[i] > 0.12 && g > shore) {
        const most = soil[i] > 0.45 ? 1 : (soil[i] - 0.12) * 3;
        if (green[i] < most) green[i] += Math.min(GROW, most - green[i]);
      }
    }
  }
}

const uphill = (rise: number): number => (rise > 0 ? rise * UPHILL : 0);
