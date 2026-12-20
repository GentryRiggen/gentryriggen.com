import type { CommanderId } from "../commander/commanders";

/** What your Walker is called until you name it (the Hangar, 0.42.0). */
export const YOUR_WALKER = "Old Thunder";

/** The longest name your Walker can have. */
export const WALKER_NAME_MAX = 16;

/**
 * A typed (or stored) name made safe to keep and draw: control characters
 * out, spaces tidied, cut to length by whole characters. "" when there is
 * nothing left, which means it goes by `YOUR_WALKER`.
 */
export function cleanWalkerName(v: unknown): string {
  if (typeof v !== "string") return "";
  const tidy = v
    .replace(/[\p{Cc}\p{Cf}\p{Cs}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(tidy).slice(0, WALKER_NAME_MAX).join("").trim();
}

/** What to call your Walker. */
export function walkerNameOf(save: { walkerName: string }): string {
  return save.walkerName || YOUR_WALKER;
}

/** Each commander's Walker, shown on the matchup screen (0.28.0). */
export const WALKER_NAMES: Readonly<Record<CommanderId, string>> = {
  brix: "Junkyard Saint",
  okoro: "Nobody Home",
  rook: "The Keep",
  harrow: "Long Look",
  varga: "The Flock",
  kessra: "Last Fortress",
  vane: "Grand Finale",
  rattle: "Klaxon",
  wren: "Pin Drop",
  pell: "Good Behaviour",
  ratchet: "Burnout",
  teller: "Dead Air",
  odell: "Parade Rest",
  imre: "Hive",
  gristle: "Short Fuse",
  hollis: "Lost Property",
};
