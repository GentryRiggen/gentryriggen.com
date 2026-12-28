import { Vector3, type Group, type Object3D } from "three";
import type { TitanicHandles } from "@/components/shipwreck/model/shipModel";
import type {
  DiveSite,
  DiveWaterLook,
  FindLook,
  FindTarget,
  PlacedSight,
  SubState,
  WreckLie,
} from "@/lib/shipwreck/dive";
import { startHop, whistle, type FloatState } from "@/lib/shipwreck/float";
import type { Fight } from "@/lib/shipwreck/kraken/fight";
import type { Rescue } from "@/lib/shipwreck/people/rescue";
import type { SplashPlan } from "@/lib/shipwreck/people/splash";
import type { PlaceId } from "@/lib/shipwreck/places";
import type { StormSpec } from "@/lib/shipwreck/ships/types";
import type { SimFrame } from "@/lib/shipwreck/sim/track";
import type { DaysLight } from "./days";
import type { SceneSettings } from "./settings";
import type { WalkerView } from "./walkCamera";
import {
  boardingElevation,
  type WaveFieldArrays,
} from "@/lib/shipwreck/sim/waves";

/**
 * What the scene's parts share each frame without React: the sampled sim
 * frame, the model's visible parts, and a few effect values. One per scene,
 * written by the ship rig (priority -2) and read by the camera, effects and
 * sea after it.
 */
export interface SceneRuntime {
  frame: SimFrame | null;
  /** True once the sampled frame has two bodies. */
  broken: boolean;
  /** The models: whole (one piece) and split (bow and stern), once built. */
  whole: TitanicHandles | null;
  split: TitanicHandles | null;
  /** The group posed as each sim part right now (null if not drawn). */
  part(name: "whole" | "bow" | "stern"): Group | null;
  /** 0..1 rocket flash this frame (lights the scene and the sea). */
  flash: number;
  /**
   * Her ship is gone from the stage (the Arizona's memorial, today: her
   * outline under the water instead); ShipRig hides her models.
   */
  shipGone: boolean;
  /** True while the sea renders its reflection (effects may skip work). */
  reflecting: boolean;
  /**
   * An object the sea's reflection leaves out (hidden for that render
   * only): a giant's hull marks (`HullDamage`), a draw saved where it
   * would barely show. Null: none.
   */
  unmirrored: Object3D | null;
  /**
   * More objects the reflection leaves out (her story's small deck
   * pieces: the Carnival Triumph's tents, bags and signs), each hidden
   * for that render only. Registered and removed by their owners, always in
   * place: an owner that swapped the list for a new one would leave the
   * others holding the old one, and hidden for good.
   */
  readonly noMirror: Object3D[];
  /**
   * Days and nights (`timeOfDay: "days"`, the Carnival Triumph): this
   * frame's light from her story clock (`days.ts`), written by the
   * environment (priority −1.9) and read by the sky, the sea, her lights
   * and her scene's pieces. Null in every other scene.
   */
  days: DaysLight | null;
  /**
   * The pack ice over the sea (the Endurance's story, `SceneSettings.ice`):
   * the lead round her (centre x, z, half-length, half-width, three axes,
   * 0 when closed), the pool of new ice round her (half-length,
   * half-width), and the penguins' crack (centre x, z, its direction's
   * cos and sin). Written by `PackIce` each frame and read by the sea,
   * which draws the ice (`Sea.tsx`). Null in every other scene.
   */
  ice: {
    lead: [number, number, number, number];
    pool: [number, number];
    crack: [number, number, number, number];
  } | null;
  /**
   * A story's own rule for her lights over the blackout's (the
   * Endurance's, set by her scene): from `onlyEmergencyFromT` (shown s)
   * only her emergency lights burn, at full (her stern light, once her
   * fires were drawn [S]), until `outAtT`; none after. Null: none.
   */
  lightsRule: { onlyEmergencyFromT: number; outAtT: number } | null;
  /** Camera under the sea surface. */
  underwater: boolean;
  /** The place pins' DOM (PlacePins registers, XRay positions them). */
  pins: Map<PlaceId, { el: HTMLElement; label: HTMLElement }>;
  /**
   * Her wake while she has way (a ship with `headway`): the stern on the
   * sea (three x, z), her heading (unit, three x, z), 0..1 of her starting
   * speed, and how far she has come (m). The ship rig writes it.
   */
  wake: {
    x: number;
    z: number;
    dx: number;
    dz: number;
    amount: number;
    length: number;
    /**
     * A turning ship's wake (the Britannic's, `WAKE_PATH_POINTS`): her
     * stern's path back over the last minute or so, three (x, z) pairs
     * from now backward, `pathN` of them (0: the straight wake).
     */
    path: Float32Array;
    pathN: number;
  };
  /**
   * What struck her (`Rammer`, priority −1.6), for the effects and the
   * camera: her origin on the sea (three x, z), her stem (three x, z: her
   * crushed bow's, once crushed),
   * her heading (three's rotation about y) and speed (m/s, for her wake),
   * where along the struck ship she strikes (ship-frame x:
   * `rammerHitXFor`) and whether she is drawn. One object, written in
   * place.
   */
  rammer: {
    x: number;
    z: number;
    bowX: number;
    bowZ: number;
    heading: number;
    speedMs: number;
    hitX: number;
    /** Her stern's distance aft of her origin (m): where her wake starts. */
    sternM: number;
    shown: boolean;
  };
  /**
   * Walking (WalkRunner, priority −1.5): the first-person eyes, null when
   * not walking; CameraRig stands the camera there on the "walk" camera.
   * Diving, DiveRunner writes the sub's eyes here (the "dive" camera).
   */
  walker: WalkerView | null;
  /**
   * The dive (DiveRunner, priority −1.5), null when not diving: the site,
   * the water at the sub's depth, the wreck's lie, the finds placed on it
   * and the sub. One object per dive, its fields written in place.
   */
  dive: DiveRuntime | null;
  /**
   * A request to put the sub somewhere (`requestDivePlace`: the test hooks
   * and the found list's Go): earth frame, yaw and pitch (rad); DiveRunner
   * takes it next frame while diving.
   */
  divePlace: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
  } | null;
  /** The kraken's run (`scene/kraken/`), null in every other. */
  kraken: KrakenRuntime | null;
  /** On the wreckage (FloatRunner, priority −1.5), null when not. */
  float: FloatRuntime | null;
  /**
   * The moonlight round the player on the wreckage at night, for its
   * pieces' shader (`float/rideMesh.ts`): where, and how strong (0: off).
   */
  floatLight: { uEye: { value: Vector3 }; uGlow: { value: number } };
  /** True while floating and looking under (clear water, her lights on). */
  walkLookUnder: boolean;
  /** Bumped each time the walker goes into the sea (the splash). */
  walkSplash: number;
  /** True while floating and Back on deck could put them on her now. */
  walkCanReboard: boolean;
  /**
   * True while the walk controls are hidden (the end card): the keys and any
   * held input do not move the walker. Written by WalkHud.
   */
  walkInputOff: boolean;
  /** For the test hooks: where the walker is (null when not walking). */
  walkInfo: WalkInfo | null;
  /**
   * Inside her (WalkRunner writes them): whether the walker stands in an
   * interior room, the area they stand in (null off her deck), the deck
   * door they last came in by (Go outside's first choice), and a counter
   * bumped each time the lift goes (the HUD's wipe).
   */
  walkInside: boolean;
  walkRoom: string | null;
  walkCameInBy: string | null;
  walkLift: number;
  /**
   * On her deck: the index (in the map's stairs) of the deck door within
   * reach to go in by, or −1. WalkRunner writes it a few times a second.
   */
  walkDoor: number;
  /**
   * Riding her glass lift (WalkRunner writes it each frame; null when not
   * riding): the shaft, the stops from and to (indices, bottom to top),
   * seconds in and the car floor's ship-frame z now. Interior draws the
   * car there and every zone the shaft passes. One object, written in place.
   */
  walkRide: WalkRide | null;
  /**
   * In a glass car, not riding: which ways a ride can go (bit 1 up, bit 2
   * down: a dry stop that way); 0 anywhere else. The HUD's ▲ ▼.
   */
  walkLiftDirs: number;
  /**
   * Her glass cars' floors as drawn (Interior writes them each frame, per
   * lift id, ship-frame z; null while her lifts are not built). WalkRunner
   * keeps a landing's door into a car shut until its car is at that stop.
   */
  walkLiftCarZ: Map<string, number> | null;
  /**
   * A request to stand the walker somewhere (`requestWalkPlace`: the test
   * hooks and the picker's rooms), ship frame, on her whole piece or the
   * piece under x; WalkRunner takes it next frame.
   */
  walkPlace: { area: string; x: number; y: number; yaw: number } | null;
  /**
   * Standing in a room keel up (WalkRunner writes it): the room's id and
   * its water's earth z, which Interior draws instead of the sea's. Null
   * otherwise. One object, written in place.
   */
  walkTurned: {
    room: string;
    /** Earth z of the water's surface. */
    waterZ: number;
    /** The water's surface in her frame: ship z, and its radius (m; 0 dry). */
    shipZ: number;
    radiusM: number;
  } | null;
  /** Counts up each time the turned room opens under the walker (the HUD's caption). */
  walkTurnedOpened: number;
  /**
   * Inside her: each room's shown water level (Interior eases it each
   * frame for the rooms it draws, priority −1.4); WalkRunner's `waterZ`
   * reads it, and a room's target when it is not drawn. Null while the
   * interior is not built.
   */
  interiorLevels: InteriorLevels | null;
  /**
   * Her emergency lights' dip this frame (Interior writes it): 1 is no
   * dip; while her power is at the emergency level it follows
   * `emergencyFlicker`, never under 0.1 (softened for reduced motion). Her
   * emergency lamps' shader multiplies it in (`uEmergency`).
   */
  interiorEmergency: number;
  /**
   * The water around the walker inside her (Interior writes it): 0 dry to 1
   * at a metre, the deepest of their room and the rooms open to it. The
   * sound's wash follows it.
   */
  walkWet: number;
  /**
   * In one of her sea-view rooms (`Room.seaView`: her balcony, stateroom,
   * ocean-view cabin), 0..1 eased (Interior writes it): the night sea is
   * lifted a little by it (her moonlit sea's shader only), so kids see
   * the water out there. 0 anywhere else, and for every other ship.
   */
  walkSeaView: number;
  /**
   * Riding a lifeboat: the player's look, a yaw turned from facing her
   * (radians, + to port) and a pitch (WalkRunner turns both by the drag),
   * and whether a ride's first frame has zeroed it. Effects writes
   * `rideView` into `walker`.
   */
  ride: { yaw: number; pitch: number; aimed: boolean };
  rideView: WalkerView;
  /**
   * The ridden boat's eyes over its keel (m) while people sit in it
   * (`BoatPeople`: level with theirs); null: nobody does.
   */
  rideEyeM: number | null;
  /** When Blackbeard leaves the Queen Anne's Revenge's poop (shown s): he is
   *  at her rail or in a boat from then on; null while he stays. */
  captainT: number | null;
  /** The lifeboats' people drawn this frame (the test hooks). */
  people: { count: number; triangles: number };
  /**
   * The people coming off her into the water now (`splash/SplashPeople`
   * writes it; the drops of `DamageFx` read it), and how much bigger they
   * are drawn at a three.js point. Null: nobody.
   */
  splash: {
    plan: SplashPlan | null;
    scaleAt(x: number, y: number, z: number): number;
  };
  /** The big ship come for them, while she is there (`RescueShip`). */
  rescue: Rescue | null;
  /**
   * A finger on a floating toy (`toys/ToySpill` writes it, the camera reads
   * it): `held` while the press began on one, so the camera waits for a
   * drag before it takes over; `tookAt` is the event time of the last tap a
   * toy took, so it is no half of a double-tap. `spots` lists the toys on
   * screen, for the tests.
   */
  toyTouch: {
    held: boolean;
    tookAt: number;
    spots: (() => { kind: string; x: number; y: number }[]) | null;
  };
  /**
   * While on her deck: the lifeboat beside the walker they can get in
   * (its `boat-lowered` index), or −1. Effects writes it.
   */
  boardable: number;
  /**
   * The storm's sea this frame (a storm ship: her track's storm, the field
   * the sea shader draws and the time it is drawn at; real seconds, or the
   * wall clock on the title's stage). The ship rig writes it; `storm` is
   * null without one.
   */
  sea: {
    storm: StormSpec | null;
    scale: number;
    field: WaveFieldArrays | null;
    t: number;
    /** The sea's height under the camera (the camera rig writes it). */
    atCamera: number;
  };
  /** The sea's surface height (three y) at a three.js (x, z): 0 if calm. */
  seaY(x: number, z: number): number;
  /**
   * Her deck lamps (three.js x, y, z each, `lampCount` of them, up to
   * MAX_LAMPS) and their strength, for the storm's sea, spray, snow and
   * green water to catch (0 when out). The first two are the scene's
   * point lights; the rest light only those shaders.
   */
  lamps: Float32Array;
  lampCount: number;
  lampPower: number;
  /**
   * How far the eye has got used to the dark once her lights are out on a
   * clear night (0..1, eased; the night's environment writes it): the
   * starlight, the sky and the sea lift with it, so her last minutes are a
   * shape against the stars, not black on black.
   */
  darkEyes: number;
  /**
   * A storm's light pinned by the time button (0–1), or null: it follows
   * the clock (`stormLightAt`).
   */
  stormLight: number | null;
  /** A storm's light on her story's clock (`SceneSettings.stormDusk`), or null. */
  stormDusk: SceneSettings["stormDusk"] | null;
  /**
   * Lightning in the pinned storm light (`SceneSettings.moonlit`, the
   * storm at night; off for a player who asks for reduced motion).
   */
  lightning: boolean;
  /** How light the water is under the surface (the store's `underLight`). */
  underLight: 0 | 1 | 2;
  /**
   * White water on the storm's sea where a ship rolled over (the
   * Poseidon's, `poseidonEffects.ts` writes it): three x, z, radius (m)
   * and strength (0–1; 0 none).
   */
  foamPatch: Float32Array;
  /**
   * Her emergency lights' level (0–1) after a blackout (the ship rig
   * writes it): the storm's sea glows round her hull with it, her lit
   * decks under the water (the Poseidon keel up). 0 for every other ship.
   */
  underGlow: number;
  /**
   * The cinematic camera's dip to black at a cut (0 clear – 1 black),
   * written by the camera rig each frame; the movie overlay draws it.
   */
  movieDip: number;
  /**
   * An impact's camera shake on the cinematic camera (0–1, a small kick
   * that dies away in 0.5 s; nothing with reduced motion). The damage
   * effects call it; the camera rig reads and decays `shakeLevel`.
   */
  shake(strength?: number): void;
  /** The shake now (0–1), decayed by the camera rig. */
  shakeLevel: number;
}

/** The dive as the scene sees it (`SceneRuntime.dive`). */
export interface DiveRuntime {
  site: DiveSite;
  /** The water at the sub's depth (`diveWater`). */
  water: DiveWaterLook;
  /** The sub's depth under the sea (m, + down). */
  depthM: number;
  lie: WreckLie;
  /** Her ship's finds placed on this wreck (unplaceable ones left out). */
  targets: (FindTarget & { look: FindLook })[];
  /** The place's other sights by this wreck (sights.ts). */
  sights: readonly PlacedSight[];
  /** The sight the sub is by and looking at, or null. */
  sight: PlacedSight | null;
  /** Found ids (the save's and this dive's). */
  found: Set<string>;
  /** The unfound find in the beam now (its glint), or null. */
  lit: string | null;
  /** Counts up on each soft bump (the thud). */
  bumps: number;
  /** Counts up on each find this dive (the chime). */
  finds: number;
  /** Counts up on each sonar ping (the HUD's button; the ping's sound). */
  pings: number;
  /** 0..1 of full speed (the motor's sound). */
  speed01: number;
  /** Seconds of the way down left (0 once there). */
  arrivingS: number;
  /** The sub now (earth frame), written in place. */
  sub: SubState;
}

/** The kraken as the scene's parts share it (`scene/kraken/Kraken.tsx`). */
export interface KrakenRuntime {
  /** The fight (`lib/shipwreck/kraken/fight.ts`), or null once it is lost. */
  fight: Fight | null;
  /** How its arms move her, over the sim's own pose (rad, m). */
  sway: { roll: number; pitch: number; heave: number };
  /** Where to aim at each arm (earth: x, y level, z up), by its index, and
   *  which side of her it is on (+1 port). */
  aims: { x: number; y: number; z: number; side: 1 | -1 }[];
  /** A cannonball has struck arm `i` at this place (earth), or something
   *  worth `balls` of them. */
  struck(i: number, x: number, y: number, z: number, balls?: number): void;
  /** Somebody has fought back in this fight. */
  hasFired: boolean;
}

/** The float as the scene and its HUD see it (`SceneRuntime.float`). */
export interface FloatRuntime {
  state: FloatState;
  /** The field's middle (three x, z). */
  x: number;
  z: number;
  /** Seen from behind (the figure drawn), or out of their own eyes. */
  isOutside: boolean;
  /** The figure may be drawn (the parents' choice, never a war grave). */
  canSeeMe: boolean;
  /** Count up on each soft bump, whistle and lifeboat's arrival. */
  bumps: number;
  whistles: number;
  boats: number;
}

/** A glass lift ride as the scene sees it (`SceneRuntime.walkRide`). */
export interface WalkRide {
  lift: string;
  from: number;
  to: number;
  s: number;
  z: number;
}

/** `walkLiftDirs`: a ride up is possible. */
export const LIFT_UP = 1;
/** `walkLiftDirs`: a ride down is possible. */
export const LIFT_DOWN = 2;

/** The walker for the test hooks. */
export interface WalkInfo {
  phase: "deck" | "water" | "boat";
  part: "whole" | "bow" | "stern" | null;
  /** Ship frame on deck (m), earth frame in the water. */
  x: number;
  y: number;
  slopeDeg: number;
  /** Her heel at the shown time (degrees, absolute; tests key on it). */
  heelDeg: number;
  /** Sea over the feet (m; negative when dry); 0 in the water. */
  depthM: number;
  area: string | null;
  /** Standing in a room inside her. */
  inside: boolean;
  /** Riding a glass lift: its id, else null (missing: not riding). */
  ride?: string | null;
}

/** The rooms' eased water levels (`SceneRuntime.interiorLevels`). */
export interface InteriorLevels {
  /** Each room's index in `shown` and `drawn`. */
  slot: ReadonlyMap<string, number>;
  /** Earth z (−Infinity dry), valid where `drawn` is 1. */
  shown: Float64Array;
  /** 1 for a room eased last frame (its zone drawn), else 0. */
  drawn: Uint8Array;
}

/** Points along a turning ship's wake (`SceneRuntime.wake.path`). */
export const WAKE_PATH_POINTS = 8;

/** Room for her deck lamps in `SceneRuntime.lamps`. */
export const MAX_LAMPS = 8;

export function createSceneRuntime(): SceneRuntime {
  const rt: SceneRuntime = {
    frame: null,
    broken: false,
    whole: null,
    split: null,
    part(name) {
      if (name === "whole") return rt.broken ? null : (rt.whole?.whole ?? null);
      if (!rt.broken) return null;
      return rt.split ? rt.split[name] : null;
    },
    flash: 0,
    shipGone: false,
    reflecting: false,
    unmirrored: null,
    noMirror: [],
    days: null,
    ice: null,
    lightsRule: null,
    underwater: false,
    pins: new Map(),
    wake: {
      x: 0,
      z: 0,
      dx: 1,
      dz: 0,
      amount: 0,
      length: 0,
      path: new Float32Array(2 * WAKE_PATH_POINTS),
      pathN: 0,
    },
    rammer: {
      x: 0,
      z: 0,
      bowX: 0,
      bowZ: 0,
      heading: 0,
      speedMs: 0,
      hitX: 0,
      sternM: 0,
      shown: false,
    },
    walker: null,
    dive: null,
    divePlace: null,
    kraken: null,
    float: null,
    floatLight: { uEye: { value: new Vector3() }, uGlow: { value: 0 } },
    walkLookUnder: false,
    walkSplash: 0,
    walkCanReboard: false,
    walkInputOff: false,
    walkInfo: null,
    walkInside: false,
    walkRoom: null,
    walkCameInBy: null,
    walkLift: 0,
    walkDoor: -1,
    walkRide: null,
    walkLiftDirs: 0,
    walkLiftCarZ: null,
    walkPlace: null,
    walkTurned: null,
    walkTurnedOpened: 0,
    interiorLevels: null,
    interiorEmergency: 1,
    walkWet: 0,
    walkSeaView: 0,
    ride: { yaw: 0, pitch: 0, aimed: false },
    rideView: { pos: [0, 0, 0], yaw: 0, pitch: 0 },
    rideEyeM: null,
    captainT: null,
    people: { count: 0, triangles: 0 },
    splash: { plan: null, scaleAt: () => 1 },
    rescue: null,
    toyTouch: { held: false, tookAt: -1, spots: null },
    boardable: -1,
    sea: { storm: null, scale: 1, field: null, t: 0, atCamera: 0 },
    seaY(x, z) {
      const sea = rt.sea;
      return sea.storm
        ? boardingElevation(sea.storm, x, -z, sea.t, sea.scale)
        : 0;
    },
    lamps: new Float32Array(3 * MAX_LAMPS),
    lampCount: 0,
    lampPower: 0,
    darkEyes: 0,
    stormLight: null,
    stormDusk: null,
    lightning: false,
    underLight: 0,
    foamPatch: new Float32Array(4),
    underGlow: 0,
    movieDip: 0,
    shakeLevel: 0,
    shake(strength = 1) {
      rt.shakeLevel = Math.max(rt.shakeLevel, Math.min(1, strength));
    },
  };
  return rt;
}

/**
 * Stands the walker in an area at (x, y) facing `yaw` (ship frame) on the
 * next frame: the test hooks' `placeWalk` and the picker's rooms (1.16)
 * both come this way, so a room start gets the same inside, eyes, water,
 * lights and torch as walking in. Ignored unless every number is finite.
 */
export function requestWalkPlace(
  runtime: SceneRuntime,
  area: string,
  x: number,
  y: number,
  yaw: number
): void {
  if (![x, y, yaw].every(Number.isFinite)) return;
  runtime.walkPlace = { area, x, y, yaw };
}

/**
 * Puts the sub at earth (x, y, z) looking along yaw and pitch on the next
 * frame (the test hooks' `placeDive`, the found list's Go). Ignored unless
 * every number is finite; the sub's own rules then keep it out of her.
 */
export function requestDivePlace(
  runtime: SceneRuntime,
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number
): void {
  if (![x, y, z, yaw, pitch].every(Number.isFinite)) return;
  runtime.divePlace = { x, y, z, yaw, pitch };
}

/** The dive's sonar pinged (the HUD's button): its sound plays (R22, R28). */
export function pingDiveSonar(runtime: SceneRuntime): void {
  if (runtime.dive) runtime.dive.pings += 1;
}

/** Hops to the piece in reach (the HUD's button). */
export function floatHop(runtime: SceneRuntime): void {
  if (runtime.float) startHop(runtime.float.state);
}

/** Blows the whistle; the first time, a lifeboat comes. */
export function floatWhistle(runtime: SceneRuntime): void {
  const f = runtime.float;
  if (!f || !f.canSeeMe) return;
  f.whistles += 1;
  whistle(f.state);
}

/** From behind the player, or out of their own eyes. */
export function floatSwapView(runtime: SceneRuntime): void {
  const f = runtime.float;
  if (f?.canSeeMe) f.isOutside = !f.isOutside;
}

/** Stops (or lets) the walk input move the walker: the end card's gate. */
export function setWalkInputOff(runtime: SceneRuntime, off: boolean): void {
  runtime.walkInputOff = off;
}
