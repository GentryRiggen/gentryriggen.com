import { think, newMind, type Mind } from "@/lib/tattletale/inside/brain";
import {
  newState,
  seenBy,
  STEP,
  step,
  type Setup,
} from "@/lib/tattletale/inside/session";
import type {
  Input,
  PlayerId,
  Seen,
  State,
} from "@/lib/tattletale/inside/types";

/**
 * A round as this device has it: what it may know, and what you do. Played
 * here against Gran, or (the other agent's half) on somebody else's iPad.
 */
export interface Play {
  readonly seen: Seen;
  /** What you do, kept until the next step; the last word counts. */
  send(input: Input): void;
  /** Time has gone by. True if there is anything new. */
  tick(dt: number): boolean;
}

const MOST = 0.25;

/** You are 0 and Gran is 1. */
export class Solo implements Play {
  readonly state: State;
  seen: Seen;
  private mine: Input = {};
  private readonly mind: Mind;
  private late = 0;

  constructor(setup: Omit<Setup, "roles">) {
    this.state = newState({ ...setup, roles: ["hide", "seek"] });
    this.mind = newMind(setup.seed + 7);
    this.seen = seenBy(this.state, 0);
  }

  send(input: Input): void {
    Object.assign(this.mine, input);
  }

  tick(dt: number): boolean {
    this.late = Math.min(MOST, this.late + dt);
    if (this.late < STEP) return false;
    while (this.late >= STEP) {
      this.late -= STEP;
      const inputs: Partial<Record<PlayerId, Input>> = { 0: this.mine };
      if (this.state.phase === "seek")
        inputs[1] = think(seenBy(this.state, 1), this.mind, STEP);
      step(this.state, inputs);
      const { turn, isNoisy } = this.mine;
      // Held down until let go of; everything else is done once.
      this.mine = {
        ...(turn !== undefined && { turn }),
        ...(isNoisy && { isNoisy: false }),
      };
    }
    this.seen = seenBy(this.state, 0);
    return true;
  }
}
