import { stormComponents } from "../sim/waves";
import { linerFun } from "./funPaints";
import type {
  Compartment,
  HullStation,
  Livery,
  ShipSpec,
  StormSpec,
} from "./types";

/**
 * RMS Queen Mary (Cunard, 1936) and the giant wave of December 1942: a
 * troopship crossing to Scotland in a winter gale with about 10,400 US
 * soldiers and 950 crew aboard (11,339 in all), some 700 miles from
 * Scotland she was struck broadside by a wave reported as 92 ft (28 m)
 * high, "listed briefly about 52 degrees before slowly righting herself"
 * [WP-RW], and sailed on. She never sank: today she is a hotel, museum and
 * convention space at Long Beach, California [WP-QM]. Her great rolls gave
 * Paul Gallico the idea for _The Poseidon Adventure_ [SM].
 *
 * No rule rolls her (the Poseidon's `peakDeg` is not used): the wave's
 * blow is physics with stated inputs (`wave.blow`, sim README "The blow
 * (the Queen Mary, 1.48)"), a breaking crest's slam on her side [GODA]
 * [WO] as a heeling moment; her hull's righting lever, her roll inertia
 * and damping take it from there. Her superstructure is sealed (R5): no
 * door or window lets the sea in.
 *
 * Sources: Wikipedia, "RMS Queen Mary" [WP-QM] and "List of rogue wave
 * incidents" [WP-RW]; Smithsonian Magazine (2025) on Gallico [SM];
 * Warfare History Network, "RMS Queen Mary's war service" [WHN]; Ocean
 * Liners Magazine, "Queen Mary's Long Voyage" (2017) [OLM]; "The Queen
 * Mary's Stabilizers" [STAB]; Goda, Haranaka and Kitahata (1966) [GODA]
 * and Wienke and Oumeraci (2005), Coastal Engineering 52 [WO] for the
 * blow. Every number not in them is a ruling ("ours") with its range here
 * and in the sim README ("The Queen Mary's data and sources"); the spec is
 * `docs/superpowers/specs/2026-12-12-shipwreck-queen-mary-design.md`
 * (rulings R1–R12).
 *
 * Her hull's lines are her sister's (`elizabeth.ts`), copied, never shared
 * (R1): a ship's file stands alone.
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

/** Overall, 1,019.4 ft [WP-QM]. */
const LOA = 310.7;
/** Between perpendiculars, 965 ft [WP-QM]. */
const LBP = 294.1;
/** Beam, 118 ft [WP-QM]. */
const BEAM = 36.0;
const HALF = BEAM / 2;
/** Her draught, 11.8 m [WP-QM]: the hull's lines are drawn to it. */
export const DESIGN_DRAUGHT = 11.8;
/** Keel to her main deck, the top of her black hull (ours, 27–30 m: her
 *  sister's, from her profile). */
const DEPTH = 28.6;

// ---------------------------------------------------------------------------
// Decks (her sister's, R1; heights a ruling: no deck plan with heights was
// found): the main deck 28.6 m over the keel, the hull's
// decks under it 2.8 m apart (a liner's, 2.7–3.0 m) to the tank top on a
// 2 m double bottom; over it the promenade deck 3.2 m up, the boat deck
// 3.2 m over that and the sun deck 3.0 m over that. Amidships; the sheer
// lifts them forward and aft.

export const MARY_DECKS: { name: string; z: number }[] = [
  { name: "Sun", z: 38.0 },
  { name: "Boat", z: 35.0 },
  { name: "Promenade", z: 31.8 },
  { name: "Main", z: DEPTH },
  { name: "A", z: 25.8 },
  { name: "B", z: 23.0 },
  { name: "C", z: 20.2 },
  { name: "D", z: 17.4 },
  { name: "E", z: 14.6 },
  { name: "F", z: 11.8 },
  { name: "G", z: 9.0 },
  { name: "H", z: 6.2 },
  { name: "Tank top", z: 2.0 },
];
const deckAt = (name: string) => MARY_DECKS.find((d) => d.name === name)!.z;
const PROM_Z = deckAt("Promenade");
const BOAT_Z = deckAt("Boat");
const SUN_Z = deckAt("Sun");
/** The top of the sun deck's houses (a deck's height over it). */
const SUN_TOP_Z = 40.8;

// ---------------------------------------------------------------------------
// Hull (a ruling, R1: no lines plan is public). Her sister's lines (a
// cruiser stern, no bulb, a long parallel middle, block coefficient about
// 0.62) on her own length: her straight stem is less raked than the Queen
// Elizabeth's, 8.6 m forward of her forward perpendicular at the top (the
// Queen Elizabeth's 12.2 m), from her overall length and LBP [WP-QM]. At
// 78,642 t she floats at 11.53 m (her 11.8 m draught [WP-QM]: within
// 0.3 m); KM about 14.6 m.

const AP_X = -LBP / 2;
const FP_X = LBP / 2;
/** The cruiser stern's overhang aft of the rudder post (ours, 6–10 m). */
export const STERN_X = round(AP_X - 8.0, 0.01);
/** The stem's top: LOA from the stern. */
export const STEM_X = round(STERN_X + LOA, 0.01);
const MID_AFT_X = -48;
const MID_FWD_X = 30;
/** The run: the bottom rises from here aft to the cruiser stern's foot. */
const RUN_X = -105;
const STERN_FOOT_Z = 9.0;
/** The forefoot: the bottom rises from here to the stem's foot. */
const FOREFOOT_X = 120;
const STEM_FOOT_X = FP_X - 2;

/**
 * Her main deck's edge (ours, her sister's): level amidships at
 * 28.6 m, rising 3.6 m to the stem and 1.6 m to the stern (a parabola from
 * x 20 m forward and −40 m aft).
 */
export function marySheerZ(x: number): number {
  if (x > 20) return DEPTH + 3.6 * ((x - 20) / (STEM_X - 20)) ** 2;
  if (x < -40) return DEPTH + 1.6 * ((-40 - x) / (-40 - STERN_X)) ** 2;
  return DEPTH;
}

/** Height of the section's bottom at x. */
function bottomZ(x: number): number {
  if (x < RUN_X) {
    const u = (RUN_X - x) / (RUN_X - STERN_X);
    return STERN_FOOT_Z * u ** 1.6;
  }
  if (x > FOREFOOT_X) {
    if (x <= STEM_FOOT_X) {
      const u = (x - FOREFOOT_X) / (STEM_FOOT_X - FOREFOOT_X);
      return 1.2 * u ** 2;
    }
    // The raked stem: from its foot to its top.
    const u = (x - STEM_FOOT_X) / (STEM_X - STEM_FOOT_X);
    return 1.2 + (marySheerZ(STEM_X) - 0.5 - 1.2) * u ** 0.9;
  }
  return 0;
}

const FWD_POWER = 1.5;
const AFT_POWER = 1.2;
const AFT_TAPER = 0.8;
const FULL_MID = 3.4;
const FULL_END = 1.8;

/** Waterline half-breadth at x. */
function waterlineHB(x: number): number {
  if (x >= MID_AFT_X && x <= MID_FWD_X) return HALF;
  if (x > MID_FWD_X) {
    const u = Math.min(1, (x - MID_FWD_X) / (STEM_FOOT_X + 6 - MID_FWD_X));
    return HALF * (1 - u ** FWD_POWER);
  }
  const u = (MID_AFT_X - x) / (MID_AFT_X - STERN_X);
  return HALF * (1 - AFT_TAPER * u ** AFT_POWER);
}

/** Main-deck half-breadth at x (flare forward, the round stern aft). */
function deckHB(x: number): number {
  if (x <= 45) {
    if (x >= MID_AFT_X) return HALF;
    const u = (MID_AFT_X - x) / (MID_AFT_X - STERN_X);
    return HALF * Math.sqrt(Math.max(0.02, 1 - u ** 3));
  }
  const u = Math.min(1, (x - 45) / (STEM_X - 45));
  return HALF * Math.sqrt(Math.max(0, 1 - u ** 2.3));
}

function fullness(x: number): number {
  if (x >= MID_AFT_X && x <= MID_FWD_X) return FULL_MID;
  const u =
    x > MID_FWD_X
      ? Math.min(1, (x - MID_FWD_X) / (FP_X - MID_FWD_X))
      : Math.min(1, (MID_AFT_X - x) / (MID_AFT_X - AP_X));
  return FULL_MID - (FULL_MID - FULL_END) * u;
}

const Z_LEVELS = [
  0,
  0.25,
  0.6,
  1.1,
  1.8,
  2.6,
  3.6,
  5,
  6.6,
  8.4,
  10,
  DESIGN_DRAUGHT,
  13.5,
  16.5,
  20,
  24,
];

function buildStations(): HullStation[] {
  const n = 71;
  const out: HullStation[] = [];
  for (let i = 0; i < n; i += 1) {
    const x = round(STERN_X + ((STEM_X - STERN_X) * i) / (n - 1), 0.01);
    const top = marySheerZ(x);
    const zb = Math.min(bottomZ(x), top - 0.5);
    const wl = waterlineHB(x);
    const dk = deckHB(x);
    const k = fullness(x);
    const zs = Math.min(top, Math.max(DESIGN_DRAUGHT, zb + 2));
    const zs0 = [
      zb,
      ...Z_LEVELS.filter((z) => z > zb + 0.05 && z < top - 0.05),
    ];
    if (zs > DESIGN_DRAUGHT && zs < top && !zs0.includes(zs)) zs0.push(zs);
    zs0.push(top);
    zs0.sort((a, b) => a - b);
    const offsets: [number, number][] = [];
    for (const z of zs0) {
      let hb: number;
      if (z <= zs) {
        const u = Math.min(1, Math.max(0, (z - zb) / (zs - zb)));
        hb = wl * Math.pow(1 - Math.pow(1 - u, k), 1 / k);
      } else {
        const u = (z - zs) / (top - zs);
        hb = wl + (dk - wl) * Math.min(1, Math.max(0, u));
      }
      offsets.push([round(z, 0.001), round(Math.max(0, hb), 0.001)]);
    }
    out.push({ x, offsets });
  }
  return out;
}
const STATIONS = buildStations();

// ---------------------------------------------------------------------------
// Watertight subdivision (a ruling: no published plan was found): 14
// compartments. Her machinery [WP-QM]: four boiler rooms, two engine rooms
// and the turbo-generator room between them (24 boilers, four shafts);
// the shaft tunnels and steering gear aft; stores, holds and the fore peak
// forward (collision bulkhead 17 m aft of the forward perpendicular, 5.8%
// of LBP: SOLAS 5–8%). Every bulkhead to D deck (17.4 m), the peaks to the
// main deck. Nothing opens her hull in her story: her spaces only matter
// in another ship's.

const D_DECK_Z = deckAt("D");
const COMP: readonly [
  id: string,
  label: string,
  kind: Compartment["kind"],
  toX: number,
][] = [
  ["aft-peak", "Steering gear", "stern", -136],
  ["tunnels", "Shaft tunnels", "shaft", -112],
  ["er-aft", "After engine room", "engine", -92],
  ["generators", "Turbo-generator room", "engine", -76],
  ["er-fwd", "Forward engine room", "engine", -56],
  ["br-4", "Boiler room 4", "boiler", -36],
  ["br-3", "Boiler room 3", "boiler", -14],
  ["br-2", "Boiler room 2", "boiler", 8],
  ["br-1", "Boiler room 1", "boiler", 30],
  ["stores", "Stores and baggage", "hold", 56],
  ["hold3", "Hold 3", "hold", 80],
  ["hold2", "Hold 2", "hold", 104],
  ["hold1", "Hold 1", "hold", 130],
  ["fore-peak", "Fore peak", "peak", STEM_X],
];

function buildCompartments(): Compartment[] {
  const out: Compartment[] = [];
  let from = STERN_X;
  COMP.forEach(([id, label, kind, toX], i) => {
    out.push({
      id,
      label,
      kind,
      fromX: from,
      toX,
      aftBulkheadTopZ: i === 0 ? marySheerZ(STERN_X) : D_DECK_Z,
      fwdBulkheadTopZ:
        i === COMP.length - 1
          ? marySheerZ(STEM_X)
          : i === COMP.length - 2
            ? marySheerZ(toX)
            : D_DECK_Z,
    });
    from = toX;
  });
  return out;
}
const COMPARTMENTS = buildCompartments();
const compOf = (id: string) => COMPARTMENTS.find((c) => c.id === id)!;

// ---------------------------------------------------------------------------
// The superstructure (a ruling from her photographs, her sister's tiers):
// `aft` her stern's terraces; `promenade` the promenade deck's house to the
// boat deck; `boat` the boat deck's house inboard of her boats; `sun` the
// sun deck's houses round her funnels; `bridge` the wheelhouse forward.
// Sealed (R5): no door or window lets the sea in, so with it her righting
// lever rises to 70° and beyond.

export const MARY_SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  { id: "aft", fromX: STERN_X + 2, toX: -104, topZ: PROM_Z, halfBreadthM: 15 },
  { id: "promenade", fromX: -104, toX: 92, topZ: BOAT_Z },
  {
    id: "boat",
    fromX: -86,
    toX: 78,
    baseZ: BOAT_Z,
    topZ: SUN_Z,
    halfBreadthM: 13.5,
  },
  {
    id: "sun",
    fromX: -50,
    toX: 62,
    baseZ: SUN_Z,
    topZ: SUN_TOP_Z,
    halfBreadthM: 10.5,
  },
  {
    id: "bridge",
    fromX: 78,
    toX: 92,
    baseZ: BOAT_Z,
    topZ: SUN_Z,
    halfBreadthM: 12,
  },
];

// ---------------------------------------------------------------------------
// Her funnels [WP-QM]: three, evenly spaced about 42 m apart (her side-on
// photographs: 42–46 m), their tops all about 55 m over the keel (about
// equal in her side-on wartime photograph; a ruling, 53–57 m). They never
// fall. The model's funnels (oval, guyed, two bands) are `maryRecipe.ts`.

const FUNNELS: ShipSpec["funnels"] = [
  { x: 50, baseZ: SUN_Z, topZ: 55.2, dummy: false, falls: false },
  { x: 8, baseZ: SUN_Z, topZ: 55.2, dummy: false, falls: false },
  { x: -34, baseZ: SUN_Z, topZ: 55.2, dummy: false, falls: false },
];

// ---------------------------------------------------------------------------
// Paints (R7). Wartime grey, 1942 (her story's, the default): "Light Sea
// Gray" hull, upperworks and funnels [WHN] over a dark red bottom. Cunard,
// 1936 (her photographs, as her sister's Cunard): black hull, red boot-
// topping, white upperworks, Cunard red funnels with black tops and two
// thin black bands. Then the liners' fun paints (not `fun-cunard`: Cunard's
// red funnels are her own).

/** "Light Sea Gray" [WHN] (ours: not one of the US Navy's standard names;
 *  a medium grey near its 5-H haze gray, about #7E8387, in sRGB: #808387,
 *  so she reads grey beside white in the model's daylight, as in her
 *  wartime photographs; the 5-L light gray, about #9A9C9E, drew nearly
 *  white there). */
export const MARY_SEA_GRAY = 0x808387;
const SEA_GRAY = MARY_SEA_GRAY;
/** Her wartime bottom: dark red under the grey (ours, from her photographs). */
export const MARY_WAR_BOTTOM = 0x6b2a24;
const GREY_FUNNEL = { funnel: SEA_GRAY, top: SEA_GRAY };
const CUNARD_FUNNEL = { funnel: 0xcc5a28, top: 0x16171a };

export const MARY_LIVERIES: readonly Livery[] = [
  {
    id: "grey-1942",
    label: "Wartime grey, 1942",
    year: 1942,
    // How she looked in her story: the paint she starts in.
    default: true,
    sources: [
      'Warfare History Network [WHN]: painted "Light Sea Gray" as a troopship from 1940, the "Grey Ghost"',
      "Photographs of her as a troopship, 1940–46: grey hull, upperworks and funnels over a dark red bottom",
    ],
    swatches: [SEA_GRAY, MARY_WAR_BOTTOM],
    funnelPaint: GREY_FUNNEL,
    look: { hull: SEA_GRAY, funnel: GREY_FUNNEL.funnel, top: GREY_FUNNEL.top },
  },
  {
    id: "cunard-1936",
    label: "Her Cunard colours",
    year: 1936,
    sources: [
      "Photographs of her 1936–1939 and 1947–1967 (no written colour source): black hull, red boot-topping, white upperworks, Cunard red funnels with black tops and two thin black bands",
    ],
    swatches: [0x16171a, CUNARD_FUNNEL.funnel],
    funnelPaint: CUNARD_FUNNEL,
    look: {
      hull: 0x16171a,
      funnel: CUNARD_FUNNEL.funnel,
      top: CUNARD_FUNNEL.top,
    },
  },
  // Just for fun, as the other liners'. Cunard's red funnels are her own.
  ...linerFun(["fun-cunard"], "cunard-1936"),
];

// ---------------------------------------------------------------------------
// Her load on the wave's crossing (R2). Without her soldiers: 77,392 t,
// KG 13.0 m (ours: GM about 1.6 m upright; 1930s express liners 0.8–3 m;
// a 5 ft figure is quoted for her without a source). Her soldiers and
// crew: 11,339 people [WP-RW] at 110 kg each with kit (ours, 90–130 kg),
// 1,250 t, their centre 24 m over the keel (ours: the decks from C to the
// boat deck, where the troops were berthed). The real crossing: 78,642 t
// (her displacement [WP-QM]), KG 13.18 m.

/** Her displacement without her soldiers (t, R2). */
export const MARY_NO_TROOPS_T = 77392;
/** Her KG without her soldiers (m, ours, R2). */
export const MARY_NO_TROOPS_KG = 13.0;
/** Her soldiers and crew on the wave's crossing (R2). */
export const MARY_TROOPS = { massT: 1250, z: 24 } as const;
/** Her displacement on the wave's crossing: 78,642 t [WP-QM]. */
export const MARY_DISPLACEMENT_T = MARY_NO_TROOPS_T + MARY_TROOPS.massT;
/** Her KG on the wave's crossing (m): 13.175. */
export const MARY_KG =
  (MARY_NO_TROOPS_T * MARY_NO_TROOPS_KG + MARY_TROOPS.massT * MARY_TROOPS.z) /
  MARY_DISPLACEMENT_T;

// ---------------------------------------------------------------------------
// The gale and the wave (R3). Her storm: a winter North Atlantic gale, Hs
// 8 m (ours, 6–10 m: a 28 m wave is a rogue at over twice Hs [WP-RW]),
// 12 s, 45 kn wind, from her starboard beam (ours: the side is not
// recorded; she heeled to port). The wave: 28 m crest to trough [WP-RW],
// one big crest, period 13 s (ours, 12–15 s: a steep winter wave that
// breaks), travelling toward her port side; it reaches her at the first
// event (t = 0, 2:30 PM), a minute into her story (`preRollS`).

const STORM: StormSpec = {
  components: stormComponents({
    hsM: 8,
    peakPeriodS: 12,
    dirDeg: 90,
    spreadDeg: 15,
    count: 12,
    seed: 1942,
  }),
  hsM: 8,
  windKn: 45,
};

/**
 * The blow (R4, physics with stated inputs; sim README "The blow"): a
 * plunging breaker's slam [GODA] [WO]. `curl` λ = 0.46 (a plunging
 * breaker [WO]); `cs` C_s = 2π (at impact [WO]; [GODA] π); `crestRatio`
 * η_b = 0.78 H at breaking [GODA] [WO]; `lengthM` 150 m of her side
 * (ours, 75–200 m: the breaking front of a rogue crest, about half her
 * length; never more than her LBP). `fadeS` 5 s (ours): her swell's ride
 * fades out at the wave and back in once the group has passed.
 */
export const MARY_BLOW = {
  curl: 0.46,
  cs: 2 * Math.PI,
  crestRatio: 0.78,
  lengthM: 150,
  fadeS: 5,
};

/**
 * The gale's wind on her side (R3, physics with stated inputs: `heel.wind`,
 * as the Concordia's): 45 kn from her starboard beam, the same side as the
 * wave, on her side's area above the water (ours, from her profile: the
 * hull's 300 m × 17 m over the water, the three tiers of houses and the
 * three funnels, about 7,200 m²), its centre about 11 m over the water,
 * so 16.8 m over the middle of her side under water (11 m + half her
 * 11.5 m draught), C_d 1.0 (the Concordia's). It heels her about 2° to
 * port before the wave comes.
 */
export const MARY_WIND = {
  fromDeg: -90,
  kn: 45,
  areaM2: 7200,
  leverM: 16.8,
  cd: 1.0,
};

export const mary: ShipSpec = {
  id: "mary",
  name: "Queen Mary",
  year: 1936,
  lbp: LBP,
  loa: LOA,
  beam: BEAM,
  depth: DEPTH,
  draught: DESIGN_DRAUGHT,
  displacementT: MARY_DISPLACEMENT_T,
  // Her service speed, 28.5 knots [WP-QM] (ram mode).
  serviceSpeedKn: 28.5,
  kg: MARY_KG,
  // Her sister's (ours): her machinery a little aft of midships.
  lcg: -3.0,
  tcg: 0,
  troops: MARY_TROOPS,
  stations: STATIONS,
  sheerZ: marySheerZ,
  sheerRefDeck: "Main",
  superstructure: MARY_SUPERSTRUCTURE,
  compartments: COMPARTMENTS,
  // Nothing opens her hull: the wave only heels her.
  realNight: [],
  // Of the order of a large 1930s liner's section, as her sister's.
  girder: { hogMaxNm: 30e9, sagMaxNm: 30e9 },
  scripted: [],
  funnels: FUNNELS,
  decks: MARY_DECKS,
  // Mid North Atlantic, some 700 miles from Scotland [WP-RW] (ours,
  // 2,500–4,000 m).
  seaDepthM: 3000,
  // 2:30 PM ship's time on a December afternoon (ours, R6): grey daylight
  // under the gale, dusk by the end.
  clockStartS: 14 * 3600 + 30 * 60,
  cause: "wave",
  // The wave reaches her a minute into her story (R6).
  preRollS: 60,
  storm: STORM,
  heel: { wind: MARY_WIND },
  wave: {
    group: { t: 0, heightM: 28, count: 1, periodS: 13, dirDeg: 90 },
    blow: MARY_BLOW,
    // What if (R8): a wave half the size (14 m), and one from ahead (no
    // blow: she pitches over it).
    smaller: { heightM: 14 },
    ahead: { dirDeg: 0 },
    // Nothing smashed: her superstructure stays tight (R5).
    spots: [],
  },
  // She made it (R6): within 5° at or after 4 minutes from the wave.
  rideOut: { afterS: 240, maxListDeg: 5 },
  // Her end if she has not yet ridden it out (ours: two minutes more).
  endS: 360,
  funnelPaint: GREY_FUNNEL,
  liveries: MARY_LIVERIES,
};

/** For the data tests. */
export { compOf as maryComp };
