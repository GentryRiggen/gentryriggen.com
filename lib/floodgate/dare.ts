/** Dares: what each one wants, what spoils it, and how many swipes it took. */
import { dropsFor } from "./dares";
import { FOUND_AT } from "./finds";
import { average, cellsIn, stepGoals, type GoalWatch } from "./goals";
import { HALF, N } from "./grid";
import { waterAt } from "./sim";
import { KINDS } from "./things";
import type { Toys } from "./toys";
import {
  STUFF,
  type DareNow,
  type Field,
  type FindNow,
  type Mustnt,
  type SessionEvent,
  type Spot,
  type Thing,
  type Want,
} from "./types";

/** Seconds a place must stay full, and seconds of wet that spoil a dry one. */
const FILLS_IN = 1;
const SPOILS_IN = 0.5;
/** Water this deep, on this much of the place, is wet. */
const WET = 0.12;
const WET_PART = 0.2;
/** A dam that has lost this much of itself has given way. */
const GIVES_WAY = 0.1;
/** Not there yet, however near. */
const NEARLY = 0.95;
/** The sea has no edge to go over: this near to the end of the map will do. */
const AT_THE_EDGE = 3;

interface Around {
  readonly field: Field;
  readonly toys: Toys;
  readonly goals: readonly GoalWatch[];
  readonly finds: readonly FindNow[];
}

/** One go at a dare; another go is another one of these. */
export class DareRun {
  private readonly cells = new Map<Spot, readonly number[]>();
  private readonly tagged = new Map<string, Thing>();
  private readonly startedAt = new Map<string, number>();
  private readonly dam: number[] = [];
  private readonly damSize: number;
  private readonly afloat = new Set<Thing>();
  /** Seconds: a place has been full, or wet. */
  private readonly fullFor: number[];
  private readonly wetFor: number[];
  private waves = 0;

  /** `around`: with the dare's own land laid, before any water has run. */
  constructor(
    readonly now: DareNow,
    private readonly around: Around
  ) {
    const { wants, mustnt = [], things = [] } = now.dare;
    now.stage = "on";
    now.swipes = 0;
    now.why = null;
    now.parts.fill(0);
    this.fullFor = wants.map(() => 0);
    this.wetFor = mustnt.map(() => 0);
    for (const put of things) {
      const thing = around.toys.thingOf(put);
      if (put.tag && thing) this.tagged.set(put.tag, thing);
    }
    const { ground, first, stuff } = around.field;
    for (let i = 0; i < N * N; i++) {
      if (stuff[i] !== STUFF.heap && stuff[i] !== STUFF.stone) continue;
      if (ground[i] - first[i] > 0.5) this.dam.push(i);
    }
    this.damSize = this.damNow();
  }

  /** A swipe that did something, a blast or a toy. */
  count(): void {
    if (this.now.stage === "on") this.now.swipes++;
  }

  /** That was none after all. */
  uncount(): void {
    if (this.now.stage === "on") this.now.swipes--;
  }

  /** The water says that a dam gave way: ours, or any if we built none. */
  heardBurst(): void {
    if (this.now.stage !== "on") return;
    if (this.dam.length && this.damLost() < GIVES_WAY / 4) return;
    this.now.dare.wants.forEach((want, k) => {
      if (want.kind === "burst") this.now.parts[k] = 1;
    });
  }

  /** One sets out from the edge; it is in once the next one sets out. */
  heardWave(): void {
    this.waves++;
  }

  /** `dt`: since the last look. What is met once stays met. */
  look(dt: number): SessionEvent[] {
    const { now } = this;
    if (now.stage !== "on") return [];
    stepGoals(this.around.field, this.around.goals, dt);
    now.dare.wants.forEach((want, k) => {
      if (now.parts[k] < 1) now.parts[k] = this.partOf(want, k, dt);
    });
    if (now.parts.every((part) => part >= 1)) {
      now.stage = "won";
      const drops = dropsFor(now.dare, now.swipes);
      return [{ kind: "dare-won", swipes: now.swipes, drops }];
    }
    for (const [k, rule] of (now.dare.mustnt ?? []).entries()) {
      const why = this.spoiledBy(rule, k, dt);
      if (why) return this.lose(why);
    }
    // What was to be brought somewhere and fell off the map comes no more.
    for (const [k, want] of now.dare.wants.entries()) {
      if (want.kind !== "carry" || now.parts[k] >= 1) continue;
      const thing = this.tagged.get(want.tag);
      if (thing && isGone(thing)) return this.lose(overTheEdge(want.tag));
    }
    return [];
  }

  private lose(why: string): SessionEvent[] {
    this.now.stage = "lost";
    this.now.why = why;
    return [{ kind: "dare-lost", why }];
  }

  private partOf(want: Want, k: number, dt: number): number {
    const { field, goals, finds, toys } = this.around;
    switch (want.kind) {
      case "goal": {
        const watch = goals.find(({ now }) => now.goal.id === want.id);
        return watch ? watch.now.part : 0;
      }
      case "fill": {
        const list = want.of === "lava" ? field.lava : field.water;
        const deep = average(list, this.cellsOf(want.at));
        this.fullFor[k] = deep >= want.need ? this.fullFor[k] + dt : 0;
        if (this.fullFor[k] >= FILLS_IN) return 1;
        return Math.min(1, deep / want.need) * NEARLY;
      }
      case "carry":
        return this.carried(want.tag, want.to);
      case "afloat": {
        for (const thing of toys.things) {
          if (thing.kind !== want.of || thing.state === "fixed") continue;
          const deep = waterAt(field, thing.x, thing.z);
          if (deep > KINDS[thing.kind].floatsAt * thing.size * 0.6)
            this.afloat.add(thing);
        }
        return Math.min(1, this.afloat.size / want.n);
      }
      case "waves":
        return Math.min(1, Math.max(0, this.waves - 1) / want.n);
      case "burst":
        return Math.min(1, this.damLost() / GIVES_WAY);
      case "find": {
        const shown = finds.find((f) => f.find.id === want.id)?.shown ?? 0;
        return shown >= FOUND_AT ? 1 : (shown / FOUND_AT) * NEARLY;
      }
    }
  }

  private carried(tag: string, to: Spot | "edge"): number {
    const thing = this.tagged.get(tag);
    if (!thing) return 0;
    const isOver = isGone(thing);
    const far =
      to === "edge"
        ? HALF - AT_THE_EDGE - Math.max(Math.abs(thing.x), Math.abs(thing.z))
        : Math.hypot(thing.x - to.x, thing.z - to.z) - to.r;
    if (far <= 0 || (isOver && to === "edge")) return 1;
    const start = this.startedAt.get(tag) ?? far;
    this.startedAt.set(tag, start);
    return Math.min(NEARLY, Math.max(0, 1 - far / start));
  }

  /** Why it is lost, in the words that are shown; null while it isn't. */
  private spoiledBy(rule: Mustnt, k: number, dt: number): string | null {
    if (rule.kind === "lose") {
      const thing = this.tagged.get(rule.tag);
      return thing && isGone(thing) ? overTheEdge(rule.name) : null;
    }
    const { water, lava } = this.around.field;
    const isLava = rule.of === "lava";
    const list = isLava ? lava : water;
    const cells = this.cellsOf(rule.at);
    const wet = cells.filter((i) => list[i] > WET).length;
    const isWet = wet > cells.length * WET_PART;
    this.wetFor[k] = isWet ? this.wetFor[k] + dt : 0;
    if (this.wetFor[k] < SPOILS_IN) return null;
    return isLava
      ? `The lava got to the ${rule.name}.`
      : `The ${rule.name} got wet.`;
  }

  private cellsOf(spot: Spot): readonly number[] {
    let cells = this.cells.get(spot);
    if (!cells) {
      cells = cellsIn(spot);
      this.cells.set(spot, cells);
    }
    return cells;
  }

  private damNow(): number {
    const { ground, first } = this.around.field;
    let sum = 0;
    for (const i of this.dam) sum += Math.max(0, ground[i] - first[i]);
    return sum;
  }

  private damLost(): number {
    return this.damSize > 0 ? 1 - this.damNow() / this.damSize : 0;
  }
}

const overTheEdge = (name: string) => `The ${name} went over the edge.`;

const isGone = (thing: Thing): boolean =>
  thing.state === "gone" ||
  Math.max(Math.abs(thing.x), Math.abs(thing.z)) >= HALF;
