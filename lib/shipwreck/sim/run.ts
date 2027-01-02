import { shownAtClock, storyClockS } from "../ships/clockLapse";
import { CAPSIZED_DEG as RAM_CAPSIZED_DEG } from "../ram/fate";
import { isRamSpec } from "../ram/marker";
import {
  type BulkheadDoor,
  type CargoOff,
  type Compartment,
  type DeckOpening,
  type Opening,
  type RunOpening,
  type ShipSpec,
  type TorpedoSpec,
  type WaveGroup,
  hullOpenings,
  isDeckOpening,
} from "../ships/types";
import {
  AIR_DENSITY,
  BOX_PERMEABILITY,
  BOW_PLOUGH_M,
  BREAK_DAMAGE_M,
  BREAK_OPEN_FRACTION,
  BREAK_SNAP_M,
  CROSS_DOOR_Z_M,
  DESCENT_TIME_SCALE,
  DRIFT_MPS,
  END_T,
  FAST_FRAME_S,
  FAST_STEP_S,
  FLOOR_SINK_M,
  GRAV,
  KEEL_UP_REST_DEG,
  KNOT_MS,
  PERMEABILITY,
  PORTHOLE_HEIGHT_M,
  PORTHOLE_PIECE_M,
  PUMP_DEPTH_M,
  PUMP_M3S,
  RHO,
  SIM_STEP_S,
  SLOW_FRAME_S,
  SPILL_BREADTH,
  STERN_CAPSIZE_DEG_S,
  STERN_CRUSH_M,
  DECK_SAMPLE_S,
  STORM_SCALE,
} from "./constants";
import {
  type Body,
  type CrossLink,
  type DrainLink,
  FLOOR_MEMO_M,
  type FloorFn,
  type SpillLink,
  earthOf,
  earthZ,
  makeTrappedAir,
  placeAbout,
  rollInertia,
  stepFloat,
  stepHinged,
  turnTo,
  upOf,
  updateBounds,
} from "./body";
import { agroundBegins, beginAground, stepAground } from "./aground";
import { type DeckWater, makeDeckWater } from "./deckWater";
import { keelUpRoll, stepFall, stepLanding, sternDown } from "./descent";
import { doorLinks, openDoors } from "./doors";
import {
  DYNAMO_FLOOD_M,
  FUNNEL_STAY_LIMIT_DEG,
  FUNNEL_STAY_STEP_DEG,
  FUNNEL_UNDER_M,
  HATCH_TIGHT_FAIL_FACTOR,
  LIGHTS_FLICKER_TRIM_DEG,
  STEADY_HOLD_S,
  STEADY_INFLOW_M3S,
  STEADY_MINE_ROLL_RADS,
  STEADY_POSE_DEG,
  STEADY_POSE_M,
  STEADY_POSE_S,
  type SimEvent,
  type SimEventKind,
} from "./events";
import {
  type Cell,
  type CellOpening,
  type DeckCellOpening,
  type DeckSea,
  headLevel,
  makeAirStep,
  makeCell,
  orifice,
} from "./flooding";
import {
  type HullModel,
  type Span,
  boxSlice,
  buildHull,
  hullHalfBreadth,
  hullSlice,
  sectionAt,
} from "./geometry";
import { type GirderState, girder, strengthProfile } from "./girder";
import { R_SIZE, R_VOL, integrateSlice, upInShip } from "./hydrostatics";
import {
  type DriftPath,
  headingAt,
  headwayOf,
  headwayRun,
  pathAt,
  pathOf,
  speedAt,
} from "./headway";
import { type MassModel, buildMass, massOf } from "./mass";
import { bombOpenings, hasBigBomb, hasBlast, holdsRealBlast } from "./bomb";
import { holdsRealMine, mineOpenings } from "./mine";
import { floorAt, floorTopNear, seabedSlopeNear } from "./seabed";
import type { BodyPose, SimFrame, SimTrack, TrackHole } from "./track";
import { GROUP_RELOCK_S, lockGroups, stormOf } from "./waves";
import { rideWeight, waveRide } from "./waveRide";
import {
  type BlowTerms,
  CAPSIZED_DEG,
  type WaveVariant,
  type BlowAim,
  blowAim,
  blowStep,
  blowStruck,
  blowTerms,
  groupPassed,
  rogueGroup,
  rulePeakDeg,
  ruleRoll,
  swellFade,
  waveOpenings,
  waveSpots,
  waveStartT,
  withWave,
} from "./wave";

import { sandbarRun } from "../ships/sandbar";
import { meltRun } from "../ships/melt";
import { snagRun } from "../ships/snag";

// Local bindings: global lookups are slow inside test sandboxes (vm).
const { abs, cos, floor, max, min, sin } = Math;

/**
 * Running the night: build the ship, settle her, open the holes at t = 0
 * and step until both parts rest on the floor or 6:00 AM comes.
 */

export interface SimProbe {
  t: number;
  bodies: readonly Body[];
  /** Highest bending moment over strength (0 after the break), where. */
  girderUse: number;
  girderX: number;
  girderHogNm: number;
  /** Bending moment per hull station (N·m, + hogging) and the stations. */
  girderHog: Float64Array;
  stationX: Float64Array;
  /** Earth z of the lowest hull vertex of any body (m). */
  lowestZ: number;
}

export interface SimOptions {
  /** Stop at this shown time if she still floats (default 6:00 AM). */
  endT?: number;
  /** Called after every step (tools and calibration only). */
  probe?: (p: SimProbe) => void;
  /** Whether `spec.portholes` are open (default true). */
  portholesOpen?: boolean;
  /** The storm's heights (`spec.storm`): as it was, or scaled by
   *  STORM_SCALE (calmer 0.6, worse 1.25). Default "real". */
  storm?: "real" | "calmer" | "worse";
  /** Hatch covers properly clamped: no leak while intact, and they hold
   *  HATCH_TIGHT_FAIL_FACTOR times the head. Default false. */
  hatchesTight?: boolean;
  /**
   * Her topside damage: the deck openings of kind "vent" and "split" (the
   * Fitzgerald's broken vents and the split at her deck edge). Default
   * true; false leaves them out. Hull openings the run is given are not
   * touched: her real run's graze on Six Fathom Shoal (R14) is hull damage
   * and stays unless the run's openings drop it.
   */
  topsideDamage?: boolean;
  /** A grounding: adds each of `spec.shoalOpenings` the run's openings do
   *  not already hold (a real run may: the Fitzgerald's, R14). Default
   *  false. */
  shoal?: boolean;
  /** Every `kind: "door"` door shut (default false). */
  doorsClosed?: boolean;
  /** Engines stopped at the first event: no profile, no turn; she coasts
   *  with HEADWAY_STOP_HALF_LIFE_S (default false). */
  enginesStopped?: boolean;
  /** Drift by `headway.pathToSea` (the What if "blown out to sea"). */
  toSea?: boolean;
  /** The wave ship's wave (`spec.wave`): as it was, the smaller one, or
   *  from ahead (no roll rule). Default "real". */
  wave?: WaveVariant;
  /** How much water the firefighters pour (`spec.hoses`): a little (¼ of
   *  every rate), the real amount, or a lot (1½×): FIRE_WATER. Default
   *  "real". */
  fireWater?: FireWater;
  /** Open her sea cocks (`spec.seaCocks`): added to the run's openings.
   *  Default false. */
  seaCocks?: boolean;
  /** Her people aboard (`spec.troops`): false takes them off
   *  (`withoutTroops`). Default true. */
  troops?: boolean;
  /** Her extra ballast stowed (`spec.ballast`, the Vasa's What if "More
   *  ballast"): `withBallast`. Default false. */
  ballast?: boolean;
  /** The wind's gusts (`spec.heel.wind.gusts`): false leaves the steady
   *  breeze alone (`withoutGusts`). Default true. */
  gusts?: boolean;
  /** An airstrike story's fuel lines emptied and filled with CO2 (the
   *  Lexington's What if): no vapour blasts, so no fire, no abandon and
   *  no scuttling; her engines keep her way (`airstrikeRun`). Default
   *  false. */
  fuelPurged?: boolean;
  /** An airstrike story's aerial torpedoes: false leaves them out (only
   *  the bombs): no torpedo holes, so no cracked gasoline tanks, no
   *  vapour, no oil to move (`airstrikeRun`). Default true. (Not named
   *  `torpedoes`: the playback's start options use that name for a
   *  torpedo ship's hits.) */
  aerialTorpedoes?: boolean;
  /** An airstrike story's escort torpedoes that scuttled her: false leaves
   *  them out (`airstrikeRun`). Default true. */
  scuttle?: boolean;
  /** A tow story's seas calm (`spec.calmTow`, the Felicity Ace's What if
   *  "Calm seas on the tow"): no openings from the seas, the tow kept on,
   *  and the run ends at its shelter (`calmTowRun`). Default false. */
  calmTow?: boolean;
  /** A sandbar story's What ifs (`spec.sandbar`, the Queen Anne's
   *  Revenge's; `sandbarRun`, ships/sandbar.ts): in at high tide, in
   *  slowly, or round the bar by the channel. Default false. */
  highTide?: boolean;
  slowIn?: boolean;
  steerClear?: boolean;
}

/**
 * Her spec without the people she carries (`spec.troops`): their mass off
 * her displacement at their height, her KG recomputed (at her `lcg`, so
 * her trim is unchanged). A ship with none: as she is.
 */
export function withoutTroops(spec: ShipSpec): ShipSpec {
  const tr = spec.troops;
  if (!tr) return spec;
  const d = spec.displacementT - tr.massT;
  return {
    ...spec,
    displacementT: d,
    kg: (spec.displacementT * spec.kg - tr.massT * tr.z) / d,
    troops: undefined,
  };
}

/**
 * Her spec with her extra ballast stowed (`spec.ballast`, a What if): its
 * mass on her displacement at its height, her KG recomputed (at her `lcg`,
 * so her trim is unchanged), and the stone's own room taken out of its
 * space (that space's `permeability` the one her file worked out). A ship
 * with none: as she is.
 */
export function withBallast(spec: ShipSpec): ShipSpec {
  const b = spec.ballast;
  if (!b) return spec;
  const d = spec.displacementT + b.massT;
  return {
    ...spec,
    displacementT: d,
    kg: (spec.displacementT * spec.kg + b.massT * b.z) / d,
    compartments: spec.compartments.map((c) =>
      c.id === b.compartmentId ? { ...c, permeability: b.permeability } : c
    ),
    ballast: undefined,
  };
}

/** Her spec with the steady breeze alone (`SimOptions.gusts: false`). */
export function withoutGusts(spec: ShipSpec): ShipSpec {
  const wind = spec.heel?.wind;
  if (!wind?.gusts) return spec;
  return {
    ...spec,
    heel: { ...spec.heel, wind: { ...wind, gusts: undefined } },
  };
}

/**
 * An airstrike story's run (`spec.airstrike`, the Lexington's) as the
 * What ifs choose it: her spec and the run's openings without what a
 * choice takes away. No vapour (`fuelPurged`, or `aerialTorpedoes:
 * false`: the vapour came from the torpedoes' cracked gasoline tanks)
 * leaves out her blasts (their openings, torn bulkheads and explosions),
 * the fire's abandon (her boats), the scuttling, and her engines' loss
 * (her way is `keptWay`), and a run she survives ends at `shelter`.
 * `aerialTorpedoes: false` also leaves out the torpedo holes and the oil
 * moved across her. `scuttle: false` leaves out the escort's torpedoes
 * (their openings and every explosion from `scuttleT`). Any other ship:
 * as she is.
 */
export function airstrikeRun<O extends RunOpening>(
  spec: ShipSpec,
  openings: readonly O[],
  opts: Pick<SimOptions, "fuelPurged" | "aerialTorpedoes" | "scuttle">
): { spec: ShipSpec; openings: readonly O[] } {
  const a = spec.airstrike;
  if (!a) return { spec, openings };
  const torpedoes = opts.aerialTorpedoes !== false;
  const vapour = torpedoes && opts.fuelPurged !== true;
  const scuttled = vapour && opts.scuttle !== false;
  if (vapour && scuttled) return { spec, openings };
  const keep = (o: RunOpening) => {
    if (isDeckOpening(o)) return true;
    if (o.from === "torpedo") return torpedoes;
    // No vapour, no blasts, no fire: no magazines flooded against it.
    if (o.from === "blast" || o.from === "flood") return vapour;
    if (o.from === "scuttle") return scuttled;
    return true;
  };
  const muster = torpedoes ? spec.heel?.muster : undefined;
  const heel = spec.heel ? { ...spec.heel, muster } : undefined;
  return {
    spec: {
      ...spec,
      realNight: spec.realNight.filter(keep),
      doors: vapour
        ? spec.doors
        : spec.doors?.filter((d) => d.kind !== "damage"),
      scripted: vapour
        ? spec.scripted.filter(
            (e) => e.kind !== "explosion" || e.t < a.scuttleT
          )
        : [],
      heel:
        heel && Object.values(heel).some((v) => v !== undefined)
          ? heel
          : undefined,
      headway:
        vapour || !spec.headway
          ? spec.headway
          : { ...spec.headway, profile: a.keptWay },
      shelter: vapour ? spec.shelter : a.shelter,
    },
    openings: openings.filter(keep),
  };
}

/**
 * A tow story's run (`spec.calmTow`, the Felicity Ace's) as the What if
 * "Calm seas on the tow" chooses it: her openings from the seas (`from:
 * "sea"`) left out of the run's and her own, her way the tow kept on, and
 * a run she survives ends at the tow's shelter. Not chosen, or any other
 * ship: as she is.
 */
export function calmTowRun<O extends RunOpening>(
  spec: ShipSpec,
  openings: readonly O[],
  opts: Pick<SimOptions, "calmTow">
): { spec: ShipSpec; openings: readonly O[] } {
  const calm = spec.calmTow;
  if (!calm || opts.calmTow !== true) return { spec, openings };
  const keep = (o: RunOpening) => isDeckOpening(o) || o.from !== "sea";
  return {
    spec: {
      ...spec,
      realNight: spec.realNight.filter(keep),
      headway: spec.headway
        ? { ...spec.headway, path: calm.path }
        : spec.headway,
      shelter: calm.shelter,
    },
    openings: openings.filter(keep),
  };
}

/** A fire's water (`SimOptions.fireWater`). */
export type FireWater = "little" | "real" | "lot";

/** Each `FireWater` choice's factor on every hose's rate. */
export const FIRE_WATER: Readonly<Record<FireWater, number>> = {
  little: 0.25,
  real: 1,
  lot: 1.5,
};

const DEG = Math.PI / 180;
const SETTLE_S = 300;

/** A storm ship's What-if spot for her topside damage (the broken vents
 *  and the split at her deck edge). */
export const VENTS_SPOT = "vents";
/** A storm ship's What-if spot for grounding strip k (from 1) of `shoalOpenings`. */
export function shoalSpot(k: number): string {
  return `shoal-${k}`;
}

/** A torpedo ship's What-if spot for her later torpedo (`TorpedoSpec.finisher`). */
export const FINISHER_SPOT = "finisher";

/**
 * The spots a What-if offers. An iceberg ship: every compartment. A
 * torpedo ship: the main spaces along her length (a hit at a boiler room
 * also opens its starboard side bunker), aft to forward, then her later
 * torpedo (`FINISHER_SPOT`) if she has one (`spec.torpedo.finisher`). A
 * storm ship: each hatch (its deck opening's id, No. 1 first), her topside
 * damage (`VENTS_SPOT`) and each grounding strip (`shoalSpot(k)`). A
 * wave ship: what the wave smashes (`wave.spots`).
 */
export function whatIfSpots(spec: ShipSpec): string[] {
  if (spec.cause === "wave") return waveSpots(spec);
  // A fire's What if is the water and the sea cocks (`SimOptions`), no spots.
  // Nothing opened an adrift ship's hull (the Carnival Triumph): none.
  // The ice's squeeze (the Endurance): its What if is `iceLetsGo`.
  // The wind (the Vasa): her What if is her gunports, ballast and gusts.
  // An airstrike (the Lexington): her fuel lines, torpedoes and scuttling.
  // A car fire (the Felicity Ace): the fire, and the seas on the tow.
  // A sandbar (the Queen Anne's Revenge): the tide, her speed, her course.
  if (
    spec.cause === "fire" ||
    spec.cause === "adrift" ||
    spec.cause === "crushed" ||
    spec.cause === "gust" ||
    spec.cause === "airstrike" ||
    spec.cause === "carfire" ||
    spec.cause === "sandbar" ||
    spec.cause === "snag" ||
    spec.cause === "melt"
  )
    return [];
  if (spec.cause === "storm") {
    const deck = spec.deckOpenings ?? [];
    const spots = deck.filter((d) => d.kind === "hatch").map((d) => d.id);
    if (deck.some(isTopsideDamage) || spec.realNight.length > 0)
      spots.push(VENTS_SPOT);
    (spec.shoalOpenings ?? []).forEach((_, k) => spots.push(shoalSpot(k + 1)));
    return spots;
  }
  const spots = spec.compartments
    .filter(
      (c) =>
        (spec.cause !== "torpedo" && spec.cause !== "mine") ||
        !c.span ||
        c.span.side === "centre"
    )
    .map((c) => c.id);
  if (spec.cause === "torpedo" && spec.torpedo?.finisher)
    spots.push(FINISHER_SPOT);
  return spots;
}

/**
 * The openings of a What-if run: the real damage where there was some.
 * Any number of spots may be chosen for every ship. A wave ship's are her
 * chosen spots' (`wave`: from ahead, only the forward ones).
 */
export function whatIfOpenings(
  spec: ShipSpec,
  ids: readonly string[],
  wave: WaveVariant = "real"
): RunOpening[] {
  if (spec.cause === "wave") return waveOpenings(spec, ids, wave);
  // A fire's openings are her own (cargo ports and doors on her side,
  // open that day) whatever is chosen: her What if is `SimOptions`. So
  // are the ice's (the Endurance's seams, opened by the squeeze), and an
  // airstrike's (the Lexington's: her What if is `SimOptions`, which
  // `airstrikeRun` reads), and a car fire's (the Felicity Ace's Day-14
  // openings: `calmTowRun` and `fireNeverStartsSpec` take them out).
  if (
    spec.cause === "fire" ||
    spec.cause === "crushed" ||
    spec.cause === "airstrike" ||
    spec.cause === "carfire" ||
    spec.cause === "sandbar" ||
    spec.cause === "snag" ||
    spec.cause === "melt"
  )
    return [...spec.realNight];
  // Adrift (the Carnival Triumph): nothing opens her hull, whatever is
  // chosen. Nor does the wind (the Vasa): her open gunports are her
  // `portholes`, opened by `portholesOpen`.
  if (spec.cause === "adrift" || spec.cause === "gust") return [];
  if (spec.cause === "storm") return stormOpenings(spec, ids);
  if (spec.cause === "torpedo")
    return spec.torpedo
      ? specOpenings(spec, spec.torpedo, ids)
      : torpedoOpenings(spec, ids);
  if (spec.cause === "mine") return mineOpenings(spec, whatIfSpots(spec), ids);
  // An air raid: the near misses always, the big bomb where chosen.
  if (spec.cause === "bomb") return bombOpenings(spec, ids);
  const out: Opening[] = [];
  const stages = holeStages(spec);
  for (const id of ids) {
    const comp = spec.compartments.find((c) => c.id === id);
    if (!comp) continue;
    const real = spec.realNight.filter((o) => realSpotOf(spec, o) === id);
    if (real.length > 0) out.push(...real);
    else if (spec.gash) {
      // A rocks ship's own tear (`spec.gash`) along the compartment's
      // middle; a collision ship's gash opens in her real hole's stages.
      for (const { t, share } of stages)
        out.push({
          compartmentId: id,
          areaM2: share === 1 ? spec.gash.areaM2 : spec.gash.areaM2 * share,
          zLow: spec.gash.zLow,
          zHigh: spec.gash.zHigh,
          x: (comp.fromX + comp.toX) / 2,
          side: spec.gash.side,
          ...(t > 0 ? { t } : {}),
        });
    } else
      out.push({
        compartmentId: id,
        areaM2: 0.2,
        zLow: 2.5,
        zHigh: 3.5,
        x: (comp.fromX + comp.toX) / 2,
        side: "starboard",
      });
  }
  return out;
}

/**
 * The What-if spot a real opening belongs to: its compartment, or for an
 * opening in a house above her hull (a superstructure box: the American
 * Heritage's deck 2 tier, torn by the Asphalt's stem) the compartment
 * under it, so choosing that compartment brings the whole real hole.
 */
function realSpotOf(spec: ShipSpec, o: Opening): string {
  if (spec.compartments.some((c) => c.id === o.compartmentId))
    return o.compartmentId;
  const under = spec.compartments.find((c) => o.x >= c.fromX && o.x <= c.toX);
  return under?.id ?? o.compartmentId;
}

/**
 * How a collision ship's real hole opens: each moment's share of its area
 * (the Empress's: 15% while the Storstad's bow is in it, the rest when she
 * backs out at 5 s), so a What-if gash elsewhere opens the same way. One
 * stage at 0 for any other ship, or a hole that opens all at once (the
 * Olympic's).
 */
function holeStages(spec: ShipSpec): { t: number; share: number }[] {
  const once = [{ t: 0, share: 1 }];
  if (spec.cause !== "collision") return once;
  const byT = new Map<number, number>();
  let total = 0;
  for (const o of spec.realNight) {
    const t = Math.max(0, o.t ?? 0);
    byT.set(t, (byT.get(t) ?? 0) + o.areaM2);
    total += o.areaM2;
  }
  if (total <= 0 || byT.size < 2) return once;
  return [...byT]
    .sort((a, b) => a[0] - b[0])
    .map(([t, area]) => ({ t, share: area / total }));
}

/**
 * A storm What-if: every deck opening of hers, in her order, a chosen
 * hatch as it was (leaking) and the rest `tight` (clamped: no leak, and
 * they hold `HATCH_TIGHT_FAIL_FACTOR` times the head); her topside damage
 * (vents and splits) and any hull damage of hers (`realNight`) if
 * `VENTS_SPOT` is chosen; and each chosen grounding strip. So her real ids give exactly
 * her real run, and none at all is her with every hatch tight and no
 * damage (`hatchesTight` and `topsideDamage: false`).
 */
/** Is a deck opening topside damage (a broken vent, a split)? */
function isTopsideDamage(d: DeckOpening): boolean {
  return d.kind === "vent" || d.kind === "split";
}

function stormOpenings(spec: ShipSpec, ids: readonly string[]): RunOpening[] {
  const chosen = new Set(ids);
  const vents = chosen.has(VENTS_SPOT);
  const out: RunOpening[] = [];
  for (const d of spec.deckOpenings ?? []) {
    if (d.kind === "hatch")
      out.push(chosen.has(d.id) ? d : { ...d, tight: true });
    else if (!isTopsideDamage(d) || vents) out.push(d);
  }
  const shoal = spec.shoalOpenings ?? [];
  // Her hull damage that is not a grounding strip comes with the vents;
  // each strip is its own spot (a real run may hold them: R14).
  if (vents) out.push(...spec.realNight.filter((o) => !shoal.includes(o)));
  shoal.forEach((o, k) => {
    if (chosen.has(shoalSpot(k + 1))) out.push(o);
  });
  return out;
}

/**
 * The What-if spots that give a ship's real damage: an iceberg ship's
 * compartments the iceberg opened; for a torpedo ship her own
 * `torpedo.realSpots`, else the one spot where the real hit lands (the hit
 * moved there is the real afternoon); for a storm ship every hatch (none
 * was tight) and her topside damage; for a wave ship every spot.
 */
export function whatIfRealIds(spec: ShipSpec): string[] {
  if (spec.cause === "wave") return waveSpots(spec);
  if (
    spec.cause === "fire" ||
    spec.cause === "adrift" ||
    spec.cause === "crushed" ||
    spec.cause === "gust" ||
    spec.cause === "airstrike" ||
    spec.cause === "carfire" ||
    spec.cause === "sandbar" ||
    spec.cause === "snag" ||
    spec.cause === "melt"
  )
    return [];
  // An air raid's real spot: where the big bomb struck.
  if (spec.cause === "bomb") return spec.bomb ? [spec.bomb.spot] : [];
  if (spec.cause === "storm") {
    // Every hatch, her topside damage, and each grounding strip her real
    // run holds.
    const shoal = spec.shoalOpenings ?? [];
    return whatIfSpots(spec).filter((id) => {
      if (!id.startsWith("shoal-")) return true;
      const o = shoal[Number(id.slice(6)) - 1];
      return o !== undefined && spec.realNight.includes(o);
    });
  }
  if (spec.cause !== "torpedo" && spec.cause !== "mine")
    return [...new Set(spec.realNight.map((o) => realSpotOf(spec, o)))];
  if (spec.torpedo) return [...spec.torpedo.realSpots];
  const real = JSON.stringify(spec.realNight);
  const spot = whatIfSpots(spec).find(
    (id) => JSON.stringify(whatIfOpenings(spec, [id])) === real
  );
  return spot ? [spot] : [];
}

/** Seconds between a torpedo ship's hits (several chosen spots). */
export const HIT_STAGGER_S = 3;

/**
 * Shown time hit k of n lands (aft first): the first at the first event,
 * the rest a few seconds apart after it, and the sim opens hit k's holes
 * then (`whatIfOpenings`). Deterministic; one hit lands at 0.
 */
export function hitTimeS(k: number, n: number): number {
  return n > 1 ? k * HIT_STAGGER_S : 0;
}

/**
 * Where each torpedo of a torpedo ship's run strikes (the ship-frame x of
 * its own hole in her side, the first opening of its hit), one per chosen
 * spot that lands one, aft first. Not a torpedo ship: none. The real
 * spot's is her real hit's (`realNight`'s first hole). A ship with her own
 * hits (`spec.torpedo`): each hit's x (`torpedoHits`), aft first.
 */
export function torpedoHitXs(spec: ShipSpec, ids: readonly string[]): number[] {
  if (spec.cause !== "torpedo" && spec.cause !== "mine") return [];
  if (spec.torpedo)
    return plannedHits(spec, spec.torpedo, ids)
      .map((h) => h.x)
      .sort((a, b) => a - b);
  const xs: number[] = [];
  for (const id of whatIfSpots(spec)) {
    if (!ids.includes(id)) continue;
    const hole = hullOpenings(whatIfOpenings(spec, [id])).find(
      (o) => o.side === "starboard" && (o.t ?? 0) === 0
    );
    if (hole) xs.push(hole.x);
  }
  return xs.sort((a, b) => a - b);
}

/** One torpedo of a run: where it strikes (ship-frame x) and when (shown s). */
export interface TorpedoHit {
  x: number;
  t: number;
  side: "port" | "starboard";
  /** Her later torpedo (`FINISHER_SPOT`). */
  finisher: boolean;
}

/**
 * Every torpedo of a run, in landing order. A ship with her own hits
 * (`spec.torpedo`): one per chosen spot, on her side, at its time. Else
 * (the Lusitania): `torpedoHitXs`, aft first, hit k at `hitTimeS(k, n)`
 * on her starboard side. Not a torpedo ship: none.
 */
export function torpedoHits(
  spec: ShipSpec,
  ids: readonly string[]
): TorpedoHit[] {
  if (spec.cause !== "torpedo") return [];
  if (spec.torpedo) {
    const side = spec.torpedo.side;
    return plannedHits(spec, spec.torpedo, ids).map((h) => ({
      x: h.x,
      t: h.t,
      side,
      finisher: h.finisher,
    }));
  }
  const xs = torpedoHitXs(spec, ids);
  return xs.map((x, k) => ({
    x,
    t: hitTimeS(k, xs.length),
    side: "starboard",
    finisher: false,
  }));
}

interface PlannedHit {
  /** The compartment it strikes. */
  comp: Compartment;
  x: number;
  t: number;
  finisher: boolean;
}

/**
 * A `spec.torpedo` ship's hits for chosen spots, in landing order: one per
 * chosen compartment spot (repeats and unknown ids add none) at
 * `hitX[id]`, else the compartment's middle, ordered along her length by
 * `order` and hit k landing k·staggerS after the first; then her later
 * torpedo if `FINISHER_SPOT` is chosen, at `finisher.spotId` and
 * `finisher.t`. Sorted by time (stable), so a finisher that came early
 * would still land in its turn.
 */
function plannedHits(
  spec: ShipSpec,
  torpedo: TorpedoSpec,
  ids: readonly string[]
): PlannedHit[] {
  const chosen = new Set(ids);
  const spots = whatIfSpots(spec);
  const xOf = (c: Compartment) => torpedo.hitX?.[c.id] ?? (c.fromX + c.toX) / 2;
  const comps: Compartment[] = [];
  for (const id of spots) {
    if (id === FINISHER_SPOT || !chosen.has(id)) continue;
    const c = spec.compartments.find((k) => k.id === id);
    if (c) comps.push(c);
  }
  const along = comps.map((comp) => ({ comp, x: xOf(comp) }));
  along.sort((a, b) => (torpedo.order === "fwd-first" ? b.x - a.x : a.x - b.x));
  const hits: PlannedHit[] = along.map((h, k) => ({
    ...h,
    t: k * torpedo.staggerS,
    finisher: false,
  }));
  const fin = torpedo.finisher;
  const finComp =
    fin && chosen.has(FINISHER_SPOT)
      ? spec.compartments.find((c) => c.id === fin.spotId)
      : undefined;
  if (fin && finComp)
    hits.push({ comp: finComp, x: xOf(finComp), t: fin.t, finisher: true });
  return hits.sort((a, b) => a.t - b.t);
}

/**
 * A `spec.torpedo` ship's What-if openings: each hit's hole (`hole`), its
 * `lengthM` centred on the hit's x and split across every compartment on
 * her struck side it overlaps, the area shared by overlap length (a hole
 * across a bulkhead opens both spaces). A compartment is on her struck
 * side if it spans her full breadth or is a wing on that side; each piece
 * sits at the middle of its overlap, at least 0.5 m inside its
 * compartment. A hole that overlaps none (off her ends) opens the hit's own
 * compartment. Each piece opens at its hit's time (none at 0).
 */
function specOpenings(
  spec: ShipSpec,
  torpedo: TorpedoSpec,
  ids: readonly string[]
): Opening[] {
  const { areaM2, zLow, zHigh, lengthM } = torpedo.hole;
  const side = torpedo.side;
  const struck = spec.compartments.filter(
    (c) => !c.span || c.span.side === side
  );
  const out: Opening[] = [];
  for (const h of plannedHits(spec, torpedo, ids)) {
    const lo = h.x - lengthM / 2;
    const hi = h.x + lengthM / 2;
    const pieces: { comp: Compartment; from: number; to: number }[] = [];
    for (const c of struck) {
      const from = max(lo, c.fromX);
      const to = min(hi, c.toX);
      if (to - from > X_EPS) pieces.push({ comp: c, from, to });
    }
    if (pieces.length === 0) pieces.push({ comp: h.comp, from: lo, to: hi });
    const total = pieces.reduce((s, p) => s + (p.to - p.from), 0);
    for (const p of pieces) {
      const c = p.comp;
      const mid = (p.from + p.to) / 2;
      const o: Opening = {
        compartmentId: c.id,
        areaM2: (areaM2 * (p.to - p.from)) / total,
        zLow,
        zHigh,
        x: min(c.toX - 0.5, max(c.fromX + 0.5, mid)),
        side,
      };
      out.push(h.t > 0 ? { ...o, t: h.t } : o);
    }
  }
  return out;
}

/**
 * A torpedo What-if: the real hit moved to each chosen compartment. The
 * real hit is read relative to its own compartment (the one beside the
 * first side bunker it opened): each opening keeps its area, heights and
 * time and goes as many compartments forward or aft of the chosen one as
 * it was of the real one. There it goes into the starboard side bunker, if
 * that compartment has one and the opening was in a bunker or is the
 * torpedo's own hole in the side shell (t = 0: it cannot reach a room
 * behind a bunker without opening the bunker); else into the compartment
 * itself (the second explosion, inside). So the real compartment gives the
 * real afternoon, and a hit in a boiler room always opens its starboard
 * bunker and the room behind it.
 */
function torpedoOpenings(
  spec: ShipSpec,
  compartmentIds: readonly string[]
): Opening[] {
  const comps = spec.compartments;
  const spots = whatIfSpots(spec);
  const byId = new Map(comps.map((c) => [c.id, c]));
  const wingOf = (main: Compartment) =>
    comps.find(
      (c) =>
        c.span?.side === "starboard" &&
        c.fromX < main.toX - X_EPS &&
        c.toX > main.fromX + X_EPS
    );
  /** The main compartment a compartment is part of (a bunker's room). */
  const spotOf = (id: string): number => {
    const c = byId.get(id);
    if (!c) return -1;
    if (!c.span || c.span.side === "centre") return spots.indexOf(id);
    return spots.findIndex((m) => {
      const k = byId.get(m) as Compartment;
      return k.fromX < c.toX - X_EPS && k.toX > c.fromX + X_EPS;
    });
  };
  const real = spec.realNight;
  const firstWing =
    real.find(
      (o) =>
        (o.t ?? 0) <= 0 && byId.get(o.compartmentId)?.span?.side === "starboard"
    ) ?? real[0];
  if (!firstWing) return [];
  const anchor = spotOf(firstWing.compartmentId);
  const anchorComp = byId.get(spots[anchor]) as Compartment;
  /** The real hit moved to spot `id` (its openings at their own times). */
  const movedTo = (id: string): Opening[] => {
    const out: Opening[] = [];
    const at = spots.indexOf(id);
    if (at < 0) return out;
    const shift =
      ((byId.get(id) as Compartment).fromX +
        (byId.get(id) as Compartment).toX -
        anchorComp.fromX -
        anchorComp.toX) /
      2;
    for (const o of real) {
      const k = at + spotOf(o.compartmentId) - anchor;
      if (k < 0 || k >= spots.length) continue;
      const main = byId.get(spots[k]) as Compartment;
      const inWing = byId.get(o.compartmentId)?.span?.side === "starboard";
      const shell = (o.t ?? 0) <= 0;
      const into = ((inWing || shell) && wingOf(main)) || main;
      const x = min(into.toX - 0.5, max(into.fromX + 0.5, o.x + shift));
      out.push({ ...o, compartmentId: into.id, x, side: "starboard" });
    }
    return out;
  };
  const hits = compartmentIds.map((id) => {
    const open = movedTo(id);
    const hole = open.find((o) => o.side === "starboard" && (o.t ?? 0) === 0);
    return { open, x: hole ? hole.x : null };
  });
  // Hit k of n (aft first) lands hitTimeS(k, n) after the first: each of
  // its openings that much later (one hit: its own times, untouched).
  const xs = hits
    .flatMap((h) => (h.x === null ? [] : [h.x]))
    .sort((a, b) => a - b);
  const out: Opening[] = [];
  for (const h of hits) {
    const lag = h.x === null ? 0 : hitTimeS(xs.indexOf(h.x), xs.length);
    for (const o of h.open)
      out.push(lag > 0 ? { ...o, t: (o.t ?? 0) + lag } : o);
  }
  return out;
}

interface World {
  spec: ShipSpec;
  hull: HullModel;
  mass: MassModel;
  bodies: Body[];
  compCapacity: number[];
  realT: number;
  t: number;
  nextFrameT: number;
  fast: boolean;
  broken: boolean;
  breakX: number | null;
  brokeAtT: number | null;
  sankAtT: number | null;
  flickerAtT: number | null;
  lightsOut: boolean;
  steadyFor: number;
  steady: boolean;
  scriptedNext: number;
  /** Her scripted events play this much later (`scriptedFromFirstHit`). */
  scriptedShift: number;
  funnelFallen: boolean[];
  fired: Set<string>;
  events: SimEvent[];
  frames: SimFrame[];
  done: boolean;
  outcome: SimTrack["outcome"];
  /** A ram run's struck ship ended floated with her water still rising
   *  (`SimTrack.stillFilling`). */
  stillFilling: boolean;
  endT: number;
  girderState: GirderState;
  strength: Float64Array;
  forecastle: { x: number; z: number } | null;
  bridge: { x: number; z: number } | null;
  probe?: (p: SimProbe) => void;
  /** Settling before the collision (s left), and the holes to open then
   *  (`i` the compartment, or with `box` the superstructure box). */
  settleLeft: number;
  pending: RunHole[];
  /** Openings that open later (shown seconds), soonest first. */
  timed: (RunHole & { t: number })[];
  /** A `spec.torpedo` ship's later hits (shown s, soonest first) still to
   *  land, and the next one's number (`torpedo-hit` index). */
  hitTimes: number[];
  nextHit: number;
  /** An air raid's magazine blast still to come (shown s), or null: its
   *  `explosion` event. */
  blastAt: number | null;
  /** Forward way (none for the Titanic), lost for good at the first touch. */
  headway: ShipSpec["headway"];
  wayLost: boolean;
  /** Steady way: real time she went under (her way decays from then). */
  wayLostAt: number | null;
  /** Density of the water (kg/m³). */
  rho: number;
  /** Deck openings: the storm they see, and every one (for the events). */
  sea: DeckSea | null;
  deck: DeckCellOpening[];
  pendingDeck: { i: number; o: DeckCellOpening }[];
  /** Wave groups (index in spec.storm.groups) still to re-lock on her. */
  relock: number[];
  /** Real time her bow went under (her ride fades from then), or null. */
  bowUnderRealT: number | null;
  /** The way down plays this many times faster than real (`descentTimeScale`). */
  descentScale: number;
  /** The pumps (m³/s) and the depth in a space past which they stop (m). */
  pumps: number;
  pumpDepth: number;
  /** Bulkhead doors open this run (`doorsClosed` shuts the watertight ones). */
  doors: readonly BulkheadDoor[];
  /** The ice's hold (`spec.iceGrip`, a rule), or null: see `stepIceGrip`. */
  grip: IceGrip | null;
  /** Weight still to come off her (`spec.cargoOff`), soonest first. */
  cargoOff: CargoOff[];
  /** Her drift path this run (`headway.path` or `pathToSea`), or null. */
  path: DriftPath | null;
  /** A seabed or a drift path: her earth x, y held once her way is lost
   *  on the floor (no sway, no slide). */
  holdOnFloor: boolean;
  /** The rest aground has begun: shown time runs `agroundScale` slower. */
  aground: boolean;
  agroundScale: number;
  /** The floor under an earth x, y (the seabed's, or the flat floor). */
  floor: FloorFn;
  /** Some box has an `id`: frames carry `boxWater`. */
  namedBoxes: boolean;
  /** Her storm's groups before any lock (her rogue wave's included), for
   *  the re-lock. */
  rawGroups: readonly WaveGroup[];
  /** The wave's roll rule (`spec.wave`, a rule), or null (none, or from
   *  ahead): its peak (rad), and once begun its start (real s) and the
   *  roll it began from; `done` once it has let go. */
  rule: {
    peak: number;
    t0: number;
    roll0: number;
    on: boolean;
    done: boolean;
  } | null;
  /** The wave's blow (`spec.wave.blow`, physics), or null (none): its
   *  terms for the run's variant, and once it has begun its start (real s)
   *  and peak moment (N·m, + to starboard; null until then). */
  blow: { terms: BlowTerms; t0: number; aim: BlowAim | null } | null;
  /** `capsized` has fired: shown time runs `capsizeScale` slower. */
  capsized: boolean;
  capsizeScale: number;
  /** The real wave's box flood (`spec.wave.boxFlood`, a rule): each box's
   *  index and its fill and pace; empty for any other run. */
  boxFlood: { k: number; fill: number; fromU: number; toU: number }[];
  /** The hoses (`spec.hoses`): each one's box cells (indices into the
   *  whole body's `boxes`: the named boxes, or their rooms on the hose's
   *  side), its rate this run (m³/s) and its times. */
  hoses: { boxes: number[]; m3s: number; fromT: number; toT: number }[];
  /** Lapse physics (`spec.lapsePhysics`): the shown second of a clock
   *  second, for the track; null: the run's time is shown time. */
  shown: ((clockS: number) => number) | null;
  /** The run's holes for the track (`SimTrack.holes`), each one's opening
   *  (the object a cell holds, wherever a break moves it) and where it was
   *  last found, for the frames' `holeM3s` (read only: no physics). */
  holes: TrackHole[];
  holeOpenings: CellOpening[];
  holeAt: { body: Body; cell: Cell }[];
}

/**
 * The ice's hold on her (`spec.iceGrip`) as a run keeps it: the pace and
 * the release (shown s); `released` once it has let go; her settled pose
 * the pace is added to (`base`: roll and pitch, and the point on her
 * floating waterline at midships, ship frame `p`, earth `e`), taken at the
 * first held step; the current sub-step (clock s, adaptive), the openings
 * it last saw, and her pumps' times on her clock.
 */
interface IceGrip {
  pace: NonNullable<ShipSpec["iceGrip"]>["pace"];
  releaseT: number;
  released: boolean;
  base: {
    roll: number;
    pitch: number;
    p: [number, number, number];
    e: [number, number, number];
  } | null;
  h: number;
  opened: number;
  pumpsClock: readonly [number, number] | null;
  /** `iceGrip.sternHold`, and the hinge while the floe holds her stern
   *  (from the release): its ship and earth points, her held roll, and
   *  when it lets go (shown s, or her pitch in rad). */
  sternHold: NonNullable<ShipSpec["iceGrip"]>["sternHold"];
  stern: {
    p: [number, number, number];
    e: [number, number, number];
    roll: number;
    untilT: number;
    pitch: number;
  } | null;
}

/** A hole in compartment `i`, or in box `box` (`spec.superstructure`). */
interface RunHole {
  i: number;
  box?: number;
  o: Cell["openings"][number];
}

/** The whole body's cell a hole opens into (before any break). */
function cellFor(body: Body, p: RunHole): Cell {
  return p.box === undefined
    ? hullCellFor(body.cells, p.i, p.o)
    : (body.boxes.find((c) => c.boxIndex === p.box && inBand(c, p.o.y)) ??
        body.boxes[p.box]);
}

/**
 * The cell of compartment i an opening opens into: under a tween deck or
 * the room over it on its side (`tweenDeck`), by its middle height; the
 * compartment's own cell for every other ship.
 */
function hullCellFor(
  cells: readonly Cell[],
  i: number,
  o: Cell["openings"][number]
): Cell {
  return cells.find((c) => c.comp === i && holdsOpening(c, o)) ?? cells[i];
}

/** Does a hull cell hold the opening (its cut and room, if any)? */
function holdsOpening(c: Cell, o: Cell["openings"][number]): boolean {
  const clip = c.slice.clip;
  if (!clip) return true;
  const z = (o.zLow + o.zHigh) / 2;
  if (clip.zHi !== undefined && z > clip.zHi) return false;
  if (clip.zLo !== undefined && z < clip.zLo) return false;
  return inBand(c, o.y);
}

/** Is ship-frame y in the cell's room (`Slice.band`; any y without one)? */
function inBand(c: Cell, y: number): boolean {
  const band = c.slice.band;
  return !band || (y >= band[0] && y <= band[1]);
}

/** A box's rooms' y ranges (`superstructure[i].rooms`), starboard first;
 *  null for a box of one room. */
function roomBands(
  bx: ShipSpec["superstructure"][number]
): (readonly [number, number])[] | null {
  const walls = bx.rooms?.wallsY;
  if (!walls || walls.length === 0) return null;
  return bandsOf(walls);
}

/** Rooms' y ranges between fore-and-aft walls at `wallsY`, starboard
 *  first (the outer ones run to her side). */
function bandsOf(wallsY: readonly number[]): (readonly [number, number])[] {
  const edges = [-Infinity, ...wallsY, Infinity];
  return edges.slice(0, -1).map((lo, i) => [lo, edges[i + 1]] as const);
}

/** Her slow step (s): the sim's, or a small boat's own (`smallCraft`). */
function slowStep(spec: ShipSpec): number {
  return spec.smallCraft?.stepS ?? SIM_STEP_S;
}

/**
 * A fast step played at `scale` times real time (s): a tenth of a shown
 * second, but never longer than a small boat's own step (`smallCraft`).
 */
function scaledStep(spec: ShipSpec, scale: number): number {
  return min(FAST_STEP_S * scale, spec.smallCraft?.stepS ?? Infinity);
}

/** Settle her level before the collision, then open the holes at t = 0. */
function settle(w: World): void {
  const body = w.bodies[0];
  const dt = slowStep(w.spec);
  if (w.spec.heel?.wind)
    stepFloat(
      body,
      dt,
      false,
      0,
      0,
      -Infinity,
      null,
      PUMP_DEPTH_M,
      // The steady breeze only: her gusts come after the first event.
      windHeel(w.spec, body.yaw, body.roll)
    );
  else stepFloat(body, dt, false, 0);
  w.settleLeft -= dt;
  if (w.settleLeft > 0) return;
  body.vx = 0;
  body.vz = 0;
  body.wp = 0;
  body.wr = 0;
  body.x = 0;
  body.y = 0;
  for (const c of body.cells.concat(body.boxes)) c.water = 0;
  if (body.air) body.all.forEach((c, i) => (body.air!.mass[i] = c.cap));
  for (const p of w.pending) cellFor(body, p).openings.push(p.o);
  for (const p of w.pendingDeck) body.cells[p.i].deck.push(p.o);
  if (body.deckWater) body.deckWater.vol.fill(0);
  if (w.path) onPath(w, body, 0);
  updateBounds(body);
  // Replace the placeholder frame with the settled ship at t = 0.
  w.frames[0] = frame(w);
  w.nextFrameT = SLOW_FRAME_S;
}

function cellOpening(
  hull: HullModel,
  o: Opening,
  box?: ShipSpec["superstructure"][number]
): Cell["openings"][number] {
  const zMid = (o.zLow + o.zHigh) / 2;
  // A box's side: the deck's breadth, or its own if narrower.
  const deck = box ? sectionAt(hull, o.x).hb : null;
  const hb = deck
    ? min(
        deck[deck.length - 1] + (box!.overhangM ?? 0),
        box!.halfBreadthM ?? Infinity
      )
    : hullHalfBreadth(hull, o.x, zMid);
  return {
    x: o.x,
    y: (o.side === "port" ? 1 : -1) * hb,
    zLow: o.zLow,
    zHigh: o.zHigh,
    area: o.areaM2,
  };
}

const X_EPS = 1e-6;

/** The cell's transverse range at a height where the hull is hb wide. */
function yRange(span: Span | undefined, hb: number): [number, number] {
  if (!span) return [-hb, hb];
  if (span.side === "centre") {
    const h = min(hb, span.y);
    return [-h, h];
  }
  if (span.side === "port") return [span.y, max(hb, span.y)];
  return [-max(hb, span.y), -span.y];
}

/** A cell's transverse range where the hull is hb wide (span or band). */
function sliceYRange(
  s: { span?: Span; band?: readonly [number, number] },
  hb: number
): [number, number] {
  if (s.band) return [max(-hb, s.band[0]), min(hb, s.band[1])];
  return yRange(s.span, hb);
}

/**
 * Bulkhead tops water can spill over: every pair of cells end to end (a's
 * forward end on b's after end, a bulkhead at both), over the breadth they
 * share at the top (all of it for two full-breadth cells).
 */
function linksOf(
  hull: HullModel,
  cells: Cell[],
  spillBreadth?: number
): SpillLink[] {
  const links: SpillLink[] = [];
  // Her own share of the breadth water spills across (`spillBreadth`):
  // the spill's SPILL_BREADTH scaled to it.
  const scale = spillBreadth === undefined ? 1 : spillBreadth / SPILL_BREADTH;
  for (let i = 0; i < cells.length; i += 1)
    for (let j = i + 1; j < cells.length; j += 1) {
      for (const [ia, ib] of [
        [i, j],
        [j, i],
      ]) {
        const a = cells[ia];
        const b = cells[ib];
        if (abs(a.slice.xTo - b.slice.xFrom) > X_EPS) continue;
        if (!a.fwdWall || !b.aftWall) continue;
        // The space under a tween deck spills nowhere (its top is the
        // deck); tween rooms spill over the bulkhead tops beside them.
        if (a.slice.clip?.zHi !== undefined || b.slice.clip?.zHi !== undefined)
          continue;
        const hb = hullHalfBreadth(hull, a.slice.xTo, a.fwdTopZ - 0.05);
        let breadth: number;
        let y = 0;
        if (!a.slice.span && !b.slice.span && !a.slice.band && !b.slice.band)
          breadth = 2 * hb;
        else {
          const ra = sliceYRange(a.slice, hb);
          const rb = sliceYRange(b.slice, hb);
          const lo = max(ra[0], rb[0]);
          const hi = min(ra[1], rb[1]);
          breadth = hi - lo;
          y = (lo + hi) / 2;
        }
        if (breadth <= 0) continue;
        links.push({
          a: ia,
          b: ib,
          x: a.slice.xTo,
          topZ: a.fwdTopZ,
          y,
          breadth: breadth * scale,
        });
      }
    }
  return links;
}

/** Where two spans meet across a longitudinal bulkhead (y), or null. */
function boundary(a: Span, b: Span): number | null {
  const one = (p: Span, q: Span): number | null => {
    if (p.side === "centre" && q.side === "port" && p.y === q.y) return p.y;
    if (p.side === "centre" && q.side === "starboard" && p.y === q.y)
      return -p.y;
    if (p.side === "port" && q.side === "starboard" && p.y === 0 && q.y === 0)
      return 0;
    return null;
  };
  return one(a, b) ?? one(b, a);
}

/**
 * Cells side by side (overlapping in x, their spans meeting at a
 * longitudinal bulkhead) with coal doors between them. The area is the
 * larger of what either cell declares, for the length they share.
 */
function crossesOf(hull: HullModel, cells: Cell[]): CrossLink[] {
  const out: CrossLink[] = [];
  for (let i = 0; i < cells.length; i += 1)
    for (let j = i + 1; j < cells.length; j += 1) {
      const a = cells[i];
      const b = cells[j];
      if (a.cross <= 0 && b.cross <= 0) continue;
      const sa = a.slice.span;
      const sb = b.slice.span;
      if (!sa || !sb) continue;
      const y = boundary(sa, sb);
      if (y === null) continue;
      const x0 = max(a.slice.xFrom, b.slice.xFrom);
      const x1 = min(a.slice.xTo, b.slice.xTo);
      if (x1 - x0 <= X_EPS) continue;
      const lenA = a.slice.xTo - a.slice.xFrom;
      const lenB = b.slice.xTo - b.slice.xFrom;
      const area = max(
        (a.cross * (x1 - x0)) / lenA,
        (b.cross * (x1 - x0)) / lenB
      );
      if (area <= 0) continue;
      const x = (x0 + x1) / 2;
      out.push({
        a: i,
        b: j,
        area,
        x,
        y,
        z: sectionAt(hull, x).zb + CROSS_DOOR_Z_M,
      });
    }
  return out;
}

/**
 * Full-breadth stand-ins over every stretch of wing and centre cells, and
 * of spaces cut at a tween deck (for the cut quantities that do not add up
 * across a longitudinal bulkhead or a deck).
 */
function cutsOf(hull: HullModel, cells: Cell[]): Cell[] {
  const spanned = cells.filter((c) => c.slice.span || c.slice.clip);
  if (spanned.length === 0) return [];
  const xs = Array.from(
    new Set(spanned.flatMap((c) => [c.slice.xFrom, c.slice.xTo]))
  ).sort((p, q) => p - q);
  const out: Cell[] = [];
  for (let k = 0; k < xs.length - 1; k += 1) {
    const m = (xs[k] + xs[k + 1]) / 2;
    if (!spanned.some((c) => c.slice.xFrom < m && c.slice.xTo > m)) continue;
    out.push(
      makeCell(
        hullSlice(hull, xs[k], xs[k + 1]),
        -2,
        false,
        0,
        0,
        false,
        false,
        1
      )
    );
  }
  return out;
}

/** Every hull vertex of [xFrom, xTo] with the length of hull it stands for. */
function floorPoints(
  hull: HullModel,
  xFrom: number,
  xTo: number
): Float64Array {
  const s = hullSlice(hull, xFrom, xTo);
  const out: number[] = [];
  for (let i = 0; i < s.n; i += 1) {
    if (s.fullA[i] <= 0) continue;
    const dx =
      ((i < s.n - 1 ? s.xs[i + 1] : s.xs[i]) -
        (i > 0 ? s.xs[i - 1] : s.xs[i])) /
      2;
    if (dx <= 0) continue;
    for (let v = 0; v < s.nv; v += 1)
      out.push(s.xs[i], s.ys[i * s.nv + v], s.zs[i * s.nv + v], dx);
  }
  return Float64Array.from(out);
}

/** Earth z of the body's lowest hull vertex. */
function lowestZ(b: Body): number {
  const [nx, ny, nz] = upOf(b);
  const p = b.floorPts;
  let lo = Infinity;
  for (let k = 0; k < p.length; k += 4)
    lo = min(lo, b.z + nx * p[k] + ny * p[k + 1] + nz * p[k + 2]);
  return lo;
}

function makeBody(
  w: {
    spec: ShipSpec;
    hull: HullModel;
    mass: MassModel;
    doors?: readonly BulkheadDoor[];
  },
  part: Body["part"],
  cells: Cell[],
  boxes: Cell[]
): Body {
  let xFrom = Infinity;
  let xTo = -Infinity;
  for (const c of cells) {
    xFrom = min(xFrom, c.slice.xFrom);
    xTo = max(xTo, c.slice.xTo);
  }
  const light = massOf(w.mass, xFrom, xTo);
  // Her wreck's rest rule: per part after a break (`wreckParts`), else
  // `wreck`, else none (the 1.0 rest).
  const parts = w.spec.wreckParts;
  const rule =
    part === "bow" && parts?.bow
      ? parts.bow
      : part === "stern" && parts?.stern
        ? null
        : w.spec.wreck;
  return {
    part,
    xFrom,
    xTo,
    cells,
    boxes,
    all: cells.concat(boxes),
    links: linksOf(w.hull, cells, w.spec.spillBreadth),
    crosses: crossesOf(w.hull, cells),
    doors: doorLinks(w.doors, w.spec.compartments, cells),
    cuts: cutsOf(w.hull, cells),
    lightMass: light.mass,
    lightCx: light.cx,
    lightCy: w.spec.tcg ?? 0,
    lightCz: w.spec.kg,
    lightIyy: light.iyy,
    beam: w.spec.beam,
    depth: w.spec.depth,
    rho: w.spec.waterDensity ?? RHO,
    x: 0,
    y: 0,
    z: -w.spec.draught,
    pitch: 0,
    roll: 0,
    yaw: 0,
    vx: 0,
    vz: 0,
    wp: 0,
    wr: 0,
    wy: 0,
    gx: light.cx,
    gy: 0,
    gz: w.spec.kg,
    mass: light.mass,
    an: 0,
    alpha: 0,
    inflow: 0,
    netFlow: 0,
    flowAvg: Infinity,
    mode: "float",
    top: 0,
    bottom: 0,
    steadyFor: 0,
    frozen: false,
    contactP: [0, 0, 0],
    contactE: [0, 0, 0],
    contactT: 0,
    contactPitch: 0,
    restPitch: 0,
    restRoll: 0,
    contactD0: 0,
    seated: false,
    sternFirst: false,
    pivotDrag: w.spec.pivotDrag === true,
    rollZeta: w.spec.rollZeta,
    ploughM: w.spec.bowPloughM ?? BOW_PLOUGH_M,
    crushM: w.spec.smallCraft?.sternCrushM ?? STERN_CRUSH_M,
    floorPts: floorPoints(w.hull, xFrom, xTo),
    floorK:
      (light.mass * GRAV) /
      (2 *
        max(1, xTo - xFrom) *
        (w.spec.smallCraft?.floorSinkM ?? FLOOR_SINK_M)),
    grounded: false,
    touchBow: false,
    touchStern: false,
    wreck: rule
      ? {
          rest: rule.restDeg * DEG,
          min: rule.minListDeg * DEG,
        }
      : null,
    capsized: false,
    keelUnder: false,
    capsize:
      part === "stern" && parts?.stern?.capsize
        ? parts.stern.restDeg * DEG
        : null,
    capsizeRate: (parts?.stern?.rollDegS ?? STERN_CAPSIZE_DEG_S) * DEG,
    floorN: 0,
    floorX: new Float64Array(0),
    floorF: new Float64Array(0),
    deckWater: null,
    ...(w.spec.boxWaterAtSide ? { boxWaterAtSide: true } : {}),
    ...(w.spec.seabed ? seabedOf(w.spec, xFrom, xTo, w.hull) : {}),
    ...(w.spec.trappedAir ? { air: airOf(w.spec, cells, boxes) } : {}),
  };
}

/** Water still moving through a body's `drains` (m³/s) above which she is
 *  not steady: seepage between rooms lists her on for hours. */
const STEADY_DRAIN_M3S = 1e-4;

/** Length of a box's floor or door opening piece (m) along it. */
const DRAIN_PIECE_M = 10;

/**
 * Her boxes' floor openings (`superstructure[i].drainM2`) and the doors
 * between a box's rooms (`rooms.doorM2`), as point openings (`crossFlow`).
 * A floor's area goes in pieces at most DRAIN_PIECE_M long along the box
 * at each of its `drainY` (default the centre line), from the room there
 * down into the box it stands on (a box whose top is its floor, holding
 * that x and y; its room there) or else the hull compartment at that x
 * (the one whose span holds y; over a tween deck, its room holding y). A
 * wall's doors go in pieces along it at the floor. `hullCells`,
 * `boxCells`: the whole body's (tween rooms and box rooms included);
 * indices into `Body.all` (hull cells first).
 */
function drainsOf(
  spec: ShipSpec,
  hull: HullModel,
  hullCells: readonly Cell[],
  boxCells: readonly Cell[]
): DrainLink[] {
  const out: DrainLink[] = [];
  const boxes = spec.superstructure;
  const nCells = hullCells.length;
  const roomAt = (k: number, y: number) =>
    boxCells.findIndex((c) => c.boxIndex === k && inBand(c, y));
  boxes.forEach((bx, k) => {
    const len = bx.toX - bx.fromX;
    const parts = Math.max(1, Math.ceil(len / DRAIN_PIECE_M - 1e-9));
    const area = bx.drainM2 ?? 0;
    const ys = bx.drainY && bx.drainY.length > 0 ? bx.drainY : [0];
    const walls = bx.rooms && bx.rooms.doorM2 > 0 ? bx.rooms.wallsY : [];
    for (let p = 0; p < parts; p += 1) {
      const x = bx.fromX + (len * (p + 0.5)) / parts;
      const z = bx.baseZ ?? spec.sheerZ(x);
      const deckHb = sectionAt(hull, x).hb;
      const hb = deckHb[deckHb.length - 1];
      if (area > 0)
        for (const y of ys) {
          const from = roomAt(k, y);
          if (from < 0) continue;
          const under = boxes.findIndex(
            (o, j) =>
              j !== k &&
              abs(o.topZ - z) < 0.05 &&
              x >= o.fromX &&
              x <= o.toX &&
              abs(y) <= min(hb, o.halfBreadthM ?? Infinity)
          );
          let b = under >= 0 ? roomAt(under, y) : -1;
          if (b >= 0) b += nCells;
          else
            b = hullCells.findIndex((c) => {
              // Under a tween deck: the room over it takes the water.
              if (c.slice.clip?.zHi !== undefined) return false;
              if (x < c.slice.xFrom || x > c.slice.xTo) return false;
              if (c.slice.span) {
                const [lo, hi] = yRange(c.slice.span, Infinity);
                if (y < lo || y > hi) return false;
              }
              return inBand(c, y);
            });
          if (b < 0) continue;
          out.push({
            a: nCells + from,
            b,
            area: area / parts / ys.length,
            x,
            y,
            z,
          });
        }
      // The doors in each wall between two rooms, where she is that wide.
      for (const y of walls) {
        if (abs(y) >= hb) continue;
        const a = roomAt(k, y - 1e-6);
        const b = roomAt(k, y + 1e-6);
        if (a < 0 || b < 0 || a === b) continue;
        out.push({
          a: nCells + a,
          b: nCells + b,
          area: (bx.rooms as NonNullable<typeof bx.rooms>).doorM2 / parts,
          x,
          y,
          z,
        });
      }
    }
  });
  return out;
}

/**
 * Her tween decks' openings (`Compartment.tweenDeck`), as point openings
 * at the deck (`crossFlow`), in pieces at most DRAIN_PIECE_M long along
 * the space: down from each room into the space under the deck at the
 * room's middle (`downM2PerM`), and across each wall between two rooms
 * (`doorM2PerM`). Indices into `cells` (the whole body's hull cells).
 */
function tweenLinksOf(
  spec: ShipSpec,
  hull: HullModel,
  cells: readonly Cell[]
): DrainLink[] {
  const out: DrainLink[] = [];
  spec.compartments.forEach((comp, i) => {
    const td = comp.tweenDeck;
    if (!td) return;
    const rooms: number[] = [];
    cells.forEach((c, j) => {
      if (c.comp === i && c.slice.clip?.zLo !== undefined) rooms.push(j);
    });
    const from = cells[i].slice.xFrom;
    const len = cells[i].slice.xTo - from;
    if (len <= 0) return;
    const parts = Math.max(1, Math.ceil(len / DRAIN_PIECE_M - 1e-9));
    const piece = len / parts;
    for (let p = 0; p < parts; p += 1) {
      const x = from + piece * (p + 0.5);
      const hb = hullHalfBreadth(hull, x, td.z);
      if (hb <= 0) continue;
      for (const r of rooms) {
        const band = cells[r].slice.band as readonly [number, number];
        const lo = max(-hb, band[0]);
        const hi = min(hb, band[1]);
        if (hi - lo <= 0 || td.downM2PerM <= 0) continue;
        out.push({
          a: r,
          b: i,
          area: (td.downM2PerM * piece * (hi - lo)) / (2 * hb),
          x,
          y: (lo + hi) / 2,
          z: td.z,
        });
      }
      if (td.doorM2PerM > 0)
        for (const y of td.wallsY) {
          if (abs(y) >= hb) continue;
          const a = rooms.find((r) => inBand(cells[r], y - 1e-6));
          const b = rooms.find((r) => inBand(cells[r], y + 1e-6));
          if (a === undefined || b === undefined || a === b) continue;
          out.push({ a, b, area: td.doorM2PerM * piece, x, y, z: td.z });
        }
    }
  });
  return out;
}

/**
 * The hoses of a run (`spec.hoses`), their rates by `opts.fireWater`:
 * each into its named boxes' cells (`boxCells`, the whole body's), in a
 * box with rooms only the rooms reaching the hose's side.
 */
function hosesOf(
  spec: ShipSpec,
  opts: SimOptions,
  boxCells: readonly Cell[]
): World["hoses"] {
  const factor = FIRE_WATER[opts.fireWater ?? "real"];
  return (spec.hoses ?? []).map((h) => ({
    boxes: h.into.flatMap((id) => {
      const k = spec.superstructure.findIndex((s) => s.id === id);
      if (k < 0) throw new Error(`${spec.id}: hose "${h.id}" into "${id}"`);
      const out: number[] = [];
      boxCells.forEach((c, j) => {
        if (c.boxIndex !== k) return;
        const band = c.slice.band;
        if (!band || (h.side === "port" ? band[1] > 0 : band[0] < 0))
          out.push(j);
      });
      return out;
    }),
    m3s: h.m3s * factor,
    fromT: h.fromT,
    toT: h.toT,
  }));
}

/** Is a hose pouring at shown time t? */
function hoseOn(h: World["hoses"][number], t: number): boolean {
  return h.m3s > 0 && t >= h.fromT && t < h.toT;
}

/**
 * The hoses' water this step (`Body.hoseIn`): each hose on now pours its
 * rate into its boxes, shared by the room each has left; only into the
 * whole hull afloat (after a break nothing is aimed at the halves).
 */
function pourHoses(w: World): void {
  const b = w.bodies[0];
  if (w.hoses.length === 0) return;
  if (w.broken || b.mode !== "float") {
    b.hoseIn = undefined;
    return;
  }
  const into = b.hoseIn ?? (b.hoseIn = new Float64Array(b.all.length));
  into.fill(0);
  const n = b.cells.length;
  for (const h of w.hoses) {
    if (!hoseOn(h, w.t)) continue;
    let room = 0;
    for (const k of h.boxes) room += max(0, b.boxes[k].cap - b.boxes[k].water);
    if (room <= 0) continue;
    for (const k of h.boxes)
      into[n + k] += (h.m3s * max(0, b.boxes[k].cap - b.boxes[k].water)) / room;
  }
}

/** A trapped-air ship's cells' air (`spec.trappedAir`), each at the surface. */
function airOf(spec: ShipSpec, cells: Cell[], boxes: Cell[]) {
  const leakM2 = (spec.trappedAir as NonNullable<ShipSpec["trappedAir"]>)
    .leakM2;
  const all = cells.concat(boxes);
  const leak = Float64Array.from(all, (c) =>
    max(0, (c.box ? leakM2.box : leakM2[spec.compartments[c.comp].kind]) ?? 0)
  );
  return makeTrappedAir(all, leak, makeAirStep(spec.waterDensity ?? RHO));
}

/** A seabed ship's floor lookup and the reach of her hull from its origin. */
function seabedOf(
  spec: ShipSpec,
  xFrom: number,
  xTo: number,
  hull: HullModel
): Pick<Body, "floorFn" | "floorReach" | "floorSlope"> {
  const pts = floorPoints(hull, xFrom, xTo);
  let reach = 0;
  for (let k = 0; k < pts.length; k += 4)
    reach = max(reach, Math.hypot(pts[k], pts[k + 1], pts[k + 2]));
  const seabed = spec.seabed as NonNullable<ShipSpec["seabed"]>;
  return {
    floorFn: (x, y) => floorAt(spec, x, y),
    floorReach: reach,
    floorSlope: (x, y) => seabedSlopeNear(seabed, x, y, FLOOR_MEMO_M),
  };
}

/** The floor's earth z the flat-floor code sees: the flat floor, or with a
 *  seabed the highest it comes within the body's reach (its contact then
 *  looks up each point). */
function floorFor(w: World, b: Body): number {
  return b.floorFn
    ? floorTopNear(w.spec, b.x, b.y, b.floorReach ?? 0)
    : -w.spec.seaDepthM;
}

/**
 * The heeling moment (N·m, + to starboard) of weight moved across her by
 * shown second t (`spec.heel.muster`): massT·g·(−y), ramped in linearly
 * from `fromT` to `toT`. A shift, not an added weight.
 */
function musterHeel(spec: ShipSpec, t: number): number {
  const m = spec.heel?.muster;
  if (!m || t <= m.fromT) return 0;
  const u = t >= m.toT ? 1 : (t - m.fromT) / (m.toT - m.fromT);
  return -u * m.massT * 1000 * GRAV * m.y;
}

/** Smoothstep on 0..1 (clamped). */
function smooth01(u: number): number {
  const v = u <= 0 ? 0 : u >= 1 ? 1 : u;
  return v * v * (3 - 2 * v);
}

/**
 * The wind's speed (knots) at shown second t (`spec.heel.wind`): the
 * steady breeze, or the strongest gust then (each a smoothstep rise from
 * the breeze to its top speed, a hold, and a smoothstep fall). Null t: the
 * breeze alone (the settle). Exported for its test.
 */
export function windKnAt(
  wind: NonNullable<NonNullable<ShipSpec["heel"]>["wind"]>,
  t: number | null
): number {
  let kn = wind.kn;
  if (t === null || !wind.gusts) return kn;
  for (const g of wind.gusts) {
    const u = t - g.t;
    if (u <= 0) continue;
    const share =
      u < g.riseS
        ? smooth01(u / g.riseS)
        : u < g.riseS + g.holdS
          ? 1
          : 1 - smooth01((u - g.riseS - g.holdS) / g.fallS);
    kn = max(kn, wind.kn + (g.kn - wind.kn) * share);
  }
  return kn;
}

/**
 * The wind's heeling moment (`spec.heel.wind`, N·m, + to starboard) on a
 * hull heading `yaw`, heeled `roll`, at shown second t (null: the settle,
 * the breeze alone): ½ ρ_air C_d A V(t)² · cos β |cos β| · h, β the wind's
 * angle off her beam (cos β = sin α, α its bearing from her bow), times
 * cosⁿ(roll) with her `heelPower` n, 0 past her beam ends (her sails in
 * the sea; no factor without a `heelPower`). Exported for its test.
 */
export function windHeel(
  spec: ShipSpec,
  yaw: number,
  roll: number,
  t: number | null = null
): number {
  const wind = spec.heel?.wind;
  if (!wind) return 0;
  const v = windKnAt(wind, t) * KNOT_MS;
  const s = sin(wind.fromDeg * DEG - yaw);
  const m =
    0.5 *
    AIR_DENSITY *
    wind.cd *
    wind.areaM2 *
    v *
    v *
    s *
    abs(s) *
    wind.leverM;
  // Past her beam ends her sails and side are in the sea: no wind on them.
  return wind.heelPower === undefined
    ? m
    : m * Math.pow(max(0, cos(roll)), wind.heelPower);
}

const pathBuf: [number, number, number, number] = [0, 0, 0, 0];

/** Is she still carried along her drift path (before its end, way kept)? */
function onTheWay(w: World): boolean {
  const p = w.path;
  return p !== null && !w.wayLost && w.t < p[p.length - 1][0];
}

/** Place a floating body on her drift path at shown second t. */
function onPath(w: World, b: Body, t: number): void {
  const p = pathAt(w.path as DriftPath, t, pathBuf);
  b.yaw = p[2];
  b.x = p[0];
  b.y = p[1];
}

/** A compartment's own walls: a bulkhead at an end unless it is the hull's. */
function wallAt(
  comps: readonly Compartment[],
  i: number,
  end: "aft" | "fwd"
): boolean {
  const c = comps[i];
  return comps.some((o, k) =>
    k === i
      ? false
      : end === "aft"
        ? abs(o.toX - c.fromX) < X_EPS
        : abs(o.fromX - c.toX) < X_EPS
  );
}

/**
 * Portholes as openings: each row in pieces at most PORTHOLE_PIECE_M long,
 * each piece in the outermost cell on its side at that x (the wing, if
 * there is one; the portholes are in its shell).
 */
function portholeOpenings(
  spec: ShipSpec,
  hull: HullModel
): { i: number; o: Cell["openings"][number] }[] {
  const out: { i: number; o: Cell["openings"][number] }[] = [];
  const comps = spec.compartments;
  for (const row of spec.portholes ?? []) {
    const sign = row.side === "port" ? 1 : -1;
    const cuts = new Set<number>([row.fromX, row.toX]);
    for (const c of comps)
      for (const x of [c.fromX, c.toX])
        if (x > row.fromX && x < row.toX) cuts.add(x);
    const xs = Array.from(cuts).sort((p, q) => p - q);
    for (let k = 0; k < xs.length - 1; k += 1) {
      const len = xs[k + 1] - xs[k];
      const parts = Math.ceil(len / PORTHOLE_PIECE_M - 1e-9);
      for (let p = 0; p < parts; p += 1) {
        const x = xs[k] + (len * (p + 0.5)) / parts;
        let best = -1;
        comps.forEach((c, ci) => {
          if (x < c.fromX || x > c.toX) return;
          if (!c.span) {
            if (best < 0) best = ci;
          } else if (c.span.side === row.side && !row.inboard) best = ci;
          else if (c.span.side === "centre" && (best < 0 || !comps[best].span))
            best = ci;
        });
        if (best < 0) continue;
        const z = row.followsSheer
          ? row.z + spec.sheerZ(x) - spec.sheerZ((row.fromX + row.toX) / 2)
          : row.z;
        out.push({
          i: best,
          o: {
            x,
            y: sign * hullHalfBreadth(hull, x, z),
            zLow: z - (row.heightM ?? PORTHOLE_HEIGHT_M) / 2,
            zHigh: z + (row.heightM ?? PORTHOLE_HEIGHT_M) / 2,
            area: (row.openM2PerM * len) / parts,
          },
        });
      }
    }
  }
  return out;
}

/**
 * The run's deck openings as cells' openings, by the What-if's options:
 * tight hatch covers (`tight`, or every hatch with `hatchesTight`) leak
 * nothing and hold HATCH_TIGHT_FAIL_FACTOR times the head; without
 * topside damage the vents and splits are left out. A hatch is numbered by its place
 * among the ship's own hatches (No. 1 first).
 */
/** The deck bay at ship x, or −1. */
function bay(deck: DeckWater | null, x: number): number {
  if (!deck) return -1;
  for (let i = 0; i < deck.n; i += 1)
    if (x >= deck.x0[i] && x < deck.x1[i]) return i;
  return -1;
}

function deckOpenings(
  spec: ShipSpec,
  list: readonly DeckOpening[],
  opts: SimOptions,
  deck: DeckWater | null
): { i: number; o: DeckCellOpening }[] {
  const out: { i: number; o: DeckCellOpening }[] = [];
  const hatchIds = (spec.deckOpenings ?? [])
    .filter((d) => d.kind === "hatch")
    .map((d) => d.id);
  let hatch = 0;
  for (const d of list) {
    if (d.kind === "hatch") hatch += 1;
    if (isTopsideDamage(d) && opts.topsideDamage === false) continue;
    const i = spec.compartments.findIndex((c) => c.id === d.compartmentId);
    if (i < 0) continue;
    const tight =
      d.kind === "hatch" && (d.tight === true || opts.hatchesTight === true);
    const failHead =
      d.failHeadM === undefined
        ? Infinity
        : d.failHeadM * (tight ? HATCH_TIGHT_FAIL_FACTOR : 1);
    const own = hatchIds.indexOf(d.id);
    out.push({
      i,
      o: {
        x: d.x,
        y: d.y,
        z: d.z,
        area: tight ? 0 : d.areaM2,
        failHead,
        failedArea: d.failedAreaM2 ?? d.areaM2,
        failed: false,
        openT: d.t ?? 0,
        hatch: d.kind === "hatch" ? (own >= 0 ? own + 1 : hatch) : 0,
        // A split is in the side shell, under the deck edge: the deck's
        // water runs past it; hatches and vents stand in it.
        onDeck: d.kind !== "split",
        bay: bay(deck, d.x),
        row:
          deck !== null &&
          abs(d.y) < 1e-6 &&
          bay(deck, d.x) >= 0 &&
          abs(deck.xm[bay(deck, d.x)] - d.x) < 0.02,
      },
    });
  }
  return out;
}

function buildWorld(
  spec: ShipSpec,
  given: readonly RunOpening[],
  opts: SimOptions,
  shown: World["shown"] = null
): World {
  // Hull openings, and deck openings: the run's own if it has any, else
  // the ship's.
  const openings: Opening[] = [];
  const deckGiven: DeckOpening[] = [];
  for (const o of given)
    if (isDeckOpening(o)) deckGiven.push(o);
    else openings.push(o);
  // The run's own holes (`SimTrack.holes`): these, and the shoal's strips.
  const givenHoles = openings.length;
  // Her sea cocks, opened on purpose (`spec.seaCocks`), with the option.
  if (opts.seaCocks && spec.seaCocks) openings.push(...spec.seaCocks);
  // Her casings, part of her (`spec.casings`): in every run.
  if (spec.casings) openings.push(...spec.casings);
  const deckList = deckGiven.length > 0 ? deckGiven : (spec.deckOpenings ?? []);
  const hull = buildHull(spec);
  const whole = hullSlice(hull, hull.xMin, hull.xMax);
  const fullArea = new Float64Array(hull.n);
  for (let i = 0; i < hull.n; i += 1) {
    // Stations of the whole slice are the hull's own (plus none between).
    let k = 0;
    let best = Infinity;
    for (let j = 0; j < whole.n; j += 1) {
      const d = abs(whole.xs[j] - hull.xs[i]);
      if (d < best) {
        best = d;
        k = j;
      }
    }
    fullArea[i] = whole.fullA[k];
  }
  const boxSlices = spec.superstructure.map((s) =>
    boxSlice(
      hull,
      spec.sheerZ,
      s.fromX,
      s.toX,
      s.topZ,
      s.halfBreadthM,
      s.baseZ,
      s.overhangM
    )
  );
  const mass = buildMass(spec, hull, fullArea, boxSlices);
  const cells = spec.compartments.map((c, i) =>
    makeCell(
      hullSlice(
        hull,
        c.fromX,
        c.toX,
        c.span,
        c.tweenDeck ? { zHi: c.tweenDeck.z } : undefined
      ),
      i,
      false,
      c.aftBulkheadTopZ,
      c.fwdBulkheadTopZ,
      wallAt(spec.compartments, i, "aft"),
      wallAt(spec.compartments, i, "fwd"),
      c.permeability ?? PERMEABILITY[c.kind],
      c.crossFlowM2 ?? 0
    )
  );
  // The pumps: her own (`pumpsM3s`, every hull space, any depth) or the
  // 1.0 ones (the machinery spaces, under PUMP_DEPTH_M).
  const ownPumps = spec.pumpsM3s !== undefined;
  spec.compartments.forEach((c, i) => {
    cells[i].pumped =
      c.pumped ?? (ownPumps || c.kind === "boiler" || c.kind === "engine");
    if (c.burstM2 !== undefined) cells[i].burst = c.burstM2;
  });
  // Tween decks (`tweenDeck`, the sim's own): the rooms over each cut
  // space, after every compartment's own cell (which keeps index i).
  spec.compartments.forEach((c, i) => {
    const td = c.tweenDeck;
    if (!td) return;
    for (const band of bandsOf(td.wallsY))
      cells.push(
        makeCell(
          hullSlice(hull, c.fromX, c.toX, c.span, { zLo: td.z, band }),
          i,
          false,
          c.aftBulkheadTopZ,
          c.fwdBulkheadTopZ,
          wallAt(spec.compartments, i, "aft"),
          wallAt(spec.compartments, i, "fwd"),
          c.permeability ?? PERMEABILITY[c.kind],
          0
        )
      );
  });
  const boxes = boxSlices.map((s, k) =>
    makeCell(s, -1, true, 0, 0, false, false, BOX_PERMEABILITY, 0, k)
  );
  // A rocks ship's door was opened by hand on her real night ([SaS]): a
  // What if that is not her whole real damage keeps it shut. Each real
  // hole is matched by its compartment and x, not by identity (a copied
  // list of the same holes is her real night).
  const doors = openDoors(
    spec.doors,
    opts.doorsClosed === true ||
      (spec.cause === "rocks" &&
        !spec.realNight.every((o) =>
          openings.some(
            (p) => p.compartmentId === o.compartmentId && p.x === o.x
          )
        )),
    spec.cause === "bomb"
      ? holdsRealBlast(spec, openings)
      : spec.cause !== "mine" || holdsRealMine(spec, openings)
  );
  // Rooms side by side in a box (`rooms`, the sim's own): its first room
  // in the box's place, the others after every box.
  const rooms: Cell[] = [];
  spec.superstructure.forEach((s, k) => {
    roomBands(s)?.forEach((band, r) => {
      const room = makeCell(
        boxSlice(
          hull,
          spec.sheerZ,
          s.fromX,
          s.toX,
          s.topZ,
          s.halfBreadthM,
          s.baseZ,
          s.overhangM ?? 0,
          band
        ),
        -1,
        true,
        0,
        0,
        false,
        false,
        BOX_PERMEABILITY,
        0,
        k
      );
      if (r === 0) boxes[k] = room;
      else rooms.push(room);
    });
  });
  // A small boat's spaces are solved more closely (`smallCraft`).
  if (spec.smallCraft)
    for (const c of cells.concat(boxes, rooms))
      c.levelTol = spec.smallCraft.levelTolM3;
  const ctx = { spec, hull, mass, doors };
  const body = makeBody(ctx, "whole", cells, boxes.concat(rooms));
  // Her boxes' floor openings (`drainM2`) to the spaces under them, and
  // the doors between rooms.
  const drains = drainsOf(spec, hull, cells, body.boxes).concat(
    tweenLinksOf(spec, hull, cells)
  );
  if (drains.length > 0) body.drains = drains;
  // Green water on her open deck: the whole hull's (a break ends it).
  body.deckWater = makeDeckWater(spec, hull);

  // The grounding's strips, each once (a ship's real run may hold them).
  const hullOpenings = opts.shoal
    ? openings.concat(
        (spec.shoalOpenings ?? []).filter((o) => !openings.includes(o))
      )
    : openings;
  // Each into its compartment, or into the box it names (`superstructure[i].id`).
  const all = hullOpenings
    .map((o, n) => {
      const hole = n < givenHoles || n >= openings.length;
      const i = spec.compartments.findIndex((c) => c.id === o.compartmentId);
      const k =
        i >= 0
          ? -1
          : spec.superstructure.findIndex((s) => s.id === o.compartmentId);
      return k >= 0
        ? {
            t: o.t ?? 0,
            i,
            box: k,
            o: cellOpening(hull, o, spec.superstructure[k]),
            hole,
            side: o.side,
          }
        : { t: o.t ?? 0, i, o: cellOpening(hull, o), hole, side: o.side };
    })
    .filter((p) => p.i >= 0 || p.box !== undefined);
  const pending: RunHole[] = all
    .filter((p) => p.t <= 0)
    .map((p) =>
      p.box === undefined ? { i: p.i, o: p.o } : { i: p.i, box: p.box, o: p.o }
    );
  const timed = all.filter((p) => p.t > 0).sort((a, b) => a.t - b.t);
  // A ship with her own hits: each later time her holes open is a torpedo
  // (each hit's pieces share its time), numbered on from the first event's.
  // An air raid: the big bomb's strike (her near misses are not hits).
  const bombAt = spec.bomb?.hitT;
  const hitTimes = spec.torpedo
    ? [...new Set(timed.map((p) => p.t))].sort((a, b) => a - b)
    : spec.cause === "bomb" &&
        bombAt !== undefined &&
        hasBigBomb(spec, hullOpenings)
      ? [bombAt]
      : [];
  const nextHit = all.some((p) => p.t <= 0) ? 2 : 1;
  if (opts.portholesOpen ?? true) pending.push(...portholeOpenings(spec, hull));
  // Hull openings and portholes at or forward of `ram.fromX` see the ram head.
  const ramX = spec.headway?.ram?.fromX;
  if (ramX !== undefined)
    for (const p of pending.concat(timed)) if (p.o.x >= ramX) p.o.ram = true;
  const pendingDeck = deckOpenings(spec, deckList, opts, body.deckWater);
  const holeList = all.filter((p) => p.hole);
  const variant = opts.wave ?? "real";
  const storm = stormOf(spec, variant) ?? null;
  const peak = rulePeakDeg(spec, variant);
  // A wave is the roll rule or the blow, never both or neither.
  const wv = spec.wave;
  if (
    wv &&
    (wv.blow
      ? wv.peakDeg !== undefined || wv.rollS !== undefined
      : wv.peakDeg === undefined || wv.rollS === undefined)
  )
    throw new Error(
      `${spec.id}: a wave has the roll rule (peakDeg, rollS) or a blow`
    );
  const terms = blowTerms(spec, variant, spec.waterDensity ?? RHO);
  // Her storm's groups as given, a wave ship's rogue wave the last.
  const rawGroups = withWave(spec.storm, spec, variant)?.groups ?? [];

  // Landmarks for the geometric events.
  const fwdBox = spec.superstructure
    .filter((s) => s.toX >= hull.xMax - 1)
    .sort((a, b) => b.toX - a.toX)[0];
  const longest = spec.superstructure
    .slice()
    .sort((a, b) => b.toX - b.fromX - (a.toX - a.fromX))[0];
  const boat = spec.decks.find((d) => d.name === "Boat");
  // A blackout on a compartment she does not have would never fire.
  const out = spec.blackout;
  if (out && !spec.compartments.some((c) => c.id === out.compartmentId))
    throw new Error(
      `${spec.id}: blackout.compartmentId "${out.compartmentId}" is none of hers`
    );
  // Her drift only in a run that reaches her power (`pathWhenOpen`).
  const when = spec.headway?.pathWhenOpen;
  const drifts =
    !when || hullOpenings.some((o) => when.includes(o.compartmentId));
  const sheerAt = (x: number) => spec.sheerZ(x) - spec.depth;
  const rocksMiss = spec.cause === "rocks" && hullOpenings.length === 0;
  // No blow at all: a rocks ship with no hole sails past, and a collision
  // ship's rammer with her steering working (`passBy`, the American
  // Heritage's What if) steams past without touching her.
  const noBlow = rocksMiss || spec.rammer?.passBy === true;
  const w: World = {
    spec,
    hull,
    mass,
    bodies: [body],
    compCapacity: spec.compartments.map((_, i) =>
      cells.reduce((v, c) => (c.comp === i ? v + c.cap : v), 0)
    ),
    realT: 0,
    t: 0,
    nextFrameT: 0,
    fast: false,
    broken: false,
    breakX: null,
    brokeAtT: null,
    sankAtT: null,
    flickerAtT: null,
    lightsOut: false,
    steadyFor: 0,
    steady: false,
    // A rocks ship's scripted events (her boats) follow her abandoning
    // ship, which only her drift brings (power lost on `pathWhenOpen`):
    // she does not lower boats while she sails on under her own power.
    // A ship whose rammer passes her by (`passBy`: the Andrea Doria's
    // "They pass the right way") is never hit, so lowers none either.
    scriptedNext:
      (spec.cause === "rocks" &&
        !(drifts && pathOf(spec.headway, opts) !== null)) ||
      (spec.cause === "collision" && spec.rammer?.passBy === true)
        ? spec.scripted.length
        : 0,
    // Counted from her first hit when it comes late (the U-boat alone).
    scriptedShift:
      spec.scriptedFromFirstHit && all.length > 0
        ? min(...all.map((p) => p.t))
        : 0,
    funnelFallen: spec.funnels.map(() => false),
    fired: new Set(),
    events: noBlow ? [] : [{ t: 0, realT: 0, kind: "collision" }],
    frames: [],
    done: false,
    outcome: "floated",
    stillFilling: false,
    endT: opts.endT ?? spec.endS ?? END_T,
    girderState: { hog: new Float64Array(0), worst: 0, worstX: 0, worstHog: 0 },
    strength: strengthProfile(hull.xs, spec.compartments),
    settleLeft: SETTLE_S,
    pending,
    timed,
    hitTimes,
    nextHit,
    blastAt:
      spec.bomb && hasBlast(spec, hullOpenings) ? spec.bomb.blastT : null,
    headway: headwayOf(spec.headway, opts),
    wayLost: false,
    wayLostAt: null,
    rho: spec.waterDensity ?? RHO,
    // A wave ship always sees her storm (her ride, her rogue wave's time).
    sea:
      pendingDeck.length > 0 || spec.wave
        ? { storm, scale: STORM_SCALE[opts.storm ?? "real"], t: 0 }
        : null,
    deck: pendingDeck.map((p) => p.o),
    pendingDeck,
    relock: rawGroups.flatMap((g, i) =>
      g.x === undefined || g.y === undefined ? [i] : []
    ),
    bowUnderRealT: null,
    descentScale: spec.descentTimeScale ?? DESCENT_TIME_SCALE,
    pumps: spec.pumpsM3s ?? PUMP_M3S,
    pumpDepth: ownPumps ? Infinity : PUMP_DEPTH_M,
    doors,
    grip: spec.iceGrip
      ? {
          pace: spec.iceGrip.pace,
          releaseT: spec.iceGrip.releaseT,
          released: false,
          base: null,
          h: GRIP_STEP_MIN_S,
          opened: 0,
          pumpsClock: spec.pumpsOn
            ? [
                storyClockS(spec, spec.pumpsOn.fromT),
                storyClockS(spec, spec.pumpsOn.toT),
              ]
            : null,
          sternHold: spec.iceGrip.sternHold,
          stern: null,
        }
      : null,
    cargoOff: [...(spec.cargoOff ?? [])].sort((a, b) => a.t - b.t),
    path: drifts ? pathOf(spec.headway, opts) : null,
    holdOnFloor: spec.seabed !== undefined || pathOf(spec.headway) !== null,
    aground: false,
    agroundScale: spec.agroundTimeScale ?? 1,
    floor: body.floorFn ?? (() => -spec.seaDepthM),
    namedBoxes: spec.superstructure.some((s) => s.id !== undefined),
    rawGroups,
    rule:
      peak === null
        ? null
        : { peak: peak * DEG, t0: 0, roll0: 0, on: false, done: false },
    blow: terms ? { terms, t0: 0, aim: null } : null,
    capsized: false,
    capsizeScale: spec.capsizeTimeScale ?? 1,
    boxFlood:
      variant === "real" && spec.wave?.boxFlood
        ? boxFloodOf(spec, spec.wave.boxFlood, hullOpenings)
        : [],
    hoses: hosesOf(spec, opts, body.boxes),
    shown,
    holes: holeList.map((p) => ({
      x: p.o.x,
      y: p.o.y,
      zLow: p.o.zLow,
      zHigh: p.o.zHigh,
      areaM2: p.o.area,
      t: p.t <= 0 ? 0 : shown === null ? p.t : shown(p.t),
      side: p.side,
      room: p.i,
      box: p.box ?? -1,
    })),
    holeOpenings: holeList.map((p) => p.o),
    holeAt: [],
    probe: opts.probe,
    forecastle: fwdBox
      ? { x: (fwdBox.fromX + fwdBox.toX) / 2, z: fwdBox.topZ }
      : null,
    bridge:
      longest && boat
        ? { x: longest.toX, z: boat.z + sheerAt(longest.toX) }
        : null,
  };
  // On a drift path she settles on its heading at the first event.
  if (w.path) body.yaw = pathAt(w.path, 0, pathBuf)[2];
  // A placeholder until she has settled, so a track is never empty.
  w.frames.push(frame(w));
  return w;
}

function emit(w: World, kind: SimEventKind, index?: number): void {
  const t = shownOf(w, w.t);
  const realT = shownOf(w, w.realT);
  w.events.push(
    index === undefined ? { t, realT, kind } : { t, realT, kind, index }
  );
}

/** A run's time (s) as the track shows it: itself, or under lapse
 *  physics her clock second's shown second. */
function shownOf(w: World, t: number): number {
  return w.shown === null ? t : w.shown(t);
}

function once(w: World, key: string, kind: SimEventKind, index?: number): void {
  if (w.fired.has(key)) return;
  w.fired.add(key);
  emit(w, kind, index);
}

/** Flickering lights: a fixed pattern of dips, from a hash of the time. */
function flicker(t: number): number {
  const k = floor(t * 6);
  const h = (((k * 2654435761) >>> 0) % 1000) / 1000;
  return h < 0.3 ? 0.15 + h : 0.85 + 0.15 * h;
}

function power(w: World): number {
  // Her emergency lighting after a blackout (`spec.blackout`), never dark.
  if (w.lightsOut) return w.spec.blackout?.emergencyLight ?? 0;
  if (w.flickerAtT === null) return 1;
  return flicker(w.t);
}

function poseOf(b: Body): BodyPose {
  return {
    part: b.part,
    x: b.x,
    y: b.y,
    z: b.z,
    pitch: b.pitch,
    roll: b.roll,
    yaw: b.yaw,
  };
}

function frame(w: World): SimFrame {
  const water = w.compCapacity.map(() => 0);
  let total = 0;
  for (const b of w.bodies) {
    for (const c of b.cells) {
      water[c.comp] += c.water;
      total += c.water;
    }
    for (const c of b.boxes) total += c.water;
  }
  const lead = w.bodies.find((b) => b.part === "stern") ?? w.bodies[0];
  // Her deck's green water while she is whole (the liners have none).
  const deck = w.broken ? null : w.bodies[0].deckWater;
  const boxWater = w.namedBoxes ? boxFill(w) : null;
  const pouring = !w.broken && w.bodies[0].mode === "float";
  const hoseM3s =
    w.hoses.length > 0
      ? w.hoses.map((h) => (pouring && hoseOn(h, w.t) ? h.m3s : 0))
      : null;
  return {
    t: shownOf(w, w.t),
    realT: shownOf(w, w.realT),
    bodies: w.bodies.map(poseOf),
    water: water.map((v, i) =>
      w.compCapacity[i] > 0 ? min(1, v / w.compCapacity[i]) : 0
    ),
    waterAboardT: (w.rho * total) / 1000,
    trimDeg: lead.pitch / DEG,
    listDeg: lead.roll / DEG,
    power: power(w),
    groundedParts: w.bodies
      .filter((b) => b.grounded || b.mode === "landing" || b.mode === "landed")
      .map((b) => b.part),
    ...(deck ? { deckWater: Array.from(deck.vol) } : {}),
    ...(boxWater ? { boxWater } : {}),
    ...(hoseM3s ? { hoseM3s } : {}),
    ...(w.holes.length > 0 ? { holeM3s: holeFlows(w) } : {}),
  };
}

/**
 * Each hole's sea inflow now (m³/s, + in, to 1e-3), a pure read of the
 * state: `seaInflow`'s orifice law over the opening's four strips, the
 * sea's head (plus the ram head on a `ram` opening) less the water's
 * inside its cell, at its body's pose. 0 until it opens (in no cell). A
 * ship with trapped air (`Body.air`) is read without the air's head (a
 * look, not the step's flow).
 */
function holeFlows(w: World): number[] {
  const out: number[] = [];
  for (let k = 0; k < w.holeOpenings.length; k += 1) {
    const o = w.holeOpenings[k];
    // Not open yet: in no cell (no search).
    if (w.holes[k].t > shownOf(w, w.t)) {
      out.push(0);
      continue;
    }
    let at: { body: Body; cell: Cell } | undefined = w.holeAt[k];
    if (!at || !w.bodies.includes(at.body) || !at.cell.openings.includes(o)) {
      at = undefined;
      for (const body of w.bodies) {
        const cell = body.all.find((c) => c.openings.includes(o));
        if (cell) {
          at = { body, cell };
          break;
        }
      }
      if (at) w.holeAt[k] = at;
    }
    out.push(at ? Math.round(holeFlow(at.body, at.cell, o) * 1000) / 1000 : 0);
  }
  return out;
}

function holeFlow(b: Body, c: Cell, o: CellOpening): number {
  const [nx, ny, nz] = upOf(b);
  const full = c.water >= c.cap;
  const inside = full ? headLevel(c) : c.water > 0 ? c.level : -Infinity;
  const strip = o.area / 4;
  const dyn = o.ram ? (b.ramHead ?? 0) : 0;
  let q = 0;
  for (let k = 0; k < 4; k += 1) {
    const z = o.zLow + ((o.zHigh - o.zLow) * (k + 0.5)) / 4;
    const ze = b.z + nx * o.x + ny * o.y + nz * z;
    const hs = max(0, -ze);
    const hi = max(0, inside - ze);
    if (hs <= 0 && hi <= 0) continue;
    q += orifice(strip, (dyn > 0 && hs > 0 ? hs + dyn : hs) - hi);
  }
  return q;
}

/** 0..1 fill per superstructure box (spec order), its parts summed. */
function boxFill(w: World): number[] {
  const water = w.spec.superstructure.map(() => 0);
  const cap = w.spec.superstructure.map(() => 0);
  for (const b of w.bodies)
    for (const c of b.boxes) {
      water[c.boxIndex] += c.water;
      cap[c.boxIndex] += c.cap;
    }
  return water.map((v, k) => (cap[k] > 0 ? min(1, v / cap[k]) : 0));
}

const splitBuf = new Float64Array(R_SIZE);

/** Split the whole ship at x into stern and bow. */
function breakUp(w: World, xRaw: number): void {
  const whole = w.bodies[0];
  let x = xRaw;
  for (const c of whole.cells) {
    if (abs(c.slice.xTo - x) < BREAK_SNAP_M && c.fwdWall) x = c.slice.xTo;
  }
  const [nx, ny, nz] = upInShip(whole.pitch, whole.roll);
  const sternCells: Cell[] = [];
  const bowCells: Cell[] = [];
  // Trapped air (`spec.trappedAir`): each cell's air goes with it; a cell
  // cut in two shares its air by the halves' air volumes.
  const air = whole.air;
  const airIn = new Map<Cell, number>();
  if (air) whole.all.forEach((c, i) => airIn.set(c, air.mass[i]));
  const shareAir = (c: Cell, aft: Cell, fwd: Cell) => {
    const m = airIn.get(c);
    if (m === undefined) return;
    const va = max(0, aft.cap - aft.water);
    const vf = max(0, fwd.cap - fwd.water);
    const f = va + vf > 0 ? va / (va + vf) : 0.5;
    airIn.set(aft, m * f);
    airIn.set(fwd, m * (1 - f));
  };
  for (const c of whole.cells) {
    if (c.slice.xTo <= x + 1e-6) sternCells.push(c);
    else if (c.slice.xFrom >= x - 1e-6) bowCells.push(c);
    else {
      const len = c.slice.xTo - c.slice.xFrom;
      const aft = makeCell(
        hullSlice(w.hull, c.slice.xFrom, x, c.slice.span, c.slice.clip),
        c.comp,
        false,
        c.aftTopZ,
        c.fwdTopZ,
        c.aftWall,
        false,
        c.perm,
        (c.cross * (x - c.slice.xFrom)) / len
      );
      const fwd = makeCell(
        hullSlice(w.hull, x, c.slice.xTo, c.slice.span, c.slice.clip),
        c.comp,
        false,
        c.aftTopZ,
        c.fwdTopZ,
        false,
        c.fwdWall,
        c.perm,
        (c.cross * (c.slice.xTo - x)) / len
      );
      if (c.water > 0) {
        let aftWater: number;
        if (c.water >= c.cap) aftWater = aft.cap;
        else {
          integrateSlice(aft.slice, nx, ny, nz, whole.z - c.level, splitBuf);
          aftWater = min(c.water, splitBuf[R_VOL] * c.perm, aft.cap);
        }
        aft.water = aftWater;
        fwd.water = min(fwd.cap, c.water - aftWater);
        aft.level = c.level;
        fwd.level = c.level;
      }
      aft.burst = c.burst;
      fwd.burst = c.burst;
      shareAir(c, aft, fwd);
      for (const o of c.openings) (o.x < x ? aft : fwd).openings.push(o);
      for (const o of c.deck) (o.x < x ? aft : fwd).deck.push(o);
      sternCells.push(aft);
      bowCells.push(fwd);
    }
  }
  const sternBoxes: Cell[] = [];
  const bowBoxes: Cell[] = [];
  // Each box cell (a room of one too), in the whole body's order.
  whole.boxes.forEach((c) => {
    const i = c.boxIndex;
    const s = w.spec.superstructure[i];
    if (s.toX <= x) sternBoxes.push(c);
    else if (s.fromX >= x) bowBoxes.push(c);
    else {
      const aft = makeCell(
        boxSlice(
          w.hull,
          w.spec.sheerZ,
          s.fromX,
          x,
          s.topZ,
          s.halfBreadthM,
          s.baseZ,
          s.overhangM ?? 0,
          c.slice.band
        ),
        -1,
        true,
        0,
        0,
        false,
        false,
        BOX_PERMEABILITY,
        0,
        i
      );
      const fwd = makeCell(
        boxSlice(
          w.hull,
          w.spec.sheerZ,
          x,
          s.toX,
          s.topZ,
          s.halfBreadthM,
          s.baseZ,
          s.overhangM ?? 0,
          c.slice.band
        ),
        -1,
        true,
        0,
        0,
        false,
        false,
        BOX_PERMEABILITY,
        0,
        i
      );
      const f = c.cap > 0 ? c.water / c.cap : 0;
      aft.water = f * aft.cap;
      fwd.water = f * fwd.cap;
      shareAir(c, aft, fwd);
      // A named box keeps its openings, each in the half it is in.
      for (const o of c.openings) (o.x < x ? aft : fwd).openings.push(o);
      sternBoxes.push(aft);
      bowBoxes.push(fwd);
    }
  });
  // The broken face is open to the sea, and the hull either side of it is
  // torn (shell, decks, bulkheads as the halves hinge and grind): every cell
  // with an end within BREAK_DAMAGE_M gets an opening there, the nearer the
  // larger, the cells at the face the whole BREAK_OPEN_FRACTION.
  const faceArea = (at: number) => {
    const tmp = hullSlice(w.hull, at - 0.5, at + 0.5);
    return tmp.fullA[0] * BREAK_OPEN_FRACTION;
  };
  const tear = (cell: Cell, end: number, stern: boolean) => {
    const d = abs(end - x);
    if (d > BREAK_DAMAGE_M) return;
    const sec = sectionAt(w.hull, end);
    let area = faceArea(end) * (1 - d / BREAK_DAMAGE_M);
    const sl = cell.slice;
    if (sl.span) {
      // A wing or centre cell: its share of the section at that end.
      const own = stern ? sl.fullA[sl.n - 1] : sl.fullA[0];
      const full = hullSlice(w.hull, end - 0.5, end + 0.5).fullA[0];
      area *= full > 0 ? min(1, own / full) : 0;
    }
    cell.openings.push({
      // Half a metre inside the cell (stern cells lie aft of their end).
      x: end + (stern ? -0.5 : 0.5),
      y: sl.cy,
      zLow: sec.zb,
      zHigh: sec.zt,
      area,
    });
  };
  for (const c of sternCells) tear(c, c.slice.xTo, true);
  for (const c of bowCells) tear(c, c.slice.xFrom, false);
  // No bulkhead at the broken face.
  for (const c of sternCells)
    if (abs(c.slice.xTo - x) < X_EPS) c.fwdWall = false;
  for (const c of bowCells)
    if (abs(c.slice.xFrom - x) < X_EPS) c.aftWall = false;

  const ctx = { spec: w.spec, hull: w.hull, mass: w.mass, doors: w.doors };
  const parts = [
    makeBody(ctx, "stern", sternCells, sternBoxes),
    makeBody(ctx, "bow", bowCells, bowBoxes),
  ];
  if (air)
    for (const p of parts)
      p.all.forEach((c, i) => {
        const m = airIn.get(c);
        if (m !== undefined && p.air) p.air.mass[i] = m;
      });
  const c = cos(whole.pitch);
  const s = sin(whole.pitch);
  for (const p of parts) {
    p.x = whole.x;
    p.y = whole.y;
    p.z = whole.z;
    p.pitch = whole.pitch;
    p.roll = whole.roll;
    p.yaw = whole.yaw;
    p.wp = whole.wp;
    p.wr = whole.wr;
    // Velocity of the part's own centre: v + ω × r in the x–z plane.
    const dx = p.lightCx - whole.gx;
    const dz = p.lightCz - whole.gz;
    const rx = c * dx + s * dz;
    const rz = -s * dx + c * dz;
    p.vx = whole.vx + whole.wp * rz;
    p.vz = whole.vz - whole.wp * rx;
    updateBounds(p);
  }
  w.bodies = parts;
  w.broken = true;
  w.breakX = x;
  w.brokeAtT = shownOf(w, w.t);
}

function landmarkUnder(
  b: Body,
  mark: { x: number; z: number } | null
): boolean {
  return mark !== null && earthZ(b, mark.x, 0, mark.z) < 0;
}

/** Events that read the ship's pose and water. */
function watch(w: World): void {
  const spec = w.spec;
  const wholeAfloat =
    !w.broken && w.bodies[0].mode === "float" && w.bodies[0].top > -0.5;
  // Historical events while she is afloat and in one piece.
  if (wholeAfloat) {
    const scripted = spec.scripted;
    while (
      w.scriptedNext < scripted.length &&
      scripted[w.scriptedNext].t + w.scriptedShift <=
        (spec.agroundTimeScale === undefined ? w.t : w.realT)
    ) {
      const e = scripted[w.scriptedNext];
      emit(w, e.kind, e.index);
      w.scriptedNext += 1;
      if (
        e.kind === "boat-lowered" &&
        !scripted.slice(w.scriptedNext).some((n) => n.kind === "boat-lowered")
      )
        emit(w, "last-boat", e.index);
    }
    const whole = w.bodies[0];
    if (landmarkUnder(whole, w.forecastle)) once(w, "fc", "forecastle-under");
    if (landmarkUnder(whole, w.bridge)) once(w, "br", "bridge-under");
    if (
      w.flickerAtT === null &&
      (whole.pitch / DEG >= LIGHTS_FLICKER_TRIM_DEG ||
        w.funnelFallen.some(Boolean))
    ) {
      w.flickerAtT = w.t;
      emit(w, "lights-flicker");
    }
    // The dynamos: the aftmost engine space flooded deep enough; or her
    // own blackout (`spec.blackout`): its space's water that deep.
    const comps = spec.compartments;
    const out = spec.blackout;
    let dyn = -1;
    if (out) dyn = comps.findIndex((c) => c.id === out.compartmentId);
    else
      for (let i = 0; i < comps.length; i += 1)
        if (comps[i].kind === "engine") {
          dyn = i;
          break;
        }
    // Her blackout at a time (`blackout.atT`, a rule: the Carnival
    // Triumph's engine-room fire stopped her generators).
    if (out?.atT !== undefined && !w.lightsOut && w.t >= out.atT) {
      w.lightsOut = true;
      emit(w, "lights-out");
    }
    // Her blackout by list (`blackout.listDeg`, a rule).
    if (
      out?.listDeg !== undefined &&
      !w.lightsOut &&
      listOf(whole.roll) > out.listDeg * DEG
    ) {
      w.lightsOut = true;
      emit(w, "lights-out");
    }
    // Keel up (a wave ship): the rule let her go past CAPSIZED_DEG, or
    // physics took her there.
    if (
      spec.wave &&
      !w.rule?.on &&
      listOf(whole.roll) > CAPSIZED_DEG * DEG &&
      !w.fired.has("capsized")
    ) {
      once(w, "capsized", "capsized");
      w.capsized = true;
      whole.capsized = true;
    }
    if (dyn >= 0 && !w.lightsOut) {
      const cell = whole.cells[dyn];
      if (
        cell.water > 0 &&
        cell.level - cell.zMin >= (out ? out.depthM : DYNAMO_FLOOD_M)
      ) {
        w.lightsOut = true;
        emit(w, "lights-out");
      }
    }
  }
  // Funnels: base well under, or the body too steep for the stays.
  spec.funnels.forEach((f, i) => {
    if (w.funnelFallen[i] || f.falls === false) return;
    const b = w.bodies.find((p) => f.x >= p.xFrom && f.x <= p.xTo);
    if (!b || b.mode !== "float") return;
    if (
      earthZ(b, f.x, 0, f.baseZ) < -FUNNEL_UNDER_M ||
      abs(b.pitch) / DEG > FUNNEL_STAY_LIMIT_DEG + FUNNEL_STAY_STEP_DEG * i
    ) {
      w.funnelFallen[i] = true;
      emit(w, "funnel-falls", i);
    }
  });
}

function under(w: World, b: Body): void {
  if (b.part === "bow") once(w, "bow-under", "bow-under");
  else if (b.part === "stern") once(w, "stern-under", "stern-under");
  else {
    once(w, "bow-under", "bow-under");
    once(w, "stern-under", "stern-under");
  }
  if (w.bodies.every((p) => p.mode !== "float")) w.sankAtT = shownOf(w, w.t);
}

/** The cell that now holds compartment i's opening o (after a break too;
 *  under or over a tween deck by its height and side). */
function cellAt(w: World, i: number, o: Cell["openings"][number]): Cell | null {
  const x = o.x;
  let best: Cell | null = null;
  for (const b of w.bodies)
    for (const c of b.cells) {
      if (c.comp !== i || !holdsOpening(c, o)) continue;
      if (x >= c.slice.xFrom - X_EPS && x <= c.slice.xTo + X_EPS) return c;
      best = best ?? c;
    }
  return best;
}

/** The cell that now holds box k at ship-frame x and y (after a break
 *  too; in a box with rooms, the room holding y). */
function boxAt(w: World, k: number, x: number, y: number): Cell | null {
  let best: Cell | null = null;
  for (const b of w.bodies)
    for (const c of b.boxes) {
      if (c.boxIndex !== k || !inBand(c, y)) continue;
      if (x >= c.slice.xFrom - X_EPS && x <= c.slice.xTo + X_EPS) return c;
      best = best ?? c;
    }
  return best;
}

/** Floor contact afloat: the first touch of each end is its landing. */
function touched(w: World, b: Body): void {
  if (!b.grounded) return;
  // A story of hours on the mud keeps the slow step (`slowOnFloor`).
  if (!w.spec.slowOnFloor) w.fast = true;
  // Ploughing on over a sandbar (`headway.ploughs`), her way lasts to the
  // end of her path.
  if (!w.headway?.ploughs || !onTheWay(w)) w.wayLost = true;
  const bow = b.part === "bow" || (b.part === "whole" && b.touchBow);
  const stern = b.part === "stern" || (b.part === "whole" && b.touchStern);
  if (bow) once(w, "bow-lands", "bow-lands");
  if (stern) once(w, "stern-lands", "stern-lands");
}

/**
 * The wave's blow (`spec.wave.blow`, physics) on the whole hull over the
 * step from real second `w.realT` to + dt: its angular impulse over the
 * step (`blowStep`: the slam on her band's speed relative to the crest's,
 * from her roll rate at the step's start, under Goda's triangle
 * integrated exactly) over dt, as a moment (N·m, + to starboard). Where
 * it strikes is fixed the step it begins: her side in the band
 * (`blowStruck`), the lever from G's height over the still sea and the
 * group's direction off her heading then.
 */
function blowHeel(w: World, b: Body, dt: number): number {
  const blow = w.blow as NonNullable<World["blow"]>;
  const ta = w.realT;
  if (blow.aim === null) {
    const g = rogueOrWave(w);
    if (!g || w.broken) return 0;
    const t0 = waveStartT(g);
    if (ta + dt <= t0) return 0;
    blow.t0 = t0;
    const struck = blowStruck(w.spec, blow.terms, (x, z) => earthZ(b, x, 0, z));
    blow.aim = blowAim(
      blow.terms,
      struck,
      earthOf(b, b.gx, b.gy, b.gz)[2],
      b.yaw
    );
  }
  const ir = rollInertia(b);
  const t0 = blow.t0;
  const tau = blow.terms.tauS;
  return blowStep(blow.aim, ir, b.wr, t0, tau, ta, ta + dt) / dt;
}

/** Her rogue wave's group as the run has it (`spec.wave`), or null. */
function rogueOrWave(w: World): WaveGroup | null {
  const g = rogueGroup(w.sea?.storm);
  if (g) return g;
  // From ahead it is in her ride: her storm's last group (`withWave`).
  const groups = w.sea?.storm?.groups;
  return groups && groups.length > 0 ? groups[groups.length - 1] : null;
}

/**
 * The wave's roll rule (`spec.wave`, a rule) on the whole hull afloat, at
 * the end of a physics step to real second `tEnd`: from her rogue wave's
 * time her roll is set by the smoothstep (`ruleRoll`) from where it was,
 * about her centre of mass (heave, pitch and the rest stay physics); at
 * `rollS` it lets go at the peak with her roll rate zeroed.
 */
function stepWaveRule(w: World, b: Body, rollBefore: number, tEnd: number) {
  const rule = w.rule as NonNullable<World["rule"]>;
  const wave = w.spec.wave as NonNullable<ShipSpec["wave"]>;
  if (!rule.on) {
    const g = rogueGroup(w.sea?.storm);
    if (!g || w.broken) return;
    const t0 = waveStartT(g);
    if (tEnd <= t0) return;
    rule.on = true;
    rule.t0 = t0;
    rule.roll0 = rollBefore;
    // Small steps from the wave on (her roll moves fast).
    w.fast = true;
  }
  const rollS = wave.rollS as number;
  const r = ruleRoll(rule.roll0, rule.peak, rule.t0, rollS, tEnd, ruleBuf);
  const g = earthOf(b, b.gx, b.gy, b.gz);
  b.roll = r[0];
  b.wr = r[1];
  if (tEnd >= rule.t0 + rollS) {
    b.roll = rule.peak;
    b.wr = 0;
    rule.on = false;
    rule.done = true;
  }
  placeAbout(b, [b.gx, b.gy, b.gz], g);
  updateBounds(b);
  if (w.boxFlood.length > 0) floodBoxes(w, b, (tEnd - rule.t0) / rollS);
}

/**
 * The real wave's green water (`spec.wave.boxFlood`, a rule): each box
 * filled to at least its share of `fill` at u (0..1 of `rollS`), its
 * air (if any) going out with the volume the water takes, at its
 * pressure (its mass scaled with its air volume).
 */
function floodBoxes(w: World, b: Body, u: number): void {
  const air = b.air;
  const n = b.cells.length;
  for (const f of w.boxFlood) {
    const c = b.boxes[f.k];
    if (!c || c.cap <= 0) continue;
    const span = f.toU - f.fromU;
    const share =
      span > 0 ? min(1, max(0, (u - f.fromU) / span)) : u >= f.toU ? 1 : 0;
    const target = f.fill * share * c.cap;
    if (c.water >= target) continue;
    const before = c.cap - c.water;
    c.water = target;
    if (air && before > 0) air.mass[n + f.k] *= (c.cap - target) / before;
  }
}

const ruleBuf: [number, number] = [0, 0];

/**
 * The real wave's box flood for a run (`spec.wave.boxFlood`): the boxes
 * one of whose spots is open, every opening of the spot in the run
 * (matched by its space, x and heights, as a copied list of them is).
 */
function boxFloodOf(
  spec: ShipSpec,
  list: NonNullable<NonNullable<ShipSpec["wave"]>["boxFlood"]>,
  openings: readonly Opening[]
): World["boxFlood"] {
  const open = new Set(
    (spec.wave?.spots ?? [])
      .filter((s) =>
        s.openings.every((o) =>
          openings.some(
            (p) =>
              p.compartmentId === o.compartmentId &&
              p.x === o.x &&
              p.zLow === o.zLow &&
              p.zHigh === o.zHigh
          )
        )
      )
      .map((s) => s.id)
  );
  const out: World["boxFlood"] = [];
  for (const f of list) {
    const k = spec.superstructure.findIndex((s) => s.id === f.id);
    if (k < 0)
      throw new Error(`${spec.id}: boxFlood "${f.id}" is none of hers`);
    if (f.spots.some((id) => open.has(id)))
      out.push({ k, fill: f.fill, fromU: f.fromU, toU: f.toU });
  }
  return out;
}

/**
 * The keel-under rule (a rule, not physics): a capsized whole hull whose
 * wreck rests keel up (`keelUpDive`'s terms) and whose keel amidships has
 * gone under the sea has no waterplane left, and one air pocket per cell
 * cannot say how her air holds her; from then (latched) her roll is eased
 * keel up as the dive's is (`keelUpRoll`), turned about her centre of
 * mass. Heave, pitch, flooding and air stay physics.
 */
function stepKeelUnder(b: Body, dt: number): void {
  if (
    b.part !== "whole" ||
    !b.wreck ||
    abs(b.wreck.rest) < KEEL_UP_REST_DEG * DEG
  )
    return;
  if (!b.keelUnder) {
    if (earthZ(b, 0, 0, 0) >= 0) return;
    b.keelUnder = true;
  }
  const g = earthOf(b, b.gx, b.gy, b.gz);
  const before = b.roll;
  b.roll = keelUpRoll(b, dt);
  b.wr = (b.roll - before) / dt;
  placeAbout(b, [b.gx, b.gy, b.gz], g);
  updateBounds(b);
}

/**
 * `spec.rideOut` (a rule): whole, afloat, never `capsized`, at least
 * `afterS` shown seconds after her rogue wave, and within `maxListDeg`.
 */
function rodeOut(w: World): boolean {
  const r = w.spec.rideOut;
  if (!r || w.broken || w.fired.has("capsized") || w.rule?.on) return false;
  const whole = w.bodies[0];
  if (whole.mode !== "float") return false;
  const g = rogueOrWave(w);
  if (!g || w.t < waveStartT(g) + r.afterS) return false;
  return listOf(whole.roll) <= r.maxListDeg * DEG;
}

/** Her list however far round she has rolled (rad, 0..π): roll is unwrapped. */
function listOf(roll: number): number {
  return abs(Math.atan2(sin(roll), cos(roll)));
}

/** R22 (`spec.pivotDrag`): a whole hull landing on its bow swings down. */
function swingsDown(b: Body): boolean {
  return b.pivotDrag && b.part === "whole" && !b.sternFirst;
}

/** Her pumps' rate now (m³/s): none once her lights are out, or outside
 *  her pumps' times (`spec.pumpsOn`, shown s). */
function pumpsNow(w: World, t: number): number {
  if (w.lightsOut) return 0;
  const on = w.spec.pumpsOn;
  if (on && (t < on.fromT || t >= on.toT)) return 0;
  return w.pumps;
}

/**
 * `spec.cargoOff`: `o.massT` leaves the lightship at ship-frame (x, z), in
 * the mass model (so a part made later is lighter too) and in the floating
 * body holding x (its mass, centre and pitch inertia); the room it took in
 * its space goes to the sea (`perm` and `cap` rise; the water stays).
 */
function takeOff(w: World, o: CargoOff): void {
  const kg = o.massT * 1000;
  const m = w.mass;
  for (let i = 0; i < m.xs.length; i += 1)
    if (o.x >= m.lo[i] && o.x <= m.hi[i]) {
      m.kg[i] = max(0, m.kg[i] - kg);
      m.total -= kg;
      break;
    }
  const b = w.bodies.find((p) => o.x >= p.xFrom && o.x <= p.xTo);
  if (!b || b.mode !== "float") return;
  const before = b.lightMass;
  const after = before - kg;
  const about0 = b.lightIyy + before * b.lightCx * b.lightCx - kg * o.x * o.x;
  b.lightCx = (before * b.lightCx - kg * o.x) / after;
  b.lightCy = (before * b.lightCy) / after;
  b.lightCz = (before * b.lightCz - kg * o.z) / after;
  b.lightMass = after;
  b.lightIyy = max(0, about0 - after * b.lightCx * b.lightCx);
  if (o.compartmentId === undefined || !o.volumeM3) return;
  const i = w.spec.compartments.findIndex((c) => c.id === o.compartmentId);
  const room = b.cells.filter((c) => c.comp === i);
  const gross = room.reduce((sum, c) => sum + c.slice.capacity, 0);
  if (gross <= 0) return;
  for (const c of room) {
    c.perm = min(1, c.perm + o.volumeM3 / gross);
    c.cap = c.slice.capacity * c.perm;
  }
}

/**
 * The floe opens (`iceGrip.releaseT`): physics owns her from the held pose
 * with her rates zero, her stern still held at its earth point while
 * `sternHold` says (`stepHinged`).
 */
function releaseGrip(w: World, g: IceGrip): void {
  g.released = true;
  const hold = g.sternHold;
  const b = w.bodies[0];
  if (!hold || b.part !== "whole" || b.mode !== "float") return;
  g.stern = {
    p: [hold.x, 0, hold.z],
    e: earthOf(b, hold.x, 0, hold.z),
    roll: b.roll,
    untilT: g.releaseT + hold.forS,
    pitch: hold.pitchDeg * DEG,
  };
}

/** The floe's hold on her stern this step (`sternHold`), or null. */
function sternHinge(w: World, b: Body): IceGrip["stern"] {
  const g = w.grip;
  if (!g?.stern || b.part !== "whole") return null;
  if (w.t >= g.stern.untilT || b.pitch >= g.stern.pitch) g.stern = null;
  return g.stern;
}

/** Does the ice still hold her (`spec.iceGrip`)? */
function gripHolds(w: World): boolean {
  return w.grip !== null && !w.grip.released;
}

/**
 * The held flooding's sub-step on her clock (s): `GRIP_STEP_MIN_S` when an
 * opening opens (its first rush), doubled each sub-step up to
 * `GRIP_STEP_MAX_S`, and never across a point of the pace or her pumps'
 * start or stop. Every flow closes at most `FLOW_CAP` of its gap in a
 * step, so long steps stay stable; 120 s keeps her water within about 5%
 * of 1 s sub-steps at every mark of her story (sim README, "The ice's
 * hold") in a hundredth of the time.
 */
const GRIP_STEP_MIN_S = 1;
const GRIP_STEP_MAX_S = 120;

const gripBuf: [number, number, number] = [0, 0, 0];

/** The pace at clock s: [heave m, roll rad, pitch rad] (held past its ends). */
function paceAt(
  pace: IceGrip["pace"],
  c: number,
  out: [number, number, number]
): [number, number, number] {
  let k = 0;
  while (k < pace.length - 1 && pace[k + 1][0] <= c) k += 1;
  const a = pace[k];
  const b = pace[min(k + 1, pace.length - 1)];
  const u = c <= a[0] || b[0] <= a[0] ? 0 : min(1, (c - a[0]) / (b[0] - a[0]));
  out[0] = a[1] + (b[1] - a[1]) * u;
  out[1] = (a[2] + (b[2] - a[2]) * u) * DEG;
  out[2] = (a[3] + (b[3] - a[3]) * u) * DEG;
  return out;
}

/** The next pace point or pump switch after clock s (Infinity: none). */
function gripBreak(g: IceGrip, c: number): number {
  let next = Infinity;
  for (const p of g.pace)
    if (p[0] > c + 1e-9) {
      next = p[0];
      break;
    }
  if (g.pumpsClock)
    for (const s of g.pumpsClock) if (s > c + 1e-9 && s < next) next = s;
  return next;
}

/** Her pose held by the ice at clock s: the pace added to her settled
 *  pose, turned about her midships waterline point, her rates zero. */
function holdPose(g: IceGrip, b: Body, c: number): void {
  const base = g.base as NonNullable<IceGrip["base"]>;
  const [heave, roll, pitch] = paceAt(g.pace, c, gripBuf);
  b.roll = base.roll + roll;
  b.pitch = base.pitch + pitch;
  b.vx = 0;
  b.vz = 0;
  b.wp = 0;
  b.wr = 0;
  placeAbout(b, base.p, [base.e[0], base.e[1], base.e[2] + heave]);
  updateBounds(b);
}

/**
 * Not for lapse physics: this step turns shown seconds into clock
 * seconds itself (`storyClockS`), which on a run already on her clock
 * would count the lapse twice; `lapseRun` refuses `iceGrip`.
 *
 * One step of the ice's hold (`spec.iceGrip`, a rule) on the whole hull,
 * from shown `t0` to `t1`: her pose is the pace's (`holdPose`), and her
 * water (openings, joins, pumps) steps through the story-clock seconds
 * the step stands for, in sub-steps, by `stepFloat` at each sub-step's
 * held pose (its motion thrown away: the pose is set again after each).
 * With nothing open and no water aboard only her pose moves.
 */
function stepIceGrip(w: World, b: Body, t0: number, t1: number): void {
  const g = w.grip as IceGrip;
  if (!g.base) {
    // Her settled pose: the point on her floating waterline at midships.
    const [, , nz] = upOf(b);
    const pz = -b.z / nz;
    g.base = {
      roll: b.roll,
      pitch: b.pitch,
      p: [0, 0, pz],
      e: earthOf(b, 0, 0, pz),
    };
  }
  const c0 = storyClockS(w.spec, t0);
  const c1 = storyClockS(w.spec, t1);
  let opened = 0;
  let wet = false;
  for (const c of b.all) {
    opened += c.openings.length;
    if (c.water > 0 || c.deck.length > 0) wet = true;
  }
  if (opened === 0 && !wet) {
    holdPose(g, b, c1);
    return;
  }
  // A new opening: small sub-steps again.
  if (opened !== g.opened) {
    g.opened = opened;
    g.h = GRIP_STEP_MIN_S;
  }
  let c = c0;
  while (c < c1 - 1e-9) {
    const h = min(g.h, c1 - c, gripBreak(g, c) - c);
    holdPose(g, b, c + h / 2);
    const pumps =
      w.lightsOut ||
      (g.pumpsClock !== null &&
        (c + h / 2 < g.pumpsClock[0] || c + h / 2 >= g.pumpsClock[1]))
        ? 0
        : w.pumps;
    stepFloat(b, h, false, 0, pumps, -Infinity, w.sea, w.pumpDepth, 0, true);
    g.h = min(GRIP_STEP_MAX_S, g.h * 2);
    c += h;
  }
  holdPose(g, b, c1);
}

function step(w: World): void {
  if (w.settleLeft > 0) {
    settle(w);
    return;
  }
  const spec = w.spec;
  while (w.timed.length > 0 && w.timed[0].t <= w.t) {
    const p = w.timed.shift() as World["timed"][number];
    (p.box === undefined
      ? cellAt(w, p.i, p.o)
      : boxAt(w, p.box, p.o.x, p.o.y)
    )?.openings.push(p.o);
  }
  // Weight taken off her (`spec.cargoOff`).
  while (w.cargoOff.length > 0 && w.cargoOff[0].t <= w.t)
    takeOff(w, w.cargoOff.shift() as CargoOff);
  // A bulkhead's leak caulked at its time (`BulkheadDoor.shrink`).
  for (const b of w.bodies)
    if (b.doors)
      for (const l of b.doors)
        if (l.shrink && w.t >= l.shrink.t) l.area = l.shrink.areaM2;
  // The ice lets her go (`spec.iceGrip`): physics from the held pose,
  // her rates zero (every held step leaves them so).
  if (w.grip && !w.grip.released && w.t >= w.grip.releaseT)
    releaseGrip(w, w.grip);
  // A torpedo that lands while some part of her still floats.
  while (w.hitTimes.length > 0 && w.hitTimes[0] <= w.t) {
    w.hitTimes.shift();
    if (w.bodies.some((b) => b.mode === "float"))
      emit(w, "torpedo-hit", w.nextHit);
    w.nextHit += 1;
  }
  // An air raid's magazine goes up.
  if (w.blastAt !== null && w.blastAt <= w.t) {
    w.blastAt = null;
    if (w.bodies.some((b) => b.mode === "float")) emit(w, "explosion");
  }
  // Small steps from just before the wave's blow on (her roll moves fast).
  if (w.blow && !w.fast) {
    const g = rogueOrWave(w);
    if (g && w.realT + slowStep(spec) > waveStartT(g)) w.fast = true;
  }
  const compressed = w.bodies.every((b) => b.mode !== "float");
  const dt = w.steady
    ? slowStep(spec)
    : compressed
      ? scaledStep(spec, w.descentScale)
      : w.aground
        ? FAST_STEP_S * w.agroundScale
        : w.capsized
          ? scaledStep(spec, w.capsizeScale)
          : w.fast
            ? FAST_STEP_S
            : slowStep(spec);
  // Steady way lasts until she goes under (the bow first).
  if (w.wayLostAt === null && w.fired.has("bow-under")) w.wayLostAt = w.realT;
  // A drift path places her itself (below): no way of her own.
  const way = w.path
    ? 0
    : headwayRun(w.headway, w.realT, w.realT + dt, w.wayLostAt);
  // Along her heading (`turn`, 1.4), held once she has gone under.
  const mid = w.realT + dt / 2;
  const psi = headingAt(
    w.headway,
    w.wayLostAt === null ? mid : min(mid, w.wayLostAt)
  );
  const wayX = psi === 0 ? way : way * cos(psi);
  const wayY = psi === 0 ? 0 : way * sin(psi);
  // The ram head on her forward openings (1.4): her speed now.
  const ram = w.headway?.ram;
  if (ram) {
    const u = w.wayLost
      ? 0
      : w.path
        ? pathAt(w.path, w.t, pathBuf)[3]
        : speedAt(w.headway, w.realT, {}, w.wayLostAt);
    for (const b of w.bodies) b.ramHead = (ram.cp * u * u) / (2 * GRAV);
  }
  if (w.bowUnderRealT === null && w.fired.has("bow-under"))
    w.bowUnderRealT = w.realT;
  if (w.sea) {
    w.sea.t = w.realT;
    relockGroups(w);
    rideFor(w, dt);
  }
  // Steady way carries a hull that has settled too (her engine still
  // turns); decaying way (1.1) never needed it.
  if (
    way !== 0 &&
    !w.wayLost &&
    w.headway !== undefined &&
    w.headway.halfLifeS === undefined
  )
    for (const b of w.bodies)
      if (b.mode === "float" && (b.frozen || w.steady)) {
        b.x += wayX;
        b.y += wayY;
      }
  // The rock held in her side (`spec.heel.rock`), from its time.
  const rock = spec.heel?.rock;
  if (rock && w.t >= rock.t)
    for (const b of w.bodies)
      if (!b.rock && b.mode === "float" && rock.x >= b.xFrom && rock.x <= b.xTo)
        b.rock = { m: rock.massT * 1000, x: rock.x, y: rock.y, z: rock.z };
  pourHoses(w);
  if (!w.steady) {
    for (const b of w.bodies) {
      if (b.mode === "float" && b.frozen) continue;
      // Her rest aground (`spec.aground`, a rule) once it has begun.
      if (b.mode === "float" && b.aground) {
        stepAground(b, w.realT + dt, w.floor);
        continue;
      }
      // Held by the ice (`spec.iceGrip`, a rule): her pose is the pace's,
      // her water physics on her story's clock.
      if (b.mode === "float" && gripHolds(w) && b.part === "whole") {
        stepIceGrip(w, b, w.realT, w.realT + dt);
        continue;
      }
      // Her way through the water, until she touches the floor.
      if (
        way !== 0 &&
        !w.wayLost &&
        (b.mode === "float" || b.mode === "fall")
      ) {
        b.x += wayX;
        b.y += wayY;
      }
      if (b.mode === "float") {
        const girderNow = !w.broken;
        const rollBefore = b.roll;
        const hinge = sternHinge(w, b);
        stepFloat(
          b,
          dt,
          girderNow,
          w.path ? 0 : DRIFT_MPS,
          pumpsNow(w, w.t),
          floorFor(w, b),
          w.sea,
          w.pumpDepth,
          (spec.heel?.wind ? windHeel(spec, b.yaw, b.roll, w.t) : 0) +
            (spec.heel?.muster ? musterHeel(spec, w.t) : 0) +
            (w.blow && b.part === "whole" ? blowHeel(w, b, dt) : 0),
          hinge !== null
        );
        // Her stern still in the floe's hold (`iceGrip.sternHold`).
        if (hinge) stepHinged(b, dt, hinge.p, hinge.e, hinge.roll);
        if (w.rule && !w.rule.done && b.part === "whole")
          stepWaveRule(w, b, rollBefore, w.realT + dt);
        if (b.capsized) stepKeelUnder(b, dt);
        touched(w, b);
        // On a seabed or a drift path her way, once lost on the floor,
        // leaves her where she touched: no sway, no slide.
        if (w.holdOnFloor && w.wayLost && b.grounded && !b.hold)
          b.hold = { x: b.x, y: b.y };
        if (b.hold) {
          b.x = b.hold.x;
          b.y = b.hold.y;
        }
        if (!b.aground && agroundBegins(spec, b, w.wayLost, w.realT + dt)) {
          b.aground = beginAground(spec, b, w.realT + dt, w.floor);
          w.aground = true;
          emit(w, "aground");
        }
        updateBounds(b);
        if (girderNow) {
          girder(
            b,
            w.mass,
            spec.girder.hogMaxNm,
            spec.girder.sagMaxNm,
            w.strength,
            w.girderState
          );
        }
        // Her cells forward of midships all under (a ship of one space
        // from stern to stem, the Vasa's, has none: never by this test).
        const fwdCells = b.cells.filter((c) => c.slice.xFrom >= 0);
        if (
          b.part === "whole" &&
          fwdCells.length > 0 &&
          fwdCells.every((c) => c.zMax < 0)
        )
          once(w, "bow-under", "bow-under");
        if (b.top < -0.5) {
          b.mode = "fall";
          under(w, b);
        }
      } else if (b.mode === "fall") {
        if (stepFall(b, dt, -spec.seaDepthM, b.floorFn)) {
          w.wayLost = true;
          // An intact hull is both: it lands as one (unless an end already
          // touched while she was afloat).
          if (b.part !== "stern") once(w, "bow-lands", "bow-lands");
          // R22: a hull swinging down about its bow lands its stern later.
          if (b.part !== "bow" && !swingsDown(b))
            once(w, "stern-lands", "stern-lands");
        }
      } else if (b.mode === "landing") {
        stepLanding(b, dt);
        if (swingsDown(b) && sternDown(b, -spec.seaDepthM, b.floorFn))
          once(w, "stern-lands", "stern-lands");
      }
    }
  }
  // Her heading while she floats (1.4), held from when she went under, as
  // her way's; a body under turns by the descent's own yaw from there.
  if (!w.path && w.headway?.turn) {
    const end = w.realT + dt;
    const yaw = headingAt(
      w.headway,
      w.wayLostAt === null ? end : min(end, w.wayLostAt)
    );
    for (const b of w.bodies) if (b.mode === "float") turnTo(b, yaw);
  }
  w.realT += dt;
  w.t += compressed
    ? dt / w.descentScale
    : w.aground
      ? dt / w.agroundScale
      : w.capsized
        ? dt / w.capsizeScale
        : dt;
  // Her drift path (a rule) carries her while she floats with her way.
  if (w.path && !w.wayLost && w.wayLostAt === null)
    for (const b of w.bodies) if (b.mode === "float") onPath(w, b, w.t);
  if (!w.broken && w.girderState.worst >= 1 && w.bodies[0].mode === "float") {
    breakUp(w, w.girderState.worstX);
    emit(w, "breakup");
    if (!w.lightsOut) {
      w.lightsOut = true;
      emit(w, "lights-out");
    }
  }
  watch(w);
  for (const o of w.deck)
    if (o.failed && o.hatch > 0 && !w.fired.has(`hatch${o.hatch}`))
      once(w, `hatch${o.hatch}`, "hatch-fails", o.hatch);
  const whole = w.bodies[0];
  if (
    !w.fast &&
    (w.broken ||
      w.flickerAtT !== null ||
      abs(whole.pitch) > 8 * DEG ||
      (w.t > 120 && abs(whole.wp) > 0.003))
  )
    w.fast = true;
  // Floating steady? Each floating body freezes once it has stopped moving
  // and taking water; when nothing is left moving the run holds its pose
  // to the end.
  // Not in a storm: the next wave over her deck can always come. Not while
  // a torpedo is still to come (`spec.torpedo.finisher`): a frozen hull
  // would never take its water.
  // A wave ship (`spec.wave`): in her storm, once her rogue wave has
  // passed (her hull's physics is on still water; the pose box on).
  const rogue = spec.wave ? rogueOrWave(w) : null;
  if (
    !w.steady &&
    // Never while the ice holds her (her water still runs on her clock).
    !gripHolds(w) &&
    (rogue
      ? groupPassed(rogue, w.realT)
      : w.t > 1800 && !(w.sea && w.sea.storm)) &&
    w.timed.length === 0 &&
    !w.hoses.some((h) => h.m3s > 0 && w.t < h.toT) &&
    // An airstrike's day (the Lexington's): not before her last blast and
    // boat (a What if that leaves her afloat tells her whole afternoon).
    !(w.spec.airstrike && w.spec.scripted.some((e) => e.t > w.t))
  ) {
    for (const b of w.bodies) {
      if (b.mode !== "float" || b.frozen || b.aground) continue;
      // Still carried by her drift path (a rule): a frozen hull would glide
      // on through rocks and shore without touching. Past its end she
      // lies still and may freeze.
      if (onTheWay(w)) continue;
      // A torpedo's holes (tens of m²) trade water with the sea in a slow
      // cycle of tiny steps around her level: for a torpedo ship the
      // average also counts (the iceberg ships keep the 1.0 test exactly);
      // so do a rocks ship's gashes and the door between them, and a
      // rammer's holes (the Olympic's two, about a square metre each).
      const still =
        (abs(b.netFlow) < STEADY_INFLOW_M3S ||
          ((w.spec.cause === "torpedo" ||
            w.spec.cause === "mine" ||
            w.spec.cause === "rocks" ||
            w.spec.cause === "collision" ||
            w.spec.cause === "fire" ||
            w.spec.cause === "bomb" ||
            w.spec.cause === "adrift" ||
            w.spec.cause === "crushed" ||
            w.spec.cause === "gust" ||
            w.spec.cause === "airstrike" ||
            w.spec.cause === "sandbar" ||
            w.spec.cause === "snag" ||
            w.spec.cause === "melt" ||
            w.spec.cause === "leaky") &&
            abs(b.flowAvg) < STEADY_INFLOW_M3S)) &&
        abs(b.wp) < 1e-5 &&
        abs(b.wr) < (w.spec.cause === "mine" ? STEADY_MINE_ROLL_RADS : 1e-5) &&
        abs(b.vz) < 1e-3 &&
        // Water still running between her boxes and rooms (`drains`).
        !((b.drainFlow ?? 0) > STEADY_DRAIN_M3S);
      b.steadyFor = still ? b.steadyFor + dt : 0;
      if (b.steadyFor >= STEADY_HOLD_S) b.frozen = true;
      // Settled (1.5): only a ship whose U-boat comes back (the Carpathia's
      // forward peak trades water in a cycle too slow for the rate test);
      // every other ship keeps the rate test exactly.
      // So does any ship in another's wreck (a crossover, 1.14): none of
      // her pairs was calibrated, so none should hold her afloat for hours.
      else if (
        (w.spec.torpedo?.finisher || w.spec.wave || w.spec.story) &&
        settled(b, w.t)
      )
        b.frozen = true;
    }
    if (
      w.bodies.some((b) => b.frozen) &&
      w.bodies.every((b) => b.frozen || b.mode === "landed")
    ) {
      w.steady = true;
      emit(w, "floating-steady");
    }
  }
  // Frames every shown second (or tenth): under lapse physics by her
  // shown time, so a fast stretch of her clock keeps few.
  const shownT = shownOf(w, w.t);
  if (shownT + 1e-9 >= w.nextFrameT) {
    w.frames.push(frame(w));
    const interval = w.fast && !w.steady ? FAST_FRAME_S : SLOW_FRAME_S;
    while (w.nextFrameT <= shownT + 1e-9) w.nextFrameT += interval;
  }
  if (w.probe)
    w.probe({
      t: w.t,
      bodies: w.bodies,
      girderUse: w.broken ? 0 : w.girderState.worst,
      girderX: w.girderState.worstX,
      girderHogNm: w.girderState.worstHog,
      girderHog: w.girderState.hog,
      stationX: w.hull.xs,
      lowestZ: w.bodies.reduce((lo, b) => min(lo, lowestZ(b)), Infinity),
    });
  if (w.aground && w.bodies.some((b) => b.aground?.done)) {
    // At her rest aground: a lost ship that did not go under.
    emit(w, "floating-steady");
    w.done = true;
    w.outcome = "aground";
  } else if (w.bodies.every((b) => b.mode === "landed")) {
    w.done = true;
    w.outcome = "sank";
  } else if (
    spec.shelter &&
    w.t >= spec.shelter.t &&
    !w.broken &&
    whole.mode === "float" &&
    // A ram run's struck ship (ram mode: a ship of the game bumping into
    // her); the Olympic's real afternoon (HMS Hawke), every other story
    // and the rammer's own run (no `rammer`) keep the rule exactly.
    (!isRamSpec(spec) || ramShelterHolds(w, whole))
  ) {
    // Still afloat and whole when she would reach shelter: she made it.
    // A ram run's struck ship only once her water has stopped rising, or
    // once she is lost anyway (`ramShelterHolds`); else she runs on.
    emit(w, "sheltered");
    w.done = true;
    w.outcome = "floated";
  } else if (rodeOut(w)) {
    // She rode it out (`spec.rideOut`, a rule).
    emit(w, "sheltered");
    w.done = true;
    w.outcome = "floated";
  } else if (w.t >= w.endT || settledAtShelter(w)) {
    w.done = true;
    const afloat = w.bodies.filter((b) => b.mode === "float");
    w.outcome = w.aground
      ? "aground"
      : afloat.length === 0
        ? "sank"
        : // At Pier 88 a ship sitting on the river's mud lies there.
          // So does a battleship settled on the harbour bottom, and any
          // ship moored at a wharf (`spec.moored`: the Thalia Street
          // Wharf's 7.6 m floor) sitting on the river bed.
          (spec.cause === "fire" ||
              spec.cause === "bomb" ||
              spec.cause === "sandbar" ||
              spec.cause === "snag" ||
              spec.moored !== undefined) &&
            afloat.some((b) => b.grounded)
          ? "aground"
          : spec.endS !== undefined && afloat.some((b) => cos(b.roll) < 0)
            ? "capsized"
            : "floated";
    // A ram run's struck ship the night's end finds afloat with her water
    // still rising (the shelter rule's own measure, `ramShelterHolds`):
    // still filling, not safe (`SimTrack.stillFilling`).
    if (
      w.outcome === "floated" &&
      isRamSpec(spec) &&
      !ramShelterHolds(w, whole)
    )
      w.stillFilling = true;
  }
  if (w.done && w.frames[w.frames.length - 1].t < shownOf(w, w.t))
    w.frames.push(frame(w));
}

/**
 * The collision story's shelter (Cowes Roads) has come and she is settled:
 * broken, or otherwise kept from the shelter rule (which needs her whole
 * and floating), with nothing left moving (`steady`: every part frozen
 * afloat or at rest on the 20 m floor). Nothing more can happen to her,
 * so the run ends there as the end of the night would (the same outcome),
 * instead of holding her still pose for hours (ram mode's struck
 * Carpathia rested broken on the floor from 35 minutes and computed to
 * 380). Only the collision story: every other story ends as before.
 */
function settledAtShelter(w: World): boolean {
  const { spec } = w;
  return (
    spec.cause === "collision" &&
    spec.shelter !== undefined &&
    w.t >= spec.shelter.t &&
    w.steady
  );
}

/**
 * A ram run's struck ship (`isRamSpec`), whole and afloat at or after the
 * shelter's time: does the shelter rule hold for her yet? (At the night's
 * end, with no shelter or before it holds, the same test says whether she
 * is still filling: `SimTrack.stillFilling`.) The collision story's
 * rule calls her safe at Cowes Roads at 40 minutes, which fits the
 * Olympic's afternoon (two small holes, settled long before), but a ram
 * blow can leave her still filling then: a stopped Lusitania, from every
 * bow, had about 43,000 t aboard, a 19° list and 6,350 t more in the last
 * five minutes, and was called afloat; run on, she rests on the 20 m
 * floor. So she makes shelter only once her water has stopped rising (the
 * steady test's own measure: `steady`, or her averaged inflow under
 * `STEADY_INFLOW_M3S`), and the run goes on until then. A ship already
 * lost, in ram mode's own terms (`ram/fate.ts`: both ends on the floor, or
 * an end down there with its deck under, or rolled past its `CAPSIZED_DEG`),
 * has nothing left to wait for: the rule holds and the run ends there, as
 * before (her fate is already the end card's; running on would only hold
 * her still for hours).
 */
function ramShelterHolds(w: World, whole: Body): boolean {
  if (w.steady || abs(whole.flowAvg) < STEADY_INFLOW_M3S) return true;
  const has = (k: string) => w.fired.has(k);
  const onFloor =
    (has("bow-lands") && has("stern-lands")) ||
    (has("bow-lands") && has("bow-under")) ||
    (has("stern-lands") && has("stern-under"));
  return onFloor || listOf(whole.roll) > RAM_CAPSIZED_DEG * DEG;
}

export interface SimRunner {
  /** Step for up to `budgetMs` of wall time; true once the run is done. */
  advance(budgetMs: number): boolean;
  readonly done: boolean;
  /** 0..1, roughly how far the run has got. */
  progress(): number;
  /** The track so far (complete once done). */
  track(): SimTrack;
}

/**
 * Re-lock each wave group of hers onto the crest where she really is,
 * `GROUP_RELOCK_S` before its time: her own path from here (her position,
 * her way and surge, the drift), not the prediction `stormOf` made before
 * the run. Only while she floats whole; else the prediction stands.
 */
function relockGroups(w: World): void {
  const sea = w.sea;
  const raw = w.rawGroups;
  if (!sea || !sea.storm || w.relock.length === 0) return;
  const b = w.bodies[0];
  const now = w.realT;
  const due = w.relock.filter((i) => raw[i].t - GROUP_RELOCK_S <= now);
  if (due.length === 0) return;
  w.relock = w.relock.filter((i) => !due.includes(i));
  if (w.broken || b.mode !== "float") return;
  const x0 = b.x;
  const y0 = b.y;
  const vx = b.vx;
  const path = (t: number): readonly [number, number] => [
    x0 + vx * (t - now) + headwayRun(w.headway, now, t, w.wayLostAt),
    y0 + DRIFT_MPS * (t - now),
  ];
  const groups = (sea.storm.groups ?? []).slice();
  for (const i of due)
    groups[i] = (lockGroups({ ...sea.storm, groups: [raw[i]] }, path).groups ??
      [])[0];
  sea.storm = { ...sea.storm, groups };
}

/** Ride samples per step: heave, pitch, roll for each deck sample. */
const rideBuf = new Float64Array(3 * 64);
const rideOne = new Float64Array(3);

/**
 * Her ride on the waves (`waveRide`) at each of this step's deck samples,
 * for the deck openings (`DeckSea.ride`): only while she floats whole,
 * weighted by `rideWeight` (fading once her bow is under).
 */
function rideFor(w: World, dt: number): void {
  const sea = w.sea as DeckSea;
  sea.rideN = 0;
  const b = w.bodies[0];
  const storm = sea.storm;
  if (!storm || w.broken || b.mode !== "float") return;
  const n = max(1, Math.round(dt / DECK_SAMPLE_S));
  if (3 * n > rideBuf.length) return;
  for (let j = 0; j < n; j += 1) {
    const ts = w.realT + ((j + 0.5) * dt) / n;
    const k = rideWeight(ts, w.bowUnderRealT);
    if (k <= 0) {
      rideBuf[3 * j] = 0;
      rideBuf[3 * j + 1] = 0;
      rideBuf[3 * j + 2] = 0;
      continue;
    }
    waveRide(
      storm,
      sea.scale,
      b.x,
      b.y,
      w.spec,
      ts,
      rideOne,
      swellFade(w.spec, storm, ts)
    );
    rideBuf[3 * j] = k * rideOne[0];
    rideBuf[3 * j + 1] = k * rideOne[1];
    rideBuf[3 * j + 2] = k * rideOne[2];
  }
  sea.ride = rideBuf;
  sea.rideN = n;
}

function trackOf(w: World): SimTrack {
  return {
    frames: w.frames,
    events: w.events,
    outcome: w.outcome,
    sankAtT: w.sankAtT,
    brokeAtT: w.brokeAtT,
    breakX: w.breakX,
    endT: shownOf(w, w.t),
    ...(w.sea?.storm ? { storm: w.sea.storm, stormScale: w.sea.scale } : {}),
    ...(w.spec.heel?.wind?.gusts?.length
      ? { gusts: w.spec.heel.wind.gusts }
      : {}),
    ...(w.holes.length > 0 ? { holes: w.holes } : {}),
    ...(w.stillFilling ? { stillFilling: true } : {}),
  };
}

const now = () =>
  typeof performance !== "undefined" ? performance.now() : Date.now();

/**
 * Lapse physics (`spec.lapsePhysics`, a rule of time): the run's inputs
 * moved onto her story clock (`storyClockS`), and the clock's shown second
 * (`shownAtClock`) for the track. Her spec's times are shown seconds, as
 * every ship's; the run steps her clock seconds. Only the times her story
 * can have are moved (her openings', her scripted events', her headway's
 * profile, turn and drift path, her hoses' on and off, her blackout's
 * time, her sea cocks' opening, her weight moved across her
 * (`heel.muster`), her bulkheads' changing areas (`doors[].shrink`),
 * `endS`, `shelter` and the run's `endT`);
 * `aground`'s pace is taken only with `paceFromStart` (its times are then
 * lengths of the rule's own roll, in the run's seconds: clock seconds,
 * physics time); a spec with any other timed field is refused rather than
 * run half on each clock (whole: `bomb` with its near misses, `heel` with
 * its rock or wind (its gusts), `torpedo` with its stagger and finisher,
 * `iceGrip`, `aground` paced from the first event, the wave and the
 * storm; and her own casings, shoal and deck openings with a time).
 *
 * Her rammer's times (`preRollS`, `rammer.approachS`, `rammer.holdS`) are
 * shown seconds the scene plays the ram by, while the blow's hole opens on
 * her clock at 0: the two agree only if the lapse runs ×1, clock = shown,
 * from the start of the run-in to the bow coming out. A lapse that does
 * not (`rammerOnOneClock`) is refused.
 */
export function lapseRun(
  spec: ShipSpec,
  openings: readonly RunOpening[],
  opts: SimOptions
): {
  spec: ShipSpec;
  openings: readonly RunOpening[];
  opts: SimOptions;
  shown: World["shown"];
} {
  const lapse = spec.clockLapse;
  if (!spec.lapsePhysics || !lapse || lapse.length < 2)
    return { spec, openings, opts, shown: null };
  const unsupported = (
    [
      ["cargoOff", spec.cargoOff],
      ["iceGrip", spec.iceGrip],
      ["bomb", spec.bomb],
      ["wave", spec.wave],
      ["storm", spec.storm],
      ["heel.rock", spec.heel?.rock],
      ["heel.wind", spec.heel?.wind],
      ["pumpsOn", spec.pumpsOn],
      ["aground", spec.aground?.paceFromStart ? undefined : spec.aground],
      ["rideOut", spec.rideOut],
      ["torpedo", spec.torpedo],
      ["headway.pathToSea", spec.headway?.pathToSea],
      ["casings.t", spec.casings?.find((o) => o.t)],
      ["shoalOpenings.t", spec.shoalOpenings?.find((o) => o.t)],
      ["deckOpenings.t", spec.deckOpenings?.find((o) => o.t)],
    ] as const
  ).filter(([, v]) => v !== undefined);
  if (unsupported.length > 0)
    throw new Error(
      `${spec.id}: lapsePhysics cannot run ${unsupported
        .map(([k]) => k)
        .join(", ")}`
    );
  if (!rammerOnOneClock(spec))
    throw new Error(
      `${spec.id}: lapsePhysics needs the clock at ×1 through her rammer's run-in and hold`
    );
  const clock = (t: number) => storyClockS(spec, t);
  const timed = <T extends { t?: number }>(o: T): T =>
    o.t === undefined || o.t === 0 ? o : { ...o, t: clock(o.t) };
  const hw = spec.headway;
  const pairs = <T extends readonly [number, ...number[]]>(
    v: readonly T[] | undefined
  ): T[] | undefined =>
    v?.map((p) => [clock(p[0]), ...p.slice(1)] as unknown as T);
  const clockSpec: ShipSpec = {
    ...spec,
    realNight: spec.realNight.map(timed),
    scripted: spec.scripted.map((e) => ({ ...e, t: clock(e.t) })),
    headway: hw
      ? {
          ...hw,
          ...(hw.profile ? { profile: pairs(hw.profile) } : {}),
          ...(hw.turn ? { turn: pairs(hw.turn) } : {}),
          ...(hw.path ? { path: pairs(hw.path) } : {}),
        }
      : undefined,
    hoses: spec.hoses?.map((h) => ({
      ...h,
      fromT: clock(h.fromT),
      toT: clock(h.toT),
    })),
    seaCocks: spec.seaCocks?.map(timed),
    // Weight moved across her (the Lexington's oil) on her clock.
    heel: spec.heel?.muster
      ? {
          ...spec.heel,
          muster: {
            ...spec.heel.muster,
            fromT: clock(spec.heel.muster.fromT),
            toT: clock(spec.heel.muster.toT),
          },
        }
      : spec.heel,
    // A bulkhead's area changing at a time (her blasts' torn bulkheads).
    doors: spec.doors?.map((d) =>
      d.shrink ? { ...d, shrink: { ...d.shrink, t: clock(d.shrink.t) } } : d
    ),
    blackout:
      spec.blackout?.atT === undefined
        ? spec.blackout
        : { ...spec.blackout, atT: clock(spec.blackout.atT) },
    endS: spec.endS === undefined ? undefined : clock(spec.endS),
    shelter: spec.shelter
      ? { ...spec.shelter, t: clock(spec.shelter.t) }
      : undefined,
  };
  return {
    spec: clockSpec,
    openings: openings.map(timed),
    opts: opts.endT === undefined ? opts : { ...opts, endT: clock(opts.endT) },
    shown: (c: number) => shownAtClock(spec, c),
  };
}

/**
 * Does her lapse run ×1 (clock = shown) through her rammer's window, from
 * the start of the run-in (`-preRollS` or `-rammer.approachS`, the
 * earlier) to the bow coming out (`rammer.holdS`)? The lapse is linear
 * between its pairs, so checking the window's ends and every pair inside
 * it is enough. No rammer: true.
 */
export function rammerOnOneClock(spec: ShipSpec): boolean {
  const r = spec.rammer;
  if (!r) return true;
  const from = -Math.max(spec.preRollS ?? 0, r.approachS ?? 0);
  const to = r.holdS ?? 0;
  const inside = (spec.clockLapse ?? [])
    .map(([realT]) => realT)
    .filter((t) => t > from && t < to);
  return [from, to, ...inside].every(
    (t) => Math.abs(storyClockS(spec, t) - t) < 1e-6
  );
}

export function createSimRunner(
  shownSpec: ShipSpec,
  shownOpenings: readonly RunOpening[],
  shownOpts: SimOptions = {}
): SimRunner {
  // Lapse physics: her clock's inputs, the track re-timed (`lapseRun`);
  // her people taken off first (`SimOptions.troops`), her extra ballast
  // stowed (`SimOptions.ballast`) and her gusts left out
  // (`SimOptions.gusts`) if the run asks.
  // An airstrike's What ifs (`SimOptions` `fuelPurged`, `torpedoes`,
  // `scuttle`) take out what they choose first (`airstrikeRun`).
  // A tow story's calm seas (`SimOptions.calmTow`) likewise
  // (`calmTowRun`).
  // A sandbar story's tide, speed and course (`sandbarRun`) likewise.
  // A snag story's speed, course and walls (`snagRun`) likewise.
  const bar = sandbarRun(shownSpec, shownOpenings, shownOpts);
  const tree = snagRun(bar.spec, bar.openings, shownOpts);
  // A hot day's sun, umbrella and chocolate (`meltRun`) likewise.
  const hot = meltRun(tree.spec, tree.openings, shownOpts);
  const calmed = calmTowRun(hot.spec, hot.openings, shownOpts);
  const struck = airstrikeRun(calmed.spec, calmed.openings, shownOpts);
  const loaded =
    shownOpts.ballast === true ? withBallast(struck.spec) : struck.spec;
  const { spec, openings, opts, shown } = lapseRun(
    shownOpts.gusts === false
      ? withoutGusts(
          shownOpts.troops === false ? withoutTroops(loaded) : loaded
        )
      : shownOpts.troops === false
        ? withoutTroops(loaded)
        : loaded,
    struck.openings,
    shownOpts
  );
  let world: World | null = null;
  const runner: SimRunner = {
    advance(budgetMs: number) {
      const start = now();
      if (!world) {
        world = buildWorld(spec, openings, opts, shown);
        if (now() - start >= budgetMs) return false;
      }
      const w = world;
      while (!w.done) {
        step(w);
        if (now() - start >= budgetMs) break;
      }
      return w.done;
    },
    get done() {
      return world?.done ?? false;
    },
    progress() {
      if (!world) return 0;
      if (world.done) return 1;
      // A run that ends in shelter ends then.
      return min(0.99, world.t / min(world.endT, spec.shelter?.t ?? Infinity));
    },
    track() {
      if (!world) world = buildWorld(spec, openings, opts, shown);
      return trackOf(world);
    },
  };
  return runner;
}

/**
 * The steady test's second way (1.5): her pose has stayed inside a tiny
 * box (STEADY_POSE_DEG, STEADY_POSE_M) for STEADY_POSE_S with the averaged
 * inflow small, though the step-by-step rates still flicker (a small
 * flooded peak trading water with the sea in a slow cycle).
 */
function settled(b: Body, t: number): boolean {
  if (!(abs(b.flowAvg) < STEADY_INFLOW_M3S)) {
    b.poseBox = undefined;
    return false;
  }
  const pose: [number, number, number] = [b.pitch, b.roll, b.z];
  const box = b.poseBox;
  if (box) {
    for (let i = 0; i < 3; i += 1) {
      box.lo[i] = min(box.lo[i], pose[i]);
      box.hi[i] = max(box.hi[i], pose[i]);
    }
  }
  const deg = STEADY_POSE_DEG * DEG;
  if (
    !box ||
    box.hi[0] - box.lo[0] >= deg ||
    box.hi[1] - box.lo[1] >= deg ||
    box.hi[2] - box.lo[2] >= STEADY_POSE_M
  ) {
    b.poseBox = { t, lo: [...pose], hi: [...pose] };
    return false;
  }
  return t - box.t >= STEADY_POSE_S;
}

/** The whole run at once. */
export function simulate(
  spec: ShipSpec,
  openings: readonly RunOpening[],
  opts: SimOptions = {}
): SimTrack {
  const runner = createSimRunner(spec, openings, opts);
  runner.advance(Infinity);
  return runner.track();
}
// (A change to one game, to show which tests it picks.)
