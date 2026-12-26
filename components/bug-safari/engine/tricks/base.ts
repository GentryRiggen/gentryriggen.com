/**
 * What every bug-catcher's trick shares: a place with its light, a view that
 * fits any screen, bugs that come and go, and the lift into the light when
 * one is caught. A trick itself is only a `TrickPlay`: its props and its rules.
 * There is no losing in any of them: a bug that gets away comes back.
 */
import * as THREE from "three";
import { BUGS, type BugId } from "@/lib/bug-safari/bugs";
import { TRICKS, type TrickId } from "@/lib/bug-safari/tricks";
import type { SoundId } from "../../audio/sounds";
import { DRAWN } from "../explore";
import { buildHabitat, fogOf, type Habitat } from "../habitats";
import {
  disposeTree,
  pose,
  type BugModel,
  type Motion,
  type Vec,
} from "../kit";
import { skyEnvironment } from "../light";
import { buildBug } from "../models";
import { createSparkles, type Sparkles } from "../sparkle";
import type { Mode, PointerInfo, Stage } from "../stage";

export interface TrickEvents {
  onCatch: (id: BugId) => void;
  onSay: (text: string) => void;
  onSound: (id: SoundId) => void;
}

export interface TrickOptions {
  trick: TrickId;
  /** Stars of a bug, so that new faces come first. */
  starsOf: (id: BugId) => number;
  /** How often this trick has worked before: it gets a little harder. */
  times: number;
  isReduced: boolean;
  events: TrickEvents;
}

/** A bug on the stage. The trick moves `holder`; the base animates the body. */
export interface Actor {
  id: BugId;
  model: BugModel;
  holder: THREE.Group;
  motion: Motion;
  want: Motion;
  scale: number;
  isCaught: boolean;
}

/** Where the camera looks, and how much of the world must fit across. */
export interface View {
  from: readonly [number, number, number];
  at: readonly [number, number, number];
  /** Half of what must be seen from side to side at `at`, in units. */
  half: number;
}

export interface TrickWorld {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  habitat: Habitat;
  sparkles: Sparkles;
  /** 0 the first time, 1 after about eight catches. */
  hard: () => number;
  isReduced: boolean;
  size: () => { width: number; height: number };
  setView: (view: View) => void;
  /** How well a bug is known, 0 to 3 stars, for a trick that picks its own. */
  starsOf: (id: BugId) => number;
  /** The next bug to turn up: somebody new if there is, never twice running. */
  nextBug: () => BugId;
  addBug: (id: BugId, scale?: number) => Actor;
  removeBug: (actor: Actor) => void;
  /** Lifts it into the light, then the close look opens; `play.next` after. */
  catchBug: (actor: Actor) => void;
  /** Runs something in a while; forgotten if the trick is left. */
  after: (seconds: number, run: () => void) => void;
  onScreen: (at: THREE.Vector3) => { x: number; y: number };
  /** Where a finger points, on the plane y = height or z = depth. */
  onGround: (p: PointerInfo, y?: number) => THREE.Vector3 | null;
  onWall: (p: PointerInfo, z?: number) => THREE.Vector3 | null;
  say: (text: string) => void;
  sound: (id: SoundId) => void;
}

export interface TrickPlay {
  update: (dt: number, t: number) => void;
  /** After every bug has been posed: a wave of a leg on top of its own. */
  late?: (dt: number, t: number) => void;
  /** The screen has a (new) size: a good moment for `setView(frameOf(...))`. */
  resize?: () => void;
  /** Somebody was caught and has been looked at: set up the next one. */
  next: () => void;
  down?: (p: PointerInfo) => void;
  move?: (p: PointerInfo) => void;
  up?: (p: PointerInfo) => void;
  /** What a tap could do now, for the tests: screen places by name. */
  targets: () => { name: string; x: number; y: number }[];
  /** Skips to having caught the one that's here (tests and pictures). */
  win: () => void;
}

export type MakeTrick = (world: TrickWorld) => TrickPlay;

export interface TrickMode extends Mode {
  targets: TrickPlay["targets"];
  win: () => void;
}

const CATCH_SECONDS = 1.15;

export function trickMode(options: TrickOptions, make: MakeTrick) {
  return (stage: Stage): TrickMode => {
    const { events, isReduced } = options;
    const trick = TRICKS[options.trick];
    const habitat = buildHabitat(trick.scene, stage.quality);
    const scene = new THREE.Scene();
    scene.background = habitat.background;
    scene.fog = fogOf(trick.scene);
    scene.environment = skyEnvironment(stage.renderer, habitat.look);
    scene.environmentIntensity = trick.scene === "night" ? 0.7 : 0.6;
    scene.add(habitat.group);
    const sparkles = createSparkles();
    scene.add(sparkles.points);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);

    const actors: Actor[] = [];
    const later: { at: number; run: () => void }[] = [];
    let clock = 0;
    let width = 1;
    let height = 1;
    let times = options.times;
    let last: BugId | null = null;
    let view: View = { from: [0, 4.4, 10], at: [0, 1, -0.6], half: 3.2 };
    let caught: { actor: Actor; part: number; from: THREE.Vector3 } | null =
      null;

    const aim = () => {
      const from = new THREE.Vector3(...view.from);
      const at = new THREE.Vector3(...view.at);
      const back = from.clone().sub(at);
      const need =
        view.half / (Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
      if (need > back.length()) back.setLength(need);
      camera.position.copy(at).add(back);
      camera.lookAt(at);
      camera.updateMatrixWorld();
    };

    const ray = new THREE.Raycaster();
    const pointAt = (p: PointerInfo, plane: THREE.Plane) => {
      ray.setFromCamera(
        new THREE.Vector2((p.x / width) * 2 - 1, 1 - (p.y / height) * 2),
        camera
      );
      return ray.ray.intersectPlane(plane, new THREE.Vector3());
    };

    const removeBug = (actor: Actor) => {
      const i = actors.indexOf(actor);
      if (i < 0) return;
      actors.splice(i, 1);
      scene.remove(actor.holder);
      actor.model.dispose();
    };

    const world: TrickWorld = {
      scene,
      camera,
      habitat,
      sparkles,
      isReduced,
      hard: () => Math.min(1, times / 8),
      size: () => ({ width, height }),
      setView(next) {
        view = next;
        aim();
      },
      starsOf: options.starsOf,
      nextBug() {
        const others = trick.bugs.filter((id) => id !== last);
        const from = others.length ? others : trick.bugs;
        // Mostly whoever is known least; now and then anybody.
        const least = Math.min(...from.map(options.starsOf));
        const news = from.filter((id) => options.starsOf(id) === least);
        const pool = Math.random() < 0.8 ? news : from;
        last = pool[Math.floor(Math.random() * pool.length)];
        return last;
      },
      addBug(id, scale = DRAWN[id]) {
        const model = buildBug(id);
        const holder = new THREE.Group();
        holder.add(model.root);
        model.root.scale.setScalar(scale);
        scene.add(holder);
        const actor: Actor = {
          id,
          model,
          holder,
          scale,
          motion: { walk: 0, fly: 0, shy: 0 },
          want: { walk: 0, fly: 0, shy: 0 },
          isCaught: false,
        };
        actors.push(actor);
        return actor;
      },
      removeBug,
      catchBug(actor) {
        if (actor.isCaught || caught) return;
        actor.isCaught = true;
        actor.want.walk = 0;
        caught = { actor, part: 0, from: actor.holder.position.clone() };
        events.onSound("swoop");
        sparkles.burst(actor.holder.position.clone(), 30, 1.8);
      },
      after(seconds, run) {
        later.push({ at: clock + seconds, run });
      },
      onScreen(at) {
        const v = at.clone().project(camera);
        return { x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height };
      },
      onGround: (p, y = 0) =>
        pointAt(p, new THREE.Plane(new THREE.Vector3(0, 1, 0), -y)),
      onWall: (p, z = 0) =>
        pointAt(p, new THREE.Plane(new THREE.Vector3(0, 0, 1), -z)),
      say: events.onSay,
      sound: events.onSound,
    };

    const play = make(world);

    const rise = (dt: number) => {
      if (!caught) return;
      const { actor, from } = caught;
      caught.part += dt / CATCH_SECONDS;
      const k = THREE.MathUtils.smoothstep(Math.min(1, caught.part), 0.1, 1);
      const ahead = camera.getWorldDirection(new THREE.Vector3());
      const goal = camera.position.clone().addScaledVector(ahead, 4.4);
      goal.y -= 0.35 * actor.scale;
      actor.holder.position.lerpVectors(from, goal, k * 0.85);
      actor.holder.quaternion.slerp(
        new THREE.Quaternion(),
        Math.min(1, dt * 5)
      );
      if (caught.part < 1) return;
      const { id } = actor;
      caught = null;
      times += 1;
      removeBug(actor);
      later.push({ at: clock + 0.35, run: play.next });
      events.onCatch(id);
    };

    return {
      scene,
      camera,
      exposure: habitat.exposure,
      update(dt, t) {
        clock += dt;
        for (let i = later.length - 1; i >= 0; i -= 1) {
          if (later[i].at > clock) continue;
          const [job] = later.splice(i, 1);
          job.run();
        }
        habitat.update(t, dt);
        sparkles.update(dt);
        play.update(dt, t);
        rise(dt);
        const k = Math.min(1, dt * 6);
        for (const { model, motion, want } of actors) {
          motion.walk += (want.walk - motion.walk) * k;
          motion.fly += (want.fly - motion.fly) * k;
          motion.shy += (want.shy - motion.shy) * k;
          pose(model, t, motion);
        }
        play.late?.(dt, t);
      },
      resize(w, h) {
        width = w;
        height = h;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        play.resize?.();
        aim();
      },
      down: (p) => {
        if (!caught) play.down?.(p);
      },
      move: (p) => play.move?.(p),
      up: (p) => play.up?.(p),
      targets: play.targets,
      win: play.win,
      dispose() {
        for (const actor of actors) actor.model.dispose();
        habitat.dispose();
        scene.environment?.dispose();
        // What the trick put here itself.
        for (const child of [...scene.children])
          if (child !== habitat.group) disposeTree(child);
      },
    };
  };
}

/** True where a bug can fly, for going home its own way. */
export const canFly = (actor: Actor) =>
  actor.model.wings.length > 0 && BUGS[actor.id].legs > 0;

/**
 * A view that shows a box `w` by `h` around `at`, seen from the way `toward`
 * points, in the part of the screen the caption and the tray leave free.
 */
export function frameOf(
  world: TrickWorld,
  box: { at: Vec; w: number; h: number; toward: Vec }
): View {
  const { width, height } = world.size();
  const { top, bottom } = freeOf(world);
  const unit = Math.max(
    box.w / (width - 16),
    box.h / Math.max(90, height - top - bottom)
  );
  const out = new THREE.Vector3(...box.toward).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(out).normalize();
  const up = out.clone().cross(right);
  const at = new THREE.Vector3(...box.at).addScaledVector(
    up,
    ((top - bottom) / 2) * unit
  );
  return {
    from: at.clone().add(out).toArray(),
    at: at.toArray(),
    half: (unit * width) / 2,
  };
}

/** How much of the top and the bottom the caption and the tray take. */
export function freeOf(world: TrickWorld) {
  const { width, height } = world.size();
  return {
    top: width < 768 ? (height < 500 ? 110 : 150) : 100,
    bottom: height < 500 ? 56 : 84,
  };
}
