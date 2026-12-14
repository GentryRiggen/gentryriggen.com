import type { CardId, FactionId } from "../battle/types";
import { STARTER_BY_FACTION } from "../deck/presets";

/** Who a commander is, for their portrait and their lines (0.8.0). */
export type CommanderId =
  | "brix"
  | "okoro"
  | "rook"
  | "harrow"
  | "varga"
  | "kessra"
  | "vane"
  | "rattle"
  | "wren"
  | "pell";

/** A computer commander you can pick to fight (0.12.0). */
export interface Commander {
  id: CommanderId;
  /** Rank and surname, "Sergeant Brix". */
  name: string;
  /** A few words under the name: their tagline. */
  title: string;
  /** What they say before the fight. */
  taunt: string;
  /** Whose side they fight for (0.14.0): their deck's pool and trait. */
  faction: FactionId;
  /** Their deck: legal by the deck rules, like yours. */
  deck: readonly CardId[];
  /**
   * How much they misjudge (0.14.0): each move's worth is blurred by up to
   * this much (lib/hardpoint/battle/ai.ts `Sharpness`). 0 plays as well as
   * the AI can. Decks are nearly fixed by faction now, so this is what
   * orders the ladder.
   */
  noise: number;
  /**
   * Their Walker's hull (0.14.0): below 20 for the first commanders, a
   * handicap you can see on their hull bar. Never a hidden edge.
   */
  walkerHull: number;
  /** The toughest of them (Kessra): a bigger entrance and a bigger blast. */
  isBoss: boolean;
  /** One of the four faction leaders (Practice only, 0.14.0). */
  isLeader: boolean;
}

/** A starter deck with one card fewer of `drop` and one more of `add`. */
function swapped(faction: FactionId, drop: CardId, add: CardId): CardId[] {
  const cards = [...STARTER_BY_FACTION[faction].cards];
  cards.splice(cards.indexOf(drop), 1);
  return [...cards, add];
}

/**
 * The six commanders of the ranked ladder, easiest first. Since 0.14.0
 * each is a lieutenant of a faction and plays a legal deck of it. Decks of
 * one faction differ by a card at most, so they differ by how sharply they
 * play (`noise`) and, for the first ones, a smaller Walker anyone can see;
 * Kessra carries a second Artillery. Tuned with the faction matrix sim
 * (lib/hardpoint/deck/__tests__/matrix.test.ts): the starters in the AI's
 * hands beat Brix most and Kessra least.
 */
export const COMMANDERS: readonly Commander[] = [
  {
    id: "brix",
    name: "Sergeant Brix",
    title: "Red Rattlers scrap crew",
    taunt: "Bolts and bad luck. Let's go.",
    faction: "rattlers",
    deck: STARTER_BY_FACTION.rattlers.cards,
    noise: 3,
    walkerHull: 14,
    isBoss: false,
    isLeader: false,
  },
  {
    id: "okoro",
    name: "Captain Okoro",
    title: "Smoke and mirrors",
    taunt: "Half my mechs aren't real. The rest you'll never see.",
    faction: "quiet",
    deck: STARTER_BY_FACTION.quiet.cards,
    noise: 3,
    walkerHull: 15,
    isBoss: false,
    isLeader: false,
  },
  {
    id: "rook",
    name: "Major Rook",
    title: "The iron line",
    taunt: "Nothing gets past my front row.",
    faction: "brass",
    deck: STARTER_BY_FACTION.brass.cards,
    noise: 0.9,
    walkerHull: 18,
    isBoss: false,
    isLeader: false,
  },
  {
    id: "harrow",
    name: "Colonel Harrow",
    title: "Spot and strike",
    taunt: "My Spotters find it. My hunters finish it.",
    faction: "overwatch",
    deck: STARTER_BY_FACTION.overwatch.cards,
    noise: 0.4,
    walkerHull: 20,
    isBoss: false,
    isLeader: false,
  },
  {
    id: "varga",
    name: "General Varga",
    title: "Guns and drones",
    taunt: "Show yourself once. My drones will do the rest.",
    faction: "overwatch",
    deck: STARTER_BY_FACTION.overwatch.cards,
    noise: 0,
    walkerHull: 20,
    isBoss: false,
    isLeader: false,
  },
  {
    id: "kessra",
    name: "Warlord Kessra",
    title: "The last fortress",
    taunt: "Many have come this far. None went further.",
    faction: "brass",
    deck: swapped("brass", "flare", "artillery"),
    noise: 1.5,
    walkerHull: 20,
    isBoss: true,
    isLeader: false,
  },
];

/**
 * The four faction leaders (0.14.0): Practice opponents, and the face of
 * your own faction on the menus and your Walker. They play their starter
 * deck as sharply as the AI can.
 */
export const LEADERS: readonly Commander[] = [
  {
    id: "vane",
    name: "Marshal Vane",
    title: "Brass Legion",
    taunt: "Ah, a challenger. How quaint.",
    faction: "brass",
    deck: STARTER_BY_FACTION.brass.cards,
    noise: 0,
    walkerHull: 20,
    isBoss: false,
    isLeader: true,
  },
  {
    id: "rattle",
    name: "Boss Rattle",
    title: "Red Rattlers",
    taunt: "Oh, you brought a PLAN? Cute. I brought eleven mechs.",
    faction: "rattlers",
    deck: STARTER_BY_FACTION.rattlers.cards,
    noise: 0,
    walkerHull: 20,
    isBoss: false,
    isLeader: true,
  },
  {
    id: "wren",
    name: "Wren",
    title: "The Quiet",
    taunt: "Oh, sorry. I've been here the whole time.",
    faction: "quiet",
    deck: STARTER_BY_FACTION.quiet.cards,
    noise: 0,
    walkerHull: 20,
    isBoss: false,
    isLeader: true,
  },
  {
    id: "pell",
    name: "Director Pell",
    title: "Overwatch",
    taunt: "I've watched four thousand of your turns.",
    faction: "overwatch",
    deck: STARTER_BY_FACTION.overwatch.cards,
    noise: 0,
    walkerHull: 20,
    isBoss: false,
    isLeader: true,
  },
];

/** Every opponent: the ladder's commanders, then the leaders. */
export const OPPONENTS: readonly Commander[] = [...COMMANDERS, ...LEADERS];

/** Each faction's leader. */
export function leaderOf(faction: FactionId): Commander {
  const found = LEADERS.find((c) => c.faction === faction);
  if (!found) throw new Error(`No leader for ${faction}`);
  return found;
}

/** Every opponent's id, ladder first. */
export const COMMANDER_IDS: readonly CommanderId[] = OPPONENTS.map((c) => c.id);

/** Is `v` a commander's id? */
export function isCommanderId(v: unknown): v is CommanderId {
  return (
    typeof v === "string" && (COMMANDER_IDS as readonly string[]).includes(v)
  );
}

/** A commander by id. */
export function commanderById(id: CommanderId): Commander {
  const found = OPPONENTS.find((c) => c.id === id);
  if (!found) throw new Error(`No commander ${id}`);
  return found;
}

/** The rank half of a commander's name ("Sergeant"; Wren has none). */
export function rankOf(commander: Commander): string {
  const parts = commander.name.split(" ");
  return parts.length > 1 ? parts[0] : "";
}

/** The surname half of a commander's name ("Brix", "Wren"). */
export function surnameOf(commander: Commander): string {
  const parts = commander.name.split(" ");
  return parts.length > 1 ? parts.slice(1).join(" ") : commander.name;
}
