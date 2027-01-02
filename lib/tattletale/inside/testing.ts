import type { KindId } from "../types";
import { newMind, think } from "./brain";
import { nameFor } from "./mark";
import {
  glaring,
  newState,
  seenBy,
  SOLO,
  STEP,
  step,
  thingOf,
} from "./session";
import type { Hider, Input, Mark, Pose, Seen, State } from "./types";

/** Rounds against Gran, for the tests. */

/** Places, with what the camera said of each (docs of the branch). */
export const PLACES: Record<string, [KindId, Partial<Pose>, number, number]> = {
  awful: ["teapot", { x: 1.1, z: 2.3, turn: 1, on: "floor" }, 0.63, 1],
  silly: ["duck", { x: 2.85, z: 4.2, turn: 3.14, on: "sofa" }, 0.23, 27],
  soso: ["chair", { x: 1.5, z: 2.5, turn: 2.2, on: "floor" }, 0.01, 59],
  good: ["teapot", { x: 2.98, z: 2.79, turn: 2.6, on: "low" }, 0.18, 61],
  clever: ["cushion", { x: 2.85, z: 4.23, turn: 3.1, on: "sofa" }, 0.03, 88],
  plant: ["plant", { x: -0.55, z: 3.9, turn: 1, on: "floor" }, 0.09, 85],
};

export function begin(
  place: string,
  seed: number,
  changed?: (s: State) => void
) {
  const [kind, pose, out, total] = PLACES[place];
  const s = newState({
    room: "real",
    seed,
    roles: ["hide", "seek"],
    rules: { ...SOLO, extra: 0 },
    hand: [kind],
  });
  const me = s.players[0] as Hider;
  const at = { ...thingOf(s, me.key).pose, turn: 0, ...pose };
  const mark: Mark = {
    seen: 1,
    out,
    belongs: 1,
    total,
    name: nameFor(total),
    why: "none",
  };
  step(s, { 0: { stand: at } });
  step(s, { 0: { mark, isReady: true } });
  changed?.(s);
  return s;
}

export function play(
  s: State,
  each?: (seen: Seen, input: Input, glare: object) => void
) {
  const mind = newMind(s.dice.s);
  const me = s.players[0] as Hider;
  while (s.phase !== "over") {
    let input: Input = {};
    if (s.phase === "seek") {
      const seen = seenBy(s, 1);
      input = think(seen, glaring(s, 1), mind, STEP);
      each?.(seen, input, glaring(s, 1));
    }
    step(s, { 1: input });
  }
  return { isFound: me.isFound, secs: Math.round(s.t) - 4, looks: me.looks };
}
