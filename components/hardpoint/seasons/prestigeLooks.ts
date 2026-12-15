import {
  PRESTIGE,
  type PrestigeId,
  type PrestigeWorn,
} from "@/lib/hardpoint/seasons/prestige";
import type { ColourId } from "@/lib/hardpoint/tree/catalog";
import type { Equipped } from "@/lib/hardpoint/tree/tree";
import { COLOUR_VARS } from "../tree/looks";

/**
 * How each prestige Colour looks (0.21.0): the same CSS variables as the
 * tree's Colours (../tree/looks.ts), read by the mech art and the card
 * frame. Full class strings only: the Tailwind scanner has to find them.
 */
export const PRESTIGE_VARS: Readonly<Record<PrestigeId, string>> = {
  "brass-prestige-laurel": "[--hp-trim:#e3b341] [--hp-trim-line:#fff6d5]",
  "brass-prestige-marshal":
    "[--hp-paint-mid:#ece6d8] [--hp-paint-shade:#b9ae96] [--hp-paint-lit:#fffaf0] [--hp-paint-trim:#d4a72c] [--hp-paint-trim-lit:#ffe58a]",
  "rattlers-prestige-flake": "[--hp-trim:#f5b915] [--hp-trim-line:#fff3b0]",
  "rattlers-prestige-trophy":
    "[--hp-paint-mid:#c9971f] [--hp-paint-shade:#8a6410] [--hp-paint-lit:#ecc248] [--hp-paint-trim:#111111]",
  "quiet-prestige-silver": "[--hp-trim:#aeb7c2] [--hp-trim-line:#f8fafc]",
  "quiet-prestige-moonless":
    "[--hp-paint-mid:#16181b] [--hp-paint-shade:#0a0b0d] [--hp-paint-lit:#24272b] [--hp-paint-glow:#cbd5e1]",
  "overwatch-prestige-commendation":
    "[--hp-trim:#e0b23a] [--hp-trim-line:#3b82f6]",
  "overwatch-prestige-blackops":
    "[--hp-paint-mid:#1a1d22] [--hp-paint-shade:#0c0e11] [--hp-paint-lit:#2a2f36] [--hp-paint-trim:#f2c14e]",
};

/**
 * The classes that dress your cards: for paint and trim, a prestige
 * Colour worn wins over the tree's. (Two classes setting one variable on
 * one element would fight by stylesheet order, so only one is set.)
 */
export function lookClass(
  equipped: Equipped | null | undefined,
  worn: PrestigeWorn | null | undefined
): string {
  return (["paint", "trim"] as const)
    .map((kind) => {
      const prestige = worn?.[kind];
      if (prestige) return PRESTIGE_VARS[prestige];
      const id = equipped?.[kind];
      return id ? (COLOUR_VARS[id] ?? "") : "";
    })
    .filter(Boolean)
    .join(" ");
}

/**
 * The paint a look wears, for the rendered art (0.26.0): the prestige one
 * when `look` (from `lookClass`) holds its variables, else the tree's.
 */
export function wornPaint(
  equipped: Equipped | null | undefined,
  look: string | undefined
): ColourId | PrestigeId | null {
  const prestige = (Object.keys(PRESTIGE_VARS) as PrestigeId[]).find(
    (id) => PRESTIGE[id].kind === "paint" && look?.includes(PRESTIGE_VARS[id])
  );
  return prestige ?? equipped?.paint ?? null;
}
