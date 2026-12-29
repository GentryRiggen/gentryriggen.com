"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  Color,
  DirectionalLight,
  Euler,
  HemisphereLight,
  Mesh,
  MeshLambertMaterial,
  NoToneMapping,
  PerspectiveCamera,
  Plane,
  Raycaster,
  Vector2,
  Vector3,
  type Material,
  type MeshStandardMaterial,
  type Object3D,
} from "three";
import {
  createTitanicModel,
  type TitanicModel,
} from "@/components/shipwreck/model/shipModel";
import {
  beepEvery,
  FIELD,
  KNOCKS,
  signalAt,
  warmthAt,
  type DigHide,
  type DigVisit,
  type Warmth,
} from "@/lib/shipwreck/dig/dig";
import { heightAt, rayToEarth } from "@/lib/shipwreck/dig/earth";
import { STRIKE_S, yearsAt, YEARS_S } from "@/lib/shipwreck/dig/years";
import { specFor } from "@/lib/shipwreck/ships";
import { pictureOf } from "../beach/pictureOf";
import { smooth } from "../scene/arabia/noise";
import { createClods } from "./clods";
import { createFarm } from "./farm";
import { createHold, isFind } from "./hold";
import { createSnagged, CUT_X } from "./snagged";
import {
  clodColour,
  createPit,
  PIT_FARM_Z,
  pitShare,
  type PitHit,
} from "./pit";
import { BIGGER } from "./treasures";
import { wreckGeometry } from "./wreck";

export type DigStage = "years" | "search" | "pit" | "hold";

/** Where the finger is on the picture (0 to 1), read every frame. */
export interface DigPointer {
  isDown: boolean;
  u: number;
  v: number;
  /** A tap to deal with, once. */
  tap: [number, number] | null;
}

export type DigEvent =
  | { kind: "years"; t: number }
  | { kind: "beep"; heat: number }
  | { kind: "warmth"; warmth: Warmth }
  | { kind: "bite"; out: number }
  | { kind: "hit"; hit: PitHit }
  | { kind: "progress"; share: number }
  | { kind: "cleared" }
  | { kind: "pump"; i: number }
  | { kind: "scoop" }
  | { kind: "stuck"; id: string }
  | { kind: "loose"; id: string }
  | { kind: "tap"; id: string }
  | { kind: "box"; hide: Exclude<DigHide, "mud"> };

export interface DigInfo {
  ready: boolean;
  calls: number;
  triangles: number;
  share: number;
  /** Where we stand in the field. */
  meAt: { x: number; z: number };
  /** Where a thing is on the screen (px), or null. */
  spotOf(id: string): [number, number] | null;
}

interface DigSceneProps {
  visit: DigVisit;
  stage: DigStage;
  /** Which hold of the visit's. */
  hold: number;
  taken: readonly string[];
  held: string | null;
  /** How clean the held one is (0 to 1). */
  washed: number;
  knocks: Readonly<Record<string, number>>;
  pumps: readonly boolean[];
  isFlooding: boolean;
  /** Tidying up once she is nearly out. */
  isClearing: boolean;
  isFound: boolean;
  isReducedMotion: boolean;
  /** The time-lapse's slider: where to go to, and whether it is held. */
  clock: RefObject<{ to: number | null; isHeld: boolean }>;
  pointer: RefObject<DigPointer>;
  /** Arrow keys: which way to walk or dig (-1 to 1). */
  keys: RefObject<{ x: number; z: number }>;
  infoRef: RefObject<(() => DigInfo) | null>;
  pictureRef: RefObject<((id: string) => string | null) | null>;
  onEvent: (e: DigEvent) => void;
  onReady: () => void;
}

export default function DigScene(props: DigSceneProps) {
  const [round, setRound] = useState(0);
  return (
    <Canvas
      key={round}
      shadows="percentage"
      dpr={[1, 1.75]}
      camera={{ fov: 42, near: 0.1, far: 1500, position: [6, 5, 70] }}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: NoToneMapping,
      }}
      className="touch-none"
      data-testid="shipwreck-dig-canvas"
    >
      <Stage {...props} onLost={() => setRound((n) => n + 1)} />
    </Canvas>
  );
}

const isLowDevice = () =>
  typeof navigator !== "undefined" && (navigator.hardwareConcurrency ?? 4) <= 4;

const DOWN = new Vector3(0, -1, 0);
const UP = new Vector3(0, 1, 0);
const AWAY = new Vector3(0, 0, -1);
const AFT = new Vector3(-1, 0, 0);

/** Her own model for 1856, its cabins cut away as the river takes them. */
function buildShip(): {
  ship: TitanicModel;
  /** Shows her up to a height only, or with her bow cut open aft to x. */
  cutTop(y: number): void;
  cutBow(x: number, y: number): void;
  tint(k: number): void;
} {
  const ship = createTitanicModel(specFor("arabia"), {
    quality: "low",
    breakX: null,
    livery: undefined,
  });
  ship.handles.setPower(0);
  // Three planes, gone only where all three say so: a corner cut out of
  // her, or, all alike, everything over one height. One shader for both.
  const planes = [0, 1, 2].map(() => new Plane(new Vector3(0, -1, 0), 999));
  const paints: { m: MeshStandardMaterial; c: Color }[] = [];
  const seen = new Set<Material>();
  ship.handles.root.traverse((o) => {
    const m = (o as Mesh).material as Material | Material[] | undefined;
    if (o instanceof Mesh) o.castShadow = true;
    for (const one of Array.isArray(m) ? m : m ? [m] : []) {
      if (seen.has(one)) continue;
      seen.add(one);
      one.clippingPlanes = planes;
      one.clipIntersection = true;
      const c = (one as MeshStandardMaterial).color;
      if (c instanceof Color)
        paints.push({ m: one as MeshStandardMaterial, c: c.clone() });
    }
  });
  const MUD = new Color(0x6d5236);
  return {
    ship,
    cutTop: (y) => {
      for (const p of planes) p.set(DOWN, y);
    },
    cutBow: (x, y) => {
      planes[0].set(AWAY, 0);
      planes[1].set(AFT, x);
      planes[2].set(UP, -y);
    },
    tint: (k) => {
      for (const p of paints) p.m.color.copy(p.c).lerp(MUD, k);
    },
  };
}

function Stage(props: DigSceneProps & { onLost: () => void }) {
  const { scene, camera, gl, size } = useThree();
  const { onLost, pointer, keys, clock, infoRef, pictureRef } = props;
  const live = useRef(props);
  useEffect(() => {
    live.current = props;
  });

  const world = useMemo(() => {
    const isLow = isLowDevice();
    const farm = createFarm(isLow);
    const pit = createPit();
    const hold = createHold();
    const old = buildShip();
    const snagged = createSnagged();
    const wreckM = new MeshLambertMaterial({ vertexColors: true });
    const wreck = new Mesh(wreckGeometry(), wreckM);
    wreck.castShadow = true;
    const clods = createClods(isLow ? 90 : 170);
    const drops = createClods(70);
    const sun = new DirectionalLight(0xfff0d2, 3.1);
    sun.castShadow = true;
    sun.shadow.mapSize.set(isLow ? 1024 : 2048, isLow ? 1024 : 2048);
    sun.shadow.bias = -0.0006;
    const sky = new HemisphereLight(0xcfe2f5, 0x8a6a42, 1.7);
    const hand = new DirectionalLight(0xffffff, 0);
    return {
      farm,
      pit,
      hold,
      old,
      snagged,
      wreck,
      wreckM,
      clods,
      drops,
      sun,
      sky,
      hand,
    };
  }, []);

  useEffect(() => {
    const w = world;
    const all: Object3D[] = [
      w.farm.group,
      w.pit.group,
      w.hold.group,
      w.old.ship.handles.root,
      w.snagged.group,
      w.wreck,
      w.clods.mesh,
      w.drops.mesh,
      w.sun,
      w.sun.target,
      w.sky,
      w.hand,
      w.hand.target,
    ];
    scene.add(...all);
    gl.localClippingEnabled = true;
    return () => {
      scene.remove(...all);
      w.farm.dispose();
      w.pit.dispose();
      w.hold.dispose();
      w.old.ship.dispose();
      w.snagged.dispose();
      w.wreck.geometry.dispose();
      w.wreckM.dispose();
      w.clods.dispose();
      w.drops.dispose();
      w.sun.dispose();
    };
  }, [world, scene, gl]);

  useEffect(() => {
    const el = gl.domElement;
    const lost = (e: Event) => {
      e.preventDefault();
      onLost();
    };
    el.addEventListener("webglcontextlost", lost);
    return () => el.removeEventListener("webglcontextlost", lost);
  }, [gl, onLost]);

  const state = useRef({
    t: 0,
    stage: "" as string,
    since: 0,
    ready: false,
    frames: 0,
    lastYear: 0,
    lastT: 0,
    me: { x: 0, z: -11, to: { x: 0, z: -11 }, yaw: 0 },
    warmth: "cold" as Warmth,
    nextBeep: 0,
    beepAt: -9,
    beepHeat: 0,
    nextBite: 0,
    share: 0,
    sinceShare: 0,
    last: null as Vector3 | null,
    key: new Vector3(0, 0, 0),
    holdN: -1,
    stuck: new Set<string>(),
    loose: new Set<string>(),
    popped: new Map<string, number>(),
    lids: { barrel: 0, crate: 0 },
    held: null as string | null,
    heldAt: 0,
    wasWashed: 0,
    cam: { pos: new Vector3(6, 5, 70), look: new Vector3(0, -5, 0) },
  });

  useEffect(() => {
    const v = new Vector3();
    const toScreen = (p: Vector3): [number, number] => {
      v.copy(p).project(camera);
      return [((v.x + 1) / 2) * size.width, ((1 - v.y) / 2) * size.height];
    };
    infoRef.current = () => ({
      ready: state.current.ready,
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      share: state.current.share,
      meAt: { x: state.current.me.x, z: state.current.me.z },
      spotOf: (id) => {
        const p = live.current;
        if (id === "her") {
          const s = p.visit.spot;
          return toScreen(new Vector3(s.x, 1, s.z));
        }
        if (id.startsWith("pump-"))
          return toScreen(world.pit.pumpAt(Number(id.slice(5))));
        if (id === "barrel" || id === "crate")
          return toScreen(world.hold.boxes[id].position);
        const m = world.hold.items.get(id);
        if (!m?.visible) return null;
        const at = p.visit.holds[p.hold]?.things.find((t) => t.id === id);
        return at?.hide === "mud"
          ? toScreen(new Vector3(at.x, -at.deep, at.z))
          : toScreen(m.position);
      },
    });
    pictureRef.current = (id) => {
      const m = world.hold.items.get(id);
      if (!m) return null;
      const was = m.material;
      m.material = world.hold.clean;
      const url = pictureOf(
        gl,
        m,
        id === "china" || id === "beads" || id === "buttons"
          ? [0.95, 0.4]
          : [0.35, 0.55]
      );
      m.material = was;
      return url;
    };
    return () => {
      infoRef.current = null;
      pictureRef.current = null;
    };
  }, [world, camera, size, gl, infoRef, pictureRef]);

  const tools = useMemo(
    () => ({ ray: new Raycaster(), at: new Vector2(), v: new Vector3() }),
    []
  );

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const s = state.current;
    const p = live.current;
    const w = world;
    s.t += dt;
    s.frames += 1;
    const isStill = p.isReducedMotion;
    const cam = camera as PerspectiveCamera;
    const isTall = cam.aspect < 1;
    const { ray, at, v } = tools;
    const cast = (u: number, y: number) => {
      at.set(u * 2 - 1, 1 - y * 2);
      ray.setFromCamera(at, cam);
      return ray.ray;
    };

    const isNew = s.stage !== p.stage;
    if (isNew) {
      s.stage = p.stage;
      s.since = 0;
      s.last = null;
      s.share = 0;
      if (p.stage === "search") {
        s.me.x = -p.visit.spot.x * 0.35;
        s.me.z = FIELD.zNear;
        s.me.to = { x: s.me.x, z: s.me.z };
        s.me.yaw = 0;
        s.warmth = "cold";
        w.farm.flag.visible = false;
      }
      if (p.stage === "pit") s.key.set(0, 0, 0);
      const isPit = p.stage === "pit";
      const isHold = p.stage === "hold";
      w.farm.group.visible = !isHold;
      w.farm.group.position.z = isPit ? PIT_FARM_Z : 0;
      w.farm.setCut(p.stage === "years");
      w.farm.me.visible = p.stage === "search";
      w.farm.flag.visible = p.stage === "search" && p.isFound;
      if (p.stage !== "search") {
        w.farm.part(0, 999, 0);
        w.farm.ring(0, 0, -1, 0);
      }
      w.pit.group.visible = isPit;
      w.hold.group.visible = isHold;
      w.old.ship.handles.root.visible = p.stage === "years";
      w.snagged.group.visible = p.stage === "years";
      w.wreck.visible = false;
      cam.fov = p.stage === "years" ? 40 : 46;
      cam.updateProjectionMatrix();
      w.sky.intensity = isHold ? 1.5 : 1.7;
      const half = isPit ? 52 : isHold ? 4 : p.stage === "years" ? 46 : 26;
      const box = w.sun.shadow.camera;
      box.left = -half;
      box.right = half;
      box.top = half;
      box.bottom = -half;
      box.near = 1;
      box.far = isHold ? 30 : 220;
      box.updateProjectionMatrix();
      w.sun.shadow.normalBias = isHold ? 0.012 : 0.12;
      s.holdN = -1;
    }
    s.since += dt;
    const { pos, look } = s.cam;
    const wantP = v;

    if (p.stage === "years") {
      const c = clock.current;
      if (c) {
        if (c.to !== null) s.since = c.to;
        else if (c.isHeld) s.since -= dt;
        c.to = null;
      }
      s.since = Math.min(YEARS_S, Math.max(0, s.since));
      // Reduced motion: pictures, one after another, not a moving film.
      const t =
        isStill && !c?.isHeld && s.since < YEARS_S
          ? Math.floor(s.since / 2.6) * 2.6 + 0.01
          : s.since;
      const now = yearsAt(t);
      const { tale } = now;
      w.farm.update(now, isStill ? 0 : s.t);
      const { root, rig } = w.old.ship.handles;
      root.position.set(now.shipX, now.shipY, 0);
      const lean =
        -0.02 * smooth(tale / 8) -
        0.022 * smooth((t - 7.4) / 2.4) * (1 - smooth(tale / 3));
      root.rotation.z = lean;
      // Her wheels turn with the way she makes, and stop when she does.
      for (const id of ["wheel-port", "wheel-starboard"])
        if (rig[id]) rig[id].rotation.z = -now.shipX / 2.6;
      w.old.ship.handles.syncRig();
      if (now.worn > 0) w.old.cutTop(now.shipY + 2.3 + 14 * (1 - now.worn));
      else if (now.cut > 0)
        w.old.cutBow(now.shipX + 27 - (27 - CUT_X) * now.cut, now.shipY + 2.62);
      else w.old.cutTop(999);
      w.old.tint(smooth((tale - 5) / 3));
      const isBare = now.worn >= 0.995;
      root.visible = !isBare;
      w.wreck.visible = isBare;
      w.wreck.position.copy(root.position);
      w.wreck.rotation.z = lean;
      w.snagged.update(now, root.position, lean);
      // Splinters and mud, once, as the tree goes in.
      if (
        !isStill &&
        s.lastT < STRIKE_S + 0.1 &&
        t >= STRIKE_S + 0.1 &&
        t < STRIKE_S + 0.6
      ) {
        w.clods.throw_(26, [15.4, -2.9, 1], 0.24, 2.6, 3.2, 0xc99d63);
        w.clods.throw_(22, [16.5, -3.2, 1], 0.3, 1.2, 2.6, 0x4c3925);
      }
      s.lastT = t;
      // Silt coming down on her out of the brown water.
      if (!isStill && !c?.isHeld && tale > 6.4 && tale < 10 && s.frames % 2)
        w.clods.throw_(
          2,
          [-30 + 64 * Math.random(), now.water - 0.6, 1 + 5 * Math.random()],
          0.13,
          0,
          1,
          0x8a6a42
        );
      w.clods.update(dt, () => now.bed, 2.4);
      const back = Math.max(1, 1.18 / cam.aspect);
      const far = 66 * Math.min(2.1, back);
      const drift = isStill ? 0 : Math.sin(tale * 0.13) * 5;
      const r = now.rise;
      // Up out of the cut, over the corn, and down into the field.
      wantP.set(
        (6 + drift) * (1 - r),
        3 +
          1.5 * smooth(tale / 6) +
          5 * smooth((tale - 6.5) / 4) +
          24 * Math.sin(Math.PI * Math.min(1, r * 0.72)) * r,
        far * (1 - r) + 4 * r
      );
      const up = 13.5 + (isTall ? 6 : 0);
      wantP.y = wantP.y * (1 - smooth(r * 2 - 1)) + up * smooth(r * 2 - 1);
      pos.copy(wantP);
      look.set(0, -6 + 6.5 * smooth(r * 1.4), -26 * r);
      if (now.close > 0) {
        // First, close by the tree: her bow comes to us.
        const near = 25 * Math.min(2.1, back);
        ease(pos, wantP.set(18.6, -2.1, near), now.close);
        ease(look, wantP.set(17.6, -3.7, 0), now.close);
      }
      sunAt(-30, 34, 60, 0, -6, 0);
      if (
        s.since - s.lastYear > 0.08 ||
        s.since < s.lastYear ||
        (s.since >= YEARS_S && s.lastYear < YEARS_S) ||
        isNew
      ) {
        s.lastYear = s.since;
        p.onEvent({ kind: "years", t });
      }
    }

    if (p.stage === "search") {
      w.farm.update(yearsAt(YEARS_S), isStill ? 0 : s.t);
      const me = s.me;
      const f = pointer.current;
      if (f && (f.isDown || f.tap) && !p.isFound) {
        const [u, y] = f.isDown ? [f.u, f.v] : f.tap!;
        const r = cast(u, y);
        if (r.direction.y < -0.01) {
          const k = -r.origin.y / r.direction.y;
          me.to = {
            x: r.origin.x + r.direction.x * k,
            z: r.origin.z + r.direction.z * k,
          };
        }
      }
      if (f) f.tap = null;
      const key = keys.current;
      if (key && (key.x || key.z) && !p.isFound)
        me.to = { x: me.x + key.x * 6, z: me.z + key.z * 6 };
      me.to.x = Math.max(-FIELD.x, Math.min(FIELD.x, me.to.x));
      me.to.z = Math.max(FIELD.zFar, Math.min(FIELD.zNear + 2, me.to.z));
      const dx = me.to.x - me.x;
      const dz = me.to.z - me.z;
      const d = Math.hypot(dx, dz);
      const go = Math.min(d, 11 * dt * Math.min(1, d / 1.5 + 0.12));
      if (d > 0.02) {
        me.x += (dx / d) * go;
        me.z += (dz / d) * go;
      }
      if (d > 0.4) {
        let turn = Math.atan2(-dx, -dz) - me.yaw;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        me.yaw += turn * (1 - Math.exp(-dt * 7));
      }
      const step = d > 0.3 && !isStill ? Math.abs(Math.sin(s.t * 9)) * 0.09 : 0;
      w.farm.me.position.set(me.x, step, me.z);
      w.farm.me.rotation.y = me.yaw;
      w.farm.coil.rotation.y = isStill ? 0 : 0.32 * Math.sin(s.t * 2.6);
      w.farm.part(me.x, me.z, smooth(s.since / 1.2));
      // Beeps: quicker, higher and redder the nearer we are.
      const { spot } = p.visit;
      const off = Math.hypot(spot.x - me.x, spot.z - me.z);
      const heat = signalAt(off);
      const warm = warmthAt(off);
      if (!p.isFound) {
        if (s.t >= s.nextBeep) {
          s.nextBeep = s.t + beepEvery(heat);
          s.beepAt = s.t;
          s.beepHeat = heat;
          p.onEvent({ kind: "beep", heat });
        }
        if (warm !== s.warmth) {
          s.warmth = warm;
          p.onEvent({ kind: "warmth", warmth: warm });
        }
      }
      const fly = (s.t - s.beepAt) / 0.7;
      w.farm.ring(me.x, me.z, isStill && fly < 1 ? 0.3 : fly, s.beepHeat);
      w.farm.flag.visible = p.isFound;
      w.farm.flag.position.set(spot.x, 0, spot.z);
      wantP.set(
        me.x * (isTall ? 0.85 : 0.5),
        13.5 + (isTall ? 6 : 0),
        Math.min(4, me.z * 0.35 + 7)
      );
      ease(pos, wantP, isNew ? 1 : 1 - Math.exp(-dt * 2.4));
      wantP.set(me.x * (isTall ? 0.85 : 0.5), 0.5, -26 + (me.z + 26) * 0.25);
      ease(look, wantP, isNew ? 1 : 1 - Math.exp(-dt * 2.4));
      sunAt(me.x - 26, 44, 20, me.x, 0, -24);
    }

    if (p.stage === "pit") {
      w.farm.update(yearsAt(YEARS_S), isStill ? 0 : s.t);
      const { pit } = w;
      if (p.isFlooding) pit.startWater();
      pit.setPumps(p.pumps);
      const f = pointer.current;
      let to: Vector3 | null = null;
      if (f?.tap) {
        const r = cast(f.tap[0], f.tap[1]);
        for (let i = 0; i < 3; i += 1) {
          const c = pit.pumpAt(i);
          if (!p.isFlooding || p.pumps[i]) continue;
          if (r.distanceToPoint(c) < 3.4) p.onEvent({ kind: "pump", i });
        }
        if (!f.isDown) s.nextBite = 0;
      }
      const key = keys.current;
      if (!p.isClearing && f && (f.isDown || f.tap)) {
        const [u, y] = f.isDown ? [f.u, f.v] : f.tap!;
        const r = cast(u, y);
        const h = rayToEarth(
          pit.earth,
          [r.origin.x, r.origin.y, r.origin.z],
          [r.direction.x, r.direction.y, r.direction.z],
          260
        );
        if (h) to = new Vector3(...h);
      } else if (!p.isClearing && key && (key.x || key.z)) {
        s.key.x = Math.max(-28, Math.min(28, s.key.x + key.x * dt * 16));
        s.key.z = Math.max(-9, Math.min(9, s.key.z + key.z * dt * 10));
        to = s.key.clone();
      }
      if (f) f.tap = null;
      if (to) s.last = to;
      if (to && s.t >= s.nextBite) {
        s.nextBite = s.t + 0.13;
        const { out, hit } = pit.dig(to.x, to.z);
        const y = heightAt(pit.earth, to.x, to.z);
        if (out > 0.6) {
          w.clods.throw_(
            isStill ? 3 : 11,
            [to.x, y + 0.6, to.z],
            0.62,
            11,
            6,
            clodColour(y)
          );
          p.onEvent({ kind: "bite", out });
        }
        if (hit) p.onEvent({ kind: "hit", hit });
      }
      s.sinceShare += dt;
      if (s.sinceShare > 0.3) {
        s.sinceShare = 0;
        const share = pitShare(pit.earth);
        if (share !== s.share) {
          s.share = share;
          p.onEvent({ kind: "progress", share });
        }
      }
      if (p.isClearing) pit.clear(1 - Math.exp(-dt * 3.2));
      pit.update(dt, s.t, to ?? null, isStill);
      w.clods.update(
        dt,
        (x, z) =>
          Math.abs(x) < 45 && Math.abs(z) < 25 ? heightAt(pit.earth, x, z) : 0,
        20
      );
      // Upright, we look along her instead of across.
      const swing = isStill || !p.isClearing ? 0 : Math.min(1, s.since / 60);
      if (isTall) {
        const k = Math.min(1.35, 0.62 / cam.aspect);
        wantP.set(66 * k, 62 * k, 2);
      } else {
        const k = Math.max(1, 1.3 / cam.aspect);
        wantP.set(4 * swing, 35 * k, 49 * k);
      }
      if (p.isClearing) wantP.multiplyScalar(0.82);
      ease(pos, wantP, isNew ? 1 : 1 - Math.exp(-dt * 1.4));
      wantP.set(isTall ? 2 : 0, -7.5, isTall ? 0 : -3.5);
      ease(look, wantP, isNew ? 1 : 1 - Math.exp(-dt * 2));
      sunAt(-44, 78, 40, 0, -5, 0);
    }

    if (p.stage === "hold") {
      const { hold } = w;
      const here = p.visit.holds[p.hold];
      if (s.holdN !== p.hold && here) {
        s.holdN = p.hold;
        hold.setHold(here);
        s.stuck.clear();
        s.loose.clear();
        s.popped.clear();
        s.lids = { barrel: 0, crate: 0 };
        s.key.set(0, 0, 0);
      }
      if (p.held !== s.held) {
        s.held = p.held;
        s.heldAt = s.t;
        hold.hold(p.held);
      }
      const f = pointer.current;
      const key = keys.current;
      const canDig = !p.held && !p.isClearing;
      if (f?.tap && canDig) {
        const id = under(f.tap[0], f.tap[1]);
        if (id === "barrel" || id === "crate")
          p.onEvent({ kind: "box", hide: id });
        else if (id) p.onEvent({ kind: "tap", id });
      }
      let spot: [number, number, number] | null = null;
      if (canDig && f && (f.isDown || f.tap)) {
        const [u, y] = f.isDown ? [f.u, f.v] : f.tap!;
        const r = cast(u, y);
        spot = rayToEarth(
          hold.earth,
          [r.origin.x, r.origin.y, r.origin.z],
          [r.direction.x, r.direction.y, r.direction.z],
          26
        );
        if (f.tap && !f.isDown) s.nextBite = 0;
      } else if (canDig && key && (key.x || key.z)) {
        s.key.x = Math.max(-1.9, Math.min(1.9, s.key.x + key.x * dt * 2));
        s.key.z = Math.max(-1, Math.min(1.2, s.key.z + key.z * dt * 2));
        spot = [s.key.x, 0, s.key.z];
      }
      if (f) f.tap = null;
      if (spot && s.t >= s.nextBite) {
        s.nextBite = s.t + 0.085;
        const out = hold.dig(spot[0], spot[2]);
        if (out > 0.0008) {
          const y = heightAt(hold.earth, spot[0], spot[2]);
          w.clods.throw_(
            isStill ? 2 : 7,
            [spot[0], y + 0.04, spot[2]],
            0.045,
            2.6,
            1.1,
            0x4a3320
          );
          p.onEvent({ kind: "scoop" });
        }
      }
      if (here)
        for (const t of here.things) {
          const mesh = hold.items.get(t.id);
          if (!mesh || t.id === p.held) continue;
          const isGone = p.taken.includes(t.id);
          mesh.visible = !isGone;
          if (isGone) continue;
          if (t.hide !== "mud") {
            const isOpen = (p.knocks[t.hide] ?? 0) >= KNOCKS;
            mesh.visible = isOpen;
            hold.lay(t, mesh, 0.1 * smooth(s.lids[t.hide]));
            continue;
          }
          const bare = hold.bare(t);
          if (bare > 0.2 && !s.stuck.has(t.id)) {
            s.stuck.add(t.id);
            p.onEvent({ kind: "stuck", id: t.id });
          }
          if (bare > 0.62 && !s.loose.has(t.id)) {
            s.loose.add(t.id);
            s.popped.set(t.id, s.t);
            p.onEvent({ kind: "loose", id: t.id });
          }
          // Loose, it jumps up out of the mud a little.
          const pop = s.popped.get(t.id);
          const u = pop === undefined ? 0 : Math.min(1, (s.t - pop) * 3.2);
          hold.lay(
            t,
            mesh,
            0.09 * smooth(u) + (isStill ? 0 : 0.13 * Math.sin(Math.PI * u))
          );
        }
      for (const kind of ["barrel", "crate"] as const) {
        const n = p.knocks[kind] ?? 0;
        const goal = n >= KNOCKS ? 1 : 0;
        s.lids[kind] += (goal - s.lids[kind]) * (1 - Math.exp(-dt * 4));
        hold.open(kind, s.lids[kind]);
        // It shakes when it is hit.
        const b = hold.boxes[kind];
        const since = s.t - (s.popped.get(`${kind}-${n}`) ?? s.t);
        if (!s.popped.has(`${kind}-${n}`)) s.popped.set(`${kind}-${n}`, s.t);
        b.rotation.z =
          n > 0 && since < 0.5 && !isStill
            ? 0.07 * Math.sin(since * 42) * (1 - since * 2)
            : 0;
      }
      if (p.isClearing) hold.clear(1 - Math.exp(-dt * 3));
      hold.update();
      w.clods.update(
        dt,
        (x, z) =>
          Math.abs(x) < 2.9 && Math.abs(z) < 2
            ? heightAt(hold.earth, x, z)
            : -9,
        9
      );
      const dist = Math.max(1, 1.2 / cam.aspect);
      wantP.set(0, 4.7 * dist ** 0.92, 3.3 * dist ** 0.92);
      ease(pos, wantP, isNew ? 1 : 1 - Math.exp(-dt * 3));
      wantP.set(0, -0.15, isTall ? -0.1 : -0.42);
      ease(look, wantP, 1);
      sunAt(-2.6, 7.5, 3.4, 0, 0, 0);
      if (p.held) holdUp(p.held, cam);
    }
    w.clods.mesh.visible = p.stage === "pit" || p.stage === "hold";
    w.drops.mesh.visible = p.stage === "hold";

    cam.position.copy(pos);
    cam.lookAt(look);
    cam.updateMatrixWorld();

    if (!s.ready && s.frames > 3) {
      s.ready = true;
      p.onReady();
    }

    function ease(a: Vector3, b: Vector3, k: number) {
      a.lerp(b, k);
    }
    function sunAt(
      x: number,
      y: number,
      z: number,
      tx: number,
      ty: number,
      tz: number
    ) {
      w.sun.position.set(x, y, z);
      w.sun.target.position.set(tx, ty, tz);
    }
    /** What a tap means in the hold: a loose thing, or a box. */
    function under(u: number, y: number): string | null {
      const here = p.visit.holds[p.hold];
      if (!here) return null;
      let best: string | null = null;
      let least = 58;
      const px = u * size.width;
      const py = y * size.height;
      const q = new Vector3();
      const near = (
        id: string,
        x: number,
        z: number,
        h: number,
        reach: number
      ) => {
        q.set(x, h, z).project(cam);
        const d =
          Math.hypot(
            ((q.x + 1) / 2) * size.width - px,
            ((1 - q.y) / 2) * size.height - py
          ) / reach;
        if (d < least) {
          least = d;
          best = id;
        }
      };
      for (const t of here.things) {
        if (p.taken.includes(t.id)) continue;
        if (t.hide === "mud") {
          if (s.loose.has(t.id)) near(t.id, t.x, t.z, -t.deep, 1);
          continue;
        }
        const n = p.knocks[t.hide] ?? 0;
        const b = w.hold.boxes[t.hide].position;
        near(
          n >= KNOCKS && t.id !== "empty" ? t.id : t.hide,
          b.x,
          b.z,
          b.y,
          1.5
        );
      }
      return best;
    }
    /** In our hand: up close, turning, the mud coming off as it is rubbed. */
    function holdUp(id: string, c: PerspectiveCamera) {
      const mesh = w.hold.items.get(id);
      if (!mesh) return;
      const k = 1 - Math.exp(-(s.t - s.heldAt) * 5.5);
      const ball = mesh.geometry.boundingSphere!;
      AIM.set(0, c.aspect < 1 ? 0.2 : 0.17, -1.9).applyMatrix4(c.matrixWorld);
      if (s.heldAt === s.t) FROM.copy(mesh.position);
      const wide = Math.min(1, c.aspect * 1.25);
      const inHand = (0.47 * wide) / ball.radius;
      const isFlat = id === "china" || id === "beads" || id === "buttons";
      const turn = isStill
        ? 0.5
        : 0.5 + Math.sin((s.t - s.heldAt) * 0.8) * 0.75;
      // Turned toward us (we look down at the mud).
      TURN.set(
        isFlat ? 0.1 : -0.55,
        isFlat ? 0 : turn,
        isFlat ? 0.25 * turn : 0
      );
      mesh.quaternion.setFromEuler(TURN);
      mesh.scale.setScalar(BIGGER[id] + (inHand - BIGGER[id]) * k);
      AIM.sub(
        MIDDLE.copy(ball.center)
          .multiplyScalar(inHand)
          .applyQuaternion(mesh.quaternion)
      );
      mesh.position.lerpVectors(FROM, AIM, k);
      mesh.visible = true;
      const mud = isFind(id) ? 1 - p.washed : 0.7;
      w.hold.heldMud.value +=
        (mud - w.hold.heldMud.value) * (1 - Math.exp(-dt * 9));
      if (p.washed > s.wasWashed && p.washed > 0) {
        // Water splashing off it.
        const n = isStill ? 2 : 7;
        const at3: [number, number, number] = [
          mesh.position.x,
          mesh.position.y,
          mesh.position.z,
        ];
        w.drops.throw_(
          n,
          at3,
          0.035,
          1.6,
          2.2,
          p.washed > 0.7 ? 0x9fd4ec : 0x8a6a48
        );
      }
      s.wasWashed = p.washed;
      w.drops.update(dt, () => -9, 5);
    }
  });
  return null;
}

const AIM = new Vector3();
const FROM = new Vector3();
const MIDDLE = new Vector3();
const TURN = new Euler();
