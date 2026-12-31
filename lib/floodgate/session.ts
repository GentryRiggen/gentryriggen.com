/** One valley being played: the rules, with no picture. */
import { indexAt, isOnMap } from "./grid";
import { stepFinds } from "./finds";
import { sleepAgain, stepGoals, watchGoal, type GoalWatch } from "./goals";
import {
  canBlast,
  floodFlow,
  gather,
  holdAgain,
  newHold,
  pay,
  startFlood,
  stepHold,
  STONE_COSTS,
  type HoldRun,
} from "./hold";
import { blast, brush, createField, putBack, Water } from "./sim";
import { newStroke, startStroke, strokeTo, type Stroke } from "./stroke";
import { Toys } from "./toys";
import type {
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
/** What the lever lets through. */
const FLOW: Record<Gate, number> = { 0: 0, 1: 1, 2: 2.6 };
/** Goals and finds are looked at this often, in steps. */
const LOOK_EVERY = 5;
export const REACH = { dig: 3, pile: 3.2, stone: 2.6, boom: 6 } as const;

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
  /** Steps since it was opened or put back. */
  tick: number;
  /** What comes through the gate, on its way to where the lever is. */
  flow: number;
  /** Where the finger was. */
  finger: { x: number; z: number } | null;
  readonly stroke: Stroke;
  soundAt: number;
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

export function newSession(valley: ValleyId, mode: Mode, had: Had): Session {
  return newSessionOf(VALLEYS[valley], mode, had);
}

/** For tests: any valley. */
export function newSessionOf(valley: Valley, mode: Mode, had: Had): Session {
  const field = createField(valley.shape, valley.sea);
  const toys = new Toys(field, valley.things, valley.sea, diceOf(1231));
  const goals = valley.goals.map((goal) =>
    watchGoal(field, goal, had.goals.includes(goal.id))
  );
  const run = mode === "hold" ? newHold(valley) : null;
  const s: Session = {
    valley,
    mode,
    field,
    t: 0,
    gate: 0,
    goals: goals.map((g) => g.now),
    finds: valley.finds.map((find) => ({
      find,
      shown: 0,
      isFound: had.finds.includes(find.id),
    })),
    things: toys.things,
    hold: run ? run.hold : null,
    toy: "duck",
    rush: 0,
  };
  behinds.set(s, {
    water: new Water(field, valley.sources, valley.sea),
    toys,
    goals,
    run,
    tick: 0,
    flow: 0,
    finger: null,
    stroke: newStroke(),
    soundAt: -1,
    noEarthAt: -9,
    steamAt: -1,
    waiting: [],
  });
  return s;
}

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

  if (b.run) {
    events.push(...stepHold(b.run, s.field, DT));
    s.gate = floodFlow(b.run) > 1 ? 2 : 0;
  }
  const flow = b.run ? floodFlow(b.run) : FLOW[s.gate];
  b.flow += (flow - b.flow) * 3.5 * DT;
  if (Math.abs(flow - b.flow) < 0.01) b.flow = flow;
  b.water.step(b.flow, s.t);

  for (const e of b.water.events) {
    if (e.kind === "burst") {
      events.push({ kind: "burst", x: e.x, z: e.z, size: e.size });
    } else if (e.kind === "wave") {
      events.push({ kind: "wave", size: e.size });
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
  }
  return events;
}

/** The finger is at `x`, `z` with a tool; `dt` since the last call. */
export function useTool(
  s: Session,
  tool: Tool,
  x: number,
  z: number,
  dt: number,
  isStart: boolean
): SessionEvent[] {
  const b = behindOf(s);
  if (isStart) b.finger = null;
  if (!isOnMap(x, z)) {
    b.finger = null;
    return [];
  }
  if (tool === "toy") {
    if (isStart) b.toys.drop(s.toy, x, z);
    return [];
  }
  if (tool === "boom") return isStart ? boom(s, b, x, z) : [];

  const r = REACH[tool];
  if (!b.finger) startStroke(b.stroke, s.field, tool, x, z, r);
  const from = b.finger ?? { x, z };
  b.finger = { x, z };
  const far = Math.hypot(x - from.x, z - from.z);
  const steps = Math.min(60, Math.max(1, Math.ceil(far / (r * 0.4))));
  // Staying in one place goes on digging, or piling, slowly.
  const each = (Math.min(dt, 0.1) / steps) * 0.55;
  let moved = 0;
  let isOut = false;
  for (let i = 1; i <= steps; i++) {
    if (tool !== "dig" && b.run && b.run.hold.earthLeft <= 0) {
      isOut = true;
      break;
    }
    const px = from.x + ((x - from.x) * i) / steps;
    const pz = from.z + ((z - from.z) * i) / steps;
    const cell = indexAt(px, pz);
    const isHeap = s.field.ground[cell] > s.field.first[cell] + 0.05;
    const earth =
      strokeTo(b.stroke, s.field, tool, px, pz, r) +
      brush(s.field, tool, px, pz, r, each);
    moved += earth;
    if (!b.run) continue;
    if (tool === "dig") gather(b.run, earth, isHeap);
    else pay(b.run, tool === "stone" ? earth * STONE_COSTS : earth);
  }
  if (moved > 0) {
    b.water.touched((x + from.x) / 2, (z + from.z) / 2, far / 2 + r);
  }
  if (isOut) return noEarth(s, b);
  if (moved <= 0.001 || s.t - b.soundAt < 0.125) return [];
  b.soundAt = s.t;
  return [{ kind: tool === "dig" ? "dug" : "piled", x, z }];
}

function boom(s: Session, b: Behind, x: number, z: number): SessionEvent[] {
  if (b.run && !canBlast(b.run)) return noEarth(s, b);
  blast(s.field, x, z, REACH.boom);
  b.water.touched(x, z, REACH.boom * 2);
  b.toys.throwFrom(x, z, REACH.boom);
  return [{ kind: "boom", x, z }];
}

function noEarth(s: Session, b: Behind): SessionEvent[] {
  if (s.t - b.noEarthAt < 1.5) return [];
  b.noEarthAt = s.t;
  return [{ kind: "no-earth" }];
}

/** In Hold it! the gate is the game's. */
export function setGate(s: Session, gate: Gate): void {
  if (s.mode === "play") s.gate = gate;
}

/**
 * The valley as it was when first opened, gate shut and everything asleep, so
 * it can all be woken again. What was found stays found.
 */
export function putItBack(s: Session): void {
  const b = behindOf(s);
  putBack(s.field);
  b.water = new Water(s.field, s.valley.sources, s.valley.sea);
  b.toys.reset();
  sleepAgain(b.goals);
  if (b.run) holdAgain(b.run);
  s.gate = 0;
  s.rush = 0;
  b.tick = 0;
  b.flow = 0;
  b.finger = null;
  b.waiting = [];
}

export function letItCome(s: Session): void {
  const b = behindOf(s);
  if (b.run) b.waiting.push(...startFlood(b.run));
}

export function goAgain(s: Session): void {
  if (s.mode === "hold") putItBack(s);
}
