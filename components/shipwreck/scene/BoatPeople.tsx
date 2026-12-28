"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Matrix4, Vector3 } from "three";
import {
  boatPeoplePlan,
  boatPersonAt,
  boatSeats,
  waitingSpot,
  type BoatPeoplePlan,
  type BoatPersonState,
  type BoatSeat,
} from "@/lib/shipwreck/people/boatPeople";
import type { PeopleMode } from "@/lib/shipwreck/people/mode";
import type { PlaybackState, PlaybackStore } from "@/lib/shipwreck/playback";
import { storyIdOf, type ShipSpec } from "@/lib/shipwreck/ships/types";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import type { TitanicHandles } from "../model/shipModel";
import type { BoatRecipe, ShipRecipe } from "../model/titanicRecipe";
import {
  CrewDraw,
  createCrewMaterial,
  createCrewPerson,
  type CrewPerson,
} from "./crewMesh";
import { useWarmProgram } from "./dive/useWarmProgram";
import { HIP } from "./figureMesh";
import { wardrobeOf } from "./revenge/pirateMesh";
import type { SceneRuntime } from "./runtime";
import { showsInWater } from "@/lib/shipwreck/people/splashWindow";
import { eyeScale, SplashPeople } from "./splash/SplashPeople";

/**
 * The people getting away in her lifeboats (design 2026-12-25): who and when
 * is `lib/shipwreck/people/boatPeople.ts`; here they wait by the boats as
 * her decks lie, sit in them wherever the effects have moved them (so this
 * runs after `Effects`), and row. One instanced draw, and a second with
 * rounder figures only for those right by the camera.
 */

interface BoatPeopleProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  /** The parents' choice: nobody, the lifeboats, or the water too. */
  mode: PeopleMode;
  /** The pack ice's story: her boats go onto the ice, nobody in them. */
  ice: boolean;
  /** Sunlit now: the boats' lanterns light nobody. */
  day: boolean;
  reducedMotion: boolean;
}

/** The most in a boat, per tier. */
const PER_BOAT = { high: 14, medium: 10, low: 6 } as const;
const FAR_MAX = 700;
/** Of those, the most in her own lifeboats. */
const FAR_BOATS = 160;
/** Shared out among her boats seen from afar, so none looks empty. */
const FAR_SHARED = 84;
/** Many boats close together (the Concordia's) share out this many. */
const CLOSE_SHARED = 90;
/** Within the first a boat shows all its people, past the second its share. */
const SHARE_M = [28, 60] as const;
const NEAR_MAX = 11;
/** Round figures within this of the camera (m), not at the low tier. */
const NEAR_M = 26;
/** How far off the last of a boat's people is drawn, and the first (m). */
const SHOWN_M = { all: 90, some: 600 } as const;
/** Strokes a second. */
const ROW_HZ = 0.42;
/** A rider's eyes over their seat (m). */
const EYES_M = 1.0;
/** The most in the boat with the rider (they are looking past them). */
const WITH_RIDER = 9;

const NO_WINDOWS: PlaybackState["splashWindows"] = [];

/** Whether a ship's boats are modern ones: a roof, an engine, no oars. */
function isModern(recipe: ShipRecipe): boolean {
  return recipe.paint?.boat?.cover !== undefined;
}

/** Where a seated person's hips are over a boat's keel (m). */
function hipM(boat: BoatRecipe, modern: boolean): number {
  return modern ? boat.depth * 1.08 - 0.42 : boat.depth * 0.78 + 0.1;
}

/** Clear deck inboard of a boat, up to the nearest house (m). */
function roomBy(recipe: ShipRecipe, b: BoatRecipe): number {
  if (b.recess) return 1.6;
  const s = b.side === "port" ? 1 : -1;
  const rim = Math.abs(b.y) - b.beam / 2;
  let wall = 0;
  for (const h of recipe.houses) {
    if (h.x1 < b.x - b.length / 2 || h.x0 > b.x + b.length / 2) continue;
    const z = Math.min(h.z0, h.z1);
    if (z > b.deckZ + 1.6 || Math.max(h.z0, h.z1) + h.h < b.deckZ + 0.4)
      continue;
    const out = Math.max(s * h.y0, s * h.y1);
    if (out > rim + 0.2 && Math.min(s * h.y0, s * h.y1) > rim) continue;
    wall = Math.max(wall, out);
  }
  // Another boat stowed inboard of it fills the deck there.
  for (const o of recipe.boats) {
    if (o.index === b.index || o.side !== b.side) continue;
    if (Math.abs(o.x - b.x) > (o.length + b.length) / 2) continue;
    if (Math.abs(o.y) < Math.abs(b.y) - 0.5 && o.z < b.deckZ + 2)
      wall = Math.max(wall, Math.abs(o.y) + o.beam / 2);
  }
  return Math.min(3, rim - wall);
}

function clamp01(u: number): number {
  return u < 0 ? 0 : u > 1 ? 1 : u;
}

function smooth(u: number): number {
  const c = clamp01(u);
  return c * c * (3 - 2 * c);
}

export default function BoatPeople({
  store,
  runtime,
  spec,
  mode,
  ice,
  day,
  reducedMotion,
}: BoatPeopleProps) {
  const story = storyIdOf(spec);
  const parts = useMemo(() => {
    const uTime = { value: 0 };
    const uRow = { value: 0 };
    const eye = new Vector3();
    const wear = wardrobeOf(spec.id);
    const material = createCrewMaterial({ uTime, uRow }, wear);
    return {
      uTime,
      uRow,
      eye,
      scaleAt: (x: number, y: number, z: number) =>
        eyeScale(Math.hypot(x - eye.x, y - eye.y, z - eye.z)),
      material,
      far: new CrewDraw("far", FAR_MAX, material, "boat-people", wear),
      near: new CrewDraw("near", NEAR_MAX, material, "boat-people-near", wear),
      splash: new SplashPeople(),
      person: createCrewPerson() as CrewPerson,
      state: { where: "none", u: 0 } as BoatPersonState,
      m: new Matrix4(),
      v: new Vector3(),
      w: new Vector3(),
      e: new Vector3(),
      middle: new Vector3(),
      /** Each boat's place last frame, and how hard it is being rowed. */
      was: new Map<number, { x: number; z: number; row: number }>(),
      seats: new Map<string, BoatSeat[]>(),
      room: new Map<number, number>(),
      /** How many would sit in her boats last frame, before they share. */
      wanted: 0,
      model: null as TitanicHandles | null,
      plan: null as BoatPeoplePlan[] | null,
      planKey: "",
      planTrack: null as SimTrack | null,
    };
  }, [spec.id]);
  useEffect(() => {
    const meshes = [parts.far.mesh, parts.near.mesh, ...parts.splash.meshes];
    // (They would barely show in the sea's reflection.)
    const list = runtime.noMirror;
    list.push(...meshes);
    return () => {
      for (const o of meshes) {
        const i = list.indexOf(o);
        if (i >= 0) list.splice(i, 1);
      }
      parts.far.dispose();
      parts.near.dispose();
      parts.splash.dispose();
      runtime.splash.plan = null;
      store.getState().setSplashWindows(NO_WINDOWS);
      store.getState().setRescue(null);
      parts.material.dispose();
    };
  }, [parts, runtime, store]);
  useWarmProgram(parts.far.mesh);
  useWarmProgram(parts.splash.splashes.mesh);
  useWarmProgram(parts.splash.crafts.mesh);

  useFrame((frameState, dt) => {
    const p = parts;
    p.far.begin();
    p.near.begin();
    p.splash.begin();
    runtime.splash.plan = null;
    runtime.captainT = null;
    const s = store.getState();
    const mdl = runtime.shipGone
      ? null
      : runtime.broken
        ? runtime.split
        : runtime.whole;
    runtime.rideEyeM = null;
    const boats = mdl?.recipe.boats ?? [];
    const shown = mode !== "off" && !runtime.dive && !s.preview;
    if (!mdl || !shown || !s.track || !runtime.frame) {
      if (mdl) for (let i = 0; i < boats.length; i += 1) mdl.boats.open(i, 0);
      if (s.splashWindows.length > 0) s.setSplashWindows(NO_WINDOWS);
      // (A dive leaves the timeline as it is.)
      if (s.rescue && !runtime.dive) s.setRescue(null);
      p.far.end();
      p.near.end();
      p.splash.end();
      runtime.people.count = 0;
      runtime.people.triangles = 0;
      return;
    }
    if (p.model !== mdl) {
      p.model = mdl;
      p.room.clear();
      p.seats.clear();
      p.planKey = "";
    }
    const ride = s.walk.phase === "boat" ? (s.walk.boat ?? null) : null;
    // Worked out again as the run is computed, and when a ride starts.
    const n = s.track.frames.length;
    const key = `${s.done ? "done" : Math.floor(n / 40)}:${s.track.events.length}:${ride?.index ?? -1}:${ride?.at ?? 0}`;
    if (p.planTrack !== s.track || p.planKey !== key) {
      if (p.planTrack !== s.track) p.was.clear();
      p.planTrack = s.track;
      p.planKey = key;
      // (On the ice her boats only lie on the floe.)
      p.plan = ice
        ? null
        : boatPeoplePlan(s.track, spec.id, story, boats, ride, spec.sceneBoats);
    }
    const t = s.t;
    const cam = frameState.camera.position;
    p.uTime.value = reducedMotion ? 0 : frameState.clock.elapsedTime;
    if (s.playing && !reducedMotion) p.uRow.value += Math.min(0.1, dt) * ROW_HZ;
    const modern = isModern(mdl.recipe);
    // (A modern boat is a little bigger.)
    const most = PER_BOAT[s.quality] + (modern ? 2 : 0);
    // Everybody jumps (1.80): her lifeboats go with only their rowers.
    const isEveryone = mode === "everyone";
    const isCrewOnly =
      isEveryone && showsInWater(mode) && p.splash.plan !== null;
    const orange = modern || ORANGE.has(spec.id) ? 1 : 0;
    const lantern = day ? 0 : 1;
    const seen = new Set<number>();
    let out = 0;
    for (const b of p.plan ?? []) if (t >= (b.gatherT ?? b.tb - 40)) out += 1;
    const spare = Math.min(1, CLOSE_SHARED / Math.max(1, p.wanted));
    p.wanted = 0;
    // Blackbeard steers the last of her boats, when nobody jumps.
    const captains =
      spec.id === "revenge" && p.plan?.length && !p.splash.plan
        ? p.plan[p.plan.length - 1]
        : null;
    const captainT = captains
      ? (captains.gatherT ?? captains.tb - 2)
      : p.splash.captainT;
    runtime.captainT = captainT;
    const share = Math.max(3, FAR_SHARED / Math.max(1, out));
    for (const b of p.plan ?? []) {
      const boat = boats[b.index];
      const isRidden = ride?.index === b.index;
      // The lid comes off as the first of them steps in.
      const opens = b.isUnder
        ? b.tb + 6
        : b.gatherT === null
          ? b.tb - 40
          : b.boardT - 20;
      const open = smooth((t - opens) / (b.isUnder ? 10 : 18));
      mdl.boats.open(b.index, open);
      seen.add(b.index);
      if (open <= 0 && (b.gatherT === null || t < b.gatherT)) continue;
      const at = mdl.boats.pose(b.index, p.m);
      if (!at) continue;
      p.middle.setFromMatrixPosition(p.m);
      if (p.middle.y < -1.2) continue;
      const seatKey = `${b.index}:${most}:${isRidden ? 1 : 0}:${isCrewOnly ? 1 : 0}`;
      let seats = p.seats.get(seatKey);
      if (!seats) {
        seats = boatSeats(boat, isRidden ? Math.min(most, WITH_RIDER) : most, {
          rows: !modern,
          ridden: isRidden,
        });
        if (isCrewOnly && !isRidden)
          seats = seats.filter((w) => w.oar !== 0 || w.helm);
        p.seats.set(seatKey, seats);
      }
      const hip = hipM(boat, modern);
      const e = p.m.elements;
      const boatYaw = Math.atan2(-e[2], e[0]);
      // Rowing while it moves (and as it lay when paused).
      let was = p.was.get(b.index);
      if (!was) {
        was = { x: p.middle.x, z: p.middle.z, row: 0 };
        p.was.set(b.index, was);
      }
      const moved = Math.hypot(p.middle.x - was.x, p.middle.z - was.z);
      if (at !== "afloat") was.row = 0;
      else if (s.playing)
        was.row = clamp01(was.row + (moved > 1e-4 ? 1 : -1) * dt * 1.5);
      else if (moved > 1e-3) was.row = 1;
      was.x = p.middle.x;
      was.z = p.middle.z;
      if (isRidden) runtime.rideEyeM = hip + EYES_M;
      const lampY = boat.depth * 1.08 + 0.55;
      const holder = mdl.boats.holderOf(b.index);
      const he = holder.matrixWorld.elements;
      const heading = Math.atan2(-he[2], he[0]);
      let room = p.room.get(b.index);
      if (room === undefined) {
        room = roomBy(mdl.recipe, boat);
        p.room.set(b.index, room);
      }
      const hasRoom = room > 0.75;
      const far = Math.hypot(
        p.middle.x - cam.x,
        p.middle.y - cam.y,
        p.middle.z - cam.z
      );
      const side = boat.side === "port" ? 1 : -1;
      const full =
        share +
        Math.max(0, seats.length - share) *
          clamp01((SHARE_M[1] - far) / (SHARE_M[1] - SHARE_M[0]));
      p.wanted += Math.min(full, seats.length);
      const crowd = Math.max(3, full * spare);
      // In the rider's boat everyone who isn't rowing looks back at her.
      p.e.set(boat.x * 0.6, 12, 0).applyMatrix4(holder.matrixWorld);
      const toShip = Math.atan2(p.middle.z - p.e.z, p.e.x - p.middle.x);
      for (let k = 0; k < seats.length; k += 1) {
        // Further off, fewer of them (each shrinks away, none pops).
        const u = k / Math.max(1, seats.length - 1);
        const limit = SHOWN_M.all + (SHOWN_M.some - SHOWN_M.all) * (1 - u) ** 2;
        const size = isRidden
          ? 1
          : clamp01((limit - far) / (limit * 0.12)) * clamp01(crowd - k);
        if (size <= 0) continue;
        const st = boatPersonAt(b, k, seats.length, t, p.state);
        const q = p.person;
        const seat = seats[k];
        q.who = b.index * 37 + k * 5 + 3;
        q.phase = 0;
        q.wave = 0;
        q.stride = 0;
        q.lean = 0;
        q.arms = 0.12;
        q.sit = 0;
        q.row = 0;
        q.oar = 0;
        q.orange = orange;
        q.bright = orange > 0;
        q.captain = b === captains && seat.helm;
        // Now and then a child, off with the grown-ups (no passengers on a
        // cargo ship).
        const isChild =
          seat.oar === 0 &&
          !seat.helm &&
          k % 7 === 6 &&
          !NO_CHILDREN.has(spec.id);
        const tall = isChild ? 0.74 : 0.94;
        q.scale = size * (tall + 0.1 * ((q.who * 0.618) % 1));
        // Their seat, now.
        p.v.set(seat.x, hip - HIP[1], seat.z).applyMatrix4(p.m);
        // (Tilted with the boat only as far as the seat: they sit upright.)
        const sx = p.v.x;
        const sy = p.v.y;
        const sz = p.v.z;
        const seatYaw = boatYaw + seat.yaw;
        const onDeck = st.where === "deck" || st.where === "stepping";
        if (onDeck && b.gatherT !== null && hasRoom) {
          const spot = waitingSpot(boat, k, seats.length, room);
          const rim = Math.abs(boat.y) - boat.beam / 2;
          const put = (inboard: number, out: Vector3) =>
            out
              .set(boat.x + spot.along, boat.deckZ, -side * (rim - inboard))
              .applyMatrix4(holder.matrixWorld);
          const faces = heading + (side * Math.PI) / 2;
          if (st.where === "deck") {
            // From a step or two inboard to their place.
            const from = Math.min(room - 0.25, spot.inboard + 1.5);
            const a = smooth(st.u);
            put(from + (spot.inboard - from) * a, p.w);
            q.scale *= smooth(st.u * 5);
            q.stride = st.u < 1 ? 0.8 : 0;
            q.yaw = faces + spot.turn * a;
            // A few wave the next ones over.
            q.wave = st.u >= 1 && k % 9 === 4 && !reducedMotion ? 1 : 0;
          } else {
            // To the boat's side, then a short hop in and sit.
            const a = clamp01(st.u / 0.4);
            put(spot.inboard + (0.25 - spot.inboard) * a, p.w);
            const h = clamp01((st.u - 0.4) / 0.45);
            p.w.x += (sx - p.w.x) * h;
            p.w.z += (sz - p.w.z) * h;
            const seatY = sy + HIP[1] * (1 - q.scale);
            p.w.y += (seatY - p.w.y) * h + Math.sin(Math.PI * h) * 0.7;
            q.stride = a < 1 ? 0.8 : 0;
            q.arms = 0.12 + 1.1 * Math.sin(Math.PI * h);
            q.sit = smooth((st.u - 0.62) / 0.38);
            const turn = smooth((st.u - 0.5) / 0.5);
            q.yaw = faces + wrap(seatYaw - faces) * turn;
          }
          q.x = p.w.x;
          q.y = p.w.y;
          q.z = p.w.z;
          // Lit from her deckhouse behind them.
          q.lamp = lantern * runtime.frame.power * 0.8;
          q.lampX = -Math.cos(faces) * 1.4;
          q.lampZ = Math.sin(faces) * 1.4;
          q.lampY = 2.3;
        } else {
          // Nobody waits on a leaning deck: they are in it as its lid
          // comes off.
          if (open < 0.6) continue;
          if (b.gatherT !== null && hasRoom && st.where !== "boat") continue;
          q.scale *= smooth((open - 0.6) / 0.4);
          q.x = sx;
          q.y = sy + HIP[1] * (1 - q.scale);
          q.z = sz;
          q.yaw =
            isRidden && seat.oar === 0
              ? toShip + (hash1(q.who) - 0.5) * 0.7
              : seatYaw;
          q.sit = 1;
          q.arms = seat.helm ? 0.9 : 0.75;
          q.lean = 0.06;
          q.phase = b.index * 1.7;
          if (seat.oar !== 0) {
            q.row = was.row;
            q.oar = seat.oar;
          } else if (at === "afloat" && k % 6 === 5 && !reducedMotion)
            // Safe on the water: now and then somebody waves.
            q.wave = smooth(
              (Math.sin(frameState.clock.elapsedTime * 0.5 + q.who) - 0.75) * 8
            );
          // The lantern in the middle of the boat.
          q.lamp = lantern;
          p.e.set(0, lampY, 0).applyMatrix4(p.m);
          q.lampX = p.e.x - q.x;
          q.lampY = p.e.y - q.y;
          q.lampZ = p.e.z - q.z;
        }
        const d2 =
          (q.x - cam.x) ** 2 + (q.y + 1 - cam.y) ** 2 + (q.z - cam.z) ** 2;
        if (s.quality !== "low" && d2 < NEAR_M * NEAR_M && p.near.add(q))
          continue;
        if (p.far.count < FAR_BOATS) p.far.add(q);
      }
    }
    for (let i = 0; i < boats.length; i += 1)
      if (!seen.has(i)) mdl.boats.open(i, 0);
    // Those who come off her into the water, and the boats that fetch them.
    const isSplash = showsInWater(mode);
    const inTheWater = isSplash && !s.xray && !runtime.walkInside;
    if (inTheWater) {
      p.splash.draw(
        s,
        spec,
        mdl.recipe,
        runtime,
        frameState.camera,
        frameState.clock.elapsedTime,
        p.near,
        p.far,
        NEAR_M,
        day,
        orange,
        reducedMotion,
        isEveryone
      );
      runtime.splash.plan = p.splash.plan;
      runtime.splash.scaleAt = p.scaleAt;
      p.eye.copy(cam);
    }
    const windows = isSplash
      ? (p.splash.plan?.windows ?? NO_WINDOWS)
      : NO_WINDOWS;
    if (s.splashWindows !== windows) s.setSplashWindows(windows);
    const rescue = isSplash ? p.splash.rescue : null;
    if (s.rescue !== rescue) s.setRescue(rescue);
    p.far.end();
    p.near.end();
    p.splash.end();
    runtime.people.count = p.far.count + p.near.count;
    runtime.people.triangles =
      p.far.triangles +
      p.near.triangles +
      p.splash.splashes.triangles +
      p.splash.crafts.triangles;
  }, -1.45);

  return (
    <>
      <primitive object={parts.far.mesh} />
      <primitive object={parts.near.mesh} />
      <primitive object={parts.splash.splashes.mesh} />
      <primitive object={parts.splash.crafts.mesh} />
    </>
  );
}

/** Ships with only a crew aboard: a cargo ship, and pirates. */
const NO_CHILDREN: ReadonlySet<string> = new Set(["felicity", "revenge"]);
/** Orange lifejackets on ships whose boats are open ones (the 1950s on). */
const ORANGE: ReadonlySet<string> = new Set(["doria", "stockholm"]);

/** 0..1 for a person, the same every time. */
function hash1(n: number): number {
  return (n * 0.618) % 1;
}

/** An angle the short way round. */
function wrap(a: number): number {
  return a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
}
