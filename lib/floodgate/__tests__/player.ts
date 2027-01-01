/**
 * A pretend player for tests: a finger that swipes as a child does, blasts,
 * drops toys, pulls the lever and waits. Time runs on while it works.
 *
 *   const p = playDare("creek-2");
 *   p.stroke("dig", [[-3, 4], [-20, 10]]);
 *   p.pull(2);
 *   expect(p.waitFor(() => p.s.dare?.stage === "won", 40)).toBe(true);
 *   expect(p.s.dare?.swipes).toBe(1);
 */
import { dareOf } from "../dares";
import {
  endTool,
  goAgain,
  letItCome,
  newSession,
  setGate,
  stepSession,
  takeBoon,
  undo,
  useTool as applyTool,
} from "../session";
import type {
  BoonId,
  DareId,
  Gate,
  Mode,
  Session,
  SessionEvent,
  Tool,
  ToyId,
  ValleyId,
} from "../types";

export type Line = readonly (readonly [x: number, z: number])[];

const DT = 1 / 60;
/** Units a second: a quick swipe. */
const FINGER = 40;

export class Player {
  /** How fine the hand is: 1 from afar, less from close by. */
  size = 1;
  /** Everything told so far. */
  readonly events: SessionEvent[] = [];

  constructor(readonly s: Session) {}

  /** Comes closer, or goes back. */
  hand(size: number): this {
    this.size = size;
    return this;
  }

  private step(): void {
    this.events.push(...stepSession(this.s));
  }

  /** One swipe through the points: the finger comes down once. */
  stroke(tool: "dig" | "pile" | "stone", line: Line, speed = FINGER): this {
    let isStart = true;
    for (let k = 1; k < line.length; k++) {
      const [ax, az] = line[k - 1];
      const [bx, bz] = line[k];
      const steps = Math.max(
        1,
        Math.ceil((Math.hypot(bx - ax, bz - az) / speed) * 60)
      );
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        this.use(tool, ax + (bx - ax) * u, az + (bz - az) * u, isStart);
        isStart = false;
        this.step();
      }
    }
    this.events.push(...endTool(this.s, tool));
    return this;
  }

  blast(x: number, z: number): this {
    this.use("boom", x, z, true);
    this.step();
    return this;
  }

  toy(kind: ToyId, x: number, z: number): this {
    this.s.toy = kind;
    this.use("toy", x, z, true);
    this.step();
    return this;
  }

  pull(gate: Gate): this {
    setGate(this.s, gate);
    return this;
  }

  wait(seconds: number): this {
    for (let i = 0; i < seconds * 60; i++) this.step();
    return this;
  }

  /** Waits until it is so; false if it never was in that time. */
  waitFor(isSo: () => boolean, most: number): boolean {
    for (let i = 0; i < most * 60; i++) {
      if (isSo()) return true;
      this.step();
    }
    return isSo();
  }

  undo(): boolean {
    return undo(this.s);
  }

  /** Hold it! */
  letItCome(): this {
    letItCome(this.s);
    return this;
  }

  /** Hold it!: the help from the town. */
  take(id: BoonId): this {
    takeBoon(this.s, id);
    return this;
  }

  again(): this {
    goAgain(this.s);
    return this;
  }

  count(kind: SessionEvent["kind"]): number {
    return this.events.filter((e) => e.kind === kind).length;
  }

  private use(tool: Tool, x: number, z: number, isStart: boolean): void {
    this.events.push(...applyTool(this.s, tool, x, z, DT, isStart, this.size));
  }
}

const HAD = { goals: [], finds: [] };

export const playIn = (valley: ValleyId, mode: Mode = "play"): Player =>
  new Player(newSession(valley, mode, HAD));

export const playDare = (id: DareId): Player =>
  new Player(newSession(dareOf(id).valley, "dare", HAD, id));
