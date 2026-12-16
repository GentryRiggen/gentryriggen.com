import * as THREE from "three";
import { dull } from "../../hangar/models/paint.js";
import { makePilot } from "../actor";
import {
  clamp,
  drop,
  ease,
  mix,
  mixShot,
  pulse,
  type Script,
  type Set3D,
  type Shot,
} from "../stage";
import {
  act,
  BRACED,
  type Cast,
  enter,
  flicker,
  FULL,
  HIT,
  lastBlow,
  type Scene,
  thud,
  V,
} from "./helpers";

/**
 * Every way a Walker goes down (0.53.0). Each is a short film: who is on
 * the set, what moves, where the camera is and what you hear.
 */

const glow = (color: string | THREE.Color, opacity = 1) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

function prop(
  set: Set3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material
): THREE.Mesh {
  const k = new THREE.Mesh(geometry, material);
  k.castShadow = k.receiveShadow = true;
  set.keep(geometry);
  set.keep(material);
  return k;
}

/** Its legs go, and it comes down on top of you. */
const timber: Scene = (set, cast) => {
  const a = enter(set, cast, { yaw: 0 });
  const FALL = 1.15;
  const DOWN = 2.05;
  const keys = [
    ...HIT,
    [
      1.1,
      {
        lean: -0.16,
        nod: -0.2,
        roll: -0.06,
        crouch: 0.1,
        right: [0.5, 0.9, 0.4],
        left: [0.4, 0.9, 0.4],
      },
    ],
    [
      1.5,
      { lean: 0.12, nod: 0.2, right: [-0.6, 0.9, 0.3], left: [-0.7, 0.8, 0.3] },
    ],
    [
      DOWN,
      { lean: 0.02, nod: -0.1, right: [0.4, 1.2, 0.5], left: [0.4, 1.2, 0.5] },
    ],
  ] as const;
  const low: Shot = {
    at: [0.4, 6.2, 2],
    tall: 17,
    wide: 12.6,
    yaw: 0.5,
    pitch: 0.0,
  };
  const under: Shot = {
    at: [0.2, 2.6, 10],
    tall: 10,
    wide: 10,
    yaw: 0.24,
    pitch: 0.2,
  };
  return {
    end: 3.7,
    cues: [
      [0.02, "walkerHit"],
      [0.02, () => lastBlow(set, a)],
      [0.95, "stomp"],
      [DOWN, "boom"],
      [
        DOWN,
        () => {
          for (const z of [3, 7, 10])
            set.fx.burst(V(0, 0.2, z), {
              dust: 18,
              spark: 8,
              smoke: 3,
              size: 0.95,
              isFlat: true,
            });
          set.shake(2);
        },
      ],
      [DOWN + 0.3, "wreck"],
      [2.85, () => set.fx.burst(V(0.5, 1.6, 12.6), { spark: 18, size: 0.35 })],
      [2.85, "blip"],
    ],
    step(t, dt) {
      const bounce =
        t > DOWN
          ? Math.abs(Math.sin((t - DOWN) * 9)) *
            0.05 *
            Math.exp(-(t - DOWN) * 5)
          : 0;
      a.pose(
        act(keys, t),
        {
          tip:
            Math.min(
              1.5,
              -0.05 * ease(t, 0.5, 1) + 1.55 * drop(t, FALL, DOWN)
            ) - bounce,
          y: 1.7 * drop(t, FALL + 0.3, DOWN),
          pivot: 1.4,
        },
        t
      );
      a.paint.power.value = flicker(t, 0.3, 3);
      a.step(dt);
    },
    shot: (t) => mixShot(low, under, ease(t, 1.1, DOWN + 0.1)),
    dispose: () => undefined,
  };
};

/** The head goes off like a rocket. The rest of it looks for it. */
const headless: Scene = (set, cast) => {
  const a = enter(set, cast);
  const POP = 0.45;
  const { head } = a.parts;
  const reach = { right: [2.3, 0.1, 1.5], left: [2.3, 0.1, 1.5] } as const;
  const keys = [
    [0, BRACED],
    [
      0.12,
      {
        lean: -0.2,
        nod: -0.4,
        crouch: 0.3,
        right: [-0.3, 0.5, 0.5],
        left: [-0.3, 0.5, 0.5],
      },
      "snap",
    ],
    [0.5, { crouch: 0.6, lean: 0.1 }],
    [
      1.1,
      { crouch: 0.1, lean: 0, right: [0.3, 0.3, 0.8], left: [0.3, 0.3, 0.8] },
    ],
    // Pats about where it was.
    [1.45, { ...reach, lean: -0.04 }, "snap"],
    [1.65, { right: [2.1, 0.5, 1.1], left: [2.4, 0.0, 1.7] }],
    [1.85, { right: [2.4, 0.0, 1.7], left: [2.1, 0.5, 1.1] }],
    [2.05, { ...reach, twist: 0.3 }],
    // Shrugs.
    [2.4, { right: [0.5, 0.95, 1.5], left: [0.5, 0.95, 1.5], lean: -0.1 }],
    [2.75, { right: [0.5, 0.9, 1.4], left: [0.5, 0.9, 1.4], lean: -0.1 }],
    [3.1, { right: [0, 0.1, 0.1], left: [0, 0.1, 0.1], lean: 0.5 }, "fall"],
  ] as const;
  return {
    end: 4.3,
    cues: [
      [0.02, "walkerHit"],
      [0.02, () => lastBlow(set, a)],
      [POP, "eject"],
      [
        POP,
        () => {
          const neck = a.where(head);
          set.fx.burst(neck, { fire: 14, smoke: 6, spark: 34, size: 0.5 });
          set.fx.flash(0.35);
          a.toss(head, {
            v: [1.2, 26, 1.6],
            spin: [0.6, 9, 0.8],
            gravity: 19,
            onLand: (at) => {
              thud(set, 0.9)(at);
            },
          });
        },
      ],
      [1.45, "pick"],
      [1.85, "pick"],
      [3.0, "wreck"],
      [3.35, "stomp"],
      [3.35, () => thud(set, 1.4)(V(0, 0, 1))],
    ],
    step(t, dt) {
      a.pose(
        act(keys, t),
        {
          kneel: ease(t, 2.95, 3.4),
          tip: 1.2 * drop(t, 3.35, 3.95),
          pivot: 2,
          y: 0.7 * drop(t, 3.4, 3.95),
        },
        t
      );
      a.step(dt);
      if (t > POP && t < POP + 1 && a.isLoose(head)) {
        const at = a.where(head, -0.6);
        set.fx.burst(at, {
          fire: 1,
          smoke: t % 0.05 < 0.02 ? 1 : 0,
          size: 0.28,
          push: [0, -8, 0],
        });
      }
      if (t > POP && t < 3.4 && Math.sin(t * 31) > 0.86)
        set.fx.burst(a.where(a.parts.waist, 3.6), { spark: 5, size: 0.35 });
      a.paint.power.value = t < 3.3 ? 1 : flicker(t, 3.3, 3.8);
    },
    shot(t) {
      const up = ease(t, POP, POP + 0.35) * (1 - ease(t, 1.0, 1.45));
      return mixShot(FULL, { ...FULL, at: [0.3, 12.5, 0], tall: 24 }, up);
    },
    dispose: () => undefined,
  };
};

/** One clean cut. Nothing happens. Then it does. */
const cut: Scene = (set, cast) => {
  const a = enter(set, cast, { yaw: -0.1 });
  const SLASH = 0.5;
  const SLIDE = 1.35;
  const tilt = 0.42;
  const normal = V(Math.sin(tilt), Math.cos(tilt), 0);
  const through = V(0, 8.1, 0);
  const at = normal.dot(through);
  const pose = {
    ...BRACED,
    right: [0.7, 0.4, 1.1],
    left: [0.3, 0.3, 1.2],
    twist: 0.1,
  } as const;
  a.pose(pose);
  const low = a.twin();
  const high = a.twin();
  for (const [half, keep] of [
    [low, -1],
    [high, 1],
  ] as const) {
    half.wounds.cut.value.set(normal.x, normal.y, normal.z, at);
    half.wounds.keep.value = keep;
    half.body.visible = false;
    set.scene.add(half.body);
  }
  const blade = prop(set, new THREE.PlaneGeometry(60, 0.16), glow("#ffffff"));
  blade.position.copy(through).setZ(2.4).y += 0.25;
  blade.rotation.z = -tilt * 0.86;
  blade.castShadow = false;
  set.scene.add(blade);
  const slope = V(Math.cos(tilt), -Math.sin(tilt), 0);
  const topFall = { v: V(0, 0, 0), at: V(0, 0, 0), turn: 0, hit: false };
  return {
    end: 3.9,
    cues: [
      [SLASH, "lance"],
      [SLASH, () => set.fx.flash(0.5)],
      [
        SLASH + 0.05,
        () => {
          for (let i = -4; i <= 4; i++)
            set.fx.burst(through.clone().addScaledVector(slope, i).setZ(2), {
              spark: 5,
              size: 0.4,
              push: [6, -3, 2],
            });
        },
      ],
      [SLIDE + 0.1, "step"],
      [2.5, "boom"],
      [3.2, "wreck"],
    ],
    step(t, dt) {
      const isCut = t >= SLASH;
      a.root.visible = !isCut;
      low.body.visible = high.body.visible = isCut;
      if (!isCut)
        a.pose({ ...pose, crouch: 0.2 + 0.04 * Math.sin(t * 9) }, {}, t);
      const n = clamp((t - SLASH) / 0.1);
      blade.scale.set(
        1,
        (1 - ease(t, SLASH + 0.05, SLASH + 0.4)) * (n > 0 ? 1 : 0) + 1e-4,
        1
      );
      low.wounds.heat.value = high.wounds.heat.value =
        t < SLIDE
          ? 0.25 + 0.2 * Math.sin(t * 40)
          : Math.max(0.35, 1.2 - (t - SLIDE) * 0.5);
      // It slides down the cut, then it is gone off the edge.
      if (t > SLIDE) {
        const f = topFall;
        const isOff = f.at.length() > 3.4;
        if (!isOff) f.v.addScaledVector(slope, dt * 5.5);
        else {
          f.v.y -= 24 * dt;
          f.turn += dt * 1.5;
        }
        f.at.addScaledVector(f.v, dt);
        if (f.at.y < -6.4) {
          if (!f.hit) {
            f.hit = true;
            thud(set, 2)(V(f.at.x + 2, 0, 1));
            set.fx.burst(V(f.at.x + 1, 1.5, 1), {
              fire: 16,
              smoke: 8,
              spark: 30,
              size: 0.6,
            });
          }
          f.at.y = -6.4;
          f.v.set(f.v.x * Math.exp(-dt * 6), 0, 0);
          f.turn = Math.min(1.35, f.turn + dt * 1.2);
        }
        const m = new THREE.Matrix4().makeTranslation(f.at.x, f.at.y, f.at.z);
        m.multiply(
          new THREE.Matrix4().makeTranslation(through.x, through.y, 0)
        );
        m.multiply(new THREE.Matrix4().makeRotationZ(-f.turn));
        m.multiply(
          new THREE.Matrix4().makeTranslation(-through.x, -through.y, 0)
        );
        high.body.matrixAutoUpdate = false;
        high.body.matrix.copy(m);
        high.body.updateMatrixWorld(true);
        if (Math.sin(t * 40) > 0.4)
          set.fx.burst(through.clone().setX(0.5), { spark: 2, size: 0.3 });
      }
      const tip = -1.5 * drop(t, 2.9, 3.6);
      low.body.rotation.x = tip;
      low.body.position.set(0, -tip * 0.6, tip * 1.2);
      a.paint.power.value = flicker(t, SLIDE, 2.5);
    },
    shot(t) {
      const close: Shot = {
        ...FULL,
        at: [0, 8.2, 0],
        tall: 12,
        wide: 9.5,
        yaw: 0.14,
      };
      return mixShot(
        close,
        { ...FULL, at: [1.4, 6, 0], yaw: 0.2, wide: 13.5 },
        ease(t, SLIDE + 0.2, 2.4)
      );
    },
    light: (t) => ({ expose: t > SLASH - 0.12 && t < SLASH + 0.14 ? 0.25 : 1 }),
    dispose: () => undefined,
  };
};

/** One thing falls off. Then another. It looks at you. */
const pieces: Scene = (set, cast) => {
  const a = enter(set, cast);
  const { rightArm, leftArm, head } = a.parts;
  const keys = [
    ...HIT.slice(0, 2),
    [0.5, BRACED],
    [0.95, { look: -0.75, nod: 0.35, roll: 0.05, twist: -0.15 }],
    [1.35, { look: -0.75, nod: 0.35, twist: -0.15 }],
    [1.6, { look: 0.1, nod: -0.05 }],
    [1.95, { look: 0.8, nod: 0.35, twist: 0.15 }, "snap"],
    [2.3, { look: 0.8, nod: 0.4, twist: 0.15 }],
    // A long look at you.
    [2.55, { look: 0.25, nod: 0.02 }],
    [3.0, { look: 0.25, nod: 0.02 }],
    [3.2, { look: 0.25, nod: 0.5, lean: 0.2 }],
  ] as const;
  const off =
    (
      part: THREE.Object3D,
      v: readonly [number, number, number],
      size: number
    ) =>
    () => {
      set.fx.burst(a.where(part), { spark: 22, fire: 5, smoke: 3, size: 0.4 });
      a.toss(part, {
        v,
        spin: [0.4, 0.3, v[0] > 0 ? -1.6 : 1.6],
        onLand: thud(set, size),
      });
    };
  return {
    end: 4.5,
    cues: [
      [0.02, "walkerHit"],
      [0.02, () => lastBlow(set, a)],
      [0.6, "step"],
      [0.6, off(rightArm, [-2.2, 1, 1], 1)],
      [1.18, "stomp"],
      [1.65, "step"],
      [1.65, off(leftArm, [2.2, 1, 1], 1)],
      [2.2, "stomp"],
      [3.2, "blip"],
      [3.25, off(head, [0.6, 4, 4], 0.7)],
      [3.65, "boom"],
      [3.65, () => thud(set, 1.8)(V(0, 0, 0))],
    ],
    step(t, dt) {
      a.pose(
        act(keys, t),
        {
          tip: -1.45 * drop(t, 3.2, 3.9),
          pivot: -1.6,
          y: 1.2 * drop(t, 3.4, 3.9),
        },
        t
      );
      a.step(dt);
      a.paint.power.value = flicker(t, 2.9, 3.8);
      for (const [part, from, x] of [
        [rightArm, 0.6, -2.7],
        [leftArm, 1.65, 2.7],
      ] as const)
        if (a.isLoose(part) && t < from + 1.4 && Math.sin(t * 37) > 0.8)
          set.fx.burst(a.where(a.parts.waist, 3).add(V(x, 0, 0)), {
            spark: 4,
            size: 0.3,
          });
    },
    shot: (t) =>
      mixShot(
        { ...FULL, wide: 13 },
        { ...FULL, at: [0.2, 9, 0], tall: 12, wide: 9.5 },
        ease(t, 2.2, 2.7) * (1 - ease(t, 3.2, 3.6))
      ),
    dispose: () => undefined,
  };
};

/** It goes down on its knees, and the light goes out of it. */
const knees: Scene = (set, cast) => {
  const a = enter(set, cast, { yaw: 0.3 });
  const DOWN = 1.25;
  const keys = [
    ...HIT,
    [
      1.0,
      { lean: 0.05, nod: 0.1, right: [0.2, 0.3, 0.5], left: [0.2, 0.3, 0.5] },
    ],
    [
      DOWN,
      { lean: 0.3, nod: 0.3, right: [0.35, 0.2, 0.2], left: [0.35, 0.2, 0.2] },
      "fall",
    ],
    [
      1.7,
      { lean: 0.12, nod: 0.1, right: [0.2, 0.14, 0.2], left: [0.2, 0.14, 0.2] },
    ],
    // One look up.
    [
      2.3,
      {
        lean: -0.02,
        nod: -0.22,
        right: [0.15, 0.12, 0.2],
        left: [0.15, 0.12, 0.2],
      },
    ],
    [
      2.8,
      {
        lean: 0.0,
        nod: -0.2,
        right: [0.15, 0.12, 0.2],
        left: [0.15, 0.12, 0.2],
      },
    ],
    [
      3.4,
      {
        lean: 0.42,
        nod: 0.62,
        right: [0.5, 0.02, 0.05],
        left: [0.5, 0.02, 0.05],
      },
    ],
  ] as const;
  return {
    end: 4.5,
    cues: [
      [0.02, "walkerHit"],
      [0.02, () => lastBlow(set, a)],
      [DOWN, "stomp"],
      [
        DOWN,
        () => {
          set.fx.burst(V(0, 0.2, 1.4), {
            dust: 44,
            spark: 12,
            size: 1,
            isFlat: true,
          });
          set.shake(1.3);
        },
      ],
      [2.85, "fade"],
      [3.95, "blip"],
    ],
    step(t, dt) {
      a.pose(
        act(keys, t),
        { kneel: drop(t, 0.85, DOWN), z: 0.6 * ease(t, 0.85, DOWN) },
        t
      );
      a.step(dt);
      // The power runs back to where it came from, eyes last.
      a.paint.wave.value = t < 1.5 ? 1000 : mix(19, -1.5, ease(t, 1.5, 4.1));
      if (t > 1.3 && t < 3.6 && Math.sin(t * 13) > 0.93)
        set.fx.burst(a.where(a.parts.waist, 2.4), {
          spark: 3,
          smoke: 1,
          size: 0.3,
        });
    },
    shot: (t) =>
      mixShot(
        FULL,
        { at: [0.2, 6.6, 1], tall: 11, wide: 9.5, yaw: 0.1, pitch: -0.1 },
        ease(t, 1.1, 3.6)
      ),
    light: (t) => ({ expose: mix(1, 0.6, ease(t, 1.6, 4)) }),
    dispose: () => undefined,
  };
};

/** Its core runs away with it. The boots stay. */
const meltdown: Scene = (set, cast) => {
  const a = enter(set, cast, { isBrittle: true });
  const BLOW = 1.95;
  const keys = [
    ...HIT.slice(0, 2),
    [
      0.5,
      {
        crouch: 0.4,
        lean: 0.35,
        nod: 0.5,
        right: [1.1, -0.15, 1.5],
        left: [1.1, -0.15, 1.5],
      },
    ],
    [
      1.3,
      {
        crouch: 0.7,
        lean: 0.5,
        nod: 0.5,
        right: [1.1, -0.2, 1.6],
        left: [1.1, -0.2, 1.6],
      },
    ],
    [
      BLOW - 0.12,
      {
        crouch: 0.1,
        lean: -0.35,
        nod: -0.5,
        right: [0.2, 1.4, 0.2],
        left: [0.2, 1.4, 0.2],
      },
      "snap",
    ],
    [
      BLOW,
      {
        crouch: 0.3,
        lean: -0.1,
        nod: -0.2,
        right: [0.2, 1.1, 0.5],
        left: [0.2, 1.1, 0.5],
      },
    ],
  ] as const;
  const feet = [a.parts.rightFoot, a.parts.leftFoot];
  return {
    end: 4.1,
    cues: [
      [0.02, "walkerHit"],
      [0.02, () => lastBlow(set, a)],
      [0.5, "charge"],
      [1.2, "charge"],
      [BLOW, "boom"],
      [
        BLOW,
        () => {
          const roll = dice();
          const core = V(0, 8, 0);
          for (const part of [...a.chunks, a.parts.head]) {
            const from = new THREE.Box3()
              .setFromObject(part)
              .getCenter(V(0, 0, 0))
              .sub(core);
            if (!Number.isFinite(from.length())) continue;
            const push = 30 / (from.length() * 0.3 + 1);
            from.normalize();
            a.toss(part, {
              v: [
                from.x * push + (roll() - 0.5) * 5,
                from.y * push * 0.9 + 6 + roll() * 7,
                from.z * push + 3 + roll() * 9,
              ],
              spin: [
                (roll() - 0.5) * 11,
                (roll() - 0.5) * 11,
                (roll() - 0.5) * 11,
              ],
              bounce: 0.35,
            });
          }
          set.fx.flash(0.95);
          set.fx.ring(core, 1.5);
          set.fx.ring(core, 0.8);
          set.fx.burst(core, { fire: 110, smoke: 12, spark: 130, size: 1.7 });
          set.shake(2.4);
        },
      ],
      [BLOW + 0.12, "wreck"],
      [
        BLOW + 0.14,
        () =>
          set.fx.burst(V(0, 6, 2), { fire: 34, smoke: 14, spark: 40, size: 1 }),
      ],
      [3.5, "blip"],
    ],
    step(t, dt) {
      const rage = ease(t, 0.4, BLOW);
      const shiver = rage * 0.05 * Math.sin(t * 90);
      a.pose(
        act(keys, t),
        {
          x: shiver,
          side: shiver * 0.3,
          y: 0.5 * drop(t, 1.4, BLOW) * (t < BLOW ? 1 : 0),
        },
        t
      );
      a.step(dt);
      a.paint.power.value =
        t < BLOW ? 1 + rage * 3.2 : mix(1.6, 0.25, ease(t, BLOW, BLOW + 1.2));
      if (t < BLOW && t > 0.5) {
        const at = a.where(a.parts.waist, 2);
        if (Math.sin(t * 60) > 0.6 - rage)
          set.fx.burst(at.setZ(at.z + 2), {
            spark: 3 + Math.round(rage * 5),
            fire: rage > 0.5 ? 1 : 0,
            size: 0.45,
          });
      } else if (t > BLOW + 0.3)
        for (const foot of feet)
          if (Math.sin(t * 24 + foot.id) > 0.7)
            set.fx.burst(a.where(foot, 0.8), {
              smoke: 1,
              fire: 1,
              size: 0.3,
              push: [0, 4, 0],
            });
    },
    shot(t) {
      const tight: Shot = { ...FULL, at: [0, 8.5, 0], tall: 11, wide: 9 };
      const wide: Shot = { ...FULL, at: [0, 6, 0], tall: 20, wide: 14 };
      const boots: Shot = {
        ...FULL,
        at: [0, 2.2, 0],
        tall: 9,
        wide: 8,
        pitch: 0.06,
      };
      if (t < BLOW) return mixShot(FULL, tight, ease(t, 0.3, BLOW - 0.1));
      return mixShot(wide, boots, ease(t, 2.7, 3.6));
    },
    light: (t) => ({
      glow: t < BLOW ? 1 + 2.4 * ease(t, 0.5, BLOW) : 1 + 2 * pulse(t, BLOW, 3),
      expose: 1 + 1.2 * pulse(t, BLOW, 3),
    }),
    dispose: () => undefined,
  };
};

function dice(seed = 77): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** The pilot walks away, and doesn't look round. */
const walkaway: Scene = (set, cast) => {
  const a = enter(set, cast, { isBrittle: true, yaw: -0.15 });
  const pilot = makePilot(cast.who, a.faction, a.neon);
  set.keep(pilot);
  set.scene.add(pilot.root);
  const BLOW = 1.75;
  const slump = {
    crouch: 0.9,
    lean: 0.5,
    nod: 0.6,
    right: [0.6, 0.02, 0.1],
    left: [0.6, 0.02, 0.1],
  } as const;
  const start = { x: -0.9, z: 9 };
  const pace = 2.7;
  return {
    end: 4.2,
    cues: [
      [0.3, "step"],
      [0.9, "step"],
      [1.4, "charge"],
      [BLOW, "boom"],
      [
        BLOW,
        () => {
          const roll = dice(31);
          const core = V(0, 7.5, 0);
          for (const part of [...a.chunks, a.parts.head]) {
            const from = new THREE.Box3()
              .setFromObject(part)
              .getCenter(V(0, 0, 0))
              .sub(core);
            if (!Number.isFinite(from.length())) continue;
            const push = 14 / (from.length() * 0.3 + 1);
            from.normalize();
            a.toss(part, {
              v: [
                from.x * push * 1.3 + (roll() - 0.5) * 6,
                from.y * push + 7 + roll() * 8,
                from.z * push - 2 + roll() * 3,
              ],
              spin: [
                (roll() - 0.5) * 9,
                (roll() - 0.5) * 9,
                (roll() - 0.5) * 9,
              ],
            });
          }
          set.fx.flash(0.85);
          set.fx.ring(core, 1.6);
          set.fx.burst(core, { fire: 70, smoke: 18, spark: 120, size: 1.4 });
          set.shake(1.5);
        },
      ],
      [BLOW + 0.1, "wreck"],
      [
        BLOW + 0.2,
        () =>
          set.fx.burst(V(2, 5, 0), {
            fire: 34,
            smoke: 12,
            spark: 40,
            size: 1.1,
          }),
      ],
      [
        BLOW + 0.5,
        () =>
          set.fx.burst(V(-2, 4, 0), {
            fire: 26,
            smoke: 10,
            spark: 30,
            size: 0.9,
          }),
      ],
      [3.2, "step"],
    ],
    step(t, dt) {
      a.pose(slump, {}, t);
      a.step(dt);
      a.paint.power.value = t < BLOW ? flicker(t, 0, 1.4) * 0.7 : 0.3;
      // A walk, not a run: the same stride, half as far.
      pilot.pose(t * 5.2);
      const j = pilot.joints;
      for (const arm of [j.lA, j.rA]) {
        arm.a.rotation.x *= 0.45;
        arm.b.rotation.x = -0.45;
      }
      for (const name of ["lL", "rL"] as const) {
        const leg = j[name] as unknown as Record<
          "a" | "b" | "c",
          THREE.Object3D
        >;
        leg.a.rotation.x = leg.a.rotation.x * 0.55;
        leg.b.rotation.x *= 0.55;
      }
      pilot.root.position.set(start.x + t * 0.16, 0.02, start.z + t * pace);
      pilot.root.rotation.y = 0.1;
      if (t > BLOW + 0.4 && Math.sin(t * 33) > 0.4)
        set.fx.burst(V((dice(Math.round(t * 1000) + 1)() - 0.5) * 6, 1, 0), {
          fire: 2,
          smoke: 1,
          size: 0.7,
          push: [0, 5, 0],
        });
    },
    shot(t) {
      const z = start.z + t * pace;
      return {
        at: [start.x * 0.5 + 0.35 + t * 0.12, 2.2, z],
        tall: 5.4,
        wide: 3.1,
        yaw: 0.08,
        pitch: 0.0,
      };
    },
    light: (t) => ({
      expose: 1 + 0.9 * pulse(t, BLOW, 1.4),
      glow: 1 + pulse(t, BLOW, 2),
    }),
    dispose: () => undefined,
  };
};

/** It gives up, and says so. */
const flag: Scene = (set, cast) => {
  const a = enter(set, cast);
  const cloth = new THREE.PlaneGeometry(3.1, 2, 14, 8);
  const rest = cloth.attributes.position.clone();
  const white = new THREE.MeshLambertMaterial({
    color: "#f4f1ff",
    emissive: "#8f89b0",
    side: THREE.DoubleSide,
  });
  const sheet = prop(set, cloth, white);
  const pole = prop(
    set,
    new THREE.CylinderGeometry(0.07, 0.07, 5, 8),
    dull("#8a8798")
  );
  const staff = new THREE.Group();
  pole.position.y = 2;
  sheet.position.set(1.6, 3.5, 0);
  staff.add(pole, sheet);
  a.parts.rightFore.add(staff);
  staff.position.set(0, -1.9, 0.35);
  staff.rotation.x = Math.PI;
  const up = {
    right: [2.75, 0.22, 0.15],
    left: [0.1, 0.1, 0.3],
    crouch: 0,
  } as const;
  const wave = (t: number, side: number) =>
    [
      t,
      {
        ...up,
        right: [2.75, 0.22 + side * 0.28, 0.2],
        roll: side * -0.06,
        nod: 0.16,
        look: -0.12,
      },
    ] as const;
  const keys = [
    ...HIT,
    [
      1.0,
      { lean: 0.2, nod: 0.3, right: [0.2, 0.2, 0.4], left: [0.2, 0.2, 0.4] },
    ],
    [
      1.35,
      { lean: 0.15, nod: 0.45, right: [0.1, 0.2, 0.5], left: [0.2, 0.1, 0.3] },
    ],
    [1.75, { ...up, nod: 0.3 }],
    wave(2.1, 1),
    wave(2.4, -1),
    wave(2.7, 1),
    wave(3.0, -1),
    wave(3.3, 1),
    wave(3.6, -0.4),
  ] as const;
  return {
    end: 4.3,
    cues: [
      [0.02, "walkerHit"],
      [0.02, () => lastBlow(set, a)],
      [1.15, "stomp"],
      [1.15, () => thud(set, 1.5)(V(0, 0, 1.4))],
      [1.7, "flip"],
      [2.4, "fade"],
      [3.5, "blip"],
    ],
    step(t, dt) {
      a.pose(act(keys, t), { kneel: drop(t, 0.8, 1.15) }, t);
      a.step(dt);
      const out = ease(t, 1.55, 1.85);
      staff.scale.setScalar(out + 1e-4);
      a.paint.power.value = mix(1, 0.45, ease(t, 0.6, 1.4));
      const p = cloth.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = rest.getX(i) + 1.55;
        p.setZ(i, Math.sin(x * 2 - t * 9) * 0.16 * x);
        p.setY(i, rest.getY(i) + Math.sin(x * 1.3 - t * 7) * 0.05 * x);
      }
      p.needsUpdate = true;
      cloth.computeVertexNormals();
      if (t < 3.6 && Math.sin(t * 17) > 0.95)
        set.fx.burst(a.where(a.parts.waist, 2.4), {
          spark: 4,
          smoke: 2,
          size: 0.35,
        });
    },
    shot: (t) =>
      mixShot(
        FULL,
        { at: [-1.7, 7, 0.5], tall: 16, wide: 12.6, yaw: 0.16, pitch: 0.05 },
        ease(t, 1, 1.9)
      ),
    dispose: () => undefined,
  };
};

/** The scrapyard has come for it. */
const claw: Scene = (set, cast) => {
  const a = enter(set, cast, { yaw: 0.2 });
  const GRAB = 1.75;
  const LIFT = 2.15;
  const steel = dull("#5d5a74");
  const dark = dull("#2b2838");
  const rig = new THREE.Group();
  const add = (
    g: THREE.BufferGeometry,
    m: THREE.Material,
    x: number,
    y: number,
    z: number,
    on: THREE.Object3D = rig
  ) => {
    const k = prop(set, g, m);
    k.position.set(x, y, z);
    on.add(k);
    return k;
  };
  add(new THREE.CylinderGeometry(0.16, 0.16, 40, 8), dark, 0, 22, 0);
  add(new THREE.CylinderGeometry(1.3, 1.7, 1.5, 10), steel, 0, 1.6, 0);
  add(
    new THREE.TorusGeometry(1.6, 0.16, 8, 28).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: a.neon }),
    0,
    1.1,
    0
  );
  const fingers = [0, 1, 2, 3].map((i) => {
    const turn = new THREE.Group();
    turn.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
    const f = new THREE.Group();
    f.position.set(0, 0.9, 1.4);
    turn.add(f);
    rig.add(turn);
    const upper = add(
      new THREE.BoxGeometry(0.6, 3.1, 0.5),
      steel,
      0,
      -1.2,
      0.75,
      f
    );
    upper.rotation.x = -0.55;
    const lower = add(
      new THREE.BoxGeometry(0.5, 2.4, 0.4),
      dark,
      0,
      -3.3,
      1.05,
      f
    );
    lower.rotation.x = 0.35;
    return f;
  });
  set.scene.add(rig);
  const beam = prop(
    set,
    new THREE.CylinderGeometry(1.2, 6, 30, 28, 1, true),
    glow(a.neon, 0.012)
  );
  beam.castShadow = false;
  beam.position.y = 15;
  set.scene.add(beam);
  const keys = [
    ...HIT,
    [
      0.95,
      {
        crouch: 0.9,
        lean: 0.45,
        nod: 0.6,
        right: [0.5, 0, 0.05],
        left: [0.5, 0, 0.05],
      },
    ],
    // Something is up there.
    [
      1.4,
      {
        crouch: 0.85,
        lean: 0.2,
        nod: -0.45,
        right: [0.2, 0.05, 0.1],
        left: [0.2, 0.05, 0.1],
      },
    ],
    [
      GRAB,
      {
        crouch: 0.9,
        lean: 0.25,
        nod: -0.5,
        right: [0.2, 0.05, 0.1],
        left: [0.2, 0.05, 0.1],
      },
    ],
    [
      LIFT,
      {
        crouch: 0.2,
        lean: 0.35,
        nod: 0.5,
        right: [0.3, 0.08, 0.1],
        left: [0.3, 0.08, 0.1],
      },
    ],
    [
      2.9,
      {
        lean: 0.3,
        nod: 0.6,
        right: [0.45, 0.06, 0.05],
        left: [0.25, 0.1, 0.05],
        stepLeft: 0.3,
      },
    ],
  ] as const;
  return {
    end: 4.4,
    cues: [
      [0.02, "walkerHit"],
      [0.02, () => lastBlow(set, a)],
      [1.0, "scan"],
      [GRAB, "stomp"],
      [
        GRAB,
        () => {
          set.fx.burst(V(0, 11.5, 0), { spark: 44, size: 0.6 });
          set.shake(1);
        },
      ],
      [LIFT, "repair"],
      [
        LIFT + 0.1,
        () => set.fx.burst(V(0, 0.2, 0), { dust: 26, size: 0.8, isFlat: true }),
      ],
      [2.75, "step"],
      [
        2.75,
        () => {
          set.fx.burst(a.where(a.parts.leftFoot), { spark: 14, size: 0.35 });
          a.toss(a.parts.leftFoot, {
            v: [0.8, 1, 1],
            spin: [1, 0, 2],
            onLand: (at) => {
              thud(set, 0.8)(at);
            },
          });
        },
      ],
    ],
    step(t, dt) {
      const high =
        20 * drop(t, LIFT, 4.3) +
        (t > LIFT
          ? 0.5 * Math.sin((t - LIFT) * 12) * Math.exp(-(t - LIFT) * 5)
          : 0);
      const swing =
        t > LIFT
          ? 0.1 * Math.sin((t - LIFT) * 3) * ease(t, LIFT, LIFT + 0.6)
          : 0;
      a.pose(
        act(keys, t),
        { y: high, side: swing, tip: swing * 0.4, x: swing * -9 },
        t
      );
      a.step(dt);
      const head = t < GRAB ? 12 : a.where(a.parts.head, 0.5).y + 0.6;
      const down = t < GRAB ? mix(30, 12.4, ease(t, 1.0, GRAB)) : head;
      rig.position.set(t > LIFT ? a.where(a.parts.head).x : 0, down, 0.2);
      rig.rotation.y = 0.5 * (1 - ease(t, 1, GRAB));
      const shut = ease(t, GRAB - 0.08, GRAB + 0.04);
      fingers.forEach((f) => (f.rotation.x = mix(-0.5, 0.16, shut)));
      (beam.material as THREE.MeshBasicMaterial).opacity =
        0.016 * ease(t, 0.9, 1.2);
      a.paint.power.value = flicker(t, 1.9, 2.6);
    },
    shot: (t) =>
      mixShot(
        FULL,
        { ...FULL, at: [0, 9, 0], tall: 21, wide: 13.5 },
        ease(t, 0.9, 1.5)
      ),
    dispose: () => undefined,
  };
};

/** It comes apart into chalk, from the edges in. */
const dust: Scene = (set, cast) => {
  const a = enter(set, cast, { yaw: -0.2 });
  const wounds = a.wound();
  const keys = [
    ...HIT,
    [1.0, { look: -0.4, nod: 0.3, right: [0.9, 0.2, 1.3], crouch: 0.2 }],
    [1.5, { look: -0.4, nod: 0.25, right: [1.0, 0.2, 1.1], crouch: 0.2 }],
    [
      2.2,
      {
        look: 0.1,
        nod: -0.1,
        right: [1.5, 0.05, 0.25],
        left: [0.1, 0.2, 0.3],
        lean: 0.12,
      },
    ],
    [
      3.6,
      {
        look: 0.1,
        nod: -0.2,
        right: [1.6, 0.0, 0.1],
        left: [0.0, 0.2, 0.2],
        lean: 0.16,
      },
    ],
  ] as const;
  const roll = dice(9);
  return {
    end: 4.2,
    cues: [
      [0.02, "walkerHit"],
      [0.02, () => lastBlow(set, a)],
      [1.0, "fade"],
      [2.2, "fade"],
      [3.5, "chute"],
    ],
    step(t, dt) {
      a.pose(act(keys, t), {}, t);
      a.step(dt);
      const gone = ease(t, 0.8, 3.7);
      wounds.dust.value = gone * 1.02;
      wounds.heat.value = 0.8;
      if (t > 0.9 && t < 3.6) {
        // It goes from the feet up: dust where the edge is now.
        const y = clamp(gone * 1.35 - 0.12 + (roll() - 0.5) * 0.35) * 13.5;
        for (let i = 0; i < 2; i++)
          set.fx.burst(V((roll() - 0.5) * 6, y, (roll() - 0.5) * 2 + 1), {
            dust: 1,
            spark: roll() > 0.7 ? 1 : 0,
            size: 0.42,
            push: [7, 3, 1],
          });
      }
    },
    shot: (t) =>
      mixShot(
        FULL,
        { ...FULL, at: [0.2, 8.6, 0], tall: 14, wide: 10.5, yaw: 0.05 },
        ease(t, 0.9, 3.2)
      ),
    light: (t) => ({ expose: mix(1, 0.8, ease(t, 1, 3)) }),
    dispose: () => undefined,
  };
};

/** A shadow. It looks up. */
const flat: Scene = (set, cast) => {
  const a = enter(set, cast, { yaw: 0.1 });
  const SLAM = 1.2;
  const press = new THREE.Group();
  const steel = dull("#453f63");
  const dark = dull("#211d30");
  const hazard = new THREE.MeshBasicMaterial({ color: "#e4ff1a" });
  const part = (
    size: readonly [number, number, number],
    material: THREE.Material,
    at: readonly [number, number, number]
  ) => {
    const k = prop(set, new THREE.BoxGeometry(...size), material);
    k.position.set(...at);
    press.add(k);
    return k;
  };
  const block = part([12.4, 7.4, 8.4], steel, [0, 5.2, 0]);
  const face = part([13.6, 1.5, 9.6], dark, [0, 0.75, 0]);
  const edge = part([13.8, 0.2, 9.8], hazard, [0, 1.6, 0]);
  part([13.2, 1.1, 9.2], dark, [0, 9.2, 0]);
  // Ribs, and a warning down its front.
  for (let n = -2; n <= 2; n++) {
    part([0.7, 7.2, 0.7], dark, [n * 2.9, 5.2, 4.3]);
    const stripe = part([1.1, 0.34, 0.12], hazard, [n * 2.9, 0.75, 4.86]);
    stripe.rotation.z = 0.7;
  }
  for (const x of [-4.6, 4.6]) {
    const ram = prop(set, new THREE.CylinderGeometry(0.7, 0.7, 40, 14), steel);
    ram.position.set(x, 29, 0);
    press.add(ram);
  }
  const shaft = prop(
    set,
    new THREE.CylinderGeometry(1.9, 1.9, 40, 18),
    dull("#2b2740")
  );
  shaft.position.y = 29;
  press.add(block, face, edge, shaft);
  set.scene.add(press);
  const keys = [
    [0, BRACED],
    [0.3, { look: -0.3, nod: 0 }],
    [0.6, { look: 0.3, nod: 0 }],
    [0.95, { nod: -0.6, lean: -0.1, look: 0 }, "snap"],
    [
      1.1,
      {
        nod: -0.6,
        lean: -0.1,
        crouch: 0.2,
        right: [2.6, 0.1, 0.3],
        left: [2.6, 0.1, 0.3],
      },
      "snap",
    ],
    [SLAM + 0.05, { right: [0.6, 1.3, 0.3], left: [0.6, 1.3, 0.3] }],
  ] as const;
  const THIN = 0.13;
  return {
    end: 4.2,
    cues: [
      [0.75, "scan"],
      [SLAM, "boom"],
      [SLAM, "stomp"],
      [
        SLAM,
        () => {
          set.fx.burst(V(0, 0.3, 2), {
            dust: 46,
            spark: 50,
            smoke: 8,
            size: 1.6,
            isFlat: true,
          });
          set.fx.flash(0.55);
          set.fx.ring(V(0, 0.5, 0), 1.6);
          set.shake(2.6);
        },
      ],
      [2.0, "step"],
      [2.95, "pick"],
      [3.35, "wreck"],
      [3.35, () => thud(set, 1)(V(0, 0, 1))],
    ],
    step(t, dt) {
      const down = drop(t, 0.95, SLAM);
      const up = ease(t, 1.95, 2.7);
      const top = 13.6 * THIN;
      press.position.y = t < SLAM ? mix(34, top, down) : mix(top, 30, up);
      // Pressed, then it springs back a little, and wobbles.
      const squash =
        t < SLAM
          ? Math.min(1, Math.max(THIN, (press.position.y - 0.2) / 13.6))
          : THIN;
      const s = t - 2.3;
      const spring =
        s > 0 ? 0.1 * (1 - Math.exp(-s * 5) * Math.cos(s * 17)) : 0;
      a.pose(
        act(keys, t),
        {
          tall: squash + spring,
          spin: t > 2.5 && t < 3.3 ? 0.03 * Math.sin(t * 30) : 0,
        },
        t
      );
      a.step(dt);
      a.paint.power.value = t < 2.9 ? 1 : flicker(t, 2.9, 3.5);
      if (t > 2.6 && t < 3.6 && Math.sin(t * 21) > 0.9)
        set.fx.burst(V(0, 2, 2), { smoke: 2, spark: 4, size: 0.4 });
    },
    shot: (t) =>
      mixShot(
        FULL,
        { at: [0, 1.4, 0], tall: 10, wide: 15.5, yaw: 0.2, pitch: 0.24 },
        ease(t, 2.1, 2.9)
      ),
    light: (t) => ({
      expose:
        mix(1, 0.45, ease(t, 0.5, 1.05)) * (t > SLAM ? 1 / mix(1, 0.45, 1) : 1),
    }),
    dispose: () => undefined,
  };
};

/** A dot of light. It looks down at it. */
const sniped: Scene = (set, cast) => {
  const a = enter(set, cast, { yaw: 0 });
  const wounds = a.wound();
  wounds.heat.value = 0;
  const SHOT = 1.7;
  const spot = prop(
    set,
    new THREE.SphereGeometry(0.17, 12, 8),
    new THREE.MeshBasicMaterial({ color: "#ff2038" })
  );
  const ray = prop(
    set,
    new THREE.CylinderGeometry(0.025, 0.025, 1, 6)
      .rotateX(Math.PI / 2)
      .translate(0, 0, 0.5),
    glow("#ff2038", 0.5)
  );
  const bolt = prop(
    set,
    new THREE.CylinderGeometry(0.5, 0.5, 90, 12).rotateX(Math.PI / 2),
    glow("#ffffff")
  );
  spot.castShadow = ray.castShadow = bolt.castShadow = false;
  set.scene.add(spot, ray, bolt);
  const eye = V(17, 22, 34);
  const keys = [
    [0, BRACED],
    [0.5, { ...BRACED, look: 0.3 }],
    [
      0.95,
      {
        look: 0,
        nod: 0.5,
        lean: 0.1,
        right: [0.1, 0.2, 0.4],
        left: [0.1, 0.2, 0.4],
      },
    ],
    [
      1.45,
      {
        look: 0,
        nod: 0.55,
        lean: 0.1,
        right: [0.1, 0.2, 0.4],
        left: [0.1, 0.2, 0.4],
      },
    ],
    [
      1.65,
      {
        look: 0.05,
        nod: -0.15,
        lean: 0.0,
        right: [0.3, 0.5, 1.2],
        left: [0.3, 0.5, 1.2],
      },
    ],
    [
      SHOT + 0.07,
      { nod: -0.4, lean: -0.22, right: [1.0, 0.3, 0.2], left: [1.0, 0.3, 0.2] },
      "snap",
    ],
    [
      2.2,
      { nod: 0.45, lean: 0.02, right: [0.1, 0.1, 0.2], left: [0.1, 0.1, 0.2] },
    ],
    [
      2.75,
      { nod: 0.45, lean: 0.02, right: [0.1, 0.1, 0.2], left: [0.1, 0.1, 0.2] },
    ],
  ] as const;
  const chest = V(0, 8.9, 2.5);
  return {
    end: 4.2,
    cues: [
      [0.2, "blip"],
      [0.95, "blip"],
      [SHOT, "lance"],
      [
        SHOT,
        () => {
          set.fx.flash(0.8);
          set.fx.burst(chest, {
            spark: 60,
            fire: 14,
            size: 0.7,
            push: [0, 0, -6],
          });
          set.fx.ring(chest, 0.7);
          set.shake(1.6);
          wounds.hole.value.set(0, 8.9, 0, 1.15);
          wounds.heat.value = 1;
        },
      ],
      [3.35, "boom"],
      [
        3.35,
        () => {
          for (const z of [-3, -8, -11])
            set.fx.burst(V(0, 0.2, z), {
              dust: 22,
              spark: 8,
              smoke: 4,
              size: 0.9,
              isFlat: true,
            });
          set.shake(1.8);
        },
      ],
    ],
    step(t, dt) {
      a.pose(
        act(keys, t),
        {
          tip: -1.5 * drop(t, 2.6, 3.35),
          pivot: -1.4,
          y: 1.5 * drop(t, 2.9, 3.35),
        },
        t
      );
      a.step(dt);
      const settle = ease(t, 0.3, 1.1);
      spot.position.set(
        mix(-2.6, 0, settle) + Math.sin(t * 7) * 0.1,
        mix(4.4, 8.9, settle) + Math.cos(t * 9) * 0.08,
        mix(1.5, 2.6, settle)
      );
      spot.visible = ray.visible = t > 0.2 && t < SHOT;
      ray.position.copy(spot.position);
      ray.lookAt(eye);
      ray.scale.set(1, 1, eye.distanceTo(spot.position));
      const lit = pulse(t, SHOT, 9);
      bolt.visible = lit > 0.02;
      bolt.position.copy(chest);
      bolt.lookAt(eye);
      bolt.scale.set(lit, lit, 1);
      if (t > SHOT) wounds.heat.value = Math.max(0.25, 1.1 - (t - SHOT) * 0.6);
      if (t > SHOT + 0.2 && t < 3 && Math.sin(t * 30) > 0.6)
        set.fx.burst(V(0, 9, 1.5), { smoke: 1, spark: 2, size: 0.3 });
      a.paint.power.value = t < SHOT ? 1 : flicker(t, SHOT, 2.6);
    },
    shot(t) {
      const close: Shot = {
        ...FULL,
        at: [0, 9, 0],
        tall: 11.5,
        wide: 9.5,
        yaw: 0.12,
      };
      return mixShot(
        mixShot(FULL, close, ease(t, 0.4, 1.1)),
        { ...FULL, at: [0, 5.5, -3], yaw: 0.45, pitch: 0.06 },
        ease(t, 2.3, 3.2)
      );
    },
    dispose: () => undefined,
  };
};

/** Its jets stick. Off it goes. */
const rocket: Scene = (set, cast) => {
  const a = enter(set, cast);
  const GO = 1.15;
  const star = prop(set, new THREE.PlaneGeometry(0.4, 12), glow("#ffffff"));
  const star2 = prop(set, new THREE.PlaneGeometry(12, 0.4), glow("#ffffff"));
  star.castShadow = star2.castShadow = false;
  const twinkle = new THREE.Group();
  twinkle.add(star, star2);
  twinkle.position.set(4, 27, -11);
  set.scene.add(twinkle);
  const flail = (t: number, s: number) =>
    [
      t,
      {
        crouch: 0,
        lean: -0.1,
        nod: -0.2,
        right: [1.5 + s, 0.9, 0.6],
        left: [1.5 - s, 0.9, 0.6],
        stepLeft: 1 + s,
        stepRight: 1 - s,
      },
    ] as const;
  const keys = [
    ...HIT.slice(0, 2),
    [
      0.6,
      {
        crouch: 0.5,
        lean: 0.3,
        nod: 0.3,
        look: 0.6,
        twist: 0.4,
        right: [0.3, 0.3, 0.8],
        left: [0.3, 0.3, 0.8],
      },
    ],
    [
      GO,
      {
        crouch: 0.9,
        lean: 0.1,
        nod: -0.1,
        look: 0.2,
        right: [0.3, 0.6, 0.9],
        left: [0.3, 0.6, 0.9],
      },
    ],
    flail(GO + 0.15, 0.8),
    flail(GO + 0.3, -0.8),
    flail(GO + 0.45, 0.8),
    flail(GO + 0.6, -0.8),
    flail(GO + 0.75, 0.8),
    flail(GO + 0.9, -0.8),
    flail(GO + 1.05, 0.8),
  ] as const;
  const way = (t: number) => {
    const s = Math.max(0, t - GO);
    return {
      x: Math.sin(s * 5) * 2.6 * Math.min(1, s * 2) + s * 1.2,
      y: s * 6 + s * s * 9,
      z: -s * 5,
    };
  };
  return {
    end: 4,
    cues: [
      [0.02, "walkerHit"],
      [0.02, () => lastBlow(set, a)],
      [0.55, "charge"],
      [GO, "eject"],
      [
        GO,
        () => {
          set.fx.burst(V(0, 0.4, -1), {
            fire: 30,
            smoke: 12,
            dust: 30,
            spark: 30,
            size: 1.1,
            isFlat: true,
          });
          set.shake(1.5);
        },
      ],
      [3.1, "link"],
    ],
    step(t, dt) {
      const at = way(t);
      const s = Math.max(0, t - GO);
      const shake = t > 0.5 && t < GO ? 0.06 * Math.sin(t * 80) : 0;
      a.pose(
        act(keys, t),
        {
          x: at.x + shake,
          y: at.y,
          z: at.z,
          side: -Math.sin(s * 5 + 0.6) * 0.35 * Math.min(1, s * 2),
          spin: s * s * 2.4,
        },
        t
      );
      a.root.visible = t < 3;
      a.step(dt);
      if (t > 0.5 && t < 2.9) {
        const back = a.where(a.parts.waist, 1.2);
        back.z -= 1.8;
        set.fx.burst(back, {
          fire: t > GO ? 3 : 1,
          smoke: Math.sin(t * 70) > 0.4 ? 1 : 0,
          spark: t > GO ? 1 : 2,
          size: t > GO ? 0.62 : 0.34,
          push: [0, -13, -2],
        });
      }
      const ting = t < 3.05 ? 0 : Math.sin(Math.PI * clamp((t - 3.05) / 0.6));
      twinkle.scale.setScalar(ting * 0.75 + 1e-4);
      twinkle.rotation.z = (t - 3) * 1.4;
    },
    shot(t) {
      const up = ease(t, GO + 0.1, 2.7);
      return mixShot(
        FULL,
        {
          ...FULL,
          at: [1.4, 19, -4],
          tall: 22,
          wide: 13,
          yaw: 0.08,
          pitch: -0.3,
        },
        up
      );
    },
    dispose: () => undefined,
  };
};

export const SCENES = {
  timber,
  headless,
  cut,
  pieces,
  knees,
  meltdown,
  walkaway,
  flag,
  claw,
  dust,
  flat,
  sniped,
  rocket,
} satisfies Record<string, Scene>;

export type SceneId = keyof typeof SCENES;

export const playScene = (id: SceneId, set: Set3D, cast: Cast): Script =>
  SCENES[id](set, cast);
