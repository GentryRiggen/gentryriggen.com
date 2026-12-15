import type { BattleEvent, BattleState, Mech, Side, SlotIndex } from "./types";

/**
 * When each event of one action plays (0.26.0). The engine resolves an
 * action at once; the board plays it as beats, in order: the shot leaves,
 * it lands, the answer comes back, the wreck falls.
 */
export interface Beat {
  /** Milliseconds after the action. */
  at: number;
  events: BattleEvent[];
}

/** How long a shot is in the air. */
export const FLIGHT_MS = 170;
export const DRONE_FLIGHT_MS = 340;
/** A card turning face-up before it fires, or before a hit on it counts. */
export const FLIP_MS = 170;
/** The held breath between a hit and the wreck. */
export const FREEZE_MS = 130;
/** Between a hit and the answer to it. */
export const ANSWER_MS = 260;
/** Between the places one order hits. */
export const STAGGER_MS = 120;
/** An order is read before it lands. */
export const ORDER_MS = 320;
/** An Overdrive's name has the screen to itself before it lands (0.30.0). */
export const OVERDRIVE_MS = 820;
/** The last blow of a battle hangs this much longer. */
export const FINISH_FREEZE_MS = 650;

export interface BeatOptions {
  /** The shot is a drone swarm: slower in the air. */
  isDrones?: boolean;
  /** Everything at once (fast-forward). */
  isInstant?: boolean;
}

/** Splits one action's events into beats, earliest first. */
export function choreograph(
  events: readonly BattleEvent[],
  { isDrones = false, isInstant = false }: BeatOptions = {}
): Beat[] {
  if (events.length === 0) return [];
  if (isInstant) return [{ at: 0, events: [...events] }];
  const beats: Beat[] = [];
  let t = 0;
  const put = (e: BattleEvent) => {
    const last = beats[beats.length - 1];
    if (last && last.at === t) last.events.push(e);
    else beats.push({ at: t, events: [e] });
  };
  const isFinish = events.some((e) => e.type === "win");
  const isOverdrive = events[0].type === "overdrive";
  /** One move landing on several places, one after another. */
  const isOrder = events[0].type === "order" || isOverdrive;
  let hits = 0;
  let reveals = 0;
  events.forEach((e, i) => {
    const next = events[i + 1];
    const before = events[i - 1];
    switch (e.type) {
      case "attack":
        // The shooter turned face-up first: let the flip read.
        if (before?.type === "reveal") t += FLIP_MS;
        if (before?.type === "hit") t += ANSWER_MS;
        put(e);
        t += isDrones ? DRONE_FLIGHT_MS : FLIGHT_MS;
        return;
      case "returnFire":
        t += ANSWER_MS;
        put(e);
        t += FLIGHT_MS;
        return;
      case "turncoat":
        put(e);
        t += FLIGHT_MS;
        return;
      case "tripwire":
        // It goes off, then the shot (if there still is one).
        put(e);
        t += FLIP_MS;
        return;
      case "rigBlast":
        t += ANSWER_MS;
        put(e);
        t += FREEZE_MS;
        return;
      case "order":
        put(e);
        t += ORDER_MS;
        return;
      case "overdrive":
        put(e);
        t += OVERDRIVE_MS;
        return;
      case "rearm":
        // A Ripsaw's kill: the wreck falls, then it roars up again.
        if (before?.type === "destroy") t += ANSWER_MS;
        if (before?.type === "rearm") t += STAGGER_MS;
        put(e);
        return;
      case "vanish":
        if (before?.type === e.type) t += STAGGER_MS;
        put(e);
        return;
      case "walkerHit":
        // Hammerfall breaks through: after the lane, not with it.
        if (isOverdrive && hits > 0) t += ANSWER_MS;
        put(e);
        return;
      case "scan":
        put(e);
        t += FLIP_MS;
        return;
      case "reveal":
        // Several in a row (a scanned lane) turn over one by one.
        if (before?.type === "reveal") t += STAGGER_MS;
        put(e);
        reveals += 1;
        // A hidden mech that was hit: it turns over, then the damage lands.
        if (next?.type === "hit") t += FLIP_MS;
        return;
      case "hit":
        if (isOrder && hits > 0 && before?.type !== "reveal") t += STAGGER_MS;
        hits += 1;
        put(e);
        return;
      case "destroy":
        t += FREEZE_MS;
        put(e);
        return;
      case "win":
        t += isFinish ? FINISH_FREEZE_MS : 0;
        put(e);
        return;
      case "turnStart":
        if (reveals > 0 || hits > 0) t += STAGGER_MS;
        put(e);
        return;
      default:
        put(e);
    }
  });
  // The name is read even when the move had nothing to land on.
  if (isOverdrive && beats.length === 1) beats.push({ at: t, events: [] });
  return beats;
}

/** When the last beat plays. */
export function beatsLength(beats: readonly Beat[]): number {
  return beats.length === 0 ? 0 : beats[beats.length - 1].at;
}

/**
 * What the board still shows while beats play: a place's mech (or a
 * Walker's hull) as it was, until the beat that changes it. The battle
 * itself has already moved on.
 */
export interface Holds {
  mechs: Partial<Record<`${Side}-${SlotIndex}`, Mech>>;
  walkers: Partial<Record<Side, number>>;
}

export const NO_HOLDS: Holds = { mechs: {}, walkers: {} };

/** Everything the beats are going to change, as it was `before`. */
export function holdsBefore(
  before: BattleState,
  beats: readonly Beat[]
): Holds {
  const holds: Holds = { mechs: {}, walkers: {} };
  for (const beat of beats) {
    for (const e of beat.events) {
      if (
        e.type === "hit" ||
        e.type === "destroy" ||
        e.type === "reveal" ||
        e.type === "rearm" ||
        e.type === "recall" ||
        e.type === "vanish"
      ) {
        const mech = before.sides[e.side].board[e.slot];
        if (mech) holds.mechs[`${e.side}-${e.slot}`] = mech;
      } else if (e.type === "walkerHit") {
        holds.walkers[e.side] = before.sides[e.side].walker;
      }
    }
  }
  return holds;
}

/** The holds once `beat` has played: hit hulls drop, wrecks let go. */
export function holdsAfter(holds: Holds, beat: Beat): Holds {
  const mechs = { ...holds.mechs };
  const walkers = { ...holds.walkers };
  for (const e of beat.events) {
    if (e.type === "hit" || e.type === "reveal") {
      const key = `${e.side}-${e.slot}` as const;
      const mech = mechs[key];
      if (!mech) continue;
      mechs[key] =
        e.type === "hit"
          ? { ...mech, hull: e.hull, revealed: true }
          : { ...mech, revealed: true };
    } else if (
      e.type === "destroy" ||
      e.type === "rearm" ||
      e.type === "recall" ||
      e.type === "vanish"
    ) {
      delete mechs[`${e.side}-${e.slot}`];
    } else if (e.type === "walkerHit") {
      walkers[e.side] = e.hull;
    }
  }
  return { mechs, walkers };
}

/** The battle as the board shows it under `holds`. */
export function withHolds(state: BattleState, holds: Holds): BattleState {
  if (holds === NO_HOLDS) return state;
  const side = (id: Side) => {
    const s = state.sides[id];
    return {
      ...s,
      walker: holds.walkers[id] ?? s.walker,
      board: s.board.map(
        (mech, slot) => holds.mechs[`${id}-${slot as SlotIndex}`] ?? mech
      ),
    };
  };
  return {
    ...state,
    sides: { player: side("player"), enemy: side("enemy") },
  };
}
