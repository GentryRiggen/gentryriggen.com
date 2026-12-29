import { TEST_HOOKS_ENABLED, createTestHooks } from "@/lib/game-kit/testHooks";

export { TEST_HOOKS_ENABLED };

export type ShipwreckScreen =
  | "title"
  | "editor"
  | "night"
  | "end"
  | "model"
  | "scene"
  | "lineup"
  | "bath"
  | "beach"
  | "dig"
  | "unplug"
  | "film"
  | "challenges"
  | "stickers";

/** What the dev/e2e model viewer (`/shipwreck?model`) shows. */
export interface ModelViewOptions {
  /** Looks from `pos` at `target` (three.js axes) instead of a preset. */
  look?: { pos: number[]; target: number[] };
  /** Null: whole; a ship-frame x: broken there, the halves drawn apart. */
  breakX?: number | null;
  /** 0..1, the lights. */
  power?: number;
  flicker?: number;
  quality?: "high" | "medium" | "low";
  camera?:
    | "bow"
    | "stern"
    | "side"
    | "top"
    | "break"
    | "bridge"
    | "bow-close"
    | "stern-close"
    | "astern"
    | "break-close"
    | "boat-deck"
    | "bow-port"
    | "gantry"
    | "funnel"
    | "funnel-ahead"
    | "rock"
    | "dome"
    | "keel"
    | "side-port"
    | "decks"
    | "park"
    | "aerial"
    | "stern-aerial"
    | "ahead"
    /** Her picture in the game (`scripts/shipwreck-thumbs.mjs`): the same
     *  three-quarter bow view for every ship, fitted to the frame. */
    | "thumb";
  /** "thumb": bright daylight, a plain sky and the sea at her waterline. */
  stage?: "day" | "night" | "thumb";
  /**
   * A livery id (repainted live, no rebuild), e.g. "cunard-1907" or the
   * Britannic's "liner".
   */
  livery?: string;
  /** The bent bow (R12), radians (ships with a hinge; default 0). */
  bowBend?: number;
  /**
   * Turn the whole ship about her length, degrees to starboard (180: keel
   * up, the Poseidon's; default 0).
   */
  roll?: number;
}

export interface ModelInfo {
  /** True once the model is built and a frame has been drawn. */
  ready: boolean;
  /** Last frame's draw calls and triangles (all passes). */
  calls: number;
  triangles: number;
  /** Triangles in the model itself (instances counted). */
  modelTriangles: number;
  /** How long the last model build took, ms. */
  buildMs: number;
  /** Which ship is on the stage (`spec.id`). */
  ship?: string;
  /** Her livery shown (null: one paint) and the last swap's time, ms. */
  livery?: string | null;
  liveryMs?: number;
}

export interface ShipwreckModelHooks {
  setModelView(view: ModelViewOptions): void;
  getModelInfo(): ModelInfo;
}

/** What `getState()` reports about the night's playback. */
export interface ScenePlaybackInfo {
  /** The ship on the stage ("titanic" | "lusitania" | "fitzgerald" |
   *  "carpathia" | "britannic"). */
  ship: string;
  /** The wreck she plays (her own id, or another ship's: a crossover). */
  wreck: string;
  t: number;
  realT: number;
  phase: string;
  eventsSeen: string[];
  quality: "high" | "medium" | "low";
  camera: string;
  xray: boolean;
  place: string | null;
  playing: boolean;
  speed: number;
  slowMo: boolean;
  /** Movie mode ("Watch the movie"): the game's hooks only (not `?scene`). */
  movie?: boolean;
  done: boolean;
  computedT: number;
  progress: number;
  /** Her lean now (degrees, + to starboard, unwrapped: keel up is about 180); 0 before a run. */
  listDeg: number;
}

/** The scene's hooks (`?scene`, and later the game itself). */
export interface ShipwreckSceneHooks {
  seek(t: number): void;
  play(): void;
  pause(): void;
  setSpeed(speed: 1 | 10 | 30 | 100): void;
  setCamera(camera: string): void;
  setXray(on: boolean): void;
  flyToPlace(place: string | null): void;
  setQuality(quality: "high" | "medium" | "low"): void;
  /** The time button's hour ("real" or one she offers). */
  setTime?(id: string): void;
  /** Free camera to a ship-frame view (target and camera, x fwd, y port, z up). */
  flyToView(
    target: [number, number, number],
    cam: [number, number, number],
    snap?: boolean
  ): void;
  /** The track's events so far (kind, t, realT, index). */
  getEvents(): { kind: string; t: number; realT: number; index?: number }[];
  getState(): ScenePlaybackInfo;
  /** Last frame's draw calls and triangles (every pass) and the camera. */
  /** The toys (and the giant duck) on screen, CSS px (the toy spill). */
  toySpots(): { kind: string; x: number; y: number }[];
  getRenderInfo(): {
    calls: number;
    triangles: number;
    camera: [number, number, number];
    /** Vertical field of view in degrees. */
    fov: number;
    /** Shader programs the renderer holds (grows on each new compile). */
    programs: number;
  } | null;
  /**
   * Each lifeboat's place in her frame now (its keel's middle, so
   * `flyToView` can look at it), and whether it is on her or afloat.
   */
  getBoats(): {
    index: number;
    at: [number, number, number];
    where: "aboard" | "afloat";
  }[];
  /** How many people are drawn (the lifeboats'), and their triangles. */
  getPeople(): {
    count: number;
    triangles: number;
    /** When people splash into the water (shown s). */
    splashes: readonly { from: number; to: number }[];
  };
  /** Whether a named scene object ("iceberg", "coast") is on screen. */
  isShown(name: string): boolean;
  /**
   * Steps the night's computation for up to `budgetMs` now (the game does
   * 6 ms a frame; software WebGL draws few frames, so e2e computes ahead).
   */
  pump(budgetMs: number): void;
  /** Walk the deck (as the Walk button does; no-op without a walk map). */
  startWalk(): void;
  /** Jumps, as the jump button does (on her deck). */
  jumpWalk(): void;
  /** Gets in lifeboat `index` (default: the next due to leave), if any. */
  boardBoat(index?: number): void;
  /** Holds the stick at `forward` and `strafe` (each −1..1; 0, 0 lets go). */
  setWalkInput(forward: number, strafe: number): void;
  /** Turns the walker's view by `yawRad` (positive: to the left). */
  turnWalk(yawRad: number): void;
  /** Tilts the walker's view by `pitchRad` (positive: up). */
  tiltWalk(pitchRad: number): void;
  /** Where the walker is, or null when not walking. */
  getWalk(): WalkHookInfo | null;
  /**
   * Stands the walker in walk area `area` (a deck or a room inside) at
   * ship-frame (x, y), facing `yaw` (rad, 0 the bow, + to port).
   */
  placeWalk(area: string, x: number, y: number, yaw: number): void;
  /** Goes in by a deck door, as the door button (default: the nearest in reach). */
  enterDoor(id?: string): void;
  /** Goes outside, as the Go outside button. */
  goOutside(): void;
  /** Rides her glass lift up or down, as the ▲ ▼ buttons in a car. */
  rideLift(dir: "up" | "down"): void;
  /**
   * Her glass car `lift`'s floor as drawn (ship-frame z), or null while
   * her lifts are not built.
   */
  liftCarZ(lift: string): number | null;
  setLookUnder(on: boolean): void;
  /**
   * Dives to her wreck as the Dive buttons do (false unless the run is
   * done and she rests on the bottom), her ship's finds from the save.
   */
  startDive(): boolean;
  /** Back up out of the dive. */
  leaveDive(): void;
  /** Skips the rest of the way down. */
  skipDiveDown(): void;
  /** Holds the stick and the up/down buttons (each −1..1; zeros let go). */
  setDiveInput(forward: number, strafe: number, rise: number): void;
  /**
   * Puts the sub at earth (x, y, z) (x along her first heading, y to port,
   * z up, 0 the sea), looking along yaw and pitch (rad), next frame. During
   * the way down it is held until the sub arrives (or `skipDiveDown()`),
   * then applied, so a test that places at once should skip first.
   */
  placeDive(x: number, y: number, z: number, yaw: number, pitch: number): void;
  /** Onto the wreckage (as the Float button), and off it. */
  startFloat(): void;
  leaveFloat(): void;
  /** Hops to the piece in reach; blows the whistle; swaps the view. */
  hopFloat(): void;
  whistleFloat(): void;
  swapFloatView(): void;
  /** The wreckage as the player floats on it, or null. */
  getFloat(): FloatHookInfo | null;
  /** The dive now, or null when not diving. */
  getDive(): DiveHookInfo | null;
}

/** What `getFloat()` reports (m from the field's middle, three axes). */
export interface FloatHookInfo {
  on: string;
  near: string | null;
  isHopping: boolean;
  isOutside: boolean;
  isBoatComing: boolean;
  look: number;
  ridden: string[];
  rides: { kind: string; x: number; z: number }[];
}

/** What `getDive()` reports (earth frame, m). */
export interface DiveHookInfo {
  /** "down" (the way down) | "on". */
  phase: string;
  x: number;
  y: number;
  z: number;
  /** The sub's depth under the sea. */
  depthM: number;
  /** The floor's depth under her centre (her story's water). */
  floorM: number;
  /** The site's story id. */
  site: string;
  visibilityM: number;
  found: string[];
  /** The nearest unfound find and how far it is, or null. */
  nearest: { id: string; distanceM: number } | null;
  /** Her finds placed on this wreck. */
  targets: { id: string; x: number; y: number; z: number }[];
  /** The place's other sights, each with a spot to see it from (x, y, z,
   *  yaw, pitch: `placeDive`'s). */
  sights: { id: string; from: [number, number, number, number, number] }[];
}

/** What `getWalk()` reports. */
export interface WalkHookInfo {
  /** "deck" | "water" | "boat". */
  phase: string;
  /** The piece underfoot ("whole" | "bow" | "stern"), "none" in the water. */
  part: string;
  /** Ship frame on deck (m), earth frame in the water. */
  x: number;
  y: number;
  slopeDeg: number;
  /** Her heel at the shown time (degrees, absolute). */
  heelDeg: number;
  /** Sea over the feet (m; negative when dry); 0 in the water. */
  depthM: number;
  lookUnder: boolean;
  /** The walk area underfoot (a deck or a room), null in the water. */
  area: string | null;
  /** Standing in a room inside her. */
  inside: boolean;
  /** Riding a glass lift: its id ("lift-a"), else null. */
  ride: string | null;
}

/** The game's own hooks: start a run, read where it is and how it ended. */
export interface ShipwreckGameHooks {
  /** Picks a ship as the title screen does (and shows the title). */
  setShip(id: string): void;
  /** Picks a wreck for the chosen ship as its card does (another ship's
   *  story, or her own id for hers). */
  setWreck(id: string): void;
  /** The ship chosen ("titanic" | "lusitania" | "fitzgerald" | "carpathia" |
   *  "britannic"). */
  ship(): string;
  startReal(): void;
  /** "Watch the movie": her real run in movie mode, as its button does. */
  startMovie(): void;
  /**
   * Starts a What if with these spots chosen (compartments open; a torpedo
   * or mine ship: where they hit; a storm ship: her leaking hatches, vents
   * and shoal scrapes), and for a torpedo or mine ship whether the
   * portholes are open, for a storm ship the storm ("real" | "calmer" |
   * "worse"), and for a mine ship whether every watertight door is shut
   * and her engines stopped at once (default: neither, as the real
   * morning), and for a rocks ship whether the wind blows her out to sea,
   * and for a wave ship the wave ("real" | "smaller" | "ahead"), and for
   * a fire ship (the Normandie's fire at Pier 88, or any ship in it) the
   * firefighters' water ("little" | "real" | "lot") and whether her sea
   * cocks are opened (a fire has no spots: pass `[]`), and for the
   * Storstad crash (the Empress's night) whether the rammer keeps her bow
   * in the hole ("Storstad backs out" off; her doors are `doorsClosed`),
   * and for the river crash (the American Heritage's afternoon) whether
   * the rammer's steering works and she steams past ("Steering works"),
   * and for the Carnival Triumph's days (or a ship in them) whether the
   * fire never starts and she sails home on time ("The fire never
   * starts"), and for the Endurance's month in the ice (or a ship in it)
   * whether the ice lets go and she steams out ("The ice lets go"), and
   * for the Vasa's afternoon (or a ship in it) whether 150 more tonnes of
   * ballast are stowed and whether the gusts blow (her gunports are
   * `portholesOpen`), and for the Lexington's day (or a ship in it)
   * whether her fuel lines are emptied, whether the planes' torpedoes hit
   * and whether her escort's torpedoes sink her that evening, and for the
   * Felicity Ace's story (or a ship in it) whether the seas are calm on
   * her last morning under tow (her "fire never starts" is
   * `fireNeverStarts`), and for the $1 Yacht's morning (or a ship in it)
   * whether every leak is plugged and she drives off ("Plug the leaks"),
   * and for the Queen Anne's Revenge's evening (or a ship in it) whether
   * she comes in at high tide, slowly, or clear of the sandbar.
   */
  startWhatIf(
    ids: string[],
    portholesOpen?: boolean,
    storm?: string,
    doorsClosed?: boolean,
    enginesStopped?: boolean,
    toSea?: boolean,
    wave?: string,
    fireWater?: string,
    seaCocks?: boolean,
    bowStays?: boolean,
    steeringWorks?: boolean,
    fireNeverStarts?: boolean,
    iceLetsGo?: boolean,
    ballast?: boolean,
    gusts?: boolean,
    fuelPurged?: boolean,
    aerialTorpedoes?: boolean,
    scuttle?: boolean,
    calmTow?: boolean,
    leaksPlugged?: boolean,
    highTide?: boolean,
    slowIn?: boolean,
    steerClear?: boolean
  ): void;
  /** "sank" | "floated" | "broke-in-two" | "aground" | "capsized" once the run is done, else null. */
  getOutcome(): string | null;
  /**
   * Chooses who bumps into her in the Hawke crash (ram mode), as the
   * wreck tray's row does: "hawke" or a ship id (her own reads as HMS
   * Hawke; an unknown id is ignored).
   */
  setRammer(id: string): void;
  /** The rammer chosen ("hawke" or a ship id). */
  rammer(): string;
  /**
   * Starts a ram What if (the chosen rammer, the Hawke crash): the
   * compartment her bow hits (default her middle one), the side ("port" |
   * "starboard", default starboard), whether she is stopped, and the aim
   * (2.0): the angle between the two courses (degrees, clamped to
   * 20..160; default 90, square on) and the rammer's speed ("slow" |
   * "half" | "full", default full) and the sea (2.0: "olympic", the Hawke
   * crash's sunny afternoon, the default, or "empress", the Empress's
   * foggy night). An angle, speed or sea given is kept in the save as the
   * editor's Go keeps it.
   */
  startRamWhatIf(
    hitCompartmentId?: string,
    side?: string,
    stopped?: boolean,
    angleDeg?: number,
    speed?: string,
    sea?: string
  ): void;
  /**
   * Sets the ram What if's aim without dragging (2.0): saves the angle
   * (clamped to 20..160) and speed, if given, as Go does, and starts the
   * editor over from them with her bow at `hitCompartmentId` (a main room;
   * missing or unknown: her middle one). Use on the editor screen.
   */
  setRamAim(angleDeg?: number, hitCompartmentId?: string, speed?: string): void;
  /**
   * The blow of the ram run on the stage (2.0), null outside one: its
   * angle (degrees between the two courses) and speed choice, the
   * rammer's speed then (knots), whether it holed her, how deep the bow
   * went in (m), the gash along her side (m, 0 for a dent) and how many
   * openings her run has.
   */
  getRamBlow(): {
    angleDeg: number;
    speed: string;
    /** The sea (2.0): "olympic" or "empress". */
    sea: string;
    speedKn: number;
    holed: boolean;
    penetrationM: number;
    gashM: number;
    openings: number;
  } | null;
  /**
   * Once the run is done: each ship's fate in ram-mode words ("sank" |
   * "floor" | "capsized" | "filling" | "afloat"; "floor" is sunk onto the
   * shallow floor, "capsized" rolled past 90° and floating so, "filling"
   * afloat at the end with her water still rising) and
   * whether it counts as sunk; the rammer's null outside a ram run. Null
   * while the run is computing.
   */
  getRamEnd(): {
    rammer: string | null;
    target: string;
    targetSank: boolean;
    rammerFate: string | null;
    rammerSank: boolean | null;
  } | null;
  /**
   * Ship crash challenges (1.56). Opens a challenge's aim screen at its
   * start, as its card does (an unknown id is ignored).
   */
  openChallenge(id: string): void;
  /**
   * Plays a try at the open challenge (its aim screen must be showing),
   * as Go does: the room her bow hits (missing: her middle), the side,
   * whether she is stopped, the angle, the speed and the sea (a locked sea
   * wins). Defaults as the aim screen's start.
   */
  playChallenge(aim: {
    hitCompartmentId?: string;
    side?: string;
    stopped?: boolean;
    angleDeg?: number;
    speed?: string;
    sea?: string;
  }): void;
  /** The best stars saved for each challenge won (by id). */
  challengeStars(): Record<string, number>;
  /** Once a challenge's try is done: its id and the stars it won. */
  getChallengeEnd(): { id: string; stars: number } | null;
  /** Paints the ship on the stage in livery `id`, as the paint button does. */
  setLivery(id: string): void;
  /** Her livery now (null: a ship with one paint). */
  livery(): string | null;
  /** Shows her at time `id` ("real" or another she offers), as the time button does. */
  setTime(id: string): void;
  /** The time shown ("real" unless changed). */
  time(): string;
  /** The water light under the surface (0 real, 1, 2). */
  setUnderLight(level: 0 | 1 | 2): void;
}

/** Bath time's hooks (`window.__shipwreckBath`, dev and e2e builds). */
export interface ShipwreckBathHooks {
  info(): {
    ship: string;
    phase: string;
    trouble: string | null;
    filament: string;
    /** The bathroom's surprises found. */
    surprises: number;
    /** Seconds since the hit, and the whole run's (once worked out). */
    clock: number;
    total: number | null;
    words: string;
    sank: boolean;
    pokes: number;
    /** The bath's level (cm; 0 full). */
    level: number;
    /** Her model is built and drawn. */
    isReady: boolean;
    /** Played in 2D, and what the 2D tub is full of. */
    isFlat: boolean;
    goo: string;
    calls: number;
    triangles: number;
    /** Her middle on the screen (px), or null before the scene is up. */
    shipAt: [number, number] | null;
  };
  /** Plays `seconds` on at once. */
  skip(seconds: number): void;
  /** Where a surprise is on the screen (px), or null. */
  spot(id: string): [number, number] | null;
}

/** The beach's hooks (`window.__shipwreckBeach`, dev and e2e builds). */
export interface ShipwreckBeachHooks {
  info(): {
    isReady: boolean;
    calls: number;
    triangles: number;
    found: number;
    bagged: number;
    held: string | null;
    /** What the sea brought this visit, and how each thing hides. */
    things: { id: string; hide: string; x: number }[];
  };
  /** Where a thing lies on the screen (px), or null. */
  spot(id: string): [number, number] | null;
  /** Walks to this far along (m). */
  walkTo(x: number): void;
  pick(id: string): void;
}

/** The dig's hooks (`window.__shipwreckDig`, dev and e2e builds). */
export interface ShipwreckDigHooks {
  info(): {
    isReady: boolean;
    calls: number;
    triangles: number;
    /** years, search, pit, hold or done. */
    stage: string;
    /** How much of her is dug out (0 to 1). */
    share: number;
    pumps: number;
    held: string | null;
    /** Treasures out so far, and what each hold has this visit. */
    got: number;
    finds: string[][];
  };
  /** Where a thing (or "her", "pump-0", "barrel") is on the screen (px). */
  spot(id: string): [number, number] | null;
  go(to: "search" | "pit" | "hold"): void;
  pull(id: string): void;
  /** The held treasure, clean at once. */
  wash(): void;
}

/** Pull the plug's hooks (`window.__shipwreckUnplug`, dev and e2e builds). */
export interface ShipwreckUnplugHooks {
  info(): {
    isReady: boolean;
    calls: number;
    triangles: number;
    phase: string;
    level: number;
    /** Things found this visit, and the one on show. */
    found: number;
    held: string | null;
    /** Rubber ducks thrown in, and gone down the hole. */
    thrown: number;
    gone: number;
    /** What is on the sea bed, and round from the hole where (radians). */
    things: { id: string; cover: string; angle: number }[];
    finds: string[];
    /** The ride down the drain, while there is one. */
    ride: { s: number; ducks: number; isDone: boolean } | null;
    /** The place at the end of it, and what has been poked there. */
    stay: {
      id: string;
      t: number;
      poked: string[];
      isAll: boolean;
      spots: Record<string, [number, number] | null>;
    } | null;
    /** The beach buggy, once it is out. */
    drive: { x: number; y: number; z: number; pearls: number } | null;
  };
  /** Where a thing is on the screen (px), or null. */
  spot(id: string): [number, number] | null;
  /** Plays `seconds` on at once. */
  skip(seconds: number): void;
  look(angle: number, pitch?: number): void;
  pick(id: string): void;
  /** The next ride comes out here. */
  end(id: string): void;
  /** Pushes the buggy's stick (screen ways), and puts her somewhere. */
  drive(x: number, y: number, isTurbo?: boolean): void;
  put(x: number, z: number, yaw: number): void;
}

/** The line-up's hooks (`window.__shipwreckLineup`, dev and e2e builds). */
export interface ShipwreckLineupHooks {
  info(): {
    /** Ships built into the row so far, of `total`. */
    built: number;
    total: number;
    /** The last frame's draw calls and triangles. */
    calls: number;
    triangles: number;
    /** A ship is still standing up or lying down. */
    turning: boolean;
    mode: "lie" | "stand";
    selected: string | null;
    /** The paint each built ship wears (1.31), by item id. */
    liveries: Record<string, string | null>;
  };
  /** The middle of an item's box on screen, CSS px from the page's top
   *  left (null when unknown). */
  screenOf(id: string): { x: number; y: number } | null;
  /** The view: centre and half width, m. */
  view(): { cx: number; cy: number; halfW: number } | null;
}

declare global {
  interface Window {
    __shipwreckLineup?: ShipwreckLineupHooks;
    __shipwreckBath?: ShipwreckBathHooks;
    __shipwreckBeach?: ShipwreckBeachHooks;
    __shipwreckDig?: ShipwreckDigHooks;
    __shipwreckUnplug?: ShipwreckUnplugHooks;
    __shipwreck?: {
      /** The screen the game is showing. Later tasks add more. */
      getScreen(): ShipwreckScreen;
      /** Model viewer only (`?model`, dev and e2e builds). */
      setModelView?(view: ModelViewOptions): void;
      getModelInfo?(): ModelInfo | null;
    } & Partial<ShipwreckSceneHooks> &
      Partial<ShipwreckGameHooks>;
  }
}

/** Puts the hooks on `window` when enabled. Returns a cleanup function. */
export function installTestHooks(
  getScreen: () => ShipwreckScreen,
  model?: () => ShipwreckModelHooks | null,
  scene?: ShipwreckSceneHooks,
  game?: ShipwreckGameHooks
): () => void {
  return createTestHooks<NonNullable<Window["__shipwreck"]>>("__shipwreck", {
    getScreen,
    ...(scene ?? {}),
    ...(game ?? {}),
    ...(model
      ? {
          setModelView: (view: ModelViewOptions) => model()?.setModelView(view),
          getModelInfo: () => model()?.getModelInfo() ?? null,
        }
      : {}),
  });
}
