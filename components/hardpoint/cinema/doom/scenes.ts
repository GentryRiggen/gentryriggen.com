import * as THREE from "three";
import { makeWalker } from "../actor";
import { type Key, play } from "../../matchup/wakePoses";
import type { Set3D, Shot } from "../stage";
import { clamp, drop, ease, mix, mixShot, pulse } from "../stage";
import { seeded } from "../fx";
import type { Cast } from "../falls/helpers";
import type { DoomScript } from "./doomStage";

/**
 * How a Walker goes (0.66.0, the Reset): in two parts, with weight and no
 * jokes. The killing blow, a freeze and the music gone; then it is doomed
 * (sparks, it staggers or kneels or sags, smoke, the camera closes and the
 * colour leaves everything but it); then its core goes (a white flash, a
 * shockwave, the pieces); and the wreck is held for a beat in the land,
 * embers drifting. Three ways to be doomed and three ways for a core to
 * go, so it doesn't repeat.
 */

export type Doom = "stagger" | "kneel" | "sag";
export type Core = "flash" | "pillar" | "implode";
export type DoomId = `${Doom}-${Core}`;

export const DOOMS: readonly Doom[] = ["stagger", "kneel", "sag"];
export const CORES: readonly Core[] = ["flash", "pillar", "implode"];

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** The blow lands at 0; the world holds still from HOLD_AT for HOLD. */
const HOLD_AT = 0.07;
const HOLD = 0.32;
/** The film's own time, with the freeze taken out. */
const story = (t: number) =>
  t < HOLD_AT ? t : t < HOLD_AT + HOLD ? HOLD_AT : t - HOLD;

/** Its core goes this long into the story. */
const CORE_AT: Readonly<Record<Doom, number>> = {
  stagger: 2.7,
  kneel: 2.9,
  sag: 2.6,
};
/** How long the wreck is held after. */
const AFTER = 2.1;

const BRACED = {
  crouch: 0.2,
  lean: 0.06,
  right: [0.1, 0.14, 0.5],
  left: [0.1, 0.14, 0.5],
} as const;

/** The blow lands: thrown back. */
const HIT: readonly Key[] = [
  [0, BRACED],
  [
    0.14,
    {
      lean: -0.26,
      nod: -0.28,
      crouch: 0.3,
      roll: 0.06,
      right: [-0.45, 0.45, 0.6],
      left: [-0.3, 0.6, 0.7],
    },
    "snap",
  ],
];

const POSES: Readonly<Record<Doom, readonly Key[]>> = {
  // It staggers back a step, lists to one side, and stays up, just.
  stagger: [
    ...HIT,
    [
      0.7,
      {
        lean: 0.08,
        nod: 0.2,
        roll: -0.1,
        crouch: 0.32,
        right: [0.2, 0.2, 0.3],
        left: [0.1, 0.5, 0.5],
        stepRight: 0.4,
      },
    ],
    [
      1.3,
      {
        lean: -0.06,
        roll: 0.16,
        nod: 0.1,
        crouch: 0.38,
        twist: 0.12,
        right: [0.3, 0.05, 0.15],
        left: [0.0, 0.3, 0.4],
        stepLeft: 0.35,
      },
    ],
    [
      2.0,
      {
        lean: 0.12,
        roll: 0.22,
        nod: 0.32,
        crouch: 0.42,
        twist: 0.1,
        right: [0.4, 0.02, 0.1],
        left: [0.2, 0.15, 0.2],
      },
    ],
  ],
  // Its legs give, and it goes down on its knees, head bowed.
  kneel: [
    ...HIT,
    [
      0.9,
      { lean: 0.05, nod: 0.1, right: [0.2, 0.3, 0.5], left: [0.2, 0.3, 0.5] },
    ],
    [
      1.4,
      { lean: 0.3, nod: 0.3, right: [0.35, 0.2, 0.2], left: [0.35, 0.2, 0.2] },
      "fall",
    ],
    [
      2.0,
      {
        lean: 0.14,
        nod: 0.05,
        right: [0.2, 0.14, 0.2],
        left: [0.2, 0.14, 0.2],
      },
    ],
    [
      2.6,
      { lean: 0.2, nod: 0.5, right: [0.3, 0.05, 0.1], left: [0.3, 0.05, 0.1] },
    ],
  ],
  // The power goes out of its arms first; it slumps where it stands.
  sag: [
    ...HIT,
    [
      0.8,
      { lean: 0.02, nod: 0.05, right: [0.1, 0.3, 0.4], left: [0.1, 0.3, 0.4] },
    ],
    [
      1.6,
      {
        lean: 0.18,
        nod: 0.35,
        crouch: 0.45,
        right: [0.2, 0.0, 0.05],
        left: [0.2, 0.0, 0.05],
      },
    ],
    [
      2.4,
      {
        lean: 0.28,
        nod: 0.6,
        crouch: 0.5,
        roll: -0.05,
        right: [0.28, -0.05, 0.02],
        left: [0.28, -0.05, 0.02],
      },
    ],
  ],
};

/** Standing in the land: wide, a little below its chest, the sky behind. */
const WIDE: Shot = {
  at: [0, 9.5, 0],
  tall: 30,
  wide: 18,
  yaw: 0.3,
  pitch: 0.02,
};
/** In close on it, at the core. */
const CLOSE: Shot = {
  at: [0, 8.2, 0],
  tall: 15,
  wide: 11,
  yaw: 0.16,
  pitch: -0.04,
};
/** The wreck held: back out a little. */
const HELD: Shot = {
  at: [0, 7, 0],
  tall: 24,
  wide: 16,
  yaw: 0.24,
  pitch: 0.06,
};

const glow = (color: THREE.ColorRepresentation, opacity = 1) =>
  new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

export function playDoom(id: DoomId, set: Set3D, cast: Cast): DoomScript {
  const [doom, core] = id.split("-") as [Doom, Core];
  const walker = makeWalker({ ...cast, yaw: 0.12, isBrittle: true });
  set.scene.add(walker.root);
  set.keep(walker);
  const keys = POSES[doom];
  const at = CORE_AT[doom];
  /** Real time of a story moment, after the freeze. */
  const real = (s: number) => (s <= HOLD_AT ? s : s + HOLD);
  const BLOW = real(at);
  const roll = seeded(id.length * 97 + at * 13);
  const heart = () => walker.where(walker.parts.waist, 2.2);

  // The beam that goes up from the core, and the light that gathers in.
  const beamGeo = new THREE.CylinderGeometry(0.9, 1.4, 60, 24, 1, true);
  beamGeo.translate(0, 30, 0);
  const beamMat = glow("#ffffff", 0);
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.visible = false;
  set.scene.add(beam);
  const coreGeo = new THREE.SphereGeometry(1, 24, 16);
  const coreMat = glow(set.neon, 0);
  const ball = new THREE.Mesh(coreGeo, coreMat);
  ball.visible = false;
  set.scene.add(ball);
  for (const k of [beamGeo, beamMat, coreGeo, coreMat]) set.keep(k);

  // The killing blow: a laser, crisp and white with a soft glow, held
  // through the freeze.
  const laserGeo = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true);
  laserGeo.translate(0, 0.5, 0);
  laserGeo.rotateX(Math.PI / 2);
  const laserCore = glow("#ffffff", 0);
  const laserHalo = glow(set.neon, 0);
  const shotFrom = V(-34, 26, 46);
  const laser = new THREE.Group();
  const coreBeam = new THREE.Mesh(laserGeo, laserCore);
  const haloBeam = new THREE.Mesh(laserGeo, laserHalo);
  laser.add(coreBeam, haloBeam);
  set.scene.add(laser);
  for (const k of [laserGeo, laserCore, laserHalo]) set.keep(k);
  const LASER_OFF = HOLD_AT + HOLD + 0.18;

  const blowApart = (upward: number, push: number) => {
    const c = heart();
    for (const part of [...walker.chunks, walker.parts.head]) {
      const from = new THREE.Box3()
        .setFromObject(part)
        .getCenter(V(0, 0, 0))
        .sub(c);
      if (!Number.isFinite(from.length())) continue;
      const k = push / (from.length() * 0.3 + 1);
      from.normalize();
      walker.toss(part, {
        v: [
          from.x * k + (roll() - 0.5) * 5,
          from.y * k * 0.8 + upward + roll() * 6,
          from.z * k + 2 + roll() * 6,
        ],
        spin: [(roll() - 0.5) * 9, (roll() - 0.5) * 9, (roll() - 0.5) * 9],
        bounce: 0.3,
      });
    }
  };

  const goes = () => {
    const c = heart();
    set.fx.flash(core === "implode" ? 1 : 0.9);
    set.fx.ring(V(c.x, 0.4, c.z), 1.8);
    set.fx.ring(c, 1.0);
    set.fx.burst(c, {
      fire: core === "pillar" ? 60 : 100,
      smoke: 14,
      spark: 130,
      size: core === "implode" ? 1.9 : 1.6,
    });
    blowApart(core === "pillar" ? 14 : 6, core === "implode" ? 36 : 28);
    set.shake(2.4);
  };

  const cues: [number, DoomScript["cues"][number][1]][] = [
    [0.01, "walkerHit"],
    [
      0.01,
      () => {
        const c = heart();
        c.z += 2.4;
        set.fx.burst(c, { fire: 10, smoke: 5, spark: 34, size: 0.55 });
        set.shake(0.7);
      },
    ],
    [real(doom === "kneel" ? 1.4 : 0.7), "stomp"],
    [real(1.2), "blip"],
    [
      BLOW - (core === "pillar" ? 0.55 : core === "implode" ? 0.5 : 0.35),
      core === "implode" ? "dropout" : "charge",
    ],
    [BLOW, "boom"],
    [BLOW, goes],
    [BLOW + 0.14, "wreck"],
    [
      BLOW + 0.16,
      () =>
        set.fx.burst(V(0, 5, 1.5), { fire: 30, smoke: 16, spark: 40, size: 1 }),
    ],
  ];
  if (doom === "kneel")
    cues.push([
      real(1.4),
      () => {
        set.fx.burst(V(0, 0.2, 1.4), {
          dust: 40,
          spark: 10,
          size: 1,
          isFlat: true,
        });
        set.shake(1.2);
      },
    ]);

  const end = BLOW + AFTER;

  return {
    end,
    cues,
    step(t, dt) {
      const s = story(t);
      const isFrozen = s === HOLD_AT && t > HOLD_AT;
      const tremble = ease(s, 0.5, at) * 0.035 * Math.sin(t * 80);
      walker.pose(
        play(keys, Math.min(s, at)),
        {
          x: tremble,
          side: tremble * 0.3,
          kneel: doom === "kneel" ? drop(s, 1.0, 1.4) : 0,
          z: doom === "kneel" ? 0.6 * ease(s, 1.0, 1.4) : 0,
        },
        s
      );
      if (!isFrozen) walker.step(dt);
      // Its lights fail, then flare as the core goes.
      const failing = s > 1.0 && Math.sin(s * s * 40) < -0.4 ? 0.25 : 1;
      walker.paint.power.value =
        t < BLOW
          ? failing * (1 + 2.5 * ease(s, at - 0.6, at))
          : mix(1.4, 0.12, ease(t, BLOW, BLOW + 1.2));
      // Doomed: sparks and smoke from its wounds.
      if (t < BLOW && s > 0.3 && !isFrozen) {
        if (Math.sin(t * 47) > 0.55) {
          const c = heart();
          c.x += (roll() - 0.5) * 3;
          c.y += (roll() - 0.3) * 3;
          c.z += 1.5;
          set.fx.burst(c, { spark: 4, smoke: 1, size: 0.35 });
        }
      }
      // The wreck burns low: embers up into the wind.
      if (t > BLOW + 0.4 && Math.sin(t * 19) > 0.72)
        set.fx.burst(V((roll() - 0.5) * 5, 1.2, (roll() - 0.5) * 3), {
          fire: 1,
          smoke: 1,
          spark: 2,
          size: 0.35,
          push: [2.5, 1.5, 0],
        });
      // The core: a pillar of light, or the light pulled in, then gone.
      const c = heart();
      const lit = t < LASER_OFF ? 1 - ease(t, LASER_OFF - 0.18, LASER_OFF) : 0;
      laser.visible = lit > 0.01;
      if (laser.visible) {
        const hit = c.clone();
        hit.z += 1.6;
        laser.position.copy(shotFrom);
        laser.lookAt(hit);
        const long = shotFrom.distanceTo(hit);
        const thin = Math.min(1, t / 0.04);
        coreBeam.scale.set(0.09 * thin, 0.09 * thin, long);
        haloBeam.scale.set(0.42 * thin, 0.42 * thin, long);
        laserCore.opacity = lit;
        laserHalo.opacity = 0.45 * lit;
      }
      if (core === "pillar") {
        const n = ease(t, BLOW - 0.55, BLOW - 0.05);
        const gone = 1 - ease(t, BLOW + 0.05, BLOW + 0.9);
        beam.visible = n * gone > 0.01;
        beam.position.set(c.x, c.y, c.z);
        beam.scale.set(0.2 + n * 0.9, 1, 0.2 + n * 0.9);
        beamMat.opacity = 0.9 * n * gone;
        beamMat.color.set(t < BLOW ? set.neon : "#ffffff");
      } else {
        const gather = core === "implode" ? ease(t, BLOW - 0.5, BLOW) : 0;
        const n =
          core === "implode"
            ? gather
            : ease(t, BLOW - 0.35, BLOW) * (t < BLOW ? 1 : 0);
        const after = pulse(t, BLOW, 9);
        ball.visible = n + after > 0.02;
        ball.position.copy(c);
        ball.position.z += 1.2;
        const r = core === "implode" ? mix(4.5, 0.6, gather) : 0.6 + n * 1.8;
        ball.scale.setScalar(t < BLOW ? r : 1.5 + (1 - after) * 4);
        coreMat.opacity = t < BLOW ? 0.85 * n : 0.45 * after;
        coreMat.color.set(t < BLOW ? set.neon : "#ffffff");
      }
    },
    shot: (t) => {
      const s = story(t);
      if (t < BLOW) return mixShot(WIDE, CLOSE, ease(s, 0.25, at));
      return mixShot(CLOSE, HELD, ease(t, BLOW + 0.1, BLOW + 1.6));
    },
    light: (t) => ({
      expose: t < BLOW ? 1 : mix(1.8, 0.85, ease(t, BLOW, BLOW + 0.8)),
    }),
    // The freeze: the fire stops in the air.
    pace: (t) =>
      t > HOLD_AT && t < HOLD_AT + HOLD
        ? 0.03
        : t < BLOW + 0.25 && t > BLOW
          ? 0.5
          : 1,
    look: (t) => {
      const s = story(t);
      const drain =
        t < BLOW
          ? ease(s, 0.35, 1.6) * 0.85
          : mix(0.85, 0.55, ease(t, BLOW + 0.6, end));
      const zoom =
        t < BLOW
          ? 1 + 0.1 * ease(s, 0.25, at)
          : mix(1.1, 1.06, ease(t, BLOW, end));
      return { drain: clamp(drain), zoom };
    },
    feet: () =>
      t0(walker.root)
        ? V(walker.root.position.x, 0, walker.root.position.z)
        : null,
    dispose: () => undefined,
  };
}

/** Whether the body still stands on the ground at all. */
const t0 = (root: THREE.Object3D) => root.visible;
