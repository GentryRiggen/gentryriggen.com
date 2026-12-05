import {
  OLYMPIC_DAZZLE_COLOURS,
  OLYMPIC_FUNNEL_PAINTS,
} from "@/lib/shipwreck/ships/olympic";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  titanicRecipe,
  type FunnelRecipe,
  type ShipPaint,
  type ShipRecipe,
  type TitanicRecipeOptions,
} from "./titanicRecipe";

/**
 * RMS Olympic as she was in September 1911 (R17), and in her 1918 dazzle
 * (R18): her sister's recipe (`titanicRecipe`, the same hull, frames,
 * decks, houses, funnels, masts, boats, propellers and rudder) with her
 * real differences, each an input to that recipe (absent, the Titanic is
 * built exactly as before):
 *
 * - **A deck open end to end** [WP-O, WP-class]: no steel screen with
 *   sliding windows along its forward half (the Titanic's, added in her
 *   fitting out), so the whole promenade is open and the house's windows
 *   show behind it from the boat deck's after end to the bridge.
 * - **B deck's first-class promenade** [WP-O: "the B-Deck First-Class
 *   promenade decks installed on Olympic"; cabins in her 1912–13 refit;
 *   on the Titanic that space became staterooms and the Café Parisien].
 *   What we drew it from: "RMS Olympic Sea Trials in 1911" (Wikimedia
 *   Commons; her port broadside, the original at 3,800 px, scaled by her
 *   funnels' spacing, about 12.8 px a metre). Behind the side plating the
 *   promenade shows as one long run of evenly spaced window lights, each
 *   about 0.73 m wide by 1.0 m tall, 1.43 m apart, from x 66.5 m (just
 *   abaft two big openings at the deck's forward end, about 2.4 and 1.8 m
 *   wide, at x 68.6 and 71.1 m) aft past the third funnel to about x
 *   -42 m, where the second-class promenade's big openings begin (those
 *   are both sisters', and not in the Titanic's recipe either). "RMS
 *   Olympic, 1911" (Commons, her starboard bow at New York) shows the
 *   same. The Titanic's B deck cabin windows (with their gaps) stay aft
 *   of that.
 * - **"OLYMPIC"** on her bows and counter, LIVERPOOL under it.
 * - **Four-bladed centre propeller** [WP-class]: her sister's recipe
 *   already draws four (frozen by its fixture), so this is unchanged.
 *
 * Her paints (R18): `white-star-1911`, the Titanic's look (black hull,
 * the gilt line, white houses, buff funnels with black tops); and
 * `dazzle-1918`, her four colours ([WP-O]: brown, dark blue, light blue
 * and white) in bold shapes on her hull, houses and funnels, port and
 * starboard different, built as the Carpathia's dazzle is (the hull's
 * shader and the walls' dazzle material read one texture; `dazzle.ts`
 * has her shapes and where they come from). The exact pattern is not
 * recorded in our sources: it is drawn from her photographs and Arthur
 * Lismer's painting, in her colours (a ruling). Her names painted out in
 * the war, as the Carpathia's (an assumption). Paint only: her shape is
 * the same in both, so the paint switches live.
 */

/** Her real paints, by livery id. */
export type OlympicPaint = "white-star-1911" | "dazzle-1918";

const DEFAULT_PAINT: OlympicPaint = "white-star-1911";

/** Her sister's gilt line under the sheer. */
const GILT = 0xc9a03a;
/** Wartime antifouling, dark red-brown (the Carpathia's assumption). */
const WAR_BOTTOM = 0x4a2a24;
/** Walls under the dazzle: its own colours (white multiplies to itself). */
const DAZZLE_WALL = 0xffffff;
const C = OLYMPIC_DAZZLE_COLOURS;

/** Her differences as her sister's recipe's inputs (R17). */
export const OLYMPIC_RECIPE_OPTIONS: TitanicRecipeOptions = {
  aDeckOpen: true,
  bPromenade: {
    from: -42,
    to: 66.5,
    step: 1.43,
    w: 0.73,
    h: 1.0,
    openings: [
      { x: 68.6, w: 2.4, h: 1.2 },
      { x: 71.1, w: 1.8, h: 1.2 },
    ],
  },
};

/**
 * Her dazzle's funnel bands, forward to aft (fractions of the height, m,
 * leans): bold dark bands and wedges across light blue, as her
 * photographs show (the forward funnels busiest, the after ones plainer),
 * leaning differently port and starboard (`roll`).
 */
const FUNNEL_SLANTS: NonNullable<FunnelRecipe["slants"]>[] = [
  [
    { z: 0.46, height: 4.6, tilt: 0.7, roll: 0.5, color: C.darkBlue },
    { z: 0.22, height: 2.2, tilt: -0.5, roll: -0.3, color: C.white },
  ],
  [
    { z: 0.52, height: 3.4, tilt: -0.8, roll: 0.4, color: C.darkBlue },
    { z: 0.27, height: 2.4, tilt: 0.5, color: C.brown },
  ],
  [{ z: 0.42, height: 3.0, tilt: 0.6, roll: -0.6, color: C.darkBlue }],
  [
    { z: 0.56, height: 2.4, tilt: -0.5, roll: 0.5, color: C.white },
    { z: 0.3, height: 3.0, tilt: 0.4, roll: 0.8, color: C.darkBlue },
  ],
];

const PAINTS: Record<OlympicPaint, ShipPaint> = {
  "white-star-1911": {
    funnel: OLYMPIC_FUNNEL_PAINTS.whiteStar.funnel,
    funnelTop: OLYMPIC_FUNNEL_PAINTS.whiteStar.top,
    sheerLine: GILT,
    name: "OLYMPIC",
  },
  "dazzle-1918": {
    funnel: OLYMPIC_FUNNEL_PAINTS.dazzle.funnel,
    funnelTop: OLYMPIC_FUNNEL_PAINTS.dazzle.top,
    sheerLine: null,
    name: "OLYMPIC",
    mast: C.lightBlue,
    hull: { topsides: C.darkBlue, bottom: WAR_BOTTOM, boot: C.darkBlue },
    dazzle: true,
    walls: DAZZLE_WALL,
  },
};

/** The Olympic's detail recipe in `livery` (an unknown id: her default). */
export function olympicRecipe(
  spec: ShipSpec,
  livery: string = DEFAULT_PAINT
): ShipRecipe {
  const look: OlympicPaint =
    livery === "dazzle-1918" ? "dazzle-1918" : DEFAULT_PAINT;
  const dazzled = look === "dazzle-1918";
  const base = titanicRecipe(spec, OLYMPIC_RECIPE_OPTIONS);
  return {
    ...base,
    // Every wall that is ever dazzled is in the dazzle list in both paints
    // (the dazzle is a switch in its material).
    houses: base.houses.map((h) => ({
      ...h,
      dazzle: true,
      ...(dazzled ? { wallColor: DAZZLE_WALL } : {}),
    })),
    funnels: dazzled
      ? base.funnels.map((f, i) => ({ ...f, slants: FUNNEL_SLANTS[i] ?? [] }))
      : base.funnels,
    names: dazzled ? [] : base.names,
    paint: PAINTS[look],
    dazzleWalls: true,
    dazzleScheme: { id: "olympic", height: 33 },
  };
}
