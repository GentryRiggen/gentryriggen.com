import type { CardId } from "../battle/types";
import { copies } from "../deck/presets";

/** Who a commander is, for their portrait and their lines (0.8.0). */
export type CommanderId =
  "brix" | "okoro" | "rook" | "harrow" | "varga" | "kessra";

/** A computer commander you can pick to fight (0.12.0). */
export interface Commander {
  id: CommanderId;
  /** Rank and surname, "Sergeant Brix". */
  name: string;
  /** A few words under the name: their tagline. */
  title: string;
  /** What they say before the fight. */
  taunt: string;
  /** Their deck: legal by the deck rules, like yours. */
  deck: readonly CardId[];
  /** The toughest of them (Kessra): a bigger entrance and a bigger blast. */
  isBoss: boolean;
}

/**
 * The six commanders, easiest first. Since 0.12.0 every commander plays a
 * legal 15-card deck of two doctrines, and every Walker has the same 20
 * hull: they differ by how good their deck is. Tuned with the doctrine
 * matrix sim (lib/hardpoint/deck/__tests__/matrix.test.ts): a preset deck
 * in the AI's hands beats Brix most and Kessra least.
 */
export const COMMANDERS: readonly Commander[] = [
  {
    id: "brix",
    name: "Sergeant Brix",
    title: "Scrapyard patrol",
    taunt: "Bolts and bad luck. Let's go.",
    // Neutral and Assault scrap, padded out with fakes.
    deck: [
      ...copies(2, "scout"),
      ...copies(2, "strider"),
      ...copies(1, "lancer"),
      ...copies(2, "brawler"),
      ...copies(2, "fieldRepair"),
      ...copies(2, "decoy"),
      ...copies(2, "scan"),
      ...copies(2, "overcharge"),
    ],
    isBoss: false,
  },
  {
    id: "okoro",
    name: "Captain Okoro",
    title: "Smoke and mirrors",
    taunt: "Half my mechs aren't real. The rest you'll never see.",
    // Shadow tricks.
    deck: [
      ...copies(2, "decoy"),
      ...copies(2, "stalker"),
      ...copies(2, "scan"),
      ...copies(2, "emp"),
      ...copies(2, "scout"),
      ...copies(2, "overcharge"),
      ...copies(2, "brawler"),
      ...copies(1, "fieldRepair"),
    ],
    isBoss: false,
  },
  {
    id: "rook",
    name: "Major Rook",
    title: "The iron line",
    taunt: "Nothing gets past my front row.",
    // Front-row muscle, Spotters and Barrages behind it.
    deck: [
      ...copies(2, "brawler"),
      ...copies(2, "fieldRepair"),
      ...copies(2, "spotter"),
      ...copies(2, "barrage"),
      ...copies(2, "scout"),
      ...copies(2, "strider"),
      ...copies(2, "lancer"),
      ...copies(1, "overcharge"),
    ],
    isBoss: false,
  },
  {
    id: "harrow",
    name: "Colonel Harrow",
    title: "Spot and strike",
    taunt: "My Spotters find it. My hunters finish it.",
    // Shadow and Siege: find them, jam them, drone them.
    deck: [
      ...copies(2, "spotter"),
      ...copies(2, "dronebay"),
      ...copies(1, "barrage"),
      ...copies(2, "stalker"),
      ...copies(2, "scan"),
      ...copies(2, "emp"),
      ...copies(2, "brawler"),
      ...copies(2, "fieldRepair"),
    ],
    isBoss: false,
  },
  {
    id: "varga",
    name: "General Varga",
    title: "Guns and drones",
    taunt: "Show yourself once. My drones will do the rest.",
    // Siege guns and drones, Assault to hold the front.
    deck: [
      ...copies(1, "artillery"),
      ...copies(2, "dronebay"),
      ...copies(2, "spotter"),
      ...copies(2, "barrage"),
      ...copies(2, "brawler"),
      ...copies(2, "fieldRepair"),
      ...copies(2, "scout"),
      ...copies(2, "lancer"),
    ],
    isBoss: false,
  },
  {
    id: "kessra",
    name: "Warlord Kessra",
    title: "The last fortress",
    taunt: "Many have come this far. None went further.",
    // The strongest: Assault and Siege, no fillers.
    deck: [
      ...copies(2, "lancer"),
      ...copies(2, "strider"),
      ...copies(2, "artillery"),
      ...copies(2, "dronebay"),
      ...copies(2, "spotter"),
      ...copies(1, "barrage"),
      ...copies(2, "brawler"),
      ...copies(2, "fieldRepair"),
    ],
    isBoss: true,
  },
];

export const COMMANDER_IDS: readonly CommanderId[] = COMMANDERS.map(
  (c) => c.id
);

/** Is `v` a commander's id? */
export function isCommanderId(v: unknown): v is CommanderId {
  return (
    typeof v === "string" && (COMMANDER_IDS as readonly string[]).includes(v)
  );
}

/** A commander by id. */
export function commanderById(id: CommanderId): Commander {
  const found = COMMANDERS.find((c) => c.id === id);
  if (!found) throw new Error(`No commander ${id}`);
  return found;
}

/** The rank half of a commander's name ("Sergeant"). */
export function rankOf(commander: Commander): string {
  return commander.name.split(" ")[0] ?? "";
}

/** The surname half of a commander's name ("Brix"). */
export function surnameOf(commander: Commander): string {
  return commander.name.split(" ").slice(1).join(" ");
}
