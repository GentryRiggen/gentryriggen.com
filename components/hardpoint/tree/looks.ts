import type { ColourId } from "@/lib/hardpoint/tree/catalog";
import type { Equipped } from "@/lib/hardpoint/tree/tree";

/**
 * How each paint and trim from the faction trees looks (0.17.0): CSS
 * variables set on a parent of your cards, read by the mech art
 * (`--hp-paint-*`, battle/MechArt.tsx) and the card frame (`--hp-trim`,
 * `--hp-trim-line`, battle/CardFrame.tsx). Full class strings only: the
 * Tailwind scanner has to find them as written.
 *
 * - mid, shade, lit: the faction's main plate in three tones.
 * - trim (and trim-lit, Brass only): its accent (brass, hazard, signal).
 * - glow: the Quiet's one cold line.
 */
export const COLOUR_VARS: Readonly<Partial<Record<ColourId, string>>> = {
  "brass-paint-ivory":
    "[--hp-paint-mid:#d8cdb4] [--hp-paint-shade:#a39478] [--hp-paint-lit:#f0e8d6]",
  "brass-paint-court":
    "[--hp-paint-mid:#22325c] [--hp-paint-shade:#141e3b] [--hp-paint-lit:#33487f] [--hp-paint-trim:#d9b44a] [--hp-paint-trim-lit:#f6de92]",
  "brass-trim-gilt": "[--hp-trim:#f2cf6b] [--hp-trim-line:#fff1bf]",
  "brass-trim-lacquer": "[--hp-trim:#0d0a0b] [--hp-trim-line:#c9a24a]",
  "rattlers-paint-lime":
    "[--hp-paint-mid:#5f9a12] [--hp-paint-shade:#3a5f0d] [--hp-paint-lit:#86c91d] [--hp-paint-trim:#facc15]",
  "rattlers-paint-candy":
    "[--hp-paint-mid:#7b2bc4] [--hp-paint-shade:#4a1a80] [--hp-paint-lit:#a457ee] [--hp-paint-trim:#f472b6]",
  "rattlers-trim-hazard": "[--hp-trim:#facc15] [--hp-trim-line:#1c1917]",
  "rattlers-trim-chrome": "[--hp-trim:#e5e7eb] [--hp-trim-line:#9ca3af]",
  "quiet-paint-bone":
    "[--hp-paint-mid:#b4afa3] [--hp-paint-shade:#7a7569] [--hp-paint-lit:#d4cfc3] [--hp-paint-glow:#e11d48]",
  "quiet-paint-ember":
    "[--hp-paint-mid:#2b2421] [--hp-paint-shade:#161210] [--hp-paint-lit:#40352f] [--hp-paint-glow:#f97316]",
  "quiet-trim-violet": "[--hp-trim:#7c3aed] [--hp-trim-line:#a78bfa]",
  "quiet-trim-ghost": "[--hp-trim:#cbd5e1] [--hp-trim-line:#f1f5f9]",
  "overwatch-paint-night":
    "[--hp-paint-mid:#3b4a5e] [--hp-paint-shade:#243041] [--hp-paint-lit:#52637a] [--hp-paint-trim:#22d3ee]",
  "overwatch-paint-redteam":
    "[--hp-paint-mid:#c0392b] [--hp-paint-shade:#7f1d1d] [--hp-paint-lit:#e05545] [--hp-paint-trim:#f8fafc]",
  "overwatch-trim-amber": "[--hp-trim:#f59e0b] [--hp-trim-line:#fde68a]",
  "overwatch-trim-cleanroom": "[--hp-trim:#ffffff] [--hp-trim-line:#60a5fa]",
};

/** The classes that dress your cards in what you wear (paint and trim). */
export function colourClass(equipped: Equipped | null | undefined): string {
  if (!equipped) return "";
  return [equipped.paint, equipped.trim]
    .map((id) => (id ? (COLOUR_VARS[id] ?? "") : ""))
    .filter(Boolean)
    .join(" ");
}
