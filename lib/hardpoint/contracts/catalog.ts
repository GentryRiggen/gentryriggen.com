/**
 * The contracts faction leaders post (0.80.0): each template's targets and
 * pay, daily and weekly. Data only; ./contracts.ts deals them out.
 */

import type { FactionId } from "../battle/types";

export type TemplateId =
  | "win"
  | "winAs"
  | "winVs"
  | "fight"
  | "kills"
  | "walker"
  | "orders"
  | "mechs"
  | "clean"
  | "chain"
  | "duel";

export type ContractKind = "daily" | "weekly";

/** How far a contract runs and what it pays when finished. */
export interface Terms {
  target: number;
  scrap: number;
}

export interface Template {
  id: TemplateId;
  daily: Terms;
  /** Null: never a weekly. */
  weekly: Terms | null;
  /** Names a faction: one you play (`as`), or any you fight (`vs`). */
  faction: "as" | "vs" | null;
  /** Only for a save that can play duels. */
  isDuel?: boolean;
}

/** Every template, in the spec's order (the deal reads them in it). */
export const TEMPLATES: readonly Template[] = [
  {
    id: "win",
    daily: { target: 2, scrap: 20 },
    weekly: { target: 10, scrap: 80 },
    faction: null,
  },
  {
    id: "winAs",
    daily: { target: 2, scrap: 25 },
    weekly: { target: 5, scrap: 80 },
    faction: "as",
  },
  {
    id: "winVs",
    daily: { target: 1, scrap: 15 },
    weekly: null,
    faction: "vs",
  },
  {
    id: "fight",
    daily: { target: 3, scrap: 15 },
    weekly: null,
    faction: null,
  },
  {
    id: "kills",
    daily: { target: 10, scrap: 20 },
    weekly: { target: 50, scrap: 80 },
    faction: null,
  },
  {
    id: "walker",
    daily: { target: 30, scrap: 20 },
    weekly: { target: 150, scrap: 80 },
    faction: null,
  },
  {
    id: "orders",
    daily: { target: 8, scrap: 15 },
    weekly: null,
    faction: null,
  },
  {
    id: "mechs",
    daily: { target: 15, scrap: 15 },
    weekly: null,
    faction: null,
  },
  {
    id: "clean",
    daily: { target: 1, scrap: 20 },
    weekly: { target: 3, scrap: 80 },
    faction: null,
  },
  {
    id: "chain",
    daily: { target: 1, scrap: 20 },
    weekly: null,
    faction: null,
  },
  {
    id: "duel",
    daily: { target: 1, scrap: 20 },
    weekly: null,
    faction: null,
    isDuel: true,
  },
];

export const TEMPLATE_IDS: readonly TemplateId[] = TEMPLATES.map((t) => t.id);

export function isTemplateId(v: unknown): v is TemplateId {
  return (
    typeof v === "string" && (TEMPLATE_IDS as readonly string[]).includes(v)
  );
}

export function templateOf(id: TemplateId): Template {
  const found = TEMPLATES.find((t) => t.id === id);
  if (!found) throw new Error(`No contract template ${id}`);
  return found;
}

/** A template's terms for `kind`, or null if it has none. */
export function termsOf(id: TemplateId, kind: ContractKind): Terms | null {
  const template = templateOf(id);
  return kind === "daily" ? template.daily : template.weekly;
}

/** Most dailies held at once. */
export const DAILY_SLOTS = 3;

/** A held contract. */
export interface Contract {
  /** Unique among contracts ever dealt to this save (a React key too). */
  id: string;
  kind: ContractKind;
  template: TemplateId;
  /** The faction it names (`winAs`, `winVs`), else null. */
  faction: FactionId | null;
  /** The faction you fought for when it was posted (its poster's). */
  poster: FactionId | null;
  target: number;
  scrap: number;
  progress: number;
}
