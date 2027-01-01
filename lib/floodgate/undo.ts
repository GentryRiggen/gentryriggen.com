/**
 * Taking a swipe or a blast back. As the finger comes down the ground is copied
 * whole (well under a millisecond); once the next one starts, only the cells
 * near where it went are kept. The water stays where it is.
 */
import { indexAt, N, SIZE } from "./grid";
import { underOf, wakeSlide } from "./sim";
import type { Field } from "./types";

export const MOST_UNDOS = 6;
/** Cells round a swipe that may have slid into it, or off it. */
const ROUND = 6;
/** Deeper water than this on ground that comes up again is pushed off it. */
const LEFT_ON_TOP = 0.25;

type List = Float32Array | Uint8Array;

interface Kept {
  readonly cells: Int32Array;
  /** The values of each of `listsOf`, one for each cell. */
  readonly was: readonly List[];
  /** Earth it cost, and what it took out of the land (the flood years). */
  readonly spent: number;
  readonly dugOut: number;
  /** It was no swipe: this takes it back. */
  readonly back?: () => void;
}

export interface Undone {
  /** What the bucket gets back; what the land does. */
  readonly spent: number;
  readonly dugOut: number;
  readonly has: (x: number, z: number) => boolean;
}

/** Everything that says what the ground is. The first is its height. */
function listsOf(field: Field): readonly List[] {
  const u = underOf(field);
  return [
    field.ground,
    field.stuff,
    field.hard,
    field.green,
    u.nat,
    u.firm,
    u.firmStuff,
    u.firmHard,
    u.worn,
    u.dug,
  ];
}

export class Undos {
  private readonly lists: readonly List[];
  private readonly before: readonly List[];
  private readonly near = new Uint8Array(N * N);
  private rows = { from: N, to: -1 };
  private isOpen = false;
  private spent = 0;
  private dugOut = 0;
  private kept: Kept[] = [];

  constructor(
    private readonly field: Field,
    private readonly most = MOST_UNDOS
  ) {
    this.lists = listsOf(field);
    this.before = this.lists.map((list) => list.slice());
  }

  get count(): number {
    return Math.min(this.most, this.kept.length + (this.isOpen ? 1 : 0));
  }

  /** Nothing before now can be taken back; a finger still down goes on. */
  forget(): void {
    this.kept = [];
    this.isOpen = false;
    this.wipe();
    this.start();
  }

  /** The finger comes down: the ground as it is now. */
  start(): void {
    this.close();
    this.lists.forEach((list, k) => this.before[k].set(list));
  }

  /** Enough was done for it to be worth taking back. */
  keep(): void {
    this.isOpen = true;
  }

  /** Something else was done, and this takes it back. */
  add(back: () => void): void {
    this.close();
    const cells = new Int32Array(0);
    this.kept.push({ cells, was: [], spent: 0, dugOut: 0, back });
    if (this.kept.length > this.most) this.kept.shift();
    this.start();
  }

  /** It changed the ground here; `spent` and `dugOut` add up. */
  mark(x: number, z: number, r: number, spent: number, dugOut: number): void {
    this.spent += spent;
    this.dugOut += dugOut;
    const cell = (v: number) => Math.floor((v + SIZE / 2) * (N / SIZE));
    const reach = Math.ceil(r * (N / SIZE)) + ROUND;
    const [cx, cz] = [cell(x), cell(z)];
    const from = Math.max(0, cz - reach);
    const to = Math.min(N - 1, cz + reach);
    for (let row = from; row <= to; row++)
      this.near.fill(
        1,
        row * N + Math.max(0, cx - reach),
        row * N + Math.min(N - 1, cx + reach) + 1
      );
    this.rows.from = Math.min(this.rows.from, from);
    this.rows.to = Math.max(this.rows.to, to);
  }

  undo(): Undone | null {
    this.close();
    const last = this.kept.pop();
    if (!last) return null;
    const { ground, water } = this.field;
    const { cells, was, spent, dugOut } = last;
    last.back?.();
    for (let k = 0; k < cells.length; k++) {
      const i = cells[k];
      const up = was[0][k] - ground[i];
      if (up > 0 && water[i] > LEFT_ON_TOP)
        water[i] = Math.max(LEFT_ON_TOP, water[i] - up);
      for (let l = 0; l < was.length; l++) this.lists[l][i] = was[l][k];
    }
    // Water and slides look at the place again.
    const under = underOf(this.field);
    for (const i of cells) wakeSlide(under, i);
    under.wakes++;
    this.start();
    const all = new Set(cells);
    return {
      spent,
      dugOut,
      has: (x, z) => all.has(indexAt(x, z)),
    };
  }

  private close(): void {
    if (!this.isOpen) return this.wipe();
    const cells: number[] = [];
    for (let i = this.rows.from * N; i < (this.rows.to + 1) * N; i++)
      if (this.near[i]) cells.push(i);
    const at = Int32Array.from(cells);
    this.kept.push({
      cells: at,
      was: this.before.map((list) => {
        const some =
          list instanceof Uint8Array
            ? new Uint8Array(at.length)
            : new Float32Array(at.length);
        for (let k = 0; k < at.length; k++) some[k] = list[at[k]];
        return some;
      }),
      spent: this.spent,
      dugOut: this.dugOut,
    });
    if (this.kept.length > this.most) this.kept.shift();
    this.isOpen = false;
    this.wipe();
  }

  private wipe(): void {
    if (this.rows.to >= 0)
      this.near.fill(0, this.rows.from * N, (this.rows.to + 1) * N);
    this.rows = { from: N, to: -1 };
    this.spent = this.dugOut = 0;
  }
}
