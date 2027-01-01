/**
 * What newcomers need of the river (flood years). Half of them only want dry
 * feet; these want the water to come, each another way, so that every year asks
 * for another plan. Their places are wide and their needs small on purpose: it
 * is about where the water goes, never about a steady finger.
 */
import { average, cellsIn } from "../goals";
import { worldOf, N } from "../grid";
import { layRock, sample, settleAt } from "../sim";
import type { Field, Goal, WantId } from "../types";

type GoalId = Exclude<WantId, "bridge">;

interface Kind {
  readonly drawn: Goal["drawn"];
  readonly r: number;
  /** Seconds of it that are enough. */
  readonly takes: number;
  /** 0 to 1 and over: how near it is to enough, now. */
  much(field: Field, cells: readonly number[]): number;
  /** How far under its plot the ground is dug out, `off` from its middle. */
  scoop?(dx: number, dz: number, off: number): number;
  /** It stands on rock, so far out: no ditch goes through under it. */
  readonly rock?: number;
}

const deep =
  (need: number) =>
  (field: Field, cells: readonly number[]): number =>
    average(field.water, cells) / need;

/** Down to `low`, with a soft edge from `r` inwards. */
const bowl = (off: number, r: number, low: number): number =>
  low * Math.min(1, Math.max(0, (r - off) / 1.1));

/** A mill wants water that runs: so much of it, so fast. */
const RUNS = 0.42;
const WET = 0.06;
const MOST_OF_IT = 0.6;

const KINDS: Record<GoalId, Kind> = {
  pond: { drawn: "pond", r: 3.6, takes: 0.8, much: deep(0.5) },
  wheel: {
    drawn: "wheel",
    r: 1.7,
    takes: 3,
    much: (field, cells) => {
      let sum = 0;
      for (const i of cells)
        sum += field.water[i] * Math.hypot(field.vx[i], field.vz[i]);
      return sum / cells.length / RUNS;
    },
    // A race along the wheel, open at both ends.
    scoop: (dx, dz) => (Math.abs(dz) < 3.6 ? bowl(Math.abs(dx), 1.9, 0.9) : 0),
  },
  fountain: {
    drawn: "fountain",
    r: 2,
    takes: 1,
    much: deep(0.4),
    scoop: (_x, _z, off) => bowl(off, 2.6, 0.9),
  },
  oasis: {
    drawn: "oasis",
    r: 2.6,
    takes: 1,
    much: deep(0.45),
    scoop: (_x, _z, off) => bowl(off, 3, 1),
  },
  field: {
    drawn: "field",
    r: 3,
    takes: 2.5,
    much: (field, cells) => {
      let wet = 0;
      for (const i of cells) if (field.water[i] > WET) wet++;
      return wet / cells.length / MOST_OF_IT;
    },
    scoop: (_x, _z, off) => bowl(off, 3.4, 0.35),
  },
  moat: {
    drawn: "moat",
    r: 3.6,
    takes: 1,
    much: deep(0.22),
    scoop: (_x, _z, off) => bowl(Math.abs(off - 3), 1.35, 1.5),
    rock: 1.7,
  },
};

/** What can move in and ask for it, once each. */
export const THIRSTY: readonly GoalId[] = [
  "wheel",
  "fountain",
  "field",
  "moat",
  "oasis",
];

export const goalOf = (id: GoalId, x: number, z: number): Goal => ({
  id,
  kind: "water",
  drawn: KINDS[id].drawn,
  x,
  z,
  r: KINDS[id].r,
  need: 0,
});

/** Watches one of them through a flood. */
export class Thirst {
  private readonly cells: readonly number[];
  private for = 0;
  constructor(
    private readonly id: GoalId,
    at: { readonly x: number; readonly z: number }
  ) {
    const { r, drawn } = KINDS[id];
    this.cells = cellsIn({ ...at, r }, drawn === "moat" ? r * 0.7 : 0);
  }
  forget(): void {
    this.for = 0;
  }
  /** 0 to 1: how far it is. Water that comes and goes still counts up. */
  look(field: Field, dt: number): number {
    const { much, takes } = KINDS[this.id];
    const now = much(field, this.cells);
    if (now >= 1) this.for += dt;
    if (this.for >= takes) return 1;
    return Math.min(0.95, 0.5 * Math.min(1, now) + (0.5 * this.for) / takes);
  }
}

/** Whoever builds there digs the hollow for it: the plot level, and then this
 * far down. Left as dry as it was. */
export function digFor(field: Field, id: GoalId, x: number, z: number): void {
  const { scoop, rock = 0 } = KINDS[id];
  if (!scoop) return;
  const reach = 5;
  const top = sample(field.first, x, z);
  for (let j = 0; j < N; j++) {
    const dz = worldOf(j) - z;
    if (Math.abs(dz) > reach) continue;
    for (let i = 0; i < N; i++) {
      const dx = worldOf(i) - x;
      if (Math.abs(dx) > reach) continue;
      const off = Math.hypot(dx, dz);
      if (off < rock) layRock(field, j * N + i);
      const low = scoop(dx, dz, off);
      if (low > 0.02) settleAt(field, j * N + i, top - low);
    }
  }
}
