import type { CardId, FactionId } from "../battle/types";
import { COMMANDER_DECKS, LEADER_DECKS, swapCard } from "../deck/presets";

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
  /**
   * Their deck: legal by the deck rules, like yours, at Clearance 2
   * (0.19.0; a leader's carries its faction's unique cards, 0.22.0).
   * Practice plays it as it is; ranked trims it to their par.
   */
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
  /**
   * Looks a move ahead (0.23.0, lib/hardpoint/battle/lookahead.ts): the
   * four leaders, General Varga and Warlord Kessra. Ranked sets it by
   * your rank instead (General up).
   */
  isSharp: boolean;
  /** The toughest of them (Kessra): a bigger entrance and a bigger blast. */
  isBoss: boolean;
  /** One of the four faction leaders (Practice only, 0.14.0). */
  isLeader: boolean;
}

/**
 * The six commanders of the ranked ladder, easiest first. Since 0.14.0
 * each is a lieutenant of a faction and plays a legal deck of it. Decks of
 * one faction differ by a card at most, so they differ by how sharply they
 * play (`noise`) and, for the first ones, a smaller Walker anyone can see;
 * Kessra plays as sharply as Varga, with a Flare traded for a Militia;
 * since 0.23.0 both look a move ahead. Tuned with the faction matrix sim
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
    deck: COMMANDER_DECKS.rattlers,
    noise: 3,
    walkerHull: 14,
    isBoss: false,
    isSharp: false,
    isLeader: false,
  },
  {
    id: "okoro",
    name: "Captain Okoro",
    title: "Smoke and mirrors",
    taunt: "Half my mechs aren't real. The rest you'll never see.",
    faction: "quiet",
    deck: COMMANDER_DECKS.quiet,
    noise: 3,
    walkerHull: 15,
    isBoss: false,
    isSharp: false,
    isLeader: false,
  },
  {
    id: "rook",
    name: "Major Rook",
    title: "The iron line",
    taunt: "Nothing gets past my front row.",
    faction: "brass",
    deck: COMMANDER_DECKS.brass,
    noise: 0.9,
    walkerHull: 18,
    isBoss: false,
    isSharp: false,
    isLeader: false,
  },
  {
    id: "harrow",
    name: "Colonel Harrow",
    title: "Spot and strike",
    taunt: "My Spotters find it. My hunters finish it.",
    faction: "overwatch",
    deck: COMMANDER_DECKS.overwatch,
    noise: 0.4,
    walkerHull: 20,
    isBoss: false,
    isSharp: false,
    isLeader: false,
  },
  {
    id: "varga",
    name: "General Varga",
    title: "Guns and drones",
    taunt: "Show yourself once. My drones will do the rest.",
    faction: "overwatch",
    deck: COMMANDER_DECKS.overwatch,
    noise: 0,
    walkerHull: 20,
    isBoss: false,
    isSharp: true,
    isLeader: false,
  },
  {
    id: "kessra",
    name: "Warlord Kessra",
    title: "The last fortress",
    taunt: "Many have come this far. None went further.",
    faction: "brass",
    // Two Artillery and two Militia (the Brass deck carries two Artillery
    // since 0.22.4). Noise 1.5 until then: with Brass's numbers trimmed for
    // the counters she fell behind Varga, so she now plays as sharply.
    deck: swapCard(COMMANDER_DECKS.brass, "flare", "militia"),
    noise: 0,
    walkerHull: 20,
    isBoss: true,
    isSharp: true,
    isLeader: false,
  },
];

/**
 * The four faction leaders (0.14.0): Practice opponents, and the face of
 * your own faction on the menus and your Walker. They play their faction's
 * deck with its unique cards in (`LEADER_DECKS`, 0.22.0) as sharply as
 * the AI can, and they are the ranked opponents from Captain up.
 */
export const LEADERS: readonly Commander[] = [
  {
    id: "vane",
    name: "Marshal Vane",
    title: "Brass Legion",
    taunt: "Ah, a challenger. How quaint.",
    faction: "brass",
    deck: LEADER_DECKS.brass,
    noise: 0,
    walkerHull: 20,
    isBoss: false,
    isSharp: true,
    isLeader: true,
  },
  {
    id: "rattle",
    name: "Boss Rattle",
    title: "Red Rattlers",
    taunt: "Oh, you brought a PLAN? Cute. I brought eleven mechs.",
    faction: "rattlers",
    deck: LEADER_DECKS.rattlers,
    noise: 0,
    walkerHull: 20,
    isBoss: false,
    isSharp: true,
    isLeader: true,
  },
  {
    id: "wren",
    name: "Wren",
    title: "The Quiet",
    taunt: "Oh, sorry. I've been here the whole time.",
    faction: "quiet",
    deck: LEADER_DECKS.quiet,
    noise: 0,
    walkerHull: 20,
    isBoss: false,
    isSharp: true,
    isLeader: true,
  },
  {
    id: "pell",
    name: "Director Pell",
    title: "Overwatch",
    taunt: "I've watched four thousand of your turns.",
    faction: "overwatch",
    deck: LEADER_DECKS.overwatch,
    noise: 0,
    walkerHull: 20,
    isBoss: false,
    isSharp: true,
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
