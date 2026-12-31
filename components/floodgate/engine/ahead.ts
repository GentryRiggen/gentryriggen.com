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
/** With no time to spare, one row in this many pictures. */
const SELDOM = 5;
/** What a row takes, in milliseconds, or a little more. */
const ROW = 2;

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

  /**
   * After a picture is drawn. `spare`: milliseconds left before the next one.
   * A device with none to spare still gets on, only slower. Models can take
   * longer than a picture lasts, so those wait for the title.
   */
  step(spare: number, isTitle: boolean): void {
    this.beat += 1;
    const isDue = this.beat % (isTitle ? 2 : SELDOM) === 0;
    const end = performance.now() + spare;
    for (let i = 0; i < (isTitle ? 3 : 1); i += 1) {
      const [id] = this.todo;
      if (!id || (performance.now() + ROW > end && !(isDue && i === 0))) break;
      if (!shapeAhead(VALLEYS[id].shape)) this.todo.shift();
    }
    if (isTitle && !this.todo.length && this.beat % EVERY === 0)
      this.made.shift()?.();
  }
}
