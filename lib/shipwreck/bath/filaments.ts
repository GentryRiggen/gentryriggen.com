/**
 * The plastic she is printed in. `own` keeps her real paint (as if printed
 * in many colours); the others print the whole of her in one.
 */
export interface Filament {
  id: string;
  name: string;
  /** sRGB; null: her own colours, or the rainbow's. */
  color: number | null;
  look: "own" | "plain" | "rainbow" | "silk" | "glow";
}

export const FILAMENTS = [
  { id: "own", name: "Her own colours", color: null, look: "own" },
  { id: "silver", name: "Shiny silver", color: 0xf2f6fa, look: "silk" },
  { id: "steel", name: "Dark silver", color: 0x8d99a7, look: "silk" },
  { id: "gold", name: "Shiny gold", color: 0xe8ab2e, look: "silk" },
  { id: "rainbow", name: "Rainbow", color: null, look: "rainbow" },
  { id: "red", name: "Red", color: 0xe4252c, look: "plain" },
  { id: "orange", name: "Orange", color: 0xff7a14, look: "plain" },
  { id: "yellow", name: "Yellow", color: 0xffcf1c, look: "plain" },
  { id: "green", name: "Green", color: 0x35b34a, look: "plain" },
  { id: "blue", name: "Blue", color: 0x1f6fe5, look: "plain" },
  { id: "purple", name: "Purple", color: 0x8a45d6, look: "plain" },
  { id: "pink", name: "Pink", color: 0xff5fa8, look: "plain" },
  { id: "white", name: "White", color: 0xf1f0ea, look: "plain" },
  { id: "glow", name: "Glow in the dark", color: 0xc9f5b0, look: "glow" },
] as const satisfies readonly Filament[];

export type FilamentId = (typeof FILAMENTS)[number]["id"];

export function isFilament(id: unknown): id is FilamentId {
  return FILAMENTS.some((f) => f.id === id);
}

/** The filament `id` names, or her own colours. */
export function filamentOf(id: string | undefined): Filament {
  return FILAMENTS.find((f) => f.id === id) ?? FILAMENTS[0];
}
