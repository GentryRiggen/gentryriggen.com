/**
 * The garage's colours. On their own so Shipwreck can paint its ships in them
 * too (lib/shipwreck/ships/carPaints.ts) without the cars coming along. Append
 * only: saves in both games hold these ids.
 */
/** Paints. Any two on any car. */
export const COLOR_IDS = [
  "cherry",
  "tomato",
  "sunset",
  "mango",
  "lemon",
  "lime",
  "leaf",
  "forest",
  "mint",
  "lagoon",
  "sky",
  "ocean",
  "midnight",
  "grape",
  "lilac",
  "flamingo",
  "bubblegum",
  "chocolate",
  "sand",
  "vanilla",
  "snow",
  "silver",
  "gravel",
  "ink",
] as const;
export type ColorId = (typeof COLOR_IDS)[number];

export const COLORS: Readonly<Record<ColorId, { name: string; hex: number }>> =
  {
    cherry: { name: "Cherry", hex: 0xc5162e },
    tomato: { name: "Tomato", hex: 0xe8362a },
    sunset: { name: "Sunset", hex: 0xf2571a },
    mango: { name: "Mango", hex: 0xff9a1f },
    lemon: { name: "Lemon", hex: 0xffd23a },
    lime: { name: "Lime", hex: 0x9acb1f },
    leaf: { name: "Leaf", hex: 0x3aa03c },
    forest: { name: "Forest", hex: 0x1d5a3a },
    mint: { name: "Mint", hex: 0x8fe0bd },
    lagoon: { name: "Lagoon", hex: 0x0e9c97 },
    sky: { name: "Sky", hex: 0x55b7ea },
    ocean: { name: "Ocean", hex: 0x1a5fc0 },
    midnight: { name: "Midnight", hex: 0x16264d },
    grape: { name: "Grape", hex: 0x6b3fa0 },
    lilac: { name: "Lilac", hex: 0xb99be6 },
    flamingo: { name: "Flamingo", hex: 0xef4c8b },
    bubblegum: { name: "Bubblegum", hex: 0xffa6cf },
    chocolate: { name: "Chocolate", hex: 0x5b3421 },
    sand: { name: "Sand", hex: 0xd2ac74 },
    vanilla: { name: "Vanilla", hex: 0xf6e7c4 },
    snow: { name: "Snow", hex: 0xfafcff },
    silver: { name: "Silver", hex: 0xaeb8c0 },
    gravel: { name: "Gravel", hex: 0x59636b },
    ink: { name: "Ink", hex: 0x14171c },
  };
