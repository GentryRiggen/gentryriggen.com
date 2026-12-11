import {
  TRIUMPH_BOATS,
  TRIUMPH_COLOURS,
  TRIUMPH_FUNNEL_PAINTS,
} from "@/lib/shipwreck/ships/triumph";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  SIDES,
  balconyFronts,
  balconyTiers,
  boatDavits,
  bowAnchors,
  corkscrewSlide,
  createPanes,
  cruiseFrame,
  emergencyMask,
  flushTier,
  hullStripe,
  liferaftRacks,
  radarMast,
  radarMastBoxes,
  railKit,
  recessBoats,
  staffs as staffPair,
  twinScrews,
  whaleTailFunnel,
} from "./cruiseKit";
import type {
  Block,
  BoxPart,
  NameBoard,
  ShipLayout,
  ShipPaint,
  ShipRecipe,
  V3,
  WhaleTail,
} from "./titanicRecipe";

/**
 * The Carnival Triumph's details as in February 2013 (spec R15; README,
 * "The Carnival Triumph", has the look notes and rulings), from her
 * photographs (`shipwreck-shots/triumph/ref-*.png`, Wikimedia Commons):
 * a Destiny-class cruise ship. The white hull with a thin red stripe over
 * a navy line under the boats (rising to the bow) and a navy boot-top, two
 * porthole rows; the raked bow with her name high on the flare; the boat
 * recess with 12 orange-canopied boats a side, each in its own bay, raft
 * canisters at both ends; the tall forward block (balconies on five decks,
 * the bow's terraces stepping up to the bridge with its wings out past her
 * sides, the mast and two radomes on top, a red panel with a navy sweep at
 * its after top corner); the teal corkscrew slide on its after face over
 * the Lido's pools and sun terraces; the aft pool's glass roof; the
 * whale-tail funnel (red, navy under its fins, a white-edged navy swoosh:
 * our own drawing) on its raised deck; the stern's two bands of big glass
 * and the terraces stepping back over them, her name across the top; twin
 * screws and rudders.
 *
 * Her decks are drawn to her photographs' proportions on her data's 2.8 m
 * decks (`triumph.ts`): her real decks stand a little further apart, so
 * from the boats up each is drawn one deck name higher (her real balcony
 * decks 6–10 forward are "7"–"11" here, the bridge on "8"–"9", the Lido's
 * open deck on deck "10"'s roof). Ship frame: metres, x forward, y to
 * port, z up from the keel at midships. Her decks are "14", "12" down to
 * "1" (no 13); her hull's top is deck 3.
 */

// Paint (sRGB): hers from her photographs (`TRIUMPH_COLOURS`), the rest
// ours by eye.
/** Her hull: white (not quite the upperworks', so a fun paint can tell
 *  them apart). */
const HULL_WHITE = 0xeeeeea;
const WHITE = 0xf3f3ef;
const RECESS_SHADE = 0xb4b4ad;
/** The balconies' back walls: in shadow under the deck over them, so the
 *  balcony decks read as dark bands from any side. */
const BALCONY_BACK = 0x2a323b;
/** A window pane's glass is 0.84 of its size inside a white rim 0.08 a
 *  side (`windowPaneGeometry`): panes this much wider than their pitch put
 *  neighbours' rims on top of each other, a thin white divider between
 *  unbroken glass. */
const BAND = 1 / 0.92;
const DECK_TOP = 0xd4d3cc;
/** Her balconies' glass reads dark in every photograph. */
export const TRIUMPH_GLASS = 0x18222c;
/** The bridge's, the restaurants' and the wings' big dark windows. */
const GLASS_DARK = 0x1c252e;
/** The aft pool's glass roof: its sides, and its vault catching the sky. */
const GLASS_SIDE = 0x4d6577;
const GLASS_ROOF = 0x8ea7b8;
const POOL = 0x1f86c4;
/** The corkscrew slide's teal (the photographs). */
export const TRIUMPH_SLIDE_TEAL = 0x2fae9c;
const LOUNGER = 0x2f62a8;
const ANTIFOULING = 0x6e2620;
const { red: RED, navy: NAVY } = TRIUMPH_COLOURS;

/** A tier's height (her data's deck step). */
const TIER = 2.8;

// Her length, measured off her starboard broadside (fractions of her 272.8
// m from the bow: x = 143.62 − 272.82·f).
/** The boat recess (with the raft racks at both ends): 0.17–0.86. */
export const TRIUMPH_RECESS: [number, number] = [-92.5, 97];
const RECESS_INSET = 5.2;
/** Her lifeboats, about 10.4 by 3.7 m in their bays (ours, by eye). */
export const TRIUMPH_BOAT = { length: 10.4, beam: 3.7, depth: 2.0 };
/** The balconies' depth (their back wall in from her side). */
const BALCONY_DEPTH = 1.8;
/** The white partitions between balconies, in from her side. */
const PARTITION_DEPTH = 0.7;
/** Balcony decks along most of her length (her real 6–8): 0.16–0.95,
 *  round her aft quarters to the stern's terraces as her photographs. */
export const TRIUMPH_BALCONY_DECKS = ["7", "8", "9"] as const;
const BALCONY: [number, number] = [-116, 100];
/** Balcony decks on the tall forward block only (her real 9–10). */
export const TRIUMPH_UPPER_BALCONY_DECKS = ["10", "11"] as const;
/** The tall forward block: 0.10–0.43 of her length. */
export const TRIUMPH_FWD_BLOCK: [number, number] = [26, 100];
const UPPER_BALCONY: [number, number] = [30, 92];
/** The forecastle and the bow's plating from here forward. */
const BOW_PLATING_X = 131;
/** Each tier's after end (the stern's terraces) and forward end (the bow's
 *  terraces up to the bridge, then the decks over it). */
const AFT_END: Record<string, number> = {
  "6": -126.2,
  "7": -123,
  "8": -120,
  "9": -117,
  "10": -114,
};
const FWD_END: Record<string, number> = {
  "6": 124,
  "7": 119,
  "8": 113,
  "9": 113,
  "10": 109,
  "11": 104,
  "12": TRIUMPH_FWD_BLOCK[1],
};
/** The bridge's wings out past her sides: about 38 m over them. */
export const TRIUMPH_WING_HALF = 19;

/** The whale tail (funnel frame, m; `WhaleTail`), measured off her
 *  broadside: a trunk 14.4 m long at its foot, its fins' tails sweeping
 *  aft to 0.74 of her length, 21 m over its deck, the fins 21 m across. */
export const TRIUMPH_WHALE_TAIL: WhaleTail = {
  footA: 7.2,
  footB: 4.6,
  topB: 2.9,
  lean: 0.55,
  sweep: 0.0055,
  fin: {
    span: 10.5,
    chord: 17.4,
    thick: 3.0,
    leX: -0.4,
    leZ: 17,
    rise: 4.6,
    dihedral: 2.0,
  },
};

/** The corkscrew slide (her real one: 214 ft from the Sky deck down to a
 *  pool by the Lido): its tower on the forward block's after face. */
export const TRIUMPH_SLIDE = {
  c: [19.5, 0] as [number, number],
  radius: 4.3,
  turns: 2.6,
  head: 49.6,
};
/** The Lido's pools (deck "11"'s floor): the slide's, the main pool, and
 *  two hot tubs; the aft pool under its glass roof. */
const POOLS: readonly { c: [number, number]; size: [number, number] }[] = [
  { c: [10.5, 0], size: [5.5, 4.2] },
  { c: [-6, 0], size: [11, 7] },
  { c: [3.5, 7.5], size: [2.6, 2.6] },
  { c: [3.5, -7.5], size: [2.6, 2.6] },
  { c: [-86, 0], size: [10, 6] },
];
/** The aft pool's retractable glass roof (x, half-width, height). */
const AFT_GLASS = { x0: -100, x1: -72, halfWidth: 9.5, h: 2.4 };
/** The radar mast and the two radomes on her forward block (0.30, 0.36–0.40). */
export const TRIUMPH_MAST_X = 61.8;
const RADOMES: readonly [number, number][] = [
  [45.2, 4.5],
  [35, -4.5],
];

/** Her real paints' funnel colours by livery (R16). */
function paintFor(livery: string): ShipPaint {
  const f =
    livery === "sunrise-2019"
      ? TRIUMPH_FUNNEL_PAINTS.sunrise2019
      : TRIUMPH_FUNNEL_PAINTS.carnival2013;
  return {
    funnel: f.funnel,
    funnelTop: f.top,
    sheerLine: null,
    name: "CARNIVAL TRIUMPH",
    port: "NASSAU",
    // Navy capitals, her hull name only (no logo or wordmark: spec).
    letters: { bow: NAVY, stern: NAVY, font: "sans", condensed: true },
    mast: WHITE,
    hull: {
      topsides: HULL_WHITE,
      bottom: ANTIFOULING,
      boot: NAVY,
      relief: 0.25,
    },
    // Orange canopies over white hulls (the photographs).
    boat: { hull: 0xe8801f, bottom: 0xf1efe8, cover: 0xe8801f },
    fittings: WHITE,
    vent: WHITE,
  };
}

/** Her default paint (`carnival-2013`). */
export const TRIUMPH_PAINT: ShipPaint = paintFor("carnival-2013");

export function triumphRecipe(
  spec: ShipSpec,
  livery: string = "carnival-2013"
): ShipRecipe {
  const frame = cruiseFrame(spec);
  const { hull, deckIndex, deckZ, Z, edge } = frame;
  const paint = paintFor(livery);
  const stern = hull.xMin;
  const stem = hull.xMax;
  const funnelX = spec.funnels[0].x;

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: BOW_PLATING_X,
    poopTo: stern,
    bridgeDeckFrom: AFT_END["8"],
    bridgeDeckTo: FWD_END["8"],
    boatDeckFrom: TRIUMPH_RECESS[0],
    boatDeckTo: TRIUMPH_RECESS[1],
    promenadeEnclosedFrom: TRIUMPH_RECESS[1],
    aHouseInset: RECESS_INSET,
    // The red to under her 8.3 m waterline, the navy boot-top across it.
    loadWaterline: 7.5,
    bootTop: 1.5,
  };

  // -------------------------------------------------------------------------
  // Tiers. Deck 3 flush with her side; decks 4–5 set in over the boats
  // between flush ends; deck 6 flush over them; the balcony decks 7–9 along
  // most of her length, stepping back aft (the stern's terraces) and
  // forward (the bow's terraces up to the bridge); deck 10 the Lido's
  // restaurant aft, balconies forward; on the tall forward block decks 10
  // and 11 of balconies and deck 12's band of windows under the Sky deck.
  const tierPaint = { wall: WHITE, roof: DECK_TOP };
  const flush = (
    id: string,
    deck: string,
    x0: number,
    x1: number,
    h: number,
    extra: Partial<Block> = {}
  ): Block => flushTier(tierPaint, id, deck, x0, x1, h, extra);
  const [recessAft, recessFwd] = TRIUMPH_RECESS;
  const blocks: Block[] = [
    flush("deck-3", "3", stern + 1.2, BOW_PLATING_X, TIER, { roof: "pine" }),
    {
      id: "bow-plating",
      x0: BOW_PLATING_X,
      x1: stem - 0.05,
      deck: "3",
      h: 2 * TIER,
      wall: "plating",
      roof: "none",
    },
    flush("foredeck", "5", BOW_PLATING_X, stem - 0.6, 0.02, {
      dz: -0.02,
      ends: false,
    }),
    flush("deck-4-aft", "4", stern + 2, recessAft, 2 * TIER, { roof: "none" }),
    {
      id: "boat-recess",
      x0: recessAft,
      x1: recessFwd,
      deck: "4",
      h: 2 * TIER,
      inset: RECESS_INSET,
      wall: "shade",
      wallColor: RECESS_SHADE,
      roof: "none",
      ends: false,
    },
    flush("deck-4-fwd", "4", recessFwd, BOW_PLATING_X, 2 * TIER, {
      roundFwd: 6,
    }),
    flush("deck-6", "6", AFT_END["6"], FWD_END["6"], TIER, {
      roundFwd: 12,
      under: true,
    }),
    ...balconyTiers({
      paint: tierPaint,
      decks: TRIUMPH_BALCONY_DECKS,
      aftEnd: AFT_END,
      fwdEnd: FWD_END,
      span: BALCONY,
      depth: BALCONY_DEPTH,
      shade: BALCONY_BACK,
      tier: TIER,
      bridgeDeck: "8",
      roundFwd: 12,
    }),
    // The Lido's restaurant aft (its roof the open pool deck), the forward
    // block's balconies over the bridge.
    flush("lido", "10", AFT_END["10"], TRIUMPH_FWD_BLOCK[0], TIER, {
      roof: "pine",
    }),
    ...balconyTiers({
      paint: tierPaint,
      decks: TRIUMPH_UPPER_BALCONY_DECKS,
      aftEnd: { "10": TRIUMPH_FWD_BLOCK[0], "11": TRIUMPH_FWD_BLOCK[0] },
      fwdEnd: FWD_END,
      span: UPPER_BALCONY,
      depth: BALCONY_DEPTH,
      shade: BALCONY_BACK,
      tier: TIER,
      bridgeDeck: "none",
      roundFwd: 12,
    }).map((b) =>
      b.id === "balcony-wall" ? { ...b, id: "balcony-wall-upper" } : b
    ),
    flush("deck-12", "12", TRIUMPH_FWD_BLOCK[0], FWD_END["12"], TIER, {
      roundFwd: 12,
      under: true,
      roof: "pine",
    }),
    // The Sky deck's house under the mast.
    flush("sky-house", "14", 50, 90, 2.6, {
      halfWidth: 8.5,
      roundFwd: 6,
    }),
    // The Lido's sun terraces either side of the pools, a step up.
    flush("lido-terraces", "11", -22, 22, 1.4, {
      inset: 0.6,
      strip: 6.5,
      roof: "pine",
    }),
    // The funnel's raised deck: one level over the Lido, its front rounded.
    flush("funnel-deck", "11", funnelX - 18, funnelX + 17, TIER, {
      halfWidth: 11,
      roundFwd: 10,
      roof: "pine",
    }),
    // The aft pool's retractable glass roof: low glass walls under a vault.
    {
      id: "aft-pool-glass",
      x0: AFT_GLASS.x0,
      x1: AFT_GLASS.x1,
      deck: "11",
      h: AFT_GLASS.h,
      halfWidth: AFT_GLASS.halfWidth,
      wall: "white",
      wallColor: GLASS_SIDE,
      roof: "paint",
      roofColor: GLASS_ROOF,
      camber: 1.8,
    },
  ];

  // -------------------------------------------------------------------------
  // The whale tail on its deck (our own drawing of the shape).
  const funnels = whaleTailFunnel(spec, TRIUMPH_WHALE_TAIL);

  // The radar mast on the Sky deck's house, the radomes aft of it.
  const mastBase = Z("14") + 2.6;
  const masts = [radarMast(TRIUMPH_MAST_X, mastBase, mastBase + 15)];
  const radomes = RADOMES.map(([x, y]) => ({
    p: [x, y, Z("14") + 2.6] as V3,
    r: 2.3,
  }));

  // -------------------------------------------------------------------------
  // Boats: her data's 24, each in its bay on deck 4 at her side; raft
  // canisters in racks at both ends of the rows.
  const boats = recessBoats(frame, TRIUMPH_BOATS, {
    deck: "4",
    boat: TRIUMPH_BOAT,
  });
  const davits = boatDavits(boats);
  const canisters = liferaftRacks(frame, {
    fromX: [81, recessAft + 0.6],
    count: 7,
    z: Z("4"),
  });

  // -------------------------------------------------------------------------
  // Lights: every window a pane that lights at night.
  const panes = createPanes(frame, 2013);
  const { lights, sideLight, row, frontLights } = panes;
  /** Her name over the boats (plain capitals where her photographs show
   *  the company's script: spec anti-goals). */
  const sideNameX = 44;
  const bowNameX = 119;
  for (const s of SIDES) {
    const k = s > 0 ? 0 : 1;
    // Two porthole rows in her hull, under the stripe.
    for (const [deck, id, dz] of [
      ["2", 1, 1.4],
      ["3", 3, 1.25],
    ] as const)
      row(-124, 127, 3.2, 0, id + k, (x) => {
        if (deck === "2" && x < -105 && x > -123) return;
        sideLight(x, Z(deck) + dz, s, 0, 0.7, 0.7, deck);
      });
    // Forward of the boats, decks 4–5: small windows round her name.
    for (const deck of ["4", "5"])
      row(99, 129, 3.2, 0, 5 + k, (x) => {
        if (Math.abs(x - bowNameX) < 10.5) return;
        sideLight(x, Z(deck) + 1.4, s, 0, 0.9, 0.9, deck);
      });
    // Her restaurants aft, decks 4–5: two bands of glass round her
    // quarters, one with the stern's.
    for (const deck of ["4", "5"])
      row(-126, -95, 3.1, 0, 7 + k, (x) =>
        sideLight(x, Z(deck) + 1.4, s, 0, 3.1 * BAND, 2.0, deck)
      );
    // Deck 6 over the boats: one even row, clear of her name.
    row(-118, 120, 2.4, 0, 9 + k, (x) => {
      if (Math.abs(x - sideNameX) < 15) return;
      sideLight(x, Z("6") + 1.45, s, 0, 1.2, 1.2, "6");
    });
    // Her balconies: each cabin's glass wall across its whole bay, so the
    // decks read as unbroken dark bands with a white divider a cabin.
    for (const deck of TRIUMPH_BALCONY_DECKS)
      row(BALCONY[0] + 1.8, BALCONY[1] - 1.8, 3.6, 0, 11 + k, (x) =>
        sideLight(x, Z(deck) + 1.25, s, BALCONY_DEPTH, 3.6 * BAND, 2.3, deck)
      );
    for (const deck of TRIUMPH_UPPER_BALCONY_DECKS)
      row(UPPER_BALCONY[0] + 1.8, UPPER_BALCONY[1] - 1.8, 3.6, 0, 13 + k, (x) =>
        sideLight(x, Z(deck) + 1.25, s, BALCONY_DEPTH, 3.6 * BAND, 2.3, deck)
      );
    // The balcony decks' ends: cabin windows.
    for (const deck of TRIUMPH_BALCONY_DECKS) {
      // Aft, round her quarters: the band carried on in glass.
      row(AFT_END[deck] + 1.4, BALCONY[0] - 1.4, 2.8, 0, 15 + k, (x) =>
        sideLight(x, Z(deck) + 1.3, s, 0, 2.8 * BAND, 2.1, deck)
      );
      // Forward to the bow's terraces: the band carried on in glass.
      row(BALCONY[1] + 1.4, FWD_END[deck] - 6, 2.8, 0, 17 + k, (x) =>
        sideLight(x, Z(deck) + 1.3, s, 0, 2.8 * BAND, 2.1, deck)
      );
    }
    for (const deck of TRIUMPH_UPPER_BALCONY_DECKS)
      row(UPPER_BALCONY[1] + 1.4, FWD_END[deck] - 6, 2.8, 0, 19 + k, (x) =>
        sideLight(x, Z(deck) + 1.3, s, 0, 2.8 * BAND, 2.1, deck)
      );
    // The Lido's restaurant: a band of big windows.
    row(AFT_END["10"] + 2, TRIUMPH_FWD_BLOCK[0] - 2, 2.8, 0, 21 + k, (x) =>
      sideLight(x, Z("10") + 1.4, s, 0, 2.8 * BAND, 1.8, "10")
    );
    // Deck 12 on the forward block: big windows under the Sky deck.
    row(TRIUMPH_FWD_BLOCK[0] + 2, FWD_END["12"] - 8, 3, 0, 23 + k, (x) => {
      if (x < 40) return; // the red panel
      sideLight(x, Z("12") + 1.4, s, 0, 2.6, 1.8, "12");
    });
  }
  // The stern: two bands of big glass (decks 4–5, her aft restaurant) and
  // the Lido's after glass (deck 10), nearly unbroken across her as in her
  // photographs; cabin windows on deck 3 and the terraces; deck 6's after
  // face carries her name.
  for (const [deck, x0, bay] of [
    ["4", stern + 2, 5.2],
    ["5", stern + 2, 5.2],
    // The terraces' after faces: aft-facing balconies, a band a deck.
    ["7", AFT_END["7"], 3.6],
    ["8", AFT_END["8"], 3.6],
    ["9", AFT_END["9"], 3.6],
    ["10", AFT_END["10"], 5.2],
  ] as const) {
    const w = edge(x0) - 0.8;
    const n = Math.max(1, Math.round((2 * w) / bay));
    const pitch = (2 * w) / n;
    for (let i = 0; i < n; i += 1)
      panes.push(
        [x0, -w + pitch * (i + 0.5), Z(deck) + 1.4],
        [-1, 0, 0],
        pitch * BAND,
        2.0,
        deck
      );
  }
  panes.aftFace(stern + 1.2, Z("3"), "3");
  // The bow's terraces and the decks over the bridge: windows round their
  // rounded fronts.
  for (const [deck, x1, R] of [
    ["5", BOW_PLATING_X, 6],
    ["6", FWD_END["6"], 12],
    ["7", FWD_END["7"], 12],
    ["10", FWD_END["10"], 12],
    ["11", FWD_END["11"], 12],
  ] as const)
    frontLights(x1, R, edge(x1 - R) - 0.2, Z(deck) + 1.45, 9, [1.6, 1.3], deck);
  // The bridge: a band of big dark windows round its front (deck 9).
  frontLights(
    FWD_END["9"],
    12,
    edge(FWD_END["9"] - 12) - 0.2,
    Z("9") + 1.5,
    18,
    [2.3, 1.7],
    "9"
  );
  frontLights(
    FWD_END["12"],
    12,
    edge(FWD_END["12"] - 12) - 0.2,
    Z("12") + 1.4,
    12,
    [2.6, 1.8],
    "12"
  );
  emergencyMask(lights);

  // -------------------------------------------------------------------------
  // Painted boxes.
  const boxes: BoxPart[] = [
    // The balconies' dark glass fronts and white partitions.
    ...balconyFronts(frame, {
      decks: TRIUMPH_BALCONY_DECKS,
      span: BALCONY,
      // Short partitions at the rail: seen along her side, deep ones
      // hid the dark recess behind white fins.
      depth: PARTITION_DEPTH,
      runs: 14,
      pitch: 3.6,
      glass: TRIUMPH_GLASS,
      partition: WHITE,
    }),
    ...balconyFronts(frame, {
      decks: TRIUMPH_UPPER_BALCONY_DECKS,
      span: UPPER_BALCONY,
      depth: PARTITION_DEPTH,
      runs: 6,
      pitch: 3.6,
      glass: TRIUMPH_GLASS,
      partition: WHITE,
    }),
    // The red stripe over the navy line, under the boats the length of
    // her, rising to the bow.
    ...hullStripe(frame, {
      from: stern + 1.4,
      to: 128,
      z: Z("4") - 0.5,
      height: 0.42,
      color: RED,
      step: 6,
      rise: { fromX: 85, by: 1.6 },
    }),
    ...hullStripe(frame, {
      from: stern + 1.4,
      to: 127,
      z: Z("4") - 0.9,
      height: 0.16,
      color: NAVY,
      step: 6,
      rise: { fromX: 85, by: 1.6 },
    }),
  ];
  // The bridge's wings out past her sides (about 38 m over them), dark
  // windows across their fronts.
  const wingX = FWD_END["9"] - 6;
  for (const s of SIDES) {
    // From inside the bridge's rounded front out past her side.
    const inner = 0.8 * edge(wingX);
    const outer = TRIUMPH_WING_HALF;
    boxes.push(
      {
        c: [wingX, (s * (inner + outer)) / 2, Z("9") + 1.35],
        size: [5, outer - inner, 2.7],
        color: WHITE,
      },
      {
        c: [wingX + 2.53, (s * (inner + outer + 1)) / 2, Z("9") + 1.55],
        size: [0.08, outer - inner - 1, 1.3],
        color: GLASS_DARK,
      },
      {
        c: [wingX, s * (outer + 0.03), Z("9") + 1.55],
        size: [4, 0.08, 1.3],
        color: GLASS_DARK,
      }
    );
  }
  // Each boat in its own bay: white piers between them along the recess.
  const pitch = TRIUMPH_BOATS[1].x - TRIUMPH_BOATS[0].x;
  const piers: number[] = [TRIUMPH_BOATS[0].x - pitch / 2];
  for (let i = 0; i < 12; i += 1) piers.push(TRIUMPH_BOATS[i].x + pitch / 2);
  for (const s of SIDES)
    for (const x of piers)
      boxes.push({
        c: [x, s * (edge(x) - RECESS_INSET / 2), Z("4") + TIER],
        size: [0.7, RECESS_INSET - 0.1, 2 * TIER - 0.05],
        color: WHITE,
      });
  // The red panel and its navy sweep at the forward block's after top
  // corner (the photographs).
  for (const s of SIDES) {
    const x = TRIUMPH_FWD_BLOCK[0] + 7;
    const y = s * (edge(x) + 0.05);
    boxes.push(
      { c: [x, y, Z("12") + 1.35], size: [12.5, 0.08, 2.3], color: RED },
      {
        c: [x + 0.5, s * (edge(x) + 0.1), Z("12") + 1.0],
        size: [12, 0.08, 0.45],
        color: NAVY,
        yaw: 0,
        pitch: Math.atan2(1.6, 12),
      }
    );
  }
  // The slide's tower: four white legs, a platform at its head.
  const [sx, sy] = TRIUMPH_SLIDE.c;
  const slideFoot = Z("11");
  const towerH = TRIUMPH_SLIDE.head + 1.2 - slideFoot;
  for (const dx of [-1.3, 1.3])
    for (const dy of [-1.3, 1.3])
      boxes.push({
        c: [sx + dx, sy + dy, slideFoot + towerH / 2],
        size: [0.35, 0.35, towerH],
        color: WHITE,
      });
  boxes.push(
    {
      c: [sx, sy, TRIUMPH_SLIDE.head + 1.2],
      size: [3.6, 3.6, 0.3],
      color: WHITE,
    },
    {
      c: [sx, sy, TRIUMPH_SLIDE.head + 2.0],
      size: [2.6, 2.6, 1.6],
      color: TRIUMPH_SLIDE_TEAL,
    }
  );
  for (let z = slideFoot + 3; z < TRIUMPH_SLIDE.head; z += 3.2)
    for (const dy of [-1.3, 1.3])
      boxes.push({
        c: [sx, sy + dy, z],
        size: [2.6, 0.18, 0.18],
        color: WHITE,
      });
  // The stern's terraces: a white bulwark round each one's after edge and
  // sides (where the photographs show a white rail line a deck).
  for (const [deck, over] of [
    ["6", "7"],
    ["7", "8"],
    ["8", "9"],
    ["9", "10"],
  ] as const) {
    const x0 = AFT_END[deck];
    const x1 = AFT_END[over];
    const w = edge(x0) - 0.15;
    boxes.push({
      c: [x0 + 0.12, 0, Z(over) + 0.5],
      size: [0.24, 2 * w, 1.0],
      color: WHITE,
    });
    for (const sy of SIDES)
      boxes.push({
        c: [(x0 + x1) / 2, sy * (edge((x0 + x1) / 2) - 0.12), Z(over) + 0.5],
        size: [x1 - x0, 0.24, 1.0],
        color: WHITE,
      });
  }
  // The pools, each in a white coping.
  for (const p of POOLS) {
    boxes.push({
      c: [p.c[0], p.c[1], Z("11") + 0.05],
      size: [p.size[0] + 1.2, p.size[1] + 1.2, 0.1],
      color: WHITE,
    });
    boxes.push({
      c: [p.c[0], p.c[1], Z("11") + 0.08],
      size: [p.size[0], p.size[1], 0.12],
      color: POOL,
    });
  }
  // Blue loungers in rows on the sun terraces and the open decks (high
  // quality only).
  for (const s of SIDES) {
    for (let x = -20; x <= 20; x += 2.6)
      boxes.push({
        c: [x, s * (edge(x) - 3.5), Z("11") + 1.6],
        size: [0.75, 1.9, 0.35],
        color: LOUNGER,
        lod: 2,
      });
    for (let x = -112; x <= -102; x += 2.6)
      boxes.push({
        c: [x, s * 6, Z("11") + 0.2],
        size: [0.75, 1.9, 0.35],
        color: LOUNGER,
        lod: 2,
      });
    for (let x = 30; x <= 44; x += 2.6)
      boxes.push({
        c: [x, s * 9, Z("14") + 0.2],
        size: [0.75, 1.9, 0.35],
        color: LOUNGER,
        lod: 2,
      });
  }
  boxes.push(
    ...radarMastBoxes(TRIUMPH_MAST_X, mastBase, {
      white: WHITE,
      scanner: 0x2a2b2e,
    })
  );

  // The corkscrew slide: teal, coiling down from its tower to its pool.
  const slidePts = corkscrewSlide({
    c: TRIUMPH_SLIDE.c,
    top: TRIUMPH_SLIDE.head,
    bottom: Z("11") + 1.1,
    radius: TRIUMPH_SLIDE.radius,
    turns: TRIUMPH_SLIDE.turns,
    start: 0,
    exit: [POOLS[0].c[0] + 1, POOLS[0].c[1]],
  });

  // -------------------------------------------------------------------------
  // Rails: the Lido's open deck, the stern's terraces, the Sky deck, the
  // forecastle.
  const { rails, edgeRun, acrossRun } = railKit();
  edgeRun(AFT_END["10"], TRIUMPH_FWD_BLOCK[0], Z("11"), (x) => edge(x) - 0.1);
  acrossRun(AFT_END["10"] + 0.2, Z("11"), edge(AFT_END["10"]) - 0.2);
  for (const [deck, over] of [
    ["6", "7"],
    ["7", "8"],
    ["8", "9"],
    ["9", "10"],
  ] as const) {
    const x = AFT_END[deck] + 0.2;
    acrossRun(x, Z(over), edge(x) - 0.2);
  }
  edgeRun(
    TRIUMPH_FWD_BLOCK[0] + 0.5,
    FWD_END["12"] - 8,
    Z("14"),
    (x) => edge(x) - 0.1
  );
  edgeRun(BOW_PLATING_X + 1, stem - 3, Z("5"), (x) =>
    Math.max(0.3, edge(x) - 0.1)
  );

  // -------------------------------------------------------------------------
  // Under water: two propellers on open shafts with their struts, twin
  // rudders, the thruster tunnels; a bulbous bow.
  const { propellers, bossings, brackets, rudder } = twinScrews(hull, {
    hubX: -114.5,
    hubY: 7.0,
    hubZ: 2.95,
    radius: 2.6,
    blades: 5,
    phases: [0.2, 0.75],
    bracketColor: ANTIFOULING,
  });
  boxes.push(...brackets);
  const thrusters = [
    { x: 104, z: 4.0, r: 1.1 },
    { x: 108, z: 4.0, r: 1.1 },
    { x: 112, z: 4.2, r: 1.1 },
    { x: -98, z: 6.0, r: 0.95 },
    { x: -101.5, z: 6.2, r: 0.95 },
  ];
  const anchors = bowAnchors(hull, stem - 16, 14.5, 3.0);

  // Her name: on both bows high on the flare; along both sides over the
  // boats (plain capitals where her photographs show the script); on her
  // after quarters over NASSAU; and across the top of her stern.
  const names: NameBoard[] = [];
  for (const side of ["port", "starboard"] as const)
    names.push(
      {
        where: "bow",
        x: bowNameX,
        z: Z("5") + 0.4,
        side,
        width: 19,
        height: 2.0,
      },
      {
        where: "bow",
        x: sideNameX,
        z: Z("6") + 1.45,
        side,
        width: 26,
        height: 2.7,
      },
      {
        where: "bow",
        x: -113,
        z: Z("1") + 1.9,
        side,
        width: 13,
        height: 2.6,
        // The stern's half of the texture: her name over NASSAU.
        uv: [0, 0, 1, 0.5],
      }
    );
  names.push({
    where: "stern",
    x: AFT_END["6"],
    z: Z("6") + 1.4,
    side: "aft",
    width: 24,
    height: 2.45,
    uv: [0, 0.5, 1, 1],
    plane: AFT_END["6"],
  });

  const jack: V3 = [stem - 2.5, 0, Z("5")];
  const ensign: V3 = [AFT_END["6"] + 1.2, 0, Z("7")];
  const staffs = staffPair(jack, ensign);

  return {
    spec,
    hull,
    layout,
    deckIndex,
    deckZ,
    houses: [],
    domes: [],
    funnels,
    masts,
    boats,
    davits,
    lights,
    vents: [],
    benches: [],
    bollards: [],
    capstans: [],
    cranes: [],
    hatches: [],
    rails,
    wires: [],
    funnelGuys: funnels.map(() => []),
    propellers,
    rudder,
    bossings,
    anchors,
    names,
    paint,
    blocks,
    boxes,
    drums: [],
    ledgeDecks: ["3", "2", "1"],
    staffs,
    slides: [{ points: slidePts, r: 0.6, color: TRIUMPH_SLIDE_TEAL }],
    radomes,
    canisters,
    thrusters,
    // Her bulbous bow (the Destiny class has one): drawn only.
    bulb: { x: 121, z: 3.8, a: 4.6, b: 1.8, c: 2.2 },
  };
}
