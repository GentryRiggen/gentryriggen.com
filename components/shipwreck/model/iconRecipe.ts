import {
  AQUADOME,
  ICON_BOATS,
  STEM_X,
  iconBox,
} from "@/lib/shipwreck/ships/icon";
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
import {
  normalize,
  type Block,
  type BoxPart,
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
 * Her silhouette: very tall and long, white, the superstructure almost to
 * her bow and flush with her stern; the boats in a recess on deck 5;
 * balconies on decks 8–15 along most of her length; the bridge on deck 15
 * with its wings out to her beam; over it, high on her forward top, the
 * AquaDome (a ribbed glass dome, drop-shaped in plan); the pool deck's
 * long house on decks 16–17 with pools on its roof amidships and her
 * funnel casing aft of them; aft on top the water park, a tangle of bright
 * slide tubes and the tall open frame of Thrill Island with Crown's Edge
 * reaching out over her side. White hull, a navy boot-top rising into a
 * wave at her bow, three pods under her stern.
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
/** The lighter blue riding over the wave at her bow (her livery's band). */
const WAVE_BLUE = 0x1d4f91;
const ANTIFOULING = 0x6e2620;
/** Her balconies' glass: a sea blue. */
const GLASS_BALCONY = 0x3c6f8f;
/** The AquaDome's glass and its white ribs. */
const GLASS_DOME = 0x8db6c9;
const DOME_RIB = 0xeef0f0;
const POOL = 0x3fa3d1;
/** The water park's frame and the slides' towers. */
const FRAME = 0xe9ebec;

/** Her slide tubes' colours (the water park, Category 6). */
export const ICON_SLIDE_COLORS = {
  orange: 0xf07a1a,
  yellow: 0xf6c21c,
  blue: 0x2a86d8,
  purple: 0x8a44c8,
} as const;
const TEAL = 0x1fb7a6;
const PINK = 0xe8457a;

/** Her one real paint (`icon`, ours from her photographs, no marks). */
export const ICON_PAINT: ShipPaint = {
  funnel: 0xf7f8fa,
  funnelTop: NAVY,
  sheerLine: null,
  name: "ICON OF THE SEAS",
  // Her name only (R11): no port under it.
  port: "",
  letters: { bow: NAVY, stern: NAVY, font: "sans" },
  mast: WHITE,
  hull: {
    topsides: 0xf7f8fa,
    bottom: ANTIFOULING,
    boot: NAVY,
    relief: 0.25,
    // The navy boot-top rising into a wave at her bow, the lighter blue
    // riding over it (her own paint only).
    sweep: {
      fromX: 40,
      toX: STEM_X,
      rise: 6.4,
      color: NAVY,
      line: { color: WAVE_BLUE, width: 0.9 },
    },
  },
  // Orange lifeboats under yellow canopies.
  boat: { hull: 0xf08a1c, bottom: 0xf1efe8, cover: 0xf6b322 },
  fittings: WHITE,
  vent: WHITE,
};

/** A tier's height (her deck step, `icon.ts`). */
const TIER = 2.85;
/** The boat recess (deck 5–6) and how far its wall is set in. */
const RECESS: [number, number] = [-142, 142];
const RECESS_INSET = 6.6;
/** Her lifeboats: big ones, as the Oasis class's (ours, by eye). */
const BOAT = { length: 12, beam: 4.2, depth: 2.3 };
/** The balcony zone (decks 8–15) and the balconies' depth. */
const BALCONY: [number, number] = [-150, 140];
const BALCONY_DEPTH = 1.8;
/** Straight runs of balcony glass and floor a side: three cabins (11 m)
 *  each, short enough to follow her side and to end near the tear where
 *  she breaks, few enough to keep her in the calm night's budget. */
const BALCONY_RUNS = 26;
/** The lower tiers' forward end: the bow's plating forward of it. */
const BOW_X = 164;
/** Each balcony tier's after end and forward end: her tall stern and her
 *  rounded front stand almost flush, deck over deck (her photographs),
 *  the bridge forward on deck 15. */
const AFT_END: Record<string, number> = Object.fromEntries(
  ICON_BALCONY_DECKS.map((d) => [d, -176])
);
const FWD_END: Record<string, number> = Object.fromEntries(
  ICON_BALCONY_DECKS.map((d) => [d, 160])
);
const ROUND_FWD = 12;
/** The AquaDome: a drop in plan, widest 2/5 of the way aft of its nose. */
const DOME = {
  x: 145,
  fore: 13,
  aft: 17,
  radius: 16,
  drumH: 2.4,
  domeH: 12,
  rows: 8,
  cols: 28,
};
/** The bow's name, clear of the wave under it. */
const BOW_NAME_X = 138;

export function iconRecipe(
  spec: ShipSpec,
  // One real paint (her fun paints are painted over it by `recipeFor`).
  _livery: string = "icon"
): ShipRecipe {
  void _livery;
  const frame = cruiseFrame(spec);
  const { hull, deckIndex, deckZ, Z, edge } = frame;
  const paint = ICON_PAINT;
  const stern = hull.xMin;
  const stem = hull.xMax;
  const funnelX = spec.funnels[0].x;
  const top = iconBox("top");
  const topHW = top.halfBreadthM ?? 20;
  const park = iconBox("waterpark");

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: BOW_X,
    poopTo: stern,
    bridgeDeckFrom: AFT_END["15"],
    bridgeDeckTo: FWD_END["15"],
    boatDeckFrom: RECESS[0],
    boatDeckTo: RECESS[1],
    promenadeEnclosedFrom: RECESS[1],
    aHouseInset: RECESS_INSET,
    // The red to just under her 9.25 m waterline, the navy boot-top over.
    loadWaterline: 8.6,
    bootTop: 1.7,
  };

  // -------------------------------------------------------------------------
  // Tiers: decks 2–4 flush with her side, the bow's plating to deck 4 with
  // the mooring deck on it, decks 5–6 set in over the boats, deck 7 flush
  // over them; decks 8–15 with balconies, the bridge forward on 15; the
  // open deck 16 over them; the pool deck's long house on 16–17.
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
      bowPlating: { x: BOW_X, h: 2 * TIER },
      foredeck: "4",
      recess: {
        deck: "5",
        span: RECESS,
        inset: RECESS_INSET,
        wall: RECESS_SHADE,
        aftX0: stern + 2,
        tiers: 2,
      },
      over: { deck: "7", x0: stern + 3, x1: BOW_X, roundFwd: 22 },
    }),
    ...balconyTiers({
      paint: tierPaint,
      decks: ICON_BALCONY_DECKS,
      aftEnd: AFT_END,
      fwdEnd: FWD_END,
      span: BALCONY,
      depth: BALCONY_DEPTH,
      shade: SHADE,
      tier: TIER,
      bridgeDeck: "15",
      roundFwd: ROUND_FWD,
      // Her floors between the balcony decks are slabs (below).
      floors: false,
    }),
    // The open deck over the balconies (deck 16).
    flush("balcony-roof", "16", BALCONY[0], BALCONY[1], 0.3, {
      dz: -0.3,
      under: true,
      ends: false,
    }),
    // The pool deck's long house (decks 16–17), the pools on its roof.
    flush("pool-deck", "16", top.fromX, top.toX, 2 * TIER, {
      halfWidth: topHW,
      roof: "pine",
    }),
  ];

  // -------------------------------------------------------------------------
  // The funnel casing amidships aft, on the pool deck's roof: broad, a
  // little raked, white under a navy top; no fin and no mark.
  const funnels = rakedFunnel(spec, {
    semiA: 14,
    semiB: 8,
    rakeDeg: 10,
    taper: 0.8,
    blackTop: 4.5,
    wing: { span: 0, chord: 0, thick: 0 },
  }).map((f) => {
    const rest = { ...f };
    delete rest.wing;
    return rest;
  });

  // -------------------------------------------------------------------------
  // The AquaDome: a short glass drum under a ribbed glass dome, drop-shaped
  // in plan, on deck 16 over the bridge (inside her `aquadome` box; its
  // crown above deck 20, README).
  const aquaDome = glassDome({
    ...DOME,
    z: AQUADOME.baseZ,
    glass: GLASS_DOME,
    rib: DOME_RIB,
    drum: DOME_RIB,
  });

  // -------------------------------------------------------------------------
  // The radar mast behind the dome, on the pool deck's roof.
  const mastX = 112;
  const masts = [radarMast(mastX, Z("18"), Z("18") + 14)];

  // -------------------------------------------------------------------------
  // Boats: her data's 36 in the recess on deck 5.
  const boats = recessBoats(frame, ICON_BOATS, { deck: "5", boat: BOAT });
  const davits = boatDavits(boats);
  const canisters = liferaftRacks(frame, {
    fromX: [133.5, -141],
    count: 4,
    z: Z("5"),
  });

  // -------------------------------------------------------------------------
  // Lights: every window a pane (instanced; her lit night).
  const panes = createPanes(frame, 2024);
  const { lights, push, sideLight, row, frontLights } = panes;
  for (const s of SIDES) {
    const k = s > 0 ? 0 : 1;
    // Cabin windows in her hull (deck 1) and decks 2–4: small and square.
    for (const [deck, id] of [
      ["1", 31],
      ["2", 33],
      ["3", 35],
      ["4", 37],
    ] as const)
      row(-172, 158, 4.0, 0.1, id + k, (x) => {
        if (Math.abs(x - BOW_NAME_X) < 13) return;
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
    row(-174, BOW_X - 10, 7.5, 0, 47 + k, (x) => {
      for (const dx of [-1.4, 0, 1.4])
        sideLight(x + dx, Z("7") + 1.45, s, 0, 1.0, 1.25, "7");
    });
    // Her balcony doors, decks 8–15, one a cabin.
    for (const deck of ICON_BALCONY_DECKS)
      row(BALCONY[0] + 1.8, BALCONY[1] - 1.8, 3.6, 0, 49 + k, (x) =>
        sideLight(x, Z(deck) + 1.2, s, BALCONY_DEPTH, 1.5, 2.1, deck)
      );
    // The ends of decks 8–15: cabin windows.
    for (const deck of ICON_BALCONY_DECKS) {
      row(AFT_END[deck] + 1.5, BALCONY[0] - 1, 2.8, 0, 51 + k, (x) =>
        sideLight(x, Z(deck) + 1.45, s, 0, 1.4, 1.3, deck)
      );
      row(BALCONY[1] + 1.5, FWD_END[deck] - 10, 2.8, 0, 53 + k, (x) =>
        sideLight(x, Z(deck) + 1.45, s, 0, 1.4, 1.3, deck)
      );
    }
    // The pool deck's house: big windows on decks 16 and 17, either side
    // of the funnel's foot.
    for (const deck of ["16", "17"])
      row(top.fromX + 2, top.toX - 2, 3.2, 0.15, 55 + k, (x) => {
        if (Math.abs(x - funnelX) < 11) return;
        push([x, s * topHW, Z(deck) + 1.4], [0, s, 0], 2.6, 1.9, deck);
      });
  }
  // Her stern's terraces: windows across their after faces.
  for (const [deck, x0] of [
    ["2", stern + 1.2],
    ["3", stern + 1.2],
    ["4", stern + 1.2],
    ["5", stern + 2],
    ["6", stern + 2],
    ["7", stern + 3],
    ...ICON_BALCONY_DECKS.map((d) => [d, AFT_END[d]] as const),
  ] as const)
    panes.aftFace(x0, Z(deck), deck);
  // The flat front over the mooring deck (decks 4–6): windows across it.
  for (const deck of ["4", "5", "6"]) {
    const w = edge(BOW_X) - 1.5;
    for (let y = -w + 1.2; y <= w - 1.2; y += 2.6)
      push([BOW_X, y, Z(deck) + 1.5], [1, 0, 0], 1.8, 1.5, deck);
  }
  // The rounded front, deck by deck, and the bridge's wide band.
  frontLights(
    BOW_X,
    22,
    edge(BOW_X - 22) - 0.2,
    Z("7") + 1.45,
    11,
    [1.6, 1.3],
    "7"
  );
  for (const deck of ICON_BALCONY_DECKS.filter((d) => d !== "15"))
    frontLights(
      FWD_END[deck],
      ROUND_FWD,
      edge(FWD_END[deck] - ROUND_FWD) - 0.2,
      Z(deck) + 1.45,
      13,
      [1.6, 1.3],
      deck
    );
  frontLights(
    FWD_END["15"],
    ROUND_FWD,
    edge(FWD_END["15"] - ROUND_FWD) - 0.2,
    Z("15") + 1.6,
    20,
    [2.1, 1.8],
    "15"
  );
  // The AquaDome: its drum's windows and the dome's panes, lit from
  // inside (the scene's pane material), on its drop-shaped plan.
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
        "16"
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
        const up = Math.hypot(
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
          up * 0.5,
          "18"
        );
      }
    }
  }
  // Her emergency lights after the blackout (R7): the kit's sparse mask.
  emergencyMask(lights, 0.07, 7024);

  // -------------------------------------------------------------------------
  // Painted boxes: the balconies' glass and partitions, the bridge wings,
  // the radar mast, the pools, the water park's towers and frame.
  const boxes: BoxPart[] = [
    ...balconyFronts(frame, {
      decks: ICON_BALCONY_DECKS,
      span: BALCONY,
      depth: BALCONY_DEPTH,
      runs: BALCONY_RUNS,
      // A partition at each glass run's end (three cabins a run): one a
      // cabin is 1,280 boxes, too fine to see from the sea.
      pitch: (BALCONY[1] - BALCONY[0]) / BALCONY_RUNS,
      glass: GLASS_BALCONY,
      partition: WHITE,
    }),
    ...balconyFloors(frame, {
      decks: ICON_BALCONY_DECKS,
      span: BALCONY,
      depth: BALCONY_DEPTH,
      runs: BALCONY_RUNS,
      color: WHITE,
    }),
    // The bridge wings on deck 15, out to her full beam.
    ...bridgeWings(frame, {
      x: FWD_END["15"] - ROUND_FWD - 1,
      z: Z("15") + 1.4,
      inset: 3,
      length: 4.2,
      h: TIER,
      color: WHITE,
    }),
    ...radarMastBoxes(mastX, Z("18"), { white: WHITE, scanner: 0x2a2b2e }),
    // The pools on the pool deck's roof amidships, and two hot tubs.
    { c: [-30, 0, Z("18") + 0.06], size: [16, 9, 0.12], color: POOL },
    { c: [-6, 0, Z("18") + 0.06], size: [12, 8, 0.12], color: POOL },
    { c: [12, 9, Z("18") + 0.06], size: [4, 4, 0.12], color: POOL },
    { c: [12, -9, Z("18") + 0.06], size: [4, 4, 0.12], color: POOL },
  ];
  const radomes = [
    { p: [118, 6, Z("18") + 2.4] as V3, r: 2.0 },
    { p: [118, -6, Z("18") + 2.4] as V3, r: 2.0 },
  ];

  // -------------------------------------------------------------------------
  // The water park aft on deck 16 (Category 6, Thrill Island): six slide
  // tubes coiling down from white towers, turned every which way so they
  // tangle, and the tall open frame with Crown's Edge's arm out over her
  // starboard side.
  const parkZ = park.baseZ ?? Z("16");
  const SLIDES: { c: [number, number]; turn: number; color: number }[] = [
    { c: [-167, 12], turn: 0, color: ICON_SLIDE_COLORS.orange },
    { c: [-167, -2], turn: Math.PI * 0.5, color: ICON_SLIDE_COLORS.yellow },
    { c: [-158, 8], turn: Math.PI, color: ICON_SLIDE_COLORS.blue },
    { c: [-157, -9], turn: -Math.PI * 0.5, color: ICON_SLIDE_COLORS.purple },
    { c: [-146, 12], turn: Math.PI * 0.75, color: TEAL },
    { c: [-168, -14], turn: Math.PI * 0.25, color: PINK },
  ];
  const slides: NonNullable<ShipRecipe["slides"]> = SLIDES.map(
    ({ c, turn, color }) => {
      const ct = Math.cos(turn);
      const st = Math.sin(turn);
      const points = waterSlide(c, parkZ).map((p): V3 => {
        const dx = p[0] - c[0];
        const dy = p[1] - c[1];
        return [c[0] + dx * ct - dy * st, c[1] + dx * st + dy * ct, p[2]];
      });
      return { points, r: 0.7, color };
    }
  );
  // Two long tubes from Thrill Island's frame, swooping round the park
  // and down to the deck (the tangle).
  const swoop = (p: V3[], color: number) => {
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
    return { points, r: 0.7, color };
  };
  slides.push(
    swoop(
      [
        [-141, -8, 66.4],
        [-140, 10, 66],
        [-162, 21, 63],
        [-175, 14, parkZ + 0.6],
      ],
      ICON_SLIDE_COLORS.yellow
    ),
    swoop(
      [
        [-147, -20, 66],
        [-161, -22, 65],
        [-177, -12, 62],
        [-171, 4, parkZ + 0.6],
      ],
      ICON_SLIDE_COLORS.blue
    )
  );
  for (const { c } of SLIDES)
    boxes.push({
      c: [c[0], c[1], parkZ + 4.3],
      size: [2.2, 2.2, 8.6],
      color: FRAME,
    });
  // Thrill Island's open frame: six legs, two decks, and Crown's Edge.
  const fx: [number, number] = [-147, -139];
  const fy: [number, number] = [-20, -8];
  const frameTop = Z("19") + 1.6;
  const legH = frameTop - parkZ;
  for (const x of fx)
    for (const y of [fy[0], (fy[0] + fy[1]) / 2, fy[1]])
      boxes.push({
        c: [x, y, parkZ + legH / 2],
        size: [0.5, 0.5, legH],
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
  const reach = spec.beam / 2 + 0.4;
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
  // deck's roof, the mooring deck at the bow.
  // A post every 3.2 m (the kit's 1.6 on her 365 m is 1,160 posts, each
  // drawn twice on a calm night's mirror; too fine to see apart).
  const { rails, edgeRun, acrossRun } = railKit(3.2);
  edgeRun(RECESS[0] + 0.3, RECESS[1] - 0.3, Z("5"), (x) => edge(x) - 0.1);
  edgeRun(-175.5, BALCONY[1], Z("16"), (x) => edge(x) - 0.1);
  edgeRun(top.fromX + 0.2, top.toX - 0.2, Z("18"), () => topHW - 0.1);
  acrossRun(top.fromX + 0.2, Z("18"), topHW - 0.1);
  acrossRun(top.toX - 0.2, Z("18"), topHW - 0.1);
  edgeRun(BOW_X + 1, stem - 3, Z("4"), (x) => Math.max(0.3, edge(x) - 0.1));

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

  // "ICON OF THE SEAS" on both bows and across her stern: her name only.
  const names = nameBoards({
    bow: { x: BOW_NAME_X, z: 15.9, width: 20, height: 4.4 },
    stern: { x: stern, z: 15.6, width: 22, height: 4.4, rows: 3 },
  });

  const jack: V3 = [stem - 2.5, 0, Z("4")];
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
