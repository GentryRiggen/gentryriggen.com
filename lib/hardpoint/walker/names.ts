import type { CommanderId } from "../commander/commanders";

/** What your Walker is called until you name it (the Hangar, 0.29.0). */
export const YOUR_WALKER = "Old Thunder";

/** Each commander's Walker, shown on the matchup screen (0.26.0). */
export const WALKER_NAMES: Readonly<Record<CommanderId, string>> = {
  brix: "Junkyard Saint",
  okoro: "Nobody Home",
  rook: "The Keep",
  harrow: "Long Look",
  varga: "The Flock",
  kessra: "Last Fortress",
  vane: "Grand Finale",
  rattle: "Loud Mouth",
  wren: "Pin Drop",
  pell: "Good Behaviour",
};
