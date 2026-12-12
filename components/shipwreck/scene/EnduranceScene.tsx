"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
  Euler,
  DoubleSide,
} from "three";
import {
  RIG_WIRES_LET_GO,
  toThree,
} from "@/components/shipwreck/model/shipModel";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { ENDURANCE_TIMES as T } from "@/lib/shipwreck/ships/endurance";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  PENGUINS,
  penguinPoseInto,
  rigTurnInto,
  type PenguinPose,
  type RigTurn,
} from "./enduranceIce";
import {
  campGeometry,
  ensignGeometry,
  penguinGeometry,
} from "./enduranceModels";
import type { SceneRuntime } from "./runtime";
import { timedLambert } from "./timedLambert";

/** Her rig parts that move (the rest stand: `rigTurnInto`). */
const MOVING_RIG = [
  "rudder",
  "bowsprit",
  "fore-top",
  "fore-yard",
  "main-upper",
] as const;

/**
 * The Endurance's month in the ice (spec R9; README "The Endurance's month
 * in the ice"), for any ship in her story: the camp on the floe, the
 * emperor penguins, her small blue ensign in November, her stern light
 * through the night of 27–28 October, and (her rig's own parts) her
 * rudder torn away and her masts coming down. Each piece is there from
 * its time on her story clock (`ENDURANCE_TIMES`); a seek shows the
 * moment as it is. Reduced motion: the penguins stand still and the masts
 * are down at once. Three draws: the camp, the penguins and the ensign.
 */
interface EnduranceSceneProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
}

export default function EnduranceScene({
  store,
  runtime,
}: EnduranceSceneProps) {
  const reducedMotion = usePrefersReducedMotion();

  const camp = useMemo(() => {
    const geo = campGeometry();
    const { material, uT } = timedLambert({ vertexColors: true });
    const mesh = new Mesh(geo, material);
    mesh.name = "endurance-camp";
    mesh.frustumCulled = false;
    return { mesh, geo, material, uT };
  }, []);
  useEffect(
    () => () => {
      camp.geo.dispose();
      camp.material.dispose();
    },
    [camp]
  );

  const penguins = useMemo(() => {
    const geo = penguinGeometry();
    const material = new MeshLambertMaterial({ vertexColors: true });
    const mesh = new InstancedMesh(geo, material, PENGUINS);
    mesh.name = "endurance-penguins";
    mesh.frustumCulled = false;
    return { mesh, geo, material };
  }, []);
  useEffect(
    () => () => {
      penguins.geo.dispose();
      penguins.material.dispose();
      penguins.mesh.dispose();
    },
    [penguins]
  );

  const ensign = useMemo(() => {
    const geo = ensignGeometry();
    const material = new MeshLambertMaterial({
      vertexColors: true,
      side: DoubleSide,
    });
    const mesh = new Mesh(geo, material);
    mesh.name = "endurance-ensign";
    mesh.visible = false;
    return { mesh, geo, material };
  }, []);
  useEffect(
    () => () => {
      ensign.mesh.removeFromParent();
      ensign.geo.dispose();
      ensign.material.dispose();
    },
    [ensign]
  );

  const scratch = useMemo(
    () => ({
      pose: {
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        shown: 0,
        walking: false,
      } as PenguinPose,
      turn: { x: 0, y: 0, z: 0, shown: true, wiresGone: false } as RigTurn,
      m: new Matrix4(),
      q: new Quaternion(),
      e: new Euler(0, 0, 0, "YXZ"),
      v: new Vector3(),
      one: new Vector3(1, 1, 1),
      zero: new Vector3(0, 0, 0),
    }),
    []
  );

  useFrame((state) => {
    const t = store.getState().t;
    const wall = state.clock.elapsedTime;
    const still = reducedMotion;
    camp.uT.value = t;
    camp.mesh.visible = !runtime.dive;

    // The penguins: out of their crack, a waddle toward her, standing
    // calling with their beaks up, then back into the water.
    const s = scratch;
    let any = false;
    for (let i = 0; i < PENGUINS; i += 1) {
      const p = penguinPoseInto(i, t, s.pose);
      if (p.shown < 1) {
        s.m.compose(s.v.set(0, -50, 0), s.q.identity(), s.zero);
        penguins.mesh.setMatrixAt(i, s.m);
        continue;
      }
      any = true;
      let roll = 0;
      let pitch = 0;
      if (!still) {
        if (p.walking) roll = Math.sin(wall * 7 + i * 1.7) * 0.12;
        else {
          // Calling: now and then the head goes back, beak up.
          const c = (wall * 0.23 + i * 0.37) % 1;
          pitch = c < 0.12 ? Math.sin((c / 0.12) * Math.PI) * 0.35 : 0;
        }
      }
      // Three's turn about y: +x toward (cos a, 0, -sin a); facing yaw.
      s.e.set(roll, -p.yaw, pitch, "YXZ");
      s.q.setFromEuler(s.e);
      s.m.compose(s.v.set(p.x, p.y, p.z), s.q, s.one);
      penguins.mesh.setMatrixAt(i, s.m);
    }
    penguins.mesh.instanceMatrix.needsUpdate = true;
    penguins.mesh.visible = any && !runtime.dive;

    // Her ensign at her stern in November [S], on her whole model.
    const whole = runtime.whole;
    const staffs = whole?.recipe.staffs;
    const staff = staffs?.length
      ? staffs.reduce((a, b) => (b.foot[0] < a.foot[0] ? b : a))
      : null;
    if (whole && staff) {
      if (ensign.mesh.parent !== whole.whole) {
        whole.whole.add(ensign.mesh);
        toThree(staff.top, ensign.mesh.position);
        // Hanging aft (three -x) and a little down from the head.
        ensign.mesh.rotation.set(0, Math.PI, -0.25);
      }
      ensign.mesh.visible = t >= T.oceanCamp;
    } else ensign.mesh.visible = false;

    // Her rig (her own parts only: other ships have none).
    if (whole) {
      for (const id of MOVING_RIG) {
        const g = whole.rig[id];
        if (!g) continue;
        const r = rigTurnInto(id, t, still, s.turn);
        g.rotation.set(r.x, r.y, r.z);
        g.visible = r.shown;
        g.userData[RIG_WIRES_LET_GO] = r.wiresGone;
      }
      // (Moves only the parts whose pose changed.)
      whole.syncRig();
    }
  }, -0.4);

  // Her lights: from when they left her (17:00, 27 October) only her
  // stern light, "gleaming" all night [S], until the early-morning squeeze
  // cut it (03:00, 28 October); none after (ShipRig).
  useEffect(() => {
    const rule = { onlyEmergencyFromT: T.abandon, outAtT: T.lightCut };
    runtime.lightsRule = rule;
    return () => {
      if (runtime.lightsRule === rule) runtime.lightsRule = null;
    };
  }, [runtime]);

  return (
    <>
      <primitive object={camp.mesh} />
      <primitive object={penguins.mesh} />
    </>
  );
}
