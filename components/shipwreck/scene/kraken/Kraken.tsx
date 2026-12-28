"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Color, Euler, Matrix4, Quaternion, Vector3 } from "three";
import { cannonSound } from "@/lib/shipwreck/cannons/store";
import {
  alongArm,
  armRadius,
  armShapes,
  armSide,
  bendArm,
  DEEP,
  KNOTS,
  type ArmShapes,
} from "@/lib/shipwreck/kraken/arms";
import {
  ARM_COUNT,
  armPose,
  dragsAt,
  FIRST_ARM_S,
  gripOf,
  newFight,
  SLAP_AT_S,
  stepFight,
  strikeArm,
  type ArmPose,
  type ArmSide,
  type Fight,
} from "@/lib/shipwreck/kraken/fight";
import { KRAKEN_TIMES } from "@/lib/shipwreck/kraken/run";
import {
  heldOf,
  krakenShipOf,
  type Grip,
  type Held,
} from "@/lib/shipwreck/kraken/ships";
import { sayKraken } from "@/lib/shipwreck/kraken/store";
import { fightLine, lostLine } from "@/lib/shipwreck/kraken/words";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { KIND, Puffs } from "../revenge/puffs";
import type { KrakenRuntime, SceneRuntime } from "../runtime";
import { KrakenArms } from "./armMesh";
import { krakenBody } from "./krakenBody";
import { KrakenSea } from "./krakenSea";

/**
 * The kraken round a ship (README, "The kraken"; which ships, and how big
 * it is for each: `lib/shipwreck/kraken/ships.ts`): its shadow, its arms
 * and the sea about them. The rules and the arms' curves
 * are `lib/shipwreck/kraken/`; this plays the fight on the run's own time
 * (a pause freezes it), draws it, and says how it rocks her
 * (`runtime.kraken.sway`, read by the ship's rig in the next frame).
 *
 * In the run it is lost to, the arms are only a matter of the shown time,
 * so the timeline can be scrubbed.
 */
interface KrakenProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  isLow: boolean;
  reducedMotion: boolean;
}

/** The point of an arm her guns aim at: where it arches up to her rail. */
const AIM_I = DEEP + 13;

function smooth(u: number): number {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
}

interface Live {
  fight: Fight;
  shapes: ArmShapes[];
  sides: ArmSide[];
  /** The shown time last frame, and which run it was. */
  t: number;
  run: "fight" | "lost" | null;
  /** How each arm stood when the fight was lost. */
  from: ArmPose[];
  sway: { roll: number; pitch: number; heave: number };
  held: boolean[];
  poses: ArmPose[];
  groans: number;
}

function fresh(
  grips: readonly Grip[],
  her: Held
): Pick<Live, "fight" | "shapes" | "sides" | "from" | "held"> {
  const fight = newFight(1 + Math.floor(Math.random() * 9000));
  return {
    fight,
    shapes: fight.arms.map((_, i) => armShapes(grips, her, i, fight.mirror)),
    sides: fight.arms.map((_, i) => armSide(grips, i, fight.mirror)),
    from: [],
    held: fight.arms.map(() => false),
  };
}

export default function Kraken({
  store,
  runtime,
  spec,
  isLow,
  reducedMotion,
}: KrakenProps) {
  const it = krakenShipOf(spec.id);
  if (!it) throw new Error(`No kraken for ${spec.id}`);
  const her = useMemo(() => heldOf(spec), [spec]);
  /** How big it all is, and how much slower things that size move. */
  const size = her.k;
  const pace = Math.sqrt(size);
  const parts = useMemo(
    () => ({
      arms: new KrakenArms(),
      sea: new KrakenSea(size),
      body: krakenBody(),
      puffs: new Puffs(isLow ? 700 : 1500),
    }),
    [isLow, size]
  );
  useEffect(() => {
    const { arms, sea, body, puffs } = parts;
    body.group.scale.setScalar(size);
    puffs.points.name = "kraken-puffs";
    (puffs.material.uniforms.uLight.value as Color).setRGB(0.62, 0.64, 0.62);
    (puffs.material.uniforms.uShade.value as Color).setRGB(0.3, 0.33, 0.35);
    const list = runtime.noMirror;
    const mine = [sea.mesh, puffs.points];
    list.push(...mine);
    return () => {
      for (const o of mine) {
        const i = list.indexOf(o);
        if (i >= 0) list.splice(i, 1);
      }
      arms.dispose();
      sea.dispose();
      body.dispose();
      puffs.dispose();
    };
  }, [parts, runtime, size]);

  const live = useRef<Live | null>(null);
  const shared = useMemo<KrakenRuntime>(
    () => ({
      fight: null,
      sway: { roll: 0, pitch: 0, heave: 0 },
      aims: Array.from({ length: ARM_COUNT }, () => ({
        x: 0,
        y: 0,
        z: -50,
        side: 1 as const,
      })),
      struck: () => {},
      hasFired: false,
    }),
    []
  );
  useEffect(() => {
    runtime.kraken = shared;
    return () => {
      runtime.kraken = null;
      sayKraken(null);
    };
  }, [runtime, shared]);

  const k = useMemo(
    () => ({
      p: new Float32Array(KNOTS * 3),
      ins: new Float32Array(KNOTS * 3),
      full: new Matrix4(),
      level: new Matrix4(),
      q: new Quaternion(),
      e: new Euler(),
      at: new Vector3(),
      one: new Vector3(1, 1, 1),
      a: new Vector3(),
      b: new Vector3(),
      radius: Float32Array.from(
        { length: KNOTS },
        (_, i) => size * armRadius(alongArm(i))
      ),
    }),
    [size]
  );

  useFrame((state, delta) => {
    const s = store.getState();
    const body = runtime.frame?.bodies[0];
    const now = state.clock.elapsedTime;
    const { arms, sea, puffs, body: beast } = parts;
    const h = state.size.height * state.viewport.dpr;
    const fov = "fov" in state.camera ? (state.camera.fov as number) : 42;
    puffs.frame(now, (size * h) / (2 * Math.tan((fov * Math.PI) / 360)));
    const diving = runtime.dive !== null;
    const run = s.kraken;
    const shown = !!body && !!run && !diving;
    arms.mesh.visible = shown;
    sea.mesh.visible = shown && !runtime.underwater;
    beast.group.visible = shown;
    if (diving) puffs.points.visible = false;
    if (!body || !run) return;

    // ------------------------------------------------------------ the clock
    let l = live.current;
    const isNew =
      !l || (run === "fight" && (l.run !== "fight" || s.t < l.t - 0.05));
    if (!l || isNew) {
      l = {
        ...fresh(it.grips, her),
        t: s.t,
        run,
        sway: { roll: 0, pitch: 0, heave: 0 },
        poses: [],
        groans: 0,
      };
      live.current = l;
      shared.hasFired = false;
      // (Scrubbed into the middle of it: it is as far along.)
      if (run === "fight") l.fight.clock = s.t;
    }
    if (run === "lost" && l.run === "fight") l.from = l.poses.slice();
    const dt = s.playing ? Math.min(0.1, delta) * Math.min(1, s.speed) : 0;
    l.run = run;
    l.t = s.t;
    const f = l.fight;
    const splash = (
      x: number,
      y: number,
      n: number,
      up: number,
      wide: number
    ) => {
      // Drops thrown up and out, and the mist that hangs about them.
      for (let j = 0; j < (isLow ? n * 0.45 : n); j += 1) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random());
        const isMist = up > 4 && j % 4 === 0;
        puffs.add(
          isMist ? KIND.mist : KIND.drops,
          now + Math.random() * 0.15,
          pace * (isMist ? 1.2 + Math.random() * 1.2 : 0.35 + up * 0.17),
          x + size * Math.cos(a) * r * wide * 0.4,
          0.1,
          -y + size * Math.sin(a) * r * wide * 0.4,
          pace * Math.cos(a) * r * wide * (isMist ? 0.5 : 1),
          pace * up * (0.3 + 0.7 * Math.random()) * (isMist ? 0.55 : 1),
          pace * Math.sin(a) * r * wide * (isMist ? 0.5 : 1)
        );
      }
    };

    let clock: number;
    if (run === "fight") {
      const before = f.clock;
      const was = f.wonAt;
      const step = Math.max(dt, Math.min(s.t, KRAKEN_TIMES.hold) - f.clock);
      const how = step > 0 ? stepFight(f, step) : "on";
      clock = f.clock;
      if (how === "lost" && !s.krakenWon) {
        l.poses = f.arms.map((a) => armPose(a, clock));
        cannonSound("kraken-groan", 1);
        s.krakenTakes();
        return;
      }
      if (was === null) shared.fight = f;
      const crossed = (at: number) => before < at && clock >= at;
      if (crossed(2.6)) cannonSound("kraken-bubbles", 1);
      if (crossed(5.4) || crossed(FIRST_ARM_S + 7))
        cannonSound("kraken-groan", 0.8);
      sayKraken(fightLine(f, shared.hasFired, it.words.hint));
    } else {
      clock = 1000 + s.t;
      shared.fight = null;
      sayKraken(lostLine(s.t, s.track?.sankAtT ?? null, it.words.gone));
    }
    const sank = s.track?.sankAtT ?? null;
    /** 0 round her, 1 gone (the lost run, once she is well under). */
    const gone =
      run === "lost" && sank !== null ? smooth((s.t - sank + 2) / 4) : 0;

    // -------------------------------------------------------- her two frames
    // As she lies, and level (what is in the sea does not rock with her).
    k.full.compose(
      k.at.set(body.x, body.z, -body.y),
      k.q.setFromEuler(k.e.set(body.roll, body.yaw, -body.pitch, "YZX")),
      k.one
    );
    k.level.compose(
      k.at.set(body.x, body.z - shared.sway.heave, -body.y),
      k.q.setFromEuler(k.e.set(0, body.yaw, 0, "YZX")),
      k.one
    );

    // --------------------------------------------------------------- the arms
    const swayAmount = reducedMotion ? 0.3 : 1;
    let pullSide = 0;
    let pullAlong = 0;
    for (let i = 0; i < ARM_COUNT; i += 1) {
      const arm = f.arms[i];
      let pose: ArmPose;
      if (run === "fight") pose = armPose(arm, clock);
      else {
        const was = l.from[i];
        const late = 0.5 * arm.seed;
        pose = {
          rise:
            Math.max(
              was?.slap ? 0 : (was?.rise ?? 0),
              smooth((s.t - late) / 2)
            ) *
            (1 - gone),
          hold: Math.max(
            was?.slap ? 0 : (was?.hold ?? 0),
            smooth((s.t - 1.4 - late) / 2.6)
          ),
          slap: 0,
          flinch: 0,
        };
      }
      if (reducedMotion) pose.flinch *= 0.25;
      l.poses[i] = pose;
      bendArm(
        l.shapes[i],
        pose,
        reducedMotion ? clock * 0.5 : clock,
        arm.seed,
        swayAmount,
        size,
        k.p,
        k.ins
      );
      const side = l.sides[i];
      const away = pose.rise <= 0.001 ? 0 : 1 - gone;
      for (let n = 0; n < KNOTS; n += 1) {
        const j = n * 3;
        // Ship frame to three's axes.
        k.a.set(k.p[j], k.p[j + 2], -k.p[j + 1]);
        k.b.copy(k.a).applyMatrix4(k.level);
        const rigid = smooth((n - DEEP) / 14) * pose.hold;
        if (rigid > 0) {
          k.a.applyMatrix4(k.full);
          k.b.lerp(k.a, rigid);
        }
        // Lying on the sea, never in it.
        if (pose.slap > 0.6 && n > DEEP + 4) {
          const r = k.radius[n] * 0.35;
          const down = smooth((1 - pose.rise) * 3);
          if (down < 0.05 && k.b.y < r) k.b.y = r;
        }
        arms.set(
          i,
          n,
          k.b.x,
          k.b.y,
          k.b.z,
          k.radius[n] * away * (1 + 0.12 * pose.flinch),
          k.ins[j],
          k.ins[j + 2],
          -k.ins[j + 1]
        );
        if (n === DEEP) {
          const busy =
            pose.flinch +
            4 * pose.rise * (1 - pose.rise) +
            (pose.slap > 0 && pose.slap < 1 ? 1 : 0);
          sea.place(
            i,
            k.b.x,
            -k.b.z,
            Math.min(1, pose.rise * 3) *
              (1 - gone) *
              (body.z > -her.wl - 4.2 * size ? 1 : 0),
            Math.min(1, busy)
          );
        }
        if (n === AIM_I) {
          const aim = shared.aims[i];
          aim.x = k.b.x;
          aim.y = -k.b.z;
          aim.z = k.b.y;
          aim.side = side;
        }
      }
      pullSide += side * pose.hold;
      pullAlong += Math.sign(l.shapes[i].grip.p[KNOTS - 1][0]) * pose.hold;

      if (run !== "fight") continue;
      // What it does, heard and seen once.
      if (!arm.hasRisen && clock > arm.upAt + 0.5) {
        arm.hasRisen = true;
        if (clock - arm.upAt < 2) {
          const g = l.shapes[i].grip.p[DEEP];
          k.a.set(g[0], 0, -g[1]).applyMatrix4(k.level);
          splash(k.a.x, -k.a.z, 130, 10, 4.5);
          cannonSound("kraken-rise", 0.7);
        }
      }
      if (pose.hold > 0.93 && !l.held[i]) {
        l.held[i] = true;
        cannonSound("kraken-creak", 0.8);
        if (!reducedMotion) runtime.shake(0.22);
        const q = l.shapes[i].grip.p[DEEP + 34];
        k.a.set(q[0], q[2], -q[1]).applyMatrix4(k.full);
        for (let j = 0; j < (isLow ? 8 : 18); j += 1)
          puffs.add(
            KIND.wood,
            now + Math.random() * 0.2,
            pace * (1.4 + Math.random()),
            k.a.x,
            k.a.y,
            k.a.z,
            pace * (Math.random() - 0.5) * 6,
            pace * (2 + Math.random() * 4),
            pace * (Math.random() - 0.5) * 6
          );
      } else if (pose.hold < 0.5) l.held[i] = false;
      if (
        arm.hitAt !== null &&
        !arm.hasSlapped &&
        clock >= arm.hitAt + SLAP_AT_S
      ) {
        arm.hasSlapped = true;
        const flat = l.shapes[i].slap.p;
        for (let n = DEEP + 8; n < KNOTS; n += 9) {
          const q = flat[n];
          k.a.set(q[0], 0, -q[1]).applyMatrix4(k.level);
          splash(k.a.x, -k.a.z, 44, 12, 6);
        }
        cannonSound("kraken-slap", 1);
        if (!reducedMotion) runtime.shake(0.3);
      }
      // The sea running off it.
      if (pose.rise > 0.4 && pose.slap < 0.5 && Math.random() < 0.6) {
        const n = DEEP + 6 + Math.floor(Math.random() * (KNOTS - DEEP - 10));
        const j = n * 3;
        k.a.set(k.p[j], k.p[j + 2], -k.p[j + 1]).applyMatrix4(k.level);
        if (k.a.y > size)
          puffs.add(
            KIND.drops,
            now,
            Math.min(1.5 * pace, Math.sqrt(k.a.y / 4.9)),
            k.a.x,
            k.a.y - k.radius[n],
            k.a.z,
            0,
            0,
            0,
            0.3 * Math.random()
          );
      }
    }
    arms.send();

    // ------------------------------------------------------- how it rocks her
    const calm = reducedMotion ? 0.3 : 1;
    let roll = 0;
    let pitch = 0;
    let heave = 0;
    if (run === "fight") {
      const g = gripOf(f);
      const late = smooth(1 - (dragsAt(f) - clock) / 22) * g;
      roll =
        -0.026 * pullSide +
        calm *
          g *
          (0.05 * Math.sin(clock * 1.05) + 0.022 * Math.sin(clock * 2.3));
      pitch =
        0.008 * pullAlong + calm * g * 0.018 * Math.sin(clock * 0.8 + 1.3);
      heave = -0.45 * g - 0.5 * late + calm * g * 0.16 * Math.sin(clock * 1.3);
      // Each ball's jolt.
      for (const a of f.arms) {
        const since = clock - a.ballAt;
        if (since >= 0 && since < 4)
          roll -= 0.03 * calm * Math.exp(-since * 3) * Math.sin(since * 9);
      }
      // (The bigger she is, the less.)
      roll = it.rock * Math.max(-0.2, Math.min(0.2, roll));
      pitch *= it.rock;
      heave *= pace;
    }
    const ease = 1 - Math.exp(-(run === "lost" ? delta : dt) * 1.7);
    const w = shared.sway;
    w.roll += (roll - w.roll) * ease;
    w.pitch += (pitch - w.pitch) * ease;
    w.heave += (heave - w.heave) * ease;

    // ---------------------------------------------------------------- the sea
    const u = sea.mesh.material.uniforms;
    const wall = reducedMotion ? clock * 0.4 : now;
    u.uT.value = wall % 600;
    u.uHer.value.set(body.x / size, body.y / size);
    sea.mesh.position.set(body.x, 0.06, -body.y);
    const mirror = f.mirror;
    if (run === "fight") {
      // In from one quarter, under her, and there it stays.
      const come = smooth((clock - 1) / 7.5);
      const leaves = f.wonAt === null ? 0 : smooth((clock - f.wonAt - 2.5) / 6);
      const x = -62 * (1 - come) + 45 * leaves;
      const y = mirror * (30 * (1 - come) - 18 * leaves);
      const heading = -mirror * 0.42 * (1 - come * 0.6);
      u.uShadow.value.set(
        body.x / size + x,
        body.y / size + y,
        heading,
        smooth((clock - 0.6) / 2.5) * (1 - 0.35 * come) * (1 - leaves)
      );
      u.uBoil.value =
        smooth((clock - 2.2) / 2) *
        (1 - 0.6 * smooth((clock - 10) / 6)) *
        (1 - leaves);
      u.uWhirl.value = 0;
      beast.group.position.set(
        body.x + size * x,
        size * (-31 - 30 * leaves),
        -(body.y + size * y)
      );
      beast.group.visible = leaves < 1;
    } else {
      const down = smooth((-body.z - her.wl) / (9 * size));
      const after = sank === null ? 0 : smooth((s.t - sank - 3) / 14);
      u.uShadow.value.set(body.x / size, body.y / size, 0, 0.65 * (1 - down));
      u.uBoil.value = Math.max(0.5, down) * (1 - after);
      u.uWhirl.value = down * (1 - after) * (reducedMotion ? 0.6 : 1);
      beast.group.position.set(body.x, size * (-31 - s.t * 1.1), -body.y);
      beast.group.visible = s.t < 14;
      // Bubbles over her as she goes.
      if (s.playing && down > 0.05 && after < 0.6 && Math.random() < 0.5) {
        const a = Math.random() * Math.PI * 2;
        const r = 12 * size * Math.sqrt(Math.random());
        splash(
          body.x + Math.cos(a) * r,
          body.y + Math.sin(a) * r * 0.5,
          6,
          3.2,
          1.4
        );
      }
    }
    beast.group.rotation.y =
      (mirror > 0 ? 0.5 : 2.4) +
      (reducedMotion ? 0 : 0.1 * Math.sin(now * 0.3));
    // Bubbles while it comes.
    if (run === "fight" && s.playing && clock > 2.4 && clock < 15) {
      const n = Math.random() < (isLow ? 0.35 : 0.8) ? 1 : 0;
      for (let j = 0; j < n; j += 1) {
        const a = Math.random() * Math.PI * 2;
        const r = size * (7 + 11 * Math.random());
        splash(
          body.x + Math.cos(a) * r * 1.5,
          body.y + Math.sin(a) * r,
          7,
          2.4,
          1.1
        );
      }
    }
  }, -1.7);

  // A ball has struck it (`RevengeShip`), or what else she has
  // (`KrakenDefence`).
  useEffect(() => {
    shared.struck = (i, x, y, z, balls = 1) => {
      const l = live.current;
      if (!l) return;
      const how = strikeArm(l.fight, i, balls);
      if (how === "miss") return;
      cannonSound(how === "flinch" ? "kraken-thud" : "kraken-groan", 1);
      const { puffs } = parts;
      const now = puffs.material.uniforms.uT.value as number;
      for (let j = 0; j < (isLow ? 18 : 40); j += 1)
        puffs.add(
          j % 5 === 0 ? KIND.mist : KIND.drops,
          now + Math.random() * 0.05,
          pace * (0.7 + Math.random() * 0.7),
          x,
          z,
          -y,
          pace * (Math.random() - 0.5) * 11,
          pace * (Math.random() - 0.2) * 8,
          pace * (Math.random() - 0.5) * 11
        );
      if (how === "won") store.getState().krakenLetsGo();
    };
  }, [shared, parts, isLow, store, pace]);

  return (
    <>
      <primitive object={parts.arms.mesh} />
      <primitive object={parts.sea.mesh} />
      <primitive object={parts.body.group} />
      <primitive object={parts.puffs.points} />
    </>
  );
}
