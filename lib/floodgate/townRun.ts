/** The town in a game going on: who moves in, what goes up, what they wish. */
import { average, cellsIn } from "./goals";
import { N, worldOf } from "./grid";
import { homesIn, isAnyWet } from "./homes";
import { waterAt } from "./sim";
import { KINDS } from "./things";
import { FOLK, folkOf, NOTHING_HAD, rankOf } from "./town";
import { TOWNS } from "./towns";
import type { Toys } from "./toys";
import type {
  Ask,
  Gift,
  Rank,
  Session,
  SessionEvent,
  Spot,
  ThingId,
  ThingPut,
  TownHad,
  TownNow,
  TownPlan,
  Valley,
  ValleyId,
  Wish,
} from "./types";

/** Seconds from a thing done to the first of what it puts up, and between. */
const GOES_UP_IN = 1.2;
const ONE_AFTER = 0.45;
/** Seconds of quiet before they ask for something, and after it is granted. */
const ASKS_IN = 6;
const ASKS_AGAIN_IN = 12;
/** Until a wish is granted it is never quite full. */
const NEARLY = 0.95;
/** Seconds it has to stay so. */
const STAYS: Record<Ask["kind"], number> = {
  fill: 2,
  ring: 2,
  hill: 0,
  toy: 1.5,
  dry: 0,
};
/**
 * A moat counts by directions, out from the middle: in this many of them
 * there is water, however narrow; and of the middle itself at most this is wet.
 */
const WAYS = 24;
const ROUND = 0.9;
const MIDDLE_WET = 0.35;
/** A toy further off than this is no nearer than none. */
const FAR = 50;
/** Units a second: slower than this it lies still, or swims in one place. */
const STILL = 1.2;
/** A flood this big counts, and it has gone by after so many seconds. */
const BIG = 0.6;
const GOES_BY = 20;
/** Water at a door, and how long, as in the first of the flood years. */
const WET = 0.35;
const WET_FOR = 1;
/** The tank has run out after so many seconds of an open gate. */
const runsOut = (size: number): number => 1.3 + 5 * size;
/** With so many folk there are hands enough to mend what a flood did. */
const HANDS = 8;

const BUILT: ReadonlySet<ThingId> = new Set([
  "house",
  "shed",
  "barn",
  "windmill",
  "bridge",
  "fence",
  "outhouse",
  "tent",
  "beachhut",
  "jetty",
  "watertower",
  "signpost",
]);

const NO_GIFT: Gift = { brings: "", things: [] };

/** Everything that what was done has put up. */
export function thingsOf(plan: TownPlan, had: TownHad): readonly ThingPut[] {
  const gifts: Gift[] = [
    ...had.goals.map((id) => plan.goals[id] ?? NO_GIFT),
    ...plan.finds.slice(0, had.finds),
    ...plan.ranks.slice(0, rankOf(folkOf(had))),
  ];
  const wishes = plan.wishes.filter((w) => had.wishes.includes(w.id));
  return [...gifts, ...wishes].flatMap((one) => one.things);
}

export function newTown(id: ValleyId, had: TownHad = NOTHING_HAD): TownNow {
  const folk = folkOf(had);
  return { plan: TOWNS[id], had, folk, rank: rankOf(folk), wish: null };
}

/** Which of the ways out from the middle the cell lies in. */
function wayOf(i: number, { x, z }: Spot): number {
  const turn =
    Math.atan2(worldOf((i / N) | 0) - z, worldOf(i % N) - x) / (Math.PI * 2);
  return Math.floor((turn + 1) * WAYS) % WAYS;
}

const nameOf = (t: { kind: ThingId; x: number; z: number }): string =>
  `${t.kind} ${t.x} ${t.z}`;

export class TownRun {
  /** On its way up. */
  private queue: { readonly put: ThingPut; readonly at: number }[] = [];
  private asksAt: number | null = null;
  /** The last one they asked for, in the plan's order. */
  private last = -1;
  private stayed = 0;
  /** A big flood on its way by. */
  private flood: { readonly size: number; for: number; wet: number } | null =
    null;
  private readonly cells = new Map<Spot, readonly number[]>();
  private readonly homes: readonly { x: number; z: number }[];
  private readonly own = new Set<ThingPut>();
  /** Had no room when it was due: it goes up for the first time later. */
  private readonly late = new Set<string>();

  constructor(
    private readonly s: Session,
    private readonly now: TownNow,
    private readonly toys: Toys,
    valley: Valley
  ) {
    this.homes = homesIn(valley);
    for (const put of thingsOf(now.plan, now.had)) this.own.add(put);
  }

  /** What follows from it for the town; told right after it. */
  hear(e: SessionEvent): SessionEvent[] {
    const { plan, had } = this.now;
    if (e.kind === "surge") {
      if (e.size >= BIG) this.flood = { size: e.size, for: 0, wet: 0 };
    } else if (e.kind === "goal") {
      const { id } = e.goal;
      if (had.goals.includes(id)) return [];
      this.now.had = { ...had, goals: [...had.goals, id] };
      return this.grow("goal", plan.goals[id] ?? NO_GIFT, FOLK.goal);
    } else if (e.kind === "find") {
      this.now.had = { ...had, finds: had.finds + 1 };
      return this.grow("find", plan.finds[had.finds] ?? NO_GIFT, FOLK.find);
    }
    return [];
  }

  private grow(
    why: "goal" | "find" | "wish",
    gift: Gift,
    more: number
  ): SessionEvent[] {
    const { now } = this;
    const was = now.rank;
    now.folk = folkOf(now.had);
    now.rank = rankOf(now.folk);
    const events: SessionEvent[] = [
      { kind: "grew", why, brings: gift.brings, more, folk: now.folk },
    ];
    const things = [...gift.things];
    for (let rank = was + 1; rank <= now.rank; rank++) {
      const { brings, things: up } = now.plan.ranks[rank - 1];
      things.push(...up);
      events.push({ kind: "rank", rank: rank as Rank, brings });
    }
    const last = this.queue[this.queue.length - 1];
    const from = Math.max(this.s.t + GOES_UP_IN, (last?.at ?? 0) + ONE_AFTER);
    things.forEach((put, i) =>
      this.queue.push({ put, at: from + i * ONE_AFTER })
    );
    return events;
  }

  /** `dt`: since it was last called. */
  look(dt: number): SessionEvent[] {
    const { s, now } = this;
    const events: SessionEvent[] = [];
    while (this.queue.length && s.t >= this.queue[0].at)
      events.push(...this.build(this.queue.shift()!.put));
    if (now.folk >= HANDS) {
      const isFlood = s.gate === 2 || s.surge > 0;
      const mended = this.toys.mend(
        s.t,
        dt,
        isFlood,
        (put) => this.own.has(put) || BUILT.has(put.kind)
      );
      if (mended)
        events.push({
          kind: "built",
          thing: mended.kind,
          x: mended.x,
          z: mended.z,
          isAgain: !this.late.delete(nameOf(mended)),
        });
    }
    events.push(...this.ask());
    this.watchFlood(dt);
    events.push(...this.grant(dt));
    return events;
  }

  private build(put: ThingPut): SessionEvent[] {
    this.own.add(put);
    // No room for it now: it goes up with the mending.
    if (!this.toys.raise(put, this.s.t)) {
      this.late.add(nameOf(put));
      return [];
    }
    const { kind, x, z } = put;
    return [{ kind: "built", thing: kind, x, z, isAgain: false }];
  }

  /** The valley is put back; the town is earned for good. Before the toys. */
  reset(): void {
    for (const { put } of this.queue) {
      this.own.add(put);
      this.toys.raise(put, this.s.t);
    }
    this.queue = [];
    this.late.clear();
    this.flood = null;
    this.stayed = 0;
    if (this.now.wish) this.now.wish.part = 0;
  }

  // ---- Wishes

  private isOpen(wish: Wish): boolean {
    if (this.now.had.wishes.includes(wish.id)) return false;
    const { after } = wish;
    return !after || this.s.goals.some((g) => g.isDone && g.goal.id === after);
  }

  /** The next one round that can be asked for. */
  private pick(): SessionEvent[] {
    const { wishes } = this.now.plan;
    for (let i = 1; i <= wishes.length; i++) {
      const at = (this.last + i) % wishes.length;
      const wish = wishes[at];
      if (!this.isOpen(wish) || wish === this.now.wish?.wish) continue;
      this.last = at;
      this.now.wish = { wish, part: 0 };
      this.stayed = 0;
      return [{ kind: "wish", wish }];
    }
    return [];
  }

  other(): SessionEvent[] {
    return this.now.wish ? this.pick() : [];
  }

  private ask(): SessionEvent[] {
    const { now, s } = this;
    if (now.wish) {
      if (this.isOpen(now.wish.wish)) return [];
      // Its place has gone to sleep: another time.
      now.wish = null;
      this.asksAt = s.t;
    }
    if (now.rank < 1) return [];
    this.asksAt ??= s.t + ASKS_IN;
    return s.t < this.asksAt ? [] : this.pick();
  }

  private grant(dt: number): SessionEvent[] {
    const { now } = this;
    if (!now.wish) return [];
    const { wish } = now.wish;
    const part = this.partOf(wish.wants);
    this.stayed = part >= 1 ? this.stayed + dt : 0;
    now.wish.part = Math.min(NEARLY, Math.max(0, part));
    if (part < 1 || this.stayed < STAYS[wish.wants.kind]) return [];
    now.wish = null;
    now.had = { ...now.had, wishes: [...now.had.wishes, wish.id] };
    this.asksAt = this.s.t + ASKS_AGAIN_IN;
    this.stayed = 0;
    this.flood = null;
    return [
      { kind: "granted", wish },
      ...this.grow(
        "wish",
        { brings: wish.thanks, things: wish.things },
        FOLK.wish
      ),
    ];
  }

  private cellsOf(spot: Spot, inner = 0): readonly number[] {
    let cells = this.cells.get(spot);
    if (!cells) {
      cells = cellsIn(spot, inner);
      this.cells.set(spot, cells);
    }
    return cells;
  }

  /** 1 and over: it is so now. */
  private partOf(wants: Ask): number {
    const { field } = this.s;
    switch (wants.kind) {
      case "fill":
        return average(field.water, this.cellsOf(wants.at)) / wants.need;
      case "ring": {
        const { at, inner, need } = wants;
        const isWet = (i: number): boolean => field.water[i] >= need;
        const ways = new Set<number>();
        for (const i of this.cellsOf(at, inner))
          if (isWet(i)) ways.add(wayOf(i, at));
        const part = ways.size / WAYS / ROUND;
        const middle = cellsIn({ ...at, r: inner * 0.55 });
        const wet = middle.filter(isWet).length;
        return wet > middle.length * MIDDLE_WET ? Math.min(0.5, part) : part;
      }
      case "hill": {
        const cells = this.cellsOf(wants.at);
        const high = average(field.ground, cells) - average(field.first, cells);
        // Lava is no hill until it has gone hard.
        return average(field.lava, cells) > 0.05
          ? Math.min(NEARLY, high / wants.need)
          : high / wants.need;
      }
      case "toy":
        return this.toyPart(wants);
      case "dry":
        return this.flood ? this.flood.for / GOES_BY : 0;
    }
  }

  private toyPart({ toy, at, isAfloat }: Ask & { kind: "toy" }): number {
    let best = 0;
    for (const t of this.s.things) {
      if (t.kind !== toy || t.state === "gone") continue;
      const far = Math.hypot(t.x - at.x, t.z - at.z) - at.r;
      if (far > 0) {
        best = Math.max(best, NEARLY * (1 - Math.min(1, far / FAR)));
        continue;
      }
      const deep = waterAt(this.s.field, t.x, t.z);
      const isIn = deep > KINDS[toy].floatsAt * 0.5;
      const isStill = Math.hypot(t.vx, t.vy, t.vz) < STILL;
      const isSo = isAfloat ? isIn : isStill;
      if (isSo) return 1;
      best = NEARLY;
    }
    return best;
  }

  /** Nobody's feet may get wet while it goes by, and it has to go by. */
  private watchFlood(dt: number): void {
    const { flood, s } = this;
    if (!flood) return;
    flood.for += dt;
    flood.wet = isAnyWet(this.homes, s.field, WET) ? flood.wet + dt : 0;
    const isCut = s.gate !== 2 && flood.for < runsOut(flood.size);
    if (isCut || flood.wet > WET_FOR || flood.for > GOES_BY + 1)
      this.flood = null;
  }
}
