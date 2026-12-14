/**
 * Prestige Colours (0.21.0): looks only a marked faction may buy, with the
 * Scrap left after its tree, so the grind never goes dead. Each faction
 * has a trim for its first mark and a paint for its second. Bought with
 * that faction's Scrap, worn over its tree Colour of the same kind. Never
 * power. Pure: the tree screen calls `buyPrestige` and `wearPrestige`.
 * How each looks lives in components/hardpoint/seasons/prestigeLooks.ts.
 */

import { hasOwn } from "../../game-kit/compat";
import { FACTION_IDS } from "../battle/factions";
import type { FactionId } from "../battle/types";
import { type Career, isUnlocked } from "../ranked/career";
import type { Trees } from "../tree/tree";
import type { Marks } from "./seasons";

export type PrestigeKind = "trim" | "paint";

export const PRESTIGE_KINDS: readonly PrestigeKind[] = ["trim", "paint"];

export const PRESTIGE_IDS = [
  "brass-prestige-laurel",
  "brass-prestige-marshal",
  "rattlers-prestige-flake",
  "rattlers-prestige-trophy",
  "quiet-prestige-silver",
  "quiet-prestige-moonless",
  "overwatch-prestige-commendation",
  "overwatch-prestige-blackops",
] as const;

export type PrestigeId = (typeof PRESTIGE_IDS)[number];

export interface PrestigeItem {
  id: PrestigeId;
  faction: FactionId;
  kind: PrestigeKind;
  name: string;
  /** One line of plain words. */
  blurb: string;
  cost: number;
  /** Marks the faction must hold to buy it. */
  mark: number;
}

export const PRESTIGE: Readonly<Record<PrestigeId, PrestigeItem>> = {
  "brass-prestige-laurel": {
    id: "brass-prestige-laurel",
    faction: "brass",
    kind: "trim",
    name: "Laurel Gilt",
    blurb: "Gold laurel round every card. Earned, not bought. Mostly.",
    cost: 200,
    mark: 1,
  },
  "brass-prestige-marshal": {
    id: "brass-prestige-marshal",
    faction: "brass",
    kind: "paint",
    name: "Field Marshal",
    blurb: "White parade plate and gold, for the victory march.",
    cost: 400,
    mark: 2,
  },
  "rattlers-prestige-flake": {
    id: "rattlers-prestige-flake",
    faction: "rattlers",
    kind: "trim",
    name: "Champion Flake",
    blurb: "Gold metal-flake frames. Loud, shiny, earned.",
    cost: 200,
    mark: 1,
  },
  "rattlers-prestige-trophy": {
    id: "rattlers-prestige-trophy",
    faction: "rattlers",
    kind: "paint",
    name: "Trophy Gold",
    blurb: "Gold plate with black racing stripes.",
    cost: 400,
    mark: 2,
  },
  "quiet-prestige-silver": {
    id: "quiet-prestige-silver",
    faction: "quiet",
    kind: "trim",
    name: "Silver Hush",
    blurb: "A fine silver line round every card.",
    cost: 200,
    mark: 1,
  },
  "quiet-prestige-moonless": {
    id: "quiet-prestige-moonless",
    faction: "quiet",
    kind: "paint",
    name: "Moonless",
    blurb: "Matte black plate with one silver line.",
    cost: 400,
    mark: 2,
  },
  "overwatch-prestige-commendation": {
    id: "overwatch-prestige-commendation",
    faction: "overwatch",
    kind: "trim",
    name: "Commendation",
    blurb: "Gold frames with a signal-blue line. On file.",
    cost: 200,
    mark: 1,
  },
  "overwatch-prestige-blackops": {
    id: "overwatch-prestige-blackops",
    faction: "overwatch",
    kind: "paint",
    name: "Black Ops",
    blurb: "Black plate with gold lenses. Officially, it isn't there.",
    cost: 400,
    mark: 2,
  },
};

export function isPrestigeId(v: unknown): v is PrestigeId {
  return typeof v === "string" && hasOwn(PRESTIGE, v);
}

/** A faction's prestige Colours, by the mark they need. */
export function prestigeOf(faction: FactionId): PrestigeItem[] {
  return Object.values(PRESTIGE)
    .filter((p) => p.faction === faction)
    .sort((a, b) => a.mark - b.mark || a.cost - b.cost);
}

/** What a faction wears from its prestige row: one per kind, or none. */
export type PrestigeWorn = Record<PrestigeKind, PrestigeId | null>;

export interface PrestigeLocker {
  owned: PrestigeId[];
  worn: PrestigeWorn;
}

export type Prestige = Record<FactionId, PrestigeLocker>;

function newLocker(): PrestigeLocker {
  return { owned: [], worn: { trim: null, paint: null } };
}

export function newPrestige(): Prestige {
  return Object.fromEntries(
    FACTION_IDS.map((f) => [f, newLocker()])
  ) as Prestige;
}

/**
 * Why a prestige Colour can't be bought now, or null when it can:
 * - "locked": the faction hasn't joined you;
 * - "wrongFaction": it is another faction's;
 * - "owned": it's yours already;
 * - "needsMark": the faction holds fewer marks than it needs;
 * - "short": not enough Scrap.
 */
export type PrestigeBlock =
  "locked" | "wrongFaction" | "owned" | "needsMark" | "short";

export function prestigeBlock(
  career: Career,
  trees: Trees,
  marks: Marks,
  prestige: Prestige,
  faction: FactionId,
  id: PrestigeId
): PrestigeBlock | null {
  const item = PRESTIGE[id];
  if (!isUnlocked(career, faction)) return "locked";
  if (item.faction !== faction) return "wrongFaction";
  if (prestige[faction].owned.includes(id)) return "owned";
  if (marks[faction] < item.mark) return "needsMark";
  return trees[faction].scrap < item.cost ? "short" : null;
}

export interface PrestigeBought {
  trees: Trees;
  prestige: Prestige;
}

/**
 * Buys `id` with `faction`'s Scrap and wears it at once (over the tree
 * Colour of its kind), or null when it can't be bought.
 */
export function buyPrestige(
  career: Career,
  trees: Trees,
  marks: Marks,
  prestige: Prestige,
  faction: FactionId,
  id: PrestigeId
): PrestigeBought | null {
  if (prestigeBlock(career, trees, marks, prestige, faction, id) !== null) {
    return null;
  }
  const item = PRESTIGE[id];
  const tree = trees[faction];
  const locker = prestige[faction];
  return {
    trees: { ...trees, [faction]: { ...tree, scrap: tree.scrap - item.cost } },
    prestige: {
      ...prestige,
      [faction]: {
        owned: [...locker.owned, id],
        worn: { ...locker.worn, [item.kind]: id },
      },
    },
  };
}

/**
 * Wears `id` (one you own, of `faction` and `kind`), or takes off the
 * prestige Colour of `kind` when `id` is null. Anything else changes
 * nothing.
 */
export function wearPrestige(
  prestige: Prestige,
  faction: FactionId,
  kind: PrestigeKind,
  id: PrestigeId | null
): Prestige {
  const locker = prestige[faction];
  if (id !== null) {
    const item = PRESTIGE[id];
    if (
      item.faction !== faction ||
      item.kind !== kind ||
      !locker.owned.includes(id)
    ) {
      return prestige;
    }
  }
  return {
    ...prestige,
    [faction]: { ...locker, worn: { ...locker.worn, [kind]: id } },
  };
}
