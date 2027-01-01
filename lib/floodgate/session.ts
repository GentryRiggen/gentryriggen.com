/** One valley being played: the rules, with no picture. */
import { indexAt, isOnMap } from "./grid";
import { stepFinds } from "./finds";
import { sleepAgain, stepGoals, watchGoal, type GoalWatch } from "./goals";
import { DareRun } from "./dare";
import {
  FALLS,
  floodFlow,
  gather,
  holdAgain,
  isBusy,
  newHold,
  pay,
  payBlast,
  pickBoon,
  refund,
  RUNS,
  startFlood,
  stepHold,
  type HoldRun,
} from "./hold";
import {
  blast,
  brush,
  createField,
  isTooHard,
  layLand,
  putBack,
  Water,
} from "./sim";
import { newStroke, startStroke, strokeTo, type Stroke } from "./stroke";
import { FILLS_IN, Tank } from "./tank";
import { Toys } from "./toys";
import { Undos } from "./undo";
import { dareOf } from "./dares";
import type {
  BoonId,
  DareId,
  FindId,
  Gate,
  Mode,
  Session,
  SessionEvent,
  Tool,
  Valley,
  ValleyId,
} from "./types";
import { VALLEYS } from "./valleys";

const DT = 1 / 60;
/** Lava is let go in a flood too, but it is no wave: at most this many gates. */
const MOST_LAVA = 4;
/** Less earth than this moved is no swipe. */
const A_SWIPE = 2;
/** Goals and finds are looked at this often, in steps. */
const LOOK_EVERY = 5;
export const REACH = { dig: 3, pile: 3.2, stone: 2.6, boom: 6 } as const;
/** The finest hand there is, close by: this much of each reach. */
export const FINEST = 0.4;

interface Had {
  readonly goals: readonly string[];
  readonly finds: readonly FindId[];
}

/** What only the rules need to know about a session. */
interface Behind {
  water: Water;
  readonly toys: Toys;
  readonly goals: readonly GoalWatch[];
  readonly run: HoldRun | null;
  dare: DareRun | null;
  tank: Tank;
  readonly undos: Undos;
  /** Steps since it was opened or put back. */
  tick: number;
  /** What comes through the gate, on its way to where the lever is. */
  flow: number;
  /** Where the finger was. */
  finger: { x: number; z: number } | null;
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
  const things = chosen
    ? [...(chosen.isBare ? [] : valley.things), ...(chosen.things ?? [])]
    : valley.things;
  if (chosen?.land) layLand(field, chosen.land);
  const toys = new Toys(field, things, valley.sea, diceOf(1231));
  const goals = valley.goals.map((goal) =>
    // A dare may be about waking one: all of them sleep as it starts.
    watchGoal(field, goal, !chosen && had.goals.includes(goal.id))
  );
  const run = mode === "hold" ? newHold(valley, diceOf(seedOf())) : null;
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
    hold: run ? run.hold : null,
    dare: chosen
      ? {
          dare: chosen,
          stage: "on",
          swipes: 0,
          parts: chosen.wants.map(() => 0),
          why: null,
        }
      : null,
    tank: chosen?.tank ?? (run ? 1 : 0),
    surge: 0,
    undos: 0,
    toy: "duck",
    rush: 0,
  };
  behinds.set(s, {
    water: waterOf(field, valley),
    toys,
    goals,
    run,
    dare: s.dare
      ? new DareRun(s.dare, { field, toys, goals, finds: s.finds })
      : null,
    tank: new Tank(s, valley.tank),
    undos: new Undos(field),
    tick: 0,
    flow: 0,
    finger: null,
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

let seeds = 1;
/** Other help each time, and still the same game in a test run by itself. */
const seedOf = (): number => (seeds = (Math.imul(seeds, 48271) + 11) | 0);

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
  if (b.tick % LOOK_EVERY === 0) {
    if (s.mode === "play") {
      events.push(...stepGoals(s.field, b.goals, LOOK_EVERY * DT));
    }
    events.push(...stepFinds(s.field, s.finds));
    if (b.dare) events.push(...b.dare.look(LOOK_EVERY * DT));
  }
  return events;
}

/** Hold it!: the river as this flood has it, and the tube beside it. */
function stepFlood(
  s: Session,
  b: Behind,
  run: HoldRun,
  events: SessionEvent[]
): number {
  const { hold } = run;
  events.push(...stepHold(run, s.field, DT));
  // What the last flood has been at can't be put back as it was.
  if (events.some((e) => e.kind === "held" || e.kind === "hold-over")) {
    b.undos.forget();
    s.undos = 0;
  }
  const isFlood = hold.stage === "flood";
  s.gate = isFlood ? 2 : 0;
  s.surge = isFlood ? hold.left / (RUNS + FALLS) : 0;
  if (isFlood) s.tank = s.surge;
  else if (hold.stage === "build")
    s.tank = Math.min(1, s.tank + (DT / FILLS_IN) * 10);
  return floodFlow(run);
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
    b.size = Math.min(1, Math.max(FINEST, size));
    b.finger = null;
    b.isNew = true;
    b.isCounted = false;
  }
  if (!isOnMap(x, z)) {
    b.finger = null;
    return [];
  }
  if (b.run && isBusy(b.run)) return [];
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
  return swipe(s, b, tool, x, z, dt);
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
  tool: "dig" | "pile" | "stone",
  x: number,
  z: number,
  dt: number
): SessionEvent[] {
  const events: SessionEvent[] = [];
  const { size } = b;
  const r = REACH[tool] * size;
  if (!b.finger) startStroke(b.stroke, s.field, tool, x, z, r, size);
  const from = b.finger ?? { x, z };
  b.finger = { x, z };
  const far = Math.hypot(x - from.x, z - from.z);
  const steps = Math.min(60, Math.max(1, Math.ceil(far / (r * 0.4))));
  // Staying in one place goes on digging, or piling, slowly.
  const each = (Math.min(dt, 0.1) / steps) * 0.55;
  let moved = 0;
  for (let i = 1; i <= steps; i++) {
    if (tool !== "dig" && b.run && b.run.hold.earthLeft <= 0) {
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
    if (earth <= 0) continue;
    moved += earth;
    if (tool === "dig") b.toys.nudge(px, pz, r, x - from.x, z - from.z);
    let spent = 0;
    let dugOut = 0;
    if (b.run && tool === "dig") {
      const { got, fromLand } = gather(b.run, earth, isHeap);
      spent = -got;
      dugOut = fromLand;
    } else if (b.run) spent = pay(b.run, earth, tool === "stone");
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

/** Once a swipe, where it first meets rock. */
function metRock(s: Session, b: Behind, x: number, z: number): SessionEvent[] {
  if (b.hasMetRock || s.t - b.tooHardAt < 1) return [];
  b.hasMetRock = true;
  b.tooHardAt = s.t;
  return [{ kind: "too-hard", x, z }];
}

/** For the ring: a dig here only scratches. */
export const isRock = (s: Session, x: number, z: number): boolean =>
  isOnMap(x, z) && isTooHard(s.field, x, z);

function boom(s: Session, b: Behind, x: number, z: number): SessionEvent[] {
  const { size } = b;
  const r = REACH.boom * size;
  const cost = b.run ? payBlast(b.run, size) : 0;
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

/** In Hold it! the gate is the game's, and in some dares it stays as it is. */
export function setGate(s: Session, gate: Gate): void {
  if (s.mode === "hold" || s.dare?.dare.isGateFixed) return;
  s.gate = gate;
}

/**
 * The valley as it was when first opened, gate shut and everything asleep, so
 * it can all be woken again. What was found stays found. A dare lays its own
 * land again.
 */
export function putItBack(s: Session): void {
  const b = behindOf(s);
  const { field, valley } = s;
  const dare = s.dare?.dare;
  putBack(field);
  if (dare?.land) layLand(field, dare.land);
  b.water = waterOf(field, valley);
  b.toys.reset();
  sleepAgain(b.goals);
  if (b.run) holdAgain(b.run);
  s.gate = dare?.gate ?? 0;
  s.tank = dare?.tank ?? (b.run ? 1 : 0);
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
  b.finger = null;
  b.waiting = [];
}

/** Hold it!: nothing while the town's help is still to be picked. */
export function letItCome(s: Session): void {
  const b = behindOf(s);
  if (!b.run) return;
  const events = startFlood(b.run, s.field);
  if (!events.length) return;
  b.waiting.push(...events);
  b.undos.forget();
  s.undos = 0;
}

/** Hold it! and dares: from the start. */
export function goAgain(s: Session): void {
  if (s.mode !== "play") putItBack(s);
}

/** Hold it!: one of `hold.offer`. */
export function takeBoon(s: Session, id: BoonId): void {
  const b = behindOf(s);
  if (b.run) pickBoon(b.run, s.field, id);
}

/**
 * The swipe going on was never one: a second finger came down to hold the land.
 * It goes, and counts for nothing. False: it had done nothing yet.
 */
export function takeBack(s: Session): boolean {
  const b = behindOf(s);
  if (!b.isCounted || !undo(s)) return false;
  b.isCounted = false;
  b.dare?.uncount();
  return true;
}

/** Takes the last swipe or blast back. False: there is none. */
export function undo(s: Session): boolean {
  const b = behindOf(s);
  if (b.run && isBusy(b.run)) return false;
  const undone = b.undos.undo();
  s.undos = b.undos.count;
  if (!undone) return false;
  if (b.run) refund(b.run, undone.spent, undone.dugOut);
  b.toys.standAgain(undone.has);
  b.finger = null;
  b.waiting.push({ kind: "undone" });
  return true;
}
