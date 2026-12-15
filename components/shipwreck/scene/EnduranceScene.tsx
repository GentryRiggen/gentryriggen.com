"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  InstancedMesh,
  BoxGeometry,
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
  LEAD_OPENS_S,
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
import {
  chipAt,
  enduranceChips,
  enduranceCracksGeometry,
} from "./enduranceCracks";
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
 * moment as it is. Her hull cracks and her deck breaks upward
 * (`enduranceCracks.ts`), splinters flying onto the ice. Reduced motion: the penguins stand still and the masts
 * are down at once. Five draws: the camp, the penguins, the ensign, the cracks
 * and the splinters.
 */
interface EnduranceSceneProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
}

export default function EnduranceScene({
  store,
  runtime,
  spec,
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

  // The ice cracking her: only her own wooden hull, and not in her What if
  // with no squeeze.
  const cracks = useMemo(() => {
    if (spec.id !== "endurance" || spec.iceLetsGo) return null;
    const geo = enduranceCracksGeometry(spec);
    // Fresh broken wood, lit up a little so it shows on her shaded side.
    const { material, uT } = timedLambert({ vertexColors: true, bright: 1.5 });
    // On her planking: drawn just in front of it.
    material.polygonOffset = true;
    material.polygonOffsetFactor = -2;
    material.polygonOffsetUnits = -2;
    const mesh = new Mesh(geo, material);
    mesh.name = "endurance-cracks";
    mesh.frustumCulled = false;
    mesh.visible = false;
    const chips = enduranceChips(spec);
    const chipGeo = new BoxGeometry(1, 1, 1);
    const chipMat = new MeshLambertMaterial({ color: 0xd9b27a });
    const chipMesh = new InstancedMesh(chipGeo, chipMat, chips.length);
    chipMesh.name = "endurance-splinters";
    chipMesh.frustumCulled = false;
    chipMesh.visible = false;
    return { geo, material, uT, mesh, chips, chipGeo, chipMat, chipMesh };
  }, [spec]);
  useEffect(
    () => () => {
      if (!cracks) return;
      cracks.mesh.removeFromParent();
      cracks.geo.dispose();
      cracks.material.dispose();
      cracks.chipGeo.dispose();
      cracks.chipMat.dispose();
      cracks.chipMesh.dispose();
    },
    [cracks]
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
      size: new Vector3(),
      at: [0, 0, 0] as [number, number, number],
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

    // Her cracks, on her model; the splinters on the ice until it opens.
    if (cracks) {
      const { mesh, chips, chipMesh } = cracks;
      cracks.uT.value = t;
      if (whole && mesh.parent !== whole.whole) whole.whole.add(mesh);
      const xray = store.getState().xray;
      mesh.visible = whole !== null && t >= T.squeeze && !xray;
      chipMesh.visible =
        t >= T.squeeze && t < T.release - LEAD_OPENS_S && !runtime.dive;
      if (chipMesh.visible) {
        chips.forEach((k, i) => {
          // Reduced motion: there at once, lying on the ice.
          const shown = chipAt(k, still && t >= k.t ? k.t + k.forS : t, s.at);
          const air = Math.max(0, k.forS - Math.max(0, t - k.t));
          const spin = still ? 0 : air * k.spin;
          s.q.setFromEuler(s.e.set(spin, i * 2.4 + spin * 0.5, 0, "YXZ"));
          s.m.compose(
            s.v.set(s.at[0], s.at[1], s.at[2]),
            s.q,
            shown ? s.size.set(k.size[0], k.size[1], k.size[2]) : s.zero
          );
          chipMesh.setMatrixAt(i, s.m);
        });
        chipMesh.instanceMatrix.needsUpdate = true;
      }
      // Each big crack jolts the camera (the rig decays it; none paused).
      if (!still && store.getState().playing)
        for (const at of spec.iceGrip?.cracksAtT ?? [])
          if (t >= at && t < at + 1.2) runtime.shake(0.6);
    }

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
      {cracks && <primitive object={cracks.chipMesh} />}
    </>
  );
}
