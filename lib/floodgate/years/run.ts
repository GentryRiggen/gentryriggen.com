/**
 * The flood years: who lives there, what they ask, what a flood did, and where
 * the town grows. Pure rules over a `Field`; `session.ts` runs the water, and
 * keeps the land as it was before the lever.
 */
import {
  countOf,
  dryUpTo,
  hasBoon,
  layClay,
  offerOf,
  wetAfter,
} from "../boons";
import { deepAt } from "../homes";
import { HALF, indexAt, isOnMap, N } from "../grid";
import { underOf, waterAt } from "../sim";
import type { Toys } from "../toys";
import type {
  BoonId,
  Field,
  GoalNow,
  Home,
  Offer,
  SessionEvent,
  ThingId,
  ThingPut,
  WantId,
  YearDrops,
  Years,
  YearWant,
} from "../types";
import { dice } from "../valleys/noise";
import { flowAt, kindFor, lastsFor, YEARS } from "./floods";
import { bridgePut, type Put } from "./bridge";
import { SCALE, type Plot, type YearsLand } from "./land";
import { SPARE } from "./rules";
import { sizeOf } from "./seeds";
import { digFor, goalOf, Thirst, THIRSTY } from "./wants";

/** A cart of earth, and how much more a better one brings. */
const EARTH = 380;
const BIGGER_CART = 0.4;
/** After a home got wet there is this much more, a few times. */
const COMFORT = 0.15;
const MOST_COMFORT = 4;
/** What a blast costs, and how dear stone is. */
const BLAST = 0.06;
const STONE_COSTS = 3;
/** What digging in the valley's own ground can add in a year, of a cart. */
const FROM_THE_LAND = 0.25;
/** Lost so often, and they offer to mop up. */
export const MOPS_AFTER = 3;
/** How fast the first flood wears walls. */
const FURY = 0.02;
/** Houses that stand there when the game begins. */
const TO_BEGIN = 3;
/** Who comes with something to keep dry, and who with a want. */
const FOLK_HOME = 14;
const FOLK_WANT = 8;
/** So many more, every year, for each want that was met. */
export const THANKS = 3;
/** More than this stood there in the last flood: that is where it runs. */
const SOAKED = 0.1;
/** Nobody asks how far away it ran beyond this. */
const FAR = 18;
/** Steps between two looks at where it runs. */
const LOOKS = 6;
/** So far beside the river they leave a new bridge. */
const BESIDE = [7, 9, 11, 13] as const;
/** One plain ditch brings water up to plots no higher than this, and only so
 * far down the valley for each unit it has to climb over the river. */
const LEADS = { high: 3, top: -7, fall: 7 };
/** How far up the river such a ditch begins, and how near a home it may go. */
const DITCH = 12;
const GARDEN = 5;
/** Two to choose from aren't next door to each other, if it can be helped. */
const APART = 8;
/** Water has gone under the bridge. */
const UNDER = 0.25;

const COMES: readonly ThingId[] = [
  "bakery",
  "shop",
  "school",
  "museum",
  "bandstand",
  "greenhouse",
  "windmill",
  "clocktower",
  "barn",
  "bigwheel",
];

/** All that says how a game stands, without the land. */
export interface YearsHad {
  readonly seed: number;
  readonly year: number;
  readonly past: readonly YearDrops[];
  readonly boons: readonly BoonId[];
  /** Which plot each newcomer took, and what they built or wanted there. */
  readonly grown: readonly Newcomer[];
  /** Who came on top of that, and where the bridge was put. */
  readonly thanks?: number;
  readonly bridge?: Put;
  /** How far this year has got; not said: it only begins. */
  readonly now?: {
    readonly earthLeft: number;
    readonly landLeft: number;
    readonly tries: number;
    readonly wet: number;
  };
}
export type Newcomer =
  | { readonly plot: number; readonly thing: ThingId }
  /** The bridge has no plot: -1. */
  | { readonly plot: number; readonly want: WantId };
export const newHad = (seed: number): YearsHad => ({
  seed,
  year: 1,
  past: [],
  boons: [],
  grown: [],
});

const riskOf = (plot: Plot): 0 | 1 | 2 =>
  plot.high < 2 ? 2 : plot.high < 3 ? 1 : 0;

const homeAt = (plot: Plot, thing: ThingId, folk: number): Home => ({
  thing,
  x: plot.x,
  z: plot.z,
  yaw: plot.yaw,
  folk,
  isWet: false,
});

export const putOf = (one: {
  thing: ThingId;
  x: number;
  z: number;
  yaw: number;
}): ThingPut => ({
  kind: one.thing,
  x: one.x,
  z: one.z,
  yaw: one.yaw,
  size: one.thing === "house" ? 1.12 * SCALE : SCALE,
});

/** What stands in the middle of a want, if it isn't drawn with it. */
const inMiddle = ({ id, x, z }: Pick<YearWant, "id" | "x" | "z">) =>
  id === "moat" ? [{ kind: "castle" as const, x, z, size: 0.46 }] : [];

/** Everybody who lives there. */
export const folkIn = ({ homes, wants, thanks }: Years): number =>
  homes.reduce((sum, home) => sum + home.folk, 0) +
  // The pond was there before anybody.
  (wants.length - 1) * FOLK_WANT +
  thanks;

/** What a want needs watched: its thirst, and how it looks on the land. */
interface Watch {
  readonly want: YearWant;
  /** Null for the bridge. */
  readonly thirst: Thirst | null;
  readonly goal: GoalNow | null;
}

/** Somebody has come: what goes up, and where. */
export interface Arrival {
  readonly put: ThingPut | null;
  readonly goal: GoalNow | null;
  readonly want: WantId | null;
  readonly x: number;
  readonly z: number;
}

/** One plain ditch from the river can bring water to this plot: it isn't too
 * high, and the old channel doesn't lie between and swallow it. */
function canLead({ riverX, oldX }: YearsLand, p: Plot): boolean {
  if (p.high > LEADS.high || p.z - LEADS.top < p.high * LEADS.fall)
    return false;
  const off = p.x - riverX(p.z);
  const old = oldX(p.z) - riverX(p.z);
  return off * old < 0 || Math.abs(off) < Math.abs(old);
}

type Place = { readonly x: number; readonly z: number };
/** How far a ditch to this place, and for a mill off again, stays from every
 * home: nobody should have to dig through somebody's garden. */
function roomFor(
  { riverX }: YearsLand,
  want: WantId,
  { x, z }: Place,
  homes: readonly Place[]
): number {
  const ways = [Math.max(LEADS.top, z - DITCH)];
  if (want === "wheel") ways.push(Math.min(HALF - 4, z + DITCH));
  let room = Infinity;
  for (const end of ways)
    for (let k = 0; k <= 1; k += 0.05)
      for (const home of homes) {
        const px = x + (riverX(end) - x) * k;
        const pz = z + (end - z) * k;
        room = Math.min(room, Math.hypot(home.x - px, home.z - pz));
      }
  return room;
}

export class YearsRun {
  readonly now: Years;
  private wetFor: number[] = [];
  private landLeft = 0;
  private offered: readonly BoonId[] = [];
  private grown: Newcomer[];
  private readonly watches: Watch[] = [];
  /** The most that stood on each plot in the last flood, and everywhere. */
  private soak: number[];
  private readonly ran = new Float32Array(N * N);
  private looked = 0;
  /** Water went under the bridge in this one. */
  private hasGoneUnder = false;
  private readonly bridge: Put;
  private readonly roll: () => number;

  constructor(
    private readonly land: YearsLand,
    had: YearsHad,
    /** How big the first flood is, in gates. */
    private readonly size = sizeOf(had.seed)
  ) {
    const { seed, year } = had;
    // Its own dice each year, so a game taken up again goes on the same.
    this.roll = dice(seed * 101 + year);
    this.grown = [...had.grown];
    this.soak = land.plots.map(() => 0);
    this.bridge = had.bridge ?? {
      x: land.bridge.x,
      z: land.bridge.z,
      yaw: land.bridge.yaw ?? 0,
    };
    const first = firstPlots(land, seed);
    const homes = [
      ...first.map((n) => homeAt(land.plots[n], "house", 6)),
      ...had.grown.flatMap((one) =>
        "thing" in one
          ? [homeAt(land.plots[one.plot], one.thing, FOLK_HOME)]
          : []
      ),
    ];
    this.want("pond", land.pond, year === 1);
    had.grown.forEach((one, i) => {
      if ("thing" in one) return;
      const at = one.want === "bridge" ? this.bridge : land.plots[one.plot];
      this.want(one.want, at, i === year - 2);
    });
    this.now = {
      seed,
      year,
      stage: year > YEARS ? "end" : "build",
      flood: kindFor(seed, year),
      left: 0,
      lasts: lastsFor(kindFor(seed, year)),
      earthLeft: 0,
      cart: 0,
      tries: 0,
      wet: 0,
      homes,
      wants: this.watches.map(({ want }) => want),
      thanks: had.thanks ?? 0,
      got: null,
      past: [...had.past],
      offers: null,
      boons: [...had.boons],
    };
    this.load();
    if (!had.now) return;
    const { earthLeft, landLeft, tries, wet } = had.now;
    Object.assign(this.now, { earthLeft, tries, wet });
    this.landLeft = landLeft;
  }

  /** Somebody wants something of the river from now on. */
  private want(
    id: WantId,
    { x, z }: { readonly x: number; readonly z: number },
    isNew: boolean
  ): Watch {
    const want = { id, x, z, part: 0, isMet: false, isNew };
    const watch: Watch =
      id === "bridge"
        ? { want, thirst: null, goal: null }
        : {
            want,
            thirst: new Thirst(id, { x, z }),
            goal: { goal: goalOf(id, x, z), part: 0, isDone: false },
          };
    this.watches.push(watch);
    return watch;
  }
  /** As they are drawn, for the session. */
  get goals(): readonly GoalNow[] {
    return this.watches.flatMap(({ goal }) => (goal ? [goal] : []));
  }
  /** The hollows they dug for the water, on a land just made. */
  digIn(field: Field): void {
    for (const { want } of this.watches)
      if (want.id !== "bridge" && want.id !== "pond")
        digFor(field, want.id, want.x, want.z);
  }
  /** The player has put the bridge there. */
  bridgeIs({ x, z, yaw }: Put): void {
    Object.assign(this.bridge, { x, z, yaw });
    const watch = this.watches.find(({ want }) => want.id === "bridge");
    if (watch) Object.assign(watch.want, { x, z });
  }

  get had(): YearsHad {
    const { seed, year, past, boons, earthLeft, tries, wet } = this.now;
    return {
      seed,
      year,
      past: [...past],
      boons: [...boons],
      grown: [...this.grown],
      thanks: this.now.thanks,
      ...(this.now.wants.some(({ id }) => id === "bridge") && {
        bridge: { ...this.bridge },
      }),
      now: { earthLeft, landLeft: this.landLeft, tries, wet },
    };
  }

  /** What stands there because of how the game has gone. */
  things(): readonly ThingPut[] {
    const hasBridge = this.now.wants.some(({ id }) => id === "bridge");
    return [
      ...this.now.homes.map(putOf),
      ...this.now.wants.flatMap(inMiddle),
      ...(hasBridge ? [bridgePut(this.bridge)] : []),
    ];
  }

  /** The year's earth comes. */
  private load(): void {
    const { now } = this;
    now.cart = EARTH * (1 + BIGGER_CART * countOf(now.boons, "cart"));
    now.earthLeft = now.cart;
    this.landLeft = now.cart * FROM_THE_LAND * this.spade;
  }
  private get spade(): number {
    return hasBoon(this.now.boons, "spade") ? 2 : 1;
  }

  /** Nothing can be built: a flood is on, or something is to be picked. */
  get isBusy(): boolean {
    return this.now.stage !== "build";
  }

  // ---- The flood

  start(field: Field): SessionEvent[] {
    const { now } = this;
    if (now.stage !== "build") return [];
    now.stage = "flood";
    now.lasts = now.left = lastsFor(now.flood);
    now.tries++;
    now.got = null;
    this.soak = this.soak.map(() => 0);
    this.ran.fill(0);
    this.hasGoneUnder = false;
    for (const { want, thirst, goal } of this.watches) {
      want.part = 0;
      want.isMet = false;
      thirst?.forget();
      if (goal) Object.assign(goal, { part: 0, isDone: false });
    }
    this.wetFor = now.homes.map(() => 0);
    for (const home of now.homes) home.isWet = false;
    underOf(field).fury = FURY * now.year ** 1.6;
    return [
      { kind: "flood", n: now.year },
      { kind: "surge", size: Math.min(1, 0.45 + now.year * 0.09) },
    ];
  }

  /** A stream for the title, in gates. */
  private stream = 0;
  idle(): void {
    this.stream = 0.9;
  }

  get flow(): number {
    const { stage, flood, year, lasts, left } = this.now;
    if (stage !== "flood") return this.stream;
    return flowAt(flood, this.size, year, lasts - left);
  }

  step(field: Field, toys: Toys, dt: number): SessionEvent[] {
    const { now } = this;
    if (now.stage !== "flood") return [];
    const events: SessionEvent[] = [];
    const most = dryUpTo(now.boons);
    const after = wetAfter(now.boons);
    now.homes.forEach((home, i) => {
      if (home.isWet) return;
      this.wetFor[i] = deepAt(field, home, 1) > most ? this.wetFor[i] + dt : 0;
      if (this.wetFor[i] <= after && toys.isUp(home)) return;
      home.isWet = true;
      const n = now.homes.filter((one) => one.isWet).length;
      events.push({ kind: "home-wet", x: home.x, z: home.z, n });
    });
    this.land.plots.forEach((plot, i) => {
      this.soak[i] = Math.max(this.soak[i], deepAt(field, plot, 1));
    });
    if (this.looked++ % LOOKS === 0)
      for (let i = 0; i < N * N; i++)
        if (field.water[i] > this.ran[i]) this.ran[i] = field.water[i];
    events.push(...this.watchWants(field, toys, dt));
    now.left = Math.max(0, now.left - dt);
    if (now.left === 0) events.push(...this.see());
    return events;
  }

  private watchWants(field: Field, toys: Toys, dt: number): SessionEvent[] {
    const { now, bridge } = this;
    const events: SessionEvent[] = [];
    for (const { want, thirst, goal } of this.watches) {
      if (want.isMet || want.part < 0) continue;
      if (!thirst) {
        if (waterAt(field, bridge.x, bridge.z) > UNDER)
          this.hasGoneUnder = true;
        want.part = toys.isUp(bridge)
          ? Math.min(0.95, 1 - now.left / now.lasts)
          : -1;
        continue;
      }
      want.part = thirst.look(field, dt);
      want.isMet = want.part >= 1;
      if (!goal) continue;
      goal.part = want.part;
      goal.isDone = want.isMet;
      if (want.isMet) events.push({ kind: "goal", goal: goal.goal });
    }
    return events;
  }

  private see(): SessionEvent[] {
    const { now } = this;
    const isDry = now.homes.every((home) => !home.isWet);
    if (!isDry) now.wet++;
    now.stage = "seen";
    for (const { want, thirst } of this.watches) {
      if (thirst || want.part < 0) continue;
      want.isMet = this.hasGoneUnder;
      want.part = want.isMet ? 1 : 0;
    }
    const met = now.wants.filter(({ isMet }) => isMet).length;
    now.got = {
      isDry,
      isAsked: met === now.wants.length,
      isSpare: now.earthLeft >= now.cart * SPARE,
      more: isDry ? met * THANKS : 0,
    };
    return [{ kind: "seen", drops: dropsOf(now) }];
  }

  /** As it was before the lever; a bit more earth if anybody got wet. */
  rewind(was: { earthLeft: number; landLeft: number }): void {
    const { now } = this;
    const isLost = now.homes.some((home) => home.isWet);
    // Called back before the end, it counts as a go all the same.
    if (isLost && now.stage === "flood") now.wet++;
    now.stage = "build";
    now.left = 0;
    now.got = null;
    now.earthLeft = was.earthLeft;
    this.landLeft = was.landLeft;
    if (isLost && now.wet <= MOST_COMFORT) now.earthLeft += now.cart * COMFORT;
  }

  /** All the earth of the year, and the help that came for getting wet. */
  clear(): void {
    this.load();
    const { now } = this;
    now.earthLeft += now.cart * COMFORT * Math.min(MOST_COMFORT, now.wet);
    now.stage = "build";
    now.got = null;
    for (const home of now.homes) home.isWet = false;
  }

  get kept(): { earthLeft: number; landLeft: number } {
    return { earthLeft: this.now.earthLeft, landLeft: this.landLeft };
  }

  // ---- The next year

  /** This year is done with: where shall they build? */
  goOn(): SessionEvent[] {
    const { now } = this;
    if (!canGoOn(now)) return [];
    now.past.push(dropsOf(now));
    now.thanks += now.got?.more ?? 0;
    for (const home of now.homes) home.isWet = false;
    if (now.year === YEARS) {
      now.stage = "end";
      now.year++;
      const drops = now.past.reduce<number>((sum, n) => sum + n, 0);
      return [{ kind: "years-over", folk: folkIn(now), drops }];
    }
    now.stage = "grow";
    now.offers = this.makeOffers();
    return [{ kind: "offer", offers: now.offers }];
  }

  /**
   * Who would like to move in. Somebody builds right where this flood ran, and
   * somebody wants the river brought to where it didn't: so whoever they pick,
   * the same ditches and walls won't do next year.
   */
  private makeOffers(): readonly Offer[] {
    const { now, land, roll } = this;
    const { plots } = land;
    const mixed = <T>(list: readonly T[]): T[] =>
      list
        .map((one) => ({ one, at: roll() }))
        .sort((a, b) => a.at - b.at)
        .map(({ one }) => one);
    const isTaken = (p: Plot) =>
      [...now.homes, ...now.wants].some((h) => h.x === p.x && h.z === p.z);
    const free = mixed(plots.flatMap((p, n) => (isTaken(p) ? [] : [n])));
    // The deepest first: there it will surely come again.
    const wet = free
      .filter((n) => this.soak[n] > SOAKED)
      .sort((a, b) => this.soak[b] - this.soak[a]);
    // And the furthest from it: there it won't come by itself.
    const away = (n: number) => this.awayFrom(plots[n]);
    const dry = free
      .filter((n) => this.soak[n] <= SOAKED)
      .sort((a, b) => away(b) - away(a));
    const things = mixed(
      COMES.filter((c) => now.homes.every((h) => h.thing !== c))
    );
    const wants = mixed<WantId>(
      [...THIRSTY, "bridge" as const].filter((id) =>
        now.wants.every((one) => one.id !== id)
      )
    );
    const boons = offerOf(now.boons, this.offered, roll);
    this.offered = boons;
    const offers: Offer[] = [];
    const add = (
      one: Pick<Offer, "thing" | "want" | "folk">,
      at: Put
    ): void => {
      const boon = boons[offers.length % boons.length];
      offers.push({ ...one, x: at.x, z: at.z, yaw: at.yaw, boon });
    };
    const addHome = (): boolean => {
      // Where it ran, but not in the way of water somebody wants; else as
      // near to it as there is.
      const isClear = (one: number) =>
        offers.every(
          ({ x, z }) => Math.hypot(plots[one].x - x, plots[one].z - z) > APART
        ) &&
        now.wants.every(
          ({ id, x, z }) =>
            id === "bridge" ||
            roomFor(land, id, { x, z }, [plots[one]]) > GARDEN
        );
      const n =
        wet.find(isClear) ??
        [...dry].reverse().find(isClear) ??
        wet[0] ??
        dry[0];
      if (n === undefined) return false;
      for (const list of [dry, wet])
        if (list.includes(n)) list.splice(list.indexOf(n), 1);
      const thing = things.pop() ?? "house";
      add({ thing, want: null, folk: FOLK_HOME }, plots[n]);
      return true;
    };
    const addWant = (): boolean => {
      const want = wants.shift();
      if (!want) return false;
      const isBridge = want === "bridge";
      // Where the water didn't come by itself, if there is such a place.
      const may = [...dry, ...wet].filter((one) => canLead(land, plots[one]));
      const room = (one: number) => roomFor(land, want, plots[one], now.homes);
      const n = isBridge
        ? undefined
        : (may.find((one) => room(one) > GARDEN) ??
          may.sort((a, b) => room(b) - room(a))[0]);
      if (!isBridge && n === undefined) return false;
      for (const list of [dry, wet])
        if (n !== undefined && list.includes(n))
          list.splice(list.indexOf(n), 1);
      const at = n === undefined ? this.besideRiver() : plots[n];
      add({ thing: isBridge ? "bridge" : null, want, folk: FOLK_WANT }, at);
      return true;
    };
    addWant();
    addHome();
    for (let k = 0; k < 3 && offers.length < 3; k++)
      if (!(roll() < 0.6 ? addWant() : addHome())) addHome();
    // From left to right, as their signs stand in the picture.
    return offers.sort((a, b) => a.x - b.x);
  }

  /** How far from there the last flood ran. */
  private awayFrom({ x, z }: { readonly x: number; readonly z: number }) {
    let near = FAR;
    for (let dz = -FAR; dz <= FAR; dz++)
      for (let dx = -FAR; dx <= FAR; dx++) {
        const off = Math.hypot(dx, dz);
        if (off >= near || !isOnMap(x + dx, z + dz)) continue;
        if (this.ran[indexAt(x + dx, z + dz)] > SOAKED) near = off;
      }
    return near;
  }
  /** A new bridge lies on the bank: over what it goes is for the player to
   * say, and near the town they see it. */
  private besideRiver(): Put {
    const { bridge, riverX } = this.land;
    const spots = [0, 6, -6, 12].flatMap((dz) =>
      BESIDE.flatMap((off) =>
        [1, -1].map((side) => {
          const z = bridge.z + dz;
          return { x: riverX(z) + off * side, z, yaw: Math.PI / 2 };
        })
      )
    );
    const isFree = ({ x, z }: Put) =>
      Math.abs(x) < HALF - 8 &&
      this.land.plots.every((p) => Math.hypot(p.x - x, p.z - z) > 4) &&
      Math.hypot(this.land.pond.x - x, this.land.pond.z - z) > 7;
    const free = spots.filter(isFree);
    return free.find((at) => this.awayFrom(at) > 3) ?? free[0] ?? spots[0];
  }

  /** They build there, and the next year begins. */
  pick(n: number, field: Field): Arrival | null {
    const { now, land } = this;
    const offer = now.offers?.[n];
    if (now.stage !== "grow" || !offer) return null;
    const { x, z, yaw, thing, want } = offer;
    const plot = land.plots.findIndex((p) => p.x === x && p.z === z);
    for (const one of now.wants) one.isNew = false;
    let put: ThingPut | null = null;
    let goal: GoalNow | null = null;
    if (want) {
      this.grown.push({ plot: want === "bridge" ? -1 : plot, want });
      const watch = this.want(want, offer, true);
      now.wants.push(watch.want);
      ({ goal } = watch);
      [put = null] = inMiddle(watch.want);
      if (want === "bridge") {
        this.bridgeIs({ x, z, yaw });
        put = bridgePut(this.bridge);
      }
    } else if (thing) {
      const home: Home = { thing, x, z, yaw, folk: offer.folk, isWet: false };
      now.homes.push(home);
      this.grown.push({ plot, thing });
      put = putOf(home);
    }
    now.boons.push(offer.boon);
    if (offer.boon === "clay") layClay(field);
    now.offers = null;
    now.year++;
    now.flood = kindFor(now.seed, now.year);
    now.lasts = lastsFor(now.flood);
    now.tries = now.wet = 0;
    now.got = null;
    now.stage = "build";
    this.load();
    return { put, goal, want, x, z };
  }

  // ---- The earth

  /** Pays for a blast, less for a small one; null if there isn't enough. */
  payBlast(size: number): number | null {
    const cost = this.now.cart * BLAST * size;
    if (this.now.earthLeft < cost) return null;
    this.now.earthLeft -= cost;
    return cost;
  }

  /** Gives back what it cost. */
  pay(earth: number, isStone: boolean): number {
    const { now } = this;
    const dear = isStone && !hasBoon(now.boons, "masons") ? STONE_COSTS : 1;
    const cost = Math.min(now.earthLeft, earth * dear);
    now.earthLeft -= cost;
    return cost;
  }

  /**
   * Dug earth goes back in the cart. What was piled comes back whole; the
   * valley's own ground gives only so much, or the hill would be a free dam.
   */
  gather(earth: number, isHeap: boolean): { got: number; fromLand: number } {
    const got = isHeap ? earth : Math.min(earth * this.spade, this.landLeft);
    if (!isHeap) this.landLeft -= got;
    this.now.earthLeft += got;
    return { got, fromLand: isHeap ? 0 : got };
  }

  /** A swipe is taken back: so is what it cost, and what it brought. */
  refund(spent: number, dugOut: number): void {
    this.now.earthLeft = Math.max(0, this.now.earthLeft + spent);
    this.landLeft += dugOut;
  }
}

/** They are all dry, or it has been tried often enough. */
export const canGoOn = ({ stage, got, wet }: Years): boolean =>
  stage === "seen" && (got?.isDry === true || wet >= MOPS_AFTER);

/** A town that got wet has none, however well the rest went. */
export function dropsOf({ got }: Years): YearDrops {
  if (!got?.isDry) return 0;
  return (1 + (got.isAsked ? 1 : 0) + (got.isSpare ? 1 : 0)) as YearDrops;
}

/** Two low ones and one on the slope, close together. */
function firstPlots(land: YearsLand, seed: number): readonly number[] {
  const roll = dice(seed * 7 + 1);
  const { plots } = land;
  const low = plots.flatMap((p, n) => (riskOf(p) === 2 ? [n] : []));
  const from = low[Math.floor(roll() * low.length)] ?? 0;
  const near = (n: number): number =>
    Math.hypot(plots[n].x - plots[from].x, plots[n].z - plots[from].z);
  const rest = plots
    .map((_, n) => n)
    .filter((n) => n !== from && riskOf(plots[n]) > 0)
    .sort((a, b) => near(a) - near(b));
  return [from, ...rest.slice(0, TO_BEGIN - 1)];
}
