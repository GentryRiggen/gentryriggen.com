"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Object3D,
  PerspectiveCamera,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from "three";
import { cargoGeometry } from "@/components/shipwreck/model/partGeometry";
import { applyBodyPose } from "@/components/shipwreck/model/pose";
import {
  stageSpec,
  type PlaybackStore,
  type QualityTier,
} from "@/lib/shipwreck/playback";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import {
  BOXES_LOST,
  CARGO,
  CARGO_WAVES,
  TOY_BOX_COLOUR,
} from "@/lib/shipwreck/toys/cargo";
import { spillOf } from "@/lib/shipwreck/toys/spill";
import { useWarmProgram } from "../dive/useWarmProgram";
import type { SceneRuntime } from "../runtime";
import {
  bodyAt,
  boxAt,
  buildAvalanche,
  buildToys,
  hash,
  TOY_KINDS,
  TOY_SHARE,
  toyAt,
  toyStateOf,
  type Avalanche,
  type ToyFlight,
} from "./avalanche";
import { Spray } from "./spray";
import {
  duckGeometry,
  TOY_COLOURS,
  TOY_SIZE,
  toyGeometry,
} from "./toyGeometry";

/**
 * The Tokio Express's containers and toys, in any story she is in: the
 * boxes breaking loose as she rolls past `LOOSE_DEG`, sliding, tumbling and
 * splashing in; one bursting open; and the toys pouring out and riding the
 * real waves round her from then on (README "The Tokio Express's toys").
 * Everything is a pure function of the shown time and of how many more
 * waves the player sent, so scrubbing works both ways. The toys are giants
 * (her HUD line says so): real ones would be too small to see.
 */

interface ToySpillProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
}

const SHARE: Record<QualityTier, number> = { high: 1, medium: 0.65, low: 0.4 };
const DUCKS = 110;
/** The burst box's flying sides. */
const PANELS = 5;
/** The plan needs the run this far past the spill (shown s). */
const PLAN_AHEAD_S = 26;

interface ToyDraw {
  mesh: InstancedMesh;
  n: number;
  size: number;
  isDuck: boolean;
  flights: ToyFlight[] | null;
}

/** Bright in a grey storm: a toy glows a little with its own colour. */
function toyMaterial(glow: number): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * ${glow.toFixed(3)};`
    );
  };
  m.customProgramCacheKey = () => `toy-${glow}`;
  return m;
}

export default function ToySpill({ store, runtime, spec }: ToySpillProps) {
  const quality = store.getState().quality;
  const parts = useMemo(() => {
    const group = new Group();
    group.name = "toy-spill";
    const boxMaterial = toyMaterial(0.05);
    const toy = toyMaterial(0.22);
    const geometries: BufferGeometry[] = [];
    const instanced = (
      g: BufferGeometry,
      m: MeshLambertMaterial,
      n: number,
      name: string
    ) => {
      geometries.push(g);
      const mesh = new InstancedMesh(g, m, n);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.name = name;
      mesh.count = 0;
      group.add(mesh);
      return mesh;
    };
    const tint = new Color();
    const boxes = instanced(
      cargoGeometry(quality === "low" ? 0 : 14),
      boxMaterial,
      BOXES_LOST + PANELS,
      "lost-boxes"
    );
    boxes.setColorAt(0, tint.setHex(TOY_BOX_COLOUR));
    const share = SHARE[quality];
    const draws: ToyDraw[] = TOY_KINDS.map((kind) => {
      const n = Math.round(TOY_SHARE[kind] * share);
      const mesh = instanced(toyGeometry(kind), toy, n, `toys-${kind}`);
      const colours = TOY_COLOURS[kind];
      for (let i = 0; i < n; i += 1)
        mesh.setColorAt(
          i,
          tint.setHex(colours[Math.floor(hash(i * 3 + 7) * colours.length)])
        );
      return { mesh, n, size: TOY_SIZE[kind], isDuck: false, flights: null };
    });
    const nDucks = Math.round(DUCKS * share);
    const ducks = instanced(duckGeometry(), toy, nDucks, "toys-duck");
    for (let i = 0; i < nDucks; i += 1)
      ducks.setColorAt(i, tint.setHex(0xffd60a));
    draws.push({
      mesh: ducks,
      n: nDucks,
      size: 1.15,
      isDuck: true,
      flights: null,
    });
    const spray = new Spray(BOXES_LOST);
    group.add(spray.points);
    return {
      group,
      boxes,
      draws,
      spray,
      geometries,
      materials: [boxMaterial, toy],
      plan: null as {
        track: SimTrack;
        spillT: number;
        waves: Map<number, Avalanche>;
      } | null,
      sprayOf: null as Avalanche | null,
      colouredFor: null as Avalanche | null,
      /** What her stacks show now, so they are set only when it changes. */
      aboard: "",
      aboardOn: null as object | null,
      ship: new Object3D(),
      bow: new Object3D(),
      pos: new Vector3(),
      quat: new Quaternion(),
      yaw: new Quaternion(),
      size: new Vector3(),
      m: new Matrix4(),
      up: new Vector3(0, 1, 0),
      tilt: new Vector3(),
    };
  }, [quality]);
  useEffect(() => {
    runtime.noMirror.push(parts.group);
    return () => {
      const i = runtime.noMirror.indexOf(parts.group);
      if (i >= 0) runtime.noMirror.splice(i, 1);
      for (const g of parts.geometries) g.dispose();
      for (const m of parts.materials) m.dispose();
      parts.spray.dispose();
      parts.boxes.dispose();
      for (const d of parts.draws) d.mesh.dispose();
    };
  }, [parts, runtime]);
  useWarmProgram(parts.group);

  useFrame((state) => {
    const p = parts;
    const s = store.getState();
    const track = s.track;
    const frame = runtime.frame;
    const { sent, ducks } = s.toys;
    // (As it is played: with her extra-strong chains nothing falls.)
    const spill = spillOf(track, stageSpec(s));
    const wave = (sent % CARGO_WAVES) + 1;

    // The plan, once the run is worked out far enough past the spill.
    if (
      track &&
      spill &&
      (s.done || s.computedT > spill.t + PLAN_AHEAD_S) &&
      (p.plan?.track !== track || p.plan.spillT !== spill.t)
    ) {
      p.plan = { track, spillT: spill.t, waves: new Map() };
      for (const d of p.draws) d.flights = null;
    }
    if (p.plan && (!spill || p.plan.track !== track)) p.plan = null;
    let made: Avalanche | null = null;
    if (p.plan && spill && track) {
      made = p.plan.waves.get(wave) ?? null;
      if (!made) {
        made = buildAvalanche(track, spec, spill, wave);
        p.plan.waves.set(wave, made);
      }
      if (!p.draws[0].flights) {
        const first = p.plan.waves.get(1) ?? made;
        p.draws.forEach((d, i) => {
          d.flights = buildToys(track, first.toyBox, spill, d.n, i + 1);
        });
      }
    }
    const fall = made;
    const t = s.preview ? -Infinity : s.t;

    // Her stacks: what has gone is not on her.
    const gone = new Set<number>();
    if (fall)
      for (const f of fall.flights) if (t >= f.looseT) gone.add(f.index);
    const key = `${sent}|${gone.size}`;
    const model = runtime.broken ? runtime.split : runtime.whole;
    if (model?.cargo && (key !== p.aboard || p.aboardOn !== model)) {
      p.aboard = key;
      p.aboardOn = model;
      model.cargo.show((i) => {
        const w = CARGO[i].wave;
        return !(w > 0 && w < wave) && !gone.has(i);
      });
    }

    const isShown = !!frame && !!fall && !!spill && !runtime.dive && !s.preview;
    p.group.visible = isShown;
    if (!isShown) return;
    const seaY = runtime.seaY;
    const side = spill.side;
    const breakX = track?.brokeAtT === null ? null : 0;
    applyBodyPose(p.ship, bodyAt(frame.bodies, -1, breakX));
    p.ship.updateMatrix();
    applyBodyPose(p.bow, bodyAt(frame.bodies, 1, breakX));
    p.bow.updateMatrix();

    // The lost boxes.
    if (p.colouredFor !== fall) {
      p.colouredFor = fall;
      const tint = new Color();
      fall.flights.forEach((f, i) =>
        p.boxes.setColorAt(i, tint.setHex(f.colour))
      );
      for (let i = 0; i < PANELS; i += 1)
        p.boxes.setColorAt(BOXES_LOST + i, tint.setHex(TOY_BOX_COLOUR));
      if (p.boxes.instanceColor) p.boxes.instanceColor.needsUpdate = true;
      p.spray.set(fall.flights);
    }
    let n = 0;
    fall.flights.forEach((f, i) => {
      const ship = CARGO[f.index].x > 0 ? p.bow.matrix : p.ship.matrix;
      if (boxAt(f, side, t, ship, seaY, p.pos, p.quat)) {
        p.size.set(f.size[0], f.size[1], f.size[2]);
        // Burst: its top is gone, so it lies lower and flatter.
        if (f.isToyBox && t > spill.burstT) p.size.y *= 0.62;
        n = i + 1;
      } else p.size.setScalar(0);
      p.boxes.setMatrixAt(i, p.m.compose(p.pos, p.quat, p.size));
    });
    // Its roof, doors and sides, flung off as it bursts.
    const burstU = t - spill.burstT;
    for (let i = 0; i < PANELS; i += 1) {
      if (burstU > 0) {
        boxAt(
          fall.toyBox,
          side,
          spill.burstT,
          p.ship.matrix,
          seaY,
          p.pos,
          p.quat
        );
        const a = (i / PANELS) * Math.PI * 2 + 0.6;
        const u = Math.min(burstU, 40);
        const v = 17 + 6 * hash(i + 3);
        const x = p.pos.x + Math.cos(a) * 9 * Math.min(u, 4.5);
        const z =
          p.pos.z + (Math.sin(a) * 7 - side * 6) * Math.min(u, 4.5) - side * 4;
        const air = p.pos.y + v * u - 4.9 * u * u;
        const afloat = seaY(x, z) + 0.2;
        const isDown = u > 1.2 && air < afloat;
        p.pos.set(x, isDown ? afloat : air, z);
        p.quat.setFromAxisAngle(
          p.tilt.set(Math.cos(a), 0.2, Math.sin(a)).normalize(),
          isDown ? 0.1 * Math.sin(t + i) : u * (3 + i * 0.6)
        );
        p.size.set(i === 0 ? 11.5 : 5.6, 0.22, 2.4);
        n = BOXES_LOST + i + 1;
      } else p.size.setScalar(0);
      p.boxes.setMatrixAt(BOXES_LOST + i, p.m.compose(p.pos, p.quat, p.size));
    }
    p.boxes.count = n;
    p.boxes.instanceMatrix.needsUpdate = true;

    // The toys, on the waves as drawn.
    for (const d of p.draws) {
      let count = 0;
      const flights = d.flights;
      if (flights && (!d.isDuck || ducks))
        for (let i = 0; i < flights.length; i += 1) {
          const f = flights[i];
          const is = toyStateOf(f, sent);
          // (Still in its box: drawn at no size.)
          if (is === "later" || !toyAt(f, is === "out", t, seaY, p.pos)) {
            d.mesh.setMatrixAt(i, p.m.makeScale(0, 0, 0));
            continue;
          }
          const inAir = is === "now" && t < f.landT;
          const w = t * 1.3 + f.phase;
          if (inAir) {
            const u = t - f.outT;
            p.quat.setFromAxisAngle(
              p.tilt.set(Math.cos(f.yaw), 0.4, Math.sin(f.yaw)).normalize(),
              u * (3 + 3 * f.size)
            );
          } else {
            p.quat.setFromAxisAngle(
              p.tilt.set(Math.cos(w * 0.7), 0, Math.sin(w * 0.9)),
              (d.isDuck ? 0.16 : 0.24) * Math.sin(w)
            );
          }
          p.quat.multiply(p.yaw.setFromAxisAngle(p.up, f.yaw));
          p.size.setScalar(d.size * f.size);
          d.mesh.setMatrixAt(i, p.m.compose(p.pos, p.quat, p.size));
          count = i + 1;
        }
      d.mesh.count = count;
      d.mesh.visible = count > 0;
      if (count > 0) d.mesh.instanceMatrix.needsUpdate = true;
    }

    const cam = state.camera as PerspectiveCamera;
    p.spray.points.visible = t > spill.t && t < spill.t + 14;
    p.spray.update(
      t,
      (state.size.height * state.viewport.dpr) /
        (2 * Math.tan((cam.fov * Math.PI) / 360)),
      0.85
    );
  });

  return <primitive object={parts.group} />;
}
