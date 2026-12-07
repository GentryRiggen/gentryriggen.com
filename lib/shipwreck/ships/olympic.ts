import { HEADWAY_STOP_HALF_LIFE_S } from "../sim/constants";
import type { RammerSpec } from "../ram/types";
import { linerFun } from "./funPaints";
import { titanic } from "./titanic";
import type { Compartment, Livery, Opening, ShipSpec } from "./types";

/**
 * RMS Olympic on the afternoon of 20 September 1911: the HMS Hawke crash.
 *
 * The Titanic's older sister, on her fifth voyage, outbound down the
 * Solent from Southampton. She rounded the Bramble buoy at about 12:43 PM;
 * shortly before 1 PM, off Cowes near the Prince Consort Shoal buoy, the
 * cruiser HMS Hawke, running beside her to starboard, swung toward her and
 * her bow struck the Olympic's starboard side about 50 ft from the stern.
 * Two watertight compartments flooded, a propeller shaft was twisted, and
 * she "settled slightly by the stern". Nobody was hurt; she anchored in
 * Cowes Roads and was towed home to Southampton next morning. She is the
 * first ship in the game that survives: by physics (spec R6), not a rule.
 *
 * Sources (the spec, docs/superpowers/specs/2026-12-05-shipwreck-olympic-
 * design.md, has every figure): Wikipedia, "RMS Olympic" [WP-O];
 * "Olympic-class ocean liner" [WP-class]; "Olympic–Hawke collision"
 * [WP-H]; Wootton Bridge Historical, "Olympic" [WB]; the Titanic's data
 * (`titanic.ts`) for everything the sisters share.
 *
 * Rulings (the spec's R1–R6, R9, R12) and every number chosen here:
 *
 * - R1: the Titanic's copy. Stations, decks, sheer, compartments and
 *   bulkhead tops, superstructure boxes, funnels, mass and stability (her
 *   night condition, 9.83 m and 49,075 t: a loaded liner leaving port; no
 *   1911 loading figures exist) are the Titanic's, copied (never shared:
 *   every array here is a new one, as the Britannic's are).
 * - R2: her clock starts at 12:46 PM (the crash shortly before 1 PM, three
 *   minutes after the Bramble buoy [WB]).
 * - R3: 20 m of sea (the deep channel off Cowes).
 * - R4: her holes. Bulkhead P (814 ft from the forward perpendicular) is
 *   where "about 50 ft from her stern" lands, between the back peak
 *   (`aft-peak`) and the back shaft tunnel (`tunnel-2`): the two
 *   compartments that flooded. Two starboard openings beside it (the
 *   Hawke's bow struck 1 m aft of it): one 2.5 m aft, in the back peak,
 *   from 2 m under her waterline (9.83 m) to 0.8 m above it (the gash
 *   above and below the water), one 1.5 m forward, in the tunnel, 4.3 m
 *   to 1.3 m under it (the gash tapering below). Areas, calibrated:
 *   1.2 m² and 1.0 m² (2.2 m² in all, "two large holes"), so both spaces
 *   fill to the sea's level in a few minutes: 95% of their final water at
 *   3.3 and 4.8 minutes (halved: 6.7 and 9.5; doubled: 1.7 and 2.4).
 *   Then the flooding has nowhere to go: her D deck bulkhead tops stand
 *   about 7 m clear of the sea, and nothing else
 *   floods. That is 1,430 t of water, the back peak 19% full and the
 *   tunnel 34% (each up to its bulkhead tops: the rest is above the sea).
 *   The trim is those two spaces' volume, so it does not turn on the
 *   areas: aft draught less forward draught grows by 1.92 m (6 ft 4 in)
 *   at the chosen areas, and 1.92 m with both halved or doubled. That is
 *   "stern down several feet" [WB], but over the 0.6–1.5 m R4 aimed for:
 *   no plausible hole reaches it, as any hole fills the same two spaces
 *   to the sea (the copied compartments and their permeabilities, R1,
 *   set it). `olympic.test.ts` holds 0.6–2.1 m (up to 7 ft). Her list
 *   moves 0.14° (both spaces are full breadth): she keeps the Titanic's
 *   1.4° to port from her `tcg`. Pumps: the sim's default (the machinery
 *   spaces: neither flooded space is one).
 * - R5: her way. 16 knots at the hit [WB] (8.23 m/s), engines stopped
 *   after it: she coasts with the sim's engines-stopped half-life
 *   (`HEADWAY_STOP_HALF_LIFE_S`, 150 s), straight on, no turn.
 * - R6: shelter in Cowes Roads at 40 shown minutes, not the 25 R6 aimed
 *   for: she has settled by about 7 minutes, but the sim's steady test
 *   only starts at 30 minutes and needs 5 minutes still, so she logs
 *   `floating-steady` at 35 minutes; the shelter comes 5 minutes after,
 *   and the run ends `floated`. (Her two big holes trade water with the
 *   sea in small steps around her level, as a torpedo's do, so a
 *   collision ship's steady test counts the averaged inflow too: run.ts.)
 * - R9: nothing scripted (nobody left the ship): no rockets, boats or
 *   falling funnels. `scripted: []`. In another ship's story she lowers
 *   her 20 boats as the Titanic would (`crossoverBoats`: the Titanic's
 *   boat order, copied).
 * - R16: a What-if chip the real afternoon did not open gets `gash`: her
 *   real tunnel hole's band (z 5.5–8.5) and area (1.0 m²), starboard.
 * - R12: her rammer, HMS Hawke (`lib/shipwreck/ram/hawke.ts`): her bow at
 *   the holes (x 1 m aft of bulkhead P), on the starboard side, about 30°
 *   off her course (an assumption: no source gives the angle), at about
 *   17 knots (an assumption: enough to close from astern; not given), its
 *   approach shown in a 30 s run-in (`preRollS`).
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

const FT = 0.3048;
const KN = 1852 / 3600;

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

/** Bulkhead P, 814 ft from the forward perpendicular (the Titanic's). */
const BH_P = round((425 - 814) * FT, 0.01); // -118.57

// ---------------------------------------------------------------------------
// Her copy of the Titanic (R1).

const COMPARTMENTS: Compartment[] = titanic.compartments.map((c) => ({
  ...c,
}));

/** Her decks: the Titanic's heights (the same frames and decks). */
export const OLYMPIC_DECKS = titanic.decks.map((d) => ({ ...d }));

// ---------------------------------------------------------------------------
// The Hawke's damage (R4): two starboard holes by bulkhead P.

/** Where the Hawke's bow struck: 1 m aft of bulkhead P (ship-frame x). */
export const OLYMPIC_HIT_X = round(BH_P - 1, 0.01);
/** Her holes' areas (m²), calibrated (header, R4). */
export const OLYMPIC_PEAK_HOLE_M2 = 1.2;
export const OLYMPIC_TUNNEL_HOLE_M2 = 1.0;

const REAL_AFTERNOON: Opening[] = [
  {
    // The gash above and below the waterline, in the back peak.
    compartmentId: "aft-peak",
    areaM2: OLYMPIC_PEAK_HOLE_M2,
    zLow: 7.8,
    zHigh: 10.6,
    x: round(BH_P - 2.5, 0.01),
    side: "starboard",
  },
  {
    // Its lower part, tapering under the water, in the back shaft tunnel.
    compartmentId: "tunnel-2",
    areaM2: OLYMPIC_TUNNEL_HOLE_M2,
    zLow: 5.5,
    zHigh: 8.5,
    x: round(BH_P + 1.5, 0.01),
    side: "starboard",
  },
];

/** The Hawke's run-in before the hit (shown s, R11, R12). */
export const OLYMPIC_APPROACH_S = 30;
/** The hit is the first event: shown time 0. */
export const OLYMPIC_HIT_T = 0;

/** HMS Hawke as it struck her (R12). */
const RAMMER: RammerSpec = {
  kind: "hawke",
  hitX: OLYMPIC_HIT_X,
  side: "starboard",
  angleDeg: 30,
  speedKn: 17,
  approachS: OLYMPIC_APPROACH_S,
};

/** A What-if hole where the real afternoon opened none (R16): her real
 *  tunnel hole's height band and area, on her starboard side. */
const GASH: NonNullable<ShipSpec["gash"]> = {
  side: REAL_AFTERNOON[1].side,
  zLow: REAL_AFTERNOON[1].zLow,
  zHigh: REAL_AFTERNOON[1].zHigh,
  areaM2: REAL_AFTERNOON[1].areaM2,
};

/** Shelter in Cowes Roads (R6): 40 shown minutes after the hit (header). */
export const OLYMPIC_SHELTER_T = 40 * 60;

// ---------------------------------------------------------------------------
// Her paints.

/**
 * Her dazzle's four colours (sRGB) [WP-O]: brown, dark blue, light blue
 * and white, the shades picked by eye. The model paints them in bold
 * shapes (`components/shipwreck/model/dazzle.ts`, `olympicRecipe.ts`); the
 * paint button shows two of them (`Livery.swatches` holds two).
 */
export const OLYMPIC_DAZZLE_COLOURS = {
  brown: 0x6b4a32,
  darkBlue: 0x24324d,
  lightBlue: 0x8fadc4,
  white: 0xe6e6e0,
} as const;

/** Her funnels in each real paint (sRGB): White Star buff, black top. */
export const OLYMPIC_FUNNEL_PAINTS = {
  whiteStar: { funnel: 0xbb7f3a, top: 0x18191c },
  dazzle: {
    funnel: OLYMPIC_DAZZLE_COLOURS.lightBlue,
    top: OLYMPIC_DAZZLE_COLOURS.darkBlue,
  },
} as const;

/**
 * Her paints: her White Star colours of 1911 (the default, the Titanic's
 * look), her 1918 dazzle, then the fun ones (the Titanic's).
 */
export const OLYMPIC_LIVERIES: readonly Livery[] = [
  {
    id: "white-star-1911",
    label: "Her White Star colours, 1911",
    year: 1911,
    default: true,
    sources: [
      "Titanic Inquiry Project, Olympic and Titanic particulars: funnels buff, black top",
      "TRMA, White Star Buff: Weighing the Evidence",
      "Wikimedia Commons, RMS Olympic Sea Trials in 1911",
    ],
    swatches: [0x121315, 0xbb7f3a],
    funnelPaint: OLYMPIC_FUNNEL_PAINTS.whiteStar,
    look: {
      hull: 0x121315,
      funnel: OLYMPIC_FUNNEL_PAINTS.whiteStar.funnel,
      top: OLYMPIC_FUNNEL_PAINTS.whiteStar.top,
    },
  },
  {
    id: "dazzle-1918",
    label: "Her dazzle, 1918",
    year: 1918,
    sources: [
      "Wikipedia, RMS Olympic: dazzle camouflage from 1917, brown, dark blue, light blue and white",
    ],
    swatches: [OLYMPIC_DAZZLE_COLOURS.darkBlue, OLYMPIC_DAZZLE_COLOURS.brown],
    funnelPaint: OLYMPIC_FUNNEL_PAINTS.dazzle,
    look: {
      hull: OLYMPIC_DAZZLE_COLOURS.darkBlue,
      funnel: OLYMPIC_FUNNEL_PAINTS.dazzle.funnel,
      top: OLYMPIC_FUNNEL_PAINTS.dazzle.top,
      dazzle: true,
    },
  },
  // Just for fun, as the Titanic's: White Star buff is hers.
  ...linerFun(["fun-white-star"], "white-star-1911"),
];

export const olympic: ShipSpec = {
  id: "olympic",
  name: "Olympic",
  year: 1911,
  lbp: titanic.lbp,
  loa: titanic.loa,
  beam: titanic.beam,
  depth: titanic.depth,
  draught: titanic.draught,
  displacementT: titanic.displacementT,
  // Her service speed, 21 knots (ram mode): the Titanic's (the same
  // engines and lines; Wikipedia, "RMS Olympic" and "Titanic", infobox).
  serviceSpeedKn: titanic.serviceSpeedKn,
  kg: titanic.kg,
  lcg: titanic.lcg,
  tcg: titanic.tcg,
  stations: titanic.stations.map((s) => ({
    x: s.x,
    offsets: s.offsets.map(([z, hb]) => [z, hb] as const),
  })),
  sheerZ: titanic.sheerZ,
  superstructure: titanic.superstructure.map((s) => ({ ...s })),
  compartments: COMPARTMENTS,
  realNight: REAL_AFTERNOON,
  girder: { ...titanic.girder },
  scripted: [],
  // Her boats in other ships' stories: the Titanic's order (R9).
  crossoverBoats: titanic.scripted
    .filter((e) => e.kind === "boat-lowered")
    .map((e) => ({ ...e })),
  funnels: titanic.funnels.map((f) => ({ ...f })),
  decks: OLYMPIC_DECKS,
  liveries: OLYMPIC_LIVERIES,
  funnelPaint: OLYMPIC_FUNNEL_PAINTS.whiteStar,
  seaDepthM: 20,
  clockStartS: 12 * 3600 + 46 * 60, // 12:46 PM, the Hawke's hit
  cause: "collision",
  preRollS: OLYMPIC_APPROACH_S,
  headway: {
    startMs: round(16 * KN, 0.01),
    halfLifeS: HEADWAY_STOP_HALF_LIFE_S,
  },
  shelter: { t: OLYMPIC_SHELTER_T, name: "Cowes Roads" },
  rammer: RAMMER,
  gash: GASH,
};
