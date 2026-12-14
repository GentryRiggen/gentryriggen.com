/**
 * What a faction's tree sells (0.17.0; design section 4), as pure data:
 * names, prices and which branch each item sits in. How a colour looks
 * lives in components/hardpoint/tree/looks.ts.
 *
 * - Workshop: deck editing and the three deck slots for the faction.
 *   Always the first buy: the Colours wait for it.
 * - Colours: paints for your mechs, card frame trims and a victory
 *   banner, about 300 Scrap a faction. Never power.
 * - Clearance (0.19.0): C2 to C10, bought in order, each allowing more
 *   tier 2 and tier 3 cards (../deck/tiers.ts). The rank gate lives in
 *   ../ranked/par.ts.
 * - Arsenal (0.22.0): the faction's two unique cards. The first costs 60
 *   and needs Sergeant, the second 120 and Captain (your best-ever rank
 *   on that faction's ladder). Owning one adds it to the faction's pool.
 */

import { hasOwn } from "../../game-kit/compat";
import { ARSENAL } from "../battle/cards";
import { FACTION_IDS } from "../battle/factions";
import type { CardId, FactionId } from "../battle/types";
import { RANK } from "../ranked/ranks";

/** The Workshop's price: one ranked win pays it. */
export const WORKSHOP_COST = 3;

export type ColourKind = "paint" | "trim" | "banner";

export const COLOUR_KINDS: readonly ColourKind[] = ["paint", "trim", "banner"];

export const COLOUR_IDS = [
  "brass-paint-ivory",
  "brass-trim-gilt",
  "brass-banner",
  "brass-paint-court",
  "brass-trim-lacquer",
  "rattlers-paint-lime",
  "rattlers-trim-hazard",
  "rattlers-banner",
  "rattlers-paint-candy",
  "rattlers-trim-chrome",
  "quiet-paint-bone",
  "quiet-trim-violet",
  "quiet-banner",
  "quiet-paint-ember",
  "quiet-trim-ghost",
  "overwatch-paint-night",
  "overwatch-trim-amber",
  "overwatch-banner",
  "overwatch-paint-redteam",
  "overwatch-trim-cleanroom",
] as const;

export type ColourId = (typeof COLOUR_IDS)[number];

export interface ColourItem {
  id: ColourId;
  faction: FactionId;
  kind: ColourKind;
  name: string;
  /** One line of plain words. */
  blurb: string;
  cost: number;
}

/** Every faction's Colours, cheapest first within a faction. */
export const COLOURS: Readonly<Record<ColourId, ColourItem>> = {
  "brass-trim-gilt": {
    id: "brass-trim-gilt",
    faction: "brass",
    kind: "trim",
    name: "Gilded Frame",
    blurb: "Gold leaf round every card you play.",
    cost: 30,
  },
  "brass-paint-ivory": {
    id: "brass-paint-ivory",
    faction: "brass",
    kind: "paint",
    name: "Ivory Parade",
    blurb: "Parade-ground ivory plate, the brass kept bright.",
    cost: 40,
  },
  "brass-banner": {
    id: "brass-banner",
    faction: "brass",
    kind: "banner",
    name: "Vane's Standard",
    blurb: "Win, and the Marshal's colours drop over the field.",
    cost: 60,
  },
  "brass-paint-court": {
    id: "brass-paint-court",
    faction: "brass",
    kind: "paint",
    name: "Midnight Court",
    blurb: "Deep navy plate with gold, for evening functions.",
    cost: 80,
  },
  "brass-trim-lacquer": {
    id: "brass-trim-lacquer",
    faction: "brass",
    kind: "trim",
    name: "Black Lacquer",
    blurb: "Black frames with a thin brass line.",
    cost: 90,
  },
  "rattlers-trim-hazard": {
    id: "rattlers-trim-hazard",
    faction: "rattlers",
    kind: "trim",
    name: "Hazard Tape",
    blurb: "Warning yellow round every card. Stand back.",
    cost: 30,
  },
  "rattlers-paint-lime": {
    id: "rattlers-paint-lime",
    faction: "rattlers",
    kind: "paint",
    name: "Toxic Lime",
    blurb: "Glow-in-the-dark green with yellow stripes.",
    cost: 40,
  },
  "rattlers-banner": {
    id: "rattlers-banner",
    faction: "rattlers",
    kind: "banner",
    name: "Checkered Flag",
    blurb: "Win, and Boss Rattle waves you over the line.",
    cost: 60,
  },
  "rattlers-paint-candy": {
    id: "rattlers-paint-candy",
    faction: "rattlers",
    kind: "paint",
    name: "Candy Purple",
    blurb: "Hot-rod purple with pink stripes. Loud on purpose.",
    cost: 80,
  },
  "rattlers-trim-chrome": {
    id: "rattlers-trim-chrome",
    faction: "rattlers",
    kind: "trim",
    name: "Chrome Edge",
    blurb: "Polished chrome round every card.",
    cost: 90,
  },
  "quiet-trim-violet": {
    id: "quiet-trim-violet",
    faction: "quiet",
    kind: "trim",
    name: "Violet Thread",
    blurb: "A thin violet line round every card.",
    cost: 30,
  },
  "quiet-paint-bone": {
    id: "quiet-paint-bone",
    faction: "quiet",
    kind: "paint",
    name: "Bone White",
    blurb: "Pale as a sheet, with one red line.",
    cost: 40,
  },
  "quiet-banner": {
    id: "quiet-banner",
    faction: "quiet",
    kind: "banner",
    name: "The Still Pennant",
    blurb: "Win, and a grey pennant hangs, very politely.",
    cost: 60,
  },
  "quiet-paint-ember": {
    id: "quiet-paint-ember",
    faction: "quiet",
    kind: "paint",
    name: "Ash and Ember",
    blurb: "Burnt black plate with an orange line.",
    cost: 80,
  },
  "quiet-trim-ghost": {
    id: "quiet-trim-ghost",
    faction: "quiet",
    kind: "trim",
    name: "Ghost Wire",
    blurb: "Pale frames, nearly not there.",
    cost: 90,
  },
  "overwatch-trim-amber": {
    id: "overwatch-trim-amber",
    faction: "overwatch",
    kind: "trim",
    name: "Amber Alert",
    blurb: "Amber frames round every card.",
    cost: 30,
  },
  "overwatch-paint-night": {
    id: "overwatch-paint-night",
    faction: "overwatch",
    kind: "paint",
    name: "Night Shift",
    blurb: "Dark slate panels with cyan lenses.",
    cost: 40,
  },
  "overwatch-banner": {
    id: "overwatch-banner",
    faction: "overwatch",
    kind: "banner",
    name: "The Director's Seal",
    blurb: "Win, and the result is stamped and filed.",
    cost: 60,
  },
  "overwatch-paint-redteam": {
    id: "overwatch-paint-redteam",
    faction: "overwatch",
    kind: "paint",
    name: "Red Team",
    blurb: "Exercise red, for playing the enemy.",
    cost: 80,
  },
  "overwatch-trim-cleanroom": {
    id: "overwatch-trim-cleanroom",
    faction: "overwatch",
    kind: "trim",
    name: "Clean Room",
    blurb: "Spotless white frames with a blue line.",
    cost: 90,
  },
};

export function isColourId(v: unknown): v is ColourId {
  return typeof v === "string" && hasOwn(COLOURS, v);
}

/** A faction's Colours, cheapest first. */
export function coloursOf(faction: FactionId): ColourItem[] {
  return Object.values(COLOURS)
    .filter((c) => c.faction === faction)
    .sort((a, b) => a.cost - b.cost);
}

export const CLEARANCE_IDS = [
  "clearance-2",
  "clearance-3",
  "clearance-4",
  "clearance-5",
  "clearance-6",
  "clearance-7",
  "clearance-8",
  "clearance-9",
  "clearance-10",
] as const;

/** A Clearance to buy: C2 to C10 (C1 comes with every faction). */
export type ClearanceId = (typeof CLEARANCE_IDS)[number];

export function isClearanceId(v: unknown): v is ClearanceId {
  return (
    typeof v === "string" && (CLEARANCE_IDS as readonly string[]).includes(v)
  );
}

/** The Clearance an id buys: "clearance-4" is 4. */
export function clearanceLevel(id: ClearanceId): number {
  return Number(id.slice("clearance-".length));
}

/** The id that buys Clearance `level` (2 to 10). */
export function clearanceId(level: number): ClearanceId {
  return `clearance-${level}` as ClearanceId;
}

/** Clearance N costs 10 × (N − 1): 10 for C2 up to 90 for C10, 450 in all. */
export function clearanceCost(id: ClearanceId): number {
  return 10 * (clearanceLevel(id) - 1);
}

/** A unique card to buy: its id is the card's (0.22.0). */
export type ArsenalId =
  | "holdTheLine"
  | "cathedral"
  | "wrecker"
  | "allIn"
  | "wraith"
  | "blackout"
  | "hunterKiller"
  | "orbitalLance";

/** Every unique card, each faction's two in its tree's order. */
export const ARSENAL_IDS: readonly ArsenalId[] = FACTION_IDS.flatMap(
  (f) => ARSENAL[f] as readonly CardId[]
) as ArsenalId[];

export function isArsenalId(v: unknown): v is ArsenalId {
  return (
    typeof v === "string" && (ARSENAL_IDS as readonly string[]).includes(v)
  );
}

/** The Arsenal's prices and rank gates, first card then second. */
export const ARSENAL_COSTS: readonly [number, number] = [60, 120];
export const ARSENAL_RANKS: readonly [number, number] = [
  RANK.sergeant,
  RANK.captain,
];

/** Whose tree sells a unique card. */
export function arsenalFaction(id: ArsenalId): FactionId {
  const found = FACTION_IDS.find((f) =>
    (ARSENAL[f] as readonly CardId[]).includes(id)
  );
  if (!found) throw new Error(`No faction sells ${id}`);
  return found;
}

/** 0 for a faction's first unique card, 1 for its second. */
export function arsenalSlot(id: ArsenalId): 0 | 1 {
  return ARSENAL[arsenalFaction(id)][0] === id ? 0 : 1;
}

/** A unique card's price: 60 for the first, 120 for the second. */
export function arsenalCost(id: ArsenalId): number {
  return ARSENAL_COSTS[arsenalSlot(id)];
}

/** The best-ever rank on its faction's ladder a unique card needs. */
export function arsenalRank(id: ArsenalId): number {
  return ARSENAL_RANKS[arsenalSlot(id)];
}
