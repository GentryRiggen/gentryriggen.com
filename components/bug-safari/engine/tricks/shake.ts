/**
 * Shake the Tree: tap the branch and things tumble out of it: leaves, acorns,
 * now and then something silly, and somebody with legs. Catch them in the
 * upside-down umbrella.
 */
import * as THREE from "three";
import { bark, broadLeaf } from "../habitats";
import { ball, limb, matte, rng, type Vec } from "../kit";
import type { PointerInfo } from "../stage";
import { canFly, type Actor, type MakeTrick } from "./base";

const HALF = 3.3;
const RIM = 0.95;
const UMBRELLA_Y = 0.55;

const PANELS = ["#e8642c", "#f2b632", "#4c7d3a", "#4aa8e0", "#cf4257"];

/** Upside down, handle up, ready to catch. */
function umbrella(): THREE.Group {
  const group = new THREE.Group();
  const bowl: [number, number][] = [
    [0.02, 0],
    [0.35, 0.05],
    [0.65, 0.2],
    [0.86, 0.42],
    [RIM, 0.68],
  ];
  const points = bowl.map(([x, y]) => new THREE.Vector2(x, y));
  for (let i = 0; i < 10; i += 1) {
    const panel = new THREE.Mesh(
      new THREE.LatheGeometry(
        points,
        5,
        (i / 10) * Math.PI * 2,
        Math.PI / 5 + 0.01
      ),
      matte(PANELS[i % PANELS.length], {
        side: THREE.DoubleSide,
        roughness: 0.55,
      })
    );
    panel.castShadow = true;
    group.add(panel);
  }
  const metal = matte("#d9dee2", { metalness: 0.7, roughness: 0.3 });
  group.add(
    limb(
      [
        [0, -0.12, 0],
        [0, 1.25, 0],
      ],
      [0.03, 0.03],
      metal
    ),
    limb(
      [
        [0, 1.25, 0],
        [0, 1.6, 0],
        [0.12, 1.72, 0],
        [0.24, 1.6, 0],
        [0.24, 1.5, 0],
      ],
      [0.055, 0.055, 0.055, 0.055, 0.05],
      matte("#8a4b25", { roughness: 0.5 })
    )
  );
  return group;
}

function acorn(): THREE.Group {
  const group = new THREE.Group();
  group.add(
    ball([0.13, 0.18, 0.13], [0, 0, 0], matte("#c08a3e", { roughness: 0.35 })),
    ball([0.15, 0.09, 0.15], [0, 0.11, 0], matte("#7a5a34", { roughness: 1 })),
    ball(0.025, [0, 0.21, 0], matte("#5e4426"))
  );
  return group;
}

/** How did that get up there? */
export function sock(): THREE.Group {
  const group = new THREE.Group();
  const wool = matte("#cf4257", { roughness: 1 });
  const stripe = matte("#fff3d6", { roughness: 1 });
  const path: Vec[] = [
    [0, 0.55, 0],
    [0, 0.1, 0],
    [0.06, -0.12, 0],
    [0.4, -0.18, 0],
  ];
  group.add(limb(path, [0.15, 0.14, 0.16, 0.12], wool));
  for (const y of [0.5, 0.32, 0.14])
    group.add(ball([0.16, 0.045, 0.16], [0, y, 0], stripe));
  return group;
}

interface Falling {
  node: THREE.Object3D;
  kind: "leaf" | "acorn" | "sock" | "bug";
  actor: Actor | null;
  speed: number;
  sway: number;
  seed: number;
  x: number;
  spin: number;
  /** Landed: seconds since. */
  down: number | null;
}

export const shake: MakeTrick = (world) => {
  const { scene, sparkles } = world;
  world.setView({ from: [0, 3.1, 11], at: [0, 2.35, 0], half: HALF });

  // The branch, right across the top.
  const tree = new THREE.Group();
  const wood = bark(9, "#8d6e45", "#5a4024");
  const across: Vec[] = [
    [-7, 4.1, -0.5],
    [-3.6, 4.45, -0.2],
    [0, 4.3, 0],
    [3.4, 4.6, -0.1],
    [6.4, 5.2, -0.3],
  ];
  tree.add(limb(across, [0.5, 0.36, 0.28, 0.2, 0.12], wood));
  const leafA = broadLeaf(0.85, 0.55, "#8cc84a", "#4f9a34");
  const leafB = broadLeaf(0.75, 0.5, "#a9cf55", "#6da23c");
  const leaves: { node: THREE.Object3D; base: number; phase: number }[] = [];
  const rand = rng(12);
  for (let i = 0; i < 74; i += 1) {
    const leaf = (i % 2 ? leafA : leafB).clone();
    const x = -6.4 + (i / 73) * 12.8;
    leaf.position.set(
      x + rand() * 0.3,
      4.15 + rand() * 1.15 + Math.abs(x) * 0.05,
      0.1 + (rand() - 0.4) * 1.1
    );
    leaf.rotation.set(0.9 + rand() * 0.8, rand() * 6.3, rand() - 0.5);
    leaf.scale.setScalar(0.75 + rand() * 0.6);
    leaves.push({ node: leaf, base: leaf.rotation.x, phase: rand() * 6 });
    tree.add(leaf);
  }
  scene.add(tree);

  const brolly = umbrella();
  brolly.position.set(0, UMBRELLA_Y, 0);
  scene.add(brolly);

  const falling: Falling[] = [];
  let goalX = 0;
  let shaking = 0;
  let shakes = 0;
  let needed = 1;
  let isBugOut = false;
  let sockIn = 3;
  let isReady = true;

  const width = () => HALF - 0.75;

  const drop = (kind: Falling["kind"], x: number) => {
    const actor = kind === "bug" ? world.addBug(world.nextBug()) : null;
    const node =
      actor?.holder ??
      (kind === "acorn" ? acorn() : kind === "sock" ? sock() : leafB.clone());
    node.position.set(x, 4.3, 0);
    if (!actor) scene.add(node);
    const hard = world.hard();
    falling.push({
      node,
      kind,
      actor,
      speed:
        kind === "leaf" ? 0.9 : kind === "bug" ? 1.25 + hard * 0.9 : 2 + hard,
      sway: kind === "leaf" ? 0.7 : kind === "bug" ? 0.25 + hard * 0.6 : 0,
      seed: Math.random() * 6,
      x,
      spin: kind === "acorn" ? 3 : 1.1,
      down: null,
    });
    if (actor) isBugOut = true;
  };

  const somewhere = () => (Math.random() * 2 - 1) * width();

  const shakeIt = () => {
    if (!isReady) return;
    shaking = 1;
    world.sound("lift");
    shakes += 1;
    for (let i = 0; i < 3; i += 1)
      world.after(Math.random() * 0.4, () => drop("leaf", somewhere()));
    if (Math.random() < 0.35 + world.hard() * 0.5)
      world.after(0.3 + Math.random() * 0.5, () => drop("acorn", somewhere()));
    sockIn -= 1;
    if (sockIn === 0) {
      sockIn = 7 + Math.floor(Math.random() * 5);
      world.after(0.5, () => drop("sock", somewhere()));
    }
    if (shakes >= needed && !isBugOut) {
      isBugOut = true;
      world.after(0.45, () => drop("bug", somewhere()));
    }
  };

  const next = () => {
    isReady = true;
    isBugOut = false;
    shakes = 0;
    needed = 1 + Math.floor(Math.random() * (2 + world.hard()));
  };

  const land = (f: Falling) => {
    const { node, kind, actor } = f;
    const isIn =
      Math.abs(node.position.x - brolly.position.x) < RIM * 1.05 &&
      node.position.y > UMBRELLA_Y &&
      node.position.y < UMBRELLA_Y + 0.5;
    if (isIn && kind !== "leaf") {
      brolly.scale.set(1.1, 0.86, 1.1);
      if (actor) {
        isReady = false;
        world.catchBug(actor);
      } else if (kind === "sock") {
        world.sound("boing");
        world.say("A sock? How did THAT get up there?");
      } else {
        world.sound("grab");
        world.say("That's an acorn! Yummy for a squirrel. Shake again!");
      }
      return true;
    }
    if (node.position.y > 0.12) return false;
    f.down = 0;
    node.position.y = 0.12;
    if (actor) {
      world.sound("boing");
      world.say(
        canFly(actor)
          ? "It landed softly, and off it goes! Shake again."
          : "It landed softly on the grass. Back up it climbs! Shake again."
      );
      world.after(1.2, next);
    }
    return false;
  };

  return {
    next,
    update(dt, t) {
      shaking = Math.max(0, shaking - dt * 1.6);
      const wild = world.isReduced ? shaking * 0.3 : shaking;
      tree.position.y = Math.sin(t * 44) * 0.07 * wild;
      tree.rotation.z = Math.sin(t * 37) * 0.014 * wild;
      for (const { node, base, phase } of leaves)
        node.rotation.x =
          base +
          Math.sin(t * 1.3 + phase) * 0.06 +
          Math.sin(t * 30 + phase) * 0.35 * wild;
      brolly.position.x += (goalX - brolly.position.x) * Math.min(1, dt * 14);
      brolly.rotation.z = (goalX - brolly.position.x) * -0.18;
      brolly.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 7));

      for (let i = falling.length - 1; i >= 0; i -= 1) {
        const f = falling[i];
        const { node, actor } = f;
        if (f.down === null) {
          node.position.y -= f.speed * dt;
          node.position.x = f.x + Math.sin(t * 1.9 + f.seed) * f.sway;
          node.rotation.set(
            Math.sin(t * 1.4 + f.seed) * f.spin * 0.4,
            t * f.spin + f.seed,
            Math.sin(t * 1.7 + f.seed) * f.spin * 0.35
          );
          if (actor) actor.want.walk = 1;
          if (land(f)) {
            falling.splice(i, 1);
            if (!actor) scene.remove(node);
          }
          continue;
        }
        f.down += dt;
        if (actor) {
          // Off home, up and away or through the grass.
          node.rotation.set(0, node.position.x < 0 ? -1.9 : 1.9, 0);
          const side = node.position.x < 0 ? -1 : 1;
          node.position.x += side * dt * 1.7;
          if (canFly(actor)) {
            actor.want.fly = 1;
            node.position.y += dt * 1.9;
          } else actor.want.walk = 1;
        } else node.rotation.x = Math.PI / 2;
        if (f.down > (actor ? 3 : 4)) {
          falling.splice(i, 1);
          if (actor) world.removeBug(actor);
          else scene.remove(node);
        }
      }
    },
    down(p) {
      const at = world.onWall(p, 0);
      if (!at) return;
      if (at.y > 3.1) {
        shakeIt();
        sparkles.burst(at.setZ(0.6), 6, 0.8);
      } else goalX = THREE.MathUtils.clamp(at.x, -HALF, HALF);
    },
    move(p: PointerInfo) {
      const at = world.onWall(p, 0);
      if (at && at.y < 3.4) goalX = THREE.MathUtils.clamp(at.x, -HALF, HALF);
    },
    targets: () => [
      { name: "branch", ...world.onScreen(new THREE.Vector3(0.4, 4.4, 0)) },
      ...falling
        .filter((f) => f.actor && f.down === null)
        .map((f) => ({
          name: "bug",
          ...world.onScreen(
            new THREE.Vector3(f.node.position.x, UMBRELLA_Y + 0.3, 0)
          ),
        })),
    ],
    win() {
      const out = falling.find((f) => f.actor && f.down === null);
      if (!out) drop("bug", brolly.position.x);
      const f = out ?? falling[falling.length - 1];
      f.sway = 0;
      f.x = brolly.position.x;
      f.node.position.set(f.x, UMBRELLA_Y + 0.4, 0);
    },
  };
};
