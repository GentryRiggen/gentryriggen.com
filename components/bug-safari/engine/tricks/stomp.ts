/**
 * Worm Dance: stomp on the wet ground and somebody underneath comes up to see
 * what the noise is. The ground wiggles where they are, more the closer the
 * boot lands; pop up they come, and a tap says hello. Too slow, and they are
 * off down another tunnel.
 */
import * as THREE from "three";
import { ball, matte, rng } from "../kit";
import type { PointerInfo } from "../stage";
import type { Actor, MakeTrick } from "./base";

const HALF = 3.4;
const NEAR = 1.35;

/** One yellow rain boot. */
export function boot(): THREE.Group {
  const group = new THREE.Group();
  const rubber = matte("#f2b632", { roughness: 0.25 });
  const sole = matte("#7a4a1c", { roughness: 0.8 });
  const leg = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        [0.3, 0.25],
        [0.31, 0.6],
        [0.35, 1.25],
        [0.37, 1.3],
        [0.33, 1.32],
        [0.3, 1.2],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      28
    ),
    rubber
  );
  leg.castShadow = true;
  group.add(
    leg,
    ball([0.33, 0.3, 0.6], [0, 0.26, 0.28], rubber),
    ball([0.35, 0.09, 0.64], [0, 0.07, 0.27], sole),
    ball([0.375, 0.05, 0.375], [0, 1.14, 0], matte("#cf4257"))
  );
  return group;
}

export const stomp: MakeTrick = (world) => {
  const { scene, sparkles } = world;
  world.noHides();
  world.setView({ from: [0, 6.2, 9.2], at: [0, 0.35, 0.1], half: HALF });

  // A clear muddy patch to dance on.
  const mud = ball(
    [4.3, 0.2, 2.45],
    [0, 0, 0.1],
    matte("#5e4029", { roughness: 0.42 })
  );
  mud.castShadow = false;
  scene.add(mud);
  const rand = rng(31);
  const crumb = matte("#7d5838", { roughness: 1 });
  for (let i = 0; i < 46; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = 0.86 + rand() * 0.2;
    const s = 0.06 + rand() * 0.11;
    const lump = ball(
      [s, s * 0.6, s],
      [Math.cos(a) * r * 4.1, 0.1, 0.1 + Math.sin(a) * r * 2.3],
      crumb
    );
    scene.add(lump);
  }

  const shoe = boot();
  shoe.position.set(0, 2.2, 0);
  scene.add(shoe);
  const rings = Array.from({ length: 5 }, () => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1, 48),
      new THREE.MeshBasicMaterial({
        color: "#f6e3b0",
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.24;
    scene.add(ring);
    return { ring, life: 0 };
  });

  // The soil that moves over whoever is down there.
  const mound = new THREE.Group();
  mound.add(
    ball([0.55, 0.2, 0.45], [0, 0, 0], matte("#755033", { roughness: 1 })),
    ...Array.from({ length: 9 }, (_, i) =>
      ball(
        [0.12, 0.09, 0.11],
        [
          Math.cos(i * 0.7) * (0.35 + (i % 3) * 0.12),
          0.06,
          Math.sin(i * 0.7) * 0.36,
        ],
        crumb
      )
    )
  );
  mound.scale.setScalar(0.001);
  scene.add(mound);

  const home = new THREE.Vector3();
  let warmth = 0;
  let shiver = 0;
  let actor: Actor | null = null;
  let up = 0;
  let left = 0;
  let isWaiting = false;
  let stepT = 1;
  let hasSaidNear = false;
  let misses = 0;

  const hideAway = () => {
    let x = 0;
    let z = 0;
    for (let i = 0; i < 12; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.35 + Math.random() * 0.5;
      x = Math.cos(a) * r * 3.5;
      z = 0.15 + Math.sin(a) * r * 1.9;
      if (Math.hypot(x - home.x, z - home.z) > 1.8) break;
    }
    home.set(x, 0.03, z);
    warmth = 0;
    hasSaidNear = false;
  };

  const next = () => {
    if (actor) world.removeBug(actor);
    actor = null;
    isWaiting = false;
    misses = 0;
    hideAway();
  };
  next();

  const popUp = () => {
    isWaiting = true;
    const a = world.addBug(world.nextBug(), 1.75);
    actor = a;
    up = 0;
    left = 4.6 - world.hard() * 2.3 + misses * 0.8;
    a.holder.position.set(home.x, -1.4, home.z);
    world.sound("hatch");
    world.say("Somebody's coming up! Tap to say hello!");
    sparkles.burst(home.clone().setY(0.2), 14, 1);
  };

  const stepOn = (at: THREE.Vector3) => {
    stepT = 0;
    shoe.position.set(at.x, 1.4, at.z - 0.25);
    world.after(world.isReduced ? 0 : 0.11, () => {
      world.sound("poke");
      const free = rings.reduce((a, b) => (a.life < b.life ? a : b));
      free.life = 1;
      free.ring.position.set(at.x, 0.24, at.z);
      const d = Math.hypot(at.x - home.x, at.z - home.z);
      if (isWaiting) return;
      if (d < NEAR) {
        warmth += 1;
        shiver = 1;
        if (warmth >= 3 + Math.round(world.hard() * 2)) {
          popUp();
        } else if (!hasSaidNear) {
          hasSaidNear = true;
          world.say("The mud wiggled! Keep dancing just there!");
        }
      } else {
        // Far off it only shivers, enough to give a watcher an idea.
        shiver = Math.max(shiver, d < 3 ? 0.4 - world.hard() * 0.2 : 0);
      }
    });
  };

  return {
    next,
    update(dt, t) {
      stepT += dt;
      const lift = Math.min(1, stepT / 0.11);
      const rest = THREE.MathUtils.smoothstep(stepT, 0.35, 0.9);
      const y = stepT < 0.11 ? 1.4 * (1 - lift) : rest * 0.75;
      // Out of the way once somebody is coming up.
      if (actor)
        shoe.position.lerp(
          new THREE.Vector3(
            home.x + (home.x > 0 ? -1.9 : 1.9),
            0,
            home.z - 0.7
          ),
          Math.min(1, dt * 6)
        );
      shoe.position.y = 0.16 + y;
      shoe.scale.y = stepT > 0.11 && stepT < 0.3 ? 0.86 : 1;
      shoe.rotation.y = -0.35;
      shoe.rotation.x = rest * Math.sin(t * 2.4) * 0.12;
      for (const r of rings) {
        r.life = Math.max(0, r.life - dt * 1.7);
        (r.ring.material as THREE.MeshBasicMaterial).opacity = r.life * 0.75;
        r.ring.scale.setScalar(0.4 + (1 - r.life) * 1.5);
      }
      shiver = Math.max(0, shiver - dt * 0.9);
      const size = isWaiting ? 1 : shiver * (0.45 + warmth * 0.18);
      const now = mound.scale.x + (size - mound.scale.x) * Math.min(1, dt * 9);
      mound.scale.setScalar(Math.max(0.001, now));
      mound.position.set(
        home.x + Math.sin(t * 42) * 0.05 * shiver,
        0.14,
        home.z
      );
      if (!actor || actor.isCaught) return;
      const a = actor;
      left -= dt;
      up = left > 0 ? Math.min(1, up + dt * 1.7) : up - dt * 1.4;
      a.want.walk = 0.7;
      // Head first out of the hole, looking about.
      const out = THREE.MathUtils.smoothstep(up, 0, 1);
      a.holder.position.set(home.x, -1.35 * a.scale * (1 - out) + 0.3, home.z);
      a.holder.rotation.set(
        -1.15 + Math.sin(t * 1.9) * 0.14,
        Math.sin(t * 1.1) * 0.7,
        0,
        "YXZ"
      );
      if (up <= 0) {
        world.removeBug(a);
        actor = null;
        isWaiting = false;
        misses += 1;
        hideAway();
        world.sound("empty");
        world.say("Back down a tunnel! It'll come up somewhere else. Stomp!");
      }
    },
    down(p: PointerInfo) {
      if (actor && !actor.isCaught) {
        const s = world.onScreen(home.clone().setY(0.6));
        if (
          Math.hypot(s.x - p.x, s.y - p.y) <
          Math.max(70, world.size().height * 0.13)
        ) {
          world.catchBug(actor);
          return;
        }
      }
      const at = world.onGround(p);
      if (!at) return;
      at.x = THREE.MathUtils.clamp(at.x, -3.7, 3.7);
      at.z = THREE.MathUtils.clamp(at.z, -1.8, 2);
      stepOn(at);
    },
    targets: () => [
      {
        name: actor ? "bug" : "ground",
        ...world.onScreen(home.clone().setY(actor ? 0.6 : 0)),
      },
    ],
    win() {
      if (!actor) popUp();
      if (actor) world.catchBug(actor);
    },
  };
};
