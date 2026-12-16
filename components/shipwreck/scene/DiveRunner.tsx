"use client";
/* eslint-disable react-hooks/immutability -- the scene runtime and the inputs are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  createFindTracker,
  diveInput,
  diveWater,
  findRange,
  resetDiveInput,
  sightInView,
  stepFinding,
  stepSub,
  subAt,
  type FindTracker,
  type SubInput,
  type SubWorld,
  type V3 as EarthV3,
} from "@/lib/shipwreck/dive";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { resetWalkInput, walkInput } from "@/lib/shipwreck/walk";
import {
  buildDive,
  leadIn,
  LEAD_IN_S,
  setWreckLook,
  subEyes,
  subSpeed01,
  type WreckUniforms,
} from "./diveCamera";
import type { SceneRuntime } from "./runtime";
import { newView } from "./walkCamera";

/**
 * The dive in the scene (spec R1, R10–R12, R21; priority −1.5: after the
 * ship rig poses her, before the camera). While the camera is "dive":
 * builds the dive from the run's last frame whenever `dive.seq` changes,
 * sinks the sub down the way in over 6 s (`down`) and then tells the store
 * it has arrived, steps the sub in real time from `walkInput` (the stick
 * and the look drag) and `diveInput.rise` (`on`), holds finds in the beam
 * (`stepFinding` → `foundDive`), and writes the eyes to `runtime.walker`
 * (CameraRig stands the camera there) and the dive to `runtime.dive`.
 * Ages her models while diving (`uWreck` from the site's age, R18), hides
 * her wooden houses where her site's wood is gone, and puts both back
 * when the dive ends. Reads the sim, never writes it.
 * Clears both when the dive ends.
 */

const lightsOf = (rt: SceneRuntime) => [rt.whole?.light, rt.split?.light];

/** Her wooden houses hidden (her site's wood is gone) or shown again. */
const setWoodGone = (rt: SceneRuntime, gone: boolean) => {
  rt.whole?.setWoodGone(gone);
  rt.split?.setWoodGone(gone);
};

/** The longest real step taken at once (s). */
const MAX_DT = 0.1;
/** The water look is worked out again when the depth changes this much (m). */
const WATER_STEP_M = 0.25;

interface DiveRunnerProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
}

export default function DiveRunner({ store, runtime, spec }: DiveRunnerProps) {
  const view = useMemo(() => newView(), []);
  const st = useRef({
    seq: null as number | null,
    world: null as SubWorld | null,
    arrival: null as {
      from: EarthV3;
      to: EarthV3;
      yaw: number;
      pitch: number;
    } | null,
    /** Real seconds since the way down began. */
    downS: 0,
    /** The runner's own clock (real seconds), for the thud's spacing. */
    clockS: 0,
    tracker: createFindTracker() as FindTracker,
    waterAtM: Number.NaN,
    input: { forward: 0, strafe: 0, rise: 0, lookDx: 0, lookDy: 0 } as SubInput,
    eye: [0, 0, 0] as EarthV3,
    /** The models aged for this dive (a rebuilt model is aged again). */
    aged: [] as (WreckUniforms | undefined)[],
  });

  /** Forgets the dive: the next start builds a fresh one. */
  const clear = () => {
    const s = st.current;
    s.seq = null;
    s.world = null;
    s.arrival = null;
    runtime.divePlace = null;
    s.aged = [];
    setWreckLook(lightsOf(runtime), null);
    setWoodGone(runtime, false);
    if (runtime.dive) {
      runtime.dive = null;
      if (runtime.walker === view) runtime.walker = null;
    }
  };
  useEffect(() => clear, []); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, rawDt) => {
    const p = store.getState();
    const s = st.current;
    if (p.camera !== "dive" || p.dive.phase === "off" || !p.track) {
      if (s.seq !== null || runtime.dive) clear();
      return;
    }
    const dt = Number.isFinite(rawDt)
      ? Math.min(MAX_DT, Math.max(0, rawDt))
      : 0;
    s.clockS += dt;

    if (p.dive.seq !== s.seq) {
      const model = runtime.whole ?? runtime.split;
      const built = buildDive(
        p.track,
        spec,
        p.dive.found,
        model?.livery ?? null
      );
      s.seq = p.dive.seq;
      s.world = built.world;
      s.arrival = built.arrival;
      s.downS = 0;
      s.tracker = createFindTracker();
      s.waterAtM = built.runtime.depthM;
      s.aged = [];
      runtime.dive = built.runtime;
      runtime.divePlace = null;
      resetWalkInput();
      resetDiveInput();
    }
    const dive = runtime.dive!;
    const a = s.arrival!;
    // Her models look their age while diving (R18).
    const lights = lightsOf(runtime);
    if (lights[0] !== s.aged[0] || lights[1] !== s.aged[1]) {
      setWreckLook(lights, dive.site, dive.lie.centre);
      setWoodGone(runtime, dive.site.woodGone || !!dive.site.canvasGone);
      s.aged = lights;
    }
    // The store's finds (the save's and this dive's) are the truth.
    for (const id of p.dive.found) dive.found.add(id);

    if (p.dive.phase === "down") {
      // The way down: the controls wait (a drag or the stick piles up
      // nothing for later).
      s.downS += dt;
      const u = leadIn(a, s.downS, dive.sub);
      walkInput.lookDx = 0;
      walkInput.lookDy = 0;
      dive.arrivingS = Math.max(0, LEAD_IN_S - s.downS);
      if (u >= 1) p.diveArrived();
    } else {
      if (s.downS < LEAD_IN_S) {
        // Skipped: there at once.
        leadIn(a, LEAD_IN_S, dive.sub);
        s.downS = LEAD_IN_S;
        dive.arrivingS = 0;
      }
      const place = runtime.divePlace;
      if (place) {
        runtime.divePlace = null;
        dive.sub = subAt([place.x, place.y, place.z], place.yaw, place.pitch);
        s.tracker = createFindTracker();
      }
      const input = s.input;
      if (runtime.walkInputOff) {
        resetWalkInput();
        resetDiveInput();
      }
      input.forward = walkInput.forward;
      input.strafe = walkInput.strafe;
      input.rise = diveInput.rise;
      input.lookDx = walkInput.lookDx;
      input.lookDy = walkInput.lookDy;
      walkInput.lookDx = 0;
      walkInput.lookDy = 0;
      const step = stepSub(dive.sub, input, dt, s.world!, s.clockS);
      dive.sub = step.state;
      if (step.bumped) dive.bumps += 1;
      const sub = dive.sub;
      s.eye[0] = sub.x;
      s.eye[1] = sub.y;
      s.eye[2] = sub.z;
      const id = stepFinding(
        s.tracker,
        s.eye,
        sub.yaw,
        sub.pitch,
        dive.targets,
        dive.found,
        findRange(dive.water.visibilityM),
        dt
      );
      if (id !== null) {
        dive.found.add(id);
        dive.finds += 1;
        p.foundDive(id);
      }
      dive.lit = s.tracker.id;
      dive.sight = sightInView(
        s.eye,
        sub.yaw,
        sub.pitch,
        dive.sights,
        dive.water.visibilityM
      );
    }

    const sub = dive.sub;
    dive.depthM = -sub.z;
    if (Math.abs(dive.depthM - s.waterAtM) >= WATER_STEP_M) {
      s.waterAtM = dive.depthM;
      dive.water = diveWater(dive.site, dive.depthM);
    }
    dive.speed01 = subSpeed01(sub);
    runtime.walker = subEyes(sub, view);
  }, -1.5);

  return null;
}
