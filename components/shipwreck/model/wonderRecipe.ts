import {
  AQUATHEATER,
  CENTRAL_PARK,
  WONDER_BOATS,
  WONDER_DOMES,
  WONDER_FUNNEL_PAINT,
  WONDER_MAX_BEAM,
  WONDER_OVERHANG_M,
  WONDER_STEM_X,
  wonderBox,
} from "@/lib/shipwreck/ships/wonder";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  SIDES,
  balconyFloors,
  balconyFronts,
  boatDavits,
  bowAnchors,
  bridgeWings,
  createPanes,
  cruiseFrame,
  domeNormal,
  domePlan,
  emergencyMask,
  flushTier,
  glassDome,
  liferaftRacks,
  lowerTiers,
  nameBoards,
  radarMast,
  radarMastBoxes,
  railKit,
  rakedFunnel,
  recessBoats,
  staffs as staffPair,
  waterSlide,
} from "./cruiseKit";
import { NAME_EMBLEM_UV, NAME_STACK_BOARD } from "./nameLayout";
import {
  hash01,
  normalize,
  type Block,
  type BoxPart,
  type FunnelRecipe,
  type NameBoard,
  type Propeller,
  type ShipLayout,
  type ShipPaint,
  type ShipRecipe,
  type V3,
} from "./titanicRecipe";

/**
 * The Wonder of the Seas's details: a real cruise ship, sailing today, the
 * fifth of the Oasis class (README, "The Wonder of the Seas": her look
 * notes and sources, from photographs; her name and the crown-and-anchor
 * drawn by us, no other marks). Built from the cruise kit (`cruiseKit.ts`)
 * on her data (`wonder.ts`): her hull, 18 decks, five boxes, funnel place
 * and 18 boats; `iconRecipe.ts` is the pattern.
 *
 * Her silhouette (from photographs, 2022–2025): a white hull, her name
 * along it in big navy serif under the forward boats; the yellow boats in
 * a long recess on deck 5; from deck 8 up her upper works overhang the
 * hull (47.42 m at the waterline, 64 m over her balconies) and split into
 * two long balcony towers either side of an open slot down her middle:
 * Central Park (lawns, paths and rows of trees on deck 8) amidships and
 * the Boardwalk (deck 7 here) open to her stern, where the AquaTheater
 * sits under a faceted glass roof, its crown up between the towers. The
 * towers have balconies on their outer AND inner (slot) sides. Forward a
 * tall rounded block to her front, the bridge on deck 14 with its wings
 * out past her sides, and on it a long, low faceted glass roof. Two
 * funnels side by side on the towers' pool-deck houses, aft of midships:
 * white casings with dark stacks; the crown-and-anchor on the houses'
 * sides by them. At her stern the Ultimate Abyss: two long slide tubes
 * spiralling down the slot from a head on the towers' crossing at deck 16
 * to the Boardwalk; FlowRiders and the Perfect Storm slides on the tower
 * tops aft. Three pods under her stern.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel. Her decks
 * are "18" down to "1"; her hull's top is deck 2.
 */

/** Her balcony decks (both towers, outer and inner sides). */
export const WONDER_BALCONY_DECKS = [
  "8",
  "9",
  "10",
  "11",
  "12",
  "13",
  "14",
  "15",
] as const;

// Paint (sRGB), ours from her photographs.
const WHITE = 0xf4f4f0;
const SHADE = 0xd9dad6;
const RECESS_SHADE = 0xb4b6b4;
const DECK_TOP = 0xd4d3cc;
const NAVY = 0x14284b;
/** Her crown-and-anchor's navy, a shade lighter than her letters. */
const EMBLEM_NAVY = 0x1d3a6e;
const ANTIFOULING = 0x6e2620;
/** Her balconies' glass: a grey blue, as it reads in her photographs. */
export const WONDER_GLASS_BALCONY = 0x6f8496;
/** Her two glass roofs: white faceted panels over white ribs. */
export const WONDER_DOME_GLASS = 0xe3e7ec;
const DOME_RIB = 0xffffff;
/** Her pools. */
export const WONDER_POOL = 0x00a3d9;
/** The FlowRiders' blue. */
export const WONDER_SURF = 0x2f8cff;
/** Sun loungers' coral. */
const CORAL = 0xff6b5a;
/** Slide towers and frames. */
const FRAME = 0xe9ebec;
/** Central Park: her lawns, its trees' greens, their trunks, the paths. */
export const WONDER_LAWN = 0x5c9a3c;
export const WONDER_TREE_GREENS = [0x2e7d32, 0x3f8f3a, 0x4f9d44] as const;
const TRUNK = 0x6b4a2b;
const PATH = 0xd8cdb4;
const HEDGE = 0x2a6b2c;
/** The Ultimate Abyss's two tubes (red and purple, from photographs). */
export const WONDER_ABYSS_COLORS = [0xb3243c, 0x8e2a6e] as const;
/** Its head on the towers' crossing. */
const ABYSS_HEAD = 0x2b2b33;
/** The Perfect Storm's three slides. */
export const WONDER_STORM_COLORS = [0x19c6b5, 0x2f8cff, 0x6fd3ff] as const;
/** Her funnels' dark stacks over the white casings. */
export const WONDER_STACK = 0x3a3a3c;
/** The casings' lattice bands. */
const LATTICE = 0xc9cdd2;
/** The AquaTheater's pool: a deeper blue than the pool deck's. */
export const WONDER_AQUA_POOL = 0x04357a;
/** Its seats' blue. */
export const WONDER_SEATS = 0x2a64c8;
/** Its two high-diving towers' white frames. */
export const WONDER_DIVE = 0xfbfbf8;
/** The zip line's cable and its two platforms. */
export const WONDER_ZIP = { cable: 0x3a3d42, deck: 0x8a9098 } as const;
/** The Boardwalk's shop fronts (ours: bright, as its photographs). */
export const WONDER_SHOP_COLORS = [
  0xff3d8b, 0xffc21a, 0x14b8a6, 0xff7a1a, 0x8b5cf6, 0x2f9bff, 0xef4444,
] as const;
/** The arch over the Boardwalk's forward end. */
export const WONDER_ARCH = 0xe0342f;
const ARCH_SIGN = 0xffd21f;

/** Her one real paint (`wonder`, ours from her photographs). */
export const WONDER_PAINT: ShipPaint = {
  funnel: WONDER_FUNNEL_PAINT.funnel,
  funnelTop: WONDER_FUNNEL_PAINT.top,
  sheerLine: null,
  name: "WONDER OF THE SEAS",
  // Her name only on her bows (and her stern): no port drawn.
  port: "",
  letters: {
    bow: NAVY,
    stern: NAVY,
    font: "serif",
    emblem: EMBLEM_NAVY,
    stack: true,
  },
  mast: WHITE,
  hull: {
    topsides: 0xf7f8fa,
    bottom: ANTIFOULING,
    boot: NAVY,
    relief: 0.25,
    // Her navy boot top, rising a little at her bow (her own paint only).
    // No big blue wave: she lost it in 2021, before she sailed [WP-W].
    sweep: { fromX: 70, toX: WONDER_STEM_X, rise: 1.0, color: NAVY },
  },
  // Yellow lifeboats.
  boat: { hull: 0xf6b81c, bottom: 0xf1efe8, cover: 0xffcf2e },
  fittings: WHITE,
  vent: WHITE,
};

/** A tier's height (her deck step, `wonder.ts`). */
const TIER = 2.9;
/** How far her upper works overhang her hull a side, from deck 8 up. */
const OVER = WONDER_OVERHANG_M;
/** The slot's half-width between the towers' balcony fronts. */
const SLOT = CENTRAL_PARK.halfWidthM;
/** The balconies' depth (outer and inner). */
const DEPTH = 1.8;
/** The towers' inner walls (behind their inner balconies). */
const INNER = SLOT + DEPTH;
/** Her towers' after ends (decks 8–15) and the slot's forward end. */
const AFT_END = -178;
export const WONDER_SLOT_FWD = 48;
/** The AquaTheater's forward end on deck 5 (its glass roof aft of it). */
const AQUA_FWD = AQUATHEATER.toX + 5;
/** The outer balcony zone, aft to forward, and its straight runs a side. */
const BALCONY: [number, number] = [-176, 90];
const BALCONY_RUNS = 20;
/** The inner balconies down the slot, from the towers' after ends. */
const INNER_SPAN: [number, number] = [AFT_END + 2, WONDER_SLOT_FWD];
const INNER_RUNS = 10;
/** The front block's rounded front (decks 8–15) and the bridge deck. */
const FWD_END = 152;
const ROUND_FWD = 22;
const BRIDGE_DECK = "14";
/** The lower tiers' forward end: her short foredeck forward of it. */
const BOW_X = 150;
/** The boat recess (decks 5–6) and how far its wall is set in. */
const RECESS: [number, number] = [-124, 104];
const RECESS_INSET = 6.6;
/** Her lifeboats: the Oasis class's big ones (ours, by eye). */
const BOAT = { length: 14, beam: 4.6, depth: 2.6 };
/** The pool-deck houses (decks 16–17), one on each tower: their outer
 *  and inner walls' half-breadths. */
const HOUSE_OUT = 26;
const HOUSE_IN = 13;
/** The stern's wings either side of the AquaTheater's roof (decks 5–7). */
const WING = 4.5;
/** Her name along both bows, under the forward boats: "WONDER of the
 *  SEAS" in bold navy serif, the stacked board's shape. */
const BOW_NAME = {
  x: 46,
  z: 17.4,
  width: (NAME_STACK_BOARD.width / NAME_STACK_BOARD.height) * 11.6,
  height: 11.6,
};
/** The crown-and-anchor signs on the pool-deck houses' sides, by the funnels. */
const SIGN = { x: -40, size: 8 };

export function wonderRecipe(spec: ShipSpec): ShipRecipe {
  const frame = cruiseFrame(spec);
  const { hull, deckIndex, deckZ, Z, edge } = frame;
  const stern = hull.xMin;
  const stem = hull.xMax;
  const edgeMid = edge(0);
  /**
   * Her upper works' edge (deck 8 up): straight aft of midships (her
   * towers' sides; the hull narrows under them to her wide stern), then
   * her deck edge forward, both plus the overhang.
   */
  const upEdge = (x: number): number => (x < 0 ? edgeMid : edge(x)) + OVER;
  const up = { Z, edge: upEdge };
  const TOWER_HW = edgeMid + OVER - DEPTH;
  const top = wonderBox("top");
  const deckTop = (deck: string, lift = 0.06) => Z(deck) + lift;

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: BOW_X,
    poopTo: stern,
    bridgeDeckFrom: AFT_END,
    bridgeDeckTo: FWD_END,
    boatDeckFrom: RECESS[0],
    boatDeckTo: RECESS[1],
    promenadeEnclosedFrom: RECESS[1],
    aHouseInset: RECESS_INSET,
    // The red to just under her 9.32 m waterline, the navy boot top over.
    loadWaterline: 8.8,
    bootTop: 1.4,
  };

  // -------------------------------------------------------------------------
  // Tiers: decks 2–4 flush with her side, the bow's plating to deck 5 with
  // her short foredeck on it; decks 5–6 set in over the boats; at her stern
  // only the AquaTheater's roof on deck 5 between two low wings. Deck 7
  // flush: two strips either side of the Boardwalk aft, the lawn of
  // Central Park amidships, a rounded front forward. From deck 8 up the
  // two towers (one strip block a side, their inner walls down the slot)
  // and the rounded front block, all overhanging her side by OVER; the
  // towers' crossing over the stern; the pool-deck houses on the towers.
  const tierPaint = { wall: WHITE, roof: DECK_TOP };
  const flush = (
    id: string,
    deck: string,
    x0: number,
    x1: number,
    h: number,
    extra: Partial<Block> = {}
  ): Block => flushTier(tierPaint, id, deck, x0, x1, h, extra);
  const blocks: Block[] = [
    ...lowerTiers({
      paint: tierPaint,
      stern,
      stem,
      tier: TIER,
      base: { deck: "2", x0: stern + 1.2, h: 3 * TIER },
      bowPlating: { x: BOW_X, h: 3 * TIER },
      foredeck: "5",
      recess: {
        deck: "5",
        span: RECESS,
        inset: RECESS_INSET,
        wall: RECESS_SHADE,
        aftX0: AQUA_FWD,
        tiers: 2,
      },
      over: { deck: "7", x0: -40, x1: BOW_X - 1, roundFwd: 22 },
    })
      // Deck 7 is hers below (split at the slot).
      .filter((b) => b.id !== "deck-7")
      // The tier forward of the AquaTheater: the Boardwalk's floor on it.
      .map((b): Block => (b.id === "deck-5-aft" ? { ...b, roof: "pine" } : b)),
    // The stern's low wings either side of the AquaTheater's roof.
    flush("stern-wings", "5", AFT_END, AQUA_FWD, 3 * TIER, {
      strip: WING,
      roof: "pine",
    }),
    // Deck 7: the Boardwalk's shops either side of the slot, open over it.
    flush("deck-7-aft", "7", AQUA_FWD, -40, TIER, {
      halfWidth: edgeMid,
      strip: edgeMid - SLOT,
      roof: "pine",
      under: true,
    }),
    // Central Park's lawn: the tier's roof (only the slot shows).
    flush("deck-7-park", "7", -40, WONDER_SLOT_FWD, TIER, {
      roofColor: WONDER_LAWN,
      under: true,
    }),
    flush("deck-7-fwd", "7", WONDER_SLOT_FWD, BOW_X - 1, TIER, {
      // Under the towers' block and the front: never seen.
      roof: "none",
      roundFwd: 22,
      under: true,
    }),
    // The Boardwalk's floor over the boats' recess.
    flush("boardwalk", "7", RECESS[0], -40, 0.3, {
      dz: -0.3,
      halfWidth: SLOT,
      roof: "pine",
      ends: false,
    }),
    // The two towers, decks 8–15: their outer walls behind the outer
    // balconies, their inner walls behind the inner ones; the tower tops
    // (deck 16) on them.
    flush("towers", "8", AFT_END, WONDER_SLOT_FWD, 8 * TIER, {
      halfWidth: TOWER_HW,
      strip: TOWER_HW - INNER,
      wall: "shade",
      wallColor: SHADE,
      roof: "pine",
      under: true,
    }),
    // The slot's forward end: the wall at the end of Central Park.
    flush("park-end", "8", WONDER_SLOT_FWD, WONDER_SLOT_FWD + 0.6, 8 * TIER, {
      halfWidth: INNER,
      roof: "none",
    }),
    // Full width forward of the slot, balconies still outside.
    flush("towers-fwd", "8", WONDER_SLOT_FWD, BALCONY[1], 8 * TIER, {
      inset: DEPTH - OVER,
      wall: "shade",
      wallColor: SHADE,
      roof: "pine",
      under: true,
      ends: false,
    }),
    // The front block: windows, the bridge on deck 14, a rounded front.
    flush("front", "8", BALCONY[1], FWD_END, 8 * TIER, {
      inset: -OVER,
      roundFwd: ROUND_FWD,
      roof: "pine",
      under: true,
    }),
    // The towers' crossing over her stern (decks 14–15), the Ultimate
    // Abyss's head on it.
    flush("stern-crossing", "14", AFT_END, AFT_END + 8, 2 * TIER, {
      halfWidth: INNER + 0.4,
      roof: "pine",
      under: true,
    }),
    // The pool-deck houses (decks 16–17), one on each tower, the slot open
    // between; the pools and funnels on their roofs (deck 18).
    flush("pool-deck", "16", top.fromX, WONDER_SLOT_FWD, 2 * TIER, {
      halfWidth: HOUSE_OUT,
      strip: HOUSE_OUT - HOUSE_IN,
      roof: "pine",
    }),
  ];

  // -------------------------------------------------------------------------
  // Her two funnels side by side, one on each tower's house, aft of
  // midships: white casings with lattice bands under a dark top, three
  // dark stacks out of each (tubes, below).
  const [one] = rakedFunnel(spec, {
    semiA: 8,
    semiB: 4.6,
    rakeDeg: 0,
    taper: 0.9,
    blackTop: 1.6,
    wing: { span: 0, chord: 0, thick: 0 },
  });
  const base: FunnelRecipe = { ...one };
  delete base.wing;
  const FUNNEL_Y = (HOUSE_OUT + HOUSE_IN) / 2;
  const funnels: FunnelRecipe[] = [
    {
      ...base,
      twinY: FUNNEL_Y,
      stripes: [
        { from: 0.2, to: 0.26, color: LATTICE },
        { from: 0.42, to: 0.48, color: LATTICE },
        { from: 0.64, to: 0.7, color: LATTICE },
      ],
    },
  ];

  // -------------------------------------------------------------------------
  // Her two glass roofs: the long, low one forward on deck 16 and the
  // AquaTheater's at her stern from deck 5, up on posts over an open band
  // (`WONDER_DOMES`: `liftM`) so its pool, diving towers and seats show.
  const roof = (d: (typeof WONDER_DOMES)[keyof typeof WONDER_DOMES]) =>
    glassDome({
      x: d.x,
      z: Z(d.floorDeck) + d.liftM,
      radius: d.halfWidthM,
      fore: d.fore,
      aft: d.aft,
      drumH: d.drumM - d.liftM,
      domeH: d.riseM,
      rows: 6,
      cols: 24,
      glass: WONDER_DOME_GLASS,
      rib: DOME_RIB,
      drum: WHITE,
    });
  const forwardRoof = { ...roof(WONDER_DOMES.forward), cols: 32 };
  const sternRoof = roof(WONDER_DOMES.stern);

  // -------------------------------------------------------------------------
  // The radar mast forward of the glass roof, on the front block.
  const mastX = 122;
  const masts = [radarMast(mastX, Z("16"), Z("16") + 14)];

  // -------------------------------------------------------------------------
  // Boats: her data's 18 in the recess on deck 5.
  const boats = recessBoats(frame, WONDER_BOATS, { deck: "5", boat: BOAT });
  const davits = boatDavits(boats);
  const canisters = liferaftRacks(frame, {
    fromX: [RECESS[1] - 4.5, RECESS[0] + 1.5],
    count: 3,
    z: Z("5"),
  });

  // -------------------------------------------------------------------------
  // Lights: every window a pane (instanced; her lit night).
  const panes = createPanes(frame, 2022);
  const { lights, push, sideLight, row, frontLights } = panes;
  /** A window in her upper works' side, `inset` in from its edge. */
  const upLight = (
    x: number,
    z: number,
    s: 1 | -1,
    inset: number,
    w: number,
    h: number,
    deck: string
  ) => {
    const d = 0.4;
    const at = (xx: number) => upEdge(xx) - inset;
    const slope = (at(x + d) - at(x - d)) / (2 * d);
    push([x, s * at(x), z], normalize([-slope, s, 0]), w, h, deck);
  };
  const nameHalf = BOW_NAME.width / 2 + 2;
  for (const s of SIDES) {
    const k = s > 0 ? 0 : 1;
    // Cabin windows in her hull (deck 1) and decks 2–4: small and square,
    // none behind her name.
    for (const [deck, id] of [
      ["1", 31],
      ["2", 33],
      ["3", 35],
      ["4", 37],
    ] as const)
      row(-180, 158, 5.0, 0.1, id + k, (x) => {
        if (Math.abs(x - BOW_NAME.x) < nameHalf) return;
        sideLight(x, Z(deck) + 1.4, s, 0, 0.8, 0.8, deck);
      });
    // The promenade behind the boats, decks 5–6, and its ends.
    for (const deck of ["5", "6"]) {
      row(RECESS[0] + 2, RECESS[1] - 2, 4.0, 0, 41 + k, (x) =>
        sideLight(x, Z(deck) + 1.5, s, RECESS_INSET, 2.4, 1.6, deck)
      );
      row(AQUA_FWD + 1.5, RECESS[0] - 1.5, 3.2, 0, 43 + k, (x) =>
        sideLight(x, Z(deck) + 1.5, s, 0, 2.2, 1.6, deck)
      );
      row(RECESS[1] + 1.5, BOW_X - 3, 3.2, 0, 45 + k, (x) =>
        sideLight(x, Z(deck) + 1.5, s, 0, 2.2, 1.6, deck)
      );
    }
    // The stern's wings, decks 5–7.
    for (const deck of ["5", "6", "7"])
      row(AFT_END + 1.5, AQUA_FWD - 1.5, 3.2, 0, 59 + k, (x) =>
        sideLight(x, Z(deck) + 1.5, s, 0, 2.0, 1.5, deck)
      );
    // Deck 7 over the boats: windows in threes (its after strips stand at
    // her midships breadth).
    row(AQUA_FWD + 2, BOW_X - 24, 9, 0, 47 + k, (x) => {
      for (const dx of [-1.4, 0, 1.4]) {
        const xx = x + dx;
        if (xx < -40)
          push([xx, s * edgeMid, Z("7") + 1.45], [0, s, 0], 1.0, 1.25, "7");
        else sideLight(xx, Z("7") + 1.45, s, 0, 1.0, 1.25, "7");
      }
    });
    // The Boardwalk's shop fronts, facing into the slot.
    row(AQUA_FWD + 2, -42, 3.4, 0.2, 61 + k, (x) =>
      push([x, s * SLOT, Z("7") + 1.4], [0, -s, 0], 2.4, 2.0, "7")
    );
    for (const deck of WONDER_BALCONY_DECKS) {
      // Her outer balcony doors, decks 8–15, one a cabin.
      row(BALCONY[0] + 1.8, BALCONY[1] - 1.8, 4.4, 0, 49 + k, (x) =>
        upLight(x, Z(deck) + 1.2, s, DEPTH, 1.5, 2.1, deck)
      );
      // The inner balcony doors, down the slot.
      row(INNER_SPAN[0] + 1.5, INNER_SPAN[1] - 1.5, 5.0, 0, 57 + k, (x) =>
        push([x, s * INNER, Z(deck) + 1.2], [0, -s, 0], 1.5, 2.0, deck)
      );
      // The front block's sides: cabin windows.
      row(BALCONY[1] + 1.5, FWD_END - ROUND_FWD, 3.4, 0, 53 + k, (x) =>
        upLight(x, Z(deck) + 1.45, s, 0, 1.4, 1.3, deck)
      );
    }
    // The pool-deck houses: big windows on decks 16 and 17 on their
    // outer sides, none behind the sign (their slot sides are plain: seen
    // only from above, and her panes are 12 triangles each).
    for (const deck of ["16", "17"])
      row(top.fromX + 2, WONDER_SLOT_FWD - 2, 4.0, 0.15, 55 + k, (x) => {
        if (Math.abs(x - SIGN.x) < SIGN.size / 2 + 1) return;
        push([x, s * HOUSE_OUT, Z(deck) + 1.4], [0, s, 0], 2.6, 1.9, deck);
      });
  }
  // Her stern's terraces: windows across deck 4's after face (her name
  // across decks 2–3's, below).
  panes.aftFace(stern + 1.2, Z("4"), "4");
  // The stern wings' after faces (decks 5–7) and the towers' (8–15).
  for (const s of SIDES) {
    const e = edge(AFT_END);
    for (const deck of ["5", "6", "7"])
      for (let y = e - WING + 1.2; y <= e - 1.2; y += 2.6)
        push([AFT_END, s * y, Z(deck) + 1.45], [-1, 0, 0], 1.8, 1.4, deck);
    for (const deck of WONDER_BALCONY_DECKS)
      for (let y = INNER + 1.3; y <= TOWER_HW - 1.3; y += 2.6)
        push([AFT_END, s * y, Z(deck) + 1.45], [-1, 0, 0], 1.8, 1.4, deck);
  }
  // The towers' crossing over the stern: windows either side of the sign.
  for (const deck of ["14", "15"])
    for (let y = -INNER + 1.2; y <= INNER - 1.2; y += 2.6)
      if (Math.abs(y) > 3.4)
        push([AFT_END, y, Z(deck) + 1.45], [-1, 0, 0], 1.8, 1.4, deck);
  // The flat front over the mooring deck (decks 5–6): windows across it.
  for (const deck of ["5", "6"]) {
    const w = edge(BOW_X) - 1.5;
    for (let y = -w + 1.2; y <= w - 1.2; y += 2.6)
      push([BOW_X, y, Z(deck) + 1.5], [1, 0, 0], 1.8, 1.5, deck);
  }
  // The rounded fronts, deck by deck, and the bridge's wide band.
  frontLights(
    BOW_X - 1,
    22,
    edge(BOW_X - 1 - 22) - 0.2,
    Z("7") + 1.45,
    11,
    [1.6, 1.3],
    "7"
  );
  for (const deck of WONDER_BALCONY_DECKS) {
    const bridge = deck === BRIDGE_DECK;
    frontLights(
      FWD_END,
      ROUND_FWD,
      upEdge(FWD_END - ROUND_FWD) - 0.2,
      Z(deck) + (bridge ? 1.6 : 1.45),
      bridge ? 22 : 18,
      bridge ? [2.1, 1.8] : [1.8, 1.3],
      deck
    );
  }
  // The glass roofs' bands of windows, round their drums.
  for (const [b, deck] of [
    [forwardRoof, "16"],
    [sternRoof, "7"],
  ] as const)
    for (let i = 0; i < b.cols; i += 1) {
      const t = ((i + 0.5) / b.cols) * Math.PI * 2;
      const [x, y] = domePlan(b, t, 1, 0.05);
      const [nx, ny] = domeNormal(b, t);
      const [x0, y0] = domePlan(b, (i / b.cols) * Math.PI * 2);
      const [x1, y1] = domePlan(b, ((i + 1) / b.cols) * Math.PI * 2);
      push(
        [x, y, b.z + b.drumH / 2],
        [nx, ny, 0],
        Math.hypot(x1 - x0, y1 - y0) * 0.7,
        Math.max(0.6, b.drumH - 0.8),
        deck
      );
    }
  // Her emergency lights after the blackout (R7): the kit's sparse mask.
  emergencyMask(lights, 0.07, 7022);

  // -------------------------------------------------------------------------
  // Painted boxes: the outer and inner balconies' glass, floors and
  // partitions, the bridge wings, the radar mast, Central Park's trees and
  // paths, the Boardwalk's carousel and stalls, the pools, the FlowRiders,
  // the signs, the Abyss's head. The smallest (the fascia, the slot's
  // partitions and floors, hedges, the trees' second crowns) only on high
  // (`lod: 2`), which keeps her medium and low models under the Icon's.
  const boxes: BoxPart[] = [
    ...balconyFronts(up, {
      decks: WONDER_BALCONY_DECKS,
      span: BALCONY,
      depth: DEPTH,
      runs: BALCONY_RUNS,
      // A partition at each glass run's end (three cabins a run).
      pitch: (BALCONY[1] - BALCONY[0]) / BALCONY_RUNS,
      glass: WONDER_GLASS_BALCONY,
      partition: WHITE,
    }),
    // Floors between the balcony decks, and the open deck 16 over the top
    // ones (slabs: a strip tier there is 10k triangles).
    ...balconyFloors(up, {
      decks: [...WONDER_BALCONY_DECKS, "16"],
      span: BALCONY,
      depth: DEPTH,
      runs: BALCONY_RUNS,
      color: WHITE,
    }),
    // The bridge wings on deck 14, out past the front block to her widest.
    ...bridgeWings(
      { edge: upEdge, spec: { ...spec, beam: WONDER_MAX_BEAM } },
      {
        x: 140,
        z: Z(BRIDGE_DECK) + 1.4,
        inset: 6,
        length: 5,
        h: TIER,
        color: WHITE,
      }
    ),
    ...radarMastBoxes(mastX, Z("16"), { white: WHITE, scanner: 0x2a2b2e }),
  ];
  // The overhang's white fascia under deck 8, along the balconies: slabs
  // following her upper works' edge (as the floors), 2.5 m deep.
  {
    const len = (BALCONY[1] - BALCONY[0]) / BALCONY_RUNS;
    const z = Z("8") - 0.45;
    for (const s of SIDES)
      for (let i = 0; i < BALCONY_RUNS; i += 1) {
        const xa = BALCONY[0] + i * len;
        const xb = xa + len;
        const ya = upEdge(xa);
        const yb = upEdge(xb);
        boxes.push({
          c: [(xa + xb) / 2, s * ((ya + yb) / 2 - 1.25), z],
          size: [Math.hypot(len, yb - ya), 2.5, 0.9],
          color: WHITE,
          yaw: s * Math.atan2(yb - ya, len),
          lod: 2,
        });
      }
  }
  // The inner balconies down the slot: glass runs along its sides, floors
  // between the decks, a partition at each run's end (straight: the slot's
  // sides are).
  {
    const len = (INNER_SPAN[1] - INNER_SPAN[0]) / INNER_RUNS;
    for (const deck of WONDER_BALCONY_DECKS) {
      const z = Z(deck);
      for (const s of SIDES)
        for (let i = 0; i < INNER_RUNS; i += 1) {
          const xa = INNER_SPAN[0] + i * len;
          boxes.push({
            c: [xa + len / 2, s * (SLOT + 0.04), z + 0.55],
            size: [len, 0.08, 1.1],
            color: WONDER_GLASS_BALCONY,
          });
          if (i > 0)
            boxes.push({
              c: [xa, s * (SLOT + DEPTH / 2), z + 1.25],
              size: [0.14, DEPTH, 2.5],
              color: WHITE,
              lod: 2,
            });
          if (deck !== WONDER_BALCONY_DECKS[0])
            boxes.push({
              c: [xa + len / 2, s * (SLOT + (DEPTH + 0.3) / 2), z - 0.15],
              size: [len, DEPTH + 0.3, 0.3],
              color: WHITE,
              lod: 2,
            });
        }
    }
  }
  // Balconies across the towers' after ends too (her photographs: every
  // deck wraps round them): a glass front a deck, the floors between (high
  // only), the cabins' windows behind.
  for (const s of SIDES) {
    const w = TOWER_HW - INNER;
    const y = s * (INNER + w / 2);
    for (const deck of [...WONDER_BALCONY_DECKS, "16"]) {
      const z = Z(deck);
      if (deck !== "16")
        boxes.push({
          c: [AFT_END - DEPTH + 0.04, y, z + 0.55],
          size: [0.08, w, 1.1],
          color: WONDER_GLASS_BALCONY,
        });
      boxes.push({
        c: [AFT_END - DEPTH / 2, y, z - 0.15],
        size: [DEPTH, w, 0.3],
        color: WHITE,
        lod: 2,
      });
    }
  }
  // Central Park on deck 8: a path down the middle between hedges, two
  // rows of trees either side (each a trunk and two crowns turned 45°
  // apart: painted boxes, no meshes of their own).
  const parkZ = Z("8");
  boxes.push({
    c: [(-40 + WONDER_SLOT_FWD) / 2, 0, parkZ + 0.04],
    size: [WONDER_SLOT_FWD + 40 - 1, 2.6, 0.08],
    color: PATH,
  });
  for (let x = -36; x <= WONDER_SLOT_FWD - 5; x += 11)
    for (const s of SIDES)
      boxes.push({
        c: [x + 4, s * 2.1, parkZ + 0.45],
        size: [8, 0.8, 0.9],
        color: HEDGE,
        lod: 2,
      });
  let tree = 0;
  for (let x = -37; x <= WONDER_SLOT_FWD - 3; x += 5.5)
    for (const y of [-6, -3.9, 3.9, 6]) {
      tree += 1;
      const outer = Math.abs(y) > 5;
      // Stagger the inner rows by half a step.
      const tx = outer ? x : x + 2.75;
      if (tx > WONDER_SLOT_FWD - 3) continue;
      const r = hash01(tree, 22);
      const h = (outer ? 7.5 : 5.5) + 2.5 * r;
      const w = (outer ? 4.2 : 3.2) + 1.0 * hash01(tree, 23);
      const color = WONDER_TREE_GREENS[Math.floor(r * 3) % 3];
      const crownZ = parkZ + h - w * 0.55;
      boxes.push(
        {
          c: [tx, y, parkZ + (h - w) / 2],
          size: [0.5, 0.5, h - w],
          color: TRUNK,
        },
        { c: [tx, y, crownZ], size: [w, w, w * 1.1], color },
        {
          c: [tx, y, crownZ + w * 0.2],
          size: [w * 0.8, w * 0.8, w * 1.0],
          color,
          yaw: Math.PI / 4,
          lod: 2,
        }
      );
    }
  // The Boardwalk on deck 7: the carousel and bright stalls.
  const walkZ = Z("7");
  boxes.push(
    { c: [-105, 0, walkZ + 0.25], size: [7, 7, 0.5], color: 0xffd21f },
    { c: [-105, 0, walkZ + 2.2], size: [0.5, 0.5, 3.6], color: FRAME },
    {
      c: [-105, 0, walkZ + 4.2],
      size: [7.4, 7.4, 0.8],
      color: 0xe8323c,
      yaw: Math.PI / 4,
    },
    { c: [-105, 0, walkZ + 4.9], size: [4, 4, 0.8], color: WHITE }
  );
  const STALLS = [-140, -128, -90, -76, -62, -50];
  STALLS.forEach((x, i) => {
    const s = i % 2 === 0 ? 1 : -1;
    boxes.push({
      c: [x, s * (SLOT - 1.6), walkZ + 1.3],
      size: [4, 2.4, 2.6],
      color: [0xff8a1f, 0x19c6b5, 0xff4fa3][i % 3],
    });
  });
  // Its arcade and shops along both inner walls: a bright sign band over
  // each shop's two windows and an awning (high only) out over the walk,
  // none over a stall.
  {
    const SHOP = 6.8;
    let k = 0;
    for (let x0 = AQUA_FWD + 2; x0 + SHOP <= -40; x0 += SHOP)
      SIDES.forEach((s, j) => {
        const x = x0 + SHOP / 2;
        const color =
          WONDER_SHOP_COLORS[(k * 3 + j * 2) % WONDER_SHOP_COLORS.length];
        k += j;
        boxes.push({
          c: [x, s * (SLOT - 0.2), walkZ + 2.55],
          size: [SHOP - 0.4, 0.4, 0.7],
          color,
        });
        const stall = STALLS.some(
          (sx, i) => (i % 2 === 0 ? 1 : -1) === s && Math.abs(sx - x) < 4.5
        );
        if (!stall)
          boxes.push({
            c: [x, s * (SLOT - 0.8), walkZ + 2.12],
            size: [SHOP - 0.8, 1.4, 0.14],
            color,
            lod: 2,
          });
      });
  }
  // The arch over its forward end, at the steps up to Central Park: two
  // legs, a beam across the slot and a sign facing aft.
  {
    const x = -43;
    for (const s of SIDES)
      boxes.push({
        c: [x, s * (SLOT - 0.6), walkZ + 3.2],
        size: [0.9, 0.9, 6.4],
        color: WONDER_ARCH,
      });
    boxes.push(
      {
        c: [x, 0, walkZ + 6.8],
        size: [1.1, 2 * SLOT - 0.2, 1.0],
        color: WONDER_ARCH,
      },
      { c: [x - 0.1, 0, walkZ + 8.1], size: [0.4, 9, 1.8], color: ARCH_SIGN }
    );
  }
  // The AquaTheater at her stern, on deck 5 under its lifted roof: the
  // deep pool at the very stern, two high-diving towers beside it (white
  // frames with platforms: 18 m to port and 10 m to starboard), and blue
  // seats stepping up forward to the Boardwalk's deck, facing aft to the
  // pool and the sea. Posts hold up the roof.
  {
    const aquaZ = Z("5");
    const d = WONDER_DOMES.stern;
    const poolHalf = 7;
    const poolAft = stern + 2.2;
    const poolFwd = -175.5;
    boxes.push(
      {
        c: [(poolAft + poolFwd) / 2, 0, aquaZ + 0.3],
        size: [poolFwd - poolAft + 1.2, 2 * poolHalf + 1.2, 0.6],
        color: WHITE,
      },
      {
        c: [(poolAft + poolFwd) / 2, 0, aquaZ + 0.62],
        size: [poolFwd - poolAft, 2 * poolHalf, 0.06],
        color: WONDER_AQUA_POOL,
      }
    );
    const diveX = stern + 3.6;
    for (const [s, h] of [
      [1, 18],
      [-1, 10],
    ] as const) {
      const y = s * (poolHalf + 2.4);
      for (const dx of [-1, 1])
        for (const dy of [-1, 1])
          boxes.push({
            c: [diveX + dx, y + dy, aquaZ + h / 2],
            size: [0.3, 0.3, h],
            color: WONDER_DIVE,
          });
      // Platforms every 5 m or so up to the top one.
      for (const pz of h > 10 ? [10, h - 0.15] : [h - 0.15])
        boxes.push({
          c: [diveX, y, aquaZ + pz],
          size: [2.8, 2.8, 0.3],
          color: WONDER_DIVE,
        });
      // The top board, out over the pool.
      boxes.push({
        c: [diveX, y - s * 2.4, aquaZ + h - 0.15],
        size: [1.0, 2.4, 0.2],
        color: WONDER_DIVE,
      });
    }
    const ROWS = 10;
    const seatAft = poolFwd + 1.5;
    const seatFwd = AQUA_FWD - 0.2;
    const step = (seatFwd - seatAft) / ROWS;
    const rise = (Z("7") - aquaZ) / ROWS;
    for (let i = 0; i < ROWS; i += 1) {
      const h = rise * (i + 1);
      boxes.push({
        c: [seatAft + step * (i + 0.5), 0, aquaZ + h / 2],
        size: [step, 22, h],
        color: WONDER_SEATS,
      });
    }
    for (const a of [50, 90, 130])
      for (const s of SIDES) {
        const t = (s * a * Math.PI) / 180;
        const [x, y] = domePlan(sternRoof, t, 1, -0.3);
        boxes.push({
          c: [x, y, aquaZ + d.liftM / 2],
          size: [0.6, 0.6, d.liftM],
          color: WHITE,
        });
      }
  }
  // The pools on the pool-deck houses' roofs amidships, sun loungers
  // beside them, hot tubs.
  const roofZ = deckTop("18");
  for (const s of SIDES) {
    boxes.push(
      { c: [-8, s * FUNNEL_Y, roofZ], size: [20, 7, 0.12], color: WONDER_POOL },
      { c: [22, s * FUNNEL_Y, roofZ], size: [8, 6, 0.12], color: WONDER_POOL },
      { c: [-8, s * 24.2, roofZ], size: [20, 2.4, 0.1], color: CORAL },
      { c: [-8, s * 14.8, roofZ], size: [20, 2.4, 0.1], color: CORAL },
      { c: [36, s * 16, roofZ], size: [4, 4, 0.12], color: WONDER_POOL }
    );
  }
  // The crown-and-anchor signs: a white fin on each house's outer side,
  // standing over its roof, the emblem on it (`names`).
  const finZ0 = Z("16");
  for (const s of SIDES)
    boxes.push({
      c: [SIGN.x, s * (HOUSE_OUT - 0.35), finZ0 + SIGN.size / 2 + 0.4],
      size: [SIGN.size + 1, 0.6, SIGN.size + 0.8],
      color: WHITE,
    });
  // The tower tops aft (deck 16): a FlowRider on each, the Perfect
  // Storm's towers.
  const towerTop = Z("16");
  const towerMid = (INNER + TOWER_HW) / 2;
  for (const s of SIDES)
    boxes.push(
      {
        c: [-165, s * towerMid, towerTop + 0.06],
        size: [14, 10, 0.12],
        color: WHITE,
      },
      {
        c: [-165, s * towerMid, towerTop + 0.14],
        size: [12, 8, 0.06],
        color: WONDER_SURF,
      }
    );
  // The zip line across the slot near the Boardwalk's forward end, nine
  // decks over it: a platform on each tower top, a post on each, the cable
  // sagging a little between.
  const ZIP_X = -56;
  const zipY = INNER + 1.2;
  for (const s of SIDES)
    boxes.push(
      {
        c: [ZIP_X, s * zipY, towerTop + 0.9],
        size: [3, 2.2, 1.8],
        color: WONDER_ZIP.deck,
      },
      {
        c: [ZIP_X, s * (zipY + 0.6), towerTop + 3.3],
        size: [0.3, 0.3, 3],
        color: WONDER_ZIP.deck,
      }
    );
  const ZIP_N = 6;
  const zipTop = towerTop + 4.5;
  const zipCable: V3[] = Array.from({ length: ZIP_N + 1 }, (_, i) => {
    const u = i / ZIP_N;
    return [ZIP_X, zipY * (1 - 2 * u), zipTop - 1.2 * 4 * u * (1 - u)];
  });
  const STORM: { c: [number, number]; color: number }[] = [
    { c: [-148, -25.5], color: WONDER_STORM_COLORS[0] },
    { c: [-148, -16], color: WONDER_STORM_COLORS[1] },
    { c: [-149, 22], color: WONDER_STORM_COLORS[2] },
  ];
  for (const { c } of STORM)
    boxes.push({
      c: [c[0], c[1], towerTop + 4.3],
      size: [2.2, 2.2, 8.6],
      color: FRAME,
    });
  // The Ultimate Abyss's head on the crossing (deck 16).
  const headX = AFT_END + 4;
  boxes.push(
    { c: [headX, 0, towerTop + 2.2], size: [5, 6, 4.4], color: ABYSS_HEAD },
    { c: [headX, 0, towerTop + 4.6], size: [5.4, 6.4, 0.4], color: WHITE }
  );
  // White radar balls on the houses' roofs, aft of the funnels.
  const radomes = [
    { p: [-100, 16, Z("18") + 2.4] as V3, r: 2.2 },
    { p: [-100, -16, Z("18") + 2.4] as V3, r: 2.2 },
    { p: [-82, 23, Z("18") + 2.4] as V3, r: 1.8 },
    { p: [-82, -23, Z("18") + 2.4] as V3, r: 1.8 },
  ];

  // -------------------------------------------------------------------------
  // Tubes: the Ultimate Abyss (two long tubes from its head spiralling
  // down the slot to the Boardwalk), the Perfect Storm's coils on the
  // tower tops, and the funnels' dark stacks.
  const slides: NonNullable<ShipRecipe["slides"]> = [];
  WONDER_ABYSS_COLORS.forEach((color, k) => {
    const yc = k === 0 ? 4.2 : -4.2;
    const phase = k * Math.PI;
    const topZ = towerTop + 1.2;
    const footZ = walkZ + 0.8;
    const n = 96;
    const turns = 3;
    const points: V3[] = [[headX + 1.5, yc * 0.5, towerTop + 2.4]];
    for (let i = 0; i <= n; i += 1) {
      const t = i / n;
      const a = phase + t * turns * Math.PI * 2;
      points.push([
        -166 + 30 * t + 3.2 * Math.cos(a),
        yc + 3.2 * Math.sin(a),
        topZ - (topZ - footZ) * t,
      ]);
    }
    const last = points[points.length - 1];
    points.push([last[0] + 5, yc, walkZ + 0.6]);
    slides.push({ points, r: 0.9, color });
  });
  for (const { c, color } of STORM)
    slides.push({ points: waterSlide(c, towerTop), r: 0.8, color });
  slides.push({ points: zipCable, r: 0.12, color: WONDER_ZIP.cable });
  const stackTop = funnels[0].topZ;
  for (const s of SIDES)
    for (const dx of [-3.6, 0, 3.6])
      slides.push({
        points: [
          [funnels[0].x + dx, s * FUNNEL_Y, stackTop - 1.2],
          [funnels[0].x + dx, s * FUNNEL_Y, stackTop + 3.2],
        ],
        r: 1.0,
        color: WONDER_STACK,
      });

  // -------------------------------------------------------------------------
  // Rails: the promenade under the boats, the tower tops' outer edges and
  // along the slot, the houses' roofs' outer edges, the foredeck. A post
  // every 3.2 m.
  const { rails, edgeRun } = railKit(3.2);
  edgeRun(RECESS[0] + 0.3, RECESS[1] - 0.3, Z("5"), (x) => edge(x) - 0.1);
  edgeRun(AFT_END + 0.5, BALCONY[1], Z("16"), (x) => upEdge(x) - 0.1);
  edgeRun(AFT_END + 8.5, WONDER_SLOT_FWD, Z("16"), () => INNER + 0.1);
  edgeRun(
    top.fromX + 0.2,
    WONDER_SLOT_FWD - 0.2,
    Z("18"),
    () => HOUSE_OUT - 0.1
  );
  edgeRun(BOW_X + 1, stem - 3, Z("5"), (x) => Math.max(0.3, edge(x) - 0.1));

  // -------------------------------------------------------------------------
  // Under water: three pods (her three 20 MW Azipods [WP-W]) under her
  // stern, each a pod body on a strut with its propeller at the after
  // end; no rudders (pods steer). Four bow thruster tunnels [WP-W].
  const PODS: { x: number; y: number; z: number; r: number }[] = [
    { x: -160, y: 11.5, z: 3.2, r: 2.7 },
    { x: -160, y: -11.5, z: 3.2, r: 2.7 },
    { x: -165, y: 0, z: 3.4, r: 2.7 },
  ];
  const propellers: Propeller[] = PODS.map((p, i) => ({
    hub: [p.x, p.y, p.z],
    radius: p.r,
    blades: 4,
    phase: 0.3 + 0.6 * i,
  }));
  const bossings: ShipRecipe["bossings"] = PODS.map((p) => ({
    from: [p.x + 9.6, p.y, p.z] as V3,
    to: [p.x + 0.6, p.y, p.z] as V3,
    r0: 1.6,
    r1: 1.15,
    nose: true as const,
  }));
  for (const p of PODS) {
    // The strut from the pod up into her hull at its side.
    const sx = p.x + 5;
    let zTop = hull.zBottom(sx);
    while (hull.halfBreadth(sx, zTop) < Math.abs(p.y) + 0.4 && zTop < 15)
      zTop += 0.1;
    const z0 = p.z + 1.0;
    const z1 = zTop + 0.6;
    boxes.push({
      c: [sx, p.y, (z0 + z1) / 2],
      size: [4.2, 0.7, z1 - z0],
      color: ANTIFOULING,
    });
  }
  const rudder: ShipRecipe["rudder"] = {
    outline: [
      [-174, 4],
      [-178, 4],
      [-178, 8],
      [-174, 8],
    ],
    thickness: 0.8,
    centre: [-176, 0, 6],
    ys: [],
  };
  const thrusters = [136, 140, 144, 148].map((x) => ({ x, z: 4.6, r: 1.3 }));
  const anchors = bowAnchors(hull, stem - 22, 15.0, 3.6);

  // Her name ("WONDER of the SEAS") in big navy letters along both bows
  // and big across the top of her stern, stacked as on her bows, flat on
  // the after face of decks 2–3 (her photographs: right under the
  // AquaTheater, nearly the stern's width); the crown-and-anchor on the
  // houses' signs and over her stern on the towers' crossing (drawn by us,
  // as the Icon's).
  const sternFace = stern + 1.2;
  const sternNameH = 4.75;
  const names: NameBoard[] = [
    ...nameBoards({
      bow: BOW_NAME,
      stern: {
        x: sternFace,
        z: Z("2") + 0.2 + sternNameH / 2,
        width: (NAME_STACK_BOARD.width / NAME_STACK_BOARD.height) * sternNameH,
        height: sternNameH,
      },
    }).map((n) =>
      // Rows up the bow's boards so the letters follow her flare; the
      // stern's shows the bow's stacked lettering.
      n.where === "stern"
        ? { ...n, uv: [0, 0.5, 1, 1] as NameBoard["uv"], plane: sternFace }
        : { ...n, rows: 8 }
    ),
    ...SIDES.map((s): NameBoard => ({
      where: "bow",
      x: SIGN.x,
      z: finZ0 + SIGN.size / 2 + 0.4,
      side: s > 0 ? "port" : "starboard",
      width: SIGN.size,
      height: SIGN.size,
      uv: NAME_EMBLEM_UV,
      plane: HOUSE_OUT - 0.05,
    })),
    {
      where: "stern",
      x: AFT_END,
      z: Z("15"),
      side: "aft",
      width: 5.4,
      height: 5.4,
      uv: NAME_EMBLEM_UV,
      plane: AFT_END,
    },
  ];

  const jack: V3 = [stem - 2.5, 0, Z("5")];
  const ensign: V3 = [stern + 1.5, 0, Z("5")];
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
    paint: WONDER_PAINT,
    blocks,
    boxes,
    drums: [],
    ledgeDecks: ["1"],
    staffs,
    radomes,
    canisters,
    thrusters,
    slides,
    ballrooms: [forwardRoof, sternRoof],
  };
}
