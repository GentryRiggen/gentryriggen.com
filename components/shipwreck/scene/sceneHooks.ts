import { Matrix4, Vector3 } from "three";
import { diveInput, nearestUnfound, sightStop } from "@/lib/shipwreck/dive";
import { placeFor, type PlaceId } from "@/lib/shipwreck/places";
import {
  eventsSeen,
  phaseAt,
  stageStory,
  type PlaybackStore,
} from "@/lib/shipwreck/playback";
import { nextBoardable } from "@/lib/shipwreck/boatRide";
import { foundOf } from "@/lib/shipwreck/save";
import { sampleTrack } from "@/lib/shipwreck/sim/track";
import type { ShipwreckSceneHooks } from "@/lib/shipwreck/testHooks";
import { CAMERA_IDS, type CameraId } from "@/lib/shipwreck/types";
import { currentShipwreckSave } from "@/lib/shipwreck/useSave";
import { WALK_TURN_PER_PX, walkInput } from "@/lib/shipwreck/walk";
import { earthToShip } from "@/lib/shipwreck/walk/slope";
import {
  requestDivePlace,
  requestWalkPlace,
  type SceneRuntime,
  floatHop,
  floatSwapView,
  floatWhistle,
} from "./runtime";
import { floatFieldNow } from "./float/field";

const clampUnit = (v: number) =>
  Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0;

/**
 * The test hooks for a playback store (`window.__shipwreck` in dev/e2e).
 * `runtime` is the scene's (where the walk runner writes the walker).
 */
export function sceneHooks(
  store: PlaybackStore,
  runtime?: SceneRuntime
): ShipwreckSceneHooks {
  const get = () => store.getState();
  return {
    seek: (t) => get().seek(t),
    play: () => get().play(),
    pause: () => get().pause(),
    setSpeed: (speed) => get().setSpeed(speed),
    setCamera: (camera) => {
      if ((CAMERA_IDS as readonly string[]).includes(camera))
        get().setCamera(camera as CameraId);
    },
    setXray: (on) => get().setXray(on),
    flyToPlace: (place) => {
      if (place === null) get().flyToPlace(null);
      else if (placeFor(get().ship, place)) get().flyToPlace(place as PlaceId);
    },
    setQuality: (q) => get().setQuality(q),
    // The time button's hour ("real" or one she offers), on the checking
    // entry too (the Poseidon's by-day screenshots).
    setTime: (id) => get().setTime(id === "real" ? null : id),
    flyToView: (target, cam, snap) => get().flyToView({ target, cam, snap }),
    getEvents: () => (get().track?.events ?? []).map((e) => ({ ...e })),
    getState: () => {
      const s = get();
      return {
        ship: s.ship,
        // The story on the stage: never a ship with no wreck (the Icon).
        wreck: stageStory(s),
        t: s.t,
        realT: s.realT,
        phase: phaseAt(s.track, s.t),
        eventsSeen: eventsSeen(s.track, s.t),
        quality: s.quality,
        camera: s.camera,
        xray: s.xray,
        place: s.place,
        playing: s.playing,
        speed: s.speed,
        slowMo: s.slowMo,
        done: s.done,
        computedT: s.computedT,
        progress: s.progress,
        listDeg: s.track ? sampleTrack(s.track, s.t).listDeg : 0,
      };
    },
    toySpots: () => runtime?.toyTouch.spots?.() ?? [],
    getRenderInfo: () => {
      const r =
        typeof window === "undefined"
          ? undefined
          : window.__shipwreckRenderInfo;
      return r
        ? {
            calls: r.calls,
            triangles: r.triangles,
            camera: r.camera,
            fov: r.fov,
            programs: r.programs,
          }
        : null;
    },
    getBoats: () => {
      const pose = runtime?.frame?.bodies[0];
      const mdl = runtime?.broken ? runtime.split : runtime?.whole;
      const out: ReturnType<ShipwreckSceneHooks["getBoats"]> = [];
      if (!pose || !mdl) return out;
      const m = new Matrix4();
      const v = new Vector3();
      for (let index = 0; index < mdl.boats.count; index += 1) {
        const where = mdl.boats.pose(index, m);
        if (!where) continue;
        v.setFromMatrixPosition(m);
        out.push({ index, at: earthToShip(pose, [v.x, -v.z, v.y]), where });
      }
      return out;
    },
    getPeople: () => ({
      count: runtime?.people.count ?? 0,
      triangles: runtime?.people.triangles ?? 0,
      splashes: get().splashWindows,
    }),
    isShown: (name) =>
      typeof window !== "undefined" &&
      (window.__shipwreckRenderInfo?.isShown(name) ?? false),
    pump: (budgetMs) => get().pump(Math.max(1, Math.min(500, budgetMs))),
    startWalk: () => get().startWalk(),
    jumpWalk: () => {
      walkInput.jump = true;
    },
    boardBoat: (index) => {
      const s = get();
      const i = index ?? (s.track ? nextBoardable(s.track.events, s.t) : null);
      if (i !== null && i !== undefined) s.boardBoat(i);
    },
    setWalkInput: (forward, strafe) => {
      walkInput.forward = clampUnit(forward);
      walkInput.strafe = clampUnit(strafe);
    },
    turnWalk: (yawRad) => {
      // The runner turns by −lookDx × WALK_TURN_PER_PX.
      if (Number.isFinite(yawRad))
        walkInput.lookDx -= yawRad / WALK_TURN_PER_PX;
    },
    tiltWalk: (pitchRad) => {
      // The runner tilts by −lookDy × WALK_TURN_PER_PX.
      if (Number.isFinite(pitchRad))
        walkInput.lookDy -= pitchRad / WALK_TURN_PER_PX;
    },
    getWalk: () => {
      const w = get().walk;
      const info = runtime?.walkInfo;
      if (w.phase === "off" || !info) return null;
      return {
        phase: info.phase,
        part: info.part ?? "none",
        x: info.x,
        y: info.y,
        slopeDeg: info.slopeDeg,
        heelDeg: info.heelDeg,
        depthM: info.depthM,
        lookUnder: w.lookUnder,
        area: info.area,
        inside: info.inside,
        ride: info.ride ?? null,
      };
    },
    placeWalk: (area, x, y, yaw) => {
      if (runtime) requestWalkPlace(runtime, area, x, y, yaw);
    },
    enterDoor: (id) => {
      walkInput.door = id ?? true;
    },
    goOutside: () => {
      walkInput.outside = true;
    },
    rideLift: (dir) => {
      if (dir === "up" || dir === "down") walkInput.lift = dir;
    },
    liftCarZ: (lift) => {
      const z = runtime?.walkLiftCarZ?.get(lift);
      return z !== undefined && Number.isFinite(z) ? z : null;
    },
    setLookUnder: (on) => get().setLookUnder(on),
    // The dive (spec R30): as its buttons, her ship's finds from the save.
    startDive: () =>
      get().startDive("end", foundOf(currentShipwreckSave(), get().ship)),
    leaveDive: () => get().leaveDive(),
    skipDiveDown: () => get().skipDiveDown(),
    setDiveInput: (forward, strafe, rise) => {
      walkInput.forward = clampUnit(forward);
      walkInput.strafe = clampUnit(strafe);
      diveInput.rise = clampUnit(rise);
    },
    placeDive: (x, y, z, yaw, pitch) => {
      if (runtime) requestDivePlace(runtime, x, y, z, yaw, pitch);
    },
    startFloat: () => {
      if (floatFieldNow(get())) get().startFloat();
    },
    leaveFloat: () => get().leaveFloat(),
    hopFloat: () => runtime && floatHop(runtime),
    whistleFloat: () => runtime && floatWhistle(runtime),
    swapFloatView: () => runtime && floatSwapView(runtime),
    getFloat: () => {
      const f = runtime?.float;
      if (!f) return null;
      const s = f.state;
      return {
        on: s.rides[s.on].kind,
        near: s.near >= 0 ? s.rides[s.near].kind : null,
        isHopping: s.hop !== null,
        isOutside: f.isOutside,
        isBoatComing: s.isBoatComing,
        look: s.look,
        ridden: [...s.ridden],
        rides: s.rides.map((r) => ({ kind: r.kind, x: r.x, z: r.z })),
      };
    },
    getDive: () => {
      const phase = get().dive.phase;
      const dive = runtime?.dive;
      if (phase === "off" || !dive) return null;
      const sub = dive.sub;
      const near = nearestUnfound(
        [sub.x, sub.y, sub.z],
        dive.targets,
        dive.found
      );
      return {
        phase,
        x: sub.x,
        y: sub.y,
        z: sub.z,
        depthM: dive.depthM,
        floorM: dive.lie.depthM,
        site: dive.site.story,
        visibilityM: dive.water.visibilityM,
        found: [...dive.found],
        nearest: near ? { id: near.id, distanceM: near.distanceM } : null,
        targets: dive.targets.map((f) => ({
          id: f.id,
          x: f.pos[0],
          y: f.pos[1],
          z: f.pos[2],
        })),
        sights: dive.sights.map((p) => {
          const at = sightStop(p, dive.lie.centre);
          return { id: p.sight.id, from: [...at.to, at.yaw, at.pitch] };
        }),
      };
    },
  };
}
