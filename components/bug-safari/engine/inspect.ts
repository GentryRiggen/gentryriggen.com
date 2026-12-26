/**
 * One bug, close up on a mossy stone: spin it, zoom in, tap its parts, count
 * its legs, watch it move, and let it go.
 */
import * as THREE from "three";
import { BUGS, type BugId } from "@/lib/bug-safari/bugs";
import type { HatId } from "@/lib/bug-safari/hats";
import { createHat, disposeHat, headOf, type Hat } from "./hats";
import { fogOf, lookOf, rock, viewOf } from "./habitats";
import { pose, rng, type Motion } from "./kit";
import { skyEnvironment } from "./light";
import { buildBug } from "./models";
import { createSparkles } from "./sparkle";
import type { Mode, PointerInfo, Stage } from "./stage";

export interface SpotOnScreen {
  x: number;
  y: number;
  isVisible: boolean;
}

export interface InspectEvents {
  /** Every frame: where each of the bug's spots is. */
  onSpots: (spots: SpotOnScreen[]) => void;
  /** While counting legs: how many so far, and where that leg is. */
  onCount: (count: number, x: number, y: number) => void;
  onCounted: () => void;
  onPoke: () => void;
  onGone: () => void;
}

export interface Inspect extends Mode {
  /** Turns the bug so a spot faces us, close; null goes back. */
  focus: (spot: number | null) => void;
  countLegs: () => void;
  stopCounting: () => void;
  /** Walks or flaps on the spot for a while. */
  show: () => void;
  release: () => void;
  zoomBy: (k: number) => void;
  legCount: () => number;
  /** Puts a hat on it, or takes it off. */
  wear: (hat: HatId | null) => void;
}

const COUNT_SECONDS = 0.62;

export function createInspect(options: {
  bug: BugId;
  isRare?: boolean;
  isReduced: boolean;
  events: InspectEvents;
}) {
  return (stage: Stage): Inspect => {
    const { events, isReduced } = options;
    const info = BUGS[options.bug];
    const place = lookOf(info.place);
    const scene = new THREE.Scene();
    scene.background = viewOf(info.place);
    scene.backgroundBlurriness = 0;
    scene.fog = fogOf(info.place);
    scene.environment = skyEnvironment(stage.renderer, place.look);
    const isNight = info.place === "night";
    scene.environmentIntensity = isNight ? 0.9 : 0.7;
    const sun = new THREE.DirectionalLight(
      isNight ? "#e6eeff" : place.sun.color,
      isNight ? 3 : 3.2
    );
    sun.position.set(2.6, 5, 3.4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, {
      left: -2.4,
      right: 2.4,
      top: 2.4,
      bottom: -2.4,
      near: 1,
      far: 12,
    });
    sun.shadow.normalBias = 0.02;
    sun.shadow.bias = -0.0005;
    const rim = new THREE.DirectionalLight("#ffffff", 1.1);
    rim.position.set(-3, 2.5, -3);
    scene.add(
      sun,
      rim,
      new THREE.HemisphereLight(
        place.sky.color,
        place.sky.ground,
        isNight ? 1.6 : 1
      )
    );

    // The stand: a mossy stone with a little grass.
    const stand = new THREE.Group();
    const isBeach = info.place === "beach";
    const stone = rock(
      [1.75, 0.55, 1.45],
      isBeach ? "#e0c795" : "#8f8a7c",
      3.3,
      !isBeach
    );
    stone.position.y = -0.56;
    stand.add(stone);
    const blade = new THREE.ConeGeometry(0.018, 0.3, 4);
    blade.translate(0, 0.15, 0);
    const tufts = new THREE.InstancedMesh(
      blade,
      new THREE.MeshStandardMaterial({
        color: isNight ? "#4c9a7c" : isBeach ? "#b9b868" : "#7fb53c",
        roughness: 0.9,
      }),
      150
    );
    const rand = rng(14);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    for (let i = 0; i < 150; i += 1) {
      const a = Math.floor(rand() * 9) * 0.7 + rand() * 0.35;
      const r = 1.22 + rand() * 0.3;
      e.set((rand() - 0.5) * 0.7, rand() * 6, (rand() - 0.5) * 0.7);
      m.compose(
        new THREE.Vector3(
          Math.cos(a) * r,
          -0.22 - (r - 1.2) * 0.5,
          Math.sin(a) * r * 0.83
        ),
        q.setFromEuler(e),
        new THREE.Vector3(1, 0.5 + rand(), 1)
      );
      tufts.setMatrixAt(i, m);
    }
    tufts.castShadow = true;
    stand.add(tufts);
    scene.add(stand);

    const bug = buildBug(options.bug, options.isRare);
    const holder = new THREE.Group();
    holder.add(bug.root);
    pose(bug, 0.4, { walk: 0, fly: 0, shy: 0 });
    const box = new THREE.Box3().setFromObject(bug.root);
    const size = box.getSize(new THREE.Vector3());
    const scale = 1.95 / Math.max(size.x * 0.82, size.y, size.z);
    bug.root.scale.setScalar(scale);
    holder.position.y = -0.045;
    const middle = box.getCenter(new THREE.Vector3()).multiplyScalar(scale);
    middle.y += holder.position.y;
    scene.add(holder);
    const sparkles = createSparkles();
    scene.add(sparkles.points);
    let hat: Hat | null = null;
    let hatDrop = 0;
    const takeOff = () => {
      if (!hat) return;
      hat.node.removeFromParent();
      disposeHat(hat);
      hat = null;
    };

    const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 40);
    const home = { yaw: 0.65, pitch: 0.42, zoom: 1 };
    const view = { ...home };
    const goal = { ...home };
    const target = middle.clone();
    const targetGoal = middle.clone();
    let spin = 0;
    let fit = 5;
    let width = 1;
    let height = 1;
    let idle = 0;

    const motion: Motion = { walk: 0, fly: 0, shy: 0 };
    let showing = 0;
    let shy = 0;
    let isLeaving = false;
    let leaving = 0;
    let counting = -1;
    let counted = 0;
    let isFocused = false;

    const glow = new THREE.MeshStandardMaterial({
      color: "#ffe14a",
      emissive: "#ffb400",
      emissiveIntensity: 0.9,
      roughness: 0.4,
    });
    const counts = bug.counted ?? bug.legs.map((leg) => leg.mesh);
    const legMaterials = counts.map((mesh) => mesh.material);
    const litLegs = (upTo: number) => {
      counts.forEach((mesh, i) => {
        mesh.material = i < upTo ? glow : legMaterials[i];
      });
    };
    const stopCounting = () => {
      if (counting < 0) return;
      counting = -1;
      litLegs(0);
    };

    const anchors = info.spots.map((spot) =>
      (bug.anchors[spot.at] ?? new THREE.Vector3(0, 0.3, 0))
        .clone()
        .multiplyScalar(scale)
    );

    const fingers = new Map<number, { x: number; y: number }>();
    let moved = 0;
    let pinch = 0;

    const toScreen = (v: THREE.Vector3) => {
      const p = v.clone().project(camera);
      return { x: ((p.x + 1) / 2) * width, y: ((1 - p.y) / 2) * height };
    };

    const canFly = bug.wings.length > 0;
    const place3 = new THREE.Vector3();
    const toCamera = new THREE.Vector3();

    return {
      scene,
      camera,
      exposure: place.exposure,
      resize(w, h) {
        width = w;
        height = h;
        camera.aspect = w / h;
        // Leave room for the words: beside the bug when wide, under when tall.
        const isWide = w > h * 1.1;
        if (isWide) camera.setViewOffset(w * 1.36, h, w * 0.36, 0, w, h);
        else camera.setViewOffset(w, h * 1.5, 0, h * 0.42, w, h);
        camera.aspect = isWide ? (w * 1.36) / h : w / (h * 1.5);
        camera.fov = isWide ? 30 : 44;
        const usable = isWide ? (w * 0.62) / h : w / (h * 0.52);
        fit = (isWide ? 5.2 : 4.9) * Math.max(1, 1.02 / usable);
        camera.updateProjectionMatrix();
      },
      update(dt, t) {
        idle += dt;
        if (fingers.size === 0 && !isFocused) {
          goal.yaw += spin * dt;
          spin *= Math.exp(-dt * 2.6);
          if (idle > 3.5 && !isReduced && counting < 0) goal.yaw += dt * 0.22;
        }
        const k = 1 - Math.exp(-dt * 7);
        view.yaw += (goal.yaw - view.yaw) * k;
        view.pitch += (goal.pitch - view.pitch) * k;
        view.zoom += (goal.zoom - view.zoom) * k;
        target.lerp(targetGoal, k);
        const d = fit / view.zoom;
        camera.position.set(
          target.x + Math.sin(view.yaw) * Math.cos(view.pitch) * d,
          target.y + Math.sin(view.pitch) * d,
          target.z + Math.cos(view.yaw) * Math.cos(view.pitch) * d
        );
        camera.lookAt(target);
        camera.updateMatrixWorld();

        showing = Math.max(0, showing - dt);
        shy = Math.max(0, shy - dt);
        const isMoving = showing > 0;
        const want = {
          walk: isMoving && (!canFly || info.way !== "fly") ? 1 : 0,
          fly:
            isLeaving && canFly
              ? 1
              : isMoving && canFly && info.way === "fly"
                ? 1
                : 0,
          shy: shy > 0 ? 1 : 0,
        };
        if (isLeaving && !canFly) want.walk = 1;
        const s = Math.min(1, dt * 6);
        motion.walk += (want.walk - motion.walk) * s;
        motion.fly += (want.fly - motion.fly) * s;
        motion.shy += (want.shy - motion.shy) * s;
        pose(bug, t, motion);
        const lift =
          motion.fly * 0.22 +
          (isMoving ? Math.abs(Math.sin(t * 3)) * 0.05 * motion.fly : 0);
        // A bug poked gives a small hop (or, the pill bug, rolls up).
        const hop =
          options.bug === "pillbug"
            ? 0
            : Math.max(0, Math.sin((1.4 - shy) * 7)) * (shy > 0.95 ? 0.16 : 0);
        holder.position.y = -0.045 + lift + hop;

        if (isLeaving) {
          leaving += dt;
          if (canFly) {
            const u = Math.max(0, leaving - 0.5);
            holder.position.set(
              Math.sin(u * 2.2) * 0.7 * u,
              -0.045 + lift + u * u * 1.25,
              -u * 1.3
            );
            holder.rotation.set(
              -0.3 * Math.min(1, u),
              Math.sin(u * 2) * 0.7,
              0
            );
          } else {
            const u = Math.min(1, leaving / 2.1);
            holder.position.z = u * 1.7;
            holder.position.y = -0.045 - Math.max(0, u - 0.55) ** 2 * 5;
          }
          if (leaving > 2.5) {
            isLeaving = false;
            holder.visible = false;
            events.onGone();
          }
        }

        if (counting >= 0) {
          counting += dt;
          const n = Math.min(
            counts.length,
            Math.floor(counting / COUNT_SECONDS)
          );
          if (n > counted) {
            counted = n;
            litLegs(n);
            const mesh = counts[n - 1];
            mesh.geometry.computeBoundingSphere();
            place3.copy(mesh.geometry.boundingSphere?.center ?? place3);
            mesh.localToWorld(place3);
            const p = toScreen(place3);
            events.onCount(n, p.x, p.y);
          }
          if (counting > (counts.length + 2.2) * COUNT_SECONDS) {
            stopCounting();
            events.onCounted();
          }
        }

        toCamera.copy(camera.position).sub(target).normalize();
        events.onSpots(
          anchors.map((anchor) => {
            place3
              .copy(anchor)
              .applyEuler(holder.rotation)
              .add(holder.position);
            const p = toScreen(place3);
            const out = anchor.clone().sub(middle).normalize();
            return {
              ...p,
              isVisible:
                !isLeaving && leaving === 0 && out.dot(toCamera) > -0.35,
            };
          })
        );
        sparkles.update(dt);
        if (hat) {
          hatDrop = Math.max(0, hatDrop - dt * 3.2);
          hat.node.position.y = hat.node.userData.y + hatDrop * hatDrop * 1.6;
          hat.tick?.(t);
        }
      },
      wear(id) {
        takeOff();
        if (!id) return;
        // Measured standing still, whatever it is up to.
        pose(bug, 0.4, { walk: 0, fly: 0, shy: 0 });
        const { at, width: wide } = headOf(bug, options.bug);
        hat = createHat(id);
        hat.node.scale.setScalar(wide);
        hat.node.position.copy(at);
        hat.node.position.y -= 0.03;
        hat.node.userData.y = hat.node.position.y;
        hat.node.rotation.x = -0.08;
        bug.root.add(hat.node);
        hatDrop = 1;
        shy = 1.4;
        isFocused = false;
        goal.yaw = 0.45;
        goal.pitch = 0.2;
        goal.zoom = 0.92;
        targetGoal.copy(middle).setY(middle.y + 0.28);
        idle = -4;
        sparkles.burst(at.multiplyScalar(scale).add(holder.position), 16, 0.7);
      },
      focus(spot) {
        stopCounting();
        if (spot === null) {
          isFocused = false;
          goal.zoom = 1;
          goal.pitch = home.pitch;
          targetGoal.copy(middle);
          return;
        }
        isFocused = true;
        spin = 0;
        const at = anchors[spot];
        const out = at.clone().sub(middle);
        const wantYaw = Math.atan2(out.x, out.z + 0.12);
        // The short way round.
        const d = Math.atan2(
          Math.sin(wantYaw - goal.yaw),
          Math.cos(wantYaw - goal.yaw)
        );
        goal.yaw += d * 0.75;
        goal.pitch = THREE.MathUtils.clamp(
          Math.atan2(out.y + 0.1, Math.hypot(out.x, out.z)),
          0.12,
          0.85
        );
        goal.zoom = 1.75;
        targetGoal.copy(middle).lerp(at, 0.72);
        sparkles.burst(at, 10, 0.5);
      },
      countLegs() {
        isFocused = false;
        goal.zoom = 1;
        goal.pitch = 0.62;
        targetGoal.copy(middle);
        counted = 0;
        counting = 0;
        showing = 0;
        shy = 0;
        litLegs(0);
      },
      stopCounting,
      show() {
        stopCounting();
        showing = 4;
        idle = 0;
      },
      release() {
        stopCounting();
        isFocused = false;
        goal.zoom = 0.86;
        targetGoal.copy(middle).add(new THREE.Vector3(0, 0.35, 0));
        isLeaving = true;
        leaving = 0;
        sparkles.burst(middle, 40, 1.5);
      },
      legCount: () => counts.length,
      zoomBy(k) {
        goal.zoom = THREE.MathUtils.clamp(goal.zoom * k, 0.75, 3.2);
        idle = 0;
      },
      down(p: PointerInfo) {
        if (fingers.size === 0) moved = 0;
        fingers.set(p.id, { x: p.x, y: p.y });
        pinch = 0;
        spin = 0;
        idle = 0;
      },
      move(p) {
        const f = fingers.get(p.id);
        if (!f) return;
        const dx = p.x - f.x;
        const dy = p.y - f.y;
        f.x = p.x;
        f.y = p.y;
        idle = 0;
        moved += Math.hypot(dx, dy);
        if (fingers.size >= 2) {
          const [a, b] = [...fingers.values()];
          const gap = Math.hypot(a.x - b.x, a.y - b.y);
          if (pinch > 0)
            goal.zoom = THREE.MathUtils.clamp(
              (goal.zoom * gap) / pinch,
              0.75,
              3.2
            );
          pinch = gap;
          return;
        }
        if (moved < 6) return;
        goal.yaw -= dx * 0.0085;
        goal.pitch = THREE.MathUtils.clamp(
          goal.pitch + dy * 0.006,
          -0.08,
          1.35
        );
        spin = THREE.MathUtils.clamp(-dx * 0.35, -5, 5);
      },
      up(p) {
        if (!fingers.delete(p.id)) return;
        pinch = 0;
        if (moved < 8 && fingers.size === 0 && !isLeaving && counting < 0) {
          const s = toScreen(middle);
          if (
            Math.hypot(s.x - p.x, s.y - p.y) <
            Math.min(width, height) * 0.3
          ) {
            shy = 1.4;
            events.onPoke();
          }
        }
      },
      wheel(delta) {
        goal.zoom = THREE.MathUtils.clamp(
          goal.zoom * Math.exp(-delta * 0.0014),
          0.75,
          3.2
        );
      },
      dispose() {
        takeOff();
        litLegs(0);
        glow.dispose();
        bug.dispose();
        stone.geometry.dispose();
        (stone.material as THREE.Material).dispose();
        blade.dispose();
        (tufts.material as THREE.Material).dispose();
        tufts.dispose();
        (scene.background as THREE.Texture).dispose();
        scene.environment?.dispose();
        sparkles.points.geometry.dispose();
        (sparkles.points.material as THREE.PointsMaterial).map?.dispose();
        (sparkles.points.material as THREE.Material).dispose();
      },
    };
  };
}
