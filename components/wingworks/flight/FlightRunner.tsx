"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Quaternion, Vector3, type Group } from "three";
import { TEST_HOOKS_ENABLED } from "@/lib/game-kit/testHooks";
import { setFlightHooks } from "@/lib/wingworks/testHooks";
import { createFlightHooks } from "./flightHooks";
import type { PlaneDesign } from "@/lib/wingworks/build/design";
import type { Job } from "@/lib/wingworks/jobs/jobs";
import {
  jobStars,
  jobStart,
  noteEvents,
  timeLeft,
  twistState,
  type JobRun,
} from "@/lib/wingworks/jobs/run";
import {
  discoveriesFrom,
  type DiscoveryId,
} from "@/lib/wingworks/progress/discovery";
import { layout } from "@/lib/wingworks/build/layout";
import { qRotate } from "@/lib/wingworks/math";
import {
  STEP,
  attitudeOf,
  canTakeOffAgain,
  createFlight,
  step,
  takeOff,
  type FlightEvent,
  type FlightInput,
  type FlightState,
} from "@/lib/wingworks/sim/flight";
import { WORLD } from "@/lib/wingworks/world/archipelago";
import { FULL_SPEED } from "../audio/sounds";
import type { WingworksSounds } from "../audio/sounds";
import PlaneModel from "../look/PlaneModel";
import { BOOSTER_NOZZLE_X } from "../look/partShapes";
import { advance, MAX_FRAME } from "./advance";
import { cleverView, sameView, type Presses } from "./cleverView";
import DebrisMeshes from "./DebrisMeshes";
import Effects from "./Effects";
import {
  endingFor,
  type Burst,
  type Ending,
  type HudStore,
  type Track,
} from "./track";
import type { Steering } from "./useSteering";

/** After a crash the world runs this much slower... */
const SLOW = 0.3;
/** ...for this long (real seconds), then the card. */
const SLOW_FOR = 1.2;
/** A landed or stuck plane's card waits this long (real seconds). */
const CARD_AFTER = 0.6;
/** The HUD's numbers refresh this often (real seconds). */
const HUD_EVERY = 0.1;
/** A plane in the sea sinks this deep (times its size) over SINK_FOR s. */
const SINK = 0.55;
const SINK_FOR = 5;
/** Props this fast (turns a second) draw as a blurred disc. */
const PROP_SPIN = 30;
/** Landmarks are looked for this often (flight seconds). */
const FIND_EVERY = 0.25;

const HANDS_OFF: FlightInput = { pitch: 0, roll: 0 };

interface FlightRunnerProps {
  design: PlaneDesign;
  steering: Steering;
  track: Track;
  hud: HudStore;
  sounds: WingworksSounds;
  /** Clever buttons pressed since the last frame. */
  presses: Presses;
  /** Bumped by the Take off button after a landing. */
  takeOffKey: number;
  /** The flight ended (once per end; again after a new takeoff). */
  onEnd: (ending: Ending) => void;
  /** A delivery: start loaded on its pickup runway. */
  job?: Job | null;
  /** This attempt's delivery tracker (fed every step's events). */
  run?: JobRun | null;
  /** Discoveries already made (the runner adds the new ones at once). */
  found?: Set<DiscoveryId>;
  /** Something newly found: a landmark flown by, an island landed on. */
  onFound?: (ids: DiscoveryId[]) => void;
}

/**
 * The flight loop and the plane: fixed steps of STEP seconds for the time
 * that passed (clamped to 0.1 s a frame, so a tab that comes back never
 * runs a catch-up), drawn between the last two steps. A crash slows the
 * world for a moment, then asks for the card.
 */
export default function FlightRunner({
  design,
  steering,
  track,
  hud,
  sounds,
  presses,
  takeOffKey,
  onEnd,
  job = null,
  run = null,
  found,
  onFound,
}: FlightRunnerProps) {
  // The flight's own copy: nothing that happens in the air reaches the
  // design in the hangar. A delivery starts on its pickup runway, loaded.
  const [sim] = useState<FlightState>(() =>
    createFlight(
      JSON.parse(JSON.stringify(design)) as PlaneDesign,
      WORLD,
      job ? jobStart(job, WORLD) : undefined
    )
  );
  const mirrored = useMemo(() => {
    const m = new Map<string, boolean>();
    for (const r of layout(design.parts)) m.set(r.placed.uid, !!r.mirrored);
    return m;
  }, [design]);
  const plane = useRef<Group>(null);
  const [attached, setAttached] = useState<ReadonlySet<string>>(
    () => new Set(sim.parts.map((p) => p.placed.uid))
  );
  const [debrisVersion, setDebrisVersion] = useState(0);
  const [engineOn, setEngineOn] = useState(false);
  const [bursts, setBursts] = useState(0);
  const loop = useRef({
    acc: 0,
    real: 0,
    hudAt: 0,
    takeOffKey,
    crashAt: -1,
    sinkFrom: -1,
    pending: null as { ending: Ending; at: number } | null,
    prevPos: new Vector3(),
    prevQuat: new Quaternion(),
    curPos: new Vector3(),
    curQuat: new Quaternion(),
    first: true,
    burstId: 0,
    findAt: -Infinity,
    /** Found this flight, when the caller keeps no list. */
    own: new Set<DiscoveryId>(),
    smoke: Array.from({ length: 8 }, () => new Vector3()),
    wake: Array.from({ length: 16 }, () => new Vector3()),
  });

  const addBurst = (kind: Burst["kind"], size: number) => {
    const l = loop.current;
    const c = qRotate(sim.rot, sim.mp.com);
    track.bursts.push({
      id: ++l.burstId,
      kind,
      at: new Vector3(sim.pos.x + c.x, sim.pos.y + c.y, sim.pos.z + c.z),
      t0: track.time,
      size,
    });
    if (track.bursts.length > 8) track.bursts.shift();
    track.burstsVersion++;
    setBursts((b) => b + 1);
  };

  /** Landmarks every FIND_EVERY s; a landing's island at once. */
  const lookAround = (events: FlightEvent[]) => {
    const l = loop.current;
    // Every step: a plain loop, no closure.
    let landed = false;
    for (let i = 0; i < events.length; i++)
      if (events[i].type === "landed") landed = true;
    if (!landed && sim.t - l.findAt < FIND_EVERY) return;
    l.findAt = sim.t;
    const have = found ?? l.own;
    const got = discoveriesFrom(events, sim, WORLD, have);
    if (got.length === 0) return;
    for (const id of got) have.add(id);
    onFound?.(got);
  };

  const handle = (events: FlightEvent[]) => {
    const l = loop.current;
    if (run) noteEvents(run, events, sim, WORLD);
    lookAround(events);
    for (const e of events) {
      if (e.type === "tear" || e.type === "drop") {
        // Torn off or dropped (a burnt-out booster): drawn as debris now.
        setAttached(new Set(sim.parts.map((p) => p.placed.uid)));
        setDebrisVersion((v) => v + 1);
        if (e.type === "tear") sounds.tear(e.speed);
      } else if (e.type === "crash") {
        l.crashAt = l.real;
        if (e.cause === "water") {
          l.sinkFrom = track.time;
          addBurst("splash", track.size);
          sounds.splash();
        } else {
          addBurst("dust", track.size);
          sounds.crash();
        }
        sounds.hush();
      } else if (e.type === "touchdown") {
        if (onTheSea()) {
          // Floats meeting the sea: a fan of spray, a soft wash.
          addBurst("spray", track.size * 0.6);
          sounds.splashSoft();
        } else {
          if (e.speed > 0.8) addBurst("puff", track.size * 0.5);
          sounds.touch(e.speed);
        }
      } else if (e.type === "boost") {
        let burn = 0;
        for (const p of sim.parts)
          if (p.def.booster) burn = Math.max(burn, p.def.booster.burn);
        sounds.boost(burn);
      } else if (e.type === "chute") {
        sounds.chute();
      }
      // The delivery's runway: its own card, never Take off.
      const ending =
        e.type === "landed" && run?.done
          ? run.done === "delivered"
            ? { kind: "delivered" as const, stars: jobStars(run) }
            : { kind: run.done }
          : endingFor(
              e,
              sim.airborneOnce,
              e.type !== "landed" || canTakeOffAgain(sim, WORLD)
            );
      if (ending)
        l.pending = {
          ending,
          at: l.real + (ending.kind === "crashed" ? SLOW_FOR : CARD_AFTER),
        };
    }
  };

  /** Its floats are on the sea (not a wheel at a beach). */
  const onTheSea = () => {
    if (!sim.parts.some((p) => p.def.float)) return false;
    const c = qRotate(sim.rot, sim.mp.com);
    return WORLD.heightAt(sim.pos.x + c.x, sim.pos.z + c.z) < WORLD.seaLevel;
  };

  /**
   * The world points that trail smoke (lit boosters' nozzles) and leave a
   * wake (floats running on the sea), from the drawn plane.
   */
  const emitters = () => {
    const l = loop.current;
    track.smoke.length = 0;
    track.wake.length = 0;
    if (sim.phase === "crashed") return;
    const lit = sim.clever.boosterLeft;
    const speed = Math.hypot(sim.vel.x, sim.vel.y, sim.vel.z);
    const running = sim.onGround && speed > 1.2;
    const world = (local: Vector3, p: (typeof sim.parts)[number]) => {
      const r = qRotate(p.rot, { x: local.x, y: local.y, z: local.z });
      return local
        .set(p.pos.x + r.x, p.pos.y + r.y, p.pos.z + r.z)
        .applyQuaternion(track.quat)
        .add(track.pos);
    };
    for (const p of sim.parts) {
      if (p.def.booster && p.placed.uid in lit && track.smoke.length < 8) {
        const v = l.smoke[track.smoke.length];
        track.smoke.push(world(v.set(BOOSTER_NOZZLE_X - 0.5, 0, 0), p));
      } else if (p.def.float && running && track.wake.length < 15) {
        for (const x of [-1.2, 0.6]) {
          const v = world(l.wake[track.wake.length].set(x, -0.45, 0), p);
          if (v.y > 0.8 || WORLD.heightAt(v.x, v.z) >= WORLD.seaLevel) continue;
          v.y = WORLD.seaLevel + 0.04;
          track.wake.push(v);
        }
      }
    }
  };

  const snapshot = (pos: Vector3, quat: Quaternion) => {
    pos.set(sim.pos.x, sim.pos.y, sim.pos.z);
    quat.set(sim.rot.x, sim.rot.y, sim.rot.z, sim.rot.w);
  };

  // Dev and e2e builds only: run the flight ahead without drawing (a
  // software-rendered test browser draws a frame or two a second).
  const settle = (n: number) => {
    track.time += n * STEP;
    const l = loop.current;
    snapshot(l.curPos, l.curQuat);
    l.prevPos.copy(l.curPos);
    l.prevQuat.copy(l.curQuat);
    return sim.phase;
  };
  const gl = useThree((st) => st.gl);
  const hold = useRef<() => boolean>(() => false);
  useEffect(() => {
    if (!TEST_HOOKS_ENABLED) return undefined;
    const made = createFlightHooks({
      sim,
      handle,
      settle,
      renderInfo: () => ({
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
      }),
    });
    hold.current = made.held;
    return setFlightHooks(made.hooks);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sim, gl]);

  useEffect(() => () => sounds.hush(), [sounds]);

  useFrame((_, delta) => {
    const l = loop.current;
    const dt = Math.min(
      Number.isFinite(delta) ? Math.max(delta, 0) : 0,
      MAX_FRAME
    );
    l.real += dt;
    if (l.first) {
      l.first = false;
      snapshot(l.curPos, l.curQuat);
      l.prevPos.copy(l.curPos);
      l.prevQuat.copy(l.curQuat);
    }
    if (l.takeOffKey !== takeOffKey) {
      l.takeOffKey = takeOffKey;
      if (sim.phase === "landed") {
        takeOff(sim, WORLD);
        l.pending = null;
        snapshot(l.curPos, l.curQuat);
        l.prevPos.copy(l.curPos);
        l.prevQuat.copy(l.curQuat);
        l.acc = 0;
      }
    }
    const slow = l.crashAt >= 0 && l.real - l.crashAt < SLOW_FOR ? SLOW : 1;
    const flightDt = dt * slow;
    // A held test plane (`place`) stands still while the scene draws.
    const { steps, acc } = hold.current()
      ? { steps: 0, acc: 0 }
      : advance(l.acc, flightDt);
    l.acc = acc;
    track.time += flightDt;
    const flying = sim.phase === "rolling" || sim.phase === "flying";
    const input = flying && !track.ended ? steering.read() : HANDS_OFF;
    // Clever buttons act on the next step (a press, not a hold).
    let actions = steps > 0 ? presses.take() : undefined;
    if (track.ended) actions = undefined;
    for (let i = 0; i < steps; i++) {
      l.prevPos.copy(l.curPos);
      l.prevQuat.copy(l.curQuat);
      const balloonWas = sim.clever.balloonOn;
      handle(
        step(sim, i === 0 && actions ? { ...input, actions } : input, WORLD)
      );
      if (sim.clever.balloonOn !== balloonWas)
        sounds.balloon(sim.clever.balloonOn);
      snapshot(l.curPos, l.curQuat);
    }
    if (l.pending && l.real >= l.pending.at) {
      const { ending } = l.pending;
      l.pending = null;
      onEnd(ending);
    }

    // Draw between the last two steps.
    const alpha = Math.min(l.acc / STEP, 1);
    track.pos.copy(l.prevPos).lerp(l.curPos, alpha);
    track.quat.copy(l.prevQuat).slerp(l.curQuat, alpha);
    if (l.sinkFrom >= 0) {
      const k = Math.min((track.time - l.sinkFrom) / SINK_FOR, 1);
      track.pos.y -= SINK * track.size * k * (2 - k);
    }
    const com = sim.mp.com;
    track.com
      .set(com.x, com.y, com.z)
      .applyQuaternion(track.quat)
      .add(track.pos);
    track.phase = sim.phase;
    const g = plane.current;
    if (g) {
      g.position.copy(track.pos);
      g.quaternion.copy(track.quat);
    }
    const on = sim.throttle > 0 && sim.phase !== "crashed";
    if (on !== engineOn) setEngineOn(on);
    emitters();
    const view = cleverView(sim);
    if (!sameView(view, hud.getState().clever)) hud.setState({ clever: view });

    if (l.real - l.hudAt >= HUD_EVERY) {
      l.hudAt = l.real;
      if (sim.phase === "rolling" || sim.phase === "flying") {
        const v = sim.vel;
        sounds.fly(Math.hypot(v.x, v.y, v.z) / FULL_SPEED, sim.throttle);
      } else {
        sounds.hush();
      }
      const att = attitudeOf(sim.rot);
      hud.setState({
        fuel: sim.fuelMax > 0 ? Math.max(0, sim.fuel / sim.fuelMax) : 0,
        x: track.com.x,
        z: track.com.z,
        heading: att.heading,
      });
      if (run) {
        const left = timeLeft(run, sim);
        hud.setState({
          twist0: twistState(run, 0, sim),
          twist1: twistState(run, 1, sim),
          left: left === null ? null : Math.ceil(left - 1e-6),
          broken: run.broken,
        });
      }
    }
  }, -2);

  return (
    <>
      <group ref={plane}>
        <PlaneModel
          design={design}
          only={attached}
          merged
          spin={engineOn ? PROP_SPIN : 0}
          live={sim}
        />
      </group>
      <DebrisMeshes
        debris={sim.debris}
        mirrored={mirrored}
        version={debrisVersion}
      />
      <Effects track={track} version={bursts} />
    </>
  );
}
