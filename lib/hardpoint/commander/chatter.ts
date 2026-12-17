/**
 * Commander chatter (0.8.0): which line a battle event earns, when the
 * commander may say it, and the face they make. UI only: nothing here feeds
 * back into the engine, and every pick is a hash of the battle's seed, so a
 * reload says the same thing.
 */

import { UNITS, costOf } from "../battle/cards";
import type { BattleEvent, BattleState, Side } from "../battle/types";
import { COMMANDER_VOICES, TRIGGERS, type Trigger } from "./commanderLines";
import type { Commander, CommanderId } from "./commanders";
import { mixSeed } from "../battle/rng";

export type { Trigger };

/** A commander's face. `smug` is their resting look. */
export type Expression = "smug" | "angry" | "rattled" | "gloat" | "defeated";

export const EXPRESSIONS: readonly Expression[] = [
  "smug",
  "angry",
  "rattled",
  "gloat",
  "defeated",
];

/** A Walker at or under this share of its hull is low. */
export const LOW_HULL_SHARE = 0.3;
/** A Walker hit this hard (or harder) is a big hit. */
export const BIG_HIT = 3;
/** Actions between two lines, at least: about one line per two moves. */
export const MIN_ACTIONS_BETWEEN = 2;
/** Their turn starts with an idle word about one time in this many. */
export const IDLE_ONE_IN = 4;

/** Said at most once a battle. */
const ONCE: readonly Trigger[] = ["lowHull", "playerLowHull"];

/** When several triggers land at once, the first of these wins. */
const PRIORITY: readonly Trigger[] = [
  "playerOverdrive",
  "theyOverdrive",
  "lowHull",
  "playerLowHull",
  "playerDestroysMech",
  "theyDestroyMech",
  "playerBigHit",
  "theyHitWalkerHard",
  "stalkerRevealed",
  "playerBigOrder",
  "playerHitsWalker",
  "theyOrder",
  "idle",
];

/** The face a trigger pulls, for a moment; others leave it be. */
const REACTION: Partial<Record<Trigger, Expression>> = {
  playerBigHit: "angry",
  playerDestroysMech: "angry",
  theyDestroyMech: "gloat",
  theyHitWalkerHard: "gloat",
  playerLowHull: "gloat",
  playerBigOrder: "rattled",
  theyOrder: "gloat",
  playerOverdrive: "rattled",
  theyOverdrive: "gloat",
};

/** Once a battle and worth breaking the rate limit for (0.30.0). */
const ALWAYS: readonly Trigger[] = ["playerOverdrive", "theyOverdrive"];

/** An order this dear (or dearer) played by you is a big one. */
export const BIG_ORDER = 2;

/** The commander is always the enemy side. */
const THEM: Side = "enemy";

export function isLowHull(hull: number, max: number): boolean {
  return hull > 0 && hull <= max * LOW_HULL_SHARE;
}

/**
 * What one action's events give the commander to talk about, most pressing
 * first. `said` holds the once-a-battle triggers already spoken. A finished
 * battle gives nothing: the defeat or the gloat scene has the last word.
 */
export function triggersFor(
  events: readonly BattleEvent[],
  after: BattleState,
  said: readonly Trigger[] = []
): Trigger[] {
  if (after.winner) return [];
  const found = new Set<Trigger>();
  for (const e of events) {
    switch (e.type) {
      case "walkerHit":
        if (e.side === THEM) {
          found.add(e.damage >= BIG_HIT ? "playerBigHit" : "playerHitsWalker");
        } else if (e.damage >= BIG_HIT) {
          found.add("theyHitWalkerHard");
        }
        break;
      case "destroy":
        found.add(e.side === THEM ? "playerDestroysMech" : "theyDestroyMech");
        break;
      case "order":
        if (e.side === THEM) found.add("theyOrder");
        else if (costOf(e.card.unit) >= BIG_ORDER) found.add("playerBigOrder");
        break;
      case "overdrive":
        found.add(e.side === THEM ? "theyOverdrive" : "playerOverdrive");
        break;
      case "reveal":
        if (e.side === THEM && UNITS[e.unit].stealth) {
          found.add("stalkerRevealed");
        }
        break;
      case "turnStart":
        if (
          e.side === THEM &&
          e.round >= 2 &&
          mixSeed(after.seed, TRIGGERS.indexOf("idle"), e.round) %
            IDLE_ONE_IN ===
            0
        ) {
          found.add("idle");
        }
        break;
      default:
        break;
    }
  }
  const them = after.sides.enemy;
  const you = after.sides.player;
  if (!said.includes("lowHull") && isLowHull(them.walker, them.walkerMax)) {
    found.add("lowHull");
  }
  if (!said.includes("playerLowHull") && isLowHull(you.walker, you.walkerMax)) {
    found.add("playerLowHull");
  }
  return PRIORITY.filter((t) => found.has(t));
}

/** The face these triggers pull (the most pressing one that pulls any). */
export function reactionFor(triggers: readonly Trigger[]): Expression | null {
  for (const t of triggers) {
    const face = REACTION[t];
    if (face) return face;
  }
  return null;
}

/** Their face with nothing just happened: worried once their Walker is low. */
export function restingExpression(battle: BattleState): Expression {
  if (battle.winner === "player") return "defeated";
  if (battle.winner === "enemy") return "gloat";
  const them = battle.sides.enemy;
  return isLowHull(them.walker, them.walkerMax) ? "rattled" : "smug";
}

/** Who has spoken when, for the rate limit. Plain data, one per battle. */
export interface ChatterState {
  /** The action number of the last line, or null before the first. */
  lastAction: number | null;
  /** The turn (`turnKey`) of the last line. */
  lastTurn: string | null;
  /** Once-a-battle triggers already spoken. */
  said: readonly Trigger[];
}

export const QUIET: ChatterState = {
  lastAction: null,
  lastTurn: null,
  said: [],
};

/** One side's turn: a line at most each. */
export function turnKey(battle: BattleState): string {
  return `${battle.round}:${battle.active}`;
}

/**
 * Whether the commander speaks after action number `action`, and about
 * what: at most one line per turn of each side, never two within
 * MIN_ACTIONS_BETWEEN actions, and only the most pressing trigger. An
 * Overdrive always gets its word.
 */
export function nextLine(
  state: ChatterState,
  triggers: readonly Trigger[],
  action: number,
  turn: string
): { trigger: Trigger | null; state: ChatterState } {
  const trigger = triggers[0];
  const isTooSoon =
    state.lastAction !== null &&
    action - state.lastAction < MIN_ACTIONS_BETWEEN;
  const isHeld = state.lastTurn === turn || isTooSoon;
  if (!trigger || (isHeld && !ALWAYS.includes(trigger))) {
    return { trigger: null, state };
  }
  return {
    trigger,
    state: {
      lastAction: action,
      lastTurn: turn,
      said: ONCE.includes(trigger) ? [...state.said, trigger] : state.said,
    },
  };
}

function pick<T>(options: readonly T[], hash: number): T {
  return options[hash % options.length];
}

/**
 * The line for a trigger in a battle: the same seed, round and salt always
 * give the same line.
 */
export function lineFor(
  id: CommanderId,
  trigger: Trigger,
  seed: number,
  round: number,
  salt = 0
): string {
  return pick(
    COMMANDER_VOICES[id].lines[trigger],
    mixSeed(seed, TRIGGERS.indexOf(trigger), round, salt)
  );
}

/** Their entrance line. */
export function introLine(commander: Commander, seed: number): string {
  return lineFor(commander.id, "intro", seed, 0);
}

/** What they say over your loss. */
export function victoryLine(id: CommanderId, seed: number): string {
  return pick(COMMANDER_VOICES[id].victory, mixSeed(seed, 0x51c7));
}

/** Their last words, typed out as their Walker goes down. */
export function defeatSpeeches(
  id: CommanderId
): readonly (readonly string[])[] {
  const { defeat, moreDefeats = [] } = COMMANDER_VOICES[id];
  return [defeat, ...moreDefeats];
}

/**
 * The ones for this time: `beaten` is how often you have beaten them before,
 * so none comes round again until you have heard them all (0.59.0).
 */
export function defeatSpeech(id: CommanderId, beaten = 0): readonly string[] {
  return pick(defeatSpeeches(id), beaten);
}

/** The same, as one speech: what is shown, and what is recorded. */
export function speechOf(id: CommanderId, beaten = 0): string {
  return defeatSpeech(id, beaten).join("\n");
}
