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
import { average, cellsIn } from "../goals";
import { deepAt } from "../homes";
import { underOf } from "../sim";
import type { Toys } from "../toys";
import type {
  BoonId,
  Field,
  Home,
  Offer,
  SessionEvent,
  ThingId,
  ThingPut,
  YearAsk,
  YearDrops,
  Years,
} from "../types";
import { dice } from "../valleys/noise";
import { flowAt, kindFor, lastsFor, YEARS } from "./floods";
import { SCALE, type Plot, type YearsLand } from "./land";
import { SPARE } from "./rules";
import { sizeOf } from "./seeds";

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
const FROM_THE_LAND = 0.5;
/** Lost so often, and they offer to mop up. */
export const MOPS_AFTER = 3;
/** How fast the first flood wears walls. */
const FURY = 0.02;
/** A pond is full once it has been so for a moment. */
const FILLS_IN = 0.8;
const POND_DEEP = 0.55;
/** Houses that stand there when the game begins. */
const TO_BEGIN = 3;
const FOLK_BY_RISK = [6, 10, 16] as const;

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
/** What they put by the river, of all places. */
const SILLY: readonly ThingId[] = ["picnic", "stall", "tent", "washing"];

/** All that says how a game stands, without the land. */
export interface YearsHad {
  readonly seed: number;
  readonly year: number;
  readonly past: readonly YearDrops[];
  readonly boons: readonly BoonId[];
  /** Which plot each newcomer took, and what they built there. */
  readonly grown: readonly { readonly plot: number; readonly thing: ThingId }[];
  /** How far this year has got; not said: it only begins. */
  readonly now?: {
    readonly earthLeft: number;
    readonly landLeft: number;
    readonly tries: number;
    readonly wet: number;
  };
}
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

export const folkIn = (homes: readonly Home[]): number =>
  homes.reduce((sum, home) => sum + home.folk, 0);

export class YearsRun {
  readonly now: Years;
  private wetFor: number[] = [];
  private fullFor = 0;
  private landLeft = 0;
  private offered: readonly BoonId[] = [];
  private grown: { plot: number; thing: ThingId }[];
  private readonly pondCells: readonly number[];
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
    this.pondCells = cellsIn({ ...land.pond, r: land.pond.r * 0.6 });
    const first = firstPlots(land, seed);
    const homes = [
      ...first.map((n) => homeAt(land.plots[n], "house", 6)),
      ...had.grown.map(({ plot, thing }) => {
        const at = land.plots[plot];
        return homeAt(at, thing, FOLK_BY_RISK[riskOf(at)]);
      }),
    ];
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
      ask: askFor(land, seed, year),
      part: 0,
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

  get had(): YearsHad {
    const { seed, year, past, boons, earthLeft, tries, wet } = this.now;
    return {
      seed,
      year,
      past: [...past],
      boons: [...boons],
      grown: [...this.grown],
      now: { earthLeft, landLeft: this.landLeft, tries, wet },
    };
  }

  /** What stands there because of how the game has gone. */
  things(): readonly ThingPut[] {
    return [...this.now.homes.map(putOf), ...this.silly()];
  }
  silly(): readonly ThingPut[] {
    const { ask } = this.now;
    if (ask.kind !== "dry") return [];
    return [{ kind: ask.of, x: ask.at.x, z: ask.at.z, yaw: 0.4, size: 0.9 }];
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
    now.part = 0;
    now.got = null;
    this.fullFor = 0;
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
    this.watchAsk(field, toys, dt);
    now.left = Math.max(0, now.left - dt);
    if (now.left === 0) events.push(...this.see());
    return events;
  }

  private watchAsk(field: Field, toys: Toys, dt: number): void {
    const { now } = this;
    const { ask } = now;
    const gone = 1 - now.left / now.lasts;
    if (ask.kind === "fill") {
      if (now.part >= 1) return;
      const deep = average(field.water, this.pondCells) / ask.need;
      this.fullFor = deep >= 1 ? this.fullFor + dt : 0;
      const best = Math.max(now.part, Math.min(0.95, deep));
      now.part = this.fullFor >= FILLS_IN ? 1 : best;
      return;
    }
    // Lost once is lost: under 0.
    if (now.part < 0) return;
    const isLost =
      !toys.isUp(ask.at) ||
      (ask.kind === "dry" && deepAt(field, ask.at, 0.8) > dryUpTo([]));
    now.part = isLost ? -1 : gone;
  }

  private see(): SessionEvent[] {
    const { now } = this;
    const isDry = now.homes.every((home) => !home.isWet);
    if (!isDry) now.wet++;
    now.stage = "seen";
    // What had to last has lasted.
    if (now.ask.kind !== "fill" && now.part >= 0) now.part = 1;
    now.got = {
      isDry,
      isAsked: now.part >= 1,
      isSpare: now.earthLeft >= now.cart * SPARE,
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
    now.part = 0;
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
    now.part = 0;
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
    for (const home of now.homes) home.isWet = false;
    if (now.year === YEARS) {
      now.stage = "end";
      now.year++;
      const drops = now.past.reduce<number>((sum, n) => sum + n, 0);
      return [{ kind: "years-over", folk: folkIn(now.homes), drops }];
    }
    now.stage = "grow";
    now.offers = this.makeOffers();
    return [{ kind: "offer", offers: now.offers }];
  }

  /** One place by the river, one on the slope, one up the hill, if there are. */
  private makeOffers(): readonly Offer[] {
    const { now, land, roll } = this;
    const isTaken = (p: Plot) =>
      now.homes.some((h) => h.x === p.x && h.z === p.z);
    const free = land.plots.filter((p) => !isTaken(p));
    const picked: Plot[] = [];
    for (const risk of [2, 1, 0] as const) {
      const some = free.filter((p) => riskOf(p) === risk);
      if (some.length) picked.push(some[Math.floor(roll() * some.length)]);
    }
    for (const p of free) {
      if (picked.length >= 3) break;
      if (!picked.includes(p)) picked.push(p);
    }
    const boons = offerOf(now.boons, this.offered, roll);
    this.offered = boons;
    const left = COMES.filter((c) => now.homes.every((h) => h.thing !== c));
    const from = Math.floor(roll() * left.length);
    // From left to right, as their signs stand in the picture.
    picked.sort((a, b) => a.x - b.x);
    return picked.map((plot, i) => {
      const risk = riskOf(plot);
      return {
        thing: left[(from + i * 3) % left.length] ?? "house",
        x: plot.x,
        z: plot.z,
        yaw: plot.yaw,
        folk: FOLK_BY_RISK[risk],
        boon: boons[i % boons.length],
        risk,
      };
    });
  }

  /** They build there, and the next year begins. */
  pick(n: number, field: Field): readonly ThingPut[] | null {
    const { now, land } = this;
    const offer = now.offers?.[n];
    if (now.stage !== "grow" || !offer) return null;
    const home: Home = {
      thing: offer.thing,
      x: offer.x,
      z: offer.z,
      yaw: offer.yaw,
      folk: offer.folk,
      isWet: false,
    };
    now.homes.push(home);
    const plot = land.plots.findIndex(
      (p) => p.x === offer.x && p.z === offer.z
    );
    this.grown.push({ plot, thing: offer.thing });
    now.boons.push(offer.boon);
    if (offer.boon === "clay") layClay(field);
    now.offers = null;
    now.year++;
    now.flood = kindFor(now.seed, now.year);
    now.lasts = lastsFor(now.flood);
    now.ask = askFor(land, now.seed, now.year);
    now.part = now.tries = now.wet = 0;
    now.got = null;
    now.stage = "build";
    this.load();
    return [putOf(home), ...this.silly()];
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

/** Year one asks for nothing hard: they are still finding their feet. */
function askFor(land: YearsLand, seed: number, year: number): YearAsk {
  const roll = dice(seed * 13 + year * 7);
  const turn = (seed + year) % 3;
  const { bridge, pond, riverX } = land;
  const pondAsk: YearAsk = {
    kind: "fill",
    at: { ...pond },
    need: POND_DEEP,
  };
  if (year === 1 || turn === 0) return pondAsk;
  if (turn === 1)
    return { kind: "bridge", at: { x: bridge.x, z: bridge.z, r: 3 } };
  const spot = sillySpot(land, roll);
  return spot
    ? {
        kind: "dry",
        at: spot,
        of: SILLY[Math.floor(roll() * SILLY.length)],
      }
    : { kind: "bridge", at: { x: riverX(bridge.z), z: bridge.z, r: 3 } };
}

/** On the bank, where nobody in their right mind would put it. */
function sillySpot(
  { plots, pond, riverX, bridge }: YearsLand,
  roll: () => number
): { x: number; z: number; r: number } | null {
  for (let k = 0; k < 40; k++) {
    const z = 4 + roll() * 46;
    const x = riverX(z) + (roll() < 0.5 ? -1 : 1) * (4.6 + roll() * 2);
    const isFree =
      plots.every((p) => Math.hypot(p.x - x, p.z - z) > 4.4) &&
      Math.hypot(x - pond.x, z - pond.z) > pond.r + 4 &&
      Math.abs(z - bridge.z) > 5;
    if (isFree) return { x, z, r: 1.6 };
  }
  return null;
}
