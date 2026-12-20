/**
 * Tells (0.27.0): what a commander's poker face gives away as they put a
 * card down. A tell is a habit, a pause and a small movement of their
 * portrait, that always means the same thing for that commander. Pure,
 * and a hash of the battle's seed, so a reload shows the same one. UI
 * only: the AI has already chosen its move, and nothing here feeds back.
 *
 * Nothing in the game explains any of this, on purpose: players find it.
 */

import { UNITS, isOrder } from "../battle/cards";
import { mixSeed } from "../battle/rng";
import type { Action, BattleState } from "../battle/types";
import type { Commander, CommanderId } from "./commanders";

/**
 * A movement of the portrait's frame (the hp-tell- classes in
 * app/globals.css):
 * - `leanIn`, `leanBack`: closer, or away.
 * - `aside`: turns away. `chinUp`, `duck`: up, or down. `tilt`: leans over.
 * - `nod`: one slow nod. `twitch`: a quick jerk each way.
 * - `still`: their light drops and holds. `flicker`: it stutters.
 */
export type Gesture =
  | "leanIn"
  | "leanBack"
  | "aside"
  | "chinUp"
  | "duck"
  | "tilt"
  | "nod"
  | "twitch"
  | "still"
  | "flicker";

/**
 * What reduced motion shows instead: brighter, darker, or two slow dips.
 * A commander's habits never share one, so they stay apart there too.
 */
export const GESTURE_LIGHT: Readonly<
  Record<Gesture, "bright" | "dark" | "dips">
> = {
  leanIn: "bright",
  chinUp: "bright",
  leanBack: "dark",
  aside: "dark",
  duck: "dark",
  still: "dark",
  tilt: "dips",
  nod: "dips",
  twitch: "dips",
  flicker: "dips",
};

/**
 * What a habit means:
 * - `bluff`: a face-down card that can never attack (a Holo Decoy, or a
 *   Bulwark passing for a Mortar).
 * - `threat`: a heavy face-down card.
 * - `unseen`: a mech the player can't see at all (a Stalker, a Shade...).
 */
export type Secret = "bluff" | "threat" | "unseen";

/** `plain`: a light card with nothing to hide. `end`: ending the turn. */
export type Moment = Secret | "plain" | "end";

/** A face-down card this dear (or dearer) is a heavy one. */
export const HEAVY_COST = 3;

export interface Fake {
  /** The habit they put on, as if this were happening... */
  shows: Secret;
  /** ...when really it is this. */
  on: Moment;
  rate: number;
  /** What gives the fake away: a second, smaller movement after it. */
  flourish: Gesture;
}

export interface PokerFace {
  /** How leaky they are, against `LEAK`. */
  leak: number;
  habits: Partial<Record<Secret, Gesture>>;
  fake?: Fake;
}

/**
 * How often an honest tell shows, by how much they misjudge in this battle
 * (`Commander.noise`, which ranked sets by your rank): `cool` at 0, up to
 * `loose` at `looseNoise` and over. Never more than `most`.
 */
export const LEAK = { cool: 0.3, loose: 0.8, looseNoise: 2.4, most: 0.9 };

/**
 * Every commander's poker face. The habits cover what their deck can do (a
 * test checks it); only three of the leaders are sly enough to fake.
 */
export const POKER_FACES: Readonly<Record<CommanderId, PokerFace>> = {
  // Can't help grinning over something big.
  brix: { leak: 1.1, habits: { threat: "leanIn" } },
  // Looks away from the fake; the smoke gives the rest away.
  okoro: {
    leak: 1,
    habits: { bluff: "aside", threat: "chinUp", unseen: "flicker" },
  },
  // Shrinks from a lie. Nods when all is in order.
  rook: { leak: 1, habits: { bluff: "leanBack", threat: "nod" } },
  // Holds their breath.
  harrow: { leak: 0.95, habits: { threat: "still" } },
  // Poses.
  varga: { leak: 1.3, habits: { threat: "chinUp" } },
  // Almost nothing.
  kessra: { leak: 0.8, habits: { bluff: "tilt", threat: "still" } },
  // Haughtiest over nothing, and puts it on to lead you astray, then
  // can't resist a small, pleased nod.
  vane: {
    leak: 1.1,
    habits: { bluff: "chinUp", threat: "tilt" },
    fake: { shows: "bluff", on: "plain", rate: 0.15, flourish: "nod" },
  },
  // Can't sit still; acts it up, then leans in to see if you bought it.
  rattle: {
    leak: 1.2,
    habits: { threat: "twitch" },
    fake: { shows: "threat", on: "plain", rate: 0.2, flourish: "leanIn" },
  },
  // Comes a little closer when something is there. Sometimes nothing is,
  // and they glance away.
  wren: {
    leak: 1.1,
    habits: { bluff: "duck", threat: "nod", unseen: "leanIn" },
    fake: { shows: "unseen", on: "end", rate: 0.09, flourish: "aside" },
  },
  // Checks the cameras.
  pell: { leak: 1.05, habits: { threat: "aside" } },
  // Taps her keys on the dash. Spares: bluff "aside", unseen "leanIn".
  ratchet: { leak: 1.2, habits: { threat: "twitch" } },
  // Bends closer over the knitting. Spares: bluff "nod", unseen "chinUp".
  gristle: { leak: 0.85, habits: { threat: "duck" } },
  // Hums along: leans to the mic over something heavy, sways to the tune
  // over a fake, and goes off the air over what you can't see.
  teller: {
    leak: 1,
    habits: { bluff: "tilt", threat: "leanIn", unseen: "still" },
  },
  // Almost nothing: glances at her files over a fake, chin up over what
  // you can't see.
  hollis: {
    leak: 0.8,
    habits: { bluff: "aside", unseen: "chinUp" },
  },
  // Stands at ease. The chin comes up over the big gun; goes still over a dud.
  odell: { leak: 0.95, habits: { bluff: "still", threat: "chinUp" } },
  // Glances down at his controller.
  imre: { leak: 1.15, habits: { threat: "duck" } },
};

export interface Tell {
  gesture: Gesture;
  /** A fake's second movement. Null: the tell is honest. */
  flourish: Gesture | null;
}

/** How often this commander gives away a secret, as they play now. */
export function leakRate(commander: Pick<Commander, "id" | "noise">): number {
  const looseness = Math.min(1, Math.max(0, commander.noise) / LEAK.looseNoise);
  const base = LEAK.cool + (LEAK.loose - LEAK.cool) * looseness;
  return Math.min(LEAK.most, base * POKER_FACES[commander.id].leak);
}

/**
 * What the move really is, or null for one that hides nothing (an attack,
 * an order, a mech that lands face-up).
 */
export function momentOf(state: BattleState, move: Action): Moment | null {
  const me = state.sides[state.active];
  if (move.type === "end") {
    // With something unseen just planted, or no card to have planted, a
    // fake would be no fake, or a plain mistake.
    const hasPlanted = me.board.some(
      (mech) =>
        mech?.deployedThisTurn && UNITS[mech.unit].stealth && !mech.revealed
    );
    return hasPlanted || me.hand.length === 0 ? null : "end";
  }
  if (move.type !== "deploy") return null;
  const unit = me.hand.find((card) => card.uid === move.card)?.unit;
  if (!unit || isOrder(unit)) return null;
  const def = UNITS[unit];
  if (def.landsFaceUp) return null;
  if (def.stealth) return "unseen";
  if (!def.pattern || def.atk <= 0) return "bluff";
  return def.cost >= HEAVY_COST ? "threat" : "plain";
}

/** Salt for the tells' own hash. */
const TELL_SALT = 0x7e11;

/**
 * What `commander` gives away as they make `move`, or null. It says only
 * that something shifted: never which slot or lane.
 */
export function tellFor(
  commander: Pick<Commander, "id" | "noise">,
  state: BattleState,
  move: Action
): Tell | null {
  const moment = momentOf(state, move);
  if (!moment) return null;
  const face = POKER_FACES[commander.id];
  const uid = move.type === "deploy" ? move.card : 0;
  const roll = mixSeed(state.seed, TELL_SALT, state.round, uid) / 0x100000000;
  const { fake } = face;
  if (fake && fake.on === moment) {
    const gesture = face.habits[fake.shows];
    return gesture && roll < fake.rate
      ? { gesture, flourish: fake.flourish }
      : null;
  }
  if (moment === "plain" || moment === "end") return null;
  const gesture = face.habits[moment];
  return gesture && roll < leakRate(commander)
    ? { gesture, flourish: null }
    : null;
}
