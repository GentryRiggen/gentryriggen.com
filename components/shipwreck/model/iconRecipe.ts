import {
  ICON_BOATS,
  ICON_MAX_BEAM,
  ICON_OVERHANG_M,
  STEM_X,
  iconBox,
  isIconClass,
  type IconClassId,
} from "@/lib/shipwreck/ships/icon";
import {
  ICON_BALCONY,
  ICON_BOAT,
  ICON_CANYON_HEAD_X,
  ICON_DECK16_RAIL_AFT_X,
  ICON_DOME,
  ICON_FUNNEL_TWIN,
  ICON_LIFERAFT_RACKS,
  ICON_MAST_X,
  ICON_PARK_POOL,
  ICON_RADOMES,
  ICON_RECESS,
  ICON_RECESS_INSET,
  ICON_SIGN,
  ICON_SLIDE_TOWER,
  ICON_SLIDE_TOWERS,
  ICON_SLIDE_TUBE_R,
  ICON_SUN_DECK,
  ICON_SWOOPS,
  ICON_THRILL,
  ICON_TOWER_AFT_X,
  ICON_TOWER_TOPS,
  ICON_TOWER_WIDTH,
} from "@/lib/shipwreck/ships/iconLayout";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  SIDES,
  balconyFloors,
  balconyFronts,
  balconyTiers,
  boatDavits,
  bowAnchors,
  bridgeWings,
  createPanes,
  cruiseFrame,
  domeNormal,
  domePlan,
  emergencyMask,
  tintPanes,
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
  type CruiseFrame,
} from "./cruiseKit";
import { NAME_EMBLEM_UV, NAME_STACK_BOARD, NAME_STERN_UV } from "./nameLayout";
import {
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
 * The Icon of the Seas's details: a real cruise ship, sailing today, one of
 * the largest ships in the world (README, "The Icon of the Seas": her look
 * notes and sources, from photographs; her name only, no company marks).
 * Built from the cruise kit (`cruiseKit.ts`) on her data (`icon.ts`): her
 * hull, 20 decks, superstructure boxes, funnel and 36 boats.
 *
 * Her silhouette (1.35.1, from photographs: broad and massive, not a
 * tower): a tall white hull with a long, low foredeck, the superstructure
 * set well back from her bow; the boats in a long recess on deck 5 under a
 * navy band; from deck 8 up her upper works overhang the hull (about 65 m
 * over her balconies against 48.5 m at the waterline), balconies along
 * nearly her whole length; forward a stepped white bridge block (deck 12,
 * its wings out past her sides) and ON it the AquaDome, a wide, low
 * teardrop of glass about 50 m across, nestled into the decks behind it;
 * two white funnels side by side forward of the water park, ringed like a
 * wedding cake; the water park's bright slides (pink, green, blue) and
 * Thrill Island; at her stern two balcony towers with an open canyon down
 * the middle and a big white arch across it. Her name in big navy letters
 * along both bows; a crown-and-anchor sign on her pool deck's sides and
 * on the canyon's wall under the arch (by request, R11). White radar
 * balls on the roof. Three pods under her stern.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel. Her decks
 * are "20" down to "1"; her hull's top is deck 2.
 */

/** Her balcony decks (README). */
export const ICON_BALCONY_DECKS = [
  "8",
  "9",
  "10",
  "11",
  "12",
  "13",
  "14",
  "15",
] as const;

// Paint (sRGB), ours from her photographs (R11).
const WHITE = 0xf4f4f0;
const SHADE = 0xd9dad6;
const RECESS_SHADE = 0xb4b6b4;
const DECK_TOP = 0xd4d3cc;
const NAVY = 0x14284b;
/** The lighter blue along the navy line at her bow (her livery's band). */
const WAVE_BLUE = 0x1d4f91;
/** Her crown-and-anchor sign's blue (by request, R11). */
const EMBLEM_BLUE = 0x1f5fbf;
const ANTIFOULING = 0x6e2620;
/** Her balconies' glass: a sea blue. */
const GLASS_BALCONY = 0x3c6f8f;
/** The AquaDome's glass (a lilac-blue, as it reads in her photographs) and
 *  its white ribs. */
const GLASS_DOME = 0x9fb4dc;
const DOME_RIB = 0xeef0f0;
/** The AquaDome's night lights (spec R1), ours by eye from her night
 *  photographs: violet and magenta, a few pink. */
export const ICON_DOME_NIGHT = {
  violet: 0x8a3cff,
  magenta: 0xd23cff,
  pink: 0xff5fc8,
} as const;
/** The Legend's: warmer and more colourful, her "Pearl 2.0" multi-colour
 *  lights [RCB] (ours by eye). */
export const LEGEND_DOME_NIGHT = {
  magenta: 0xff3cc8,
  amber: 0xffa21f,
  violet: 0xa050ff,
} as const;
/** Her pools: a bright turquoise. */
export const ICON_POOL = 0x00a3d9;
/** The FlowRider's blue. */
const SURF = 0x2f8cff;
/** Sun loungers' coral. */
const CORAL = 0xff6b5a;
/** The water park's frame and the slides' towers. */
const FRAME = 0xe9ebec;
/** The big white arch across her stern's canyon. */
export const ICON_ARCH_COLOR = 0xffffff;
/** Her funnels' glass rings (the wedding cake's bands). */
const FUNNEL_GLASS = 0x3d6f9a;

/** Her slide tubes' colours (the water park, Category 6): bright. */
export const ICON_SLIDE_COLORS = {
  pink: 0xff4fa3,
  green: 0x3fd26b,
  blue: 0x2f8cff,
  purple: 0x9b5cff,
  orange: 0xff8a1f,
  yellow: 0xffd21f,
} as const;
const TEAL = 0x19c6b5;

/** Her one real paint (`icon`, ours from her photographs). */
export const ICON_PAINT: ShipPaint = {
  funnel: 0xf7f8fa,
  funnelTop: NAVY,
  sheerLine: null,
  name: "ICON OF THE SEAS",
  // Her name only under it: no port.
  port: "",
  letters: {
    bow: NAVY,
    stern: NAVY,
    font: "serif",
    emblem: EMBLEM_BLUE,
    stack: true,
  },
  mast: WHITE,
  hull: {
    topsides: 0xf7f8fa,
    bottom: ANTIFOULING,
    boot: NAVY,
    relief: 0.25,
    // The navy line rising a little at her bow, the lighter blue along it
    // (her own paint only); low, so her name reads clear above it.
    sweep: {
      fromX: 40,
      toX: STEM_X,
      rise: 2.0,
      color: NAVY,
      line: { color: WAVE_BLUE, width: 0.6 },
    },
  },
  // Yellow lifeboats.
  boat: { hull: 0xf6b81c, bottom: 0xf1efe8, cover: 0xffcf2e },
  fittings: WHITE,
  vent: WHITE,
};

/**
 * What each Icon-class ship looks like of her own (spec R4): one hull, one
 * set of decks and parts, so only her name, her six slides' colours and
 * the AquaDome's glass differ. No new draw calls: the same meshes, other
 * colours and letters.
 */
export interface IconClassLook {
  /** Her paint: her name in it (the bows' stacked serif and the stern). */
  paint: ShipPaint;
  /** The six slide tubes' colours, in the water park's order (`SLIDES`);
   *  the two long swoops and the canyon's strip take the first two. */
  slides: readonly [number, number, number, number, number, number];
  /** The AquaDome's glass. */
  domeGlass: number;
  /**
   * The AquaDome's panes' night colours (sRGB hex; spec R1): each pane
   * glows one, in a fixed pattern by index (`tintPanes`). A colour listed
   * twice is used twice as often. By day the panes are as before.
   */
  domeNight: readonly number[];
}

/** The Legend of the Seas's slides (ours, by eye: sources say only that
 *  her palette differs from the Icon's [RCB, CC]). */
export const LEGEND_SLIDE_COLORS = {
  red: 0xe8323c,
  teal: 0x19c6b5,
  yellow: 0xffd21f,
  purple: 0x9b5cff,
  orange: 0xff8a1f,
  white: 0xf4f4f0,
} as const;

export const ICON_CLASS_LOOKS: Record<IconClassId, IconClassLook> = {
  icon: {
    paint: ICON_PAINT,
    slides: [
      ICON_SLIDE_COLORS.pink,
      ICON_SLIDE_COLORS.green,
      ICON_SLIDE_COLORS.blue,
      ICON_SLIDE_COLORS.purple,
      ICON_SLIDE_COLORS.orange,
      ICON_SLIDE_COLORS.yellow,
    ],
    domeGlass: GLASS_DOME,
    // Mostly violet and magenta, one pink in seven.
    domeNight: [
      ICON_DOME_NIGHT.violet,
      ICON_DOME_NIGHT.magenta,
      ICON_DOME_NIGHT.violet,
      ICON_DOME_NIGHT.magenta,
      ICON_DOME_NIGHT.violet,
      ICON_DOME_NIGHT.magenta,
      ICON_DOME_NIGHT.pink,
    ],
  },
  legend: {
    paint: { ...ICON_PAINT, name: "LEGEND OF THE SEAS" },
    slides: [
      LEGEND_SLIDE_COLORS.red,
      LEGEND_SLIDE_COLORS.teal,
      LEGEND_SLIDE_COLORS.yellow,
      LEGEND_SLIDE_COLORS.purple,
      LEGEND_SLIDE_COLORS.orange,
      LEGEND_SLIDE_COLORS.white,
    ],
    // Warmer and more violet: her "Pearl 2.0" multi-colour lights [RCB].
    domeGlass: 0xb4a6e2,
    domeNight: [
      LEGEND_DOME_NIGHT.magenta,
      LEGEND_DOME_NIGHT.amber,
      LEGEND_DOME_NIGHT.violet,
    ],
  },
};

/** An Icon-class ship's look (the Icon's for any other id). */
export function iconClassLook(id: string): IconClassLook {
  return isIconClass(id) ? ICON_CLASS_LOOKS[id] : ICON_CLASS_LOOKS.icon;
}

/** A tier's height (her deck step, `icon.ts`). */
const TIER = 2.85;
/** How far her upper works overhang her hull a side, from deck 8 up. */
const OVER = ICON_OVERHANG_M;
/** The boat recess (deck 5–6) and how far its wall is set in
 *  (`iconLayout.ts`, which the walk reads too). */
const RECESS = ICON_RECESS;
const RECESS_INSET = ICON_RECESS_INSET;
/** Her lifeboats: big ones, as the Oasis class's (ours, by eye). */
const BOAT = ICON_BOAT;
/** The balcony zone (decks 8–15) and the balconies' depth. */
const BALCONY = ICON_BALCONY;
const BALCONY_DEPTH = 1.8;
/** Straight runs of balcony glass and floor a side: three cabins (11 m)
 *  each, short enough to follow her side and to end near the tear where
 *  she breaks, few enough to keep her in the calm night's budget. */
const BALCONY_RUNS = 21;
/** The lower tiers' forward end: her long foredeck forward of it, on the
 *  bow's plating carried up to deck 5. */
const BOW_X = 128;
/** Each balcony tier's after end and forward end: the stern's two towers
 *  from her transom; forward, decks 8–12 the bridge block stepping back
 *  to the bridge on deck 12, decks 13–15 ending inside the AquaDome. */
const AFT_END: Record<string, number> = Object.fromEntries(
  ICON_BALCONY_DECKS.map((d) => [d, ICON_TOWER_AFT_X])
);
const FWD_END: Record<string, number> = {
  "8": 127,
  "9": 125.5,
  "10": 124,
  "11": 122,
  "12": 120,
  "13": 90,
  "14": 90,
  "15": 90,
};
const BRIDGE_DECK = "12";
const ROUND_FWD = 18;
/** Each stern tower's width; the canyon between them is open. */
const TOWER = ICON_TOWER_WIDTH;
/** The AquaDome (`iconLayout.ts`): a wide, low teardrop on the bridge
 *  block (deck 13). */
const DOME = ICON_DOME;
/**
 * Her name along both bows, under the forward boats: "ICON of the SEAS"
 * in bold navy serif, nearly the white side's full height over the navy.
 */
const BOW_NAME = { x: 75, z: 20, ...NAME_STACK_BOARD };
/** The crown-and-anchor signs on her pool deck's sides (white fins). */
const SIGN = ICON_SIGN;

export function iconRecipe(
  spec: ShipSpec,
  // One real paint (her fun paints are painted over it by `recipeFor`).
  _livery: string = "icon"
): ShipRecipe {
  void _livery;
  const frame = cruiseFrame(spec);
  const { hull, deckIndex, deckZ, Z, edge } = frame;
  /** Her upper works' edge (deck 8 up): the deck edge plus the overhang. */
  const up: CruiseFrame = { ...frame, edge: (x) => edge(x) + OVER };
  const look = iconClassLook(spec.id);
  const paint = look.paint;
  const [slide0, slide1, slide2, slide3, slide4, slide5] = look.slides;
  const stern = hull.xMin;
  const stem = hull.xMax;
  const top = iconBox("top");
  const topHW = top.halfBreadthM ?? 20;
  const park = iconBox("waterpark");

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: BOW_X,
    poopTo: stern,
    bridgeDeckFrom: AFT_END[BRIDGE_DECK],
    bridgeDeckTo: FWD_END[BRIDGE_DECK],
    boatDeckFrom: RECESS[0],
    boatDeckTo: RECESS[1],
    promenadeEnclosedFrom: RECESS[1],
    aHouseInset: RECESS_INSET,
    // The red to just under her 9.25 m waterline, the navy boot-top over.
    loadWaterline: 8.6,
    bootTop: 1.7,
  };

  // -------------------------------------------------------------------------
  // Tiers: decks 2–4 flush with her side, the bow's plating to deck 5 with
  // her long foredeck on it, decks 5–6 set in over the boats, deck 7 flush
  // over them; from deck 8 up everything overhangs her side by OVER, a
  // navy band under its edge: decks 8–15 with balconies, the stern's two
  // towers either side of the open canyon, the bridge block forward
  // stepping back to the bridge on deck 12; the open deck 16 over them;
  // the pool deck's long house on 16–17.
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
        aftX0: stern + 2,
        tiers: 2,
      },
      over: { deck: "7", x0: stern + 3, x1: BOW_X - 2, roundFwd: 22 },
    }),
    // The overhang's underside and its navy band, over the boats.
    {
      id: "overhang",
      deck: "8",
      dz: -0.9,
      h: 0.9,
      x0: AFT_END["8"],
      x1: FWD_END["8"],
      inset: -OVER,
      wall: "white",
      wallColor: NAVY,
      roof: "none",
      under: true,
      roundFwd: ROUND_FWD,
    },
    ...balconyTiers({
      paint: tierPaint,
      decks: ICON_BALCONY_DECKS,
      aftEnd: AFT_END,
      fwdEnd: FWD_END,
      span: BALCONY,
      depth: BALCONY_DEPTH,
      shade: SHADE,
      tier: TIER,
      bridgeDeck: BRIDGE_DECK,
      roundFwd: ROUND_FWD,
      // Her floors between the balcony decks are slabs (below).
      floors: false,
      overhang: OVER,
    }).filter((b) => !b.id.endsWith("-aft")),
    // The stern's two towers either side of the open canyon: one strip a
    // side, decks 8–15 (their windows are panes).
    flush("stern-towers", "8", AFT_END["8"], BALCONY[0], 8 * TIER, {
      inset: -OVER,
      strip: TOWER,
      roof: "pine",
    }),
    // The canyon's forward wall, the emblem on its after face.
    flush("canyon-head", "8", ICON_CANYON_HEAD_X, BALCONY[0], 8 * TIER, {
      inset: -OVER,
      roof: "pine",
    }),
    // The open deck over the balconies (deck 16): the water park's floor.
    flush("balcony-roof", "16", BALCONY[0], BALCONY[1], 0.3, {
      dz: -0.3,
      under: true,
      ends: false,
      inset: -OVER,
    }),
    // The pool deck's long house (decks 16–17), the pools on its roof.
    flush("pool-deck", "16", top.fromX, top.toX, 2 * TIER, {
      halfWidth: topHW,
      roof: "pine",
    }),
  ];

  // -------------------------------------------------------------------------
  // Her two funnels side by side on the pool deck's roof, forward of the
  // water park: white, narrowing up, ringed with glass (the wedding cake),
  // a navy top; no fin.
  const [one] = rakedFunnel(spec, {
    semiA: ICON_FUNNEL_TWIN.semiA,
    semiB: ICON_FUNNEL_TWIN.semiB,
    rakeDeg: 0,
    taper: 0.72,
    blackTop: 2.2,
    wing: { span: 0, chord: 0, thick: 0 },
  });
  const base: FunnelRecipe = { ...one };
  delete base.wing;
  const funnels: FunnelRecipe[] = [
    {
      ...base,
      twinY: ICON_FUNNEL_TWIN.twinY,
      stripes: [
        { from: 0.16, to: 0.27, color: FUNNEL_GLASS },
        { from: 0.4, to: 0.51, color: FUNNEL_GLASS },
        { from: 0.64, to: 0.74, color: FUNNEL_GLASS },
      ],
    },
  ];

  // -------------------------------------------------------------------------
  // The AquaDome: a short glass drum under a ribbed glass dome, a teardrop
  // in plan, on the bridge block's roof (deck 13), nestled into the decks
  // behind it; its crown over deck 20.
  const aquaDome = glassDome({
    ...DOME,
    z: Z("13"),
    glass: look.domeGlass,
    rib: DOME_RIB,
    drum: DOME_RIB,
  });

  // -------------------------------------------------------------------------
  // The radar mast behind the dome, on the pool deck's roof.
  const mastX = ICON_MAST_X;
  const masts = [radarMast(mastX, Z("18"), Z("18") + 12)];

  // -------------------------------------------------------------------------
  // Boats: her data's 36 in the recess on deck 5.
  const boats = recessBoats(frame, ICON_BOATS, { deck: "5", boat: BOAT });
  const davits = boatDavits(boats);
  const canisters = liferaftRacks(frame, {
    fromX: ICON_LIFERAFT_RACKS.fromX,
    count: ICON_LIFERAFT_RACKS.count,
    z: Z("5"),
  });

  // -------------------------------------------------------------------------
  // Lights: every window a pane (instanced; her lit night).
  const panes = createPanes(frame, 2024);
  const { lights, push, sideLight, row, frontLights } = panes;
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
      row(-172, 158, 4.0, 0.1, id + k, (x) => {
        if (Math.abs(x - BOW_NAME.x) < nameHalf) return;
        sideLight(x, Z(deck) + 1.4, s, 0, 0.8, 0.8, deck);
      });
    // The promenade behind the boats, decks 5–6, and its ends.
    for (const deck of ["5", "6"]) {
      row(RECESS[0] + 2, RECESS[1] - 2, 4.0, 0, 41 + k, (x) =>
        sideLight(x, Z(deck) + 1.5, s, RECESS_INSET, 2.4, 1.6, deck)
      );
      row(stern + 4, RECESS[0] - 1.5, 3.2, 0, 43 + k, (x) =>
        sideLight(x, Z(deck) + 1.5, s, 0, 2.2, 1.6, deck)
      );
      row(RECESS[1] + 1.5, BOW_X - 3, 3.2, 0, 45 + k, (x) =>
        sideLight(x, Z(deck) + 1.5, s, 0, 2.2, 1.6, deck)
      );
    }
    // Deck 7 over the boats: windows in threes.
    row(-174, BOW_X - 24, 7.5, 0, 47 + k, (x) => {
      for (const dx of [-1.4, 0, 1.4])
        sideLight(x + dx, Z("7") + 1.45, s, 0, 1.0, 1.25, "7");
    });
    // Her balcony doors, decks 8–15, one a cabin, out on the overhang.
    for (const deck of ICON_BALCONY_DECKS)
      row(BALCONY[0] + 1.8, BALCONY[1] - 1.8, 3.6, 0, 49 + k, (x) =>
        sideLight(x, Z(deck) + 1.2, s, BALCONY_DEPTH - OVER, 1.5, 2.1, deck)
      );
    for (const deck of ICON_BALCONY_DECKS) {
      // The stern towers' outer sides: cabin windows.
      row(AFT_END[deck] + 1.5, BALCONY[0] - 3, 2.8, 0, 51 + k, (x) =>
        sideLight(x, Z(deck) + 1.45, s, -OVER, 1.4, 1.3, deck)
      );
      // Their inner sides, down the canyon: balcony doors facing in.
      row(AFT_END[deck] + 1.5, BALCONY[0] - 3.5, 3.0, 0, 57 + k, (x) =>
        push(
          [x, s * (up.edge(x) - TOWER), Z(deck) + 1.2],
          [0, -s, 0],
          1.5,
          2.0,
          deck
        )
      );
      // The bridge block's sides, decks 8–12.
      row(BALCONY[1] + 1.5, FWD_END[deck] - ROUND_FWD, 2.8, 0, 53 + k, (x) =>
        sideLight(x, Z(deck) + 1.45, s, -OVER, 1.4, 1.3, deck)
      );
    }
    // The pool deck's house: big windows on decks 16 and 17, none behind
    // the sign.
    for (const deck of ["16", "17"])
      row(top.fromX + 2, top.toX - 2, 3.2, 0.15, 55 + k, (x) => {
        if (Math.abs(x - SIGN.x) < SIGN.size / 2 + 1) return;
        push([x, s * topHW, Z(deck) + 1.4], [0, s, 0], 2.6, 1.9, deck);
      });
  }
  // Her stern's terraces, decks 2–7: windows across their after faces.
  for (const [deck, x0] of [
    ["2", stern + 1.2],
    ["3", stern + 1.2],
    ["4", stern + 1.2],
    ["5", stern + 2],
    ["6", stern + 2],
    ["7", stern + 3],
  ] as const)
    panes.aftFace(x0, Z(deck), deck);
  // The stern towers' after faces, decks 8–15.
  for (const deck of ICON_BALCONY_DECKS) {
    const x0 = AFT_END[deck];
    const e = up.edge(x0);
    for (const s of SIDES)
      for (let y = e - TOWER + 1.3; y <= e - 1.3; y += 2.6)
        push([x0, s * y, Z(deck) + 1.45], [-1, 0, 0], 1.8, 1.4, deck);
  }
  // The flat front over the mooring deck (decks 5–6): windows across it.
  for (const deck of ["5", "6"]) {
    const w = edge(BOW_X) - 1.5;
    for (let y = -w + 1.2; y <= w - 1.2; y += 2.6)
      push([BOW_X, y, Z(deck) + 1.5], [1, 0, 0], 1.8, 1.5, deck);
  }
  // The rounded fronts, deck by deck, and the bridge's wide band.
  frontLights(
    BOW_X - 2,
    22,
    edge(BOW_X - 2 - 22) - 0.2,
    Z("7") + 1.45,
    11,
    [1.6, 1.3],
    "7"
  );
  for (const deck of ["8", "9", "10", "11"])
    frontLights(
      FWD_END[deck],
      ROUND_FWD,
      up.edge(FWD_END[deck] - ROUND_FWD) - 0.2,
      Z(deck) + 1.45,
      24,
      [2.0, 1.4],
      deck
    );
  frontLights(
    FWD_END[BRIDGE_DECK],
    ROUND_FWD,
    up.edge(FWD_END[BRIDGE_DECK] - ROUND_FWD) - 0.2,
    Z(BRIDGE_DECK) + 1.6,
    22,
    [2.1, 1.8],
    BRIDGE_DECK
  );
  // The AquaDome: its drum's windows and the dome's panes, lit from
  // inside (the scene's pane material), on its teardrop plan; at night in
  // her own colours (spec R1).
  const domeFrom = lights.length;
  {
    const b = aquaDome;
    const crownBase = b.z + b.drumH + 0.5;
    for (let i = 0; i < b.cols; i += 1) {
      const t = ((i + 0.5) / b.cols) * Math.PI * 2;
      const [x, y] = domePlan(b, t, 1, 0.05);
      const [nx, ny] = domeNormal(b, t);
      const along = Math.hypot(
        ...((): [number, number] => {
          const [x0, y0] = domePlan(b, (i / b.cols) * Math.PI * 2);
          const [x1, y1] = domePlan(b, ((i + 1) / b.cols) * Math.PI * 2);
          return [x1 - x0, y1 - y0];
        })()
      );
      push(
        [x, y, b.z + b.drumH / 2],
        [nx, ny, 0],
        along * 0.7,
        b.drumH - 0.8,
        "13"
      );
    }
    for (let r = 0; r < b.rows - 1; r += 1) {
      const el0 = (r / b.rows) * (Math.PI / 2);
      const el1 = ((r + 1) / b.rows) * (Math.PI / 2);
      for (let i = 0; i < b.cols; i += 1) {
        const t0 = (i / b.cols) * Math.PI * 2;
        const t1 = ((i + 1) / b.cols) * Math.PI * 2;
        // The facet's four corners: its middle, its size, its normal.
        const c: V3[] = [];
        for (const e of [el0, el1])
          for (const tt of [t0, t1]) {
            const [x, y] = domePlan(b, tt, Math.cos(e));
            c.push([x, y, crownBase + b.domeH * Math.sin(e)]);
          }
        const p: V3 = [0, 0, 0];
        for (const q of c) for (let a = 0; a < 3; a += 1) p[a] += q[a] / 4;
        const across = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]);
        const upLen = Math.hypot(
          c[2][0] - c[0][0],
          c[2][1] - c[0][1],
          c[2][2] - c[0][2]
        );
        const u: V3 = [c[1][0] - c[0][0], c[1][1] - c[0][1], c[1][2] - c[0][2]];
        const v: V3 = [c[2][0] - c[0][0], c[2][1] - c[0][1], c[2][2] - c[0][2]];
        const n = normalize([
          u[1] * v[2] - u[2] * v[1],
          u[2] * v[0] - u[0] * v[2],
          u[0] * v[1] - u[1] * v[0],
        ]);
        push(
          [p[0] + n[0] * 0.05, p[1] + n[1] * 0.05, p[2] + n[2] * 0.05],
          n,
          across * 0.5,
          upLen * 0.5,
          "16"
        );
      }
    }
  }
  // Its panes only, [domeFrom, domeTo): lights pushed after the dome keep
  // their own colour.
  const domeTo = lights.length;
  tintPanes(lights, domeFrom, domeTo, look.domeNight, 7031);
  // Her emergency lights after the blackout (R7): the kit's sparse mask.
  emergencyMask(lights, 0.07, 7024);

  // -------------------------------------------------------------------------
  // Painted boxes: the balconies' glass and partitions, the bridge wings,
  // the radar mast, the pools, the signs, the water park's towers and
  // frame, the stern towers' pools and the canyon's floor.
  const deckTop = (deck: string, lift = 0.06) => Z(deck) + lift;
  const boxes: BoxPart[] = [
    ...balconyFronts(up, {
      decks: ICON_BALCONY_DECKS,
      span: BALCONY,
      depth: BALCONY_DEPTH,
      runs: BALCONY_RUNS,
      // A partition at each glass run's end (three cabins a run): one a
      // cabin is far too fine to see from the sea.
      pitch: (BALCONY[1] - BALCONY[0]) / BALCONY_RUNS,
      glass: GLASS_BALCONY,
      partition: WHITE,
    }),
    ...balconyFloors(up, {
      decks: ICON_BALCONY_DECKS,
      span: BALCONY,
      depth: BALCONY_DEPTH,
      runs: BALCONY_RUNS,
      color: WHITE,
    }),
    // The bridge wings on deck 12, out past the bridge's rounded front to
    // her widest.
    ...bridgeWings(
      { edge: up.edge, spec: { ...spec, beam: ICON_MAX_BEAM } },
      {
        x: FWD_END[BRIDGE_DECK] - 8,
        z: Z(BRIDGE_DECK) + 1.4,
        inset: 6,
        length: 5,
        h: TIER,
        color: WHITE,
      }
    ),
    ...radarMastBoxes(mastX, Z("18"), { white: WHITE, scanner: 0x2a2b2e }),
    // The pools on the pool deck's roof amidships, sun loungers beside the
    // big one, and two hot tubs.
    ...[...ICON_SUN_DECK.pools, ...ICON_SUN_DECK.hotTubs].map((p): BoxPart => ({
      c: [p.c[0], p.c[1], deckTop("18")],
      size: [p.size[0], p.size[1], 0.12],
      color: ICON_POOL,
    })),
    ...ICON_SUN_DECK.loungers.map((p): BoxPart => ({
      c: [p.c[0], p.c[1], deckTop("18")],
      size: [p.size[0], p.size[1], 0.1],
      color: CORAL,
    })),
  ];
  // The crown-and-anchor signs: a white fin on each side of the pool
  // deck's house, standing over its roof, the emblem on it (`names`).
  const finZ0 = Z("16");
  for (const s of SIDES)
    boxes.push({
      c: [SIGN.x, s * (topHW - SIGN.inset), finZ0 + SIGN.size / 2 + 0.4],
      size: [SIGN.size + 1, SIGN.thick, SIGN.size + 0.8],
      color: WHITE,
    });
  // White radar balls on the roof, aft of the dome.
  const radomes = ICON_RADOMES.map((d) => ({
    p: [d.x, d.y, Z("18") + d.dz] as V3,
    r: d.r,
  }));

  // -------------------------------------------------------------------------
  // The water park on deck 16, forward of the stern towers (Category 6,
  // Thrill Island): six bright slide tubes coiling down from white towers,
  // turned every which way so they tangle, coloured decks under them, and
  // the tall open frame with Crown's Edge's arm out over her starboard
  // side.
  const parkZ = park.baseZ ?? Z("16");
  const slideColors = [slide0, slide1, slide2, slide3, slide4, slide5];
  const SLIDES = ICON_SLIDE_TOWERS.map((t, i) => ({
    c: [t.c[0], t.c[1]] as [number, number],
    turn: t.turn,
    color: slideColors[i],
  }));
  const slides: NonNullable<ShipRecipe["slides"]> = SLIDES.map(
    ({ c, turn, color }) => {
      const ct = Math.cos(turn);
      const st = Math.sin(turn);
      const points = waterSlide(c, parkZ).map((p): V3 => {
        const dx = p[0] - c[0];
        const dy = p[1] - c[1];
        return [c[0] + dx * ct - dy * st, c[1] + dx * st + dy * ct, p[2]];
      });
      return { points, r: ICON_SLIDE_TUBE_R, color };
    }
  );
  // Two long tubes from Thrill Island's frame, swooping round the park
  // and down to the deck (the tangle).
  const swoop = (p: readonly (readonly number[])[], color: number) => {
    const points: V3[] = [];
    for (let i = 0; i <= 28; i += 1) {
      const t = i / 28;
      const a = (1 - t) ** 3;
      const b = 3 * (1 - t) ** 2 * t;
      const c = 3 * (1 - t) * t * t;
      const d = t ** 3;
      points.push(
        [0, 1, 2].map(
          (k) => a * p[0][k] + b * p[1][k] + c * p[2][k] + d * p[3][k]
        ) as V3
      );
    }
    return { points, r: ICON_SLIDE_TUBE_R, color };
  };
  slides.push(swoop(ICON_SWOOPS[0], slide1), swoop(ICON_SWOOPS[1], slide0));
  // The big white arch across her stern's canyon, from deck 8 on either
  // side up past deck 14, just aft of the towers.
  {
    const points: V3[] = [];
    const archX = stern + 3.2;
    const zFoot = Z("8");
    const rise = Z("14") + 1 - zFoot;
    for (let i = 0; i <= 24; i += 1) {
      const a = (i / 24) * Math.PI;
      points.push([archX, 19.5 * Math.cos(a), zFoot + rise * Math.sin(a)]);
    }
    slides.push({ points, r: 1.3, color: ICON_ARCH_COLOR });
  }
  for (const { c } of SLIDES)
    boxes.push({
      c: [c[0], c[1], parkZ + ICON_SLIDE_TOWER.h / 2],
      size: [ICON_SLIDE_TOWER.size, ICON_SLIDE_TOWER.size, ICON_SLIDE_TOWER.h],
      color: FRAME,
    });
  // The park's coloured decks.
  boxes.push(
    { c: [-128, 6, parkZ + 0.05], size: [18, 14, 0.1], color: TEAL },
    { c: [-140, -16, parkZ + 0.05], size: [10, 10, 0.1], color: 0xff5fa2 },
    { c: [-114, -18, parkZ + 0.05], size: [9, 8, 0.1], color: 0xffd21f },
    {
      c: [ICON_PARK_POOL.c[0], ICON_PARK_POOL.c[1], parkZ + 0.07],
      size: [ICON_PARK_POOL.size[0], ICON_PARK_POOL.size[1], 0.12],
      color: ICON_POOL,
    }
  );
  // The stern towers' tops: the FlowRider to starboard, a pool and sun
  // loungers to port.
  {
    const { atX, flowRider: fr, pool, loungers } = ICON_TOWER_TOPS;
    const e = up.edge(atX);
    const ty = e - TOWER / 2;
    boxes.push(
      {
        c: [fr.x, -ty, parkZ + 0.06],
        size: [fr.size[0], fr.size[1], 0.12],
        color: WHITE,
      },
      {
        c: [fr.x, -ty, parkZ + 0.14],
        size: [fr.size[0] - 2, fr.size[1] - 2, 0.06],
        color: SURF,
      },
      {
        c: [pool.x, ty, parkZ + 0.07],
        size: [pool.size[0], pool.size[1], 0.14],
        color: ICON_POOL,
      },
      {
        c: [loungers.x, ty, parkZ + 0.05],
        size: [loungers.size[0], loungers.size[1], 0.1],
        color: CORAL,
      }
    );
  }
  // The canyon's floor (deck 7's roof): a pool and bright decks.
  boxes.push(
    { c: [-167, 0, deckTop("8")], size: [10, 9, 0.12], color: ICON_POOL },
    { c: [-158, 0, deckTop("8", 0.05)], size: [7, 16, 0.1], color: 0xffd21f },
    {
      c: [-174, 0, deckTop("8", 0.05)],
      size: [3, 18, 0.1],
      color: slide1,
    }
  );
  // Thrill Island's open frame: six legs, two decks, and Crown's Edge.
  const { fx, fy } = ICON_THRILL;
  const frameTop = Z("19") + 1.6;
  const legH = frameTop - parkZ;
  for (const x of fx)
    for (const y of [fy[0], (fy[0] + fy[1]) / 2, fy[1]])
      boxes.push({
        c: [x, y, parkZ + legH / 2],
        size: [ICON_THRILL.leg, ICON_THRILL.leg, legH],
        color: FRAME,
      });
  for (const z of [parkZ + legH * 0.5, frameTop]) {
    boxes.push({
      c: [(fx[0] + fx[1]) / 2, (fy[0] + fy[1]) / 2, z],
      size: [fx[1] - fx[0] + 0.5, fy[1] - fy[0] + 0.5, 0.3],
      color: FRAME,
    });
    // Its rails' top bars.
    for (const y of fy)
      boxes.push({
        c: [(fx[0] + fx[1]) / 2, y, z + 1.0],
        size: [fx[1] - fx[0], 0.12, 0.12],
        color: FRAME,
      });
  }
  // Crown's Edge: a narrow walkway out past her side and back.
  const reach = ICON_MAX_BEAM / 2 + 0.4;
  boxes.push(
    {
      c: [fx[0] + 2, -(reach + Math.abs(fy[0])) / 2, frameTop],
      size: [1.4, reach - Math.abs(fy[0]), 0.3],
      color: FRAME,
    },
    {
      c: [fx[0] + 2, -(reach - 0.3), frameTop - legH * 0.25],
      size: [0.4, 0.4, legH * 0.5],
      color: FRAME,
    }
  );

  // -------------------------------------------------------------------------
  // Rails: the promenade under the boats, the open deck 16, the pool
  // deck's roof, the foredeck at the bow.
  // A post every 3.2 m (the kit's 1.6 on her 365 m is 1,160 posts, each
  // drawn twice on a calm night's mirror; too fine to see apart).
  const { rails, edgeRun, acrossRun } = railKit(3.2);
  edgeRun(RECESS[0] + 0.3, RECESS[1] - 0.3, Z("5"), (x) => edge(x) - 0.1);
  edgeRun(ICON_DECK16_RAIL_AFT_X, BALCONY[1], Z("16"), (x) => up.edge(x) - 0.1);
  edgeRun(top.fromX + 0.2, top.toX - 0.2, Z("18"), () => topHW - 0.1);
  acrossRun(top.fromX + 0.2, Z("18"), topHW - 0.1);
  acrossRun(top.toX - 0.2, Z("18"), topHW - 0.1);
  edgeRun(BOW_X + 1, stem - 3, Z("5"), (x) => Math.max(0.3, edge(x) - 0.1));

  // -------------------------------------------------------------------------
  // Under water: three pods (her Azipods [BM, ST]) hanging under her
  // stern, each a pod body on a strut with its propeller at the after end
  // (README: pushing, where her run leaves room); no rudders (pods steer).
  // Bow thruster tunnels.
  const PODS: { x: number; y: number; z: number; r: number }[] = [
    { x: -164, y: 11.5, z: 3.2, r: 2.7 },
    { x: -164, y: -11.5, z: 3.2, r: 2.7 },
    { x: -168, y: 0, z: 3.6, r: 2.8 },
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
      [-170, 4],
      [-174, 4],
      [-174, 8],
      [-170, 8],
    ],
    thickness: 0.8,
    centre: [-172, 0, 6],
    ys: [],
  };
  const thrusters = [150, 154, 158, 162].map((x) => ({ x, z: 4.6, r: 1.3 }));
  const anchors = bowAnchors(hull, stem - 22, 15.0, 3.6);

  // Her name ("ICON OF THE SEAS", "LEGEND OF THE SEAS") in big navy
  // letters along both bows and across her stern; the crown-and-anchor on the signs and on the canyon's wall,
  // framed by the arch (by request, R11).
  const canyonX = ICON_CANYON_HEAD_X;
  const names: NameBoard[] = [
    ...nameBoards({
      bow: BOW_NAME,
      stern: { x: stern, z: 15.4, width: 29, height: 3.1, rows: 3 },
    }).map((n) =>
      // Rows up the bow's boards so the letters follow her flare.
      n.where === "stern" ? { ...n, uv: NAME_STERN_UV } : { ...n, rows: 8 }
    ),
    ...SIDES.map((s): NameBoard => ({
      where: "bow",
      x: SIGN.x,
      z: finZ0 + SIGN.size / 2 + 0.4,
      side: s > 0 ? "port" : "starboard",
      width: SIGN.size,
      height: SIGN.size,
      uv: NAME_EMBLEM_UV,
      plane: topHW - 0.05,
    })),
    {
      where: "stern",
      x: canyonX,
      z: Z("10") + 1,
      side: "aft",
      width: 10,
      height: 10,
      uv: NAME_EMBLEM_UV,
      plane: canyonX,
    },
  ];

  const jack: V3 = [stem - 2.5, 0, Z("5")];
  const ensign: V3 = [stern + 4, 0, Z("8")];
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
    ledgeDecks: ["1"],
    staffs,
    radomes,
    canisters,
    thrusters,
    slides,
    ballrooms: [aquaDome],
  };
}
