import { spillOf } from "./toys/spill";
import { rescueRealS, type RescueTime } from "./people/rescue";
import { createStore, type StoreApi } from "zustand/vanilla";
import { boardableBoats, type BoatRide } from "./boatRide";
import { TREASURE_ID, canDive, resetDiveInput } from "./dive";
import { resetWalkInput, walkMapFor } from "./walk";
import { placeFor, type PlaceId } from "./places";
import {
  type Opening,
  type RunOpening,
  type ShipId,
  type ShipSpec,
  type WreckId,
  isDeckOpening,
} from "./ships/types";
import { isMooredAtPier, mooredRunner } from "./moored";
import { defaultWreckOf, getShip, specFor } from "./ships";
import {
  fireNeverStartsSpec,
  hasFireNeverStarts,
} from "./ships/fireNeverStarts";
import { iceLetsGoSpec } from "./ships/iceLetsGo";
import { lashedSpec } from "./ships/lashed";
import { leaksPluggedSpec } from "./ships/leaksPlugged";
import {
  canMeetKraken,
  KRAKEN_TIMES,
  krakenOpenings,
  krakenSpec,
  offersDive,
  type KrakenRun,
} from "./kraken/run";
import { sandbarRun, type SandbarChoice } from "./ships/sandbar";
import { meltRun } from "./ships/melt";
import { snagRun, type SnagChoice } from "./ships/snag";
import {
  isRamMode,
  ramRun,
  ramRunOpenings,
  type RamChoice,
} from "./ram/ramSpec";
import type { RammerKind } from "./ram/types";
import {
  airstrikeRun,
  calmTowRun,
  createSimRunner,
  FINISHER_SPOT,
  type FireWater,
  HIT_STAGGER_S,
  hitTimeS,
  type SimOptions,
  type SimRunner,
  type TorpedoHit,
} from "./sim/run";
import { createRamRunner, type RamRunner } from "./sim/ramRunner";
import { createStoryReplayRunner } from "./sim/storyReplay";
import { sampleTrack, type SimTrack } from "./sim/track";
import type { WaveVariant } from "./sim/wave";
import { leanFromUpright } from "./lean";
import { isAtRunEnd, storyEndT } from "./story";
import type { CameraId, Speed } from "./types";
import type { ShipStyle } from "./style";

/**
 * The night's playback: the sim runner's track as it is computed, the shown
 * time, speed, camera, X-ray and the selected place. The scene reads `t` and
 * samples the track in its frame loop (through `store.getState()`, never
 * React state per frame); the DOM UI subscribes with `useStore`.
 *
 * See components/shipwreck/scene/README.md for the full API.
 */

export type QualityTier = "high" | "medium" | "low";
export const QUALITY_TIERS: readonly QualityTier[] = ["high", "medium", "low"];

/** Seconds around the break and the plunge played at ×1 on the cinematic camera. */
export const SLOWMO_BREAK = { before: 30, after: 45 } as const;
export const SLOWMO_PLUNGE = { before: 45, after: 15 } as const;
/**
 * A torpedo's hit (a track with a second explosion, and holes): its first
 * seconds at ×1 on the cinematic camera, through the second explosion.
 */
export const SLOWMO_HIT_S = 20;
/** And the last seconds of its run-in before the hit. */
export const SLOWMO_HIT_BEFORE_S = 20;
/**
 * A storm ship (a track with a storm): from this long before the big
 * seas (its wave group) through her bow going under, joined to the
 * break's window, at ×1, so the sea that takes her is watched at real
 * speed.
 */
export const SLOWMO_SEAS = { before: 30 } as const;
/**
 * A storm ship: her parts' fall to the floor, from just before the bow
 * strikes to just after the stern lands, at ×½ (a playback slow motion:
 * the stern's roll lasts about 3 s).
 */
export const SLOWMO_HALF = { before: 3, after: 3, speed: 0.5 } as const;
/** A wave ship's roll-over at ×1: seconds before the wave, after keel up. */
export const SLOWMO_WAVE = { before: 6, after: 8 } as const;
/**
 * A rogue wave she rides out (no keel up: the Queen Mary's, 1.52; the
 * Poseidon's smaller wave) at ×1: from SLOWMO_WAVE.before before its crest
 * to this long after it, her lean and her rolls back upright.
 */
export const SLOWMO_RIDE_OUT_S = 40;
/** "Send another wave!" goes back to this long before the boxes go (s). */
export const TOY_WAVE_LEAD_S = 9;
/**
 * Any keel up (a `capsized` event): from this long before it to
 * SLOWMO_WAVE.after after, at ×1. One that comes this soon after the
 * first event (the wave ship's roll) starts at the wave instead
 * (SLOWMO_WAVE.before before it).
 */
export const SLOWMO_CAPSIZE = { before: 30 } as const;
/**
 * A roll onto her side with no keel up (1.53: the Andrea Doria's roll
 * over, the Queen Elizabeth's at her wharf), read from her frames: from
 * `pad` before her lean passes `fromDeg` to `pad` after it passes `toDeg`
 * (or her last frame afloat). Played at ×1 when she rolls through it at
 * `fastDegS` or faster, else at ×`slowSpeed` (a slow lean of minutes is
 * still watched, as a roll, not a blink at ×100).
 */
export const SLOWMO_ROLL = {
  fromDeg: 60,
  toDeg: 105,
  pad: 10,
  fastDegS: 0.25,
  slowSpeed: 10,
} as const;
/** Each funnel's fall (a `funnel-falls` event) at ×1. */
export const SLOWMO_FUNNEL = { before: 6, after: 10 } as const;
/** The ice cracking her hull at ×1 (the Endurance's, 1.66). */
export const SLOWMO_CRACK = { before: 2, after: 9 } as const;
/**
 * The hit on any ship (1.48): a run with a hole that opens this soon
 * after the first event (or a torpedo's explosion) plays SLOWMO_HIT_BEFORE_S
 * before the first event to SLOWMO_HIT_S after its last hit at ×1. A hole
 * that opens later (the Endurance's squeeze, days on) is not the hit.
 */
export const SLOWMO_HIT_OPENS_S = SLOWMO_HIT_S;
/** Every run starts at this speed. */
export const START_SPEED = 30;
/** A storm ship's run starts at this one (her 3¾ hours). */
export const STORM_START_SPEED = 10;
/** A speed the player touched this recently (s) overrides the slow-mo. */
export const SPEED_TOUCH_HOLD_S = 10;
/** The runner's wall-time budget per frame (ms; the sim may run ~0.5 ms over). */
export const RUNNER_BUDGET_MS = 6;
/** While a tail run holds for the runner (nothing moves): a bigger budget. */
export const HOLD_BUDGET_MS = 12;

/** A free-camera view in the ship frame (x forward, y port, z up; m). */
export interface ShipView {
  target: [number, number, number];
  cam: [number, number, number];
  /** Jump there instead of flying. */
  snap?: boolean;
}

/** The walker's state; the scene decides deck or water when `seq` changes. */
export interface WalkState {
  /** "boat": riding a lifeboat (`boat`), on the walk camera. */
  phase: "off" | "deck" | "water" | "boat";
  lookUnder: boolean;
  /** Bumped whenever the walker must be re-placed (start, seek, back on deck). */
  seq: number;
  /** The lifeboat being ridden (phase "boat" only). */
  boat?: BoatRide | null;
}

const WALK_OFF: WalkState = { phase: "off", lookUnder: false, seq: 0 };

/**
 * The dive (spec R1, R10, R21, R25): off, the way down (`down`) or diving
 * (`on`). The scene's DiveRunner builds the dive afresh whenever `seq`
 * changes. `from` is where Back up returns to (the end card or the wreck
 * view); `found` is this ship's found ids (the save's at the start, then
 * each find); `lastFound` the latest find, `n` counting this dive's finds
 * so the card shows each one.
 */
export interface DiveState {
  phase: "off" | "down" | "on";
  from: "end" | "wreck";
  seq: number;
  found: readonly string[];
  lastFound: { id: string; n: number } | null;
}

/**
 * On the wreckage (1.79, `lib/shipwreck/float`): the scene's FloatRunner
 * lays the pieces out afresh whenever `seq` changes; `speed` is the
 * playback speed to go back to (the float itself is real time).
 */
export interface FloatPlayState {
  on: boolean;
  seq: number;
  speed: Speed;
}

const FLOAT_OFF: FloatPlayState = { on: false, seq: 0, speed: START_SPEED };

const DIVE_OFF: DiveState = {
  phase: "off",
  from: "end",
  seq: 0,
  found: [],
  lastFound: null,
};

/** What a run is started with beyond its openings. */
export type RunOptions = Pick<
  SimOptions,
  | "portholesOpen"
  | "storm"
  | "endT"
  | "doorsClosed"
  | "enginesStopped"
  | "toSea"
  | "wave"
  | "fireWater"
  | "seaCocks"
  | "ballast"
  | "gusts"
  | "fuelPurged"
  | "aerialTorpedoes"
  | "scuttle"
  | "calmTow"
  | "highTide"
  | "slowIn"
  | "steerClear"
>;

/** And what the scene needs to know of it (not the sim). */
export interface StartOptions extends RunOptions {
  /**
   * Where each torpedo strikes (ship-frame x, aft first: `torpedoHitXs`).
   * Missing: the first hole in her side at the first moment, if any.
   */
  hits?: readonly number[];
  /**
   * Every torpedo of the run in landing order (`torpedoHits`): where, when
   * and on which side. Missing: one per `hits`, hit k at `hitTimeS(k, n)`
   * on her starboard side (the Lusitania's 1.1 path).
   */
  torpedoes?: readonly TorpedoHit[];
  /**
   * Behind the title and the editor: her opening moment as a still stage
   * whose storm sea (and her ride on it) runs on the wall clock while the
   * playback is paused. Default false.
   */
  preview?: boolean;
  /**
   * Another ship in a story (a crossover) goes down just like the story's
   * own ship did, at the same pace (1.29, `createStoryReplayRunner`), not
   * by her own physics. Ignored for a ship in her own story. Default false.
   */
  likeStory?: boolean;
  /**
   * Ram mode (spec R19): who bumps into her in the Hawke crash and where.
   * A ship of the game (not HMS Hawke, not her own ship) in the collision
   * story makes this a ram run: the run's spec is `ramRun(...).target`
   * (whatever `spec` was given: the same ship in the story), her rammer
   * runs her own sim beside her (`PlaybackState.rammerTrack`), and
   * `likeStory` is ignored (ram mode is always physics). Anything else:
   * an ordinary run.
   */
  ram?: { kind: RammerKind; choice?: RamChoice; livery?: string | null };
  /**
   * The Storstad crash (the Empress's What if, spec R10): the rammer keeps
   * her bow in the hole ("Storstad backs out" off). The run's openings
   * are already only those open while her bow is in (`bowStaysOpenings`);
   * this tells the scene and the words (`stageSpec` sets `staysIn` on the
   * spec's rammer). Ignored for a spec with no rammer, or a ram run.
   * Default false.
   */
  bowStays?: boolean;
  /**
   * The Atlantic Asphalt crash (the American Heritage's What if, spec R9):
   * the rammer's steering works ("Steering works" on), so she steams past
   * and never touches her. The run's openings are already none; the run
   * gets the spec with `rammer.passBy` (`steeringWorksSpec`), so her
   * run-in still plays, and the scene and the words follow it
   * (`stageSpec`). Ignored for a spec with no rammer, a ram run or a
   * preview. Default false.
   */
  steeringWorks?: boolean;
  /**
   * The What if "The fire never starts": the Carnival Triumph's (her R11:
   * no fire, she sails on and docks on time in Galveston) and the Felicity
   * Ace's (her R10: on to Davisville with every car). The run gets the
   * spec with no fire (`fireNeverStartsSpec`), and the scene, the words
   * and the sounds follow it (`stageSpec`). Ignored for a story that is
   * not theirs (`hasFireNeverStarts`), a ram run or a preview. Default
   * false.
   */
  fireNeverStarts?: boolean;
  /**
   * The Endurance's What if "The ice lets go" (her R8): no squeeze, a lead
   * opens and she steams out into open water. The run gets the spec with
   * the ice letting go (`iceLetsGoSpec`), and the scene, the words and the
   * sounds follow it (`stageSpec`). Ignored for a story that is not hers
   * (not `"crushed"`), a ram run or a preview. Default false.
   */
  iceLetsGo?: boolean;
  /**
   * The $1 Yacht's What if "Plug the leaks" (her R7): nothing leaks, and
   * she drives off across the lake. The run gets the spec with her leaks
   * plugged (`leaksPluggedSpec`), and the scene, the words and the sounds
   * follow it (`stageSpec`). Ignored for a story that is not hers (not
   * `"leaky"`), a ram run or a preview. Default false.
   */
  leaksPlugged?: boolean;
  /**
   * The kraken (the ships in `lib/shipwreck/kraken/ships.ts`): the
   * fight, or the run it is lost to. The run gets `krakenSpec`, and the
   * scene, the words and the sounds follow it (`stageSpec`). Ignored for
   * any other ship or story, a ram run or a preview.
   */
  kraken?: KrakenRun;
}

/** A ram run's rammer and choice (`PlaybackState.ram`). */
export interface RamStage {
  kind: ShipId;
  choice: RamChoice;
  /** The rammer's paint (the save's for her ship): her stand-in's colours.
   *  Missing: her default. */
  livery?: string;
}

/**
 * Each torpedo's hit lands `hitTimeS(k, n)` after the first event (the
 * first at 0, the sim opening hit k's holes then): re-exported for the
 * scene.
 */
export { HIT_STAGGER_S, hitTimeS };
/** A torpedo ship's What-if spot for her later torpedo: re-exported. */
export { FINISHER_SPOT };
/** The Carnival Triumph's What if with no fire (R11): re-exported. */
export { fireNeverStartsSpec };
/** The Endurance's What if with the ice letting go (R8): re-exported. */
export { iceLetsGoSpec };
/** The $1 Yacht's What if with her leaks plugged (R7): re-exported. */
export { leaksPluggedSpec };

export interface PlaybackState {
  /** The ship on the stage (the title's choice, then the run's). */
  ship: ShipId;
  /**
   * The wreck she plays (any ship in any wreck): the ship whose story it
   * is, or null for her own. `stageSpec` is the pair's spec, `stageStory`
   * the story's ship. Never null for a ship with no wreck of her own (the
   * Icon of the Seas): her default story.
   */
  wreck: WreckId | null;
  /** The track so far (live arrays while computing), or null before a run. */
  track: SimTrack | null;
  /** The holes in her hull this run was started with (the real night's or
   *  a What if; deck openings go to the sim only). */
  openings: readonly Opening[];
  /** Each torpedo's or mine's hit (ship-frame x, aft first; none for
   *  other ships). */
  hits: readonly number[];
  /** Each torpedo in landing order: x, shown time and side (`TorpedoHit`). */
  torpedoes: readonly TorpedoHit[];
  /**
   * A ship with her own hits (`spec.torpedo`, the Carpathia): each hit's
   * shown time, and the cinematic camera plays each at ×1
   * (`inOwnHitWindow`). Null: the 1.1 rule (`inHitWindow`).
   */
  hitTimesS: readonly number[] | null;
  /**
   * When the ice cracks her (`ShipSpec.iceGrip.cracksAtT`, shown s; the
   * Endurance's): each plays in slow-mo (`SLOWMO_CRACK`). Null: none.
   */
  crackTimesS?: readonly number[] | null;
  /** The title's stage (`StartOptions.preview`): her storm sea runs on. */
  preview: boolean;
  /** This run copies the story's own ship (`StartOptions.likeStory`). */
  likeStory: boolean;
  /** The rammer keeps her bow in the hole (`StartOptions.bowStays`). */
  bowStays: boolean;
  /** The rammer's steering works: she steams past
   *  (`StartOptions.steeringWorks`). */
  steeringWorks: boolean;
  /** No fire: she sails on to port (`StartOptions.fireNeverStarts`). */
  fireNeverStarts: boolean;
  /** The ice lets go: she steams out into open water
   *  (`StartOptions.iceLetsGo`). */
  iceLetsGo: boolean;
  /** Her leaks are plugged: she drives off across the lake
   *  (`StartOptions.leaksPlugged`). */
  leaksPlugged: boolean;
  /** The kraken's run (`StartOptions.kraken`), or null. */
  kraken: KrakenRun | null;
  /** It has given up: the fight's time, held at `KRAKEN_TIMES.hold` until
   *  then, plays on to its end. */
  krakenWon: boolean;
  /**
   * A ram run's rammer and choice (`StartOptions.ram`), or null. The same
   * object for the whole run: `stageSpec` gives the run's spec from it
   * (`ramRun(ship, kind, choice).target`, cached), `stageRammerSpec` hers.
   */
  ram: RamStage | null;
  /**
   * A ram run's rammer's track (her own sim, same shown time as `track`:
   * contact at 0), a new object each pump while computing, as `track`; null
   * for any other run. The scene samples it with
   * `sampleTrack(rammerTrack, t)` for her height, pitch and roll after the
   * blow (her place and heading come from `rammerPose`). Her track may end
   * before or after `computedT`: `sampleTrack` holds her last frame.
   */
  rammerTrack: SimTrack | null;
  /**
   * A wave ship's run: which wave (`SimOptions.wave`) and whether any spot
   * was open (what the wave smashed): the captions' words. Null for the
   * other ships.
   */
  waveRun: { variant: WaveVariant; smashed: boolean } | null;
  /**
   * A fire ship's run (the fire at Pier 88): how much water the
   * firefighters pour (`SimOptions.fireWater`) and whether her sea cocks
   * are open: the captions' words. Null for the other stories.
   */
  fireRun: { water: FireWater; seaCocks: boolean } | null;
  /**
   * A wind ship's run (the Vasa's afternoon): whether the gusts blow
   * (`SimOptions.gusts`), so the scene shows them on the water and the
   * sound blows them. Null for the other stories.
   */
  windRun: { gusts: boolean } | null;
  /**
   * An airstrike run (the Lexington's day): her What-if choices
   * (`SimOptions` `fuelPurged`, `aerialTorpedoes`, `scuttle`), so the scene
   * and the words show only what came. Null for the other stories.
   */
  strikeRun: {
    fuelPurged: boolean;
    aerialTorpedoes: boolean;
    scuttle: boolean;
  } | null;
  /**
   * A tow story's run (the Felicity Ace's): whether the seas were calm on
   * her last morning under tow (`SimOptions.calmTow`), so the scene and
   * the words show what came. Null for the other stories.
   */
  towRun: { calmTow: boolean } | null;
  /**
   * A sandbar story's run (the Queen Anne's Revenge's): the tide, her
   * speed and her course (`sandbarRun`), so the scene lays the bar where
   * the sim has it. Null for the other stories.
   */
  barRun: SandbarChoice | null;
  /**
   * (A melt's too, the Ice Cream Ship's: the same three switches,
   * `meltRun`.)
   * A snag story's run (the Arabia's): her speed, her way and her walls
   * (`snagRun`), so the scene lays the tree where the sim has it. Null for
   * the other stories.
   */
  snagRun: SnagChoice | null;
  /** Water over the selected place's floor (m), updated by the scene. */
  placeWaterM: number;
  /** The last computed frame's time (s); playback and seeks stop here. */
  computedT: number;
  /** True once the runner has finished the whole night. */
  done: boolean;
  /** 0..1, how far the runner has got. */
  progress: number;
  /** Shown seconds after the collision (negative in a pre-roll). */
  t: number;
  /**
   * Where this run's time starts: 0, or minus the ship's pre-roll for a
   * run with holes (a torpedo's run-in before the hit).
   */
  minT: number;
  /**
   * The ship's `timelineTail` for this run (0: the whole run). Until the
   * runner is done the time holds at 0; then `minT` and `t` move to the
   * start of the tail.
   */
  tail: number;
  /**
   * Real seconds after the collision at `t` (the sim's frame time). Equal to
   * `t` until both parts are under; the way down plays faster than real time.
   */
  realT: number;
  playing: boolean;
  /** The speed the player chose. */
  speed: Speed;
  /**
   * True while a slow-mo window holds her below the chosen speed. Begun on
   * the cinematic camera; it lasts to the window's end whatever camera takes
   * over, so a touch to look around never leaps her on.
   */
  slowMo: boolean;
  /**
   * When people are splashing into the water (`people/splash.ts`; the scene
   * sets it while they are shown): played at ×1 on any camera, unless the
   * player picks a speed in it. Empty: nobody does.
   */
  splashWindows: readonly { from: number; to: number }[];
  /** The big ship that comes for everybody (1.84), once it is worked out:
   *  the run goes on to its end. */
  rescue: RescueTime | null;
  camera: CameraId;
  /**
   * Movie mode ("Watch the movie"): the cinematic camera with the HUD tucked
   * away, letterbox bars and chapter cards. Goes off by itself whenever the
   * camera is anything but cinematic (any touch hands control back).
   */
  movie: boolean;
  walk: WalkState;
  dive: DiveState;
  float: FloatPlayState;
  quality: QualityTier;
  xray: boolean;
  place: PlaceId | null;
  /** Bumped on every seek and camera change: the camera rig snaps, not eases. */
  snapId: number;
  /** Bumped by flyToPlace / flyToView: the camera rig flies there. */
  flyId: number;
  /** The view flyToView asked for (null after flyToPlace). */
  flyView: ShipView | null;
  /** Wall-clock seconds when the player last touched the speed (or -Infinity). */
  speedTouchedAt: number;
  /**
   * The story's moment (`t`) the player last picked a speed at, or null
   * since a start or a seek: the windows holding it no longer slow her, so
   * a speed picked in slow motion is the speed she goes.
   */
  speedTouchedT: number | null;
  /**
   * The ship's livery shown (an id in `spec.liveries`; null or an id she
   * does not have: her default). The scene repaints the model live.
   */
  livery: string | null;
  /**
   * Her own style (1.45, "Make her yours": a name, funnels; null: hers).
   * The scene dresses the model live (a BIG name rebuilds it).
   */
  style: ShipStyle | null;
  /**
   * The time of day shown (a `TimeId` she offers; null: her real one,
   * `sceneSettingsFor`). Back to her real one with each new ship.
   */
  time: string | null;
  /**
   * How light the water is under the surface: 0 her real water, 1 and 2
   * clearer and brighter (`UNDER_LIGHT`). Kept across ships.
   */
  underLight: 0 | 1 | 2;
  /**
   * The toy spill (the Tokio Express): how many more waves the player has
   * sent her this run (each throws the next boxes off; the toys stay), and
   * whether the pretend bath ducks are out too.
   */
  toys: { sent: number; ducks: boolean };
}

export interface PlaybackActions {
  /**
   * Starts a new run (the real night or a What if) of `spec`, which becomes
   * the ship on the stage. Resets the time to 0.
   */
  start(
    spec: ShipSpec,
    openings: readonly RunOpening[],
    options?: StartOptions
  ): void;
  /**
   * Puts another ship (or another wreck: `wreck`, default her own, or her
   * default story: `defaultWreckOf`) on the stage: a different one drops
   * the run (the game then starts her own; the scene rebuilds the model).
   */
  setShip(ship: ShipId, wreck?: WreckId): void;
  /** Steps the runner for up to `budgetMs`; call once per frame until done. */
  pump(budgetMs?: number): void;
  /**
   * Advances `t` by `dtReal × speed` (×1 in the slow-mo windows), clamped to
   * the computed frames. `nowS` is the wall clock in seconds.
   */
  tick(dtReal: number, nowS: number): void;
  play(): void;
  pause(): void;
  setSpeed(speed: Speed, nowS?: number): void;
  /** Jumps to `t`, clamped to [minT, computedT] (not while a tail run holds). */
  seek(t: number): void;
  setCamera(camera: CameraId): void;
  /** The kraken has given up: the fight's time runs on to its end. */
  krakenLetsGo(): void;
  /** It drags her under: the fight's run gives way to the sinking's. */
  krakenTakes(): void;
  /** The people's splashes in this run (`splashWindows`). */
  setSplashWindows(windows: PlaybackState["splashWindows"]): void;
  setRescue(rescue: RescueTime | null): void;
  /** Movie mode on (the cinematic camera) or off (the camera as it is). */
  setMovie(on: boolean): void;
  /** Switches to the free camera from the current view, without a snap. */
  takeControl(): void;
  /** Walk the deck (no-op for a ship without a walk map). */
  startWalk(): void;
  /** Back to the orbit camera; zeroes the walk controls. */
  leaveWalk(): void;
  /**
   * Dives to her wreck (spec R1, R2): false (and nothing changes) while
   * already diving, or unless the run is done and she rests on the bottom
   * (`canDive`). Otherwise the
   * dive camera, the way down, paused at the run's end; any walk, X-ray or
   * place is left and the controls zeroed. `found` is her ship's found ids
   * (the save's: the caller reads them).
   */
  startDive(from: "end" | "wreck", found: readonly string[]): boolean;
  /** The way down has ended (the runner calls it): diving. */
  diveArrived(): void;
  /** Skips the rest of the way down (a tap): diving at once. */
  skipDiveDown(): void;
  /** A find was found on this dive (each id once). */
  foundDive(id: string): void;
  /** Back up: the dive off, the orbit camera, the controls zeroed. */
  leaveDive(): void;
  /**
   * Onto the wreckage left floating, in real time (the caller has checked
   * there is some: `floatFieldNow`). The run plays on, so the rest of her
   * can be watched going down from the water.
   */
  startFloat(): void;
  /** Off it again: the free camera, and the speed as it was. */
  leaveFloat(): void;
  /**
   * The walker is in the water. `steppedIn` (default true) is a real step or
   * slide off her deck: then, from the deck, the speed drops (see
   * speedOnGoingIn). False when re-placing found nowhere to stand: no change.
   */
  wentInWater(steppedIn?: boolean): void;
  /** The walker is back on the deck. */
  backOnDeck(): void;
  /**
   * Gets in lifeboat `index` (its `boat-lowered` index) now: it is lowered
   * at once and rows away, the walk camera riding in it. Needs a frame;
   * works on a ship without a walk map.
   */
  boardBoat(index: number): void;
  /** Out of the boat: on her deck if she can be walked, else the free camera. */
  leaveBoat(): void;
  setLookUnder(on: boolean): void;
  setQuality(quality: QualityTier): void;
  setXray(on: boolean): void;
  /**
   * Paints her in livery `id` (null: her default). Nothing else changes:
   * the run's time, playing state and frames stay as they are.
   */
  setLivery(id: string | null): void;
  /** Dresses her in `style` (null: hers), live like `setLivery`. */
  setStyle(style: ShipStyle | null): void;
  /** Shows her at time `id` (null: her real one), live: the run goes on. */
  setTime(id: string | null): void;
  /** How light the water is under the surface (0 her real water). */
  setUnderLight(level: 0 | 1 | 2): void;
  /** Sends the toy spill's giant wave again: back to just before it, with
   *  the boxes already lost and the toys already out left as they are. */
  sendToyWave(): void;
  /** The pretend ducks, out or in. */
  setToyDucks(on: boolean): void;
  /** Flies the free camera to a place (X-ray on for the interior places). */
  flyToPlace(place: PlaceId | null, xray?: boolean): void;
  /** The scene reports the water at the selected place (m). */
  setPlaceWater(depthM: number): void;
  /** Flies (or jumps) the free camera to a ship-frame view. */
  flyToView(view: ShipView): void;
  reset(): void;
}

/**
 * The spec on the stage: her ship in her wreck (`specFor`), or a ram run's
 * struck ship (`ramRun(...).target`: her holes, her way and her rammer).
 * Callers that pick fields pass `ram` too (missing: no ram run).
 */
export function stageSpec(
  s: Pick<PlaybackState, "ship" | "wreck"> &
    Partial<
      Pick<
        PlaybackState,
        | "ram"
        | "bowStays"
        | "steeringWorks"
        | "fireNeverStarts"
        | "iceLetsGo"
        | "leaksPlugged"
        | "kraken"
        | "waveRun"
      >
    >
): ShipSpec {
  if (s.ram) return ramRun(s.ship, s.ram.kind, s.ram.choice).target;
  const spec = specFor(s.ship, s.wreck);
  if (s.fireNeverStarts) return fireNeverStartsSpec(spec);
  if (s.iceLetsGo) return iceLetsGoSpec(spec);
  if (s.leaksPlugged) return leaksPluggedSpec(spec);
  if (s.kraken) return krakenSpec(spec, s.kraken);
  if (s.waveRun?.variant === "lashed") return lashedSpec(spec);
  if (s.steeringWorks) return steeringWorksSpec(spec);
  return s.bowStays ? bowStaysSpec(spec) : spec;
}

/** Each spec with her rammer steaming past, cached (as `bowStaysSpecs`). */
const steeringWorksSpecs = new WeakMap<ShipSpec, ShipSpec>();

/**
 * The spec with her rammer's steering working (`RammerSpec.passBy`, the
 * American Heritage's What if "Steering works", spec R9): the rammer
 * steams past and nothing touches her.
 */
export function steeringWorksSpec(spec: ShipSpec): ShipSpec {
  if (!spec.rammer) return spec;
  let out = steeringWorksSpecs.get(spec);
  if (!out) {
    // No blow, so nothing stops her: a way that slowed after the blow
    // (the Andrea Doria's `headway.profile`) holds at its start.
    const hw = spec.headway;
    out = {
      ...spec,
      rammer: { ...spec.rammer, passBy: true },
      ...(hw?.profile
        ? { headway: { ...hw, profile: [[0, hw.startMs]] } }
        : {}),
    };
    steeringWorksSpecs.set(spec, out);
  }
  return out;
}

/** Each spec with its rammer's bow kept in the hole, cached (the same
 *  object every time, as `specFor` caches crossovers). */
const bowStaysSpecs = new WeakMap<ShipSpec, ShipSpec>();

/** The spec with her rammer staying in the hole (`RammerSpec.staysIn`). */
export function bowStaysSpec(spec: ShipSpec): ShipSpec {
  if (!spec.rammer) return spec;
  let out = bowStaysSpecs.get(spec);
  if (!out) {
    out = { ...spec, rammer: { ...spec.rammer, staysIn: true } };
    bowStaysSpecs.set(spec, out);
  }
  return out;
}

/** A ram run's rammer's spec (her crushed bow, `ramRun(...).rammer`), or null. */
export function stageRammerSpec(
  s: Pick<PlaybackState, "ship"> & Partial<Pick<PlaybackState, "ram">>
): ShipSpec | null {
  if (!s.ram) return null;
  return ramRun(s.ship, s.ram.kind, s.ram.choice).rammer;
}

/** The ship whose story is on the stage (hers, or a crossover's wreck). */
export function stageStory(s: Pick<PlaybackState, "ship" | "wreck">): WreckId {
  return s.wreck ?? defaultWreckOf(s.ship);
}

export type PlaybackStore = StoreApi<PlaybackState & PlaybackActions>;

const INITIAL: PlaybackState = {
  ship: "titanic",
  wreck: null,
  track: null,
  openings: [],
  hits: [],
  torpedoes: [],
  hitTimesS: null,
  crackTimesS: null,
  preview: false,
  likeStory: false,
  bowStays: false,
  steeringWorks: false,
  fireNeverStarts: false,
  iceLetsGo: false,
  leaksPlugged: false,
  kraken: null,
  krakenWon: false,
  ram: null,
  rammerTrack: null,
  waveRun: null,
  fireRun: null,
  windRun: null,
  strikeRun: null,
  towRun: null,
  barRun: null,
  snagRun: null,
  placeWaterM: 0,
  computedT: 0,
  splashWindows: [],
  rescue: null,
  done: false,
  progress: 0,
  t: 0,
  realT: 0,
  minT: 0,
  tail: 0,
  playing: false,
  speed: 10,
  slowMo: false,
  camera: "orbit",
  movie: false,
  walk: WALK_OFF,
  dive: DIVE_OFF,
  float: FLOAT_OFF,
  // iPad first: start at medium; the scene's PerformanceMonitor steps up.
  quality: "medium",
  xray: false,
  place: null,
  snapId: 0,
  flyId: 0,
  flyView: null,
  speedTouchedAt: -Infinity,
  speedTouchedT: null,
  livery: null,
  style: null,
  time: null,
  underLight: 0,
  toys: { sent: 0, ducks: false },
};

/**
 * Going in this close (s of sim time) before her last piece goes under drops
 * the speed to ×1, so Look under shows her go down.
 */
export const WATCH_HER_GO_S = 300;

/**
 * The speed change when the walker goes into the water from her deck: ×1 if
 * her last piece goes under within WATCH_HER_GO_S, else at most ×10 (a faster
 * speed comes down to ×10, a slower one stays). When she has gone under is
 * `track.sankAtT`, which the run sets as soon as its computed frames reach
 * it: while it is null she is afloat through every frame computed so far, so
 * she is not known to go soon. The player can speed up again either way.
 */
export function speedOnGoingIn(
  track: SimTrack | null,
  t: number,
  speed: Speed
): Partial<Pick<PlaybackState, "speed" | "slowMo">> {
  const sank = track?.sankAtT ?? null;
  if (sank !== null && sank >= t && sank - t <= WATCH_HER_GO_S)
    return { speed: 1, slowMo: false };
  if (speed > 10) return { speed: 10, slowMo: false };
  return {};
}

/** Why the cinematic camera slows down (`SlowMoWindow.why`). */
export type SlowMoWhy =
  | "hit"
  | "crack"
  | "break"
  | "funnel"
  | "plunge"
  | "capsize"
  | "roll"
  | "wave"
  | "seas"
  | "fall";

/** A stretch of shown time the cinematic camera plays at `speed`. */
export interface SlowMoWindow {
  from: number;
  to: number;
  speed: number;
  why: SlowMoWhy;
}

/** What of the run (not the track) the hit windows need. */
export interface SlowMoRun {
  openings?: readonly Opening[];
  hits?: readonly number[];
  hitTimesS?: readonly number[] | null;
  crackTimesS?: readonly number[] | null;
}

/**
 * Every slow-mo window of a run, sorted by `from` (they may overlap: the
 * speed at a moment is the slowest window holding it, `slowMoSpeedIn`).
 * Display time only: read from the track's events and times, never
 * changing the track, the sim or the runner.
 *
 * - hit: the first event (any cause: iceberg, torpedo, mine, rocks, a
 *   collision, a bomb) on a run whose hole opens with it (`SLOWMO_HIT_*`;
 *   a torpedo's run-in before it and its later hits after it). A ship with
 *   her own hits (`run.hitTimesS`): each of those instead. Needs `run`.
 * - crack: each time the ice cracks her (`run.crackTimesS`,
 *   `SLOWMO_CRACK`; the Endurance's).
 * - break, plunge: `SLOWMO_BREAK`, `SLOWMO_PLUNGE`.
 * - funnel: each `funnel-falls` (`SLOWMO_FUNNEL`).
 * - capsize: keel up (`SLOWMO_CAPSIZE`; the wave ship's from the wave).
 * - roll: her roll onto her side, no keel up and no storm (`rollOver`,
 *   `SLOWMO_ROLL`).
 * - wave: a rogue wave (a storm group out of her ride) she rides out with
 *   no keel up, from just before its crest (`SLOWMO_RIDE_OUT_S`).
 * - seas, fall: a storm ship's (no keel up) big seas through bow-under at
 *   ×1 (`SLOWMO_SEAS`), her parts' fall at ×½ (`SLOWMO_HALF`).
 */
export function slowMoWindows(
  track: SimTrack | null,
  run?: SlowMoRun
): readonly SlowMoWindow[] {
  if (!track) return NO_WINDOWS;
  const out: SlowMoWindow[] = [];
  const push = (from: number, to: number, why: SlowMoWhy, speed = 1) =>
    out.push({ from, to, speed, why });
  let capsized: number | null = null;
  let under: number | null = null;
  let lands: number | null = null;
  let sternLands: number | null = null;
  let explosion = false;
  let atStart = false;
  for (const e of track.events) {
    if (e.kind === "capsized" && capsized === null) capsized = e.t;
    else if (e.kind === "bow-under" && under === null) under = e.t;
    else if (e.kind === "bow-lands" && lands === null) lands = e.t;
    else if (e.kind === "stern-lands" && sternLands === null) sternLands = e.t;
    else if (e.kind === "explosion") explosion = true;
    else if (e.kind === "funnel-falls")
      push(e.t - SLOWMO_FUNNEL.before, e.t + SLOWMO_FUNNEL.after, "funnel");
    if (Math.abs(e.t) < 1) atStart = true;
  }
  // The hit.
  if (run) {
    const openings = run.openings ?? [];
    if (openings.length > 0) {
      if (run.hitTimesS) {
        for (const h of run.hitTimesS)
          push(h - SLOWMO_HIT_BEFORE_S, h + SLOWMO_HIT_S, "hit");
      } else if (
        explosion ||
        (atStart && openings.some((o) => (o.t ?? 0) <= SLOWMO_HIT_OPENS_S))
      ) {
        const n = Math.max(run.hits?.length ?? 1, 1);
        push(-SLOWMO_HIT_BEFORE_S, SLOWMO_HIT_S + hitTimeS(n - 1, n), "hit");
      }
    }
  }
  for (const c of run?.crackTimesS ?? [])
    push(c - SLOWMO_CRACK.before, c + SLOWMO_CRACK.after, "crack");
  const b = track.brokeAtT;
  if (b !== null)
    push(b - SLOWMO_BREAK.before, b + SLOWMO_BREAK.after, "break");
  const s = track.sankAtT;
  if (s !== null)
    push(s - SLOWMO_PLUNGE.before, s + SLOWMO_PLUNGE.after, "plunge");
  if (capsized !== null) {
    // Keel up at ×1. A wave ship's roll follows her wave at once: from
    // just before the wave (a run that capsizes has no storm seas window:
    // her sea is one wave and a long float).
    const from =
      capsized <= SLOWMO_CAPSIZE.before
        ? -SLOWMO_WAVE.before
        : capsized - SLOWMO_CAPSIZE.before;
    push(from, capsized + SLOWMO_WAVE.after, "capsize");
  } else if (!track.storm) {
    const roll = rollOver(track);
    if (roll) push(roll.from, roll.to, "roll", roll.speed);
  } else {
    // A rogue wave she rides out (the group out of her ride): her lean and
    // her rolls back upright at ×1.
    for (const g of track.storm.groups ?? [])
      if (g.ride === false)
        push(g.t - SLOWMO_WAVE.before, g.t + SLOWMO_RIDE_OUT_S, "wave");
    const first = lands ?? b;
    const last = sternLands ?? s;
    if (first !== null && last !== null)
      push(
        first - SLOWMO_HALF.before,
        last + SLOWMO_HALF.after,
        "fall",
        SLOWMO_HALF.speed
      );
    const groups = track.storm.groups;
    if (under !== null && groups && groups.length > 0) {
      let seas = groups[0].t;
      for (const g of groups) seas = Math.min(seas, g.t);
      // Joined to the break's window: no ×100 gap between them.
      const end = Math.max(under, b !== null ? b - SLOWMO_BREAK.before : under);
      push(Math.min(seas, under) - SLOWMO_SEAS.before, end, "seas");
    }
  }
  return out.sort((x, y) => x.from - y.from);
}

const NO_WINDOWS: readonly SlowMoWindow[] = [];

/** Her roll onto her side (`SLOWMO_ROLL`): its window and its speed. */
export interface RollOver {
  /** Shown s her lean passes `SLOWMO_ROLL.fromDeg`: the movie's card. */
  t: number;
  realT: number;
  from: number;
  to: number;
  speed: number;
}

/**
 * Her roll onto her side, from her frames while she is afloat (up to her
 * sinking): the first time her lean from upright passes
 * `SLOWMO_ROLL.fromDeg` and the first after it past `toDeg` (or her last
 * frame afloat). Null when she never leans that far, or the track is a
 * storm's or has a keel up (those have their own windows). Data only:
 * no ship ids.
 */
export function rollOver(track: SimTrack | null): RollOver | null {
  if (!track || track.storm) return null;
  if (track.events.some((e) => e.kind === "capsized")) return null;
  const frames = track.frames;
  const last = track.sankAtT ?? Infinity;
  let a = -1;
  let b = -1;
  for (let i = 0; i < frames.length; i += 1) {
    const f = frames[i];
    if (f.t > last) break;
    const lean = leanFromUpright(f.listDeg);
    if (a < 0) {
      if (lean >= SLOWMO_ROLL.fromDeg) a = i;
    } else if (lean >= SLOWMO_ROLL.toDeg) {
      b = i;
      break;
    } else b = i;
  }
  if (a < 0) return null;
  if (b < 0) b = a;
  const fa = frames[a];
  const fb = frames[b];
  const span = Math.max(1e-6, fb.t - fa.t);
  const rate =
    (leanFromUpright(fb.listDeg) - leanFromUpright(fa.listDeg)) / span;
  return {
    t: fa.t,
    realT: fa.realT,
    from: fa.t - SLOWMO_ROLL.pad,
    to: fb.t + SLOWMO_ROLL.pad,
    speed: rate >= SLOWMO_ROLL.fastDegS ? 1 : SLOWMO_ROLL.slowSpeed,
  };
}

/**
 * The slowest window holding `t`, or null outside them all; those that also
 * hold `skipT` (where the player picked a speed) don't count.
 */
export function slowMoSpeedIn(
  windows: readonly SlowMoWindow[],
  t: number,
  skipT: number | null = null
): number | null {
  let speed: number | null = null;
  for (const w of windows)
    if (
      t >= w.from &&
      t <= w.to &&
      !(skipT !== null && skipT >= w.from && skipT <= w.to) &&
      (speed === null || w.speed < speed)
    )
      speed = w.speed;
  return speed;
}

/**
 * `slowMoWindows`, cached per track object (`effectiveSpeed` runs every
 * frame): recomputed when the run's arrays or the track's events and times
 * change (the runner's live arrays grow while computing).
 */
interface WindowsCache {
  /** With the run's hit windows (`effectiveSpeed`) or without. */
  withRun: boolean;
  openings: SlowMoRun["openings"];
  hits: SlowMoRun["hits"];
  hitTimesS: SlowMoRun["hitTimesS"];
  crackTimesS: SlowMoRun["crackTimesS"];
  events: number;
  /** Her frames so far (the roll window reads them). */
  frames: number;
  brokeAtT: number | null;
  sankAtT: number | null;
  windows: readonly SlowMoWindow[];
}
const windowsCache = new WeakMap<SimTrack, WindowsCache[]>();

function cachedWindows(
  track: SimTrack,
  run: SlowMoRun | null
): readonly SlowMoWindow[] {
  let list = windowsCache.get(track);
  if (!list) {
    list = [];
    windowsCache.set(track, list);
  }
  const withRun = run !== null;
  for (const c of list)
    if (
      c.withRun === withRun &&
      (!withRun ||
        (c.openings === run.openings &&
          c.hits === run.hits &&
          c.hitTimesS === run.hitTimesS &&
          c.crackTimesS === run.crackTimesS)) &&
      c.events === track.events.length &&
      c.frames === track.frames.length &&
      c.brokeAtT === track.brokeAtT &&
      c.sankAtT === track.sankAtT
    )
      return c.windows;
  const windows = slowMoWindows(track, run ?? undefined);
  // One entry with the run's hits and one without (`slowMoSpeed`).
  const at = list.findIndex((c) => c.withRun === withRun);
  const entry: WindowsCache = {
    withRun,
    openings: run?.openings,
    hits: run?.hits,
    hitTimesS: run?.hitTimesS,
    crackTimesS: run?.crackTimesS,
    events: track.events.length,
    frames: track.frames.length,
    brokeAtT: track.brokeAtT,
    sankAtT: track.sankAtT,
    windows,
  };
  if (at >= 0) list[at] = entry;
  else list.push(entry);
  return windows;
}

/**
 * The speed the cinematic camera holds at `t` from the track alone (1, or
 * ½ for a storm ship's fall to the floor), or null outside its windows:
 * every window of `slowMoWindows` but the hit (which needs the run's
 * holes: `effectiveSpeed`).
 */
export function slowMoSpeed(track: SimTrack | null, t: number): number | null {
  if (!track) return null;
  return slowMoSpeedIn(cachedWindows(track, null), t);
}

/** True when `t` is inside the slow-mo windows of `track`. */
export function inSlowMoWindow(track: SimTrack | null, t: number): boolean {
  return slowMoSpeed(track, t) !== null;
}

/**
 * True around the hit (see `slowMoWindows`): from SLOWMO_HIT_BEFORE_S
 * before the first event to SLOWMO_HIT_S after the last torpedo's hit, on
 * a run with a hole opening at once (or a torpedo's explosion).
 */
export function inHitWindow(
  track: SimTrack | null,
  openings: readonly Opening[] | undefined,
  t: number,
  /** The run's torpedo hits: the window runs on until the last one's. */
  hitCount = 1
): boolean {
  if (!track) return false;
  const windows = slowMoWindows(track, {
    openings,
    hits: Array.from({ length: Math.max(hitCount, 1) }, () => 0),
  });
  return windows.some((w) => w.why === "hit" && t >= w.from && t <= w.to);
}

/**
 * A ship with her own hits (`PlaybackState.hitTimesS`): true from
 * SLOWMO_HIT_BEFORE_S before each hit (its wake running in) to SLOWMO_HIT_S
 * after it, on a run with holes. Her 10:50 AM torpedo gets its own window.
 */
export function inOwnHitWindow(
  track: SimTrack | null,
  openings: readonly Opening[] | undefined,
  t: number,
  hitTimes: readonly number[]
): boolean {
  if (track === null || (openings?.length ?? 0) === 0) return false;
  for (const h of hitTimes)
    if (t >= h - SLOWMO_HIT_BEFORE_S && t <= h + SLOWMO_HIT_S) return true;
  return false;
}

/**
 * The speed playback actually runs at: on the cinematic camera, the
 * slowest `slowMoWindows` window holding `t` (unless the player touched
 * the speed in the last SPEED_TOUCH_HOLD_S), else the chosen speed. Any
 * other camera only plays out a window already slowing her (`slowMo`). A
 * window the player picked a speed in (`speedTouchedT`) is over for them.
 * In movie mode the windows ahead always hold, however recently the speed
 * was touched.
 */
export function effectiveSpeed(
  s: Pick<
    PlaybackState,
    "track" | "t" | "speed" | "camera" | "speedTouchedAt"
  > &
    Partial<
      Pick<
        PlaybackState,
        "movie" | "slowMo" | "speedTouchedT" | "splashWindows" | "kraken"
      >
    > &
    SlowMoRun,
  nowS: number
): number {
  // The fight is as long as it is: no button hurries it.
  if (s.kraken === "fight") return Math.min(1, s.speed);
  if (isSplashing(s.splashWindows, s.t, s.speedTouchedT ?? null))
    return Math.min(1, s.speed);
  if (s.camera !== "cinematic" && !s.slowMo) return s.speed;
  if (!s.movie && nowS - s.speedTouchedAt < SPEED_TOUCH_HOLD_S) return s.speed;
  if (!s.track) return s.speed;
  const w = slowMoSpeedIn(
    cachedWindows(s.track, s),
    s.t,
    s.speedTouchedT ?? null
  );
  // A window never speeds her up (a slow roll's ×10 under a ×1 pace).
  return w === null ? s.speed : Math.min(w, s.speed);
}

/** Whether people are splashing in at `t`, in a window the player has not
 *  picked a speed in (`skipT`). */
function isSplashing(
  windows: PlaybackState["splashWindows"] | undefined,
  t: number,
  skipT: number | null
): boolean {
  for (const w of windows ?? [])
    if (t >= w.from && t <= w.to)
      return !(skipT !== null && skipT >= w.from && skipT <= w.to);
  return false;
}

/**
 * The speed button to light: the speed she is really going, so the
 * nearest one (×1 for the ×½ fall) while a window slows her.
 */
export function shownSpeed(
  s: Pick<PlaybackState, "track" | "t" | "speed" | "slowMo"> &
    Partial<Pick<PlaybackState, "splashWindows">> &
    SlowMoRun
): Speed {
  if (!s.slowMo || !s.track) return s.speed;
  if (isSplashing(s.splashWindows, s.t, null)) return 1;
  const w = slowMoSpeedIn(cachedWindows(s.track, s), s.t);
  return w !== null && w >= 10 ? 10 : 1;
}

/**
 * The run's torpedoes (`StartOptions.torpedoes`), or, missing, one per hit
 * x at `hitTimeS` on her starboard side (the 1.1 path).
 */
function torpedoesOf(
  hits: readonly number[],
  given: readonly TorpedoHit[] | undefined
): readonly TorpedoHit[] {
  if (given) return given;
  return hits.map((x, k) => ({
    x,
    t: hitTimeS(k, hits.length),
    side: "starboard" as const,
    finisher: false,
  }));
}

/**
 * The speed every run starts at, whatever the last one ended on (it is
 * never saved): ×30, but a storm ship's long afternoon ×10 (at ×30 her sea
 * plays as a time-lapse).
 */
export function startSpeed(spec: ShipSpec): Speed {
  if (spec.kraken) return 1;
  // A wave ship's roll lasts 25 s: at ×30 it would be gone in a blink.
  // The sandbar's evening is over in six minutes: ×10, to see it.
  return spec.cause === "storm" ||
    spec.cause === "wave" ||
    spec.cause === "sandbar" ||
    spec.cause === "snag" ||
    spec.cause === "melt"
    ? STORM_START_SPEED
    : START_SPEED;
}

/** The real time at shown time `t` (the sim's frames carry both). */
export function realTimeAt(track: SimTrack | null, t: number): number {
  // Before the first event (a pre-roll) the clock simply runs.
  if (t < 0 || !track || track.frames.length === 0) return t;
  return sampleTrack(track, t).realT;
}

/**
 * A finished tail run's start: the last `tail` of its story (to the end
 * the timeline shows), whole seconds.
 */
export function tailStartT(track: SimTrack, tail: number): number {
  const end = storyEndT(track, true) ?? lastT(track);
  return Math.max(0, Math.floor(end * (1 - tail)));
}

function tailStart(
  track: SimTrack,
  tail: number,
  snapId: number
): Partial<PlaybackState> {
  const minT = tailStartT(track, tail);
  return { minT, t: minT, realT: realTimeAt(track, minT), snapId: snapId + 1 };
}

/** The last moment there is to play to: a rescue goes on past the run. */
export function lastShownT(
  s: Pick<PlaybackState, "computedT" | "rescue">
): number {
  return Math.max(s.computedT, s.rescue?.to ?? 0);
}

/** The story's clock at a shown time, a rescue's own hours included. */
function clockAt(s: Pick<PlaybackState, "track" | "rescue">, t: number) {
  return realTimeAt(s.track, t) + rescueRealS(s.rescue, t);
}

/** The last moment that can be shown now: the kraken's fight holds the time
 *  until it is won. */
function heldT(
  s: Pick<PlaybackState, "computedT" | "rescue" | "kraken" | "krakenWon">
): number {
  const end = lastShownT(s);
  return s.kraken === "fight" && !s.krakenWon
    ? Math.min(end, KRAKEN_TIMES.hold)
    : end;
}

function lastT(track: SimTrack | null): number {
  if (!track || track.frames.length === 0) return 0;
  return track.frames[track.frames.length - 1].t;
}

export interface PlaybackOptions {
  /** Makes the runner (tests pass a fake). */
  createRunner?: (
    spec: ShipSpec,
    openings: readonly RunOpening[],
    options: RunOptions
  ) => SimRunner;
}

export function createPlaybackStore(
  options: PlaybackOptions = {}
): PlaybackStore {
  const makeRunner =
    options.createRunner ??
    ((spec: ShipSpec, openings: readonly RunOpening[], o: RunOptions) =>
      createSimRunner(spec, openings, o));
  let runner: SimRunner | null = null;
  // A ram run's runner (the same object as `runner`), for her rammer's track.
  let ramRunner: RamRunner | null = null;

  const store = createStore<PlaybackState & PlaybackActions>()((set, get) => {
    /**
     * Walk and dive off, the camera back to orbit if it was walking or
     * diving (callers that pick a camera put theirs after it).
     */
    const walkOff = (): Partial<PlaybackState> => {
      resetWalkInput();
      const s = get();
      return {
        walk: { phase: "off", lookUnder: false, seq: s.walk.seq },
        ...(s.camera === "walk" ? { camera: "orbit" as const } : {}),
        ...diveOff(),
        ...floatOff(),
      };
    };
    /** Off the wreckage (its seq kept), the stick zeroed. */
    const floatOff = (): Partial<PlaybackState> => {
      const s = get();
      if (!s.float.on) return {};
      resetWalkInput();
      return {
        float: { ...s.float, on: false },
        speed: s.float.speed,
        ...(s.camera === "float" ? { camera: "orbit" as const } : {}),
      };
    };
    /** The dive off (its seq, `from` and finds kept), the dive input zeroed. */
    const diveOff = (): Partial<PlaybackState> => {
      const s = get();
      if (s.dive.phase === "off" && s.camera !== "dive") return {};
      resetDiveInput();
      resetWalkInput();
      return {
        dive: { ...s.dive, phase: "off" },
        ...(s.camera === "dive" ? { camera: "orbit" as const } : {}),
      };
    };
    return {
      ...INITIAL,
      start(asked, given, options = {}) {
        const {
          hits: chosen,
          torpedoes: givenTorpedoes,
          preview = false,
          likeStory: askedLikeStory = false,
          ram: askedRam,
          bowStays: askedBowStays = false,
          steeringWorks: askedSteering = false,
          fireNeverStarts: askedNoFire = false,
          iceLetsGo: askedIceFree = false,
          leaksPlugged: askedPlugged = false,
          kraken: askedKraken,
          ...run
        } = options;
        // A ram run (R19): only in the collision story, never in a preview.
        const ram: RamStage | null =
          askedRam &&
          !preview &&
          asked.cause === "collision" &&
          isRamMode(asked.id, askedRam.kind)
            ? {
                kind: askedRam.kind,
                choice: { ...askedRam.choice },
                ...(askedRam.livery ? { livery: askedRam.livery } : {}),
              }
            : null;
        const ramSpecs = ram ? ramRun(asked.id, ram.kind, ram.choice) : null;
        // Steering works (R9 of the Heritage): her rammer steams past.
        const steeringWorks =
          askedSteering && !ram && !preview && !!asked.rammer;
        // The fire never starts (R11 of the Carnival Triumph): home on time.
        const fireNeverStarts =
          askedNoFire && !ram && !preview && hasFireNeverStarts(asked);
        // The ice lets go (R8 of the Endurance): out into open water.
        const iceLetsGo =
          askedIceFree && !ram && !preview && asked.cause === "crushed";
        // The leaks plugged (R7 of the $1 Yacht): off across the lake.
        const leaksPlugged =
          askedPlugged && !ram && !preview && asked.cause === "leaky";
        const kraken =
          askedKraken && !ram && !preview && canMeetKraken(asked)
            ? askedKraken
            : null;
        const spec = kraken
          ? krakenSpec(asked, kraken)
          : ramSpecs
            ? ramSpecs.target
            : steeringWorks
              ? steeringWorksSpec(asked)
              : fireNeverStarts
                ? fireNeverStartsSpec(asked)
                : iceLetsGo
                  ? iceLetsGoSpec(asked)
                  : leaksPlugged
                    ? leaksPluggedSpec(asked)
                    : asked.cause === "wave" && run.wave === "lashed"
                      ? lashedSpec(asked)
                      : asked;
        const likeStory =
          !ram && askedLikeStory && !!spec.story && spec.story !== spec.id;
        ramRunner =
          ramSpecs && ramSpecs.rammer
            ? createRamRunner(
                makeRunner(spec, given, run),
                makeRunner(
                  ramSpecs.rammer,
                  ramRunOpenings(ramSpecs.rammer),
                  run
                )
              )
            : null;
        runner = ramRunner
          ? ramRunner
          : likeStory
            ? createStoryReplayRunner(
                spec,
                getShip(spec.story as ShipId),
                makeRunner,
                run
              )
            : makeRunner(spec, given, run);
        // Moored at a pier or wharf (`spec.moored`): held beside it.
        if (!ramRunner && isMooredAtPier(spec)) runner = mooredRunner(runner);
        // An airstrike's What ifs leave some of her openings out (the
        // runner does the same): only those that come are hers to show.
        // So do a tow story's calm seas (`calmTowRun`).
        const calmGiven = calmTowRun(
          spec,
          given,
          likeStory ? {} : run
        ).openings;
        const shownGiven = spec.airstrike
          ? airstrikeRun(spec, calmGiven, likeStory ? {} : run).openings
          : spec.snag
            ? snagRun(spec, calmGiven, likeStory ? {} : run).openings
            : spec.cause === "melt"
              ? meltRun(spec, calmGiven, likeStory ? {} : run).openings
              : // A sandbar's What ifs open her less, or not at all.
                sandbarRun(spec, calmGiven, likeStory ? {} : run).openings;
        const openings = shownGiven.filter(
          (o): o is Opening => !isDeckOpening(o)
        );
        const firstHole = openings.find(
          (o) => o.side === "starboard" && (o.t ?? 0) === 0
        );
        // Torpedoes and mines (a mine has no track: the HUD counts them).
        const torpedoesGiven =
          spec.cause !== "torpedo" ? undefined : givenTorpedoes;
        const hits =
          spec.cause !== "torpedo" && spec.cause !== "mine"
            ? []
            : (chosen ??
              (torpedoesGiven
                ? torpedoesGiven.map((h) => h.x).sort((a, b) => a - b)
                : firstHole
                  ? [firstHole.x]
                  : []));
        const torpedoes =
          spec.cause !== "torpedo" ? [] : torpedoesOf(hits, torpedoesGiven);
        // The run-in plays before a hit at the first moment only (her
        // U-boat alone strikes at 10:50 AM: no wake comes at 9:15). A rocks
        // ship always gets her lit passage first, whichever rooms the rock
        // opens (even none: she sails past).
        // A rammer steaming past (steering works) still comes up the river.
        // The crane lowers the $1 Yacht in whether or not she leaks.
        // So does the wind's (the Vasa sails out before the first gust),
        // and the planes' (the Lexington's run-in: the planes coming in).
        const pre =
          spec.cause === "rocks" ||
          spec.cause === "wave" ||
          spec.cause === "gust" ||
          spec.cause === "airstrike" ||
          spec.cause === "sandbar" ||
          spec.cause === "snag" ||
          spec.cause === "melt" ||
          spec.cause === "leaky" ||
          steeringWorks ||
          (openings.length > 0 && openings.some((o) => (o.t ?? 0) <= 0))
            ? (spec.preRollS ?? 0)
            : 0;
        const minT = pre > 0 ? -pre : 0;
        const tail = preview ? 0 : (spec.timelineTail ?? 0);
        set({
          ship: spec.id,
          // (The kraken's sea is the Revenge's, whoever is in it: she keeps
          // her own story, to go back to.)
          wreck: (kraken ? asked : spec).story ?? null,
          track: null,
          openings,
          hits,
          torpedoes,
          // An air raid slows for its big bomb and blast (spec R11).
          crackTimesS: spec.iceGrip?.cracksAtT ?? null,
          hitTimesS: spec.torpedo
            ? torpedoes.map((h) => h.t)
            : spec.bomb
              ? [spec.bomb.hitT]
              : null,
          preview,
          likeStory,
          bowStays:
            askedBowStays &&
            !steeringWorks &&
            !ram &&
            !preview &&
            !!spec.rammer,
          steeringWorks,
          fireNeverStarts,
          iceLetsGo,
          leaksPlugged,
          kraken,
          krakenWon: false,
          ram,
          rammerTrack: null,
          waveRun:
            spec.cause === "wave"
              ? { variant: run.wave ?? "real", smashed: given.length > 0 }
              : null,
          fireRun:
            spec.cause === "fire"
              ? {
                  water: likeStory ? "real" : (run.fireWater ?? "real"),
                  seaCocks: !likeStory && run.seaCocks === true,
                }
              : null,
          windRun:
            spec.cause === "gust"
              ? { gusts: likeStory || run.gusts !== false }
              : null,
          strikeRun:
            spec.cause === "airstrike"
              ? {
                  fuelPurged: !likeStory && run.fuelPurged === true,
                  aerialTorpedoes: likeStory || run.aerialTorpedoes !== false,
                  scuttle: likeStory || run.scuttle !== false,
                }
              : null,
          towRun: spec.calmTow
            ? { calmTow: !likeStory && run.calmTow === true }
            : null,
          snagRun:
            spec.cause === "snag" || spec.cause === "melt"
              ? {
                  slowIn: !likeStory && run.slowIn === true,
                  steerClear: !likeStory && run.steerClear === true,
                  doorsClosed: !likeStory && run.doorsClosed === true,
                }
              : null,
          barRun:
            spec.cause === "sandbar"
              ? {
                  highTide: !likeStory && run.highTide === true,
                  slowIn: !likeStory && run.slowIn === true,
                  steerClear: !likeStory && run.steerClear === true,
                }
              : null,
          computedT: 0,
          done: false,
          splashWindows: [],
          toys: { sent: 0, ducks: get().toys.ducks },
          rescue: null,
          progress: 0,
          t: minT,
          realT: minT,
          minT,
          tail,
          slowMo: false,
          speedTouchedT: null,
          // Her real time and her real water: nothing tried in the last run.
          time: null,
          underLight: 0,
          movie: false,
          place: null,
          ...walkOff(),
          snapId: get().snapId + 1,
        });
      },
      setShip(ship, asked) {
        const was = get();
        const story = asked ?? defaultWreckOf(ship);
        const wreck = story === ship ? null : story;
        if (ship === was.ship && wreck === was.wreck) return;
        runner = null;
        ramRunner = null;
        set({
          ship,
          wreck,
          track: null,
          openings: [],
          hits: [],
          torpedoes: [],
          hitTimesS: null,
          crackTimesS: null,
          preview: false,
          likeStory: false,
          bowStays: false,
          steeringWorks: false,
          fireNeverStarts: false,
          iceLetsGo: false,
          leaksPlugged: false,
          kraken: null,
          krakenWon: false,
          ram: null,
          rammerTrack: null,
          waveRun: null,
          fireRun: null,
          windRun: null,
          strikeRun: null,
          towRun: null,
          barRun: null,
          snagRun: null,
          computedT: 0,
          done: false,
          splashWindows: [],
          toys: { sent: 0, ducks: get().toys.ducks },
          rescue: null,
          progress: 0,
          t: 0,
          realT: 0,
          minT: 0,
          tail: 0,
          playing: false,
          slowMo: false,
          place: null,
          placeWaterM: 0,
          flyView: null,
          // Her own default until the game applies her saved livery (the
          // same ship in another wreck keeps hers).
          livery: ship === was.ship ? was.livery : null,
          style: ship === was.ship ? was.style : null,
          // Her real time again.
          time: null,
          ...walkOff(),
          snapId: get().snapId + 1,
        });
      },
      pump(budgetMs = RUNNER_BUDGET_MS) {
        const s = get();
        if (!runner || s.done) return;
        const done = runner.advance(
          s.tail > 0 ? Math.max(budgetMs, HOLD_BUDGET_MS) : budgetMs
        );
        const track = { ...runner.track() };
        // A ram run: both ships' frames are there up to computedT, and
        // once done it runs to the later of the two tracks (her rammer may
        // still be shown afloat after she rests on the floor, R19).
        const computedT = done
          ? Math.max(
              lastT(track),
              ramRunner ? lastT(ramRunner.rammerTrack()) : 0,
              0
            )
          : ramRunner
            ? Math.min(lastT(track), ramRunner.readyT())
            : lastT(track);
        set({
          // A new object each pump so subscribers see the track grow.
          track,
          ...(ramRunner ? { rammerTrack: { ...ramRunner.rammerTrack() } } : {}),
          computedT,
          done,
          progress: done ? 1 : runner.progress(),
          ...(done && s.tail > 0 ? tailStart(track, s.tail, s.snapId) : {}),
        });
      },
      tick(dtReal, nowS) {
        const s = get();
        if (!s.playing || !s.track || !(dtReal > 0)) return;
        // A tail run holds at its first moment until the tail is known.
        if (s.tail > 0 && !s.done) return;
        const speed = effectiveSpeed(s, nowS);
        const end = lastShownT(s);
        const t = Math.min(heldT(s), s.t + dtReal * speed);
        const atEnd = s.done && t >= end;
        const slowMo = speed !== s.speed && !isAtRunEnd({ ...s, t });
        set({
          t,
          realT: clockAt(s, t),
          playing: !atEnd,
          ...(slowMo !== s.slowMo ? { slowMo } : {}),
        });
      },
      play() {
        // Playing leaves the dive (its wreck is the run's end).
        if (get().dive.phase !== "off")
          set({ ...diveOff(), snapId: get().snapId + 1 });
        const s = get();
        // Playing from the end starts the night again (out of a lifeboat:
        // the ride had not happened yet). The end is the end card's, which
        // may stop her a moment before the last frame.
        if (s.done && (s.t >= lastShownT(s) || isAtRunEnd(s))) {
          // The kraken's run starts again with the fight.
          if (s.kraken === "lost") {
            get().start(specFor(s.ship, s.wreck), [], { kraken: "fight" });
            get().setCamera("cinematic");
          }
          set({
            krakenWon: false,
            t: s.minT,
            realT: s.minT,
            // A fresh start, as from the title: its own speed, and the
            // movie camera (the free one is still at the wreck, which can
            // be inside her now she is afloat). Her deck stays walked.
            speed: startSpeed(stageSpec(s)),
            speedTouchedAt: -Infinity,
            speedTouchedT: null,
            slowMo: false,
            snapId: s.snapId + 1,
            ...(s.walk.phase === "boat" ||
            s.camera === "orbit" ||
            s.camera === "float"
              ? {
                  ...walkOff(),
                  camera: "cinematic" as const,
                  place: null,
                  flyView: null,
                }
              : {}),
          });
        }
        set({ playing: true });
      },
      pause() {
        set({ playing: false });
      },
      setSpeed(speed, nowS = performance.now() / 1000) {
        set({
          speed,
          speedTouchedAt: nowS,
          // The start's own speed (-Infinity) is no pick of the player's.
          speedTouchedT: nowS === -Infinity ? null : get().t,
          slowMo: false,
        });
      },
      seek(t) {
        // Seeking leaves the wreckage (it may not be there yet).
        if (get().float.on) set(floatOff());
        // Seeking leaves the dive: its wreck is the run's end.
        if (get().dive.phase !== "off" && !(get().tail > 0 && !get().done))
          set(diveOff());
        const s = get();
        // Holding for the tail: nothing to scrub to yet.
        if (s.tail > 0 && !s.done) return;
        const clamped = Math.max(s.minT, Math.min(heldT(s), t));
        // Back into the fight: it is to be won again.
        if (s.krakenWon && clamped < KRAKEN_TIMES.hold)
          set({ krakenWon: false });
        // Back to before they got in: the ride never happened.
        if (
          s.walk.phase === "boat" &&
          s.walk.boat &&
          clamped < s.walk.boat.at
        ) {
          set({
            t: clamped,
            realT: clockAt(s, clamped),
            speedTouchedT: null,
            slowMo: false,
            ...walkOff(),
            camera: "orbit",
            snapId: s.snapId + 1,
          });
          return;
        }
        set({
          t: clamped,
          realT: clockAt(s, clamped),
          speedTouchedT: null,
          slowMo: false,
          snapId: s.snapId + 1,
          ...(s.walk.phase !== "off"
            ? { walk: { ...s.walk, seq: s.walk.seq + 1 } }
            : {}),
        });
      },
      krakenLetsGo() {
        if (get().kraken === "fight") set({ krakenWon: true });
      },
      krakenTakes() {
        const s = get();
        if (s.kraken !== "fight" || s.krakenWon) return;
        const hers = specFor(s.ship, s.wreck);
        s.start(hers, krakenOpenings(hers), { kraken: "lost" });
        // The same evening, the same sea, seen from the same place.
        set({
          time: s.time,
          underLight: s.underLight,
          movie: s.movie,
          speed: 1,
          playing: s.playing,
          snapId: s.snapId,
        });
      },
      setSplashWindows(splashWindows) {
        set({ splashWindows });
      },
      setRescue(rescue) {
        const s = get();
        // Switched off in the middle of it: back to the run's own end.
        const t = Math.min(s.t, lastShownT({ ...s, rescue }));
        set({ rescue, t, realT: clockAt({ ...s, rescue }, t) });
      },
      setCamera(camera) {
        if (camera === "walk") {
          get().startWalk();
          return;
        }
        // Only their own buttons dive or float (startDive, startFloat).
        if (camera === "dive" || camera === "float") return;
        set({ ...walkOff(), camera, snapId: get().snapId + 1 });
      },
      setMovie(on) {
        if (!on) {
          if (get().movie) set({ movie: false });
          return;
        }
        if (get().camera !== "cinematic") get().setCamera("cinematic");
        set({ movie: true });
      },
      takeControl() {
        if (get().camera !== "orbit") set({ ...walkOff(), camera: "orbit" });
      },
      startWalk() {
        const s = get();
        if (!walkMapFor(s.ship)) return;
        set({
          ...diveOff(),
          ...floatOff(),
          camera: "walk",
          walk: { phase: "deck", lookUnder: false, seq: s.walk.seq + 1 },
          snapId: s.snapId + 1,
        });
      },
      leaveWalk() {
        set({ ...walkOff(), camera: "orbit", snapId: get().snapId + 1 });
      },
      startDive(from, found) {
        const s = get();
        // Already diving: no change (a second start would put the sub back
        // at the top of the way down).
        if (s.dive.phase !== "off") return false;
        if (!canDive(s.track, s.done, s.ram !== null)) return false;
        if (!offersDive(stageSpec(s))) return false;
        const ids: string[] = [];
        for (const id of found) if (!ids.includes(id)) ids.push(id);
        resetDiveInput();
        set({
          ...walkOff(),
          camera: "dive",
          dive: {
            phase: "down",
            from,
            seq: s.dive.seq + 1,
            found: ids,
            lastFound: null,
          },
          playing: false,
          // Her wreck as the run leaves her: the dive is built from the
          // last frame, so the scene shows that frame too.
          // (Any later is the same frame: a rescue goes on past it.)
          t: lastShownT(s),
          realT: clockAt(s, lastShownT(s)),
          xray: false,
          place: null,
          flyView: null,
          snapId: s.snapId + 1,
        });
        return true;
      },
      diveArrived() {
        const d = get().dive;
        if (d.phase === "down") set({ dive: { ...d, phase: "on" } });
      },
      skipDiveDown() {
        get().diveArrived();
      },
      foundDive(id) {
        const d = get().dive;
        if (d.phase === "off" || d.found.includes(id)) return;
        set({
          dive: {
            ...d,
            // Our pretend treasure is not a find: its card, nothing kept.
            found: id === TREASURE_ID ? d.found : [...d.found, id],
            lastFound: { id, n: (d.lastFound?.n ?? 0) + 1 },
          },
        });
      },
      leaveDive() {
        set({ ...walkOff(), camera: "orbit", snapId: get().snapId + 1 });
      },
      startFloat() {
        const s = get();
        if (s.float.on || !s.track) return;
        set({
          ...walkOff(),
          camera: "float",
          float: { on: true, seq: s.float.seq + 1, speed: s.speed },
          speed: 1,
          speedTouchedT: null,
          slowMo: false,
          xray: false,
          place: null,
          flyView: null,
          snapId: s.snapId + 1,
        });
      },
      leaveFloat() {
        if (!get().float.on) return;
        set({ ...walkOff(), camera: "orbit", snapId: get().snapId + 1 });
      },
      wentInWater(steppedIn = true) {
        const s = get();
        if (s.walk.phase === "off") return;
        set({
          walk: { ...s.walk, phase: "water" },
          ...(s.walk.phase === "deck" && steppedIn
            ? speedOnGoingIn(s.track, s.t, s.speed)
            : {}),
        });
      },
      backOnDeck() {
        const s = get();
        if (s.walk.phase === "off") return;
        set({
          walk: { phase: "deck", lookUnder: false, seq: s.walk.seq + 1 },
        });
      },
      boardBoat(index) {
        const s = get();
        if (!s.track || s.track.frames.length === 0) return;
        // Only a boat still in its davits (one already lowering or away
        // would jump back to them).
        if (!boardableBoats(s.track.events, s.t).includes(index)) return;
        resetWalkInput();
        set({
          ...diveOff(),
          ...floatOff(),
          camera: "walk",
          walk: {
            phase: "boat",
            lookUnder: false,
            seq: s.walk.seq + 1,
            boat: { index, at: s.t },
          },
          place: null,
          xray: false,
          // Down the side at once, not hanging in the davits while paused.
          playing: true,
          snapId: s.snapId + 1,
        });
      },
      leaveBoat() {
        const s = get();
        if (s.walk.phase !== "boat") return;
        if (walkMapFor(s.ship)) {
          resetWalkInput();
          set({
            camera: "walk",
            walk: { phase: "deck", lookUnder: false, seq: s.walk.seq + 1 },
            snapId: s.snapId + 1,
          });
        } else get().leaveWalk();
      },
      setLookUnder(on) {
        const s = get();
        if (s.walk.phase === "off") return;
        set({ walk: { ...s.walk, lookUnder: on } });
      },
      setQuality(quality) {
        set({ quality });
      },
      setXray(xray) {
        set({ xray });
      },
      setLivery(livery) {
        if (livery !== get().livery) set({ livery });
      },
      setStyle(style) {
        if (style !== get().style) set({ style });
      },
      setTime(time) {
        if (time !== get().time) set({ time });
      },
      sendToyWave() {
        const s = get();
        const spill = spillOf(s.track, stageSpec(s));
        if (!spill) return;
        set({ toys: { ...s.toys, sent: s.toys.sent + 1 } });
        s.setCamera("cinematic");
        s.seek(spill.t - TOY_WAVE_LEAD_S);
        set({ playing: true });
      },
      setToyDucks(ducks) {
        set({ toys: { ...get().toys, ducks } });
      },
      setUnderLight(underLight) {
        if (underLight !== get().underLight) set({ underLight });
      },
      flyToPlace(place, xray) {
        const s = get();
        set({
          ...(place ? walkOff() : {}),
          place,
          camera: place ? "orbit" : s.camera,
          xray: xray ?? (placeFor(s.ship, place)?.interior ? true : s.xray),
          flyId: s.flyId + 1,
          flyView: null,
        });
      },
      setPlaceWater(depthM) {
        if (Math.abs(depthM - get().placeWaterM) >= 0.05)
          set({ placeWaterM: depthM });
      },
      flyToView(view) {
        const s = get();
        set({
          ...walkOff(),
          place: null,
          camera: "orbit",
          flyView: view,
          flyId: s.flyId + 1,
        });
      },
      reset() {
        runner = null;
        ramRunner = null;
        resetWalkInput();
        resetDiveInput();
        set({
          ...INITIAL,
          walk: { ...WALK_OFF, seq: get().walk.seq },
          dive: { ...DIVE_OFF, seq: get().dive.seq },
          float: { ...FLOAT_OFF, seq: get().float.seq },
          snapId: get().snapId + 1,
        });
      },
    };
  });
  // Movie mode is the cinematic camera's: any other camera ends it (a touch
  // hands control to the free camera, a camera button, a walk or a dive).
  store.subscribe((s) => {
    if (s.movie && s.camera !== "cinematic") store.setState({ movie: false });
  });
  return store;
}

/** The game's one playback store. */
export const playback: PlaybackStore = createPlaybackStore();

export type NightPhase =
  | "settling"
  | "lifeboats"
  | "final-plunge"
  | "breakup"
  | "descent"
  | "wreck"
  | "afloat";

/** Where in the story `t` is, from the track's own events. */
export function phaseAt(track: SimTrack | null, t: number): NightPhase {
  if (!track) return "settling";
  let firstBoat: number | null = null;
  let lastBoat: number | null = null;
  let landed: number | null = null;
  let steady: number | null = null;
  for (const e of track.events) {
    if (e.kind === "boat-lowered" && firstBoat === null) firstBoat = e.t;
    if (e.kind === "last-boat") lastBoat = e.t;
    if (e.kind === "floating-steady") steady = e.t;
    if (e.kind === "bow-lands" || e.kind === "stern-lands")
      landed = Math.max(landed ?? 0, e.t);
  }
  if (landed !== null && t >= landed) return "wreck";
  if (track.sankAtT !== null && t >= track.sankAtT) return "descent";
  if (track.brokeAtT !== null && t >= track.brokeAtT) return "breakup";
  if (steady !== null && t >= steady) return "afloat";
  if (lastBoat !== null && t >= lastBoat) return "final-plunge";
  if (firstBoat !== null && t >= firstBoat) return "lifeboats";
  return "settling";
}

/** The kinds of event that have happened by `t`, in order. */
export function eventsSeen(track: SimTrack | null, t: number): string[] {
  if (!track) return [];
  return track.events.filter((e) => e.t <= t).map((e) => e.kind);
}
