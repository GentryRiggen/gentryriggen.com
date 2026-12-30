import { SHIP_IDS, WRECK_IDS, defaultWreckOf, getShip } from "./ships";
import { SAILING_TODAY } from "./ships/names";
import type { ShipId, ShipSpec, WreckId } from "./ships/types";

/**
 * The title's groups of ships (1.63): what happens in her story, so a
 * child who can't read finds the ships by their picture (an iceberg, a
 * bump, a storm, a fire, a torpedo). Every ship is in exactly one group,
 * worked out from her data: nothing is placed by hand, so a new ship joins
 * her group with no change here.
 */
export type ShipGroupId =
  "ice" | "crash" | "storm" | "fire" | "leaky" | "war" | "today";

export interface ShipGroup {
  id: ShipGroupId;
  /** Its word, under or beside its icon. */
  word: string;
  /** Its picture: an `Icon` name. */
  icon:
    "iceberg" | "collision" | "storm" | "fire" | "leaky" | "torpedo" | "afloat";
  /** Spoken, for the section and its jump chip. */
  says: string;
}

/** In the title's order: the Titanic's group first. */
export const SHIP_GROUPS: readonly ShipGroup[] = [
  {
    id: "ice",
    word: "Ice",
    icon: "iceberg",
    says: "Ice: ships lost to an iceberg or the pack ice",
  },
  {
    id: "crash",
    word: "Crash",
    icon: "collision",
    says: "Crash: ships that hit another ship or rocks",
  },
  {
    id: "storm",
    word: "Storm",
    icon: "storm",
    says: "Storm: ships in storms, giant waves and gusts of wind",
  },
  {
    id: "fire",
    word: "Fire",
    icon: "fire",
    says: "Fire: ships that caught fire",
  },
  {
    id: "war",
    word: "War",
    icon: "torpedo",
    says: "War: ships hit by torpedoes, mines and bombs",
  },
  {
    id: "leaky",
    word: "Leaky",
    icon: "leaky",
    says: "Leaky: nothing hit her, she just leaked, or melted",
  },
  {
    id: "today",
    word: "Sailing today",
    icon: "afloat",
    says: "Sailing today: real ships that have never sunk",
  },
];

/**
 * Each cause's group. A Record, so a new cause does not compile until it is
 * given one.
 */
const GROUP_OF_CAUSE: Record<ShipSpec["cause"], ShipGroupId> = {
  iceberg: "ice",
  crushed: "ice",
  collision: "crash",
  rocks: "crash",
  sandbar: "crash",
  snag: "crash",
  // Silly, and soggy.
  melt: "leaky",
  storm: "storm",
  wave: "storm",
  gust: "storm",
  fire: "fire",
  adrift: "fire",
  carfire: "fire",
  leaky: "leaky",
  torpedo: "war",
  mine: "war",
  bomb: "war",
  airstrike: "war",
};

/**
 * Her group: "Sailing today" for a real ship that has never sunk, else
 * what happens in the story she plays with none chosen (a ship with no
 * wreck of her own, the Storstad, is with the crash she was in).
 */
export function groupOf(id: ShipId): ShipGroupId {
  if (SAILING_TODAY.has(id)) return "today";
  return GROUP_OF_CAUSE[getShip(defaultWreckOf(id)).cause];
}

/** Every ship's story by what happens in it, for the page of disasters. */
export function wrecksByGroup(): { group: ShipGroup; wrecks: WreckId[] }[] {
  return SHIP_GROUPS.map((group) => ({
    group,
    wrecks: WRECK_IDS.filter(
      (id) => GROUP_OF_CAUSE[getShip(id).cause] === group.id
    ),
  })).filter((g) => g.wrecks.length > 0);
}

/** The groups with their ships (SHIP_IDS order), empty groups left out. */
export function shipsByGroup(
  ids: readonly ShipId[] = SHIP_IDS
): { group: ShipGroup; ships: ShipId[] }[] {
  return SHIP_GROUPS.map((group) => ({
    group,
    ships: ids.filter((id) => groupOf(id) === group.id),
  })).filter((g) => g.ships.length > 0);
}
