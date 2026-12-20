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
  brix: {
    name: "Magnet arm",
    line: "A blessing is scratched inside the elbow.",
  },
  okoro: { name: "Shrouds", line: "Silver thread runs through every fold." },
  rook: { name: "Battlements", line: "Her signature is under the lip." },
  harrow: {
    name: "Long gun",
    line: "She cut a winter’s worth of distances into the stock.",
  },
  varga: { name: "Drones", line: "They turn together at the lift of a hand." },
  kessra: {
    name: "War fan",
    line: "She carved six village names along the rim.",
  },
  vane: { name: "Mantle", line: "There’s a child’s glove in the lining." },
  rattle: {
    name: "Spikes",
    line: "Every link still bears the strain of the tow.",
  },
  wren: {
    name: "Moth wings",
    line: "She made them fold to fit her kitchen door.",
  },
  pell: { name: "Antennas", line: "She left one tuned to a private channel." },
  ratchet: {
    name: "Exhaust pipes",
    line: "Still warm. Her best lap is scratched on one.",
  },
  teller: {
    name: "Aerials",
    line: "One of them still picks up his show at night.",
  },
  odell: { name: "Howitzer", line: "Polished to a shine, even after you." },
  imre: {
    name: "Drone bays",
    line: "A name is pencilled over every hatch.",
  },
  gristle: {
    name: "Charge racks",
    line: "Empty now. She counted them twice.",
  },
  hollis: {
    name: "Archive drawers",
    line: "One is labelled with your Walker’s old name.",
  },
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
