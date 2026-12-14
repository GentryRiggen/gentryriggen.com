"use client";
/* eslint-disable react-hooks/immutability -- three.js objects and the scene runtime are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Object3D,
} from "three";
import { useStore } from "zustand";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { SimEvent } from "@/lib/shipwreck/sim/events";
import type { BodyPose, SimFrame } from "@/lib/shipwreck/sim/track";
import {
  CORAL_COUNTS,
  ESCORTS,
  ESCORT_LENGTH_M,
  ROPES,
  ROPE_DRAWN_M,
  boatAt,
  deckTopAt,
  escortAt,
  onHull,
  ropeAt,
  explosionsOf,
  isPhelpsHit,
  raftAt,
  type Craft,
  type EscortKind,
  type FleetMoments,
} from "./coralMoments";
import { shipToThreeInto } from "./cameraMath";
import type { SceneRuntime } from "./runtime";

/**
 * Her escorts in the Coral Sea (spec R10; README "The Lexington's day"):
 * Task Force 17's cruisers and destroyers round her (one low-detail
 * warship shape per kind, Convoy.tsx's pattern: one instanced draw each),
 * keeping station as she steams; at abandon ship three destroyers come
 * alongside, their boats shuttle to her side and life rafts float by her
 * (one instanced draw of plain boxes; no people anywhere); from about 7 PM
 * the Phelps closes in and fires her torpedoes (their wakes are
 * Torpedo.tsx's). The ring of distant escorts is dropped at the low tier.
 */

interface CoralFleetProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
}

/** The shape is built this long (m) and scaled to each kind's length. */
const BUILT_M = 100;
/** Most boats (one per `boat-lowered` event). */
const MAX_BOATS = 8;

// Navy blue (5-N) sides and houses, a darker deck (linear RGB).
const HULL = [0.034, 0.043, 0.062] as const;
const DECK = [0.022, 0.026, 0.034] as const;
const TOP = [0.04, 0.05, 0.07] as const;

/**
 * A 1942 warship, low detail (non-indexed, flat normals, vertex colours),
 * 100 m long, the bow at +x, the waterline at y 0: a destroyer (a raised
 * forecastle, bridge, two funnels, four gun mounts) or a cruiser (a long
 * forecastle, a tower bridge, two funnels, three turrets), each in navy
 * blue (Measure 21, ours: the Pacific fleet's paint by May 1942).
 */
export function buildWarshipGeometry(kind: EscortKind): BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const tri = (
    a: readonly number[],
    b: readonly number[],
    c: readonly number[],
    k: readonly number[]
  ) => {
    pos.push(...a, ...b, ...c);
    col.push(...k, ...k, ...k);
  };
  const quad = (
    a: readonly number[],
    b: readonly number[],
    c: readonly number[],
    d: readonly number[],
    k: readonly number[]
  ) => {
    tri(a, b, c, k);
    tri(a, c, d, k);
  };
  const cruiser = kind === "cruiser";
  // Stations: x, half-breadth, deck height (m, on 100 m).
  const st: readonly [number, number, number][] = cruiser
    ? [
        [-50, 3.2, 4.2],
        [-44, 4.9, 4.2],
        [-20, 5.3, 4.3],
        [-8, 5.3, 4.4],
        [-8, 5.3, 6.2],
        [25, 5.1, 6.4],
        [40, 3.6, 6.9],
        [47, 1.6, 7.4],
        [50, 0.3, 7.8],
      ]
    : [
        [-50, 3.4, 3.4],
        [-44, 4.6, 3.4],
        [-10, 5, 3.6],
        [10, 5, 3.7],
        [10, 5, 5.6],
        [32, 4.3, 5.9],
        [44, 2.2, 6.4],
        [50, 0.3, 6.8],
      ];
  const keel = -1.5;
  for (let i = 0; i < st.length - 1; i += 1) {
    const [x0, b0, h0] = st[i];
    const [x1, b1, h1] = st[i + 1];
    if (x0 === x1) {
      const lo = Math.min(h0, h1);
      const hi = Math.max(h0, h1);
      quad([x0, lo, -b0], [x0, lo, b0], [x0, hi, b0], [x0, hi, -b0], HULL);
      continue;
    }
    quad([x0, keel, b0], [x1, keel, b1], [x1, h1, b1], [x0, h0, b0], HULL);
    quad([x1, keel, -b1], [x0, keel, -b0], [x0, h0, -b0], [x1, h1, -b1], HULL);
    quad([x0, h0, b0], [x1, h1, b1], [x1, h1, -b1], [x0, h0, -b0], DECK);
  }
  {
    const [x, b, h] = st[0];
    quad([x, keel, -b], [x, keel, b], [x, h, b], [x, h, -b], HULL);
  }
  const box = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    hz: number,
    k: readonly number[] = TOP
  ) => {
    const v = (x: number, y: number, z: number) => [x, y, z];
    quad(v(x0, y0, hz), v(x1, y0, hz), v(x1, y1, hz), v(x0, y1, hz), k);
    quad(v(x1, y0, -hz), v(x0, y0, -hz), v(x0, y1, -hz), v(x1, y1, -hz), k);
    quad(v(x1, y0, hz), v(x1, y0, -hz), v(x1, y1, -hz), v(x1, y1, hz), k);
    quad(v(x0, y0, -hz), v(x0, y0, hz), v(x0, y1, hz), v(x0, y1, -hz), k);
    quad(v(x0, y1, hz), v(x1, y1, hz), v(x1, y1, -hz), v(x0, y1, -hz), k);
  };
  if (cruiser) {
    box(2, 18, 6.2, 9.5, 3.6); // the forward superstructure
    box(8, 15, 9.5, 15.5, 2.2); // the tower bridge
    box(10, 12, 15.5, 24, 0.5); // the foremast
    box(-4, 1, 6.2, 14, 1.6); // funnels
    box(-12, -7, 4.4, 12.5, 1.6);
    box(-22, -15, 4.4, 8, 3); // the after house
    box(-20, -18.6, 8, 18, 0.4); // the mainmast
    box(25, 32, 6.4, 8.6, 2.6); // turrets: two forward, one aft
    box(17, 23, 6.4, 10.2, 2.6);
    box(-34, -27, 4.2, 6.6, 2.6);
  } else {
    box(14, 22, 5.6, 9.6, 2.6); // the bridge
    box(16, 17, 9.6, 19, 0.35); // the mast
    box(1, 5, 3.7, 10.5, 1.3); // funnels
    box(-7, -3, 3.7, 10, 1.3);
    box(26, 30, 5.9, 7.6, 1.4); // gun mounts
    box(-14, -10, 3.6, 5.6, 2.2);
    box(-33, -29, 3.4, 5.2, 1.4);
    box(-41, -37, 3.4, 5.2, 1.4);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  g.computeVertexNormals();
  return g;
}

function mainBody(frame: SimFrame): BodyPose {
  return (
    frame.bodies.find((b) => b.part === "whole") ??
    frame.bodies.find((b) => b.part === "stern") ??
    frame.bodies[0]
  );
}

export default function CoralFleet({ store, runtime, spec }: CoralFleetProps) {
  const quality = useStore(store, (s) => s.quality);
  const openings = useStore(store, (s) => s.openings);
  const counts = CORAL_COUNTS[quality];
  const phelpsOpenings = useMemo(
    () =>
      openings
        .filter((o) => o.from === "scuttle")
        .sort((a, b) => (a.t ?? 0) - (b.t ?? 0)),
    [openings]
  );

  const mat = useMemo(
    () =>
      new MeshStandardMaterial({
        vertexColors: true,
        side: DoubleSide,
        roughness: 0.85,
        metalness: 0.1,
      }),
    []
  );
  const craftMat = useMemo(
    () => new MeshStandardMaterial({ roughness: 0.9 }),
    []
  );
  useEffect(
    () => () => {
      mat.dispose();
      craftMat.dispose();
    },
    [mat, craftMat]
  );
  const fleets = useMemo(() => {
    const make = (kind: EscortKind) => {
      const ids = ESCORTS.flatMap((e, i) => (e.kind === kind ? [i] : []));
      const geo = buildWarshipGeometry(kind);
      const m = new InstancedMesh(geo, mat, ids.length);
      m.name = `coral-${kind}s`;
      m.frustumCulled = false;
      m.instanceMatrix.setUsage(DynamicDrawUsage);
      return { kind, ids, geo, m };
    };
    return [make("cruiser"), make("destroyer")];
  }, [mat]);
  useEffect(
    () => () => {
      for (const f of fleets) {
        f.geo.dispose();
        f.m.dispose();
      }
    },
    [fleets]
  );
  const nCraft = MAX_BOATS + counts.rafts + ROPES;
  const craft = useMemo(() => {
    const geo = new BoxGeometry(1, 1, 1);
    geo.translate(0, 0.5, 0);
    const m = new InstancedMesh(geo, craftMat, nCraft);
    m.name = "coral-craft";
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    // Whaleboats grey, life rafts a buff canvas (ours).
    const boat = new Color(0x7a848a);
    const raft = new Color(0xb3a37a);
    // Her lines down her side: hemp (ours).
    const rope = new Color(0xc9b48a);
    for (let i = 0; i < nCraft; i += 1)
      m.setColorAt(
        i,
        i < MAX_BOATS ? boat : i < MAX_BOATS + counts.rafts ? raft : rope
      );
    return { geo, m };
  }, [craftMat, nCraft, counts.rafts]);
  useEffect(
    () => () => {
      craft.geo.dispose();
      craft.m.dispose();
    },
    [craft]
  );
  // The small craft are too small to show in the sea's reflection.
  useEffect(() => {
    runtime.noMirror.push(craft.m);
    return () => {
      const i = runtime.noMirror.indexOf(craft.m);
      if (i >= 0) runtime.noMirror.splice(i, 1);
    };
  }, [runtime, craft]);

  // The run's abandon ship and the Phelps's torpedoes, read again as the
  // track grows.
  const runRef = useRef<{
    events: readonly SimEvent[] | null;
    n: number;
    moments: FleetMoments;
    boats: number[];
  }>({
    events: null,
    n: -1,
    moments: { abandon: null, phelps: [] },
    boats: [],
  });

  const scratch = useMemo(
    () => ({
      o: new Object3D(),
      zero: new Matrix4().makeScale(0, 0, 0),
      e: [0, 0, 0] as [number, number, number],
      c: { x: 0, y: 0, heading: 0, shown: 0 } as Craft,
      r: { x: 0, side: 1 as 1 | -1, shown: 0 },
      top: [0, 0, 0] as [number, number, number],
      tp: [0, 0, 0] as [number, number, number],
    }),
    []
  );

  useFrame(() => {
    const s = store.getState();
    const frame = runtime.frame;
    const track = s.track;
    const { o, zero, e, c } = scratch;
    if (!frame || !track) {
      for (const f of fleets) f.m.visible = false;
      craft.m.visible = false;
      return;
    }
    const run = runRef.current;
    if (run.events !== track.events || run.n !== track.events.length) {
      run.events = track.events;
      run.n = track.events.length;
      const boats = track.events
        .filter((ev: SimEvent) => ev.kind === "boat-lowered")
        .map((ev) => ev.t);
      const hits = explosionsOf(track.events).filter((x) =>
        isPhelpsHit(x.index)
      );
      run.boats = boats;
      run.moments = {
        abandon: boats.length > 0 ? boats[0] : null,
        phelps: hits.flatMap((h, i) => {
          const op = phelpsOpenings[i];
          return op ? [{ t: h.t, side: op.side, x: op.x }] : [];
        }),
      };
    }
    const t = frame.t;
    const body = mainBody(frame);
    const cy = Math.cos(body.yaw);
    const sy = Math.sin(body.yaw);
    const half = spec.beam / 2;
    const place = (x: number, y: number, z: number, heading: number) => {
      o.position.set(body.x + cy * x - sy * y, z, -(body.y + sy * x + cy * y));
      o.rotation.set(0, body.yaw + heading, 0);
    };
    for (const f of fleets) {
      f.m.visible = true;
      const scale = ESCORT_LENGTH_M[f.kind] / BUILT_M;
      f.ids.forEach((id, slot) => {
        const esc = ESCORTS[id];
        if (
          (esc.ring && !counts.ring) ||
          !escortAt(id, t, run.moments, half, e)
        ) {
          f.m.setMatrixAt(slot, zero);
          return;
        }
        place(e[0], e[1], 0, e[2]);
        o.scale.setScalar(scale);
        o.updateMatrix();
        f.m.setMatrixAt(slot, o.matrix);
      });
      f.m.instanceMatrix.needsUpdate = true;
    }
    // The boats and rafts.
    let k = 0;
    for (let j = 0; j < MAX_BOATS; j += 1, k += 1) {
      const from = run.boats[j];
      if (from === undefined || boatAt(j, from, t, half, c).shown <= 0) {
        craft.m.setMatrixAt(k, zero);
        continue;
      }
      place(c.x, c.y, -0.2, c.heading);
      o.scale.set(7.6 * c.shown, 1.1, 2.2);
      o.updateMatrix();
      craft.m.setMatrixAt(k, o.matrix);
    }
    const abandon = run.moments.abandon;
    for (let i = 0; i < counts.rafts; i += 1, k += 1) {
      if (
        abandon === null ||
        raftAt(i, counts.rafts, abandon, t, half, c).shown <= 0
      ) {
        craft.m.setMatrixAt(k, zero);
        continue;
      }
      place(c.x, c.y, -0.15, c.heading);
      o.scale.set(3.2 * c.shown, 0.5, 1.6 * c.shown);
      o.updateMatrix();
      craft.m.setMatrixAt(k, o.matrix);
    }
    // Her lines hanging from her deck edge down into the sea.
    for (let i = 0; i < ROPES; i += 1, k += 1) {
      if (abandon === null || ropeAt(i, abandon, t, scratch.r).shown <= 0) {
        craft.m.setMatrixAt(k, zero);
        continue;
      }
      const r = scratch.r;
      const x = onHull(spec, r.x);
      const top = scratch.top;
      top[0] = x;
      top[1] = r.side * (half + 0.4);
      top[2] = deckTopAt(spec, x) - 0.5;
      // Ship frame → three (her list and trim too).
      const tp = shipToThreeInto(body, top, scratch.tp);
      if (tp[1] <= 0.5) {
        craft.m.setMatrixAt(k, zero);
        continue;
      }
      // Hanging straight down from there to the sea (it pays out as it
      // goes over the side).
      const len = tp[1] * r.shown;
      o.position.set(tp[0], tp[1] - len, tp[2]);
      o.rotation.set(0, 0, 0);
      o.scale.set(ROPE_DRAWN_M, len, ROPE_DRAWN_M);
      o.updateMatrix();
      craft.m.setMatrixAt(k, o.matrix);
    }
    craft.m.instanceMatrix.needsUpdate = true;
    craft.m.visible = abandon !== null && t >= abandon;
  });

  return (
    <>
      {fleets.map((f) => (
        <primitive key={f.kind} object={f.m} />
      ))}
      <primitive object={craft.m} />
    </>
  );
}
