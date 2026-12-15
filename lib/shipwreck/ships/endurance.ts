import { shownAtClock } from "./clockLapse";
import { polarFun } from "./funPaints";
import type {
  BulkheadDoor,
  CargoOff,
  Compartment,
  HullStation,
  Livery,
  Opening,
  ScriptedEvent,
  ShipSpec,
} from "./types";

/**
 * Shackleton's Endurance in the Weddell Sea, 18 October – 21 November
 * 1915: crushed by the pack ice.
 *
 * A three-masted barquentine (Framnæs, Sandefjord, launched 17 December
 * 1912 as the Polaris; bought and renamed by Shackleton in 1914) of oak
 * and Norwegian fir sheathed in greenheart, with a 350 hp coal-fired steam
 * engine and one screw. Beset in the Weddell Sea on 18 January 1915, she
 * drifted with the pack all winter. On 18 October the floes heeled her
 * 30° to port for three hours; on 24 October the pressure twisted her
 * sternpost and she began to leak; her pumps held the leak until the
 * butts of her planking opened on 26 October; on 27 October the floe tore
 * out her rudder-post and stern-post, the water overmastered the pumps
 * and Shackleton ordered all hands onto the ice. The ice held her up, full
 * of water, until 21 November, when she went down bows first, her stern
 * raised in the air. All 28 men survived. Her wreck was found in 2022,
 * 3,008 m down, upright.
 *
 * Sources (the spec, docs/superpowers/specs/2026-12-11-shipwreck-
 * endurance-design.md, has every figure and link): Shackleton, _South_
 * (1919) [S]; Wikipedia, "Endurance (1912 ship)" [WP]; Tuhkuri, "Why did
 * Endurance sink?", _Polar Record_ (2025) [PR]; Royal Museums Greenwich
 * [RMG]; NPR, 9 March 2022 [NPR]; Frank Hurley's photographs (Wikimedia
 * Commons).
 *
 * Her particulars: 43.9 m (144 ft) long over her hull, the bowsprit not
 * counted, 7.6 m (25 ft) beam, 3.5 m draught [PR], [WP]; 350 GRT [WP];
 * her engine room 8.4 m long, 22% of her length [PR]; her sides 18–30 in
 * thick, her bow timbers 52 in [WP], [PR]. Not published: her
 * displacement, depth, lines, KG, spaces.
 *
 * Rulings (the spec's R1–R5, R7, R12) and every number chosen here ("ours"
 * where no source gives it):
 *
 * - Her hull (ours, from the photographs): LBP 38.2 m (her 8.4 m engine
 *   room is 22% of it [PR]); a raked stem from her forefoot 3.0 m aft of
 *   the forward perpendicular to her stem head at the main deck, 3.0 m
 *   forward of it; a counter stern from her sternpost (the after
 *   perpendicular) at 3.9 m over the keel out to her taffrail 2.7 m abaft
 *   it at 5.6 m, so she is 43.9 m over her hull [PR]. Beam 7.6 m [PR],
 *   full-bodied with rounded bilges (a superellipse to 2.4 m over the keel,
 *   a little tumblehome above), a short parallel body from x −4 to +1 m,
 *   her ends finer low down than at her waterline (an ice ship's bluff
 *   waterline). The main deck 5.3 m over her keel at her side amidships,
 *   its sheer rising to 6.7 m at the stem head and 6.0 m at the taffrail.
 *   Her block coefficient comes out 0.59.
 * - Her displacement is what that hull gives at 3.5 m in sea water:
 *   `ENDURANCE_DISPLACEMENT_T` (617 t), its centre over the centre of
 *   buoyancy (no trim). KM 3.32 m.
 * - Her timbers (ours, from [WP], [PR]): her sides 30 in (0.76 m) thick to
 *   0.5 m over her waterline (the ice belt), thinning to 18 in (0.46 m) at
 *   her deck; within 7 m of her stem they thicken to 52 in (1.32 m) [WP];
 *   her frames nearly touch (double frames), so 85% of that is solid wood;
 *   floors, ceiling and keelson 0.5 m deep over her bottom and a keelson
 *   stack 0.4 m² in section; her deck 0.15 m (planks and beams), a lower
 *   ('tween) deck of 0.1 m in her holds and six timber bulkheads 0.1 m
 *   thick: 336 m³ of timber in her hull, its centre 2.83 m over her keel
 *   (`ENDURANCE_TIMBER_M3`). That wood is buoyant and the sea cannot fill
 *   it: it is counted, space by space, in her permeabilities (below).
 * - Her weight estimate (ours), t at m over the keel: the hull's timber
 *   (336 m³ at 0.85 t/m³: oak, greenheart and fir, wet) 286 at 2.83; iron
 *   (bolts, knees, stem and ice plates, rudder, windlass, anchors) 25 at
 *   2.8; engine, boiler with its water and the shaft 55 at 2.0; coal 50 at
 *   1.5 (about 50 t on 20 October [S]); stores, provisions, sledges and
 *   gear 55 at 2.8; fresh water 10 at 1.5; masts, spars, rigging and furled
 *   sails 25 at 13.0; deckhouses, three boats and deck gear 18 at 7.0;
 *   28 men and their things 3.5 at 6.5; and stone ballast in her holds'
 *   bilges for the rest of her displacement, 89 at 0.9: 617 t at KG
 *   2.90 m (`ENDURANCE_KG`), so GM 0.42 m (a sailing ship's small GM).
 *   Its range: the rig ±30% and the timber 0.75–0.95 t/m³ (the ballast
 *   making up the rest) give KG 2.7–3.1 m.
 * - Her spaces (ours: no plan is published; a wooden ship has no
 *   watertight bulkheads): the after peak with her shaft and rudder trunk
 *   (from her taffrail to x −16.4), the after hold and wardroom (to
 *   −10.6), the engine and boiler room (8.4 m [PR], to −2.2), the coal
 *   bunkers (to +1.0), the main hold where the men lived, "the Ritz" [S]
 *   (to +9.5), the forward hold (to +15.4) and the fore peak. Her timber
 *   bulkheads stand to her main deck and leak at every join
 *   (`ENDURANCE_JOIN_M2`, ours: seams of a bulkhead that was never caulked
 *   watertight), kind `"leak"`. The carpenter's coffer-dam astern of the
 *   engines [S] (24–25 October) caulks the join between her after hold and
 *   her engine room down to `COFFER_DAM_M2` from 06:00 on 25 October
 *   (R3, a rule with a time: `BulkheadDoor.shrink`).
 * - Her permeabilities (each space's share the sea can fill): one less
 *   the timber in it (its shell, keelson, decks and bulkheads, above) and
 *   what she carried there, by volume (ours): the coal (50 t at 1.35 t/m³)
 *   in the bunkers; the engine and boiler (20 m³ of steel and closed
 *   boiler) in the engine room; stores (30 m³) and ballast (19 m³) in the
 *   Ritz; stores (25 m³), ballast (15 m³) and the water tanks (10 m³) in
 *   the forward hold; the wardroom's stores and fittings (10 m³) aft;
 *   steering gear and shaft (1 m³) and chain and bosun's stores (2 m³) in
 *   the peaks. `PERMEABILITY` below; `enduranceData.test.ts` recomputes
 *   them from her hull. Full of water to her deck she keeps about 518 t of
 *   buoyancy against her 617 t: physics, not a rule, sinks her.
 * - Her coal, stores and ballast are cargo in the mass model (`cargoT`),
 *   each in its space; the kind shares spread the rest.
 * - R2, her openings: only those South names, each at its time.
 *   24 Oct 18:45, "the sternpost twisted ... planking started", "making
 *   water rapidly aft": her after peak, low, both sides, the started
 *   hood-ends of her planking at the twisted post (`STERNPOST_M2` each
 *   side). 26 Oct 19:00, "the butts of planking opened four and five
 *   inches on the starboard side": a row of narrow slots along her
 *   starboard side under her waterline, the engine room, the bunkers and
 *   both holds, each butt 4½ in (0.114 m) long by `BUTT_GAP_M` across
 *   (the seam the sea finds through her outer planking and sheathing).
 *   27 Oct 16:00, the floe "split the rudder and tore out the rudder-post
 *   and stern-post": her after peak opened where the posts were (12 in
 *   of post from her keel to her waterline: `RUDDER_POST_M2`, half each
 *   side), and her "decks breaking upward": her topsides opened along her
 *   starboard deck edge over the engine room and forward
 *   (`DECK_SEAM_M` wide, ours), so the sea reaches every space as she
 *   settles. Areas ours, sized from the words and calibrated against the
 *   pump story only within those readings (the sim README, "The
 *   Endurance's calibration").
 * - R3, her pumps (`ENDURANCE_PUMPS_M3S`, ours: a steam bilge pump and the
 *   hand pump) every space, from 20:00 on 24 October (steam up [S]) until
 *   her fires were drawn at 17:00 on 27 October (`pumpsOn`, a rule from
 *   South). Calibrated so they hold the sternpost leak through 25
 *   October, the water gains from 26 October 19:00 and overmasters them on
 *   27 October.
 * - R4, the ice holds her (`iceGrip`, a rule): her pose follows
 *   `ENDURANCE_ICE_PACE` from the first event until the floe opens at
 *   16:55 on 21 November. Heeled 30° to port in five seconds at 16:45 on
 *   18 October and lifted 0.3 m ([PR]: "rose up about a metre" on the
 *   17th), upright again at 19:45; 3° to port from 18:45 on 24 October
 *   (her starboard quarter forced against the floe); "hove stern up" 3°
 *   at 16:00 on 27 October; 0.5 m down at 16:10 ("the Endurance sank a
 *   little"); 1.0 m down and 5° by the head at 06:00 on 28 October ("well
 *   down by the head"); 1.5 m down, 4° to starboard and 6° by the head by
 *   noon on 10 November (her forward deck under 1 ft of water to port and
 *   3 ft to starboard [S]). The pace holds between points where South
 *   tells of a sudden change (in five seconds; at the crack). The spec's
 *   table writes bow down as −; the sim's sign for bow down is +.
 * - What came off her (`cargoOff`, `ENDURANCE_CARGO_OFF`): South tells
 *   what the men took from her to the floe, and when. Each is taken off
 *   her mass at its time; what came out of a space below also frees its
 *   room for the sea. At 21:00 on 26 October the three boats with their
 *   gear ("each more than a ton" [S]: 3 t), the sledging and boating
 *   rations (28 men for 56 days [S] at 0.9 kg a man a day, ours: 1.4 t,
 *   2.3 m³ from the Ritz) and the ten sledges [S], tents, bags and
 *   clothing (ours: 1.4 t, 4 m³ from the Ritz); on 28 October (ours:
 *   10:00) her mainmast above its break 10 ft over the deck [S] (ours:
 *   6 t, its centre 12 m over her deck); at Ocean Camp the wheel-house [S]
 *   (ours: 0.8 t) and wood, rope and deck planking [S] (ours: 2 t); and on
 *   5 November (ours) "between two and three tons" of provisions [S]
 *   through a hole cut in her deck (2.5 t, 3.1 m³ from the Ritz). 17.1 t
 *   in all, 2.8% of her. Her t = 0 draught stays as above.
 * - The floe lets go (R4 with its second stage, `iceGrip.sternHold`,
 *   `ENDURANCE_STERN_HOLD`, a rule): at 16:55 on 21 November the floe
 *   lets her bow go but keeps her stern, at her sternpost on her
 *   waterline, for up to one shown minute or until she is 25° by the head
 *   (ours: South has "her stern raised in the air"; at 15° she is not
 *   yet free, where the hinge's balance with the stern held is about
 *   11°). Physics swings her about that point (her heave and pitch
 *   together, her roll held where the ice left it); then the stern goes
 *   and she is free. Physics without it takes her down stern first: free
 *   of the ice all at once, full of water, she trims by the stern (the
 *   bow's 52 in timbers keep the sea out of her forward spaces) and goes
 *   under 43 s after the release at 39.6° stern down. What came off her
 *   (above) changes nothing there; neither does KG 2.7 or 3.1 m, her
 *   rudder post ×0.5 or ×1.5, or her seams ×0.5 or ×2; only her centre of
 *   gravity about 1 m further forward than her hull's centre of buoyancy
 *   would put her bow first, and no source puts it there. With the hold
 *   she goes under bow first 46 s after the release (16:55:46), 25° by
 *   the head at most, 21° as she goes (the sim README, "The ice's hold").
 * - R5, her clock: the first event is 16:30 on 18 October (`clockStartS`,
 *   `clockDate`), a quarter of an hour before the floes heel her. Her
 *   time-lapse (`ENDURANCE_CLOCK_LAPSE`) is the spec's table; from the
 *   release her clock runs ×1. `ENDURANCE_TIMES` gives each moment's
 *   shown second from it.
 * - Her lights (`blackout`): her electric light "gleamed from the stern"
 *   all night after the fires were drawn, until an early-morning squeeze
 *   cut it [S]: out at 03:00 on 28 October (ours, `blackout.atT`); no
 *   depth of water in her engine room puts them out before (`depthM` her
 *   deck).
 * - Her boats [WP], [S]: the James Caird, the Dudley Docker and the
 *   Stancomb Wills, lowered to the floe at 21:00 on 26 October.
 * - Her sea: 3,008 m, where her wreck lies [NPR]. No shelter: she floats
 *   or sinks by physics once the ice lets go.
 *
 * Ship frame: metres, origin on the keel at midships (half of LBP), x
 * forward, y to port, z up.
 */

function round(v: number, step: number): number {
  return Math.round(v / step) * step;
}

/** Between perpendiculars (ours: her engine room's 8.4 m is 22% [PR]). */
const LBP = 38.2;
const HALF_LBP = LBP / 2;
/** Over her hull, the bowsprit not counted [PR]. */
const LOA = 43.9;
/** Beam [PR]. */
const BEAM = 7.6;
const HB = BEAM / 2;
/** Draught [PR]. */
const DRAUGHT = 3.5;

/** The perpendiculars. */
const AP = -HALF_LBP;
const FP = HALF_LBP;
/** Her stem head at the main deck, 3.0 m forward of the forward
 *  perpendicular, and her taffrail, LOA abaft it (ours). */
export const ENDURANCE_STEM_X = round(FP + 3.0, 0.01); // 22.1
export const ENDURANCE_TAFFRAIL_X = round(ENDURANCE_STEM_X - LOA, 0.01); // -21.8

// ---------------------------------------------------------------------------
// Her main deck and its sheer (ours, from the photographs).

/** The main deck at her side amidships (its lowest), m over the keel. */
const DECK_MAIN = 5.3;
const SHEER_LOW_X = -3;
const STEM_HEAD_Z = 6.7;
const TAFFRAIL_Z = 6.0;
const SHEER_FWD =
  (STEM_HEAD_Z - DECK_MAIN) / (ENDURANCE_STEM_X - SHEER_LOW_X) ** 2;
const SHEER_AFT =
  (TAFFRAIL_Z - DECK_MAIN) / (ENDURANCE_TAFFRAIL_X - SHEER_LOW_X) ** 2;
/** The lower ('tween) deck in her holds (ours). */
const DECK_LOWER = 3.0;

/** Her main deck's edge at x: lowest amidships, rising to her ends. */
export function enduranceSheerZ(x: number): number {
  const d = x - SHEER_LOW_X;
  return DECK_MAIN + (d > 0 ? SHEER_FWD : SHEER_AFT) * d * d;
}

export const ENDURANCE_DECKS = [
  { name: "Main", z: DECK_MAIN },
  { name: "Lower", z: DECK_LOWER },
];

// ---------------------------------------------------------------------------
// Hull form (header).

/** The stem's rake over her waterline, and how far aft of the forward
 *  perpendicular her forefoot meets the keel. */
const RAKE = (ENDURANCE_STEM_X - FP) / (STEM_HEAD_Z - DRAUGHT);
const FOREFOOT = 3.0;
/** The counter: from the sternpost's head out to the taffrail. */
const KNUCKLE_Z = DRAUGHT + 0.4;
const COUNTER_TOP_Z = 5.6;

/** The forward end of her hull at height z (the stem). */
function stemX(z: number): number {
  if (z >= DRAUGHT) return FP + RAKE * (z - DRAUGHT);
  const u = Math.max(0, z) / DRAUGHT;
  return FP - FOREFOOT * (1 - u) ** 2 + RAKE * (z - DRAUGHT) * u;
}

/** The after end of her hull at height z: the sternpost, then the counter. */
function sternX(z: number): number {
  if (z <= KNUCKLE_Z) return AP;
  const u = Math.min(1, (z - KNUCKLE_Z) / (COUNTER_TOP_Z - KNUCKLE_Z));
  return AP - (AP - ENDURANCE_TAFFRAIL_X) * u ** 0.7;
}

/** The parallel body, and the bilge's shape. */
const MID_A = -4;
const MID_F = 1;
const BILGE_Z = 2.4;
const BILGE_K = 2.3;
const TUMBLE = 0.04;

/** The section's share of her half-beam at height z: a rounded bilge,
 *  then a little tumblehome. */
function sectionShare(z: number): number {
  if (z <= 0) return 0;
  if (z < BILGE_Z) {
    const u = z / BILGE_Z;
    return Math.pow(1 - Math.pow(1 - u, BILGE_K), 1 / BILGE_K);
  }
  const u = (z - BILGE_Z) / (STEM_HEAD_Z - BILGE_Z);
  return 1 - TUMBLE * u * u;
}

/** The plan's share at x, z: full along the parallel body, rounding in to
 *  her ends, finer low down. */
function lengthShare(x: number, z: number): number {
  const low = 1 - Math.min(1, Math.max(0, z) / DRAUGHT);
  if (x > MID_F) {
    const e = stemX(z);
    if (x >= e) return 0;
    const u = (x - MID_F) / (e - MID_F);
    return Math.pow(Math.max(0, 1 - u * u), 0.7 + 0.5 * low);
  }
  if (x < MID_A) {
    const e = sternX(z);
    if (x <= e) return 0;
    const u = (MID_A - x) / (MID_A - e);
    return Math.pow(Math.max(0, 1 - u * u), 0.75 + 1.0 * low);
  }
  return 1;
}

/** Her hull's half-breadth at x, z (0 outside it). */
export function enduranceHB(x: number, z: number): number {
  return HB * sectionShare(z) * lengthShare(x, z);
}

/** The bottom of her section at x: the keel, the counter's underside aft
 *  of her sternpost, the stem forward of her forefoot. */
function bottomZ(x: number): number {
  const solve = (f: (z: number) => boolean, lo: number, hi: number) => {
    for (let k = 0; k < 40; k += 1) {
      const m = (lo + hi) / 2;
      if (f(m)) lo = m;
      else hi = m;
    }
    return hi;
  };
  if (x < AP) return solve((z) => sternX(z) > x, KNUCKLE_Z, COUNTER_TOP_Z);
  if (x <= stemX(0)) return 0;
  return solve((z) => stemX(z) < x, 0, STEM_HEAD_Z);
}

/** Offsets' heights (normalised from the section's bottom to its deck). */
const LEVELS = [0, 0.03, 0.08, 0.15, 0.25, 0.37, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
const STATION_COUNT = 61;

function buildStations(): HullStation[] {
  const out: HullStation[] = [];
  for (let i = 0; i < STATION_COUNT; i += 1) {
    const x = round(
      ENDURANCE_TAFFRAIL_X +
        ((ENDURANCE_STEM_X - ENDURANCE_TAFFRAIL_X) * i) / (STATION_COUNT - 1),
      0.001
    );
    const top = enduranceSheerZ(x);
    const end = i === 0 || i === STATION_COUNT - 1;
    const zb = end ? top - 0.3 : Math.min(bottomZ(x), top - 0.3);
    const offsets: [number, number][] = LEVELS.map((s) => {
      const z = zb + (top - zb) * s;
      return [round(z, 0.001), round(end ? 0 : enduranceHB(x, z), 0.001)];
    });
    out.push({ x, offsets });
  }
  return out;
}
const STATIONS = buildStations();

// ---------------------------------------------------------------------------
// Her spaces (header, ours).

/** Her timber bulkheads' x, aft to forward. */
export const ENDURANCE_BH = {
  afterPeak: -16.4,
  afterHold: -10.6,
  engine: -2.2,
  bunkers: 1.0,
  ritz: 9.5,
  forwardHold: 15.4,
} as const;
const BH = ENDURANCE_BH;

/** The engine and boiler room [PR]: 8.4 m. */
export const ENDURANCE_ENGINE = "engine";

/**
 * Each space's timber and what she carried in it (m³; header), and its
 * share the sea can fill. Recomputed from her hull by
 * `enduranceData.test.ts`.
 */
export const ENDURANCE_SPACES = {
  "after-peak": { timberM3: 18.7, carriedM3: 1, permeability: 0.36 },
  "after-hold": { timberM3: 50.9, carriedM3: 10, permeability: 0.55 },
  engine: { timberM3: 74.3, carriedM3: 20, permeability: 0.68 },
  bunkers: { timberM3: 30.3, carriedM3: 37, permeability: 0.43 },
  ritz: { timberM3: 81.9, carriedM3: 49, permeability: 0.57 },
  "forward-hold": { timberM3: 53.0, carriedM3: 50, permeability: 0.31 },
  "fore-peak": { timberM3: 26.9, carriedM3: 2, permeability: 0.37 },
} as const;
type SpaceId = keyof typeof ENDURANCE_SPACES;

/** The timber in her hull (m³) and its centre over the keel (header). */
export const ENDURANCE_TIMBER_M3 = 336;

/** Her coal, stores and ballast by space (t: `cargoT`, header). */
const CARGO_T: Partial<Record<SpaceId, number>> = {
  bunkers: 50,
  ritz: 80,
  "forward-hold": 74,
  "after-hold": 10,
};

function space(
  id: SpaceId,
  label: string,
  kind: Compartment["kind"],
  fromX: number,
  toX: number
): Compartment {
  const cargo = CARGO_T[id];
  return {
    id,
    label,
    kind,
    fromX,
    toX,
    aftBulkheadTopZ: enduranceSheerZ(fromX),
    fwdBulkheadTopZ: enduranceSheerZ(toX),
    permeability: ENDURANCE_SPACES[id].permeability,
    ...(cargo ? { cargoT: cargo } : {}),
  };
}

const COMPARTMENTS: Compartment[] = [
  space(
    "after-peak",
    "After peak and rudder trunk",
    "stern",
    ENDURANCE_TAFFRAIL_X,
    BH.afterPeak
  ),
  space(
    "after-hold",
    "Wardroom and after hold",
    "hold",
    BH.afterPeak,
    BH.afterHold
  ),
  space(
    ENDURANCE_ENGINE,
    "Engine and boiler room",
    "engine",
    BH.afterHold,
    BH.engine
  ),
  space("bunkers", "Coal bunkers", "hold", BH.engine, BH.bunkers),
  space("ritz", "The Ritz (the men's hold)", "hold", BH.bunkers, BH.ritz),
  space("forward-hold", "Forward hold", "hold", BH.ritz, BH.forwardHold),
  space("fore-peak", "Fore peak", "peak", BH.forwardHold, ENDURANCE_STEM_X),
];

/** Each timber bulkhead's leaking seams (m², ours: header). */
export const ENDURANCE_JOIN_M2 = 0.01;
/** The coffer-dam's join once caulked (m², ours: header, R3). */
export const COFFER_DAM_M2 = 0.002;

// ---------------------------------------------------------------------------
// Her clock (R5): 16:30 on Monday 18 October 1915, and its time-lapse.

/** Seconds in a day. */
const DAY = 86400;
/** Her first event: 16:30 (ours: a quarter of an hour before the heel). */
const START_S = 16 * 3600 + 30 * 60;
/**
 * A clock time as seconds after her first event: `day` of October 1915
 * (32 is 1 November), `h`:`m`(:`s`).
 */
function onOct(day: number, h: number, m = 0, s = 0): number {
  return (day - 18) * DAY + h * 3600 + m * 60 + s - START_S;
}
/** The same in November. */
function onNov(day: number, h: number, m = 0, s = 0): number {
  return onOct(31 + day, h, m, s);
}

/** Her time-lapse (R5): [shown s, clock s after 16:30 on 18 October]. */
export const ENDURANCE_CLOCK_LAPSE: readonly (readonly [number, number])[] = [
  [0, 0],
  [300, onOct(18, 16, 55)],
  [600, onOct(18, 19, 45)],
  [1200, onOct(24, 18, 30)],
  [1500, onOct(24, 20, 30)],
  [2100, onOct(26, 18, 45)],
  [2400, onOct(26, 21, 15)],
  [2900, onOct(27, 15, 45)],
  [3500, onOct(27, 17, 15)],
  [3900, onOct(28, 12)],
  [4600, onNov(21, 16, 30)],
  [4875, onNov(21, 16, 55)],
  // From the release her clock runs ×1.
  [4875 + 3600, onNov(21, 16, 55) + 3600],
];

const at = (clockS: number) =>
  round(shownAtClock({ clockLapse: ENDURANCE_CLOCK_LAPSE }, clockS), 0.1);

/** Each moment of her story: its shown second (R5, from her clock). */
export const ENDURANCE_TIMES = {
  /** The floes heel her 30° to port "in five seconds" [S]. */
  heel: at(onOct(18, 16, 45)),
  /** The ice cracks and she rights [WP]. */
  upright: at(onOct(18, 19, 45)),
  /** "Heavy pressure in a dangerous position": the sternpost twisted. */
  squeeze: at(onOct(24, 18, 45)),
  /** Pumps rigged, steam up. */
  pumps: at(onOct(24, 20)),
  /** The coffer-dam is finished: by morning the leak is in check. */
  cofferDam: at(onOct(25, 6)),
  /** The butts of her planking open. */
  planks: at(onOct(26, 19)),
  /** Eight emperor penguins come out of a crack. */
  penguins: at(onOct(26, 19, 5)),
  /** Boats, gear and sledges lowered to the floe. */
  boatsDown: at(onOct(26, 21)),
  /** The climax: the rudder-post and stern-post torn out. */
  climax: at(onOct(27, 16)),
  /** "I ordered all hands on to the ice"; fires drawn. */
  abandon: at(onOct(27, 17)),
  /** The tents moved to a bigger floe beyond her bow. */
  camp: at(onOct(27, 20)),
  /** The squeeze that cut her stern light (ours: 03:00). */
  lightCut: at(onOct(28, 3)),
  /** The masts fall (Dump Camp; ours: 10:00 on 28 October). */
  mastsFall: at(onOct(28, 10)),
  /** Ocean Camp, a mile and a half off (about 1 November). */
  oceanCamp: at(onNov(1, 12)),
  /** "She's going, boys!": the floe opens. */
  release: 4875,
} as const;

/** The ice lets her go (R4): 16:55 on 21 November. */
export const ENDURANCE_RELEASE_T = ENDURANCE_TIMES.release;

// ---------------------------------------------------------------------------
// Her What if "The ice lets go" (R8; `iceLetsGoSpec`): no squeeze and no
// openings; on 19 October, with steam up ("during that day the engineer
// lit fires and got up steam" [S]; "our chance might come at any time"
// [S], 20 Oct), a lead opens ahead of her and she steams out along it into
// open water. Every time and speed here is ours: it never happened.

/**
 * Its time-lapse: [shown s, clock s after 16:30 on 18 October]. The night
 * and the morning of the 19th pass quickly; the lead opens at 4:00 PM and
 * from then the clock runs ×20 while she steams out (a look, as her path).
 */
export const ENDURANCE_LEAD_LAPSE: readonly (readonly [number, number])[] = [
  [0, 0],
  [240, onOct(19, 15, 30)],
  [300, onOct(19, 16)],
  [390, onOct(19, 16, 30)],
];

const leadAt = (clockS: number) =>
  round(shownAtClock({ clockLapse: ENDURANCE_LEAD_LAPSE }, clockS), 0.1);

/** The What if's moments in shown seconds (ours). */
export const ENDURANCE_LEAD_TIMES = {
  /** The engineer lights her fires and gets up steam (19 Oct [S]). */
  steam: leadAt(onOct(19, 9)),
  /** The lead opens ahead of her (ours: 4:00 PM on 19 October). */
  lead: 300,
  /** Full ahead along the lead. */
  sails: 320,
  /** Out of the pack, into open water. */
  openWater: 370,
  /** Where the run ends: open water (her `shelter`). */
  shelter: 390,
} as const;

/** Her look-speed out along the lead (m/s, ours: about 8 knots). */
const LEAD_SPEED_MS = 4;

/** [shown s, m/s]: still in the pool until the lead opens, then away. */
const LEAD_SPEED: readonly (readonly [number, number])[] = [
  [0, 0],
  [ENDURANCE_LEAD_TIMES.lead, 0],
  [ENDURANCE_LEAD_TIMES.sails, LEAD_SPEED_MS],
  [ENDURANCE_LEAD_TIMES.shelter + 60, LEAD_SPEED_MS],
];

function speedAt(t: number): number {
  const s = LEAD_SPEED;
  if (t <= s[0][0]) return s[0][1];
  for (let k = 1; k < s.length; k += 1)
    if (t <= s[k][0]) {
      const [a, va] = s[k - 1];
      const [b, vb] = s[k];
      return va + ((vb - va) * (t - a)) / (b - a);
    }
  return s[s.length - 1][1];
}

type PathPoint = readonly [t: number, x: number, y: number, yawDeg: number];

function buildLeadPath(): PathPoint[] {
  const out: PathPoint[] = [[0, 0, 0, 0]];
  const end = ENDURANCE_LEAD_TIMES.shelter + 30;
  const dt = 0.5;
  let x = 0;
  for (let t = 0; t <= end + 1e-9; t += dt) {
    const k = Math.round(t * 2) / 2;
    if (k >= ENDURANCE_LEAD_TIMES.lead && k % 10 === 0)
      out.push([k, round(x, 0.1), 0, 0]);
    x += speedAt(t + dt / 2) * dt;
  }
  return out;
}

/** Her way in the What if: still in her pool, then straight ahead up the
 *  lead (her heading at the first event; the scene's lead lies along it). */
export const ENDURANCE_LEAD_PATH: readonly PathPoint[] = buildLeadPath();

/** Where the What if's run ends. */
export const ENDURANCE_LEAD_SHELTER = {
  t: ENDURANCE_LEAD_TIMES.shelter,
  name: "Open water, on her way to South Georgia",
} as const;

/**
 * The floe lets go of her bow first and holds her stern (header, "The
 * floe lets go"; ours): at her sternpost on her waterline, for up to a
 * shown minute or until she is 25° by the head, her stern "raised in the
 * air" [S].
 */
export const ENDURANCE_STERN_HOLD = {
  x: AP,
  z: DRAUGHT,
  forS: 60,
  pitchDeg: 25,
} as const;

/**
 * The ice's pace (R4, header): [clock s, heave m (+ up), roll deg (+ to
 * starboard), pitch deg (+ bow down)].
 */
export const ENDURANCE_ICE_PACE: readonly (readonly [
  number,
  number,
  number,
  number,
])[] = [
  [onOct(18, 16, 44, 55), 0, 0, 0],
  [onOct(18, 16, 45), 0.3, -30, 0],
  [onOct(18, 19, 44, 55), 0.3, -30, 0],
  [onOct(18, 19, 45), 0, 0, 0],
  [onOct(24, 18, 44, 55), 0, 0, 0],
  [onOct(24, 18, 45), 0, -3, 0],
  [onOct(27, 15, 59, 55), 0, -3, 0],
  [onOct(27, 16), 0, -3, 3],
  [onOct(27, 16, 10), -0.5, -2, 3],
  [onOct(28, 6), -1.0, 0, 5],
  [onNov(10, 12), -1.5, 4, 6],
];

// ---------------------------------------------------------------------------
// Her openings (R2: only those South names) and pumps (R3).

/** The sternpost's started planking, each side (m², calibrated). */
export const STERNPOST_M2 = 0.0012;
/** Each butt's gap through her outer planking (m, calibrated). */
export const BUTT_GAP_M = 0.003;
/** A butt's opening along her side: 4½ in [S]. */
const BUTT_LENGTH_M = 0.114;
/** The rudder-post and stern-post torn out: 12 in of post from her keel
 *  to her waterline (m², ours). */
export const RUDDER_POST_M2 = round(0.3 * DRAUGHT, 0.01);
/** Her topsides' seams opened by her decks breaking upward (m, ours). */
export const DECK_SEAM_M = 0.02;
/** Her pumps (m³/s, calibrated: header, R3). */
export const ENDURANCE_PUMPS_M3S = 0.012;

/** The butts that opened (header): along her starboard side, x and the
 *  space, a little under her waterline. */
const BUTTS: readonly (readonly [SpaceId, number])[] = [
  [ENDURANCE_ENGINE, -8.5],
  [ENDURANCE_ENGINE, -5],
  ["bunkers", -0.6],
  ["ritz", 3],
  ["ritz", 7],
  ["forward-hold", 12],
];

/** The deck edge's seams over these spaces (27 Oct 16:00). */
const DECK_SEAMS: readonly SpaceId[] = [
  ENDURANCE_ENGINE,
  "bunkers",
  "ritz",
  "forward-hold",
  "fore-peak",
];

function spaceOf(id: SpaceId): Compartment {
  return COMPARTMENTS.find((c) => c.id === id)!;
}

function realOpenings(): Opening[] {
  const out: Opening[] = [];
  const post = BH.afterPeak - 1.5;
  for (const side of ["port", "starboard"] as const)
    out.push({
      compartmentId: "after-peak",
      areaM2: STERNPOST_M2,
      zLow: 0.8,
      zHigh: 2.2,
      x: post,
      side,
      t: ENDURANCE_TIMES.squeeze,
    });
  for (const [id, x] of BUTTS)
    out.push({
      compartmentId: id,
      areaM2: round(BUTT_LENGTH_M * BUTT_GAP_M, 1e-6),
      zLow: 1.6,
      zHigh: 2.2,
      x,
      side: "starboard",
      t: ENDURANCE_TIMES.planks,
    });
  for (const side of ["port", "starboard"] as const)
    out.push({
      compartmentId: "after-peak",
      areaM2: RUDDER_POST_M2 / 2,
      zLow: 0.3,
      zHigh: DRAUGHT,
      x: round(AP + 0.6, 0.01),
      side,
      t: ENDURANCE_TIMES.climax,
    });
  for (const id of DECK_SEAMS) {
    const c = spaceOf(id);
    const to = Math.min(c.toX, FP);
    const x = (c.fromX + to) / 2;
    const top = enduranceSheerZ(x);
    out.push({
      compartmentId: id,
      areaM2: round((to - c.fromX) * DECK_SEAM_M, 0.001),
      zLow: round(top - 0.6, 0.01),
      zHigh: round(top - 0.1, 0.01),
      x: round(x, 0.01),
      side: "starboard",
      t: ENDURANCE_TIMES.climax,
    });
  }
  return out;
}
const REAL_OPENINGS = realOpenings();

/** Her timber bulkheads' leaking joins (header): low on the centre line. */
function joins(): BulkheadDoor[] {
  const ids = COMPARTMENTS.map((c) => c.id);
  const out: BulkheadDoor[] = [];
  for (let i = 0; i < ids.length - 1; i += 1) {
    const x = COMPARTMENTS[i].toX;
    const coffer = ids[i] === "after-hold" && ids[i + 1] === ENDURANCE_ENGINE;
    out.push({
      id: `join-${i + 1}`,
      aftId: ids[i],
      fwdId: ids[i + 1],
      x,
      zLow: 0.6,
      zHigh: round(enduranceSheerZ(x) - 0.3, 0.01),
      areaM2: ENDURANCE_JOIN_M2,
      kind: "leak",
      ...(coffer
        ? { shrink: { t: ENDURANCE_TIMES.cofferDam, areaM2: COFFER_DAM_M2 } }
        : {}),
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Her deckhouses, funnel and boats (ours, from the photographs).

const SUPERSTRUCTURE: ShipSpec["superstructure"] = [
  // The after house: the chart room, Shackleton's cabin and the wardroom's
  // companion, under the bridge.
  {
    fromX: -19.0,
    toX: -12.0,
    topZ: round(enduranceSheerZ(-15.5) + 2.3, 0.01),
    halfBreadthM: 2.6,
  },
  // The engine casing round the funnel.
  {
    fromX: -7.0,
    toX: -2.6,
    topZ: round(DECK_MAIN + 1.8, 0.01),
    halfBreadthM: 1.6,
  },
  // The forward house (the galley).
  {
    fromX: 3.0,
    toX: 8.0,
    topZ: round(enduranceSheerZ(5.5) + 2.2, 0.01),
    halfBreadthM: 2.2,
  },
];

/** Her masts' x (ours, the photographs): fore, main, mizzen. */
export const ENDURANCE_MASTS_X = [10.5, 0, -11] as const;
/** Her one small funnel, aft of the mainmast, over her boiler. */
const FUNNEL_X = -3.5;

/** Her three boats [WP], [S]. */
export const ENDURANCE_BOATS = [
  "James Caird",
  "Dudley Docker",
  "Stancomb Wills",
] as const;

/** Lowered to the floe at 21:00 on 26 October [S]. */
const BOATS_LOWERED: readonly ScriptedEvent[] = ENDURANCE_BOATS.map(
  (_, index) => ({
    t: ENDURANCE_TIMES.boatsDown + index * 10,
    kind: "boat-lowered" as const,
    index,
  })
);

/** Where her boats stood on deck (ours: on skids abaft her funnel, over
 *  the engine room, from the photographs). */
const BOATS_X = -9;
/** The Ritz's middle, and its stores' height over her keel (ours). */
const RITZ_X = round((ENDURANCE_BH.bunkers + ENDURANCE_BH.ritz) / 2, 0.01);
const STORES_Z = 2.5;

/**
 * Weight taken off her before she sank (`cargoOff`; header, "What came off
 * her"): [S] for what and when, ours for the tonnes and room where South
 * gives none.
 */
export const ENDURANCE_CARGO_OFF: readonly CargoOff[] = [
  {
    // "lower boats, gear, provisions, and sledges to the floe" (21:00 on
    // 26 October [S]); the boats "with their gear and the sledges beneath
    // them, weighed each more than a ton" [S]: 1.0 t each.
    t: ENDURANCE_TIMES.boatsDown,
    what: "the three boats with their gear",
    massT: 3,
    x: BOATS_X,
    z: round(DECK_MAIN + 1, 0.01),
  },
  {
    // The sledging and boating rations: 28 men for 56 days on full rations
    // [S], at 2 lb (0.9 kg) a man a day (ours): 1.4 t of cases at
    // 0.6 t/m³ (ours) from the Ritz's stores.
    t: ENDURANCE_TIMES.boatsDown,
    what: "the sledging and boating rations",
    massT: 1.4,
    x: RITZ_X,
    z: STORES_Z,
    compartmentId: "ritz",
    volumeM3: 2.3,
  },
  {
    // The ten sledges [S] (ours: 40 kg each) and the tents, sleeping bags
    // (eighteen fur, ten wool [S]) and clothing (ours: 1.0 t, 4 m³) from
    // the Ritz, where the men lived.
    t: ENDURANCE_TIMES.boatsDown,
    what: "the sledges, tents, sleeping bags and clothing",
    massT: 1.4,
    x: RITZ_X,
    z: round(DECK_MAIN - 1, 0.01),
    compartmentId: "ritz",
    volumeM3: 4,
  },
  {
    // "The main-mast followed immediately, snapping off about 10 ft.
    // above the main deck"; its crow's-nest "fell within 10 ft." of
    // Hurley on the floe [S]: off her, onto the ice. Its share of her
    // rig's 25 t above 3 m with its gaff, boom, sails and rigging (ours:
    // 6 t, its centre 9 m over the break). The foretop and topgallant
    // mast "hung in wreckage on the fore-mast" [S]: still aboard.
    t: ENDURANCE_TIMES.mastsFall,
    what: "her mainmast above the break",
    massT: 6,
    x: ENDURANCE_MASTS_X[1],
    z: round(DECK_MAIN + 3 + 9, 0.01),
  },
  {
    // "the wheel-house practically complete" carried to Ocean Camp [S]
    // (ours: 0.8 t of planking, on her after house).
    t: ENDURANCE_TIMES.oceanCamp,
    what: "the wheel-house",
    massT: 0.8,
    x: -15.5,
    z: round(enduranceSheerZ(-15.5) + 3, 0.01),
  },
  {
    // "large quantities of wood and ropes" and "pieces of planking from
    // the deck" [S] (ours: 2 t from her deck and rigging, forward).
    t: ENDURANCE_TIMES.oceanCamp,
    what: "wood, rope and deck planking",
    massT: 2,
    x: RITZ_X,
    z: DECK_MAIN,
  },
  {
    // "between two and three tons of provisions" floated up through a
    // hole cut over a cabin in the hold [S] (2.5 t; ours: cases at
    // 0.8 t/m³, 3.1 m³, from the Ritz), in the first days at Ocean Camp
    // (ours: noon on 5 November).
    t: at(onNov(5, 12)),
    what: "the provisions salvaged through the deck",
    massT: 2.5,
    x: RITZ_X,
    z: STORES_Z,
    compartmentId: "ritz",
    volumeM3: 3.1,
  },
];

// ---------------------------------------------------------------------------
// Mass and stability (header).

/** What her hull displaces at 3.5 m (t), and its centre. */
export const ENDURANCE_DISPLACEMENT_T = 617;
const LCG = -0.54;
/** Her weight estimate's KG (m: 2.7–3.1, header); KM is 3.32 m. */
export const ENDURANCE_KG = 2.9;

// ---------------------------------------------------------------------------
// Her paints (R12; the model paints them in task 2's recipe).

/** Her colours (sRGB; the photographs are black and white: ours by tone). */
export const ENDURANCE_COLOURS = {
  black: 0x18181a,
  white: 0xeceae2,
  buff: 0xc9a66b,
  paleBuff: 0xd9c49a,
  gilt: 0xc9a03a,
} as const;

export const ENDURANCE_LIVERIES: readonly Livery[] = [
  {
    id: "endurance-1915",
    label: "Her colours, 1915",
    year: 1915,
    default: true,
    sources: [
      "Frank Hurley's photographs, 1914–15: a black hull with a white line at her rail (refitted 1914 [WP])",
      "The spec's R12: buff deckhouses and masts and a pale buff funnel with a black top, ours from their tone",
    ],
    swatches: [ENDURANCE_COLOURS.black, ENDURANCE_COLOURS.paleBuff],
    funnelPaint: {
      funnel: ENDURANCE_COLOURS.paleBuff,
      top: ENDURANCE_COLOURS.black,
    },
    look: {
      hull: ENDURANCE_COLOURS.black,
      funnel: ENDURANCE_COLOURS.paleBuff,
      top: ENDURANCE_COLOURS.black,
      band: ENDURANCE_COLOURS.white,
    },
  },
  {
    id: "polaris-1912",
    label: "As Polaris, 1912",
    year: 1912,
    sources: [
      "Wikipedia, Endurance (1912 ship): built as the Polaris, painted white and gilt",
    ],
    swatches: [ENDURANCE_COLOURS.white, ENDURANCE_COLOURS.gilt],
    funnelPaint: {
      funnel: ENDURANCE_COLOURS.buff,
      top: ENDURANCE_COLOURS.black,
    },
    look: {
      hull: ENDURANCE_COLOURS.white,
      funnel: ENDURANCE_COLOURS.buff,
      top: ENDURANCE_COLOURS.black,
      band: ENDURANCE_COLOURS.gilt,
    },
  },
  ...polarFun(),
];

// ---------------------------------------------------------------------------

export const endurance: ShipSpec = {
  id: "endurance",
  name: "Endurance",
  year: 1915,
  lbp: LBP,
  loa: LOA,
  beam: BEAM,
  depth: DECK_MAIN,
  draught: DRAUGHT,
  displacementT: ENDURANCE_DISPLACEMENT_T,
  // 10.2 knots [WP] (ram mode).
  serviceSpeedKn: 10.2,
  kg: ENDURANCE_KG,
  lcg: LCG,
  tcg: 0,
  stations: STATIONS,
  sheerZ: enduranceSheerZ,
  sheerRefDeck: "Main",
  superstructure: SUPERSTRUCTURE,
  compartments: COMPARTMENTS,
  realNight: REAL_OPENINGS,
  // A wooden hull's girder (ours, generous: her wreck lies whole [RMG]).
  girder: { hogMaxNm: 5e7, sagMaxNm: 5e7 },
  scripted: BOATS_LOWERED,
  crossoverBoats: BOATS_LOWERED,
  funnels: [
    {
      x: FUNNEL_X,
      baseZ: round(DECK_MAIN + 1.8, 0.01),
      topZ: 11.5,
      dummy: false,
      // Her funnel came down with her masts on 28 October [S] (the scene's,
      // task 3); the liners' stays rule is not hers.
      falls: false,
    },
  ],
  funnelPaint: ENDURANCE_LIVERIES[0].funnelPaint,
  liveries: ENDURANCE_LIVERIES,
  decks: ENDURANCE_DECKS,
  seaDepthM: 3008,
  clockStartS: START_S,
  clockLapse: ENDURANCE_CLOCK_LAPSE,
  clockDate: { year: 1915, month: 10, day: 18 },
  cause: "crushed",
  doors: joins(),
  pumpsM3s: ENDURANCE_PUMPS_M3S,
  pumpsOn: { fromT: ENDURANCE_TIMES.pumps, toT: ENDURANCE_TIMES.abandon },
  cargoOff: ENDURANCE_CARGO_OFF,
  iceGrip: {
    pace: ENDURANCE_ICE_PACE,
    releaseT: ENDURANCE_RELEASE_T,
    sternHold: ENDURANCE_STERN_HOLD,
    // Her timbers cracking, seen: her sternpost twisted and planks
    // started, the butts opening, her decks breaking upward [S].
    cracksAtT: [
      ENDURANCE_TIMES.squeeze,
      ENDURANCE_TIMES.planks,
      ENDURANCE_TIMES.climax,
    ],
  },
  blackout: {
    compartmentId: ENDURANCE_ENGINE,
    depthM: DECK_MAIN,
    emergencyLight: 0.05,
    atT: ENDURANCE_TIMES.lightCut,
  },
  // Her wreck sits upright [NPR]: the 1.0 rest (no `wreck`) eases her
  // upright on the floor. On flat floor "undisturbed by massive sediment
  // deposition" [WP], her stern "untouched above the rudder post" [RMG]:
  // her bow ploughs in 1 m (ours), so she rests level, her keel a metre
  // in the mud (the liners' 15 m plough would bury her to her deck).
  bowPloughM: 1,
};
