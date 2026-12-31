/**
 * The tank: shut, the river backs up behind the gate. FLOOD lets all of it go
 * as one wave and settles to an ordinary flood; RIVER lets it down quietly.
 */
import type { Gate, SessionEvent } from "./types";

/** Seconds: to fill, and to let a full one down with RIVER. */
export const FILLS_IN = 25;
const LETS_DOWN_IN = 9;
/** What the lever lets through with nothing in the tank. */
const FLOW: Record<Gate, number> = { 0: 0, 1: 1, 2: 2.6 };
/** What a full tank adds to a flood at its height, and to a river. */
const CREST = 18;
const DRIP = 0.3;
/** Seconds a let-go tank takes to run out: a little one, and more for a full. */
const RUNS_OUT = 1.3;
const RUNS_ON = 5;
/** Seconds until the wave is at its height: no slow swelling. */
const RISES_IN = 0.45;
/** It stays that high until this much of it is left. */
const FALLS_FROM = 0.45;
/** Less than this in it is no wave. */
const LEAST = 0.04;

interface Tanked {
  gate: Gate;
  tank: number;
  surge: number;
}

export class Tank {
  /** What is on its way out: how much there was, and since when. */
  private letGo = { size: 0, since: 0 };
  private gate: Gate = 0;
  private isFull = false;

  /** `big`: how big a full tank is in this valley. */
  constructor(
    private readonly s: Tanked,
    private readonly big = 1
  ) {
    this.isFull = s.tank >= 1;
  }

  /** What comes through the gate now, in gates. */
  step(dt: number, events: SessionEvent[]): number {
    const { s } = this;
    if (s.gate === 2 && this.gate !== 2 && s.tank > LEAST) {
      this.letGo = { size: s.tank, since: 0 };
      s.surge = s.tank;
      events.push({ kind: "surge", size: s.tank });
    }
    this.gate = s.gate;
    if (s.gate !== 0) this.isFull = false;
    if (s.gate !== 2) s.surge = 0;

    if (s.gate === 0) {
      s.tank = Math.min(1, s.tank + dt / FILLS_IN);
      if (s.tank === 1 && !this.isFull) events.push({ kind: "tank-full" });
      this.isFull = s.tank === 1;
      return FLOW[0];
    }
    if (s.gate === 1) {
      s.tank = Math.max(0, s.tank - dt / LETS_DOWN_IN);
      return FLOW[1] + (s.tank > 0 ? DRIP : 0);
    }
    if (s.surge <= 0) {
      s.tank = 0;
      return FLOW[2];
    }
    const { letGo } = this;
    letGo.since += dt;
    const lasts = RUNS_OUT + RUNS_ON * letGo.size;
    const left = Math.max(0, 1 - letGo.since / lasts);
    s.surge = s.tank = letGo.size * left;
    return FLOW[2] + CREST * this.big * letGo.size * crest(letGo.since, left);
  }
}

/** Up at once, high for a while, then down to nothing: 0 to 1. */
export const crest = (since: number, left: number): number =>
  Math.min(1, since / RISES_IN) * Math.min(1, left / FALLS_FROM);
