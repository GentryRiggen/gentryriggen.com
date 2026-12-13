import type { CardId, CardSpec } from "../battle/types";
import type { ModuleId } from "./modules";

/** Who a commander is, for their portrait and their lines (0.8.0). */
export type CommanderId =
  "brix" | "okoro" | "rook" | "harrow" | "varga" | "kessra";

/** A computer commander: one per battle of the run, the last is the boss. */
export interface Commander {
  id: CommanderId;
  /** Rank and surname, "Sergeant Brix". */
  name: string;
  /** A few words under the name on the ladder. */
  title: string;
  /** What they say before the fight. */
  taunt: string;
  walker: number;
  deck: readonly CardSpec[];
  isBoss: boolean;
  /**
   * An elite fight (0.10.0): a tougher deck and Walker, a skull on the
   * ladder, and a module pick after the reward for beating them.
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
 * The six commanders, in order. Decks get heavier (Brawlers, then Lancers,
 * then Artillery), the middle three each bring a signature mech (Okoro's
 * unseen Stalkers, Harrow's Spotters, Varga's Drone Bay), from Harrow on
 * a few cards have Legs (0.7.0), and the boss brings upgraded cards and a
 * 28-hull Walker. Orders (0.9.0): Okoro scans and jams, Varga brings a
 * Barrage, the boss a mix. Modules (0.10.0): Okoro (battle 2) and Harrow
 * (battle 4) are elite fights, with tougher decks and Walkers, and every
 * commander after Brix has one innate module.
 * Tuned with the run sim (lib/hardpoint/run/__tests__/sim.test.ts): an AI
 * player wins about 20% of runs (17% with 0.9.0's orders, about 22% with
 * 0.10.0's modules and elites, greedy picks) and over 80% reach battle 3:
 * Okoro's elite fight is won about 85% of the time, Rook's about 90%. Even a Scout
 * swarm beats the AI player now and then, so the early commanders
 * are deliberately light.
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
    isBoss: false,
    isElite: true,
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
    isBoss: false,
    isElite: true,
    modules: ["intelFeed"],
  },
  {
    id: "varga",
    name: "General Varga",
    title: "Guns and drones",
    taunt: "Show yourself once. My drones will do the rest.",
    walker: 14,
    deck: [
      ...cards(5, "scout"),
      ...cards(1, "decoy"),
      ...cards(1, "brawler"),
      ...cards(1, "brawler", 0, 0, 1),
      ...cards(1, "lancer"),
      ...cards(1, "dronebay"),
      ...cards(1, "barrage"),
      ...cards(1, "artillery", 1, 0),
    ],
    isBoss: false,
    isElite: false,
    modules: ["targetingUplink"],
  },
  {
    id: "kessra",
    name: "Warlord Kessra",
    title: "The last fortress",
    taunt: "Six battles to reach me. One to lose it all.",
    walker: 28,
    deck: [
      ...cards(2, "scout"),
      ...cards(1, "scout", 1, 0),
      ...cards(1, "overcharge"),
      ...cards(1, "fieldRepair"),
      ...cards(1, "emp"),
      ...cards(2, "brawler"),
      ...cards(1, "brawler", 0, 1),
      ...cards(1, "brawler", 0, 1, 1),
      ...cards(2, "lancer", 1, 0),
      ...cards(1, "artillery"),
    ],
    isBoss: true,
    isElite: false,
    modules: ["scrapShield"],
  },
];

/** The rank half of a commander's name ("Sergeant"). */
export function rankOf(commander: Commander): string {
  return commander.name.split(" ")[0] ?? "";
}

/** The surname half of a commander's name ("Brix"). */
export function surnameOf(commander: Commander): string {
  return commander.name.split(" ").slice(1).join(" ");
}
