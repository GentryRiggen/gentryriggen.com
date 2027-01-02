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
  awful: ["teapot", { x: 1.85, z: 1.9, on: "floor" }, 1, 0],
  silly: ["duck", { x: 3.4, z: 3.5, on: "sofa" }, 0.87, 11],
  soso: ["chair", { x: 1.9, z: 3, turn: 0.6, on: "floor" }, 0.26, 43],
  good: ["vase", { x: 3.68, z: 0.2, on: "sideboard" }, 0.3, 71],
  clever: ["clock", { x: 1.45, z: 0.16, on: "case-1" }, 0.01, 89],
  plant: ["plant", { x: 0.72, z: 4.66, on: "floor" }, 0.08, 87],
};

export function begin(
  place: string,
  seed: number,
  changed?: (s: State) => void
) {
  const [kind, pose, out, total] = PLACES[place];
  const s = newState({
    room: "plain",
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
