import { cruiseFun } from "./funPaints";
import { ICON_FUNNEL_PAINT, iconClassShip } from "./icon";
import type { Livery, ShipSpec } from "./types";

/**
 * The Legend of the Seas (2026): a real cruise ship, sailing today, the
 * third of Royal Caribbean's Icon class (not the 1995 ship of the same
 * name, spec R1). Built by Meyer Turku, she entered service in July 2026
 * in the Mediterranean [WW-L, RCB]. She has never sunk, so she has no
 * story of her own (R2): with no wreck chosen she plays the Poseidon's
 * (a cruise ship's New Year's party and its giant wave, and a change from
 * her sister's iceberg).
 *
 * She is the Icon of the Seas's sister in steel (R3): 365 m overall (the
 * class's 364.75 m), 48.47 m beam, 9.25 m draught, 20 decks, 22 knots
 * [MT, CM-L, WP-IC], 250,800 GT [MT, CM-L]. No source shows a change to
 * her hull, superstructure or hull art; what differs is inside her (shows,
 * casino, cabins), the AquaDome's "Pearl 2.0" multi-colour lights and her
 * six water slides' colours [RCB, CC]. So every figure is the class's
 * (`iconClassShip`, `icon.ts`), and only her id, name, year and paint are
 * her own. Her model is the Icon's with her name, her slides' palette and
 * a warmer dome glass (R4, `iconRecipe.ts`).
 *
 * [MT] https://www.meyerturku.fi/en/products/world-class-cruise-ships/legend-of-the-seas/
 * [CM-L] https://www.cruisemapper.com/ships/Legend-Of-The-Seas-2113
 * [WP-IC] https://en.wikipedia.org/wiki/Icon-class_cruise_ship
 * [WW-L] https://www.wikiwand.com/en/articles/Legend_of_the_Seas_(Icon_Class)
 * [RCB] https://www.royalcaribbeanblog.com/2026/07/06/how-legend-of-the-seas-different-icon-and-star-of-the-seas
 * [CC] https://www.cruisecritic.com/articles/royal-caribbean-legend-of-the-seas-vs-icon-of-the-seas
 */

/** Her own paint (the class's: no source shows a change), then the cruise
 *  fun paints. */
export const LEGEND_LIVERIES: readonly Livery[] = [
  {
    id: "legend",
    label: "Her own colours",
    year: 2026,
    default: true,
    sources: [
      "Photographs of the Legend of the Seas, 2026: the Icon class's white hull and superstructure, a navy blue boot top rising into a blue wave sweep at the bow, a white funnel casing with a navy top [RCB, CC]",
      "No company marks: her name only (spec R4)",
    ],
    swatches: [0xf7f8fa, 0x1d4f91],
    funnelPaint: ICON_FUNNEL_PAINT,
    look: { hull: 0xf7f8fa, funnel: 0xf7f8fa, top: 0x14284b, band: 0x1d4f91 },
  },
  ...cruiseFun(),
];

export const legend: ShipSpec = iconClassShip({
  id: "legend",
  name: "Legend of the Seas",
  // In service July 2026 [WW-L, RCB].
  year: 2026,
  liveries: LEGEND_LIVERIES,
  noWreck: { story: "poseidon" },
});
