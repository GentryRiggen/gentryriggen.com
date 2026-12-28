"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Group, Mesh, Vector3, WebGLRenderTarget } from "three";
import {
  createFloat,
  HOP_S,
  RIDES,
  ridesFor,
  stepFloat,
  type FloatInput,
  type FloatRide,
  type FloatState,
  type RideKind,
} from "@/lib/shipwreck/float";
import { boatSeats, showsPeople } from "@/lib/shipwreck/people/boatPeople";
import type { PeopleMode } from "@/lib/shipwreck/people/mode";
import { CRAFT_SIZE } from "@/lib/shipwreck/people/splash";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { storyIdOf, type ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  resetWalkInput,
  walkInput,
  WALK_TURN_PER_PX,
} from "@/lib/shipwreck/walk";
import { CrewDraw, createCrewMaterial, createCrewPerson } from "./crewMesh";
import { HIP } from "./figureMesh";
import { wardrobeOf } from "./revenge/pirateMesh";
import { floatFieldOf } from "./float/field";
import { createRideMaterial, rideGeometry } from "./float/rideMesh";
import type { SceneRuntime } from "./runtime";
import {
  CRAFT_HIP_M,
  CraftDraw,
  createCraftMaterial,
} from "./splash/craftMesh";
import { SplashDraw } from "./splash/splashMesh";
import { newView } from "./walkCamera";

/**
 * Floating on the wreckage (1.79; priority −1.5: before the camera). Draws
 * the big pieces (`lib/shipwreck/float`) on the sea by the place she goes
 * under, and while the camera is "float" steps them in real time from
 * `walkInput`, stands the camera behind the player's little figure or in
 * their eyes, and brings the lifeboat they whistled for. Reads the sim,
 * never writes it.
 */

const MAX_DT = 0.1;
const SPLASH_SCALE = 0.34;
/** The player's figure: a child. */
const ME_SCALE = 0.8;
const ME_WHO = 12;
/** Their eyes over their seat, and where they sit along a piece. */
const EYES_M = 0.72;
/** Hips this far in from the front edge, so the legs hang over it (m). */
const LEGS_M = 0.27;
/** The camera behind them: how far off, its target over the seat (m). */
const BEHIND = { ride: 5.6, boat: 9.5, up: 0.55, lowest: 0.45 } as const;
/** The pieces come up over this long (shown s). */
const RISE_S = 4;
/** The moonlight round them at night. */
const GLOW = 0.42;
/** They wave this long after climbing on for the first time (s). */
const WAVE_S = 3.2;

type Drawn = Exclude<RideKind, "boat">;

/** Where the player sits on a piece along its length (m). */
function seatX(kind: RideKind): number {
  if (kind === "duck") return -0.25;
  if (kind === "boat") return 0.3;
  if (kind === "piano") return -0.35;
  return RIDES[kind].length / 2 - LEGS_M;
}

function smooth(u: number): number {
  const c = Math.max(0, Math.min(1, u));
  return c * c * (3 - 2 * c);
}

interface FloatRunnerProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  people: PeopleMode;
  day: boolean;
  reducedMotion: boolean;
}

export default function FloatRunner({
  store,
  runtime,
  spec,
  people,
  day,
  reducedMotion,
}: FloatRunnerProps) {
  const parts = useMemo(() => {
    const kinds = ridesFor(spec.id);
    const group = new Group();
    group.name = "float-rides";
    const material = createRideMaterial(runtime.floatLight);
    const meshes = new Map<RideKind, Mesh>();
    for (const kind of kinds as readonly Drawn[]) {
      const mesh = new Mesh(rideGeometry(kind), material);
      mesh.rotation.order = "YXZ";
      mesh.frustumCulled = false;
      meshes.set(kind, mesh);
      group.add(mesh);
    }
    const uTime = { value: 0 };
    const uRow = { value: 0 };
    const uLamp = { value: 0 };
    const wear = wardrobeOf(spec.id);
    const crewMaterial = createCrewMaterial({ uTime, uRow }, wear);
    const crew = new CrewDraw("near", 8, crewMaterial, "float-people", wear);
    const craft = new CraftDraw(1, createCraftMaterial({ uLamp }));
    craft.mesh.name = "float-lifeboat";
    const splash = new SplashDraw(4);
    splash.mesh.name = "float-splash";
    const { length, beam } = CRAFT_SIZE.row;
    const seats = boatSeats({ index: 4, length, beam }, 40, { rows: true });
    return {
      kinds,
      group,
      material,
      meshes,
      uTime,
      uRow,
      uLamp,
      crewMaterial,
      crew,
      craft,
      splash,
      // Two rowers and the one steering.
      boatCrew: [
        ...seats.filter((s) => s.oar !== 0).slice(0, 2),
        ...seats.filter((s) => s.helm),
      ],
      person: createCrewPerson(),
      view: newView(),
      input: { forward: 0, strafe: 0, turn: 0, tilt: 0 } as FloatInput,
      lie: { y: 0, pitch: 0, roll: 0 },
      a: new Vector3(),
      b: new Vector3(),
    };
  }, [spec.id, runtime]);

  const live = useRef({
    seq: null as number | null,
    /** Laid out as nobody has touched it (seen from her or the free camera). */
    still: null as { x: number; z: number; state: FloatState } | null,
    /** Real seconds on the wreckage, and the splashes under way. */
    s: 0,
    splashes: [] as { x: number; z: number; age: number; big: number }[],
  });

  const { gl, scene, camera } = useThree();
  useEffect(() => {
    const drawn = [
      parts.group,
      parts.crew.mesh,
      parts.craft.mesh,
      parts.splash.mesh,
    ];
    runtime.noMirror.push(...drawn);
    // Compiled now, not on the first frame afloat (see `useWarmProgram`).
    const target = new WebGLRenderTarget(1, 1);
    const before = gl.getRenderTarget();
    try {
      gl.setRenderTarget(target);
      for (const o of drawn) gl.compile(o, camera, scene);
    } catch {
      // Not fatal: the first frame that draws them does it.
    } finally {
      gl.setRenderTarget(before);
      target.dispose();
    }
    return () => {
      for (const o of drawn) {
        const i = runtime.noMirror.indexOf(o);
        if (i >= 0) runtime.noMirror.splice(i, 1);
      }
      parts.meshes.forEach((m) => m.geometry.dispose());
      parts.material.dispose();
      parts.crew.dispose();
      parts.crewMaterial.dispose();
      parts.craft.dispose();
      parts.splash.dispose();
      runtime.floatLight.uGlow.value = 0;
      if (runtime.float) runtime.float = null;
      if (runtime.walker === parts.view) runtime.walker = null;
    };
  }, [parts, runtime, gl, scene, camera]);

  useFrame((frame, rawDt) => {
    const p = store.getState();
    const l = live.current;
    const { crew, craft, splash, view, person: q } = parts;
    crew.begin();
    craft.begin();
    splash.begin();
    const finish = () => {
      crew.end();
      craft.end();
      splash.end();
    };
    const isOn = p.camera === "float" && p.float.on;
    const field =
      p.track && p.done && !p.preview
        ? floatFieldOf(spec, p.track, p.openings)
        : null;
    if (!isOn || !field) {
      if (runtime.float) runtime.float = null;
      if (runtime.walker === view) runtime.walker = null;
      runtime.floatLight.uGlow.value = 0;
      l.seq = null;
      // The field went away under them (never in play): back to flying.
      if (isOn) p.leaveFloat();
    }
    if (
      !field ||
      (!isOn &&
        (p.t < field.fromT ||
          p.xray ||
          runtime.dive !== null ||
          runtime.walkInside ||
          runtime.shipGone))
    ) {
      parts.group.visible = false;
      finish();
      return;
    }

    const dt = Number.isFinite(rawDt)
      ? Math.min(MAX_DT, Math.max(0, rawDt))
      : 0;
    const wall = frame.clock.elapsedTime * (reducedMotion ? 0.5 : 1);
    if (!l.still || l.still.x !== field.x || l.still.z !== field.z)
      l.still = {
        x: field.x,
        z: field.z,
        state: createFloat(parts.kinds, field.look),
      };
    if (isOn && l.seq !== p.float.seq) {
      l.seq = p.float.seq;
      l.s = 0;
      l.splashes = [];
      resetWalkInput();
      const canSeeMe =
        people !== "off" && showsPeople(spec.id, storyIdOf(spec));
      runtime.float = {
        state: createFloat(parts.kinds, field.look),
        x: field.x,
        z: field.z,
        isOutside: canSeeMe,
        canSeeMe,
        bumps: 0,
        whistles: 0,
        boats: 0,
      };
    }
    const f = isOn ? runtime.float : null;
    const state = f ? f.state : l.still.state;
    let stroke = 0;
    if (f) {
      l.s += dt;
      const input = parts.input;
      if (runtime.walkInputOff) resetWalkInput();
      input.forward = walkInput.forward;
      input.strafe = walkInput.strafe;
      input.turn = -walkInput.lookDx * WALK_TURN_PER_PX;
      input.tilt = -walkInput.lookDy * WALK_TURN_PER_PX;
      walkInput.lookDx = 0;
      walkInput.lookDy = 0;
      stroke = Math.min(1, Math.hypot(input.forward, input.strafe));
      const from = state.hop ? state.rides[state.hop.from] : null;
      const did = stepFloat(state, input, dt);
      if (did.landed) {
        const r = state.rides[state.on];
        runtime.walkSplash += 1;
        l.splashes.push({ x: r.x, z: r.z, age: 0, big: 0.8 });
        if (from) l.splashes.push({ x: from.x, z: from.z, age: 0.2, big: 0.6 });
      }
      if (did.bumped) f.bumps += 1;
      if (did.boatHere) f.boats += 1;
    }

    const rise = f ? 1 : smooth((p.t - field.fromT) / RISE_S);
    parts.group.visible = true;
    parts.meshes.forEach((m) => {
      m.visible = false;
    });
    const lie = parts.lie;
    for (const r of state.rides) {
      if (r.kind === "boat") continue;
      const m = parts.meshes.get(r.kind);
      if (!m) continue;
      lieOf(r, lie);
      m.visible = true;
      m.position.set(field.x + r.x, lie.y - (1 - rise) * 1.6, field.z + r.z);
      m.rotation.set(lie.roll, r.yaw, lie.pitch);
    }
    if (!f) {
      finish();
      return;
    }

    parts.uTime.value = reducedMotion ? 0 : frame.clock.elapsedTime;
    const night = day ? 0 : 1;
    parts.uLamp.value = night;
    const me = state.rides[state.on];
    const boat = state.rides.find((r) => r.kind === "boat");
    if (boat) {
      const v = Math.hypot(boat.vx, boat.vz);
      if (!reducedMotion) parts.uRow.value += dt * Math.min(0.7, v * 0.28);
      lieOf(boat, lie);
      craft.add(
        "row",
        field.x + boat.x,
        lie.y,
        field.z + boat.z,
        1,
        boat.yaw,
        lie.pitch,
        lie.roll
      );
      if (f.canSeeMe)
        parts.boatCrew.forEach((seat, i) => {
          resetPerson(q);
          q.who = 40 + i * 7;
          at(boat, seat.x, CRAFT_HIP_M.row, seat.z, parts.a);
          q.x = parts.a.x;
          q.y = parts.a.y - HIP[1];
          q.z = parts.a.z;
          q.yaw = boat.yaw + seat.yaw;
          q.sit = 1;
          q.arms = seat.helm ? 0.9 : 0.75;
          q.oar = seat.oar;
          q.row = seat.oar !== 0 ? Math.min(1, v * 0.8) : 0;
          q.wave =
            seat.helm && boat !== me && !reducedMotion && !state.isBoatComing
              ? 1
              : 0;
          lit(night * 0.5);
          crew.add(q);
        });
    }

    // The player: on their seat, or through the air to the next.
    const seat = parts.a;
    at(me, seatX(me.kind), seatTop(me.kind), 0, seat);
    let u = 1;
    if (state.hop) {
      const was = state.rides[state.hop.from];
      at(was, seatX(was.kind), seatTop(was.kind), 0, parts.b);
      u = Math.min(1, state.hop.s / HOP_S);
      const k = smooth(u);
      seat.lerpVectors(parts.b, seat, k);
      seat.y += Math.sin(Math.PI * u) * 0.95;
    }
    const mid = Math.sin(Math.PI * u);
    if (f.isOutside) {
      resetPerson(q);
      q.who = ME_WHO;
      q.scale = ME_SCALE;
      q.x = seat.x;
      q.y = seat.y + 0.07 - HIP[1] * ME_SCALE;
      q.z = seat.z;
      q.yaw = me.yaw;
      q.sit = 1 - mid * 0.7;
      q.arms = state.hop ? 0.9 + 1.4 * mid : stroke > 0.1 ? 0.95 : 0.6;
      q.spread = mid * 0.4;
      q.stride = state.hop ? 0 : stroke;
      q.lean = stroke * 0.14;
      q.bright = true;
      const greets = l.s < WAVE_S || (state.isBoatComing && stroke < 0.1);
      q.wave = greets && !state.hop && !reducedMotion ? 1 : 0;
      lit(night * 0.65);
      crew.add(q);
    }

    // The camera: behind them, or their own eyes.
    view.yaw = state.look;
    view.pitch = state.pitch;
    if (f.isOutside) {
      const inBoat = me.kind === "boat";
      const off = inBoat ? BEHIND.boat : BEHIND.ride;
      const flat = Math.cos(state.pitch) * off;
      view.pos[0] = seat.x - Math.cos(state.look) * flat;
      view.pos[1] = seat.y + BEHIND.up - Math.sin(state.pitch) * off;
      view.pos[2] = seat.z + Math.sin(state.look) * flat;
    } else {
      // Sat further back on it, so the front of it is in view.
      const back = state.hop ? 0 : Math.max(0, seatX(me.kind));
      view.pos[0] = seat.x - Math.cos(me.yaw) * back;
      view.pos[1] = seat.y + EYES_M;
      view.pos[2] = seat.z + Math.sin(me.yaw) * back;
    }
    const lowest = runtime.seaY(view.pos[0], view.pos[2]) + BEHIND.lowest;
    if (view.pos[1] < lowest) view.pos[1] = lowest;
    runtime.walker = view;
    runtime.floatLight.uEye.value.copy(seat);
    runtime.floatLight.uGlow.value = night * GLOW;

    for (const s of l.splashes) {
      s.age += dt;
      splash.add(
        s.x + field.x,
        runtime.seaY(s.x + field.x, s.z + field.z),
        s.z + field.z,
        // Small beside those drawn large to be seen from far off.
        SPLASH_SCALE,
        s.age,
        s.big,
        s.x % 1
      );
    }
    l.splashes = l.splashes.filter((s) => s.age < 1.6);
    finish();

    /** How it lies on the sea now: its height, nod and roll. */
    function lieOf(r: FloatRide, out: typeof lie): void {
      const { wobble, length, beam } = RIDES[r.kind];
      const x = field!.x + r.x;
      const z = field!.z + r.z;
      const k = (reducedMotion ? 0.35 : 1) * wobble;
      const c = Math.cos(r.yaw);
      const n = Math.sin(r.yaw);
      // The storm's swell under its two ends and sides.
      const half = Math.max(1.4, length / 2);
      const side = Math.max(1.2, beam / 2);
      const nod =
        (runtime.seaY(x + c * half, z - n * half) -
          runtime.seaY(x - c * half, z + n * half)) /
        (2 * half);
      const lean =
        (runtime.seaY(x + n * side, z + c * side) -
          runtime.seaY(x - n * side, z - c * side)) /
        (2 * side);
      out.y = runtime.seaY(x, z) + Math.sin(wall * 0.9 + r.phase) * 0.055;
      out.pitch =
        Math.max(-0.45, Math.min(0.45, nod)) +
        Math.sin(wall * 0.75 + r.phase * 1.7) * 0.03 * k;
      out.roll =
        -Math.max(-0.45, Math.min(0.45, lean)) +
        Math.sin(wall * 0.62 + r.phase * 0.6) * 0.045 * k;
    }

    /** A point of a piece (along it, up, to its right) on the sea now. */
    function at(
      r: FloatRide,
      x: number,
      y: number,
      z: number,
      out: Vector3
    ): void {
      lieOf(r, lie);
      const c = Math.cos(r.yaw);
      const n = Math.sin(r.yaw);
      out.set(
        field!.x + r.x + x * c + z * n,
        lie.y + y + x * Math.sin(lie.pitch) - z * Math.sin(lie.roll),
        field!.z + r.z - x * n + z * c
      );
    }

    /** The light on somebody at night: ahead of them and up a little. */
    function lit(strength: number): void {
      q.lamp = strength;
      q.lampX = Math.cos(q.yaw) * 1.1;
      q.lampZ = -Math.sin(q.yaw) * 1.1;
      q.lampY = 1.9;
    }
  }, -1.5);

  return (
    <>
      <primitive object={parts.group} />
      <primitive object={parts.crew.mesh} />
      <primitive object={parts.craft.mesh} />
      <primitive object={parts.splash.mesh} />
    </>
  );
}

function seatTop(kind: RideKind): number {
  return kind === "boat" ? CRAFT_HIP_M.row : RIDES[kind].seatM;
}

function resetPerson(q: ReturnType<typeof createCrewPerson>): void {
  q.scale = 1;
  q.lean = 0;
  q.phase = 0;
  q.arms = 0;
  q.sit = 0;
  q.wave = 0;
  q.stride = 0;
  q.pitch = 0;
  q.bank = 0;
  q.spread = 0;
  q.row = 0;
  q.oar = 0;
  q.orange = 1;
  q.bright = false;
  q.lamp = 0;
}
