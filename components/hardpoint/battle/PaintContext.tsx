"use client";

import { createContext, useContext } from "react";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { PrestigeWorn } from "@/lib/hardpoint/seasons/prestige";
import type { Equipped } from "@/lib/hardpoint/tree/tree";
import type { PaintId } from "../art/art";

const PaintContext = createContext<PaintId | null>(null);

/**
 * The paint a side wears (0.28.0): card art is a picture, so a paint is
 * another picture, not a recolour. Wrap that side's cards in this and every
 * MechArt inside asks for its painted file.
 */
export const PaintProvider = PaintContext.Provider;

/** The paint worn by the side this card is drawn in, if any. */
export function usePaint(): PaintId | null {
  return useContext(PaintContext);
}

/** What is worn: a prestige paint wins over the tree's, as in `lookClass`. */
export function wornPaint(
  equipped: Equipped | null | undefined,
  worn?: PrestigeWorn | null
): PaintId | null {
  return worn?.paint ?? equipped?.paint ?? null;
}

const SideFactionContext = createContext<FactionId | null>(null);

/**
 * The faction whose side these cards are on (0.31.0). A neutral card has no
 * colour of its own, so it wears the colour of whoever plays it: without
 * this, half a starter deck is grey.
 */
export const SideFactionProvider = SideFactionContext.Provider;

export function useSideFaction(): FactionId | null {
  return useContext(SideFactionContext);
}
