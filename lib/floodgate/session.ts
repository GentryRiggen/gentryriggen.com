/** One valley being played: the rules, with no picture. */
import { HALF, indexAt, isOnMap } from "./grid";
import { stepFinds } from "./finds";
import {
  cellsIn,
  sleepAgain,
  stepGoals,
  watchGoal,
  type GoalWatch,
} from "./goals";
import { DareRun } from "./dare";
import { bankAhead, isNearWater, JOINS, waterAhead, type At } from "./join";
import {
  blast,
  brush,
  createField,
  isTooHard,
  layLand,
  putBack,
  settleAt,
  underOf,
  Water,
} from "./sim";
import {
  newStroke,
  startStroke,
  strokeTo,
  type Shaping,
  type Stroke,
} from "./stroke";
import { Tank } from "./tank";
import { NOTHING_HAD, rankOf } from "./town";
import { Toys } from "./toys";
import { Undos } from "./undo";
import { dareOf } from "./dares";
import { newTown, thingsOf, TownRun } from "./townRun";
import { makeLand } from "./years/land";
import { spanNear, type Put } from "./years/bridge";
import { folkIn, YearsRun, type YearsHad } from "./years/run";
import { digFor } from "./years/wants";

import { dryUp, Snap } from "./years/snap";
import { STUFF } from "./types";
import type {
  DareId,
  FindId,
  Gate,
  Gift,
  GoalNow,
  Mode,
  Session,
  SessionEvent,
  Tool,
  TownHad,
  TownNow,
  Valley,
  ValleyId,
} from "./types";
import { VALLEYS } from "./valleys";

const DT = 1 / 60;
/** Lava is let go in a flood too, but it is no wave: at most this many gates. */
const MOST_LAVA = 4;
/** Less earth than this moved is no swipe. */
const A_SWIPE = 2;
/** The whole of a year can be taken back, swipe by swipe. */
const YEARS_UNDOS = 60;
/** Goals and finds are looked at this often, in steps. */
const LOOK_EVERY = 5;
export const REACH = { dig: 3, pile: 3.2, stone: 2.6, boom: 6 } as const;
/** The finest hand there is, close by: this much of each reach. */
export const FINEST = 0.4;

interface Had {
  readonly goals: readonly string[];
  readonly finds: readonly FindId[];
  /** What has been done for the town; not said: nothing yet. */
  readonly town?: TownHad;
}

/** What only the rules need to know about a session. */
interface Behind {
  water: Water;
  readonly toys: Toys;
  readonly goals: readonly GoalWatch[];
  run: YearsRun | null;
  /** As it was before the lever, and as the year began. */
  before: { readonly snap: Snap; readonly kept: YearsRun["kept"] } | null;
  dawn: Snap | null;
  /** The bridge is in the hand, and came from there. */
  bridgeFrom: Put | null;
  /** In play: it grows, asks for things and mends itself. */
  readonly town: TownRun | null;
  dare: DareRun | null;
  tank: Tank;
  readonly undos: Undos;
  /** Steps since it was opened or put back. */
  tick: number;
  /** What comes through the gate, on its way to where the lever is. */
  flow: number;
  /** Where the finger was. */
  finger: { x: number; z: number } | null;
  /** Near water a ditch waits a moment to see which way it goes: where it has
   * been. Null: it has begun. */
  held: { x: number; z: number }[] | null;
  /** The two ends of the stroke: where, and the height it has there. */
  began: { x: number; z: number; level: number; way: number } | null;
  /** Where the finger has been lately, to tell which way it was heading. */
  lately: { x: number; z: number }[];
  /** How far it has gone; and for how long it has been still, and where. */
  gone: number;
  still: { x: number; z: number; t: number };
  readonly stroke: Stroke;
  /** Earth this swipe has moved, and whether it has been counted as one. */
  moved: number;
  isCounted: boolean;
  hasMetRock: boolean;
  /** The finger is down, but has done nothing yet. */
  isNew: boolean;
  /** How fine the hand is, for as long as it is down: see `FINEST`. */
  size: number;
  soundAt: number;
  tooHardAt: number;
  noEarthAt: number;
  steamAt: number;
  /** Happened outside a step; told with the next one. */
  waiting: SessionEvent[];
}

const behinds = new WeakMap<Session, Behind>();

function behindOf(s: Session): Behind {
  const behind = behinds.get(s);
  if (!behind) throw new Error("Not a session from newSession");
  return behind;
}

/** The same rolls every time (mulberry32). */
function diceOf(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newSession(
  valley: ValleyId,
  mode: Mode,
  had: Had,
  dare?: DareId
): Session {
  return newSessionOf(VALLEYS[valley], mode, had, dare);
}

/** For tests: any valley. */
export function newSessionOf(
  valley: Valley,
  mode: Mode,
  had: Had,
  dare?: DareId
): Session {
  const field = createField(valley.shape, valley.sea);
  const chosen = mode === "dare" && dare ? dareOf(dare) : null;
  const town = mode === "play" ? newTown(valley.id, had.town) : null;
  const things = chosen
    ? [...(chosen.isBare ? [] : valley.things), ...(chosen.things ?? [])]
    : [...valley.things, ...(town ? thingsOf(town.plan, town.had) : [])];
  if (chosen?.land) layLand(field, chosen.land);
  const toys = new Toys(field, things, valley.sea, diceOf(1231));
  const goals = valley.goals.map((goal) =>
    // A dare may be about waking one: all of them sleep as it starts.
    watchGoal(field, goal, !chosen && had.goals.includes(goal.id))
  );
  const s: Session = {
    valley,
    mode,
    field,
    t: 0,
    gate: chosen?.gate ?? 0,
    goals: goals.map((g) => g.now),
    finds: valley.finds.map((find) => ({
      find,
      shown: 0,
      isFound: had.finds.includes(find.id),
    })),
    things: toys.things,
    years: null,
    dare: chosen
      ? {
          dare: chosen,
          stage: "on",
          swipes: 0,
          parts: chosen.wants.map(() => 0),
          why: null,
        }
      : null,
    town,
    tank: chosen?.tank ?? 0,
    surge: 0,
    undos: 0,
    toy: "duck",
    rush: 0,
  };
  behinds.set(s, {
    water: waterOf(field, valley),
    toys,
    goals,
    run: null,
    before: null,
    dawn: null,
    bridgeFrom: null,
    town: town ? new TownRun(s, town, toys, valley) : null,
    dare: s.dare
      ? new DareRun(s.dare, { field, toys, goals, finds: s.finds })
      : null,
    tank: new Tank(s, valley.tank),
    undos: new Undos(field, mode === "years" ? YEARS_UNDOS : undefined),
    tick: 0,
    flow: 0,
    finger: null,
    held: null,
    began: null,
    lately: [],
    gone: 0,
    still: { x: 0, z: 0, t: 0 },
    stroke: newStroke(),
    moved: 0,
    isCounted: false,
    hasMetRock: false,
    isNew: false,
    size: 1,
    soundAt: -1,
    tooHardAt: -9,
    noEarthAt: -9,
    steamAt: -1,
    waiting: [],
  });
  return s;
}

const waterOf = (field: Session["field"], valley: Valley): Water =>
  new Water(field, valley.sources, valley.sea, valley.gate.yaw);

/** One 1/60 s. */
export function stepSession(s: Session): SessionEvent[] {
  const b = behindOf(s);
  // The land as it was left may have been laid since the session was made.
  if (b.tick === 0) {
    b.water.touched(0, 0, 1);
    b.toys.settle();
  }
  b.tick++;
  s.t += DT;
  const events = b.waiting;
  b.waiting = [];

  const flow = b.run ? stepFlood(s, b, b.run, events) : b.tank.step(DT, events);
  // A wave comes at once; anything else swells and dies down.
  b.flow += (flow - b.flow) * (s.surge > 0 ? 12 : 3.5) * DT;
  if (Math.abs(flow - b.flow) < 0.01) b.flow = flow;
  b.water.step(b.flow, s.t, Math.min(b.flow, MOST_LAVA));

  for (const e of b.water.events) {
    if (e.kind === "burst") {
      events.push({ kind: "burst", x: e.x, z: e.z, size: e.size });
      b.dare?.heardBurst();
    } else if (e.kind === "wave") {
      events.push({ kind: "wave", size: e.size });
      b.dare?.heardWave();
    } else if (s.t - b.steamAt > 0.15) {
      b.steamAt = s.t;
      events.push({ kind: "steam", x: e.x, z: e.z });
    }
  }
  const rush = b.water.rush;
  s.rush += (rush - s.rush) * (rush > s.rush ? 4 : 1.4) * DT;

  events.push(...b.toys.step());
  if (b.town) for (const e of events) if (e.kind === "surge") b.town.hear(e);
  if (b.tick % LOOK_EVERY === 0) {
    const done = stepFinds(s.field, s.finds);
    if (s.mode === "play")
      done.unshift(...stepGoals(s.field, b.goals, LOOK_EVERY * DT));
    for (const e of done) events.push(e, ...(b.town?.hear(e) ?? []));
    if (b.town) events.push(...b.town.look(LOOK_EVERY * DT));
    if (b.dare) events.push(...b.dare.look(LOOK_EVERY * DT));
  }
  return events;
}

/** The flood years: the river as this flood has it, and the tube beside it. */
function stepFlood(
  s: Session,
  b: Behind,
  run: YearsRun,
  events: SessionEvent[]
): number {
  const { now } = run;
  events.push(...run.step(s.field, b.toys, DT));
  const isFlood = now.stage === "flood";
  s.gate = isFlood ? 2 : 0;
  s.surge = isFlood ? now.left / now.lasts : 0;
  if (isFlood) s.tank = s.surge;
  else if (now.stage === "build") s.tank = Math.min(1, s.tank + DT * 0.6);
  return run.flow;
}

/**
 * The finger is at `x`, `z` with a tool; `dt` since the last call. `size`: how
 * fine the hand is as it comes down, `FINEST` to 1. It stays so for the swipe.
 */
export function useTool(
  s: Session,
  tool: Tool,
  x: number,
  z: number,
  dt: number,
  isStart: boolean,
  size = 1
): SessionEvent[] {
  const b = behindOf(s);
  if (isStart) {
    b.held = null;
    b.size = Math.min(1, Math.max(FINEST, size));
    b.finger = null;
    b.isNew = true;
    b.isCounted = false;
  }
  if (!isOnMap(x, z)) {
    const events = endTool(s, tool);
    b.finger = null;
    return events;
  }
  if (b.run?.isBusy) return [];
  if (b.dare && !b.dare.now.dare.tools.includes(tool)) return [];
  if (tool === "toy") {
    if (!isStart) return [];
    b.toys.drop(s.toy, x, z);
    b.dare?.count();
    return [];
  }
  if (tool === "boom") return isStart ? boom(s, b, x, z) : [];
  // It may have come down off the map, or while a pick was asked for; off the
  // map and on again goes on with the same swipe.
  if (b.isNew) startSwipe(b);
  return begin(s, b, tool, x, z, dt);
}

/** How far a swipe goes before it has a way it is heading, in world units. */
const A_WAY = 4;
/** Still for so long, in seconds, no further than this: dig on right here. */
const STAYS = 0.4;
const STIRS = 0.9;
/** A swipe digs as if at this speed, in units a second, however slow it is. */
const QUICK = 40;

const wayOf = (from: At, to: At): number =>
  Math.atan2(to.z - from.z, to.x - from.x);

/** A ditch that begins just short of water begins in it. */
function begin(
  s: Session,
  b: Behind,
  tool: Shaping,
  x: number,
  z: number,
  dt: number
): SessionEvent[] {
  const reach = JOINS * b.size;
  if (!b.finger && !b.held) {
    b.gone = 0;
    b.lately = [];
    b.still = { x, z, t: 0 };
    if (tool === "dig") {
      const r = REACH.dig * b.size;
      const { ground } = s.field;
      const isIn = isNearWater(s.field, ground, { x, z }, r * 0.5);
      if (!isIn && isNearWater(s.field, ground, { x, z }, reach)) {
        b.held = [{ x, z }];
        return [];
      }
    }
  }
  if (!b.held) return swipe(s, b, tool, x, z, dt);
  const last = b.held[b.held.length - 1];
  b.gone += Math.hypot(x - last.x, z - last.z);
  b.held.push({ x, z });
  b.still.t += dt;
  const isMeant = b.gone >= A_WAY * b.size || b.still.t > STAYS;
  return isMeant ? letGo(s, b, tool) : [];
}

/** What was held back, from the water it is heading away from if there is any. */
function letGo(s: Session, b: Behind, tool: Shaping): SessionEvent[] {
  const all = b.held ?? [];
  b.held = null;
  if (!all.length) return [];
  const [from] = all;
  const to = all[all.length - 1];
  const r = REACH[tool] * b.size;
  const water =
    Math.hypot(to.x - from.x, to.z - from.z) > 1.5 * b.size
      ? waterAhead(
          s.field,
          s.field.ground,
          [],
          from,
          wayOf(to, from),
          r,
          JOINS * b.size
        )
      : null;
  b.gone = 0;
  const events: SessionEvent[] = [];
  for (const p of water ? [water, ...all] : all)
    events.push(...swipe(s, b, tool, p.x, p.z, 0));
  return events;
}

/**
 * The finger is up, and meant it: a ditch that stops just short of water or a
 * thirsty place goes on to it, a wall into the bank, at both its ends.
 */
export function endTool(s: Session, tool: Tool): SessionEvent[] {
  const b = behindOf(s);
  if (tool === "boom" || tool === "toy") return [];
  if (b.run?.isBusy) return [];
  const events = b.held ? letGo(s, b, tool) : [];
  const { finger, began, lately, stroke, size } = b;
  if (!finger || !began || b.gone < A_WAY * size) return events;
  const r = REACH[tool] * size;
  const reach = JOINS * size;
  const way = wayOf(lately[0], finger);
  if (tool === "dig") {
    const all = b.run ? b.run.goals : b.goals.map((g) => g.now);
    const thirsty = all
      .filter((g) => b.run !== null || !g.isDone)
      .map((g) => g.goal);
    const { before } = stroke;
    const to = waterAhead(s.field, before, thirsty, finger, way, r, reach);
    if (to) events.push(...swipe(s, b, tool, to.x, to.z, 0));
  } else {
    const { before, level } = stroke;
    const to = bankAhead(before, finger, way, level, r, reach);
    if (to) events.push(...swipe(s, b, tool, to.x, to.z, 0));
    const back = bankAhead(before, began, began.way, began.level, r, reach);
    if (back) {
      [stroke.x, stroke.z, stroke.level] = [began.x, began.z, began.level];
      b.finger = { x: began.x, z: began.z };
      events.push(...swipe(s, b, tool, back.x, back.z, 0));
    }
  }
  b.finger = null;
  return events;
}

function startSwipe(b: Behind): void {
  b.undos.start();
  b.toys.newSwipe();
  b.moved = 0;
  b.isNew = b.isCounted = b.hasMetRock = false;
}

function swipe(
  s: Session,
  b: Behind,
  tool: Shaping,
  x: number,
  z: number,
  dt: number
): SessionEvent[] {
  const events: SessionEvent[] = [];
  const { size } = b;
  const r = REACH[tool] * size;
  if (!b.finger) {
    startStroke(b.stroke, s.field, tool, x, z, r, size, !b.dare);
    underOf(s.field).isStoneLoose = b.stroke.isTaking;
    b.began = { x, z, level: b.stroke.level, way: 0 };
    b.lately = [];
  }
  const from = b.finger ?? { x, z };
  b.finger = { x, z };
  const far = Math.hypot(x - from.x, z - from.z);
  const steps = Math.min(60, Math.max(1, Math.ceil(far / (r * 0.4))));
  const wasOn = b.gone < A_WAY * size;
  b.gone += far;
  if (wasOn && b.began) b.began.way = wayOf({ x, z }, b.began);
  b.lately.push({ x, z });
  while (b.lately.length > 2 && isFar(b.lately[1], { x, z }, A_WAY * size))
    b.lately.shift();
  // Staying in one place goes on digging, or piling, slowly. Only going slowly
  // doesn't, or a careful hand would leave a row of holes.
  if (isFar(b.still, { x, z }, STIRS * size)) b.still = { x, z, t: 0 };
  else b.still.t += dt;
  const isStill = b.still.t > STAYS;
  const quick = b.stroke.isTaking ? 0 : Math.min(dt, far / QUICK);
  const time = isStill ? dt : quick;
  const each = (Math.min(time, 0.1) / steps) * 0.55;
  let moved = 0;
  for (let i = 1; i <= steps; i++) {
    if (tool !== "dig" && b.run && b.run.now.earthLeft <= 0) {
      events.push(...noEarth(s, b));
      break;
    }
    const px = from.x + ((x - from.x) * i) / steps;
    const pz = from.z + ((z - from.z) * i) / steps;
    if (tool === "dig" && isTooHard(s.field, px, pz))
      events.push(...metRock(s, b, px, pz));
    const cell = indexAt(px, pz);
    const isHeap = s.field.ground[cell] > s.field.first[cell] + 0.05;
    const earth =
      strokeTo(b.stroke, s.field, tool, px, pz, r) +
      brush(s.field, tool, px, pz, r, each, size);
    if (earth <= 0) {
      b.undos.mark(px, pz, r, 0, 0);
      continue;
    }
    moved += earth;
    if (tool === "dig") b.toys.nudge(px, pz, r, x - from.x, z - from.z);
    let spent = 0;
    let dugOut = 0;
    if (b.run && tool === "dig") {
      const { got, fromLand } = b.run.gather(earth, isHeap);
      spent = -got;
      dugOut = fromLand;
    } else if (b.run) spent = b.run.pay(earth, tool === "stone");
    b.undos.mark(px, pz, r, spent, dugOut);
  }
  if (moved <= 0) return events;
  b.water.touched((x + from.x) / 2, (z + from.z) / 2, far / 2 + r);
  b.moved += moved;
  // Two fingers that turn the map, or a scratch on a rock, are no swipe.
  if (!b.isCounted && b.moved > A_SWIPE * size ** 3) {
    b.isCounted = true;
    b.dare?.count();
    b.undos.keep();
    s.undos = b.undos.count;
  }
  if (moved > 0.001 && s.t - b.soundAt >= 0.125) {
    b.soundAt = s.t;
    events.push({ kind: tool === "dig" ? "dug" : "piled", x, z, size });
  }
  return events;
}

const isFar = (a: At, b: At, far: number): boolean =>
  Math.hypot(a.x - b.x, a.z - b.z) > far;

/** Once a swipe, where it first meets rock. */
function metRock(s: Session, b: Behind, x: number, z: number): SessionEvent[] {
  if (b.hasMetRock || s.t - b.tooHardAt < 1) return [];
  b.hasMetRock = true;
  b.tooHardAt = s.t;
  return [{ kind: "too-hard", x, z }];
}

/** For the ring: a dig here only scratches. */
export const isRock = (s: Session, x: number, z: number): boolean =>
  isOnMap(x, z) &&
  isTooHard(s.field, x, z) &&
  // A wall of one's own comes off.
  (s.dare !== null || s.field.stuff[indexAt(x, z)] !== STUFF.stone);

function boom(s: Session, b: Behind, x: number, z: number): SessionEvent[] {
  const { size } = b;
  const r = REACH.boom * size;
  const cost = b.run ? b.run.payBlast(size) : 0;
  if (cost === null) return noEarth(s, b);
  b.undos.start();
  blast(s.field, x, z, r);
  b.undos.mark(x, z, r * 1.8, cost, 0);
  b.undos.keep();
  s.undos = b.undos.count;
  b.water.touched(x, z, r * 2);
  b.toys.throwFrom(x, z, r);
  b.dare?.count();
  return [{ kind: "boom", x, z, size }];
}

function noEarth(s: Session, b: Behind): SessionEvent[] {
  if (s.t - b.noEarthAt < 1.5) return [];
  b.noEarthAt = s.t;
  return [{ kind: "no-earth" }];
}

/** In the flood years the gate is the game's, and in some dares it stays as it is. */
export function setGate(s: Session, gate: Gate): void {
  if (s.mode === "years" || s.dare?.dare.isGateFixed) return;
  s.gate = gate;
}

/**
 * The valley as it was when first opened, gate shut and everything asleep, so
 * it can all be woken again. What was found stays found, and the town stays. A dare lays its own
 * land again.
 */
export function putItBack(s: Session): void {
  const b = behindOf(s);
  const { field, valley } = s;
  const dare = s.dare?.dare;
  putBack(field);
  if (dare?.land) layLand(field, dare.land);
  b.water = waterOf(field, valley);
  b.town?.reset();
  b.toys.reset();
  sleepAgain(b.goals);
  s.gate = dare?.gate ?? 0;
  s.tank = dare?.tank ?? 0;
  s.surge = s.rush = s.undos = 0;
  b.undos.forget();
  startSwipe(b);
  b.tank = new Tank(s, valley.tank);
  if (s.dare)
    b.dare = new DareRun(s.dare, {
      field,
      toys: b.toys,
      goals: b.goals,
      finds: s.finds,
    });
  b.tick = 0;
  b.flow = 0;
  b.finger = b.held = null;
  b.waiting = [];
}

// ---- The flood years

/** A game of them, from where `had` left it. Lay its land on it, then `dawn`.
 * `size`: of the first flood, for trying out a new valley. */
export function newYears(had: YearsHad, size?: number): Session {
  const land = makeLand(had.seed);
  const run = new YearsRun(land, had, size);
  const valley = {
    ...land.valley,
    things: [...land.valley.things, ...run.things()],
  };
  const s = newSessionOf(valley, "years", { goals: [], finds: [] });
  const b = behindOf(s);
  b.run = run;
  run.digIn(s.field);
  (s.goals as GoalNow[]).push(...run.goals);
  s.years = run.now;
  s.town = townOf(valley, run);
  s.tank = 1;
  return s;
}

/** Who lives there, for the picture: nothing in it asks or grows by itself. */
function townOf(valley: Valley, run: YearsRun): TownNow {
  const none: Gift = { brings: "", things: [] };
  const nowhere = { x: HALF * 9, z: HALF * 9 };
  const folk = folkIn(run.now);
  return {
    plan: {
      at: valley.town,
      road: nowhere,
      goals: {},
      finds: [],
      ranks: [none, none, none, none, none],
      wishes: [],
    },
    had: NOTHING_HAD,
    folk,
    rank: rankOf(folk),
    wish: null,
  };
}

/** Only to look at: the river runs by, and no flood comes. */
export function letItRun(s: Session): void {
  behindOf(s).run?.idle();
}

/** The land of this year lies there now: what to go back to. */
export function dawn(s: Session): void {
  const b = behindOf(s);
  b.toys.settle();
  b.dawn = new Snap(s.field, b.toys);
  b.undos.forget();
  s.undos = 0;
}

/** For the save: how the game stands. */
export const yearsHad = (s: Session): YearsHad | null =>
  behindOf(s).run?.had ?? null;

/** The lever is pulled. Every swipe can still be taken back after it. */
export function letItCome(s: Session): void {
  const b = behindOf(s);
  if (!b.run || b.run.isBusy) return;
  b.before = { snap: new Snap(s.field, b.toys), kept: b.run.kept };
  b.finger = b.held = null;
  b.waiting.push(...b.run.start(s.field));
}

/** As it was before the lever, whenever it is asked for. */
export function rewind(s: Session): boolean {
  const b = behindOf(s);
  const { run, before } = b;
  const stage = s.years?.stage;
  if (!run || !before || (stage !== "flood" && stage !== "seen")) return false;
  before.snap.lay(s.field);
  if (b.toys.bridge) run.bridgeIs(b.toys.bridge);
  run.rewind(before.kept);
  stillAgain(s, b);
  b.waiting = [{ kind: "rewound" }];
  return true;
}

/** The whole year from the start: as the last flood left the land. */
export function clearYear(s: Session): boolean {
  const b = behindOf(s);
  const stage = s.years?.stage;
  if (!b.run || !b.dawn || stage === "grow" || stage === "end") return false;
  b.dawn.lay(s.field);
  if (b.toys.bridge) b.run.bridgeIs(b.toys.bridge);
  b.run.clear();
  stillAgain(s, b);
  b.undos.forget();
  s.undos = 0;
  b.waiting = [{ kind: "rewound" }];
  return true;
}

function stillAgain(s: Session, b: Behind): void {
  b.water = waterOf(s.field, s.valley);
  b.flow = 0;
  b.finger = b.held = null;
  s.gate = 0;
  s.tank = 1;
  s.surge = s.rush = 0;
  b.before = null;
}

/** The year is over. False: not yet, somebody has wet feet. */
export function goOn(s: Session): boolean {
  const b = behindOf(s);
  const events = b.run?.goOn() ?? [];
  b.waiting.push(...events);
  return events.length > 0;
}

/** Where the next one builds: one of `years.offers`. */
export function growAt(s: Session, n: number): boolean {
  const b = behindOf(s);
  const come = b.run?.pick(n, s.field);
  if (!b.run || !come) return false;
  const { put, goal, want, x, z } = come;
  dryUp(s.field);
  stillAgain(s, b);
  b.toys.tidy();
  if (goal && want && want !== "bridge") {
    makeRoom(s, x, z, ROOM.want);
    digFor(s.field, want, x, z);
    (s.goals as GoalNow[]).push(goal);
  } else if (put && !put.isSpan) makeRoom(s, x, z, ROOM.home);
  if (put) b.toys.raise(put, s.t + 0.5);
  if (s.town) s.town.folk = folkIn(b.run.now);
  dawn(s);
  // What isn't a thing goes up with the noise of a barn.
  const thing = put?.kind ?? "barn";
  b.waiting.push(
    { kind: "year", year: b.run.now.year },
    { kind: "built", thing, x, z, isAgain: false }
  );
  return true;
}

const ROOM = { home: 2.6, want: 3.6 } as const;

/** Whoever builds there levels the ground first: old walls and ditches go. */
function makeRoom(s: Session, x: number, z: number, r: number): void {
  const { ground, first } = s.field;
  for (const i of cellsIn({ x, z, r }))
    if (Math.abs(ground[i] - first[i]) > 0.05) settleAt(s.field, i, first[i]);
}

// ---- The bridge, which is the player's to put

/** Where it is, if it can be taken up now. */
export function bridgeOf(s: Session): Put | null {
  const b = behindOf(s);
  return b.run && !b.run.isBusy ? b.toys.bridge : null;
}

/** So far from the edge it has both its ends on the land. */
const BRIDGE_EDGE = HALF - 6;

/** In the hand, over `x`, `z`: it turns across whatever is there. */
export function carryBridge(s: Session, x: number, z: number): void {
  const b = behindOf(s);
  const now = bridgeOf(s);
  if (!now) return;
  b.bridgeFrom ??= now;
  const on = (v: number) => Math.min(BRIDGE_EDGE, Math.max(-BRIDGE_EDGE, v));
  putBridge(b, spanNear(s.field, on(x), on(z), now.yaw), true);
}

/** Put down where it is, and it can be taken back like a swipe. */
export function dropBridge(s: Session): void {
  const b = behindOf(s);
  const { bridgeFrom: from } = b;
  const now = bridgeOf(s);
  b.bridgeFrom = null;
  if (!from || !now) return;
  putBridge(b, now, false);
  b.undos.add(() => putBridge(b, from, false));
  s.undos = b.undos.count;
  const { x, z } = now;
  b.waiting.push({ kind: "bridge-put", x, z });
}

function putBridge(b: Behind, to: Put, isHeld: boolean): void {
  b.toys.moveBridge(to, isHeld);
  b.run?.bridgeIs(to);
}

/** Dares: from the start. */
export function goAgain(s: Session): void {
  if (s.dare) putItBack(s);
}

/**
 * The swipe going on was never one: a second finger came down to hold the land.
 * It goes, and counts for nothing. False: it had done nothing yet.
 */
export function takeBack(s: Session): boolean {
  const b = behindOf(s);
  b.held = b.finger = null;
  if (!b.isCounted || !undo(s)) return false;
  b.isCounted = false;
  b.dare?.uncount();
  return true;
}

/** Takes the last swipe or blast back. False: there is none. */
export function undo(s: Session): boolean {
  const b = behindOf(s);
  if (b.run?.isBusy) return false;
  const undone = b.undos.undo();
  s.undos = b.undos.count;
  if (!undone) return false;
  b.run?.refund(undone.spent, undone.dugOut);
  b.toys.standAgain(undone.has);
  b.finger = b.held = null;
  b.waiting.push({ kind: "undone" });
  return true;
}

/** The town asks for something else instead: the next wish round. */
export function otherWish(s: Session): void {
  const b = behindOf(s);
  if (b.town) b.waiting.push(...b.town.other());
}
