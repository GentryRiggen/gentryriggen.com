"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  Box3,
  Color,
  DynamicDrawUsage,
  Frustum,
  Group,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Object3D,
  PerspectiveCamera,
  Quaternion,
  Ray,
  Raycaster,
  Sphere,
  Vector2,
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
import {
  createTurns,
  GIANT,
  giantAt,
  isTap,
  TAP_S,
  toyTapped,
  type TapKind,
  type Turn,
} from "@/lib/shipwreck/toys/taps";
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
import { Puffs } from "./puffs";
import { Spray } from "./spray";
import { playToy, puffsFor } from "./toyPlay";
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
 *
 * A tap on a floating toy (or the giant duck) makes it do something funny
 * (`toyPlay.ts`), by the wall clock, so a paused storm can be played with
 * too. Only a short press that hardly moves is a tap: anything else is the
 * camera's (`runtime.toyTouch`).
 */

interface ToySpillProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  reducedMotion: boolean;
}

const SHARE: Record<QualityTier, number> = { high: 1, medium: 0.65, low: 0.4 };
const DUCKS = 110;
const DUCK_YELLOW = 0xffd60a;
/** The giant duck comes this long after the box bursts, s. */
const GIANT_AFTER_S = 8;
/** Clear water round it, m. */
const GIANT_ROOM_M = 21;
/** The burst box's flying sides. */
const PANELS = 5;
/** The plan needs the run this far past the spill (shown s). */
const PLAN_AHEAD_S = 26;

/** Under this many px long on screen, a toy is drawn plainer. */
const NEAR_PX = 58;
/** A toy's reach from its middle, against its size, m; where that is. */
const TOY_R = 3.4;
const TOY_MID = 1.6;
/** A small toy still takes a finger this far off, CSS px. */
const FINGER_PX = 24;

/** One kind of toy: those near enough to look at, and the plainer rest.
 *  Only the ones on screen are drawn. */
interface ToyDraw {
  kind: TapKind;
  near: InstancedMesh;
  far: InstancedMesh;
  colours: Float32Array;
  /** Where each is drawn (x, y, z, reach; 0: not on screen). */
  spots: Float32Array;
  n: number;
  size: number;
  isDuck: boolean;
  flights: ToyFlight[] | null;
}

interface Tap {
  kind: TapKind;
  /** Which draw (−1: the giant duck) and which of its toys. */
  draw: number;
  i: number;
  turn: Turn;
  at: number;
  puffed: boolean;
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

export default function ToySpill({
  store,
  runtime,
  spec,
  reducedMotion,
}: ToySpillProps) {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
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
    const drawOf = (
      kind: TapKind,
      n: number,
      size: number,
      shapes: readonly [BufferGeometry, BufferGeometry],
      palette: readonly number[]
    ): ToyDraw => {
      const [near, far] = shapes.map((g, k) => {
        const mesh = instanced(g, toy, n, `toys-${kind}${k ? "-far" : ""}`);
        // (Makes its colours; the frame fills them in.)
        for (let i = 0; i < n; i += 1) mesh.setColorAt(i, tint);
        mesh.instanceColor?.setUsage(DynamicDrawUsage);
        return mesh;
      });
      const colours = new Float32Array(n * 3);
      for (let i = 0; i < n; i += 1)
        tint
          .setHex(palette[Math.floor(hash(i * 3 + 7) * palette.length)])
          .toArray(colours, i * 3);
      return {
        kind,
        near,
        far,
        colours,
        spots: new Float32Array(n * 4),
        n,
        size,
        isDuck: kind === "duck",
        flights: null,
      };
    };
    const draws: ToyDraw[] = TOY_KINDS.map((kind) =>
      drawOf(
        kind,
        Math.round(TOY_SHARE[kind] * share),
        TOY_SIZE[kind],
        [toyGeometry(kind, "near"), toyGeometry(kind, "far")],
        TOY_COLOURS[kind]
      )
    );
    draws.push(
      drawOf(
        "duck",
        Math.round(DUCKS * share),
        1.15,
        [duckGeometry("near"), duckGeometry("far")],
        [DUCK_YELLOW]
      )
    );
    const giant = instanced(duckGeometry("giant"), toy, 1, "giant-duck");
    giant.setColorAt(0, tint.setHex(DUCK_YELLOW));
    const spray = new Spray(BOXES_LOST);
    const puffs = new Puffs();
    group.add(spray.points, puffs.points);
    return {
      group,
      boxes,
      draws,
      giant,
      /** The giant duck on screen (x, y, z, reach), and how far it has
       *  ducked under to let the rescue ship by (0 to 1). */
      giantSpot: new Float32Array(4),
      giantAway: 0,
      spray,
      puffs,
      taps: [] as Tap[],
      turns: createTurns(),
      view: new Frustum(),
      viewM: new Matrix4(),
      ball: new Sphere(),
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
      parts.puffs.dispose();
      parts.boxes.dispose();
      parts.giant.dispose();
      for (const d of parts.draws) {
        d.near.dispose();
        d.far.dispose();
      }
    };
  }, [parts, runtime]);
  useWarmProgram(parts.group);

  // Taps. In the capture phase, so the camera (which listens on the same
  // canvas) already knows whose press it is.
  useEffect(() => {
    const el = gl.domElement;
    const touch = runtime.toyTouch;
    const down = { x: 0, y: 0, at: 0, n: 0 };
    const at = new Vector3();
    const ndc = new Vector2();
    const ray = new Raycaster();
    const local = new Ray();
    const inv = new Matrix4();
    // Her hull and her stacks: a toy behind her is not there to tap.
    const hull = new Box3(new Vector3(-146, 0, -16), new Vector3(146, 33, 16));
    const forEach = (
      f: (
        draw: number,
        i: number,
        x: number,
        y: number,
        rPx: number,
        d: number
      ) => void
    ) => {
      if (!parts.group.visible) return;
      const rect = el.getBoundingClientRect();
      const pxAt1 = rect.height / (2 * Math.tan((camera.fov * Math.PI) / 360));
      const one = (draw: number, i: number, s: Float32Array) => {
        const r = s[i * 4 + 3];
        if (r <= 0) return;
        at.set(s[i * 4], s[i * 4 + 1], s[i * 4 + 2]);
        const d = at.distanceTo(camera.position);
        at.project(camera);
        if (at.z > 1 || Math.abs(at.x) > 1 || Math.abs(at.y) > 1) return;
        f(
          draw,
          i,
          rect.left + ((at.x + 1) / 2) * rect.width,
          rect.top + ((1 - at.y) / 2) * rect.height,
          (r * pxAt1) / d,
          d
        );
      };
      one(-1, 0, parts.giantSpot);
      parts.draws.forEach((d, k) => {
        if (d.near.visible || d.far.visible)
          for (let i = 0; i < d.n; i += 1) one(k, i, d.spots);
      });
    };
    const toyUnder = (cx: number, cy: number) => {
      let best: { draw: number; i: number; d: number } | null = null;
      let bestScore = Infinity;
      forEach((draw, i, x, y, rPx, d) => {
        const off = Math.hypot(x - cx, y - cy);
        if (off > Math.max(rPx, FINGER_PX)) return;
        // On it beats near it; then the one in front.
        const score = (off <= rPx ? 0 : 1e6 + off * 1e4) + d;
        if (score < bestScore) {
          bestScore = score;
          best = { draw, i, d };
        }
      });
      const hit = best as { draw: number; i: number; d: number } | null;
      if (!hit) return null;
      const rect = el.getBoundingClientRect();
      ndc.set(
        ((cx - rect.left) / rect.width) * 2 - 1,
        1 - ((cy - rect.top) / rect.height) * 2
      );
      ray.setFromCamera(ndc, camera);
      local.copy(ray.ray).applyMatrix4(inv.copy(parts.ship.matrix).invert());
      const wall = local.intersectBox(hull, at);
      return wall && wall.distanceTo(local.origin) < hit.d ? null : hit;
    };
    const onDown = (e: PointerEvent) => {
      down.n = e.isPrimary ? 1 : down.n + 1;
      down.x = e.clientX;
      down.y = e.clientY;
      down.at = e.timeStamp;
      touch.held =
        down.n === 1 && e.button === 0 && !!toyUnder(e.clientX, e.clientY);
    };
    const onUp = (e: PointerEvent) => {
      const was = touch.held;
      touch.held = false;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (!was || down.n !== 1 || !isTap(moved, e.timeStamp - down.at)) return;
      const hit = toyUnder(e.clientX, e.clientY) ?? toyUnder(down.x, down.y);
      if (!hit) return;
      touch.tookAt = e.timeStamp;
      const kind = hit.draw < 0 ? "giant" : parts.draws[hit.draw].kind;
      const turn = parts.turns(kind);
      parts.taps = parts.taps.filter(
        (x) => x.draw !== hit.draw || x.i !== hit.i
      );
      parts.taps.push({
        kind,
        draw: hit.draw,
        i: hit.i,
        turn,
        at: performance.now() / 1000,
        puffed: false,
      });
      toyTapped(kind, turn);
    };
    const onCancel = () => {
      touch.held = false;
    };
    touch.spots = () => {
      const out: { kind: string; x: number; y: number }[] = [];
      forEach((draw, i, x, y) => {
        const hit = toyUnder(x, y);
        if (hit && hit.draw === draw && hit.i === i)
          out.push({ kind: draw < 0 ? "giant" : parts.draws[draw].kind, x, y });
      });
      return out;
    };
    el.addEventListener("pointerdown", onDown, true);
    el.addEventListener("pointerup", onUp, true);
    el.addEventListener("pointercancel", onCancel, true);
    return () => {
      touch.held = false;
      touch.spots = null;
      el.removeEventListener("pointerdown", onDown, true);
      el.removeEventListener("pointerup", onUp, true);
      el.removeEventListener("pointercancel", onCancel, true);
    };
  }, [gl, camera, parts, runtime]);

  useFrame((state, dt) => {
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

    // The giant duck, among the little ones: under it goes while the big
    // ship is there for everybody.
    const g = ducks ? giantAt(t - spill.burstT - GIANT_AFTER_S) : null;
    p.giantAway = Math.min(
      1,
      Math.max(0, p.giantAway + (runtime.rescue ? dt : -dt) / 2)
    );
    // (What floats is nudged round it, never through it.)
    const room = g ? GIANT_ROOM_M * (1 - g.sinkM / 34) * (1 - p.giantAway) : 0;
    const roundGiant = (pos: Vector3) => {
      if (!g || room <= 0 || pos.y > 20) return;
      const dx = pos.x - g.x;
      const dz = pos.z + GIANT.offM;
      const d = Math.hypot(dx, dz);
      if (d >= room) return;
      const k = d > 0.1 ? room / d : 0;
      pos.x = g.x + (k ? dx * k : room);
      pos.z = -GIANT.offM + dz * k;
    };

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
        if (t > f.splashT) roundGiant(p.pos);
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
    const cam = state.camera as PerspectiveCamera;
    const pxAt1 = state.size.height / (2 * Math.tan((cam.fov * Math.PI) / 360));
    p.view.setFromProjectionMatrix(
      p.viewM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    );
    const now = performance.now() / 1000;
    p.taps = p.taps.filter((x) => now - x.at < TAP_S[x.kind]);
    const play = (draw: number, i: number) => {
      for (const x of p.taps) {
        if (x.draw !== draw || x.i !== i) continue;
        if (!x.puffed) {
          x.puffed = true;
          puffsFor(
            p.puffs,
            x.kind,
            x.turn,
            now,
            p.pos,
            p.quat,
            p.size.x,
            reducedMotion
          );
        }
        playToy(
          x.kind,
          x.turn,
          now - x.at,
          reducedMotion,
          p.pos,
          p.quat,
          p.size
        );
      }
    };
    p.draws.forEach((d, k) => {
      let nNear = 0;
      let nFar = 0;
      d.spots.fill(0);
      const flights = d.flights;
      if (flights && (!d.isDuck || ducks))
        for (let i = 0; i < flights.length; i += 1) {
          const f = flights[i];
          const is = toyStateOf(f, sent);
          // (Still in its box, or off the screen.)
          if (is === "later" || !toyAt(f, is === "out", t, seaY, p.pos))
            continue;
          roundGiant(p.pos);
          const s = d.size * f.size;
          const reach = TOY_R * s;
          p.ball.center.copy(p.pos);
          // (Room for a hop, and for the camera's own next step.)
          p.ball.radius = reach + 9;
          if (!p.view.intersectsSphere(p.ball)) continue;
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
          p.size.setScalar(s);
          if (p.taps.length) play(k, i);
          d.spots[i * 4] = p.pos.x;
          d.spots[i * 4 + 1] = p.pos.y + TOY_MID * s;
          d.spots[i * 4 + 2] = p.pos.z;
          d.spots[i * 4 + 3] = reach;
          const isNear =
            2 * reach * pxAt1 > NEAR_PX * p.pos.distanceTo(cam.position);
          const mesh = isNear ? d.near : d.far;
          const slot = isNear ? nNear++ : nFar++;
          mesh.setMatrixAt(slot, p.m.compose(p.pos, p.quat, p.size));
          const c = mesh.instanceColor!.array;
          c[slot * 3] = d.colours[i * 3];
          c[slot * 3 + 1] = d.colours[i * 3 + 1];
          c[slot * 3 + 2] = d.colours[i * 3 + 2];
        }
      for (const [mesh, count] of [
        [d.near, nNear],
        [d.far, nFar],
      ] as const) {
        mesh.count = count;
        mesh.visible = count > 0;
        if (count > 0) {
          mesh.instanceMatrix.needsUpdate = true;
          mesh.instanceColor!.needsUpdate = true;
        }
      }
    });

    p.giantSpot[3] = 0;
    p.giant.count = g && p.giantAway < 1 ? 1 : 0;
    p.giant.visible = p.giant.count > 0;
    if (g && p.giant.visible) {
      const z = -GIANT.offM;
      const s = GIANT.scale;
      // It rides the long swell, not each wave.
      const fore = seaY(g.x + 11, z);
      const aft = seaY(g.x - 11, z);
      p.pos.set(
        g.x,
        (fore + aft) / 2 - g.sinkM - 34 * p.giantAway ** 2,
        z + 4 * Math.sin(t * 0.09)
      );
      p.quat
        .setFromAxisAngle(p.up, 0.75 + 0.25 * Math.sin(t * 0.21))
        .multiply(
          p.yaw.setFromAxisAngle(
            p.tilt.set(0, 0, 1),
            0.6 * Math.atan2(fore - aft, 22) + 0.05 * Math.sin(t * 0.8)
          )
        );
      p.size.setScalar(s);
      play(-1, 0);
      p.giant.setMatrixAt(0, p.m.compose(p.pos, p.quat, p.size));
      p.giant.instanceMatrix.needsUpdate = true;
      p.giantSpot[0] = p.pos.x;
      p.giantSpot[1] = p.pos.y + 1.9 * s;
      p.giantSpot[2] = p.pos.z;
      p.giantSpot[3] = g.sinkM > 14 ? 0 : 3 * s;
    }
    p.puffs.update(now, pxAt1 * state.viewport.dpr);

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
