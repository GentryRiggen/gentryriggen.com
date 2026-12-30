import type { ShipId } from "../ships/types";
import type { V3 } from "../walk/slope";
import type { FallenPiece } from "./fallen";

/**
 * The dive's data (docs/superpowers/specs/2026-12-05-shipwreck-dive-design.md,
 * "How it fits together → Data"). Pure: no React, no three.js.
 *
 * Frames: "ship frame" is the sim's (metres, origin on the keel at
 * midships, x forward, y to port, z up from the keel); "earth frame" is
 * the sim's too (x along her heading at the first event, y to port, z up,
 * z = 0 the sea). The scene converts to three.js axes itself.
 */

export type { V3 };

/** What lives at a site (only what a source reports there: ruling R34). */
export type LifeKind =
  | "rattail"
  | "squat-lobster"
  | "brittle-star"
  | "sea-cucumber"
  | "anemone"
  | "starfish"
  | "small-fish"
  | "octopus"
  | "crab"
  | "pollack"
  | "sculpin"
  | "moray"
  | "grouper"
  | "conger";

export interface DiveLife {
  kind: LifeKind;
  /** About how many are drawn near the wreck. */
  count: number;
  /** A shoal in the water, on her hull, or on the floor. */
  where: "school" | "hull" | "floor";
}

/** Which shape shows a sight (`DiveSight`). */
export type SightLook = "bus" | "car" | "helicopter" | "buoy";

/**
 * A big thing the real place has besides her (sights.ts): drawn by her
 * wreck and told about when the sub is near, never a find.
 */
export interface DiveSight {
  /** `^[a-z0-9-]{1,48}$`, unique per site. */
  id: string;
  look: SightLook;
  /** Short name, as on the Go button ("The bus"). */
  name: string;
  /** What it is, in a 6–8-year-old's words. */
  line: string;
  /** Where it stands by her (ours): metres ahead of her stem… */
  ahead: number;
  /** …and out from her side, to port (+) or starboard. */
  side: number;
  /** Turned this far from the way she points (rad, + to port). */
  turn: number;
  /** Its size (m): nose to tail, across, and how high it stands. */
  long: number;
  wide: number;
  high: number;
  /** A buoy: the ship it floats over (it is not drawn over a guest). */
  marks?: ShipId;
}

/** The water and the wreck's look around her: per story (ruling R4). */
export interface DiveSite {
  /** The story whose sea this is (`storyIdOf(spec)`). */
  story: ShipId;
  /** Words: "off the Old Head of Kinsale, Ireland". */
  place: string;
  /** Her real wreck's depth (m), for the real trip down (R10). */
  realDepthM: number;
  water: {
    /** sRGB hex: the water's colour in daylight near the top. */
    surface: number;
    /** sRGB hex: its colour once the daylight is gone. */
    deep: number;
    /** How far you can see at the wreck (m, in the lamp where it is dark). */
    visibilityM: number;
    /** The depth (m) where the daylight is gone to the eye. */
    lightGoneM: number;
    /**
     * The lamp's power here, × (default 1): water so murky that the 6 m
     * arrival (R10) lies past its visibility needs more lamp for her
     * plating to read there (the Lusitania's).
     */
    lampScale?: number;
  };
  /** 0..1: how old the wreck looks (her story's wreck today: R5). */
  age: number;
  rusticles: boolean;
  /**
   * Her wooden deckhouses are gone, eaten by wood-boring sea creatures
   * (the Titanic's wooden wheelhouse is gone; her bronze telemotor stands
   * in the open where it was): the dive does not draw a model's wooden
   * houses (`House.wood` in her recipe). An old wreck in salt water; not
   * a young one, and not Lake Superior's fresh water.
   */
  woodGone: boolean;
  /**
   * Her sails and flags rotted away (the Vasa's): the dive does not draw a
   * model's canvas (`ShipRecipe.sails`, drawn in the same tail of her
   * paint list as wooden houses, so `setWoodGone` takes it away; a ship
   * with both loses both). Missing: her canvas stays (no other ship has
   * any).
   */
  canvasGone?: true;
  /**
   * Too deep for any diver or crewed sub (the Lexington's 3,000 m, found
   * by the Petrel's ROV): the dive is the robot's camera on its cable. A
   * look and words only (the dive's window, `DiveRim`); it moves as the
   * sub does. Missing: the little crewed sub.
   */
  rov?: true;
  /**
   * What grows on her: "seagrass" is a seagrass floor round her (drawn by
   * the place's own floor) and only a little algae on her hull; "algae" is
   * a thin green film on her and nothing else (fresh water).
   */
  growth: "anemones" | "sparse" | "none" | "seagrass" | "algae";
  /** sRGB hex: the colour of the silt on her and the floor. */
  sediment: number;
  life: readonly DiveLife[];
  /** Lost fishing nets (R17): ship-frame spots on the wreck's hull, radius m. */
  nets: readonly { x: number; y: number; z: number; r: number }[];
  /** The place's other sights round her (sights.ts). Missing: none. */
  sights?: readonly DiveSight[];
  /** Words: how long the real trip down takes ("about 2 hours"). */
  realTripDown: string;
  /** One plain line shown as the dive begins. */
  intro: string;
  /** Full https URLs. */
  sources: readonly string[];
}

/**
 * Where a find is.
 *
 * - `hull`: a ship-frame point; the part holding x carries it.
 * - `debris`: on the floor between her parts (only when broken): `along`
 *   0 at the stern part's origin, 1 at the bow part's, `side` metres to
 *   port (+) of the line from the stern part to the bow part.
 * - `floor`: a ship-frame point (x, y, z; z defaults to 0, her keel)
 *   carried by the part holding x, then dropped onto the floor beside her.
 *   `z` lets a wreck on her side put a thing out from her deck, which
 *   faces sideways there.
 * - `fallen`: a `piece` the scene can lay on the floor beside her (the
 *   Britannic's funnel and foremast: fallen.ts, the rule
 *   components/shipwreck/scene/funnelWreck.ts and mastWreck.ts draw by).
 *   Once that piece lies on the floor at the run's end: the ship-frame
 *   point (x, 0, z) through her first part's pose (the scene's), dropped
 *   onto the floor. While it still stands on her: at `standing` (ship
 *   frame), or hidden when `standing` is missing. Hidden while it is
 *   still coming down.
 */
export type FindWhere =
  | { on: "hull"; x: number; y: number; z: number }
  | { on: "debris"; along: number; side: number }
  | { on: "floor"; x: number; y: number; z?: number }
  | {
      on: "fallen";
      piece: FallenPiece;
      x: number;
      z: number;
      standing?: { x: number; y: number; z: number };
    };

/** Which marker model shows a find. */
export type FindLook =
  | "anchor"
  | "propeller"
  | "bell"
  | "wheel"
  | "whistle"
  | "plate"
  | "porthole"
  | "boiler"
  | "name"
  | "rock"
  | "pellets"
  | "mast"
  | "funnel"
  | "rudder"
  | "chain"
  | "winch"
  | "hatch"
  | "plaque"
  | "window"
  | "shell"
  | "bow"
  | "ledge"
  /** A stalked sea lily (a crinoid): the Endurance's. */
  | "lily"
  /** A muzzle-loading cannon's barrel (the Vasa's). */
  | "cannon"
  /** A wooden sea chest (the Vasa's). */
  | "chest"
  /** Gold dust in a dish of sand (the Queen Anne's Revenge's). */
  | "gold"
  /** The pretend treasure chest (`treasureFor`): its own scene piece. */
  | "treasure"
  /** A 1942 navy plane on the sea floor (the Lexington's): a Wildcat
   *  fighter, a Dauntless dive bomber or a Devastator torpedo plane. */
  | "plane"
  | "diveBomber"
  | "torpedoPlane"
  /** Toys out of the Tokio Express's container, drawn giant. */
  | "toyBrick"
  | "toyOctopus"
  | "toyDragon"
  /** An ice cream cone and a spoon, both giant (the Ice Cream Ship's). */
  | "cone"
  | "spoon";

/** A real thing on or by her wreck, with one sourced fact (R4, R21). */
export interface DiveFind {
  /** `^[a-z0-9-]{1,48}$`, unique per ship (the save keeps these). */
  id: string;
  /** Short name on the card. */
  name: string;
  /** What it is, in plain words. */
  line: string;
  /** One real fact, in a 6–8-year-old's words. */
  fact: string;
  where: FindWhere;
  look: FindLook;
  /**
   * Her model already draws it (her anchors, propellers, name, masts,
   * funnels, rudder, the Fitzgerald's bell): the dive adds only its glint
   * and glow there, no marker shape over hers.
   */
  inModel?: true;
  /**
   * Liveries her model does not draw it in (the Olympic's 1918 dazzle
   * paints over her names): a dive of her wearing one leaves it out.
   */
  notInLiveries?: readonly string[];
  /**
   * Hidden when it lies more than `FIND_BURIED_M` under the floor (lie.ts
   * `findPosition`): the giants' finds, whose upper decks an upside-down
   * wreck drives tens of metres into the mud. The older ships' finds keep
   * showing as they always have.
   */
  hidesBuried?: true;
  /**
   * Found only from the side it looks out of (`findUp`): a find on one side
   * of a boat so small that the beam would reach it through her.
   */
  fromItsSide?: true;
  /** A full https URL backing the fact. */
  source: string;
}

/** How the water looks at a depth (water.ts `diveWater`). */
export interface DiveWaterLook {
  /** sRGB hex: the fog's (the water's) colour. */
  fog: number;
  /** FogExp2 density (1/m): 95% fogged at `visibilityM`. */
  density: number;
  /** 0..1: light from everywhere (a whisper in the dark, R13). */
  ambient: number;
  /** 0..1: daylight's share from above. */
  sun: number;
  /** 0..1: the searchlight's power. */
  lamp: number;
  /** How far the searchlight reaches (m). */
  lampRangeM: number;
  /** How far you can see (m): drives the draw distance (R20). */
  visibilityM: number;
}
