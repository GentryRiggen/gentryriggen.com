import type { CardId, CardSpec } from "../battle/types";
import type { ModuleId } from "./modules";

/** Who a commander is, for their portrait and their lines (0.8.0). */
export type CommanderId =
  "brix" | "okoro" | "rook" | "harrow" | "varga" | "kessra";

/** A computer commander: one per row of the run map, the last is the boss. */
export interface Commander {
  id: CommanderId;
  /** Rank and surname, "Sergeant Brix". */
  name: string;
  /** A few words under the name on the map. */
  title: string;
  /** What they say before the fight. */
  taunt: string;
  walker: number;
  deck: readonly CardSpec[];
  isBoss: boolean;
  /**
   * An elite fight (0.10.0): a tougher deck and Walker, a skull on the
   * map, and a module pick after the reward for beating them.
   */
  isElite: boolean;
  /** Their innate modules (0.10.0), public like yours. */
  modules: readonly ModuleId[];
}

/** `count` copies of a unit, optionally upgraded. */
function cards(
  count: number,
  unit: CardId,
  guns = 0,
  plating = 0,
  legs = 0
): CardSpec[] {
  return Array.from({ length: count }, () => ({ unit, guns, plating, legs }));
}

/**
 * The six commanders, in order: one for each row of the run map (0.11.0),
 * the boss at the top. Decks get heavier (Brawlers, then Lancers, then
 * Artillery), the middle three each bring a signature mech (Okoro's unseen
 * Stalkers, Harrow's Spotters, Varga's Drone Bay), from Harrow on a few
 * cards have Legs (0.7.0), and the boss brings upgraded cards and a
 * 28-hull Walker. Orders (0.9.0): Okoro scans and jams, Varga brings a
 * Barrage, the boss a mix. Modules (0.10.0): every commander after Brix has
 * one innate module.
 *
 * These are the plain fights on the map. An elite node in a row meets that
 * row's commander in their elite form (ELITES): a tougher deck and Walker.
 * Okoro and Harrow's plain forms are their 0.9.0 decks; their elite forms
 * are the 0.10.0 ladder's elite fights.
 * Tuned with the run sim (lib/hardpoint/run/__tests__/sim.test.ts).
 */
export const COMMANDERS: readonly Commander[] = [
  {
    id: "brix",
    name: "Sergeant Brix",
    title: "Scrapyard patrol",
    taunt: "Bolts and bad luck. Let's go.",
    walker: 10,
    deck: [...cards(7, "scout"), ...cards(4, "decoy"), ...cards(1, "brawler")],
    isBoss: false,
    isElite: false,
    modules: [],
  },
  {
    id: "okoro",
    name: "Captain Okoro",
    title: "Smoke and mirrors",
    taunt: "Half my mechs aren't real. The rest you'll never see.",
    walker: 12,
    deck: [
      ...cards(4, "scout"),
      ...cards(3, "decoy"),
      ...cards(1, "brawler"),
      ...cards(2, "stalker"),
      ...cards(1, "scan"),
      ...cards(1, "emp"),
    ],
    isBoss: false,
    isElite: false,
    modules: ["signalJammer"],
  },
  {
    id: "rook",
    name: "Major Rook",
    title: "The iron line",
    taunt: "Nothing gets past my front row.",
    walker: 16,
    deck: [
      ...cards(6, "scout"),
      ...cards(2, "decoy"),
      ...cards(3, "brawler"),
      ...cards(1, "lancer"),
    ],
    isBoss: false,
    isElite: false,
    modules: ["reinforcedFrame"],
  },
  {
    id: "harrow",
    name: "Colonel Harrow",
    title: "Spot and strike",
    taunt: "My Spotters find it. My Lancers finish it.",
    walker: 14,
    deck: [
      ...cards(4, "scout"),
      ...cards(2, "decoy"),
      ...cards(1, "brawler"),
      ...cards(1, "brawler", 0, 0, 1),
      ...cards(2, "spotter"),
      ...cards(1, "lancer"),
      ...cards(1, "lancer", 1, 0),
    ],
    isBoss: false,
    isElite: false,
    modules: ["intelFeed"],
  },
  {
    id: "varga",
    name: "General Varga",
    title: "Guns and drones",
    taunt: "Show yourself once. My drones will do the rest.",
    walker: 12,
    deck: [
      ...cards(5, "scout"),
      ...cards(1, "decoy"),
      ...cards(1, "brawler"),
      ...cards(1, "brawler", 0, 0, 1),
      ...cards(1, "lancer"),
      ...cards(1, "dronebay"),
      ...cards(1, "barrage"),
      ...cards(1, "artillery"),
    ],
    isBoss: false,
    isElite: false,
    modules: ["targetingUplink"],
  },
  {
    id: "kessra",
    name: "Warlord Kessra",
    title: "The last fortress",
    taunt: "You crossed the whole map to lose here.",
    walker: 28,
    deck: [
      ...cards(2, "scout"),
      ...cards(1, "scout", 1, 0),
      ...cards(1, "overcharge"),
      ...cards(1, "fieldRepair"),
      ...cards(1, "emp"),
      ...cards(3, "brawler"),
      ...cards(1, "brawler", 0, 1, 1),
      ...cards(2, "lancer", 1, 0),
      ...cards(1, "artillery"),
    ],
    isBoss: true,
    isElite: false,
    modules: ["scrapShield"],
  },
];

const byId = (id: CommanderId): Commander => {
  const found = COMMANDERS.find((c) => c.id === id);
  if (!found) throw new Error(`No commander ${id}`);
  return found;
};

/**
 * The elite forms (0.10.0; on the map since 0.11.0): a skull on the map,
 * their own entrance lines, a tougher deck and Walker, and a module pick
 * after the reward for beating them. Elites only appear from the second
 * row, so Brix has none, and the boss is the boss.
 */
export const ELITES: Readonly<Partial<Record<CommanderId, Commander>>> = {
  okoro: {
    ...byId("okoro"),
    walker: 15,
    deck: [
      ...cards(4, "scout"),
      ...cards(2, "decoy"),
      ...cards(2, "brawler"),
      ...cards(1, "stalker"),
      ...cards(1, "stalker", 1, 0),
      ...cards(1, "scan"),
      ...cards(1, "emp"),
    ],
    isElite: true,
  },
  rook: {
    ...byId("rook"),
    walker: 18,
    deck: [
      ...cards(5, "scout"),
      ...cards(1, "decoy"),
      ...cards(1, "brawler"),
      ...cards(2, "brawler", 0, 1),
      ...cards(2, "lancer"),
      ...cards(1, "lancer", 1, 0),
    ],
    isElite: true,
  },
  harrow: {
    ...byId("harrow"),
    walker: 17,
    deck: [
      ...cards(4, "scout"),
      ...cards(1, "decoy"),
      ...cards(1, "brawler", 0, 1),
      ...cards(1, "brawler", 0, 1, 1),
      ...cards(2, "spotter"),
      ...cards(1, "lancer"),
      ...cards(2, "lancer", 1, 0),
    ],
    isElite: true,
  },
  varga: {
    ...byId("varga"),
    walker: 16,
    deck: [
      ...cards(4, "scout"),
      ...cards(1, "decoy"),
      ...cards(1, "brawler", 0, 1),
      ...cards(1, "brawler", 0, 0, 1),
      ...cards(1, "lancer", 1, 0),
      ...cards(2, "dronebay"),
      ...cards(1, "barrage"),
      ...cards(1, "artillery", 1, 0),
    ],
    isElite: true,
  },
};

/**
 * The short fight an event can lead to (the scrap drone swarm): Brix's
 * patrol with a small Walker. Winning it gives a reward pick.
 */
export const SKIRMISH: Commander = {
  ...byId("brix"),
  title: "Scrap drone swarm",
  taunt: "My drones never sleep. Neither will you.",
  walker: 7,
  deck: [...cards(8, "scout"), ...cards(3, "decoy"), ...cards(1, "brawler")],
};

/** The rank half of a commander's name ("Sergeant"). */
export function rankOf(commander: Commander): string {
  return commander.name.split(" ")[0] ?? "";
}

/** The surname half of a commander's name ("Brix"). */
export function surnameOf(commander: Commander): string {
  return commander.name.split(" ").slice(1).join(" ");
}
