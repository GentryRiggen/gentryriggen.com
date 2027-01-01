import type { Beat } from "@/lib/tattletale/story";
import { step, TICKS } from "@/lib/tattletale/round";
import type { Command, House, Round, RoundEvent } from "@/lib/tattletale/types";

/**
 * The round again: a copy of it is kept every few steps while it is played,
 * and the commands in between, so any moment of it can be played once more.
 */

export interface Input {
  t: number;
  c: Command;
}

const EVERY = 10;

export class Reel {
  private copies: string[] = [];
  private inputs: Input[] = [];
  constructor(private readonly house: House) {}

  /** Before a step is taken. */
  keep(r: Round, sent: readonly Command[]): void {
    if (r.tick % EVERY === 0 && this.copies.length === r.tick / EVERY)
      this.copies.push(
        JSON.stringify({ ...r, house: null, events: [], log: [] })
      );
    for (const c of sent) this.inputs.push({ t: r.tick, c });
  }

  /** As it stood then, or a moment before. */
  back(tick: number): Round {
    const i = Math.max(
      0,
      Math.min(this.copies.length - 1, Math.floor(tick / EVERY))
    );
    return { ...(JSON.parse(this.copies[i]) as Round), house: this.house };
  }

  /** The next step, as it was taken. */
  on(r: Round): readonly RoundEvent[] {
    step(
      r,
      this.inputs.filter((o) => o.t === r.tick).map((o) => o.c)
    );
    return r.events;
  }
}

/** Seconds of running back, of run-up to each moment, and after it. */
const BACK = 0.85;
const BEFORE = 1.9;
const AFTER: Record<Beat["verdict"], number> = {
  told: 0.7,
  lied: 1.5,
  used: 1.9,
  doubted: 1.3,
  never: 1.3,
  home: 0.4,
};

export class Tale {
  index = -1;
  is: "back" | "on" | "held" = "held";
  round: Round;
  private t = 0;
  private from = 0;
  private over = 0;
  private shown = -1;

  constructor(
    private readonly reel: Reel,
    readonly beats: readonly Beat[],
    end: Round
  ) {
    this.round = end;
  }

  get beat(): Beat | null {
    return this.beats[this.index] ?? null;
  }

  /** On to the next moment; false when there are no more. */
  next(): boolean {
    if (this.index + 1 >= this.beats.length) return false;
    this.from = this.round.tick;
    this.index += 1;
    this.is = "back";
    this.t = 0;
    this.shown = -1;
    return true;
  }

  private get start(): number {
    return Math.max(0, (this.beat!.t - BEFORE) * TICKS);
  }

  /** How far it has run back, for the picture: 1 is all of it. */
  get rush(): number {
    return this.is === "back"
      ? Math.sin(Math.min(1, this.t / BACK) * Math.PI)
      : 0;
  }

  /** Each picture. True the moment it is held. */
  frame(
    dt: number,
    hear: (events: readonly RoundEvent[], r: Round) => void
  ): boolean {
    const { beat } = this;
    if (!beat) return false;
    if (this.is === "back") {
      this.t += dt;
      const k = Math.min(1, this.t / BACK);
      const at = Math.round(
        this.from + (this.start - this.from) * k * k * (3 - 2 * k)
      );
      const i = Math.floor(at / EVERY);
      if (i !== this.shown || k >= 1) {
        this.shown = i;
        this.round = this.reel.back(at);
      }
      if (k >= 1) {
        this.is = "on";
        this.over = 0;
      }
      return false;
    }
    if (this.is !== "on") return false;
    const end = (beat.t + AFTER[beat.verdict]) * TICKS;
    // The moment itself goes by slowly.
    const gap = Math.abs(this.round.tick - beat.t * TICKS) / TICKS;
    this.over +=
      dt * TICKS * (gap < 0.35 && beat.verdict !== "used" ? 0.45 : 1);
    while (this.over >= 1) {
      this.over -= 1;
      if (this.round.phase === "over" || this.round.tick >= end) {
        this.is = "held";
        return true;
      }
      hear(this.reel.on(this.round), this.round);
    }
    return false;
  }
}
