/**
 * Raising a baby bug: an egg on a leaf, five leaves to eat, then what each
 * one really does. A monarch hangs in a jade chrysalis, a luna moth spins a
 * cocoon where it sits, and a stick insect only ever gets bigger. The player
 * taps; nothing can go wrong.
 */
import * as THREE from "three";
import {
  DAYS,
  LEAVES,
  type BabyId,
  type RaiseStep,
} from "@/lib/bug-safari/babies";
import { bark, broadLeaf, fogOf, lookOf, viewOf } from "./habitats";
import {
  ball,
  disposeTree,
  limb,
  matte,
  pose,
  type BugModel,
  type Motion,
  type Vec,
} from "./kit";
import { skyEnvironment } from "./light";
import {
  caterpillar,
  chrysalis,
  cocoon,
  lunaCaterpillar,
  lunamoth,
  monarch,
} from "./models/fliers";
import { stickinsect } from "./models/walkers";
import { createSparkles } from "./sparkle";
import type { Mode, Stage } from "./stage";

interface Setup {
  egg: { r: Vec; color: string; roughness: number };
  /** What hatches. */
  grub: () => BugModel;
  /** What it sleeps in, and what comes out; none for a stick insect. */
  sleep?: { model: () => BugModel; at: Vec; scale: number };
  adult?: () => BugModel;
  /** Seconds from coming out to being ready to go. */
  readyAt: number;
}

const SETUPS: Readonly<Record<BabyId, Setup>> = {
  monarch: {
    egg: { r: [0.07, 0.095, 0.07], color: "#fdf6d8", roughness: 0.35 },
    grub: () => caterpillar(),
    sleep: { model: chrysalis, at: [0.7, 2.24, 0.06], scale: 1.7 },
    adult: monarch,
    readyAt: 5,
  },
  luna: {
    egg: { r: [0.1, 0.08, 0.085], color: "#a9866a", roughness: 0.6 },
    grub: lunaCaterpillar,
    sleep: { model: cocoon, at: [0.35, -0.76, 0.1], scale: 1.75 },
    adult: lunamoth,
    readyAt: 5,
  },
  stick: {
    egg: { r: [0.075, 0.105, 0.065], color: "#6b4a30", roughness: 0.45 },
    grub: stickinsect,
    readyAt: 2,
  },
};

export interface RaiseEvents {
  onStep: (step: RaiseStep) => void;
  /** Leaves eaten, or days gone by. */
  onTick: (step: RaiseStep, count: number) => void;
}

export interface Raise extends Mode {
  step: () => RaiseStep;
  /** The one big button: hatch, feed, wait, wave goodbye. */
  act: () => void;
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function createRaise(options: {
  baby: BabyId;
  isReduced: boolean;
  events: RaiseEvents;
}) {
  return (stage: Stage): Raise => {
    const { events } = options;
    const kind = SETUPS[options.baby];
    const isMonarch = options.baby === "monarch";
    const isStick = options.baby === "stick";
    const look = lookOf("meadow");
    const scene = new THREE.Scene();
    scene.background = viewOf("meadow");
    scene.fog = fogOf("meadow");
    scene.environment = skyEnvironment(stage.renderer, look.look);
    scene.environmentIntensity = 0.65;
    const sun = new THREE.DirectionalLight(look.sun.color, 3.2);
    sun.position.set(3, 6, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, {
      left: -4,
      right: 4,
      top: 4,
      bottom: -4,
      near: 1,
      far: 16,
    });
    sun.shadow.normalBias = 0.02;
    sun.shadow.bias = -0.0005;
    const sky = new THREE.HemisphereLight(look.sky.color, look.sky.ground, 1);
    scene.add(sun, sky);

    // The milkweed: a stout stem, a branch over the top, and broad leaves.
    const plant = new THREE.Group();
    const green = matte("#6f9a4a", { roughness: 0.7 });
    plant.add(
      limb(
        [
          [-2.3, -2.6, -0.3],
          [-2.2, 0, -0.25],
          [-1.9, 2.0, -0.1],
        ],
        [0.13, 0.11, 0.08],
        green
      ),
      limb(
        [
          [-1.9, 2.0, -0.1],
          [-0.6, 2.35, 0],
          [1.0, 2.3, 0.05],
          [2.4, 2.05, 0],
        ],
        [0.08, 0.07, 0.055, 0.03],
        bark(4, "#7d9a55", "#4f6a35")
      )
    );
    const mainLeaf = broadLeaf(5.4, 1.9, "#8cc05a", "#5a9440");
    mainLeaf.rotation.set(0, Math.PI / 2, 0);
    mainLeaf.position.set(0.3, -0.95, 0);
    plant.add(mainLeaf);
    for (const [x, y, z, turn, s] of [
      [-2.6, 1.3, -1, 2.2, 0.8],
      [-3, 0.2, -0.6, -2.4, 0.8],
      [-1.4, 2.5, -0.8, 0.8, 0.6],
    ]) {
      const leaf = broadLeaf(2.4, 1.1, "#86b955", "#568d3c");
      leaf.position.set(x, y, z);
      leaf.rotation.set(0.3, turn, 0.2);
      leaf.scale.setScalar(s);
      plant.add(leaf);
    }
    scene.add(plant);

    const egg = ball(
      kind.egg.r,
      [0.3, -0.62, 0.15],
      matte(kind.egg.color, { roughness: kind.egg.roughness })
    );
    if (isStick) {
      // The little lid it climbs out of: an egg that looks like a seed.
      const lid = ball(0.42, [0, 0.95, 0], matte("#e8d3a0"), true);
      egg.add(lid);
    }
    scene.add(egg);

    const baby = kind.grub();
    const babyHolder = new THREE.Group();
    babyHolder.add(baby.root);
    babyHolder.visible = false;
    scene.add(babyHolder);

    const food = Array.from({ length: LEAVES }, (_, i) => {
      const leaf = broadLeaf(0.85, 0.5, "#a3d464", "#6fae45");
      leaf.position.set(
        1.95 - i * 0.02 + (i % 2) * 0.12,
        -0.55 + i * 0.09,
        0.25
      );
      leaf.rotation.set(0, Math.PI / 2 + (i - 2) * 0.22, 0);
      leaf.visible = false;
      scene.add(leaf);
      return leaf;
    });

    const sleepAt = V(...(kind.sleep?.at ?? [0, 0, 0]));
    const jade = kind.sleep?.model() ?? null;
    const jadeHolder = new THREE.Group();
    jadeHolder.position.copy(sleepAt);
    if (!isMonarch) jadeHolder.rotation.y = Math.PI / 2;
    if (jade) jadeHolder.add(jade.root);
    jadeHolder.visible = false;
    scene.add(jadeHolder);
    /** The chrysalis turns clear at the end; silk doesn't. */
    const jadeMat =
      jade && isMonarch
        ? ((jade.root.children[0] as THREE.Mesh)
            .material as THREE.MeshPhysicalMaterial)
        : null;

    const adult = kind.adult?.() ?? null;
    const adultHolder = new THREE.Group();
    if (adult) adultHolder.add(adult.root);
    adultHolder.visible = false;
    scene.add(adultHolder);

    const sparkles = createSparkles();
    scene.add(sparkles.points);
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
    const focus = V(0.3, -0.55, 0);
    const focusGoal = focus.clone();
    let near = 2.6;
    let nearGoal = 2.6;
    let fit = 1;

    let step: RaiseStep = "egg";
    let count = 0;
    let since = 0;
    let grown = 0.32;
    let growTo = 0.32;
    let munch = 0;
    let night = 0;
    let dusk = 0;
    const motion: Motion = { walk: 0, fly: 0, shy: 0 };
    const adultMotion: Motion = { walk: 0, fly: 0, shy: 0 };

    const go = (next: RaiseStep) => {
      step = next;
      since = 0;
      count = 0;
      if (next === "eat") {
        egg.visible = false;
        babyHolder.visible = true;
        food.forEach((leaf) => (leaf.visible = true));
        focusGoal.set(0.6, -0.35, 0);
        nearGoal = 5.4;
      }
      if (next === "hang") {
        focusGoal.set(0.5, isMonarch ? 1.2 : -0.4, 0);
        nearGoal = isMonarch ? 6 : 5;
      }
      if (next === "wait") {
        if (isMonarch) focusGoal.set(0.7, 1.75, 0);
        else focusGoal.set(0.4, -0.35, 0);
        nearGoal = 4.2;
      }
      if (next === "open") {
        if (isStick) {
          focusGoal.set(0.5, -0.3, 0);
          nearGoal = 5.4;
          sparkles.burst(V(0.5, 0, 0.3), 50, 1.4);
        } else {
          focusGoal.set(0.7, isMonarch ? 1.35 : 0.75, 0);
          nearGoal = isMonarch ? 5.6 : 6.6;
          adultHolder.visible = true;
          sparkles.burst(sleepAt.clone().add(V(0, -0.4, 0.3)), 50, 1.4);
        }
      }
      if (next === "fly" && !isStick) nearGoal = 7.4;
      events.onStep(next);
    };

    const act = () => {
      if (step === "egg") {
        sparkles.burst(egg.position, 26, 0.7);
        go("eat");
      } else if (step === "eat" && count < LEAVES && munch <= 0) {
        munch = 1.25;
      } else if (step === "wait" && count < DAYS && night <= 0) {
        night = 1.4;
      } else if (step === "open" && since > kind.readyAt) {
        go("fly");
      }
    };

    return {
      scene,
      camera,
      exposure: look.exposure,
      step: () => step,
      act,
      down: act,
      resize(w, h) {
        camera.aspect = w / h;
        fit = Math.max(1, 1.15 / camera.aspect);
        camera.updateProjectionMatrix();
      },
      update(dt, t) {
        since += dt;
        const k = 1 - Math.exp(-dt * 2.6);
        focus.lerp(focusGoal, k);
        near += (nearGoal - near) * k;
        camera.position.set(
          focus.x + Math.sin(t * 0.25) * 0.18,
          focus.y + near * 0.2,
          near * fit
        );
        camera.lookAt(focus);
        plant.rotation.z = Math.sin(t * 0.9) * 0.008;
        sparkles.update(dt);

        if (step === "egg") {
          egg.rotation.z =
            Math.sin(t * 9) * 0.12 * Math.max(0, Math.sin(t * 1.3));
        }

        if (step === "eat") {
          grown += (growTo - grown) * (1 - Math.exp(-dt * 3));
          const reachX = 1.55 - grown * 1.1;
          const x =
            babyHolder.position.x +
            (reachX - babyHolder.position.x) * (1 - Math.exp(-dt * 1.4));
          babyHolder.position.set(x, -0.74, 0.1);
          babyHolder.rotation.set(0, Math.PI / 2, 0);
          babyHolder.scale.setScalar(grown * 2.1);
          motion.walk +=
            ((Math.abs(reachX - x) > 0.06 ? 1 : 0.1) - motion.walk) * dt * 5;
          motion.shy = munch > 0 ? 1 : 0;
          if (munch > 0) {
            munch -= dt;
            const leaf = food[LEAVES - 1 - count];
            if (leaf) leaf.scale.setScalar(Math.max(0.01, munch / 1.25));
            if (munch <= 0) {
              if (leaf) leaf.visible = false;
              count += 1;
              growTo = 0.32 + count * 0.135;
              sparkles.burst(
                babyHolder.position.clone().add(V(0.5, 0.4, 0.2)),
                12,
                0.8
              );
              events.onTick("eat", count);
              if (count >= LEAVES) go(isStick ? "open" : "hang");
            }
          }
        }

        if (step === "hang" && !isMonarch) {
          // It stays where it is, and the silk grows round it.
          grown += (growTo - grown) * (1 - Math.exp(-dt * 3));
          motion.walk = 0.5;
          const u = THREE.MathUtils.smoothstep(since, 0.6, 4.2);
          babyHolder.position.lerp(V(0.35, -0.74, 0.1), k);
          babyHolder.rotation.y = Math.PI / 2 + Math.sin(t * 2.4) * 0.12;
          babyHolder.scale.setScalar(grown * 2.1 * (1 - u * 0.75));
          babyHolder.visible = u < 0.96;
          jadeHolder.visible = u > 0.03;
          jadeHolder.scale.setScalar(
            Math.max(0.01, u) * (kind.sleep?.scale ?? 1)
          );
          if (u > 0.03 && u < 0.9) sparkles.burst(V(0.4, -0.3, 0.2), 1, 0.7);
          if (since > 5) go("wait");
        }

        if (step === "hang" && isMonarch) {
          grown += (growTo - grown) * (1 - Math.exp(-dt * 3));
          // Up to the branch, turn over, and curl like the letter J.
          const u = THREE.MathUtils.smoothstep(since, 0.2, 2.4);
          babyHolder.position.lerpVectors(
            V(0.5, -0.74, 0.1),
            V(0.7, 1.35, 0.06),
            u
          );
          babyHolder.rotation.set(
            u * Math.PI * 0.5,
            Math.PI / 2 - u * 0.9,
            0,
            "YXZ"
          );
          motion.walk = u < 1 ? 1 : 0.15;
          const change = THREE.MathUtils.smoothstep(since, 3.4, 4.8);
          babyHolder.scale.setScalar(grown * 2.1 * (1 - change));
          babyHolder.visible = change < 1;
          jadeHolder.visible = change > 0.02;
          jadeHolder.scale.setScalar(Math.max(0.01, change) * 1.7);
          if (change > 0.02 && change < 0.6)
            sparkles.burst(V(0.7, 1.7, 0.2), 1, 0.7);
          if (since > 5.4) go("wait");
        }

        if (step === "wait") {
          // The last nights, somebody is moving in there.
          const stir = isMonarch ? 0.03 : 0.015 + Math.max(0, count - 3) * 0.03;
          jadeHolder.rotation.z = Math.sin(t * (isMonarch ? 1.6 : 5)) * stir;
          if (night > 0) {
            night -= dt;
            if (night <= 0) {
              count += 1;
              events.onTick("wait", count);
              if (count >= DAYS) go("open");
            }
          }
          // The last days: the green clears and the orange shows through.
          const clear = Math.max(0, count - 2) / 3;
          jadeMat?.color.setRGB(1, 1 - clear * 0.62, 1 - clear * 0.85);
        }
        // A luna moth comes out in the evening, and flies at night.
        const isEvening =
          options.baby === "luna" &&
          (step === "open" || step === "fly" || step === "done");
        dusk += ((isEvening ? 0.62 : 0) - dusk) * (1 - Math.exp(-dt * 1.2));
        const dark = Math.max(
          dusk,
          night > 0 ? Math.sin((1 - night / 1.4) * Math.PI) : 0
        );
        sun.intensity = 3.2 * (1 - dark * 0.93);
        sky.intensity = 1 - dark * 0.6;
        scene.environmentIntensity = 0.65 * (1 - dark * 0.85);
        scene.backgroundIntensity = 1 - dark * 0.86;

        if (isStick && (step === "open" || step === "fly" || step === "done")) {
          grown += (growTo - grown) * (1 - Math.exp(-dt * 3));
          babyHolder.scale.setScalar(grown * 2.1);
          motion.shy = 0;
          motion.walk += ((step === "fly" ? 1 : 0) - motion.walk) * dt * 5;
          if (
            step === "open" &&
            since > kind.readyAt &&
            since - dt <= kind.readyAt
          )
            events.onTick("open", 1);
          if (step === "fly") {
            // Off along the leaf, swaying as it goes.
            babyHolder.position.x += dt * 0.75;
            if (since > 5) go("done");
          }
          babyHolder.visible = step !== "done";
        }

        if (adult && (step === "open" || step === "fly" || step === "done")) {
          const out =
            step === "open" ? THREE.MathUtils.smoothstep(since, 0, 2.2) : 1;
          const spread =
            step === "open" ? THREE.MathUtils.smoothstep(since, 1.6, 5.4) : 1;
          if (jadeMat) {
            jadeMat.transparent = true;
            jadeMat.opacity = 1 - out * 0.55;
            jadeMat.color.set("#e9f2e4");
          }
          for (const wing of adult.wings) {
            // Small and crumpled at first, then wide.
            wing.pivot.scale.set(0.3 + 0.7 * spread, 1, 0.4 + 0.6 * spread);
            wing.rest = 1.35 - spread * 0.95;
          }
          if (step === "open") {
            // Out of its chrysalis and down, or out of its cocoon and up.
            const start = isMonarch ? 1.7 : -0.5;
            adultHolder.position.set(
              0.7,
              start + (0.75 - start) * out,
              0.2 + out * 0.2
            );
            adultHolder.rotation.set(-Math.PI / 2 + 0.35, Math.PI, 0, "YXZ");
            adultHolder.scale.setScalar(0.5 + out * 1.1);
            if (since > kind.readyAt && since - dt <= kind.readyAt)
              events.onTick("open", 1);
          } else {
            const u = since;
            adultMotion.fly += (1 - adultMotion.fly) * Math.min(1, dt * 4);
            adultHolder.position.set(
              0.7 + Math.sin(u * 1.5) * 1.5,
              0.75 +
                Math.sin(u * 2.2) * 0.3 +
                u * 0.12 +
                Math.max(0, u - 3.4) ** 2 * 0.9,
              0.4 + u * 0.1
            );
            adultHolder.rotation.set(
              -Math.PI / 2 + 0.35 + Math.min(1, u) * 0.75,
              Math.PI + Math.sin(u * 1.5) * 0.9,
              0,
              "YXZ"
            );
            if (
              step === "fly" &&
              Math.floor(u * 6) !== Math.floor((u - dt) * 6)
            ) {
              sparkles.burst(adultHolder.position, 2, 0.4);
            }
            if (step === "fly" && u > 5.6) go("done");
            adultHolder.visible = step === "fly";
          }
          pose(adult, t, adultMotion);
        }
        if (babyHolder.visible) pose(baby, t, motion);
      },
      dispose() {
        disposeTree(plant);
        food.forEach((leaf) => disposeTree(leaf));
        disposeTree(egg);
        baby.dispose();
        jade?.dispose();
        adult?.dispose();
        (scene.background as THREE.Texture).dispose();
        scene.environment?.dispose();
        sparkles.points.geometry.dispose();
        (sparkles.points.material as THREE.PointsMaterial).map?.dispose();
        (sparkles.points.material as THREE.Material).dispose();
      },
    };
  };
}
