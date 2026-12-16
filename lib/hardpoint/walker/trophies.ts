/**
 * Trophies (0.43.0): beat a commander for the first time, ranked or in
 * Practice, and the signature part off their Walker is yours to wear. One at
 * a time, looks only. Nothing is stored but which one you wear: what you
 * have comes from the wins in the save's `vs`.
 */

import {
  type CommanderId,
  isCommanderId,
  OPPONENTS,
} from "../commander/commanders";
import type { WinLoss } from "../match";

/** The part, and what you say when you take it. */
export const TROPHIES: Readonly<
  Record<CommanderId, { name: string; line: string }>
> = {
  brix: { name: "Magnet arm", line: "He'll build another one by Friday." },
  okoro: { name: "Shrouds", line: "You never heard them come loose." },
  rook: { name: "Battlements", line: "The Keep is missing a few stones." },
  harrow: { name: "Long gun", line: "Now you can see them coming." },
  varga: { name: "Drones", line: "They follow you now." },
  kessra: { name: "War fan", line: "The last fortress, in pieces." },
  vane: { name: "Mantle", line: "Every finale needs one." },
  rattle: { name: "Spikes", line: "Still warm. Still loud." },
  wren: { name: "Moth wings", line: "Taken without a sound." },
  pell: { name: "Antennas", line: "You hear everything now." },
};

type Records = Readonly<Record<CommanderId, WinLoss>>;

export function hasTrophy(vs: Records, id: CommanderId): boolean {
  return vs[id].won > 0;
}

/** The trophy a battle just won you: your first win over that commander. */
export function trophyWon(before: Records, after: Records): CommanderId | null {
  const won = OPPONENTS.find(
    (c) => !hasTrophy(before, c.id) && hasTrophy(after, c.id)
  );
  return won?.id ?? null;
}

/** A stored trophy, if it is one you have. */
export function parseTrophy(v: unknown, vs: Records): CommanderId | null {
  return isCommanderId(v) && hasTrophy(vs, v) ? v : null;
}
