import { between, next, shuffled, type Rng } from "../../../rng";
import { newMind } from "../../brain";
import { fitOf } from "../../belong";
import { nameFor, oddOf } from "../../mark";
import { glaring, newState, seenBy, STEP, step, thingOf } from "../../session";
import type { Hider, Input, Pose, State } from "../../types";
import { think } from "./clank";
import { alongOf, RANKS, rowAt, spotOf } from "./ranks";
import { ARMOURY } from "./room";

/** Somebody who hides in a gap, with a steady hand or without. */
export interface Hands {
  /** Metres off, one way and the other, and radians turned. */
  cm: number;
  turn: number;
  /** Not in a row at all. */
  isAnywhere?: boolean;
}
export const CAREFUL: Hands = { cm: 0.018, turn: 0.07 };
export const CARELESS: Hands = { cm: 0.065, turn: 0.45 };
export const SILLY: Hands = { cm: 0, turn: 0, isAnywhere: true };

/** About so much, and never less than half of it. */
const about = (dice: Rng, much: number) =>
  (next(dice) < 0.5 ? -1 : 1) * between(dice, 0.5, 1) * much;

function placeFor(s: State, hands: Hands, dice: Rng): { be: string; at: Pose } {
  const [r] = shuffled(dice, RANKS);
  if (hands.isAnywhere)
    return {
      be: r.kind,
      at: {
        x: between(dice, 2, 7.5),
        y: 0,
        z: between(dice, 3.1, 3.9),
        turn: between(dice, -3, 3),
        on: "floor",
      },
    };
  const taken = s.things
    .filter((t) => rowAt(t.pose) === r)
    .map((t) => Math.round((alongOf(r, t.pose) - r.from) / r.pitch));
  const gaps = Array.from({ length: r.slots }, (_, i) => i).filter(
    (i) => !taken.includes(i)
  );
  const slot = gaps[Math.floor(next(dice) * gaps.length)] ?? 0;
  const at = spotOf(
    r,
    r.from + slot * r.pitch + about(dice, hands.cm),
    Math.abs(about(dice, hands.cm))
  );
  return {
    be: r.kind,
    at: { ...at, y: r.y, turn: r.turn + about(dice, hands.turn), on: r.on },
  };
}

export interface Told {
  isFound: boolean;
  secs: number;
  wrong: number;
  rows: number;
  salutes: number;
  out: number;
}

export function play(seed: number, hands: Hands, level: number): Told {
  const s = newState({
    room: "armoury",
    seed,
    roles: ["hide", "seek"],
    how: "solo",
    level,
  });
  const dice = { s: seed * 7 + 3 };
  const me = s.players[0] as Hider;
  const { be, at } = placeFor(s, hands, dice);
  step(s, { 0: { be } });
  step(s, { 0: { stand: at } });
  const it = thingOf(s, me.key);
  const fit = fitOf(ARMOURY, s.things, it);
  // About as loud as the others are.
  const out = hands.isAnywhere ? 0.6 : between(dice, 0.12, 0.35);
  const total = Math.round(100 * (1 - (0.1 + 0.9 * oddOf(out, fit.all))));
  step(s, {
    0: {
      isReady: true,
      mark: {
        seen: 1,
        out,
        belongs: fit.all,
        total,
        name: nameFor(total),
        why: fit.why,
      },
    },
  });
  const mind = newMind(seed + 7);
  let salutes = 0;
  let leg = "";
  while (s.phase !== "over") {
    let input: Input = {};
    if (s.phase === "seek") {
      input = think(seenBy(s, 1), glaring(s, 1), mind, STEP);
      const { check } = mind.extra as { check: { leg: string } | null };
      if (check?.leg === "salute" && leg !== "salute") salutes += 1;
      leg = check?.leg ?? "";
    }
    step(s, { 1: input });
  }
  const k = s.players[1];
  return {
    isFound: me.isFound,
    secs: Math.round(s.t) - 4,
    wrong: k.role === "seek" ? s.rules.pokes - k.pokes : 0,
    rows: (mind.extra as { rows: number }).rows,
    salutes,
    out: 1 - fit.all,
  };
}
