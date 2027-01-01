import type { RammerSpec } from "../ram/types";
import { carLivery } from "./carPaints";

/**
 * The ship data format. One file per ship (`titanic.ts`); the sim, the 3D
 * model and the hull diagram all read it, so it is the single source of
 * truth for a ship.
 *
 * Ship frame: metres, origin on the keel line at midships (half of LBP),
 * `x` forward, `y` to port, `z` up from the keel.
 */

export type ShipId =
  | "titanic"
  | "olympic"
  | "lusitania"
  | "empress"
  | "storstad"
  | "fitzgerald"
  | "carpathia"
  | "britannic"
  | "concordia"
  | "poseidon"
  | "triumph"
  | "icon"
  | "legend"
  | "wonder"
  | "heritage"
  | "asphalt"
  | "normandie"
  | "arizona"
  | "endurance"
  | "doria"
  | "stockholm"
  | "elizabeth"
  | "mary"
  | "vasa"
  | "lexington"
  | "felicity"
  | "winterhaven"
  | "tokio"
  | "revenge"
  | "arabia"
  | "icecream";

/**
 * A ship with a story of her own (a wreck): every ship but those with
 * `noWreck` (the Icon of the Seas, the Legend of the Seas and the Wonder
 * of the Seas, sailing today, have never sunk; the Storstad, whose story is
 * the Empress of Ireland's; the Atlantic Asphalt, whose story is the
 * American Heritage's; the Stockholm, whose story is the Andrea Doria's).
 * Maps
 * keyed by a story (wreck cards, fates, times, scene settings, views) are
 * `Record<WreckId, …>`; maps of things on a ship stay `ShipId`.
 */
export type WreckId = Exclude<
  ShipId,
  "icon" | "legend" | "wonder" | "storstad" | "asphalt" | "stockholm"
>;

export interface HullStation {
  x: number;
  /** [z, halfBreadth] pairs from the bottom of the section up to its top. */
  offsets: readonly (readonly [z: number, halfBreadth: number])[];
}

export interface Compartment {
  id: string;
  label: string;
  kind: "peak" | "hold" | "boiler" | "engine" | "shaft" | "stern";
  fromX: number;
  toX: number;
  aftBulkheadTopZ: number;
  fwdBulkheadTopZ: number;
  /** A What-if editor skips this space's chip: it is tapped on the hull only. */
  noChip?: boolean;
  /** Share of the space flood water can fill (default by kind in the sim). */
  permeability?: number;
  /** Transverse extent. Missing = the full breadth (the 1.0 behaviour).
   *  centre: |y| <= y; port: y >= y; starboard: y <= -y (y > 0, metres). */
  span?: { side: "centre" | "port" | "starboard"; y: number };
  /** Open area (m²) joining this cell to the cell(s) beside it across a
   *  longitudinal bulkhead at the same x (coal doors, leaks). Default 0. */
  crossFlowM2?: number;
  /**
   * The space cut at a deck (`z`, m above the keel), for the sim: a cell
   * under the deck (this compartment's own cell, keeping its id) and
   * rooms side by side over it to her deck edge (the tween decks: cabins
   * and stores), between fore-and-aft walls at `wallsY` (m, + to port,
   * ascending). Water through an opening above the deck lands in the room
   * on its side and lies there under its own level surface; it goes down
   * through `downM2PerM` (stairways, hatches, lift trunks: m² per metre of
   * the space's length, shared by the rooms) and across the walls through
   * `doorM2PerM`, both by the orifice law at the deck. Missing: one cell
   * from keel to deck edge (every earlier ship).
   */
  tweenDeck?: {
    z: number;
    wallsY: readonly number[];
    downM2PerM: number;
    doorM2PerM: number;
  };
  /**
   * Cargo stowed in this space (t), part of `displacementT`: the mass
   * model lays it along the space by section area, and the kind shares
   * (machinery, stores, steel) take the rest of the displacement. Missing:
   * none (the 1.0 shares of the whole displacement).
   */
  cargoT?: number;
  /** Can the pumps work this space? Default: every space for a ship with
   *  `pumpsM3s`, else the machinery spaces (1.0). A laden ore hold cannot
   *  be pumped (the pellets choke the suction). */
  pumped?: boolean;
  /**
   * The opening (m²) the sea finds once the space's deck is VENT_BURST_M
   * under and its trapped air gives way. Missing: VENT_BURST_M2 (a liner's
   * vents, skylights and hatch covers bursting). A ballast tank has no
   * hatch or skylight: its air leaves by its own vent pipes.
   */
  burstM2?: number;
}

export interface Opening {
  /** A compartment's id, or a superstructure box's (`superstructure[i].id`). */
  compartmentId: string;
  areaM2: number;
  zLow: number;
  zHigh: number;
  x: number;
  side: "port" | "starboard";
  /** Shown seconds after the first event when it opens (default 0). */
  t?: number;
  /**
   * What made it, in an airstrike story (the Lexington's, `AirstrikeSpec`):
   * an aerial torpedo, a bomb (or a near miss's fragments), a blast of the
   * gasoline vapour inside her, the escort's torpedoes that scuttled her,
   * or her crew flooding her magazines against the fire (her flood
   * valves: hers alone, so a crossover leaves it out). Her What ifs leave
   * openings out by it (`airstrikeRun`); a crossover moves it with the
   * opening. Missing: the story's own damage.
   *
   * In a tow story (the Felicity Ace's, `CalmTowSpec`), "sea": plating
   * the rough seas under tow opened (her What if "Calm seas on the tow"
   * leaves these out: `calmTowRun`).
   */
  from?: "torpedo" | "bomb" | "blast" | "scuttle" | "flood" | "sea";
}

/**
 * A tow story's What if "Calm seas on the tow" (the Felicity Ace's,
 * `SimOptions.calmTow`): her openings tagged `from: "sea"` are left out,
 * her way is `path` (the tow kept on) and a run she survives ends at
 * `shelter` (`calmTowRun`, sim/run.ts).
 */
export interface CalmTowSpec {
  /** [shown s, earth x, earth y, heading deg], as `headway.path`. */
  path: readonly (readonly [number, number, number, number])[];
  shelter: { t: number; name: string };
}

/** A sunken tree in a river (`ShipSpec.snag`, `snag.ts`). */
export interface SnagSpec {
  /** The ship it is laid out for. */
  lbpM: number;
  beamM: number;
  draughtM: number;
  /** How deep the river is there (m). */
  floorM: number;
  /** Her speed as she comes, and the What if's slower one (m/s). */
  speedMs: number;
  slowMs: number;
  /** Where along her the tree's broken end is as she strikes (ship x). */
  hitXM: number;
}

/** A bar of sand across an inlet (`ShipSpec.sandbar`, `sandbar.ts`). */
export interface SandbarSpec {
  /** The ship it is laid out for. */
  lbpM: number;
  beamM: number;
  draughtM: number;
  /** The sea over the bar's crest, and in the channel, at low tide (m). */
  topM: number;
  floorM: number;
  /** How much deeper it all is at high tide (m). */
  tideM: number;
  /** The mound of sand, from its crest to its foot (m). */
  radiusM: number;
  /** Her speed as she comes in, and the What if's slower one (m/s). */
  speedMs: number;
  slowMs: number;
}

/**
 * An airstrike story's times and What-if data (the USS Lexington's, the
 * Coral Sea, 8 May 1942): her real damage is in `realNight` (each opening
 * tagged `from`), her blasts and the abandon in `scripted`, her torn
 * bulkheads in `doors` (`kind: "damage"`, opening at their blast), her
 * oil moved across her in `heel.muster`. Her What ifs (`SimOptions`
 * `fuelPurged`, `torpedoes`, `scuttle`) take them out (`airstrikeRun`,
 * sim/run.ts).
 */
export interface AirstrikeSpec {
  /** Shown s of her gasoline vapour's blasts (each a scripted `explosion`
   *  before `scuttleT`). They came from the torpedoes' cracked tanks: a
   *  run without the torpedoes, or with her fuel lines purged, has none,
   *  nor the fire, the abandon and the scuttling that followed. */
  blastTs: readonly number[];
  /** Shown s the escort's first torpedo comes (the scuttling): openings
   *  `from: "scuttle"` and every explosion from then are hers;
   *  `SimOptions.scuttle: false` leaves them out. */
  scuttleT: number;
  /** Her way with her engines kept (no blasts: `fuelPurged`, `torpedoes:
   *  false`), as `headway.profile` ([shown s, m/s]). */
  keptWay: readonly (readonly [t: number, ms: number])[];
  /** Where a run without the blasts ends, if she is still afloat. */
  shelter: { t: number; name: string };
}

/**
 * A small boat's own sim numbers (`ShipSpec.smallCraft`). She bobs and
 * rolls in two or three seconds, so the sim's slow one-second step is
 * coarse for her (a liner takes ten or more), its level solver's
 * 0.2 m³ is centimetres of water in her bilge, and the mud a liner's
 * stern crushes into is deeper than she is tall.
 */
export interface SmallCraftSpec {
  /** Her slow step (s; `SIM_STEP_S` for a ship). */
  stepS: number;
  /** How closely a space's water level is solved (m³). */
  levelTolM3: number;
  /** How deep her stern crushes into the floor (m; `STERN_CRUSH_M`). */
  sternCrushM: number;
  /** How far her weight along her keel presses into the floor while she
   *  still floats (m; `FLOOR_SINK_M`). */
  floorSinkM: number;
}

/** Weight taken off her at a time (`ShipSpec.cargoOff`). */
export interface CargoOff {
  /** Shown seconds after the first event. */
  t: number;
  /** What it was (for the docs and tests). */
  what: string;
  massT: number;
  /** Ship-frame centre of the weight (m). */
  x: number;
  z: number;
  /** The space it took room in, and that room (m³); missing: on deck. */
  compartmentId?: string;
  volumeM3?: number;
}

/** A watertight door (or other opening) in the transverse bulkhead between
 *  two neighbouring compartments; orifice flow on the head difference. */
export interface BulkheadDoor {
  id: string;
  aftId: string; // compartment ids, neighbours
  fwdId: string;
  x: number;
  /** Where across her the door is (m, + to port): a door at her side sits
   *  lower on a list toward it. Missing: the centre line (0). */
  y?: number;
  zLow: number;
  zHigh: number;
  areaM2: number;
  /** "door": a watertight door (SimOptions.doorsClosed shuts it);
   *  "damage": a bulkhead torn by the blast (never shuts); "leak": a
   *  bulkhead that was never watertight (a wooden ship's timber
   *  bulkheads, the Endurance's): it never shuts and goes with her into
   *  every story. */
  kind: "door" | "damage" | "leak";
  /**
   * From shown `t` its open area is `areaM2` (a rule with a time: the
   * Endurance's carpenter's coffer-dam, built astern of her engines,
   * caulked her after hold's bulkhead by the morning of 25 October).
   * Missing: the area never changes.
   */
  shrink?: { t: number; areaM2: number };
}

/** A row of side scuttles (portholes) that lets water in once under. */
export interface PortholeRow {
  z: number;
  fromX: number;
  toX: number;
  side: "port" | "starboard";
  /** Open area per metre of row when the portholes are open (m²/m). */
  openM2PerM: number;
  /**
   * The row follows the sheer, as a deck does: `z` is its height at the
   * row's middle, and at x it is z + sheerZ(x) − sheerZ(middle). Default
   * false (a level row at `z`).
   */
  followsSheer?: boolean;
  /**
   * The row is above the top of an inner skin (a double hull to a deck
   * under it): where a space has wing cells (`span`), its pieces open into
   * the space inside them, not the wing. Default false (the outermost
   * cell, a bunker's shell).
   */
  inboard?: boolean;
  /**
   * Each opening's height (m), centred on `z`: a gunport is taller than a
   * porthole (the Vasa's, 0.6 m square). Missing: PORTHOLE_HEIGHT_M
   * (0.4 m, every earlier ship).
   */
  heightM?: number;
}

/**
 * A gust (`ShipSpec.heel.wind.gusts`, the Vasa's): the wind's speed eases
 * up from the breeze's (`wind.kn`) to `kn` over `riseS` from shown `t`,
 * holds there for `holdS`, and eases back down over `fallS` (each ease a
 * smoothstep, so the speed has no corners). Where two overlap, the
 * stronger wins.
 */
export interface Gust {
  /** Shown s the wind begins to rise. */
  t: number;
  riseS: number;
  holdS: number;
  fallS: number;
  /** The gust's top speed (knots). */
  kn: number;
}

/**
 * Fire hoses and fireboats pouring water onto her (the Normandie's fire,
 * physics with stated rates: sim README, "Hoses"). From shown `fromT` to
 * `toT` water comes aboard at `m3s` (what stays aboard: most hose water
 * runs off), shared among the named superstructure boxes (`into`,
 * `superstructure[i].id`) by the room each has left; from there it obeys
 * the sim as any water does. `side`: where the hoses stand; in a box with
 * `rooms` the water lands in the rooms on that side (the streams come in
 * through that side's windows and doors).
 */
export interface HoseSpec {
  id: string;
  side: "port" | "starboard";
  into: readonly string[];
  fromT: number;
  toT: number;
  m3s: number;
}

/**
 * An air raid's bombs (the Arizona's, Pearl Harbor, 7 December 1941): data
 * for the sim's What if, the scene and the words. Her real holes are in
 * `realNight`: the near misses' sprung plates (opening before `hitT`) and
 * the magazine's blast (opening at `blastT`).
 */
export interface BombSpec {
  /** Shown s the big bomb strikes, and where (ship-frame x), from which side. */
  hitT: number;
  hitX: number;
  side: "port" | "starboard";
  /** Shown s her magazine goes up (some seconds after the hit). */
  blastT: number;
  /** The What-if spot of her real hit (a compartment id). */
  spot: string;
  /** Her magazines (compartment ids): a big bomb into one sets it off. */
  magazines: readonly string[];
  /** A big bomb into any other space: its hole (through her decks and
   *  out of her bottom), at the space's middle, at `hitT`. */
  hole: { areaM2: number; zLow: number; zHigh: number };
  /**
   * Bombs that miss her and burst in the water close by (the scene's
   * splashes; their sprung plates are in `realNight`, before `hitT`):
   * shown s, along her (ship-frame x), which side and how far off it (m).
   */
  nearMisses: readonly {
    t: number;
    x: number;
    side: "port" | "starboard";
    offM: number;
  }[];
  /** Shown s each formation of planes passes over her (scene and sound). */
  passes: readonly number[];
}

/** One wave component of a storm (deterministic: no Math.random). */
export interface WaveComponent {
  amplitudeM: number;
  /** Deep-water dispersion gives its wavelength, g·T²/2π (deep: the sea
   *  is deeper than half of it). */
  periodS: number;
  /** Direction the wave travels toward, degrees from the ship's +x at the
   *  first event, + toward port. */
  dirDeg: number;
  /** Radians. */
  phase: number;
}

/** A group of big waves (the "three sisters") in a storm. */
export interface WaveGroup {
  /** Shown seconds after the first event when its biggest crest passes
   *  (the sim rides it on the sea's nearest crest: `lockGroups`). */
  t: number;
  /** Crest-to-trough height of its biggest wave (m), on top of the sea. */
  heightM: number;
  /** How many big waves (at least half the height) it holds. */
  count: number;
  periodS: number;
  /** Direction it travels toward, as `WaveComponent.dirDeg`. */
  dirDeg: number;
  /**
   * Earth position (m) its biggest crest passes at `t`. Missing: where the
   * ship's headway (and the sim's drift) has carried her by then
   * (`stormOf(spec)` fills it in), so the group reaches her.
   */
  x?: number;
  y?: number;
  /** `false`: left out of her ride (`waveRide`): her rogue wave
   *  (`ShipSpec.wave`), whose roll is a rule. Missing: in her ride. */
  ride?: false;
}

/**
 * A breaking crest's blow on her side (`ShipSpec.wave.blow`, the Queen
 * Mary's; physics with stated inputs, sim README "The blow"): the slam of
 * a plunging breaker on a vertical face [GODA] [WO] on the relative
 * normal speed squared, F = ½ ρ C_s v² · A while v > 0, with
 * v = c |sin β| − her struck band's speed away from the crest (her roll
 * rate × its lever about G), c = g T / 2π (the group's period), β the
 * group's direction off her heading, and A her own side within the band
 * from η_b (1 − λ) to η_b over the still sea (η_b = `crestRatio` × H, the
 * variant's height) along min(L, LBP) (`blowStruck`). A heeling moment
 * about her centre of gravity, triangular in time: full at the group's
 * arrival, gone after τ = λ η_b / c (`blowStep`).
 */
export interface WaveBlow {
  /** λ, the curling share of the breaking crest that strikes (0.46 for a
   *  plunging breaker [WO]). */
  curl: number;
  /** C_s, the slamming coefficient (π [GODA], 2π [WO]). */
  cs: number;
  /** η_b / H, the breaking crest's height over the still sea as a share
   *  of the wave's height (0.78 [GODA] [WO]). */
  crestRatio: number;
  /** L, the length of her side the breaking front strikes (m); never more
   *  than her LBP. */
  lengthM: number;
  /** Her swell's ride fades out over this (real s) from the wave, and back
   *  in over it once the group has passed (`swellFade`). */
  fadeS: number;
}

/** A What-if spot of a wave ship (`ShipSpec.wave.spots`): what the wave
 *  smashes there. */
export interface WaveSpot {
  id: string;
  label: string;
  openings: readonly Opening[];
}

export interface StormSpec {
  components: readonly WaveComponent[];
  /** Significant height the components were fitted to (m), for tests and words. */
  hsM: number;
  /** Extra wave groups, at the ship's position unless they say where. */
  groups?: readonly WaveGroup[];
  /**
   * The sea building or easing through time: [shown s, factor] pairs, t
   * ascending, linear between them and held beyond the ends; the factor
   * scales the components (the groups keep their own heights). Missing:
   * a steady sea. `hsM` is the components' height at factor 1.
   */
  ramp?: readonly (readonly [t: number, factor: number])[];
  /** For the scene (spray, snow drift) and words. */
  windKn: number;
}

/** An opening in the deck that the sea reaches only when a wave puts water over it. */
export interface DeckOpening {
  id: string;
  compartmentId: string;
  /** "vent" and "split" are topside damage (`SimOptions.topsideDamage`). */
  kind: "hatch" | "vent" | "split" | "other";
  x: number;
  /** + to port (ship frame). */
  y: number;
  /** Height of the opening's lip above the keel (coaming or vent top), m. */
  z: number;
  /** Leak area while intact (gaps under a hatch cover, a broken vent's pipe), m². */
  areaM2: number;
  /** A hatch cover gives way once the water over it reaches this head (m); then `failedAreaM2` opens. */
  failHeadM?: number;
  failedAreaM2?: number;
  /** Seconds after the first event it starts to leak (default 0). */
  t?: number;
  /**
   * A hatch cover with every clamp done up (a What-if choice): no leak
   * while it holds, and `HATCH_TIGHT_FAIL_FACTOR` times the failure head,
   * as `SimOptions.hatchesTight` does for every hatch.
   */
  tight?: boolean;
}

/**
 * An opening a run starts with: one in the hull (`Opening`) or one in her
 * deck the waves reach (`DeckOpening`, which has a `kind`). A run's deck
 * openings are the ones it is given, if any; else the ship's own.
 */
export type RunOpening = Opening | DeckOpening;

export function isDeckOpening(o: RunOpening): o is DeckOpening {
  return "kind" in o;
}

/** The hull openings of a run's openings. */
export function hullOpenings(list: readonly RunOpening[]): Opening[] {
  return list.filter((o): o is Opening => !isDeckOpening(o));
}

export interface ScriptedEvent {
  /** Shown seconds after the first event; real seconds for a ship with
   *  `agroundTimeScale` (her shown time runs fast once aground). */
  t: number;
  kind:
    | "steam-start"
    | "steam-stop"
    | "rocket"
    | "boat-lowered"
    | "explosion"
    | "radio";
  index?: number;
}

/**
 * A torpedo ship's own hits (the Carpathia's): one torpedo per chosen
 * compartment, on her own side, in her own order and gap. Missing on a
 * torpedo ship: the 1.1 rule (the real hit moved along her starboard side).
 */
export interface TorpedoSpec {
  side: "port" | "starboard";
  /** Order hits land along her length in a run with several. */
  order: "aft-first" | "fwd-first";
  /** Seconds between successive hits (hit k lands k·staggerS after the first). */
  staggerS: number;
  /** One torpedo's hole in her side: total area, its heights above the keel,
   *  and its length along her side. A hole across a bulkhead opens both
   *  spaces, the area shared by overlap length. */
  hole: { areaM2: number; zLow: number; zHigh: number; lengthM: number };
  /** Where a hit at a spot strikes (ship-frame x of the hole's middle).
   *  Missing for a spot: the spot's compartment middle. */
  hitX?: Readonly<Record<string, number>>;
  /** A later torpedo, offered as its own What-if spot (FINISHER_SPOT):
   *  strikes compartment `spotId` at shown `t`. */
  finisher?: { spotId: string; t: number };
  /** The What-if spots that give her real run (FINISHER_SPOT included if real). */
  realSpots: readonly string[];
}

/**
 * One of a ship's paints (a livery), switched live in the game. Plain data:
 * the model's recipe paints it (components/shipwreck/model/README.md).
 */
export interface Livery {
  /** "dazzle-1918", "cunard-1912", "war-1915", "cunard-1907", ... */
  id: string;
  /** Spoken and aria words, e.g. "Her 1912 Cunard colours". */
  label: string;
  year: number;
  /** Exactly one per ship. */
  default?: true;
  /** Where each detail of the paint comes from (the model README cites). */
  sources: readonly string[];
  /** The paint button's two swatches (sRGB): what the livery looks like. */
  swatches: readonly [number, number];
  /** Her funnels' paint in it (the hull diagram's and the title's). */
  funnelPaint?: { funnel: number; top: number };
  /**
   * The paint tray's little ship: her hull, her funnels and their tops
   * (sRGB). `band`: a stripe along the hull (the hospital ship's green);
   * `dazzle`: drawn striped.
   */
  look: LiveryLook;
  /**
   * A paint just for fun: colours real ships of her kind wore, never hers.
   * Painted over livery `from` (default her default): her shape in that
   * livery, these colours on her hull, funnels, masts and boats.
   */
  fun?: { from?: string; paint: FunPaint };
}

/** The paint tray's little ship (sRGB). */
export interface LiveryLook {
  hull: number;
  funnel: number;
  top: number;
  band?: number;
  dazzle?: true;
}

/**
 * A fun paint's colours (sRGB): the hull's topsides, its bottom under the
 * paint line and boot-top (default hers), the line under the sheer (null:
 * none), the funnels and their tops and bands, the masts and the
 * lifeboats (default hers).
 */
export interface FunPaint {
  topsides: number;
  bottom: number;
  boot?: number;
  sheerLine: number | null;
  funnel: number;
  funnelTop: number;
  mast?: number;
  boat?: { hull: number; bottom: number; cover?: number };
}

/**
 * The story a ship plays: a crossover's `story`, else her own, else (a ship
 * with no wreck: `noWreck`) the story she plays by default.
 */
export function storyIdOf(
  spec: Pick<ShipSpec, "id" | "story" | "noWreck">
): WreckId {
  // A ship with neither `story` nor `noWreck` has a wreck of her own.
  return spec.story ?? spec.noWreck?.story ?? (spec.id as WreckId);
}

/** Her real paints (the tray's first row), in her list's order. */
export function realLiveries(spec: ShipSpec): readonly Livery[] {
  return (spec.liveries ?? []).filter((l) => !l.fun);
}

/** Her fun paints (the tray's second row), in her list's order. */
export function funLiveries(spec: ShipSpec): readonly Livery[] {
  return (spec.liveries ?? []).filter((l) => l.fun);
}

/** Her livery `id` (one of her list, or any car paint), or undefined. */
export function liveryOfSpec(
  spec: ShipSpec,
  id: string | null | undefined
): Livery | undefined {
  return spec.liveries?.find((l) => l.id === id) ?? carLivery(spec, id);
}

/** The ship's default livery's id, or null when she has no choice. */
export function defaultLivery(spec: ShipSpec): string | null {
  const list = spec.liveries;
  if (!list || list.length < 2) return null;
  return (list.find((l) => l.default) ?? list[0]).id;
}

/**
 * The livery to show: `id` when it is one of hers, else her default (an
 * unknown or missing id, a save from another build). Null: no choice.
 */
export function resolveLivery(
  spec: ShipSpec,
  id: string | null | undefined
): string | null {
  const fallback = defaultLivery(spec);
  if (fallback === null) return null;
  return liveryOfSpec(spec, id) ? id! : fallback;
}

/** The livery after `id` in her list (the paint button's next), or null. */
export function nextLivery(
  spec: ShipSpec,
  id: string | null | undefined
): Livery | null {
  const list = spec.liveries;
  const now = resolveLivery(spec, id);
  if (!list || now === null) return null;
  const i = list.findIndex((l) => l.id === now);
  return list[(i + 1) % list.length];
}

/** Her funnels' paint in a livery (the hull diagram's and the title's). */
export function funnelPaintOf(
  spec: ShipSpec,
  id: string | null | undefined
): { funnel: number; top: number } | undefined {
  const now = resolveLivery(spec, id);
  return liveryOfSpec(spec, now)?.funnelPaint ?? spec.funnelPaint;
}

/**
 * The floor near a coast, in the earth frame (metres, x along her heading at
 * the first event, y to port, origin at her midships then).
 */
export interface SeabedSpec {
  /** Shoreline near her track, earth metres (x along her heading at the
   *  first event, y to port), in order along the coast. */
  shore: readonly (readonly [x: number, y: number])[];
  /** Which side of the polyline is sea (+1: left of its direction). */
  seaSide: 1 | -1;
  /** [metres offshore, depth m] pairs, ascending, linear, held past the end. */
  profile: readonly (readonly [offshoreM: number, depthM: number])[];
  /** Rock bumps: depth min(profile, topDepthM + (r/radiusM)²·rise) inside radiusM. */
  rocks?: readonly {
    x: number;
    y: number;
    radiusM: number;
    topDepthM: number;
  }[];
}

export interface ShipSpec {
  id: ShipId;
  /**
   * Any ship in any wreck (`crossover`): the ship whose story (sea, place,
   * time, what opened the hull) she plays. Missing: her own. `id` stays
   * hers: her model, rooms, decks and paint.
   */
  story?: WreckId;
  /**
   * A ship that has never sunk (the Icon, Legend and Wonder of the Seas,
   * sailing today): she has no story of her own and plays `story`'s when
   * no wreck is chosen (`specFor`). Her own story fields are
   * placeholders, never played (R1). Missing: she has a wreck of her own.
   */
  noWreck?: { story: WreckId };
  name: string;
  year: number;
  lbp: number;
  loa: number;
  beam: number;
  depth: number;
  draught: number;
  displacementT: number;
  /**
   * Her service speed (knots), sourced in her file: the speed she rams at
   * in ram mode (`lib/shipwreck/ram/`), and the most a rammed ship steams
   * at there. Not her speed in her own story (that is `headway`).
   */
  serviceSpeedKn: number;
  kg: number;
  lcg: number; // mass and its centre (ship frame)
  /**
   * Her roll damping as a fraction of critical (physics, a stated input):
   * a fine container hull with small bilge keels rolls on far longer than
   * a liner. Hers in every story. Missing: `ROLL_ZETA` (0.15).
   */
  rollZeta?: number;
  /** Transverse centre of mass, + to port (m); default 0. */
  tcg?: number;
  /**
   * People carried on her story's crossing (the Queen Mary's soldiers in
   * 1942): `massT` of her `displacementT`, their centre `z` (m over the
   * keel) and part of her `kg`. `SimOptions.troops: false` takes them off
   * at `z` (displacement and KG recomputed; at her `lcg`, so her trim is
   * unchanged): `withoutTroops`. She carries them in every story she
   * plays (they are her load, not her story's). Missing: none.
   */
  troops?: { massT: number; z: number };
  /**
   * Extra ballast a What if can stow in her (the Vasa's "More ballast":
   * stone low in her hold): `SimOptions.ballast` adds `massT` at `z` (m
   * over the keel; at her `lcg`, so her trim is unchanged) to her
   * displacement and KG (`withBallast`), and the stone's own volume is
   * taken out of space `compartmentId`'s permeability, which becomes
   * `permeability` (worked out in her file from her hull). She carries it
   * only in the What if, in every story. Missing: none.
   */
  ballast?: {
    massT: number;
    z: number;
    compartmentId: string;
    permeability: number;
  };
  stations: readonly HullStation[]; // ≥ 41 stations, aft to fwd, the full hull to the top of the shelter deck
  sheerZ: (x: number) => number; // height of the uppermost continuous deck edge at x
  /**
   * The deck whose height `sheerZ` follows: `deckZAt` measures every deck's
   * sheer from it (deck z + sheerZ(x) - that deck's z). Missing: "C" if the
   * ship has one, else "Upper" (every ship before the Concordia). The Concordia
   * sets "3", the Edmund Fitzgerald "Spar" (she has neither a C nor an Upper deck).
   */
  sheerRefDeck?: string;
  /**
   * Her side's top where a bow's blow meets it (m over the keel at x; the
   * ram model, `ramTargetAt`): over her hull's top, her upperworks' walls
   * (`superstructure`, each at its own `halfBreadthM`) stand to this
   * height in the blow and open to it (their boxes take the hole). The
   * American Heritage: her deck 2 tier, so the Atlantic Asphalt's stem
   * (8.6 m over her keel) meets her house walls there, in her own story,
   * in ram mode and in the swap alike. Missing: `sheerZ` (every other
   * ship: a bow meets her hull alone).
   */
  ramSideTopZ?: (x: number) => number;
  /**
   * A hull far weaker than a ship's steel side, for ram mode (`ram/
   * energy.ts`, "A weak hull"): the energy of a blow that first holes her
   * (MJ), and what each cubic metre of her takes after that (MJ/m³).
   * Missing: Minorsky's line for steel (every other ship).
   */
  ramHull?: { holeMJ: number; mjPerM3: number };
  /**
   * Buoyant volume above the hull once sealed decks submerge (coarse
   * boxes, from the deck edge, or their own `baseZ`, up to `topZ`). `halfBreadthM`: a deckhouse
   * inboard of an open deck, no wider than this either side of the centre
   * line (the Carpathia's stern house); missing, as wide as the deck.
   * `overhangM`: its sides this far outboard of the deck edge (the Icon's
   * upper works, wider than her hull); with `halfBreadthM` the narrower
   * of the two wins.
   */
  superstructure: {
    fromX: number;
    toX: number;
    topZ: number;
    halfBreadthM?: number;
    overhangM?: number;
    /** A named space: openings may name it (`Opening.compartmentId`), its
     *  water is in `SimFrame.boxWater`. */
    id?: string;
    /** Drawn in her hull's colour in her picture (`ShipPicture`): a
     *  carrier's hangar and island, plated and painted as her hull, so her
     *  flat-topped shape reads. Missing: the superstructure's colour. */
    pictureHull?: true;
    /** Its shape from the side for her drawings (`ShipPicture`,
     *  `HullDiagram`), (x, z) in order: a small boat's raked screen.
     *  Missing: a plain block. */
    outline?: readonly (readonly [number, number])[];
    /** Its floor (m above the keel): a tier stacked on another box.
     *  Missing: the deck edge (`sheerZ`), as every earlier ship. */
    baseZ?: number;
    /**
     * Open area (m²) in its floor down to the space under it (stairways,
     * lift and light trunks, hatches: physics, a stated input): water in
     * the box runs down through it by the orifice law into the box it
     * stands on (`baseZ` on that box's top) or else the hull compartment
     * beneath, in pieces along its length at each of `drainY` (m, + to
     * port, ship frame). Missing: none (every earlier ship: its water
     * stays in the box).
     */
    drainM2?: number;
    /** Where across the box its floor openings are (m, + to port);
     *  default the centre line. */
    drainY?: readonly number[];
    /**
     * Rooms side by side inside the box, for the sim only (the box is one
     * box everywhere else: scene, x-ray, walk, dive). `wallsY`: the
     * fore-and-aft walls between them (m, + to port, ascending), each with
     * `doorM2` open area (doors, total along the box) that water passes
     * by the orifice law. Each room holds its water under its own level
     * surface, so water poured on one side stays on that side until the
     * doors let it across. Hoses pour into the rooms on their `side`.
     * Missing: one room (every earlier ship).
     */
    rooms?: { wallsY: readonly number[]; doorM2: number };
  }[];
  compartments: readonly Compartment[]; // the 16 watertight compartments, aft to fwd
  /**
   * Her compartments as built, when her own story's are her own wreck's
   * (the Lexington's bulkhead tops at her second deck, once her blasts
   * had blown open the decks above): the same ids and bulkheads, used in
   * every other story and in ram mode (`crossover`). Missing: her
   * `compartments` everywhere.
   */
  compartmentsIntact?: readonly Compartment[];
  realNight: readonly Opening[]; // the iceberg damage
  girder: { hogMaxNm: number; sagMaxNm: number }; // hull girder strength
  scripted: readonly ScriptedEvent[]; // historical non-physics events (t seconds after collision)
  /**
   * Her own lifeboats' order for another ship's story (`crossover.ts`'s
   * `scriptedFor`), when her own story lowered none: the Olympic's Hawke
   * crash scripts nothing (nobody left her), yet her 20 boats are the
   * Titanic's and go down as the Titanic's would. Missing: the boats in
   * `scripted`.
   */
  crossoverBoats?: readonly ScriptedEvent[];
  /**
   * Boats the scene alone lowers in her own story, with no event (nothing
   * for the sim, the words or the ride): the Felicity Ace's crew away in
   * her lifeboat (1.77). `goneT`: picked up, the boat out of sight. Shown
   * seconds. Never copied into another ship's story.
   */
  sceneBoats?: readonly { index: number; t: number; goneT: number }[];
  /**
   * A sailing ship's masts as her flat pictures draw them (the What-if
   * diagram and the ship picture; the 3D model has its own rig): each
   * mast's x and the height of its truck over the keel (m), bow first.
   * Missing: none (a steamship's masts are left out of her pictures).
   */
  sailMasts?: readonly { x: number; topZ: number }[];
  /** A motor boat (the $1 Yacht): no funnel and no steam, but not a sailing
   *  ship either (`isSailingShip`, `hasNoSteam`). Missing: not one. */
  motorBoat?: true;
  /** `falls: false`: the funnel never falls (no `funnel-falls`; the liners'
   *  stays rule is for their stayed funnels). Missing: it may. */
  funnels: {
    x: number;
    baseZ: number;
    topZ: number;
    dummy: boolean;
    falls?: false;
    /** Its length fore and aft (m), for her picture only (the Lexington's
     *  27 m slab). Missing: 5 m. */
    lengthM?: number;
  }[];
  decks: { name: string; z: number }[]; // Boat, A, B, C, D, E, F, G, Orlop, Tank top (for lights by deck and the diagram)
  seaDepthM: number; // 3,800 for Titanic
  /** Seconds after midnight of the first event (Titanic 23*3600+40*60). */
  clockStartS: number;
  /**
   * Her story's time-lapse (display only: the sim runs in shown seconds as
   * every ship's): piecewise-linear [realT, story-clock s] pairs, both
   * ascending from [0, 0], extended past the last pair at the last
   * piece's rate. `storyClockS` (clockLapse.ts) reads it; the HUD clock,
   * the timeline, the captions and the end words show her clock by it.
   * Missing: the clock is the sim's `realT` (every ship but the Carnival
   * Triumph, whose five days play in 75 shown minutes).
   */
  clockLapse?: readonly (readonly [realT: number, clockS: number])[];
  /**
   * Lapse physics (a rule of time, not of physics; the Andrea Doria's
   * eleven hours): the sim runs her story in story-clock seconds
   * (`clockLapse`), so every hour of her clock is an hour of physics, and
   * the finished track (frames, events, `sankAtT`, `brokeAtT`, `endT`) is
   * re-timed to shown seconds by `shownAtClock`: a time-lapse film of real
   * physics. Her spec's times stay shown seconds, as every ship's: the run
   * moves them onto her clock first (`storyClockS`): her openings' `t`,
   * her scripted events, her headway's profile, `endS` and `shelter`. Only
   * with a `clockLapse`. Missing: the sim runs in shown seconds (the
   * Triumph's and the Endurance's lapses are display only).
   */
  lapsePhysics?: true;
  /**
   * The calendar date of her first event's day (a time-lapse story told in
   * weeks: the Endurance's, 18 October 1915): her clock names the date
   * ("Wed 27 Oct · 5:00 PM") where a time-lapse story names the day of
   * her story ("Day 2 · 7:12 AM"). `month` 1–12. Missing: "Day N".
   */
  clockDate?: { year: number; month: number; day: number };
  /** What opened the hull: drives words, scene and What-if. */
  cause:
    | "iceberg"
    | "torpedo"
    | "storm"
    | "mine"
    | "rocks"
    | "wave"
    | "collision"
    | "fire"
    | "bomb"
    /** Nothing opened her hull: a fire in her engine room took her power
     *  and she drifted, then was towed home (the Carnival Triumph). */
    | "adrift"
    /** The pack ice squeezed her until her seams opened, held her up full
     *  of water for weeks, then let her go (the Endurance). */
    | "crushed"
    /** Nothing opened her hull: gusts of wind on her sails heeled her
     *  until the sea poured in through her open gunports (the Vasa). */
    | "gust"
    /** Planes from carriers out of sight: aerial torpedoes and bombs, then
     *  the gasoline vapour's blasts and fire inside her, then her own
     *  escort's torpedoes (the Lexington, `airstrike`). */
    | "airstrike"
    /** Nothing struck her: a fire in her car decks burned for days, the
     *  salvors' cooling water stayed on her decks, and fire-weakened
     *  openings in her side let the sea in under tow until she capsized
     *  (the Felicity Ace). */
    | "carfire"
    /** Nothing hit her: an old, worn-out boat whose own leaks let the
     *  lake in from the moment she was lowered into it (the $1 Yacht). */
    | "leaky"
    /** She ran up on a sandbar at an inlet's mouth: her planks opened, and
     *  she settled in the shallows (the Queen Anne's Revenge, `sandbar`). */
    | "sandbar"
    /** She ran on to a sunken tree in a river: its trunk went through her
     *  planks, and she was on the bed in minutes (the Arabia, `snag`). */
    | "snag"
    /** Nothing hit her: the hot sun melted her, and her soggy waffle let the
     *  sea in (the Ice Cream Ship, `melt.ts`). */
    | "melt";
  /**
   * A snag story's river, tree and speed (`snag.ts`: her way, the tree and
   * what a What if changes are worked out from these). A crossover takes it
   * scaled to its own ship (`snagFor`). Missing: no snag.
   */
  snag?: SnagSpec;
  /**
   * A sandbar story's bar, tide and speed (`sandbar.ts`: the floor, her way
   * and her seams are worked out from these, so a What if can change them).
   * A crossover takes it scaled to its own ship (`sandbarFor`). Missing:
   * no sandbar.
   */
  sandbar?: SandbarSpec;
  /**
   * The $1 Yacht's What if "Plug the leaks" (her R7), on a `"leaky"`
   * story's spec only (`leaksPluggedSpec`): no openings; her motors start
   * and she drives off across the lake to its far side, her shelter. The
   * words, the scene and the sounds read it. Missing: the real morning.
   */
  leaksPlugged?: true;
  /**
   * The Tokio Express's What if "Extra-strong chains" (`lashedSpec`): her
   * containers hold in any roll. Missing: they break loose.
   */
  lashed?: true;
  /**
   * A boat of a few tonnes (the $1 Yacht, 22 t): numbers for the sim's
   * numerics and its floor that were sized for ships of thousands of
   * tonnes. Hers in every story (it is her size, not the story's).
   * Missing: every other ship's (the constants in sim/constants.ts).
   */
  smallCraft?: SmallCraftSpec;
  /**
   * The What if "The fire never starts", on an `"adrift"` or `"carfire"`
   * story's spec only (`fireNeverStartsSpec`). The Carnival Triumph's (her
   * R11): no fire, her power stays, nothing silly on her decks, no tugs;
   * she sails on and docks on time at her shelter (Galveston). The
   * Felicity Ace's (her R10): no fire, no cooling water, no openings; she
   * steams on to Davisville, Rhode Island, every car aboard. The words,
   * the scene and the sounds read it. Missing: the real days.
   */
  fireNeverStarts?: true;
  /**
   * The Endurance's What if "The ice lets go" (her R8), on a `"crushed"`
   * story's spec only (`iceLetsGoSpec`): no squeeze and no openings; on
   * 19 October a lead opens and she steams out along it into open water,
   * her shelter. The words, the scene and the sounds read it. Missing:
   * the real month in the ice.
   */
  iceLetsGo?: true;
  /**
   * She and the kraken (`krakenSpec`): set on those two runs' specs only,
   * for the words and the scene.
   */
  kraken?: "fight" | "lost";
  /**
   * The ship that struck her (a `"collision"` story: the Olympic's HMS
   * Hawke): what struck her, where (`hitX`, ship frame), from which side,
   * at what angle and speed, and how long her run-in shows. Data only: the
   * sim floods by her openings (`realNight`), the scene draws the rammer
   * (`lib/shipwreck/ram/`). A crossover moves `hitX` by share of length,
   * as it moves openings. Missing: nothing struck her.
   */
  rammer?: RammerSpec;
  /** Torpedo ship's hits (side, order, hole). Missing: the 1.1 rule (the real
   *  hit moved along her starboard side, aft first, HIT_STAGGER_S apart). */
  torpedo?: TorpedoSpec;
  portholes?: readonly PortholeRow[];
  /**
   * Seconds shown before the first event in a run with holes (a torpedo's
   * run-in: its wake streaks in before the hit). Default 0 (the Titanic).
   * Shown time is negative then; the sim starts at the hit.
   */
  preRollS?: number;
  /**
   * A run's timeline shows only its last part: this fraction of the story
   * (0.1 = the last 10%), from when the runner finishes. Until then the
   * playback holds at the first moment. Missing: the whole run (the
   * Fitzgerald's afternoon is hours of storm before a few minutes' loss).
   */
  timelineTail?: number;
  /**
   * Forward speed at the first event (no propulsion model) and, if given,
   * its half-life from then. Missing `halfLifeS`: she keeps her speed (her
   * engine still turning) until she goes under, then loses it with
   * `HEADWAY_LOST_HALF_LIFE_S`.
   */
  headway?: {
    startMs: number;
    halfLifeS?: number;
    /** [shown s, m/s] pairs, t ascending, linear, held past the ends;
     *  overrides startMs/halfLifeS while she is afloat. */
    profile?: readonly (readonly [t: number, ms: number])[];
    /** [shown s, yaw deg] pairs (+ to port, i.e. a turn to starboard is −),
     *  linear; the heading her way carries her along. */
    turn?: readonly (readonly [t: number, yawDeg: number])[];
    /** Dynamic head factor Cp on hull openings and porthole rows with
     *  x ≥ fromX: head += Cp·u²/2g. */
    ram?: { cp: number; fromX: number };
    /**
     * A scripted drift (a rule, not physics, as `turn` is): [shown s,
     * earth x, earth y, heading deg (+ to port, 0 at the first event)],
     * t ascending; her origin follows it (Catmull-Rom on position,
     * shortest way on heading, held past the ends) until her first floor
     * touch, and her way through the water is its speed. Overrides
     * startMs, halfLifeS, profile and turn for her position and heading.
     */
    path?: readonly (readonly [
      t: number,
      x: number,
      y: number,
      yawDeg: number,
    ])[];
    /** The same until it diverges; used with SimOptions.toSea. */
    pathToSea?: readonly (readonly [
      t: number,
      x: number,
      y: number,
      yawDeg: number,
    ])[];
    /**
     * The drift is hers only in a run whose hull openings reach one of
     * these spaces (her power: a rule, as the path is); any other run
     * keeps her way (`startMs`, straight on). Missing: every run drifts.
     */
    pathWhenOpen?: readonly string[];
    /**
     * She ploughs on: touching the floor does not end her drift path (the
     * floor lifts and leans her as she goes); her way is lost at the
     * path's end. Missing: the first touch stops her dead.
     */
    ploughs?: true;
  };
  /** Watertight doors and torn bulkheads between neighbouring compartments. */
  doors?: readonly BulkheadDoor[];
  /**
   * Her wreck as surveyed, for the rest on the floor: a rule, not physics.
   * A body that lands listed at least `minListDeg` toward the side her
   * wreck lies on (`restDeg`, + to starboard as `roll`) eases over to
   * `restDeg`, or keeps its list if that is more; one that lands any
   * other way keeps the list it landed with. Missing: the 1.0 rest, which
   * eases a landed body upright (the Titanic's halves).
   */
  wreck?: { restDeg: number; minListDeg: number };
  /**
   * Her funnels' paint (sRGB): the body and the top band. The model and
   * the hull diagram both read it. Missing: the Titanic's buff with black
   * tops (the 1.0 look).
   */
  funnelPaint?: { funnel: number; top: number };
  /**
   * The paints she can be shown in (R23: one `default`). Missing or one
   * entry: no choice. The model's recipe maps each id to its paint
   * (components/shipwreck/model/README.md, "Liveries").
   */
  liveries?: readonly Livery[];
  /** Water density (kg/m³). Missing: RHO (1025, sea water). */
  waterDensity?: number;
  /** A storm: one wave field for the deck openings and the sea drawn. */
  storm?: StormSpec;
  /** Openings in her deck the waves reach (hatches, vents). */
  deckOpenings?: readonly DeckOpening[];
  /**
   * Her open weather deck (a laker's: open rails, no bulwark), where green
   * water stands and runs (`deckWater.ts`): bays sampled at `bayX`
   * (evenly spaced, aft to forward: one a hatch), from `fromX` to `toX`
   * (her houses), the deck `camberM` higher at the centre line than at
   * side. Missing: no deck water (the openings see only the sea).
   */
  openDeck?: {
    fromX: number;
    toX: number;
    bayX: readonly number[];
    camberM: number;
  };
  /** Hull damage from a grounding, added only by `SimOptions.shoal`. */
  shoalOpenings?: readonly Opening[];
  /** Bilge pumps (m³/s, total) that start at the first event and work
   *  every hull space. Missing: the 1.0 behaviour (PUMP_M3S, machinery). */
  pumpsM3s?: number;
  /**
   * When her pumps run (a rule from her story: shown s, `fromT` to `toT`):
   * the Endurance's were rigged with steam up at 20:00 on 24 October and
   * stopped when her fires were drawn at 17:00 on 27 October. A crossover
   * takes the story's times (her own pumps' rate). Missing: from the first
   * event while her lights burn (every other ship).
   */
  pumpsOn?: { fromT: number; toT: number };
  /**
   * The pack ice holds her (a rule, not physics, as `wave` and `aground`
   * are; the Endurance's R4): from the first event until shown `releaseT`
   * her pose follows `pace` and nothing else: her heave (m, + up: the rise
   * of the point on her floating waterline at midships over where she
   * floated at t = 0), roll (degrees, + to starboard) and pitch (degrees,
   * + bow down: the sim's sign), each added to her settled pose and
   * interpolated linearly between points (held past the ends), her rates
   * zero, her heading and position fixed (no drift). Her flooding, pumps
   * and openings stay physics at the heads that pose gives, and step in
   * her story's clock seconds (`clockLapse`), sub-stepped, so her weeks of
   * leaking are weeks of physics. At `releaseT` the ice lets go: physics
   * owns her from the held pose with zero rates and the clock running ×1.
   * `pace` times are story-clock seconds after the first event (ascending).
   * A crossover takes the pace (heave scaled by her draught over the story
   * ship's) and the release. Missing: no ice.
   */
  iceGrip?: {
    pace: readonly (readonly [
      clockS: number,
      heaveM: number,
      rollDeg: number,
      pitchDeg: number,
    ])[];
    releaseT: number;
    /**
     * The floe lets go of her bow first (the Endurance's: "her bows
     * overridden and buried", "the spurs of the pack driven through her
     * and holding her up", "the stern ... the last to go" [S]): from
     * `releaseT` her stern stays held at the earth point where ship-frame
     * (`x`, 0, `z`) was, and physics swings her about it (`stepHinged`,
     * body.ts: her weight and buoyancy about the hinge, her heave and
     * pitch together, her roll held). The floe lets go of her stern
     * `forS` shown seconds later or once she is `pitchDeg` by the head,
     * whichever comes first; then physics alone, from the swing's rates.
     * A crossover takes it at the same share of her length and depth.
     * Missing: the whole of her is let go at `releaseT`.
     */
    sternHold?: { x: number; z: number; forS: number; pitchDeg: number };
    /**
     * When the ice cracks her hull on screen (shown s): each plays in
     * slow-mo on the cinematic camera. Looks only, never physics; a
     * crossover does not take it (only her own model cracks).
     */
    cracksAtT?: readonly number[];
  };
  /**
   * Weight taken off her during her story (physics of mass, from her
   * story's sources: the Endurance's boats and stores lowered to the floe,
   * her mainmast fallen onto it, what was salvaged from her wreck). At
   * shown `t` the body that holds ship-frame (`x`, `z`) loses `massT`
   * tonnes there; `volumeM3` (m³, with `compartmentId`) is the room those
   * things took in that space, given back to the sea (its permeability
   * rises). Her draught at t = 0 is unchanged (the weight was aboard
   * then). A crossover leaves it out (it is her story's gear). Missing:
   * nothing comes off.
   */
  cargoOff?: readonly CargoOff[];
  /** She reaches shelter at this shown time if still afloat: the run ends `floated`. */
  shelter?: { t: number; name: string };
  /** Her What if "Calm seas on the tow" (`CalmTowSpec`). Missing: none. */
  calmTow?: CalmTowSpec;
  /**
   * How much faster than real time the way down plays once every part is
   * under (shown time runs this many times slower than real). Missing:
   * DESCENT_TIME_SCALE (6). 1: in real time (ruling R11).
   */
  descentTimeScale?: number;
  /**
   * Ruling R22 (the Carpathia): a whole hull that lands on its bow in water
   * shallower than she is long swings down about that contact no faster
   * than the water lets it (her weight in water against pressure drag on
   * her plan: `descent.ts`, `pivotRate`), and logs `stern-lands` when her
   * stern reaches the floor, not as her bow touches. Missing: the 1.0
   * plough rule (she eases to rest in a few seconds).
   */
  pivotDrag?: true;
  /**
   * How deep her bow ploughs into the floor when she lands nose first (m),
   * a rule as the plough is (`descent.ts`): one no deeper than the bedding
   * (`BOW_BEDDED_M`, 3 m) rests level. Hers, wherever she sinks (it is
   * her size, not the story's). Missing: `BOW_PLOUGH_M` (15 m, the
   * Titanic's bow), every ship before the Endurance.
   */
  bowPloughM?: number;
  /**
   * Her scripted events (`scripted`) count from her first hit, not from
   * t = 0: a What if whose first torpedo comes late (the Carpathia's
   * U-boat alone) has no rockets or boats before it. Missing: from t = 0.
   */
  scriptedFromFirstHit?: true;
  /**
   * Per-part wreck rules after a break (a rule, not physics, like `wreck`):
   * the bow by the `wreck` rule's terms; the stern, once wholly under,
   * rolls over during its fall and lands at `restDeg` (about 180: upside
   * down). Missing: `wreck`, else the 1.0 rest, for each part.
   */
  wreckParts?: {
    bow?: { restDeg: number; minListDeg: number };
    /** `rollDegS`: its rate (degrees per real second) from when it is
     *  wholly under; missing, STERN_CAPSIZE_DEG_S. */
    stern?: { capsize: true; restDeg: number; rollDegS?: number };
  };
  /**
   * The sea floor near a coast (a floor that varies with position): depth
   * from the distance offshore, plus rock bumps. The sim's floor, the
   * scene's floor and the camera's clamp all read `floorAt`
   * (sim/seabed.ts). Missing: the flat floor at `seaDepthM`.
   */
  seabed?: SeabedSpec;
  /**
   * The hole a What-if gives a compartment the real night did not tear
   * (a `"rocks"` ship's, and a `"collision"` ship's: the Olympic's).
   * Missing: the iceberg's 0.2 m² on her starboard side.
   */
  gash?: {
    side: "port" | "starboard";
    zLow: number;
    zHigh: number;
    areaM2: number;
  };
  /**
   * Heeling moments from outside (physics with cited inputs), in roll like
   * any moment. `wind`: a steady wind from `fromDeg` (earth, + to port of
   * her heading at the first event, the way the wind comes from) of `kn`
   * knots on `areaM2` of her side, its centre `leverM` above the centre of
   * the underwater side, drag coefficient `cd`: M = ½ ρ_air C_d A V²
   * cos β |cos β| h, β off her beam. `rock`: a mass (t) held at a
   * ship-frame point from shown `t`.
   */
  heel?: {
    wind?: {
      fromDeg: number;
      /** The steady breeze (knots): the settle's, and between gusts. */
      kn: number;
      areaM2: number;
      leverM: number;
      cd: number;
      /**
       * Gusts on top of the breeze (`Gust`, the Vasa's): V(t) in the
       * moment is the strongest gust's speed then, else `kn`. Her settle
       * sees only the breeze; `SimOptions.gusts: false` leaves them out.
       * Missing: the steady wind (every earlier ship).
       */
      gusts?: readonly Gust[];
      /**
       * n in a factor cosⁿ(heel) on the moment: a heeled sail shows less
       * area to the wind and its lever drops (the US Navy's wind-heel
       * lever takes n = 2). Missing: no factor (every earlier ship).
       */
      heelPower?: number;
      /**
       * Her sails' part of `areaM2` (m²) and their centre's lever (m, as
       * `leverM`): another ship in this story sets no sails, so a
       * crossover scales only the rest (her hull and castles) by windage.
       * Missing: no sails (all of `areaM2` is her side).
       */
      sails?: { areaM2: number; leverM: number };
    };
    rock?: { t: number; massT: number; x: number; y: number; z: number };
    /**
     * Weight moved across her (her people at their muster stations and
     * her boats swung out on one side): `massT` shifted from the centre
     * line to `y` (m, + to port), ramped in from shown `fromT` to `toT`.
     * A moment only (massT·g·y), no weight added.
     */
    muster?: {
      fromT: number;
      toT: number;
      massT: number;
      y: number;
      /**
       * Another ship in this story (a crossover) takes the mass scaled by
       * her displacement over the story ship's (the Carnival Triumph's
       * bilge water and wind: a small ship lists about as much, never
       * over). Missing: the mass as given (every other story's people).
       */
      perDisplacement?: true;
      /**
       * Her crew's answer to her own list (the Lexington's oil, moved
       * across her to bring her level): another ship in this story (a
       * crossover) lists as her own physics takes her, so moves none.
       * Missing: the weight moves in every ship of the story.
       */
      ownList?: true;
    };
  };
  /**
   * The blackout from the water (a rule, its threshold calibrated): the
   * lights go out (`lights-out`) and the pumps stop once the water in
   * `compartmentId` is `depthM` deep; then `SimFrame.power` is
   * `emergencyLight`, never 0. Replaces the 1.0 dynamo rule. Missing: the
   * dynamo rule.
   */
  blackout?: {
    compartmentId: string;
    depthM: number;
    emergencyLight: number;
    /** Out once |roll| passes this (degrees; a rule, its threshold
     *  calibrated). Missing: only the water. */
    listDeg?: number;
    /**
     * Out at this shown time whatever the water (a rule: a fire in
     * `compartmentId` stopped her generators: the Carnival Triumph's).
     * Only in her own story: another story keeps the water rule alone.
     * Missing: only the water (and `listDeg`).
     */
    atT?: number;
  };
  /**
   * The rest aground (a rule, not physics, like `wreck`): a floating body
   * touching the floor with its way lost and listed at least `minListDeg`
   * toward `restDeg`'s side rolls along `pace` from wherever physics left
   * it, never back, to `restDeg`, seated on the floor; then the run ends
   * `aground`. Missing: no rule.
   */
  aground?: {
    restDeg: number;
    minListDeg: number;
    /** [real s after the first event, roll deg] pace, ascending. */
    pace: readonly (readonly [realT: number, deg: number])[];
    /** The pace's times count from when the rule takes her, not from the
     *  first event (a story whose landing time physics decides: the
     *  Normandie's). Missing: from the first event. */
    paceFromStart?: true;
    /**
     * The rule takes her only while physics is still rolling her on: her
     * weight, the water aboard and buoyancy, the floor's push left out
     * (`freeRollMoment`: her sunk to where buoyancy carries her, at her
     * list and trim then), heel her further toward `restDeg`'s side when
     * it would begin. A ship physics would hold or bring back stays where
     * the floor leaves her (the American Heritage's What-ifs and every
     * ship at her wharf). Missing: no such check (the Normandie, the
     * Concordia).
     */
    onlyWhileHeeling?: true;
  };
  /**
   * Once `aground` fires, shown time runs this many times slower than real
   * (as `descentTimeScale` does under water). Missing: 1.
   */
  agroundTimeScale?: number;
  /**
   * Water in her superstructure boxes weighs where it lies (its own
   * transverse centre: the low side it came in by), not on the centre line
   * (the 1.0 rule: cabins cut it up). A box flooded to the sea's level is
   * then buoyant only by what water cannot fill, as it should be once it
   * is deep in the sea (a cruise ship heeled past her deck edge). Missing:
   * the 1.0 rule.
   */
  boxWaterAtSide?: true;
  /**
   * The share of the breadth at a bulkhead top water spills across along
   * her bulkhead deck (physics, a stated input: her closed splashtight
   * doors, leaking, are the weir). Missing: SPILL_BREADTH (0.1, a liner's
   * deck cut up by cabins and passages).
   */
  spillBreadth?: number;
  /**
   * Air caught in her spaces (physics: Boyle, the orifice laws; sim README
   * "Trapped air"). Each space sealed from the air above the sea keeps its
   * air, squeezed by the sea, and loses it only through openings under the
   * sea where its pressure beats the sea's, and through these leaks.
   * Missing: none (the 1.0 flooding: a space fills to the sea's level).
   */
  trappedAir?: {
    /** Stated slow leak per space (m²), by kind; boxes use `box`. */
    leakM2: Partial<Record<Compartment["kind"] | "box", number>>;
  };
  /**
   * The rogue wave (a rule, not physics, for her roll): its group joins
   * her storm (`stormOf`), its biggest crest at her at `group.t`, and is
   * left out of her ride (`ride: false`). Then one of two:
   *
   * - the roll rule (`peakDeg`, `rollS`, the Poseidon's): her roll eases
   *   (smoothstep) to `peakDeg` over `rollS` real seconds, then physics
   *   owns it from rest (`wave.ts`);
   * - the blow (`blow`, the Queen Mary's): physics only, a breaking
   *   crest's slam on her side as a heeling moment (`WaveBlow`).
   *
   * A wave has exactly one (`buildWorld` refuses neither or both).
   * Missing: no wave.
   */
  wave?: {
    group: WaveGroup;
    /** The roll rule's peak (degrees, + to starboard). Missing: no rule
     *  (a `blow` wave). */
    peakDeg?: number;
    /** Its duration (real s). Missing: no rule (a `blow` wave). */
    rollS?: number;
    /** The breaking crest's blow (physics with stated inputs). Missing:
     *  the roll rule. */
    blow?: WaveBlow;
    /** What if: the smaller wave (its height and, with the roll rule, its
     *  rule's peak). */
    smaller: { heightM: number; peakDeg?: number };
    /** What if: the wave from ahead (its direction); no roll rule, the
     *  group is in her ride. */
    ahead: { dirDeg: number };
    /** What it smashes, aft to forward. `fwd` spots only from ahead (it
     *  breaks over her bow). */
    spots: readonly (WaveSpot & { fwd?: true })[];
    /**
     * The breaking wave's green water and burst windows in her boxes (a
     * rule, not physics: no breaking-wave impact model): during the real
     * wave's roll rule, box `id` (a `superstructure[i].id`) fills to at
     * least `fill` of its volume, linearly from `fromU` to `toU` of
     * `rollS` (0..1); its air goes out with the water's volume. From the
     * hand-off physics carries the water. Only in a run of the real wave
     * (not the smaller one or from ahead) with one of `spots` open (its
     * glass broken: every opening of that spot in the run). Missing: none.
     */
    boxFlood?: readonly {
      id: string;
      fill: number;
      fromU: number;
      toU: number;
      /** The What-if spots whose broken glass lets it in. */
      spots: readonly string[];
    }[];
  };
  /**
   * Fire hoses and fireboats pouring water onto her (`HoseSpec`, the
   * Normandie's fire). `SimOptions.fireWater` scales every rate. Missing:
   * none.
   */
  hoses?: readonly HoseSpec[];
  /**
   * Moored alongside a pier or wharf on her `side` (the Normandie at Pier
   * 88, the American Heritage at the Thalia Street Wharf): the playback
   * holds her beside it (`moored.ts`, a look) and the scene draws `wharf`
   * there, its face at `wharfFaceY`. In the sim her lines hold her only
   * where her story says so: the American Heritage's are a one-point
   * `headway.path` (a ruling); the Normandie's are not modelled. A ship
   * moored at a wharf that ends sitting on the river bed is `aground`. A
   * crossover takes the story's. Missing: she is not moored.
   */
  moored?: { side: "port" | "starboard"; wharf: "pier88" | "thalia" };
  /**
   * Openings low in her hull opened on purpose to settle her on the bottom
   * (Yourkevitch's offer to open the Normandie's sea cocks): added to a
   * run's openings only with `SimOptions.seaCocks`. Missing: none.
   */
  seaCocks?: readonly Opening[];
  /**
   * Openings that are part of her, not damage (the Andrea Doria's engine
   * and boiler casings, which reach the sea only once she is past her
   * beam ends): added to every run of hers, real or What if, from the
   * start (no `t`). Missing: none.
   */
  casings?: readonly Opening[];
  /** An air raid's bombs (`BombSpec`, the Arizona's). Missing: none. */
  bomb?: BombSpec;
  /** An airstrike story's times and What-if data (`AirstrikeSpec`, the
   *  Lexington's). Missing: none. */
  airstrike?: AirstrikeSpec;
  /**
   * Her run keeps the slow step and frames (`SIM_STEP_S`, `SLOW_FRAME_S`)
   * while she floats, the floor touching or not (a rule of the step, not
   * of the physics: the floor contact is implicit, stable at any step).
   * For a story hours long in shallow water (the fire at Pier 88: she lies
   * on the mud for hours before she rolls over). Missing: the first touch
   * of the floor puts the run in fast steps (`FAST_STEP_S`) for good.
   */
  slowOnFloor?: true;
  /**
   * Once `capsized` fires, shown time runs this many times slower than
   * real (as `agroundTimeScale`). Missing: 1.
   */
  capsizeTimeScale?: number;
  /**
   * A rule: a run whose ship is whole, afloat and never `capsized` ends
   * `floated` (`sheltered`) once she is within `maxListDeg` at or after
   * `afterS` shown seconds from the wave (`wave.group.t`). Missing: no
   * such end.
   */
  rideOut?: { afterS: number; maxListDeg: number };
  /**
   * The run's end (shown s after the first event; a rule): there a body
   * afloat keel up ends `capsized`. Missing: END_T (6:00 AM), no such
   * outcome.
   */
  endS?: number;
}
