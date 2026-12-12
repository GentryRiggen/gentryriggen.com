import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { gravityDavits } from "./gravityDavits";
import { createHullSurface } from "./hullSurface";
import {
  hash01,
  normalize,
  type Block,
  type BoatRecipe,
  type BoxPart,
  type FunnelRecipe,
  type Hatch,
  type House,
  type LightSpot,
  type MastRecipe,
  type NameBoard,
  type Placement,
  type Propeller,
  type RailRun,
  type RigPart,
  type ShipLayout,
  type ShipPaint,
  type ShipRecipe,
  type V3,
  type Wire,
} from "./titanicRecipe";

/**
 * MS Stockholm's details in July 1956 (the Doria spec's R8, R13): the
 * Swedish American Line's motor liner of 1948. All white: her hull with its
 * sharply raked, ice-strengthened bow and cruiser stern; the long Promenade
 * Deck tier flush with her side; the short Boat Deck house amidships with
 * the bridge at its front, her boats along it, the tall mast and one squat
 * yellow funnel (the line's crowns on a blue disc are a logo: left off);
 * cargo hatches with goalposts, a mast and derricks fore and aft (yellow);
 * twin screws. Pure data and placement maths, like `doriaRecipe.ts`.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel at
 * midships. Her decks (`spec.decks`): Boat, Promenade, Upper (the top of
 * the hull), Main, Lower, Tank top.
 *
 * Her bow (the crash): everything forward of `STOCKHOLM_CRUSH_FROM` m
 * abaft her stem is the part the ram model crushes (12.94 m in the Doria's
 * story). The hull there is drawn in columns a third of the usual step
 * (`columnStations`: the last 16 m), and no box, hatch or house spans the
 * line, so the scene squashes it in a vertex shader (`rammerCrush.ts`).
 *
 * Her low-detail build (the low tier, when she is the rammer drawn as her
 * full model): small fittings carry `lod` (winches, the wings' struts,
 * frames, deck chairs), and the low quality drops vents, rails and wires.
 *
 * The tiers, masts, hatches and boats are placed from her photographs
 * (README, "The Stockholm"), not her data's boxes, where they differ: her
 * Boat Deck house is shorter than the sim's box (see the README).
 */

const TO_RAD = Math.PI / 180;
/** Paint (sRGB). Her hull white, a shade apart from the tiers' white. */
export const STOCKHOLM_WHITE = 0xeeeeea;
const WHITE = 0xe8e4d8;
const ROOF = 0xb4b2aa;
/** The Swedish American Line's light yellow: her funnel, masts, posts. */
export const STOCKHOLM_YELLOW = 0xf0cf5a;
const MAST = 0xd8c25e;
const RED_BOTTOM = 0x7a2e24;
/** Her name's letters: dark blue (her photographs). */
const NAVY = 0x1f3a6e;
const FOREDECK = 0x6a6c66;
const TARP = 0x7a5a3a;
const WINCH = 0x3a3c3e;
const SCANNER = 0x2a2b2e;

/** How far abaft her stem the crash crushes her bow (the ram model's). */
export const STOCKHOLM_CRUSH_FROM = 12.94;

/**
 * Her boats (ours, her photographs): four a side along the Boat Deck house
 * and two a side on the Promenade Deck aft, 24 by 8 ft, in gravity davits.
 * `index` from forward to aft, starboard first; labels odd to starboard.
 */
export const STOCKHOLM_BOAT_COUNT = 12;
const BOAT = { length: 7.3, beam: 2.45, depth: 1.05 };

/** Her Boat Deck house (ours, her photographs): ends and inset. */
const HOUSE = { x0: -24, x1: 18, inset: 1.8 } as const;
/** The Promenade tier's rounded after end, the Boat house's ends (m). */
const ROUND = { promAft: 5, houseFwd: 3, houseAft: 2 } as const;
/** Her funnel: oval, squat (ours, her photographs: about 6.5 m high). */
const FUNNEL = { semiA: 4.4, semiB: 3.0, height: 6.5 } as const;
/** The bulwark round her bow (ours). */
const BULWARK_H = 1.2;

export function stockholmRecipe(spec: ShipSpec): ShipRecipe {
  const hull = createHullSurface(spec);
  const deckByName = new Map(spec.decks.map((d, i) => [d.name, i]));
  const deckIndex = (name: string): number => {
    const i = deckByName.get(name);
    if (i === undefined) throw new Error(`no deck ${name}`);
    return i;
  };
  const deckZ = (name: string, x: number): number =>
    spec.decks[deckIndex(name)].z + (spec.sheerZ(x) - spec.depth);
  const edge = (x: number): number => hull.topHalfBreadth(x);
  const Up = (x: number) => deckZ("Upper", x);
  const Pr = (x: number) => deckZ("Promenade", x);
  const Bt = (x: number) => deckZ("Boat", x);
  const Mn = (x: number) => deckZ("Main", x);
  const hU = Pr(0) - Up(0);
  const hB = Bt(0) - Pr(0);
  const sides: (1 | -1)[] = [1, -1];

  // Her data's Promenade Deck box: the long tier's ends.
  const [promBox] = spec.superstructure;
  const stem = hull.xMax;
  const stern = hull.xMin;
  const P0 = promBox.fromX;
  const P1 = promBox.toX;
  const H0 = HOUSE.x0;
  const H1 = HOUSE.x1;
  const crushX = stem - STOCKHOLM_CRUSH_FROM;
  const funnelX = spec.funnels[0].x;

  function rounded(
    x: number,
    x0: number,
    x1: number,
    w: number,
    rf: number,
    ra: number
  ) {
    if (ra > 0 && x < x0 + ra) {
      const t = Math.min(1, (x0 + ra - x) / ra);
      return w * Math.sqrt(Math.max(0, 1 - t * t));
    }
    if (rf > 0 && x > x1 - rf) {
      const t = Math.min(1, (x - (x1 - rf)) / rf);
      return w * Math.sqrt(Math.max(0, 1 - t * t));
    }
    return w;
  }
  const promHalf = (x: number) => rounded(x, P0, P1, edge(x), 0, ROUND.promAft);
  const houseHalf = (x: number) =>
    rounded(
      x,
      H0,
      H1,
      Math.max(0, edge(x) - HOUSE.inset),
      ROUND.houseFwd,
      ROUND.houseAft
    );

  /** The wheelhouse on the house's forward end, the mast abaft it. */
  const WH1 = H1 - ROUND.houseFwd + 0.4;
  const WH0 = WH1 - 5.5;
  const WH_HW = 5.2;
  const mainX = funnelX + FUNNEL.semiA + 6.5;
  /** Her goalposts and the foremast (ours, her photographs). */
  const foreX = P1 - 5;
  const goalFwdX = H1 + 8;
  const goalAft1 = H0 - 6;
  const goalAft2 = H0 - 17;
  const anchorX = stem - 6;
  const nameX = crushX - 8;

  const paint: ShipPaint = {
    funnel: STOCKHOLM_YELLOW,
    funnelTop: STOCKHOLM_YELLOW,
    sheerLine: null,
    name: "STOCKHOLM",
    mast: MAST,
    ventLining: 0x2a2a2c,
    // Registered at Gothenburg [WP-St].
    port: "GÖTEBORG",
    letters: { bow: NAVY, stern: NAVY, font: "sans" },
    hull: { topsides: STOCKHOLM_WHITE, bottom: RED_BOTTOM, relief: 0.45 },
  };

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: P1,
    poopTo: P0,
    bridgeDeckFrom: P0,
    bridgeDeckTo: P1,
    boatDeckFrom: H0,
    boatDeckTo: H1,
    promenadeEnclosedFrom: H0,
    aHouseInset: HOUSE.inset,
    loadWaterline: spec.draught,
    bootTop: 0,
  };

  // -------------------------------------------------------------------------
  // Tiers: the foredeck inside the bow's bulwark, the aft deck, the long
  // Promenade tier flush with her side (rounded aft), the Boat Deck house
  // set in over it.
  const blocks: Block[] = [
    {
      id: "foredeck",
      x0: P1 - 0.5,
      x1: stem - 0.02,
      deck: "Upper",
      h: 0.02,
      wall: "white",
      roof: "paint",
      roofColor: FOREDECK,
      ends: false,
    },
    {
      id: "fore-bulwark",
      x0: P1 - 0.5,
      x1: stem - 0.02,
      deck: "Upper",
      h: BULWARK_H,
      strip: 0.22,
      wall: "white",
      roof: "paint",
      roofColor: WHITE,
      ends: false,
    },
    {
      id: "aft-deck",
      x0: stern,
      x1: P0 + 2,
      deck: "Upper",
      h: 0.02,
      wall: "white",
      roof: "pine",
      ends: false,
    },
    {
      id: "aft-bulwark",
      x0: stern,
      x1: P0 + 2,
      deck: "Upper",
      h: 1.05,
      strip: 0.2,
      wall: "white",
      roof: "paint",
      roofColor: WHITE,
      ends: false,
    },
    {
      id: "prom-tier",
      x0: P0,
      x1: P1,
      deck: "Upper",
      h: hU,
      wall: "white",
      roof: "pine",
      roundAft: ROUND.promAft,
    },
    {
      id: "boat-house",
      x0: H0,
      x1: H1,
      deck: "Promenade",
      h: hB,
      inset: HOUSE.inset,
      wall: "white",
      roof: "pine",
      roundFwd: ROUND.houseFwd,
      roundAft: ROUND.houseAft,
    },
  ];

  const house = (
    id: string,
    x0: number,
    x1: number,
    hw: number,
    h: number,
    base: (x: number) => number
  ): House => ({
    id,
    x0,
    x1,
    y0: -hw,
    y1: hw,
    z0: base(x0),
    z1: base(x1),
    h,
    roof: "flat",
  });
  const houses: House[] = [
    house("wheelhouse", WH0, WH1, WH_HW, 2.5, Bt),
    house(
      "funnel-casing",
      funnelX - FUNNEL.semiA - 0.8,
      funnelX + FUNNEL.semiA + 0.6,
      FUNNEL.semiB + 0.8,
      0.8,
      Bt
    ),
    // Small deckhouses on the Promenade Deck fore and aft (ours).
    house("fwd-deckhouse", H1 + 1.5, goalFwdX - 2.2, 3.2, 2.3, Pr),
    house("aft-deckhouse", goalAft1 + 1.8, H0 - 1.5, 3.2, 2.3, Pr),
  ];

  // -------------------------------------------------------------------------
  // The funnel: squat, oval, light yellow all over, a little rake.
  const fs = spec.funnels[0];
  const funnels: FunnelRecipe[] = [
    {
      index: 0,
      x: fs.x,
      baseZ: fs.baseZ,
      topZ: fs.baseZ + FUNNEL.height,
      dummy: fs.dummy,
      semiA: FUNNEL.semiA,
      semiB: FUNNEL.semiB,
      rake: 4 * TO_RAD,
      taper: 0.94,
      blackTop: 0.35,
      bands: [],
      pipes: [{ y: 0, r: 0.18 }],
      hasWhistle: true,
    },
  ];

  // -------------------------------------------------------------------------
  // Masts: the foremast at the Promenade tier's front (with its derricks),
  // the tall mast on the house forward of the funnel (her radar on it).
  const masts: MastRecipe[] = [
    {
      id: "fore",
      x: foreX,
      baseZ: Pr(foreX),
      topZ: Pr(foreX) + 14,
      r0: 0.36,
      r1: 0.12,
      rake: 3 * TO_RAD,
    },
    {
      id: "main",
      x: mainX,
      baseZ: Bt(mainX),
      topZ: Bt(mainX) + 17,
      r0: 0.42,
      r1: 0.12,
      rake: 3 * TO_RAD,
    },
  ];
  const mastAt = (m: MastRecipe, z: number): V3 => [
    m.x - Math.tan(m.rake) * (z - m.baseZ),
    0,
    z,
  ];
  const [fore, main] = masts;

  // -------------------------------------------------------------------------
  // Goalposts and derricks (fixed rig parts in her mast paint): a pair of
  // posts joined at the top, a derrick from each post's heel toward the
  // hatch it works.
  const rig: RigPart[] = [];
  const derrickWires: Wire[] = [];
  function derricks(
    spars: RigPart["spars"],
    heelX: number,
    y: number,
    z0: number,
    dir: 1 | -1,
    len: number,
    pitchDeg: number,
    lift: V3
  ): void {
    const p = pitchDeg * TO_RAD;
    const heel: V3 = [heelX, y, z0 + 1.4];
    const head: V3 = [
      heel[0] + dir * len * Math.cos(p),
      y * 0.6,
      heel[2] + len * Math.sin(p),
    ];
    spars.push({ a: heel, b: head, r0: 0.16, r1: 0.1, paint: "mast" });
    derrickWires.push({ a: lift, b: head, kind: "rig" });
  }
  function goalpost(id: string, x: number, dir: 1 | -1, h = 8.5): void {
    const z0 = Pr(x);
    const spars: RigPart["spars"] = [];
    const boxes: NonNullable<RigPart["boxes"]> = [];
    const Y = 3.4;
    for (const s of sides) {
      spars.push({
        a: [x, s * Y, z0],
        b: [x, s * Y, z0 + h],
        r0: 0.3,
        r1: 0.24,
        paint: "mast",
      });
      derricks(spars, x + dir * 0.4, s * Y, z0, dir, 8, 32, [
        x,
        s * Y,
        z0 + h - 0.3,
      ]);
      boxes.push({
        c: [x - dir * 1.4, s * (Y - 0.4), z0 + 0.45],
        size: [1.0, 1.1, 0.9],
        paint: WINCH,
        lod: 1,
      });
    }
    boxes.push({
      c: [x, 0, z0 + h - 0.2],
      size: [0.4, 2 * Y + 0.6, 0.4],
      paint: "mast",
    });
    rig.push({ id, pivot: [x, 0, z0], spars, boxes, fixed: true });
  }
  goalpost("goalpost-fwd", goalFwdX, 1);
  goalpost("goalpost-aft-1", goalAft1, -1);
  goalpost("goalpost-aft-2", goalAft2, 1);
  {
    // The foremast's derricks: forward over the foredeck's hatch.
    const spars: RigPart["spars"] = [];
    for (const s of sides)
      derricks(
        spars,
        foreX + 0.4,
        s * 0.6,
        Pr(foreX),
        1,
        9,
        30,
        mastAt(fore, fore.baseZ + 10)
      );
    rig.push({
      id: "fore-derricks",
      pivot: [foreX, 0, Pr(foreX)],
      spars,
      fixed: true,
    });
  }

  // -------------------------------------------------------------------------
  // Boats: four a side along the house, two a side on the Promenade Deck
  // aft, in gravity davits.
  const boats: BoatRecipe[] = [];
  const boatAt = (
    xs: readonly number[],
    deck: (x: number) => number,
    half: (x: number) => number,
    first: number
  ) => {
    xs.forEach((x, k) => {
      for (const side of ["starboard", "port"] as const) {
        const s = side === "port" ? 1 : -1;
        const e = Math.min(
          half(x - BOAT.length / 2),
          half(x),
          half(x + BOAT.length / 2)
        );
        boats.push({
          index: boats.length,
          label: String(2 * (first + k) + (side === "starboard" ? 1 : 2)),
          kind: "lifeboat",
          side,
          x,
          y: s * (e - BOAT.beam / 2 - 0.2),
          z: deck(x) + 0.7,
          ...BOAT,
          hasDavits: true,
          edgeY: s * (e - 0.15),
          deckZ: deck(x),
        });
      }
    });
  };
  const step = BOAT.length + 1.1;
  const houseBoatAft = H0 + ROUND.houseAft + 0.6 + BOAT.length / 2;
  boatAt(
    [3, 2, 1, 0].map((k) => houseBoatAft + k * step),
    Bt,
    houseHalf,
    0
  );
  const aftBoatFwd = goalAft2 - 2.2 - BOAT.length / 2;
  boatAt([aftBoatFwd, aftBoatFwd - step], Pr, promHalf, 4);
  rig.push(gravityDavits(boats, WHITE));

  // -------------------------------------------------------------------------
  // Lights.
  const lights: LightSpot[] = [];
  let serial = 0;
  const seed = () => hash01(serial++, 1948);
  const dBoat = deckIndex("Boat");
  const dProm = deckIndex("Promenade");
  const dUpper = deckIndex("Upper");
  const dMain = deckIndex("Main");

  function hullPort(x: number, z: number, s: 1 | -1, deck: number): void {
    const hb = hull.halfBreadth(x, z);
    if (hb < 1.2) return;
    const d = 0.25;
    const hx =
      (hull.halfBreadth(x + d, z) - hull.halfBreadth(x - d, z)) / (2 * d);
    const hz =
      (hull.halfBreadth(x, z + d) - hull.halfBreadth(x, z - d)) / (2 * d);
    const n = normalize([-hx, s, -hz]);
    lights.push({
      kind: "porthole",
      p: [x + n[0] * 0.03, s * hb + n[1] * 0.03, z + n[2] * 0.03],
      n,
      w: 0.38,
      h: 0.38,
      deck,
      seed: seed(),
    });
  }
  function tierLight(
    kind: LightSpot["kind"],
    x: number,
    z: number,
    s: 1 | -1,
    half: (x: number) => number,
    w: number,
    h: number,
    deck: number
  ): void {
    const e = half(x);
    if (e < 1.5) return;
    const d = 0.4;
    const slope = (half(x + d) - half(x - d)) / (2 * d);
    const n = normalize([-slope, s, 0]);
    lights.push({
      kind,
      p: [x + n[0] * 0.03, s * e + n[1] * 0.03, z],
      n,
      w,
      h,
      deck,
      seed: seed(),
    });
  }
  function wallLight(p: V3, n: V3, w: number, h: number, deck: number) {
    lights.push({
      kind: "window",
      p: [p[0] + n[0] * 0.03, p[1] + n[1] * 0.03, p[2] + n[2] * 0.03],
      n,
      w,
      h,
      deck,
      seed: seed(),
    });
  }
  function row(
    x0: number,
    x1: number,
    stepM: number,
    gap: number,
    rowId: number,
    at: (x: number) => void
  ): void {
    const n = Math.floor((x1 - x0) / stepM);
    for (let i = 0; i <= n; i += 1) {
      if (hash01(i, rowId) < gap) continue;
      at(x0 + i * stepM);
    }
  }
  for (const s of sides) {
    const k = s > 0 ? 0 : 1;
    // Her hull's portholes: two rows, clear of her name and the anchors.
    for (const [z, rowId] of [
      [(x: number) => Mn(x) + 1.2, 1],
      [(x: number) => Mn(x) - 1.2, 3],
    ] as const)
      row(stern + 6, stem - 4, 1.8, 0.12, rowId + k, (x) => {
        if (Math.abs(x - anchorX) < 2.6) return;
        if (Math.abs(x - nameX) < 6.5 && rowId === 1) return;
        hullPort(x, z(x), s, dMain);
      });
    // The Promenade tier: windows end to end (portholes at its ends).
    row(P0 + ROUND.promAft + 1, P1 - 1.5, 1.9, 0.1, 20 + k, (x) =>
      tierLight("window", x, Up(x) + 1.45, s, promHalf, 0.8, 0.75, dUpper)
    );
    // The house: windows.
    row(
      H0 + ROUND.houseAft + 0.8,
      H1 - ROUND.houseFwd - 0.8,
      2.1,
      0.1,
      30 + k,
      (x) => tierLight("window", x, Pr(x) + 1.4, s, houseHalf, 0.9, 0.8, dProm)
    );
    // The bow: portholes along the forecastle's plating.
    row(P1 + 1.5, stem - 7, 1.9, 0.15, 40 + k, (x) => {
      if (Math.abs(x - nameX) < 6.5) return;
      hullPort(x, Up(x) - 1.0, s, dUpper);
    });
  }
  // The wheelhouse's front and the Promenade tier's front.
  for (let y = -WH_HW + 0.7; y <= WH_HW - 0.69; y += 1.05)
    wallLight([WH1, y, Bt(WH1) + 1.6], [1, 0, 0], 0.8, 0.8, dBoat);
  for (let y = -edge(P1) + 1.4; y <= edge(P1) - 1.39; y += 1.6)
    wallLight([P1, y, Up(P1) + 1.45], [1, 0, 0], 0.7, 0.7, dUpper);

  // -------------------------------------------------------------------------
  // Fittings.
  const vents: Placement[] = [];
  const drums: Placement[] = [];
  for (const s of sides) {
    vents.push({
      p: [P1 + 2.5, s * 4, Up(P1 + 2.5)],
      yaw: s * 0.75 * Math.PI,
      scale: 0.8,
    });
    drums.push({
      p: [funnelX - FUNNEL.semiA - 2, s * 4.2, Bt(funnelX - FUNNEL.semiA - 2)],
      yaw: 0,
      scale: 0.8,
    });
  }
  const benches: Placement[] = [];
  for (const s of sides)
    for (const x of [P0 + 8, P0 + 12, H0 - 3])
      benches.push({
        p: [x, s * (promHalf(x) - 1.3), Pr(x)],
        yaw: s > 0 ? Math.PI : 0,
        scale: 1,
      });
  const bollards: Placement[] = [];
  for (const s of sides) {
    for (const x of [crushX - 2, P1 + 2])
      bollards.push({ p: [x, s * (edge(x) - 0.8), Up(x)], yaw: 0, scale: 1 });
    for (const x of [stern + 3, stern + 7])
      bollards.push({ p: [x, s * (edge(x) - 0.8), Up(x)], yaw: 0, scale: 1 });
  }
  const capstans: Placement[] = [];
  for (const s of sides) {
    capstans.push({
      p: [crushX - 4.5, s * 1.4, Up(crushX - 4.5)],
      yaw: 0,
      scale: 1.1,
    });
    capstans.push({
      p: [stern + 4.5, s * 1.6, Up(stern + 4.5)],
      yaw: 0,
      scale: 0.85,
    });
  }
  // Hatches with brown tarpaulins (her photographs): on the foredeck abaft
  // the crushed part, between the forward goalpost and the foremast, and
  // between the after goalposts.
  const hatch = (
    x0: number,
    x1: number,
    hw: number,
    z: (x: number) => number
  ): Hatch => ({
    x0,
    x1,
    hw,
    z: z((x0 + x1) / 2),
    h: 0.85,
    color: TARP,
  });
  const hatches: Hatch[] = [
    hatch(P1 + 3, crushX - 6.5, 2.6, Up),
    hatch(goalFwdX + 2, foreX - 2, 2.8, Pr),
    hatch(goalAft2 + 2, goalAft1 - 2, 2.6, Pr),
  ];

  // -------------------------------------------------------------------------
  // Painted boxes: the bridge wings, the radar, the house's sun screens.
  const boxes: BoxPart[] = [];
  {
    const x = WH1 - 1.0;
    const z = Bt(x);
    const e = edge(x) + 0.2;
    boxes.push({ c: [x, 0, z + 0.12], size: [1.8, 2 * e, 0.24], color: WHITE });
    for (const s of sides) {
      boxes.push({
        c: [x + 0.8, s * (WH_HW + (e - WH_HW) / 2), z + 0.6],
        size: [0.15, e - WH_HW, 1.0],
        color: WHITE,
      });
      boxes.push({
        c: [x, s * (e - 0.8), z + 1.2],
        size: [1.6, 1.6, 2.0],
        color: WHITE,
      });
      boxes.push({
        c: [x, s * (e - 0.8), z + 2.25],
        size: [1.8, 1.8, 0.12],
        color: ROOF,
      });
      boxes.push({
        c: [x, s * (e - 0.5), (Pr(x) + z) / 2],
        size: [0.2, 0.2, z - Pr(x)],
        color: WHITE,
        lod: 1,
      });
    }
  }
  {
    const z = main.baseZ + 7;
    const [mx] = mastAt(main, z);
    boxes.push({ c: [mx, 0, z], size: [1.6, 2.2, 0.16], color: WHITE });
    boxes.push({
      c: [mx + 0.2, 0, z + 0.5],
      size: [0.35, 3.0, 0.4],
      color: SCANNER,
    });
  }

  // -------------------------------------------------------------------------
  // Rails along her open decks.
  const rails: RailRun[] = [];
  function run(
    x0: number,
    x1: number,
    z: (x: number) => number,
    half: (x: number) => number
  ): void {
    for (const s of sides) {
      const pts: V3[] = [];
      const n = Math.max(2, Math.ceil((x1 - x0) / 1.4));
      for (let i = 0; i <= n; i += 1) {
        const x = x0 + ((x1 - x0) * i) / n;
        pts.push([x, s * Math.max(0, half(x) - 0.1), z(x)]);
      }
      rails.push({ points: pts });
    }
  }
  run(P0 + 0.3, H0, Pr, promHalf);
  run(H1, P1 - 0.3, Pr, promHalf);
  run(H0 + 0.3, H1 - 0.3, Bt, houseHalf);

  // -------------------------------------------------------------------------
  // Rigging: the forestay, the mast's stays and shrouds, the derricks'
  // topping lifts.
  const wires: Wire[] = [...derrickWires];
  const top = (m: MastRecipe, below = 0.6) => mastAt(m, m.topZ - below);
  wires.push({
    a: top(fore, 1),
    b: [crushX - 1, 0, Up(crushX - 1) + BULWARK_H],
    kind: "rig",
  });
  wires.push({ a: top(main, 1.5), b: top(fore, 1.5), kind: "rig" });
  for (const s of sides) {
    wires.push({
      a: mastAt(main, main.baseZ + 12),
      b: [main.x - 2.5, s * (houseHalf(main.x - 2.5) - 0.3), Bt(main.x) + 0.2],
      kind: "rig",
    });
    wires.push({
      a: mastAt(fore, fore.baseZ + 10),
      b: [fore.x - 1.5, s * (promHalf(fore.x) - 0.4), Pr(fore.x) + 0.2],
      kind: "rig",
    });
  }
  const funnelGuys: Wire[][] = funnels.map(() => []);

  // -------------------------------------------------------------------------
  // Under water: twin screws on short shafts, one rudder (ours).
  const AP = -spec.lbp / 2;
  const hubX = AP + 5;
  const hubZ = 3;
  const propR = 2.1;
  const hubY = Math.max(3.2, hull.halfBreadth(hubX, hubZ) + propR + 0.3);
  const propellers: Propeller[] = [
    { hub: [hubX, hubY, hubZ], radius: propR, blades: 4, phase: 0.2 },
    { hub: [hubX, -hubY, hubZ], radius: propR, blades: 4, phase: 0.9 },
  ];
  function bossing(y: number, z: number, toX: number, r0: number, r1: number) {
    const inside = (x: number) =>
      [0, 0.7, -0.7].every(
        (k) =>
          hull.halfBreadth(x, z + k * r0) >=
          Math.abs(y) + r0 * Math.sqrt(1 - k * k) + 0.2
      );
    let x = toX;
    while (!inside(x) && x < 0) x += 0.5;
    return { from: [x, y, z] as V3, to: [toX, y, z] as V3, r0, r1 };
  }
  const bossings = [1, -1].map((s) =>
    bossing(s * hubY, hubZ, hubX + 0.5, 0.75, 0.45)
  );
  const lead = AP - 0.3;
  const chord = 3.6;
  const trail = lead - chord;
  const corner = (
    cx: number,
    cz: number,
    r: number,
    a0: number,
    a1: number
  ): [number, number][] =>
    [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const a = a0 + (a1 - a0) * t;
      return [cx + r * Math.cos(a), cz + r * Math.sin(a)];
    });
  const rudder: ShipRecipe["rudder"] = {
    outline: [
      [lead, 0.9],
      ...corner(trail + 0.9, 1.8, 0.9, -Math.PI / 2, -Math.PI),
      ...corner(trail + 1.1, 6.2, 1.1, Math.PI, Math.PI / 2),
      [lead, 7.3],
    ],
    thickness: 0.5,
    taper: { lead: 0.5, trail: 0.14 },
    centre: [lead - chord / 2, 0, 4.2],
    stock: { x: lead, z0: 0.7, z1: 9, r: 0.28 },
  };

  const anchors = (["port", "starboard"] as const).map((side) => {
    const s = side === "port" ? 1 : -1;
    const z = spec.sheerZ(anchorX) - 1.4;
    return {
      p: [anchorX, s * hull.halfBreadth(anchorX, z), z] as V3,
      side,
      stockless: { size: 2.6 },
    };
  });

  // Her name on both bows, clear of the crushed part, and on the counter
  // over her port.
  const names: NameBoard[] = [
    ...(["port", "starboard"] as const).map((side) => ({
      where: "bow" as const,
      x: nameX,
      z: Up(nameX) - 1.6,
      side,
      width: 10,
      height: 1.3,
    })),
    {
      where: "stern",
      x: stern,
      z: spec.sheerZ(stern) - 1.5,
      side: "aft",
      width: 6.5,
      height: 1.3,
      rows: 4,
    },
  ];

  const jack: V3 = [stem - 0.6, 0, Up(stem - 0.6) + 0.02];
  const ensign: V3 = [stern + 0.8, 0, Up(stern + 0.8) + 0.02];
  const staffs = [
    { foot: jack, top: [jack[0] + 0.4, 0, jack[2] + 5] as V3 },
    { foot: ensign, top: [ensign[0] - 0.6, 0, ensign[2] + 6] as V3 },
  ];

  return {
    spec,
    hull,
    layout,
    deckIndex,
    deckZ,
    houses,
    domes: [],
    funnels,
    masts,
    boats,
    davits: [],
    lights,
    vents,
    benches,
    bollards,
    capstans,
    cranes: [],
    hatches,
    rails,
    wires,
    funnelGuys,
    propellers,
    rudder,
    bossings,
    anchors,
    names,
    paint,
    blocks,
    boxes,
    drums,
    rig,
    ledgeDecks: ["Upper", "Main", "Lower"],
    staffs,
  };
}
