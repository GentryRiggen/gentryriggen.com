/**
 * What a faction's tree sells (0.17.0; design section 4), as pure data:
 * names, prices and which branch each item sits in. How a colour looks
 * lives in components/hardpoint/tree/looks.ts.
 *
 * - Workshop: deck editing and the three deck slots for the faction.
 *   Always the first buy: the Colours wait for it.
 * - Colours: paints for your mechs, card frame trims and a victory
 *   banner, about 300 Scrap a faction. Never power.
 * - Clearance (0.18) and Arsenal (0.19) are still to come: the tree shows
 *   them as rows marked "Coming soon", with their planned prices here so
 *   the pacing test can sum a whole tree.
 */

import { hasOwn } from "../../game-kit/compat";
import type { FactionId } from "../battle/types";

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

/**
 * The branches still to come (0.18 and 0.19), with their planned prices
 * from the design, for the "Coming soon" rows and the pacing test.
 */
export const PLANNED = {
  /** C2 to C10. */
  clearance: [10, 20, 30, 40, 50, 60, 70, 80, 90],
  /** The two unique cards. */
  arsenal: [60, 120],
} as const;
