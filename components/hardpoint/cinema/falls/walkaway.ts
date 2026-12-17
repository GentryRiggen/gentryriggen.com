import * as THREE from "three";
import { makePilot } from "../actor";
import { seeded } from "../fx";
import { beam, prop } from "../props";
import { clamp, ease, mix, pulse } from "../stage";
import { enter, flicker, type Scene, V } from "./helpers";

/**
 * The pilot walks away and doesn't look round (0.53.0, shot again in
 * 0.58.1): a low camera that stays where it is, a dark shape coming at it
 * out of the light, a trigger held up, and the Walker going up behind them
 * in slow motion.
 */

const BLOW = 1.55;
const END = 4.5;
/** Slow motion, once the blast has filled the hall. */
const SLOW = 0.36;
const pace = (t: number) => 1 - (1 - SLOW) * ease(t, BLOW + 0.12, BLOW + 0.4);

/** Strides a second, and how far one takes them, in the Walker's units. */
const STRIDES = 0.92;
const STRIDE_LONG = 1.95;
const FROM_Z = 4.4;

/** The right arm out a little, turned so the elbow folds up and out. */
const ARM_UP = new THREE.Quaternion().setFromEuler(
  new THREE.Euler(0, 1.25, 0.62, "ZYX")
);
const FORE_UP = new THREE.Quaternion().setFromEuler(
  new THREE.Euler(-1.95, 0, 0)
);

const FIRE = new THREE.Color("#ff7a1e");

/** Soft light, brightest in the middle. */
function softDisc(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  if (g) {
    const fill = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    fill.addColorStop(0, "#fff");
    fill.addColorStop(0.35, "rgba(255,255,255,.5)");
    fill.addColorStop(0.7, "rgba(255,255,255,.12)");
    fill.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = fill;
    g.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(c);
}

/** A shadow thrown at the camera: it widens and fades as it goes. */
function longShadow(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 128;
  const g = c.getContext("2d");
  if (g) {
    for (let y = 0; y < 128; y++) {
      const n = y / 127;
      const wide = 7 + n * 20;
      const row = g.createLinearGradient(32 - wide, 0, 32 + wide, 0);
      const dark = `rgba(0,0,0,${(1 - n) ** 0.7})`;
      row.addColorStop(0, "rgba(0,0,0,0)");
      row.addColorStop(0.3, dark);
      row.addColorStop(0.7, dark);
      row.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = row;
      g.fillRect(0, y, 64, 1);
    }
  }
  return new THREE.CanvasTexture(c);
}

/** Almost black, with the light behind it catching its edges. */
function silhouette(rim: { value: THREE.Color }): THREE.Material {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
  m.onBeforeCompile = (s) => {
    s.uniforms.uRim = rim;
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uRim;")
      .replace(
        "#include <opaque_fragment>",
        `float edge = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition)));
        float lit = clamp(reflectedLight.directDiffuse.r, 0., 1.);
        vec3 col = vec3(.002, .0015, .006) + lit * vec3(.006, .005, .014);
        col += uRim * smoothstep(.62, 1., edge);
        gl_FragColor = vec4(col, smoothstep(.7, 1., edge) * .25);`
      );
  };
  m.customProgramCacheKey = () => "hp-silhouette";
  return m;
}

export const walkaway: Scene = (set, cast) => {
  const a = enter(set, cast, { isBrittle: true, yaw: -0.12 });
  const pilot = makePilot(cast.who, a.faction, a.neon);
  set.keep(pilot);
  set.scene.add(pilot.root);

  const rim = { value: new THREE.Color() };
  const dark = silhouette(rim);
  set.keep(dark);
  pilot.root.traverse((k) => {
    if (!(k instanceof THREE.Mesh) || Array.isArray(k.material)) return;
    // Their visor stays lit.
    if (k.material.name !== "neon" && k.material.name !== "hot")
      k.material = dark;
  });

  // The trigger, in the hand they hold up.
  const bulb = prop(
    set,
    new THREE.SphereGeometry(0.17, 10, 8),
    new THREE.MeshBasicMaterial({ color: "#ff2a1a" })
  );
  bulb.castShadow = false;
  bulb.position.set(0, -0.42, 0.06);
  pilot.joints.rA.c.add(bulb);

  // The blast lights the air behind them and the floor in front.
  const disc = softDisc();
  set.keep(disc);
  const lit = (w: number, h: number) => {
    const paint = beam(FIRE, 0);
    paint.map = disc;
    const mesh = prop(set, new THREE.PlaneGeometry(w, h), paint);
    mesh.castShadow = mesh.receiveShadow = false;
    set.scene.add(mesh);
    return { mesh, paint };
  };
  const air = lit(30, 30);
  air.mesh.position.set(0, 5.5, -4);
  const floor = lit(30, 70);
  floor.mesh.rotation.x = -Math.PI / 2;
  floor.mesh.position.set(0, 0.05, 8);
  const shade = longShadow();
  set.keep(shade);
  const shadow = prop(
    set,
    new THREE.PlaneGeometry(4.4, 20).translate(0, -9.7, 0),
    new THREE.MeshBasicMaterial({
      map: shade,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  shadow.castShadow = shadow.receiveShadow = false;
  shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = 1;
  set.scene.add(shadow);

  const slump = {
    crouch: 0.9,
    lean: 0.4,
    nod: 0.6,
    right: [0.5, 0.06, 0.1],
    left: [0.5, 0.06, 0.1],
  } as const;

  let walked = 0.1;
  let smoulder = 0;
  const roll = seeded(915);

  return {
    end: END,
    pace,
    cues: [
      [0.45, "step"],
      [1, "step"],
      [1.2, "charge"],
      [BLOW, "boom"],
      [
        BLOW,
        () => {
          const core = V(0, 6.5, 0);
          const { head, leftFoot, rightFoot } = a.parts;
          for (const part of [...a.chunks, head, leftFoot, rightFoot]) {
            const from = new THREE.Box3()
              .setFromObject(part)
              .getCenter(V(0, 0, 0))
              .sub(core);
            if (!Number.isFinite(from.length())) continue;
            const push = 15 / (from.length() * 0.28 + 1);
            from.normalize();
            // Up, out and back: nothing lands on the one walking away.
            a.toss(part, {
              v: [
                (from.x + Math.sign(from.x || 1) * 0.35) * push * 1.5 +
                  (roll() - 0.5) * 4,
                Math.abs(from.y) * push + 8 + roll() * 9,
                -2 - roll() * 5,
              ],
              spin: [
                (roll() - 0.5) * 8,
                (roll() - 0.5) * 8,
                (roll() - 0.5) * 8,
              ],
            });
          }
          set.fx.flash(0.55);
          set.fx.burst(core, { fire: 70, smoke: 14, spark: 130, size: 1.5 });
          set.fx.burst(V(0, 2, 0), { fire: 40, dust: 30, size: 1.3 });
          set.shake(1.2);
        },
      ],
      [BLOW + 0.12, "wreck"],
      [2.9, "step"],
      [3.9, "step"],
    ],
    step(t, dt) {
      const slow = dt * pace(t);
      a.pose(slump, {}, t);
      a.step(slow);
      a.paint.power.value = t < BLOW ? flicker(t, 0, 1.35) * 0.8 : 0.35;

      walked += slow * STRIDES;
      pilot.pose(walked * Math.PI * 2, "walk");
      // Up with the trigger; down again once it has done its work.
      const up = ease(t, 0.45, 1.05) * (1 - ease(t, BLOW + 0.25, BLOW + 1.1));
      const { a: arm, b: fore } = pilot.joints.rA;
      arm.quaternion.slerp(ARM_UP, up);
      fore.quaternion.slerp(FORE_UP, up);
      bulb.visible =
        up > 0.2 && t < BLOW && Math.sin((t - 0.5) ** 2 * 34) > -0.1;
      const z = FROM_Z + walked * STRIDE_LONG;
      pilot.root.position.set(0, 0.02, z);

      const blast = pulse(t, BLOW, 0.75);
      const waver = 1 + 0.1 * Math.sin(t * 31) + 0.07 * Math.sin(t * 47);
      rim.value
        .set(a.neon)
        .multiplyScalar(0.5)
        .lerp(FIRE, clamp(blast * 4))
        .multiplyScalar(1 + blast * 2.2 * waver);
      air.paint.opacity = blast * 0.34 * waver;
      floor.paint.opacity = blast * 0.42 * waver;
      shadow.position.set(0, 0.07, z);
      shadow.material = Object.assign(shadow.material, {
        opacity: clamp(blast * 3) * 0.95,
      });

      // It keeps burning where it stood.
      if (t < BLOW + 0.15) return;
      smoulder += slow;
      while (smoulder > 0.012) {
        smoulder -= 0.012;
        const x = (roll() - 0.5) * 12;
        set.fx.burst(V(x, roll() * 2.5, -2 - roll() * 2), {
          fire: 1,
          smoke: roll() > 0.72 ? 1 : 0,
          spark: roll() > 0.6 ? 1 : 0,
          size: 0.55 + roll() * 0.75 * (1 - Math.abs(x) / 8),
          push: [0, 6 + roll() * 5, 0],
        });
      }
    },
    shot(t) {
      // Low, and closing in on them while they close in on you.
      const n = ease(t, BLOW - 0.2, END + 0.3);
      return {
        at: [0, mix(5.7, 3.3, n), mix(4.5, 7, n)],
        tall: mix(14.4, 7.4, n),
        wide: mix(8.6, 4.2, n),
        yaw: 0,
        pitch: -0.1,
      };
    },
    light: (t) => ({
      expose: 1 + 0.5 * pulse(t, BLOW, 2),
      glow: 1 + 0.6 * pulse(t, BLOW, 2),
    }),
    dispose: () => undefined,
  };
};
