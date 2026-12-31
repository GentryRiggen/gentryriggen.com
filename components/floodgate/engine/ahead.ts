import { shapeAhead } from "@/lib/floodgate/sim/bare";
import type { ValleyId } from "@/lib/floodgate/types";
import { VALLEYS } from "@/lib/floodgate/valleys";
import * as models from "./models";

/**
 * Makes the other valleys ready while nothing much goes on, so that going to
 * one takes no time: a row of ground a picture, then a model now and then.
 */

/** Pictures between two models: some take a few milliseconds. */
const EVERY = 8;

export class Ahead {
  private todo: ValleyId[];
  private made: (() => unknown)[] = [];
  private beat = 0;

  constructor(first: ValleyId) {
    const all = Object.keys(VALLEYS) as ValleyId[];
    // The next one along is the likeliest, then on round.
    const at = all.indexOf(first);
    this.todo = [...all.slice(at + 1), ...all.slice(0, at)];
    for (const id of this.todo) {
      const { goals, finds, things } = VALLEYS[id];
      this.made.push(
        ...goals.map((g) => () => models.goal(g.drawn)),
        ...goals.map((g) => () => models.alive(g.drawn)),
        ...finds.map((f) => () => models.find(f.id)),
        ...things.map((t) => t.kind).map((k) => () => models.thing(k))
      );
    }
  }

  step(rows: number): void {
    for (let i = 0; i < rows; i += 1) {
      const [id] = this.todo;
      if (!id) break;
      if (!shapeAhead(VALLEYS[id].shape)) this.todo.shift();
    }
    this.beat += 1;
    if (!this.todo.length && this.beat % EVERY === 0) this.made.shift()?.();
  }
}
