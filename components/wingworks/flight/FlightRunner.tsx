"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Quaternion, Vector3, type Group } from "three";
import { TEST_HOOKS_ENABLED } from "@/lib/game-kit/testHooks";
import { setFlightHooks } from "@/lib/wingworks/testHooks";
import type { PlaneDesign } from "@/lib/wingworks/build/design";
import { layout } from "@/lib/wingworks/build/layout";
import { qRotate } from "@/lib/wingworks/math";
import {
  STEP,
  attitudeOf,
  createFlight,
  step,
  takeOff,
  type FlightEvent,
  type FlightInput,
  type FlightState,
} from "@/lib/wingworks/sim/flight";
import { HOME } from "@/lib/wingworks/world/home";
import { FULL_SPEED } from "../audio/sounds";
import type { WingworksSounds } from "../audio/sounds";
import PlaneModel from "../look/PlaneModel";
import { advance, MAX_FRAME } from "./advance";
import DebrisMeshes from "./DebrisMeshes";
import Effects from "./Effects";
import type { Burst, Ending, HudStore, Track } from "./track";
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

const HANDS_OFF: FlightInput = { pitch: 0, roll: 0 };

interface FlightRunnerProps {
  design: PlaneDesign;
  steering: Steering;
  track: Track;
  hud: HudStore;
  sounds: WingworksSounds;
  /** Bumped by the Take off button after a landing. */
  takeOffKey: number;
  /** The flight ended (once per end; again after a new takeoff). */
  onEnd: (ending: Ending) => void;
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
  takeOffKey,
  onEnd,
}: FlightRunnerProps) {
  // The flight's own copy: nothing that happens in the air reaches the
  // design in the hangar.
  const [sim] = useState<FlightState>(() =>
    createFlight(JSON.parse(JSON.stringify(design)) as PlaneDesign, HOME)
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

  const handle = (events: FlightEvent[]) => {
    const l = loop.current;
    for (const e of events) {
      if (e.type === "tear") {
        setAttached(new Set(sim.parts.map((p) => p.placed.uid)));
        setDebrisVersion((v) => v + 1);
        sounds.tear(e.speed);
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
        l.pending = {
          ending: { kind: "crashed", cause: e.cause },
          at: l.real + SLOW_FOR,
        };
      } else if (e.type === "touchdown") {
        if (e.speed > 0.8) addBurst("puff", track.size * 0.5);
        sounds.touch(e.speed);
      } else if (e.type === "stuck") {
        l.pending = {
          ending: { kind: "stuck", flew: sim.airborneOnce },
          at: l.real + CARD_AFTER,
        };
      } else if (e.type === "landed") {
        l.pending = { ending: { kind: "landed" }, at: l.real + CARD_AFTER };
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
  useEffect(
    () =>
      !TEST_HOOKS_ENABLED
        ? undefined
        : setFlightHooks({
            phase: () => sim.phase,
            /** Last frame's draw calls and triangles (shadow pass included). */
            renderInfo: () => ({
              calls: gl.info.render.calls,
              triangles: gl.info.render.triangles,
            }),
            where: () => {
              const a = attitudeOf(sim.rot);
              return { ...sim.pos, heading: a.heading, pitch: a.pitch };
            },
            fastForward: (seconds: number, input: FlightInput = HANDS_OFF) => {
              const n = Math.round(Math.max(0, Math.min(seconds, 600)) / STEP);
              for (let i = 0; i < n; i++) handle(step(sim, input, HOME));
              return settle(n);
            },
            /** The sims' robot pilot flies it home and lands (loaded on use). */
            land: async (seconds: number) => {
              const { botInput } = await import("@/lib/wingworks/sim/bot");
              const n = Math.round(Math.max(0, Math.min(seconds, 900)) / STEP);
              let i = 0;
              for (; i < n; i++) {
                if (sim.phase !== "rolling" && sim.phase !== "flying") break;
                const goal = i * STEP < 40 ? "climb" : "land";
                handle(step(sim, botInput(sim, HOME, { kind: goal }), HOME));
              }
              return settle(i);
            },
          }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sim, gl]
  );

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
        takeOff(sim, HOME);
        l.pending = null;
        snapshot(l.curPos, l.curQuat);
        l.prevPos.copy(l.curPos);
        l.prevQuat.copy(l.curQuat);
        l.acc = 0;
      }
    }
    const slow = l.crashAt >= 0 && l.real - l.crashAt < SLOW_FOR ? SLOW : 1;
    const flightDt = dt * slow;
    const { steps, acc } = advance(l.acc, flightDt);
    l.acc = acc;
    track.time += flightDt;
    const flying = sim.phase === "rolling" || sim.phase === "flying";
    const input = flying && !track.ended ? steering.read() : HANDS_OFF;
    for (let i = 0; i < steps; i++) {
      l.prevPos.copy(l.curPos);
      l.prevQuat.copy(l.curQuat);
      handle(step(sim, input, HOME));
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
    }
  }, -2);

  return (
    <>
      <group ref={plane}>
        <PlaneModel
          design={design}
          only={attached}
          spin={engineOn ? PROP_SPIN : 0}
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
