/** The land and everything on it at one moment, to go back to. */
import { underOf, wakeSlide } from "../sim";
import type { Toys } from "../toys";
import type { Field } from "../types";

/** What says what the ground is. Damp and green aren't in it: where the last
 * flood has been goes on showing. */
function listsOf(field: Field): readonly (Float32Array | Uint8Array)[] {
  const u = underOf(field);
  return [
    field.ground,
    field.stuff,
    field.hard,
    u.nat,
    u.firm,
    u.firmStuff,
    u.firmHard,
    u.worn,
    u.dug,
  ];
}

export class Snap {
  private readonly lists: readonly (Float32Array | Uint8Array)[];
  private readonly things: () => void;

  constructor(field: Field, toys: Toys) {
    this.lists = listsOf(field).map((list) => list.slice());
    this.things = toys.keep();
  }

  /** Back to it, and dry. */
  lay(field: Field): void {
    listsOf(field).forEach((list, k) => list.set(this.lists[k]));
    this.things();
    dryUp(field);
  }
}

/** No water anywhere, and nothing on its way down. */
export function dryUp(field: Field): void {
  const under = underOf(field);
  field.water.fill(0);
  field.silt.fill(0);
  field.vx.fill(0);
  field.vz.fill(0);
  under.fury = 0;
  under.kicks = [];
  for (let i = 0; i < field.ground.length; i++) wakeSlide(under, i);
  under.wakes++;
}
