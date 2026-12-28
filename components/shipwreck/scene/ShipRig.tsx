"use client";
/* eslint-disable react-hooks/immutability -- three.js objects and the scene runtime are mutated in the frame loop by design */

import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LineBasicMaterial, PointLight, type Mesh, type Object3D } from "three";
import { useStore } from "zustand";
import TitanicModel from "@/components/shipwreck/model/TitanicModel";
import {
  applyBowBendAbout,
  bowBend,
  hardLandingAt,
} from "@/components/shipwreck/model/bowBend";
import { applyBodyPose } from "@/components/shipwreck/model/pose";
import {
  createRockMesh,
  disposeRockMesh,
} from "@/components/shipwreck/model/rock";
import type { TitanicHandles } from "@/components/shipwreck/model/shipModel";
import { stageSpec, type PlaybackStore } from "@/lib/shipwreck/playback";
import { bigNameOf } from "@/lib/shipwreck/style";
import {
  resolveLivery,
  storyIdOf,
  type ShipSpec,
} from "@/lib/shipwreck/ships/types";
import {
  createFrame,
  sampleTrackInto,
  type BodyPose,
  type SimFrame,
  type SimTrack,
} from "@/lib/shipwreck/sim/track";
import type { SimEvent } from "@/lib/shipwreck/sim/events";
import { launchLiftAt } from "@/lib/shipwreck/leaky/people";
import { earthZ } from "@/lib/shipwreck/xray";
import { rockLodgedT } from "./giglio";
import { seaFieldOf } from "./seaWaves";
import { ridePose, seaTimeAt } from "./stormRide";
import { shipToThreeInto, trackSpeedAt, type V3 } from "./cameraMath";
import { MAX_LAMPS, WAKE_PATH_POINTS, type SceneRuntime } from "./runtime";
import {
  SCENE_SETTINGS,
  isDaylit,
  isDays,
  sceneSettingsFor,
  type SceneSettings,
} from "./settings";
import {
  ADRIFT_LANTERN_CD,
  adriftLanternLevel,
  adriftLanternsOf,
} from "./triumphDeckLayout";
import { walkHullPower } from "./walkCamera";

/**
 * The ship driven by the track: samples the sim frame at the store's `t`
 * each frame and poses the model. Both models are built up front: the whole
 * ship at load and the two halves as soon as the sim knows where she breaks
 * (long before playback gets there); the halves are drawn hidden under the
 * whole for a few frames so their buffers and shaders are on the GPU before
 * 2:14. At the break the whole hides and the halves take over.
 */

/** Seconds between the points of a turning ship's wake (8 points: 140 s). */
const WAKE_STEP_S = 20;
/** Her wake is drawn in full from this starting speed (m/s, 8 knots);
 *  slower, in proportion (every steamer in the game starts faster). */
export const WAKE_FULL_MS = 4;

/** Warm-up frames for the split model (drawn under the whole ship). */
const WARM_FRAMES = 3;
/**
 * Real deck lights near the decks, fore and aft, a little over the boat
 * deck (the Titanic's at 31 m): with the starlight and the submersible lamp,
 * 4 lights at night. By day there are none (the sun outshines them), so the
 * afternoon has 3: the sun, the sky light and the submersible lamp.
 */
function lampsOf(
  spec: ShipSpec,
  settings: SceneSettings
): [number, number, number][] {
  // By day, or darkened at sea (wartime): none.
  if (isDaylit(settings) || settings.darkened) return [];
  // Adrift (the Carnival Triumph's days): her Tent City's lanterns on her
  // top open deck, lit at night (`adriftLanternsOf`).
  if (spec.cause === "adrift" && !spec.fireNeverStarts)
    return adriftLanternsOf(spec);
  // A cruise ship's floodlights over her top deck: the Poseidon's party
  // night, and the Carnival Triumph's calm night with no fire (R11).
  if ((settings.storm && spec.cause === "wave") || spec.fireNeverStarts) {
    // A cruise ship's party night (the Poseidon): floodlights over her
    // top deck, forward of the ballroom and aft by the sun deck, lighting
    // her upper tiers, her funnel and the swell around her.
    const top = spec.decks[0]?.z ?? spec.depth;
    const z = Math.round((top + 4) * 100) / 100;
    return [
      [70, 0, z],
      [-100, 0, z],
    ];
  }
  if (settings.storm) {
    // A laker's deck floodlights: on the forecastle's after face and the
    // after house's forward face, a few metres over her spar deck, lighting
    // the hatches between (on all afternoon in the storm).
    const fwd = spec.openDeck?.toX ?? 88;
    const aft = spec.openDeck?.fromX ?? -69;
    return [
      [fwd - 8, 0, Math.round((spec.sheerZ(fwd) + 6.5) * 100) / 100],
      [aft + 8, 0, Math.round((spec.sheerZ(aft) + 6) * 100) / 100],
    ];
  }
  const boat = spec.decks.find((d) => d.name === "Boat")?.z ?? spec.depth;
  const z = Math.round((boat + 2.81) * 100) / 100;
  // The Lusitania's boat deck runs from 72 m forward to -63 m aft.
  const [fwd, aft] = spec.id === "lusitania" ? [46, -42] : [52, -50];
  return [
    [fwd, 0, z],
    [aft, 0, z],
  ];
}

/**
 * A laker's deck lights along her hatches (on the hatch crane's rails
 * and the deck-edge posts: the builder's assumption, as her photographs
 * show lights there but not where each stood), lighting the storm's sea,
 * spray and green water only (`runtime.lamps`; no three.js lights, so
 * the model's shaders are not touched). The liners have none.
 */
export function deckLightsOf(spec: ShipSpec): [number, number, number][] {
  const real = SCENE_SETTINGS[storyIdOf(spec)];
  const storm = real.storm;
  // (Darkened at sea, the Queen Mary's wartime gale: no light shows.)
  if (real.darkened) return [];
  if (storm && spec.cause === "wave") return cruiseSideLights(spec);
  if (!storm || !spec.openDeck) return [];
  const { fromX, toX } = spec.openDeck;
  const out: [number, number, number][] = [];
  const n = 6;
  for (let i = 0; i < n; i += 1) {
    const x = fromX + ((toX - fromX) * (i + 0.5)) / n;
    const side = i % 2 === 0 ? -1 : 1;
    out.push([
      Math.round(x * 10) / 10,
      Math.round(side * (spec.beam / 2 - 2) * 10) / 10,
      Math.round((spec.sheerZ(x) + 5) * 100) / 100,
    ]);
  }
  return out;
}

/**
 * A lit cruise ship's light on the sea (the Poseidon's party night): her
 * window rows along each side (decks 3 to 6, her hull's top tiers), as
 * six lamps three a side, a little outboard of her shell, for the sea and
 * the spray to catch (`runtime.lamps` only: no three.js lights). Ours.
 */
function cruiseSideLights(spec: ShipSpec): [number, number, number][] {
  const xs = spec.stations.map((st) => st.x);
  const lo = Math.min(...xs) + 40;
  const hi = Math.max(...xs) - 50;
  const deck3 = spec.decks.find((d) => d.name === "3")?.z ?? spec.depth;
  const out: [number, number, number][] = [];
  for (let i = 0; i < 3; i += 1) {
    const x = Math.round(lo + ((hi - lo) * i) / 2);
    for (const side of [1, -1])
      out.push([x, side * (spec.beam / 2 + 1), Math.round(deck3 * 100) / 100]);
  }
  return out;
}

/**
 * By day her lights barely show (the sun outshines them; her portholes
 * read as dark glass): the panes run at this share.
 */
export const DAY_LIGHTS = 0.025;

/** How long her lights flicker at the blackout before going out (shown s). */
export const BLACKOUT_FLICKER_S = 2.5;

/** Her lights in the flicker: dips and comebacks from a hash of the time. */
export function blackoutFlicker(since: number): number {
  const k = Math.floor(since * 8);
  const h = (((k * 2654435761) >>> 0) % 1000) / 1000;
  return (h < 0.45 ? 0.05 : 0.6 + 0.4 * h) * (1 - since / BLACKOUT_FLICKER_S);
}

/** Each model's rails-and-rigging lines' material (looked up once). */
const railMats = new WeakMap<object, LineBasicMaterial | null>();

/** Sets a model's unlit rail lines to `level` of their colour (0–1). */
export function dimRails(model: { root: Object3D }, level: number): void {
  let m = railMats.get(model);
  if (m === undefined) {
    const o = model.root.getObjectByName("rails-and-rigging") as
      (Object3D & { material?: unknown }) | undefined;
    m = o?.material instanceof LineBasicMaterial ? o.material : null;
    railMats.set(model, m);
  }
  if (m && m.color.r !== level) m.color.setScalar(level);
}

/** Shown time of the track's `lights-out` (null: none). */
export function lightsOutAt(track: {
  events: readonly SimEvent[];
}): number | null {
  for (const e of track.events) if (e.kind === "lights-out") return e.t;
  return null;
}

/**
 * Her lights at shown time `t`: `power` (the frame's, times the day's
 * share) with the liners' flicker while it dips; for a ship with a
 * `blackout`, from the track's `lights-out` a `BLACKOUT_FLICKER_S`
 * flicker, then off, with her emergency panes at the spec's level (0
 * before `lights-out`, so a seek back before it has none). Written into
 * `into` when given (the frame loop's scratch), else a new object.
 */
export interface BlackoutLights {
  lit: number;
  flicker: number;
  emergency: number;
}
export function blackoutLights(
  spec: Pick<ShipSpec, "blackout">,
  track: { events: readonly SimEvent[] },
  t: number,
  power: number,
  into: BlackoutLights = { lit: 0, flicker: 0, emergency: 0 }
): BlackoutLights {
  const out = spec.blackout ? lightsOutAt(track) : null;
  if (!spec.blackout || out === null || t < out) {
    into.lit = power;
    into.flicker = power > 0 && power < 1 ? 0.6 : 0;
    into.emergency = 0;
    return into;
  }
  const since = t - out;
  const on = since < BLACKOUT_FLICKER_S;
  into.lit = on ? blackoutFlicker(since) : 0;
  into.flicker = on ? 0.6 : 0;
  into.emergency = spec.blackout.emergencyLight;
  return into;
}

/**
 * The models are built once, at high detail (rigging wires and rails: they
 * are what make her read as the Titanic): the render tier (which the
 * frame rate moves) only changes the pixel ratio, the reflection and the
 * particles, so a tier step never rebuilds the ship mid-playback. The split
 * model is built as soon as the sim finds the break, which it does within
 * seconds of the start (long before playback reaches it).
 */
export const MODEL_QUALITY = "high" as const;

interface ShipRigProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  /**
   * The ship on the stage. The scene keys the rig by ship, so another ship
   * builds new models and the old ones are disposed with the old rig.
   */
  spec: ShipSpec;
  /**
   * Her way in this run, when it is not her spec's: a ram run's (the story's
   * 16 knots or her own lower speed, or stopped: `stageSpec`'s). Her model
   * is built from `spec` alone, so a ram choice never rebuilds her.
   * Missing: `spec.headway`.
   */
  way?: ShipSpec["headway"] | null;
}

export default function ShipRig({
  store,
  runtime,
  spec,
  way: runWay,
}: ShipRigProps) {
  const way = runWay === undefined ? spec.headway : (runWay ?? undefined);
  /** The $1 Yacht in her own story: the crane puts her in (her R4). */
  const launched = spec.id === "winterhaven" && storyIdOf(spec) === spec.id;
  const breakX = useStore(store, (s) => s.track?.breakX ?? null);
  // The halves stay built between runs (the track has no break for its
  // first seconds): Watch again on the same night never rebuilds them.
  const [modelBreakX, setModelBreakX] = useState<number | null>(null);
  if (breakX !== null && breakX !== modelBreakX) setModelBreakX(breakX);
  const warm = useRef(0);
  const { gl, scene, camera } = useThree();

  // Her lights follow the time button's hour (lit at night, out by day).
  const time = useStore(store, (s) => s.time);
  // A BIG name (1.45) is the boards' shape: her models are built again.
  const bigName = useStore(store, (s) => bigNameOf(s.style));
  const settings = sceneSettingsFor(storyIdOf(spec), time);
  const lampPositions = useMemo(
    () => lampsOf(spec, settings),
    [spec, settings]
  );
  const allLamps = useMemo(
    () => [...lampPositions, ...deckLightsOf(spec)],
    [lampPositions, spec]
  );
  // The night's two lamps light a liner's long decks; a laker's floodlights
  // stand close over her deck and hatches (a dimmer lamp does).
  // (A cruise ship's floodlights over her high top deck: the liners'.)
  const lampStrength = settings.storm && spec.cause !== "wave" ? 260 : 900;
  // In the storm her lights are on all afternoon (the overcast is dim).
  // Days and nights: her clock's share (`runtime.days.lights`), per frame.
  // Darkened at sea (wartime): no light at all, her panes dark glass.
  const lightShare = settings.darkened
    ? 0
    : isDaylit(settings)
      ? DAY_LIGHTS
      : 1;
  const days = isDays(settings);
  const adrift = spec.cause === "adrift";
  // Her Tent City lanterns at night (not in her What if with no fire).
  const lanterns = adrift && !spec.fireNeverStarts;
  // A ship whose way is her drift and tow, not her engines (adrift, or the
  // Felicity Ace's car fire): her wake is her track's.
  const drifts = adrift || spec.cause === "carfire";
  // Scratch for her run-in frame and her wake (no allocation per frame).
  const scratch = useMemo(
    () => ({
      frame: null as SimFrame | null,
      body: null as BodyPose | null,
      bodies: [] as BodyPose[],
      stern: [0, 0, 0] as V3,
      fwd: [0, 0, 0] as V3,
      sternP: [0, 0, 0] as [number, number, number],
      fwdP: [0, 0, 0] as [number, number, number],
      // Her ride on the storm's waves (`stormRide.ts`).
      ride: new Float64Array(3),
      rode: null as SimFrame | null,
      held: null as SimFrame | null,
      rodeBodies: [] as BodyPose[],
      sampled: createFrame(),
      lamp: [0, 0, 0] as V3,
      past: createFrame(),
      pathP: [0, 0, 0] as V3,
      lights: { lit: 0, flicker: 0, emergency: 0 } as BlackoutLights,
      // When the struck rock lodged in her side, per track (`rockLodgedT`).
      lodgedFor: null as SimTrack | null,
      lodgedT: undefined as number | null | undefined,
    }),
    []
  );
  const sternX = useMemo(
    () => Math.min(...spec.stations.map((st) => st.x)),
    [spec]
  );
  // The decks lit by deck (the top eight), with the sheer measured from the
  // C deck as the model does.
  const decks = useMemo(() => spec.decks.slice(0, 8), [spec]);
  const sheerRef = spec.decks.find((d) => d.name === "C")?.z ?? spec.depth;
  const lamps = useMemo(
    () =>
      lampPositions.map(() => {
        const l = new PointLight(0xffd6a0, 0, 160, 1.6);
        return l;
      }),
    [lampPositions]
  );

  // Another ship (or the game leaving): forget this rig's models, which
  // their components dispose as they unmount.
  useEffect(
    () => () => {
      runtime.whole = null;
      runtime.split = null;
      runtime.broken = false;
    },
    [runtime]
  );

  // A break somewhere new: forget the old halves until the new ones are built.
  useEffect(() => {
    if (runtime.split && runtime.split.breakX !== modelBreakX)
      runtime.split = null;
  }, [modelBreakX, runtime]);

  // Her livery (the paint button): repaint the built models live, never
  // rebuild them (a swap is colours and uniforms only: README, "Liveries").
  const paint = useCallback(
    (h: TitanicHandles | null) => {
      const id = resolveLivery(spec, store.getState().livery);
      if (h && id !== null) h.setLivery(id);
      // Her own style (1.45). (Test doubles may carry no setStyle.)
      h?.setStyle?.(store.getState().style);
    },
    [spec, store]
  );
  useEffect(
    () =>
      store.subscribe((s, prev) => {
        if (s.livery === prev.livery && s.style === prev.style) return;
        paint(runtime.whole);
        paint(runtime.split);
      }),
    [store, runtime, paint]
  );

  // Her other liveries' parts on a built model: compiled and uploaded now,
  // so a tap never waits on a shader or a texture.
  const warmPaints = useCallback(
    (h: TitanicHandles) =>
      h.warmLiveries(
        () => {
          try {
            gl.compile(scene, camera);
          } catch {
            // Not fatal: the first frame after a swap compiles them.
          }
        },
        (texture) => gl.initTexture(texture)
      ),
    [gl, scene, camera]
  );
  // The rock stuck in her side from the strike on (R21; the Concordia's
  // `recipe.rock`): its own small mesh on the whole ship.
  const rock = useRef<Mesh | null>(null);
  useEffect(
    () => () => {
      if (rock.current) disposeRockMesh(rock.current);
      rock.current = null;
    },
    []
  );
  const onWhole = useCallback(
    (h: TitanicHandles) => {
      paint(h);
      runtime.whole = h;
      warmPaints(h);
      if (rock.current) {
        rock.current.removeFromParent();
        disposeRockMesh(rock.current);
        rock.current = null;
      }
      // (Test doubles of the handles may carry no recipe.)
      const stuck = h.recipe?.rock;
      if (stuck) {
        rock.current = createRockMesh(stuck);
        rock.current.visible = false;
        h.whole.add(rock.current);
      }
    },
    [runtime, paint, warmPaints]
  );
  const onSplit = useCallback(
    (h: TitanicHandles) => {
      paint(h);
      runtime.split = h;
      warm.current = WARM_FRAMES;
      // Compile the halves' programs now (hidden objects are skipped),
      // their other paints' too (her no-finisher What if breaks).
      h.root.visible = true;
      try {
        gl.compile(scene, camera);
      } catch {
        // Not fatal: the first frame compiles them instead.
      }
      warmPaints(h);
    },
    [runtime, gl, scene, camera, paint, warmPaints]
  );

  useFrame((state) => {
    const s = store.getState();
    const track = s.track;
    const sea = runtime.sea;
    if (!track || track.frames.length === 0) {
      sea.storm = null;
      sea.field = null;
      return;
    }
    let frame = sampleTrackInto(track, s.t, scratch.sampled);
    // Before the hit (a torpedo's run-in) she steams on at her speed: the
    // first frame, run back along her heading (into scratch objects).
    // (The $1 Yacht hangs from her crane instead, `launch` m up.)
    const launch = launched && !s.preview ? launchLiftAt(s.t) : 0;
    if (s.t < 0 && (way || launch > 0)) {
      const b0 = frame.bodies[0];
      const d = launched ? 0 : (way?.startMs ?? 0) * s.t;
      const body = Object.assign(scratch.body ?? { ...b0 }, b0);
      body.x = b0.x + Math.cos(b0.yaw) * d;
      body.y = b0.y + Math.sin(b0.yaw) * d;
      body.z = b0.z + launch;
      scratch.body = body;
      scratch.bodies.length = 0;
      scratch.bodies.push(body);
      const f = Object.assign(scratch.frame ?? { ...frame }, frame);
      f.t = s.t;
      f.realT = s.t;
      f.bodies = scratch.bodies;
      scratch.frame = f;
      frame = f;
    }
    // A storm: the sea's time (her real time; on the title's stage the
    // wall clock, so the sea runs while the playback waits) and her ride
    // on it, added to the sim's still-water pose (no allocation).
    sea.storm = track.storm ?? null;
    sea.scale = track.stormScale ?? 1;
    sea.field = seaFieldOf(track);
    // A wave ship's run-in (the Poseidon's, the Queen Mary's) has no way,
    // so her first frame stands for the minute before the wave; the sea
    // runs on through it (the sea at the shown time), so the giant wave
    // comes in from afar and the water never stands still.
    sea.t =
      seaTimeAt(track.frames[0], s.t, frame.realT) +
      (s.preview ? state.clock.elapsedTime : 0);
    if (sea.storm) {
      const rode = Object.assign(scratch.rode ?? { ...frame }, frame);
      // (A frame without deck water, after the break, must not keep the
      // last one's.)
      rode.deckWater = frame.deckWater;
      const bodies = scratch.rodeBodies;
      bodies.length = frame.bodies.length;
      for (let i = 0; i < frame.bodies.length; i += 1) {
        const out = bodies[i] ?? { ...frame.bodies[i] };
        bodies[i] = out;
        ridePose(
          spec,
          track,
          frame.bodies[i],
          frame.realT,
          sea.t,
          out,
          scratch.ride
        );
      }
      rode.bodies = bodies;
      scratch.rode = rode;
      frame = rode;
    }
    // The kraken's arms rock her: on top of the sim's pose, a copy.
    const pull = runtime.kraken?.sway;
    if (pull && (pull.roll || pull.pitch || pull.heave)) {
      const held = Object.assign(scratch.held ?? { ...frame }, frame);
      held.bodies = frame.bodies.map((b) => ({
        ...b,
        roll: b.roll + pull.roll,
        pitch: b.pitch + pull.pitch,
        z: b.z + pull.heave,
      }));
      scratch.held = held;
      frame = held;
    }
    runtime.frame = frame;
    const two = frame.bodies.some((b) => b.part !== "whole");
    const whole = runtime.whole;
    const split =
      runtime.split && runtime.split.breakX === breakX ? runtime.split : null;
    runtime.broken = two && split !== null;
    // Halves kept from an earlier run that has not broken (yet): hidden.
    if (!split && runtime.split) runtime.split.root.visible = false;
    // A ship with a blackout (the Concordia): after `lights-out` a short
    // flicker, then only her emergency lights; before it none of them.
    const share = days ? (runtime.days?.lights ?? 1) : lightShare;
    const lights = blackoutLights(
      spec,
      track,
      s.t,
      frame.power * share,
      scratch.lights
    );
    // A story's own rule (the Endurance's stern light): over the rest.
    const rule = runtime.lightsRule;
    if (rule && s.t >= rule.onlyEmergencyFromT) {
      lights.lit = 0;
      lights.flicker = 0;
      lights.emergency = s.t < rule.outAtT ? 1 : 0;
    }
    const lit = lights.lit;
    const flicker = lights.flicker;
    // (By day her emergency panes read as dark glass too.)
    const emergency = lights.emergency * (days ? share : 1);
    // (The storm's sea glows round a wave ship's hull with them: her lit
    // decks under the water once she has rolled over.)
    runtime.underGlow = spec.cause === "wave" ? emergency : 0;
    // Her rails are lines drawn unlit at their paint's colour (white on
    // her): after the blackout they would glow; dim them with her lights,
    // to her emergency level at most.
    if (!spec.blackout && lightShare === 1 && !days) {
      // (On a clear night with her lights out, the starlight's share.)
      const level = 1 - 0.72 * runtime.darkEyes;
      if (whole) dimRails(whole, level);
      if (runtime.split) dimRails(runtime.split, level);
    }
    if (spec.blackout) {
      const level = Math.max(lit, emergency);
      if (whole) dimRails(whole, level);
      if (runtime.split) dimRails(runtime.split, level);
    }
    // Looking under from the sea: her hull lights stay faintly on, so she
    // is a dim lit shape going down.
    const power = walkHullPower(lit, runtime.walkLookUnder);

    // The rock: in her side from when it stuck, in a run whose gash
    // reaches it (a What if that leaves that compartment whole has none):
    // from when Le Scole's tip, which she runs on past, reaches it at
    // frame 52 (`rockLodgedT`), so it reads as the islet's rock.
    const stuck = whole?.recipe?.rock;
    if (rock.current && stuck) {
      let torn = false;
      for (const o of s.openings)
        if (o.compartmentId === stuck.compartmentId) torn = true;
      if (scratch.lodgedFor !== track) {
        scratch.lodgedFor = track;
        scratch.lodgedT = undefined;
      }
      if (torn && scratch.lodgedT === undefined)
        scratch.lodgedT = rockLodgedT(track, stuck.p[0]);
      const from = Math.max(stuck.fromT, scratch.lodgedT ?? stuck.fromT);
      rock.current.visible =
        torn && scratch.lodgedT !== undefined && s.t >= from;
    }
    if (whole) {
      whole.root.visible = !runtime.broken && !runtime.shipGone;
      if (!runtime.broken) {
        applyBodyPose(whole.whole, frame.bodies[0]);
        whole.setPower(power);
        whole.setFlicker(flicker);
        whole.setEmergency(emergency);
      }
      // Her bow bends when it strikes the floor with her stern still up
      // (R12, a ship with a hinge: the Britannic), about the upright
      // through the hinge so it lies on the floor where the sim puts it.
      if (whole.bend && whole.recipe.hinge)
        applyBowBendAbout(
          whole.bend,
          bowBend(frame.t, hardLandingAt(track)),
          whole.recipe.hinge,
          frame.bodies[0].roll,
          frame.bodies[0].pitch
        );
    }
    if (split) {
      if (runtime.broken) {
        split.root.visible = !runtime.shipGone;
        for (const b of frame.bodies) {
          if (b.part === "bow" || b.part === "stern")
            applyBodyPose(split[b.part], b);
        }
        split.setPower(power);
        split.setFlicker(flicker);
        split.setEmergency(emergency);
      } else {
        // Hidden, or drawn exactly under the whole ship while warming up.
        const pose = frame.bodies[0];
        applyBodyPose(split.bow, pose);
        applyBodyPose(split.stern, pose);
        split.root.visible = warm.current > 0;
        if (warm.current > 0) warm.current -= 1;
      }
    }

    // Decks dim as the sea closes over them.
    // (Plain loops: no closures or searches allocated per frame.)
    let sternBody: BodyPose | null = null;
    let bowBody: BodyPose | null = null;
    for (const b of frame.bodies) {
      if (b.part === "stern" && !sternBody) sternBody = b;
      if (b.part === "bow" && !bowBody) bowBody = b;
    }
    const main = sternBody ?? frame.bodies[0];
    const bowPart = bowBody ?? main;
    const model = runtime.broken ? split : whole;
    if (model) {
      for (let i = 0; i < decks.length; i += 1) {
        const d = decks[i];
        let under = 0;
        for (let k = 0; k < 9; k += 1) {
          const x = -120 + k * 30;
          const body =
            runtime.broken && breakX !== null && x > breakX ? bowPart : main;
          if (earthZ(body, x, 0, d.z + (spec.sheerZ(x) - sheerRef)) < 0)
            under += 1;
        }
        model.setDeckPower(i, 1 - (under / 9) * 0.8);
      }
    }

    // Two warm lamps over the decks, fading with the power (and, in the
    // storm, her deck lights along her hatches for the sea and the spray:
    // `runtime.lamps` only, no three.js lights).
    let nl = 0;
    for (let i = 0; i < allLamps.length && nl < MAX_LAMPS; i += 1) {
      const p = allLamps[i];
      let body = main;
      if (runtime.broken) {
        const part = p[0] > (breakX ?? 0) ? "bow" : "stern";
        for (const b of frame.bodies) if (b.part === part) body = b;
      }
      const w = shipToThreeInto(body, p, scratch.lamp);
      if (i < lamps.length) {
        lamps[i].position.set(w[0], w[1], w[2]);
        // (Her emergency lighting keeps a little light on her decks.)
        // Adrift: her lanterns, lit at night once Tent City is up.
        lamps[i].intensity = lanterns
          ? adriftLanternLevel(s.t, share) * ADRIFT_LANTERN_CD
          : Math.max(lit, emergency * 0.25) * lampStrength;
      }
      // A lamp deep under the sea lights nothing on it (one just under a
      // breaking sea still glows through the foam over her deck).
      if (w[1] < -6) continue;
      runtime.lamps[nl * 3] = w[0];
      runtime.lamps[nl * 3 + 1] = w[1];
      runtime.lamps[nl * 3 + 2] = w[2];
      nl += 1;
    }
    runtime.lampCount = nl;
    runtime.lampPower = allLamps.length > 0 ? lit : 0;

    // Her wake while she has way (ships with headway; a stopped ram
    // target has none).
    const wake = runtime.wake;
    if (way && way.startMs > 0 && !runtime.broken) {
      const now = frame.bodies[0];
      const start = track.frames[0].bodies[0];
      // Her speed off the track's own frames over the last 2 s.
      const speed =
        s.t > 2.2 ? trackSpeedAt(track.frames, s.t, 2) : way.startMs;
      // Before the hit she has been steaming all along (a ship adrift, or
      // burning, may have no hole: from her fire on, her wake is her
      // drift's and tow's).
      const steaming = (s.openings.length === 0 && !drifts) || s.t < 0;
      scratch.sternP[0] = sternX;
      scratch.fwdP[0] = sternX + 10;
      const stern = shipToThreeInto(now, scratch.sternP, scratch.stern);
      const fwd = shipToThreeInto(now, scratch.fwdP, scratch.fwd);
      const len = Math.hypot(fwd[0] - stern[0], fwd[2] - stern[2]) || 1;
      wake.x = stern[0];
      wake.z = stern[2];
      wake.dx = (fwd[0] - stern[0]) / len;
      wake.dz = (fwd[2] - stern[2]) / len;
      // The title's calm ship (no hole) steams on at full speed.
      // (A turning ship's stern is "up" while her waterline aft is: the
      // keel's 4 m test leaves the liners' wake out once they are hit, a
      // follow-up kept as it is so their scenes do not change.)
      let sternUp = stern[1] > -4;
      if (way.turn) {
        scratch.pathP[0] = sternX;
        scratch.pathP[1] = 0;
        scratch.pathP[2] = spec.draught;
        sternUp = shipToThreeInto(now, scratch.pathP, scratch.lamp)[1] > -4;
      }
      // A slow ship's wake is faint (the Vasa's 2 knots under sail): full
      // from `WAKE_FULL_MS` up, which every steamer's speed is.
      wake.amount =
        (steaming ? 1 : Math.min(1, speed / way.startMs) * (sternUp ? 1 : 0)) *
        Math.min(1, way.startMs / WAKE_FULL_MS);
      wake.length = Math.max(
        steaming ? 900 : 0,
        Math.min(900, Math.hypot(now.x - start.x, now.y - start.y))
      );
      // A turning ship's wake follows her stern's path (the morning's sea
      // draws it): where her stern was every WAKE_STEP_S back, and before
      // the first event straight back along her course then.
      wake.pathN = 0;
      if (way.turn && !steaming) {
        let len = 0;
        for (let k = 0; k < WAKE_PATH_POINTS; k += 1) {
          const back = s.t - k * WAKE_STEP_S;
          const f = sampleTrackInto(track, Math.max(0, back), scratch.past);
          const p = shipToThreeInto(f.bodies[0], scratch.sternP, scratch.pathP);
          if (back < 0) {
            const b0 = f.bodies[0];
            const d = way.startMs * back;
            p[0] += Math.cos(b0.yaw) * d;
            p[2] -= Math.sin(b0.yaw) * d;
          }
          if (k > 0)
            len += Math.hypot(
              p[0] - wake.path[k * 2 - 2],
              p[2] - wake.path[k * 2 - 1]
            );
          wake.path[k * 2] = p[0];
          wake.path[k * 2 + 1] = p[2];
          wake.pathN = k + 1;
        }
        wake.length = Math.min(900, len);
      }
    } else wake.amount = 0;
  }, -2);

  return (
    <>
      {lamps.map((l, i) => (
        <primitive key={i} object={l} />
      ))}
      <TitanicModel
        spec={spec}
        quality={MODEL_QUALITY}
        bigName={bigName}
        onReady={onWhole}
      />
      {modelBreakX !== null && (
        <TitanicModel
          spec={spec}
          breakX={modelBreakX}
          quality={MODEL_QUALITY}
          bigName={bigName}
          onReady={onSplit}
        />
      )}
    </>
  );
}

/**
 * The rig for the ship on the stage, keyed by ship: picking another ship
 * builds her models and disposes the old ones (their components unmount).
 */
export function ShipOnStage({
  store,
  runtime,
}: Omit<ShipRigProps, "spec" | "way">) {
  const ship = useStore(store, (s) => s.ship);
  const wreck = useStore(store, (s) => s.wreck);
  const ram = useStore(store, (s) => s.ram);
  const fireNeverStarts = useStore(store, (s) => s.fireNeverStarts);
  const iceLetsGo = useStore(store, (s) => s.iceLetsGo);
  const leaksPlugged = useStore(store, (s) => s.leaksPlugged);
  const kraken = useStore(store, (s) => s.kraken);
  // Her model from her ship in her wreck; her way from the run (a ram
  // run's own: the struck ship steaming or stopped; the Carnival
  // Triumph's with no fire: straight home; the Endurance's with the ice
  // letting go: out along the lead; the $1 Yacht's with every leak
  // plugged: off across the lake).
  const way = stageSpec({
    ship,
    wreck,
    ram,
    fireNeverStarts,
    iceLetsGo,
    leaksPlugged,
    kraken,
  }).headway;
  return (
    <ShipRig
      key={`${ship}>${wreck}`}
      store={store}
      runtime={runtime}
      spec={stageSpec({
        ship,
        wreck,
        fireNeverStarts,
        iceLetsGo,
        leaksPlugged,
      })}
      // (No way on her while the kraken has her; her model is the same.)
      way={way ?? null}
    />
  );
}
