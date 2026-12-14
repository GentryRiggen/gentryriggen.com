"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  NormalBlending,
  Object3D,
  PointLight,
  ShaderMaterial,
} from "three";
import { useStore } from "zustand";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { LEX_EXPLOSION } from "@/lib/shipwreck/ships/lexington";
import { LEX_DECK } from "@/lib/shipwreck/ships/lexingtonHull";
import type { Opening, ShipSpec } from "@/lib/shipwreck/ships/types";
import type { SimEvent } from "@/lib/shipwreck/sim/events";
import {
  createFrame,
  sampleTrackInto,
  type BodyPose,
  type SimFrame,
  type SimTrack,
} from "@/lib/shipwreck/sim/track";
import { billboards, planeGeometry } from "./AirRaid";
import { shipToThreeInto, type V3 } from "./cameraMath";
import {
  AA_FROM,
  AA_TO,
  CORAL_COUNTS,
  CORAL_PLANE_SCALE,
  FLAK_GROW_S,
  FLAK_LIFE_S,
  FLAK_MIN_Z,
  aaGuns,
  escortAt,
  flakBorn,
  flakPlace,
  tracerRound,
  FIREBALL_GROW_S,
  FIREBALL_LIFE_S,
  LEVEL_PASSES,
  MAX_SPLASHES,
  TOWER_LIFE_S,
  blastLook,
  blastTimes,
  bombAt,
  bombsFor,
  deckTopAt,
  diveAt,
  explosionsOf,
  fireAt,
  hash,
  isPhelpsHit,
  levelPassAt,
  onHull,
  acrossHull,
  smooth,
  torpedoPlaneAt,
  type FireSpan,
} from "./coralMoments";
import { FIRE_GLSL } from "./FireAtPier";
import type { SceneRuntime } from "./runtime";
import { RUN_IN_S } from "./Torpedo";

/**
 * The Lexington's day in the Coral Sea (spec R10; README "The Lexington's
 * day"): the attack (plain dark planes with no markings, AirRaid's, in
 * passes: torpedo planes low along the torpedoes' tracks, dive bombers
 * down onto her, bombs falling, near misses' white columns, the two bomb
 * hits' flashes), the torpedoes' white columns at her side, her blasts
 * (a deep orange fireball up out of her flight deck and a tower of black
 * smoke), the fire growing along her hangar and deck from the blasts,
 * flames out of her hangar's openings and smoke pouring off downwind, and
 * her last explosions as she goes. Five draws at every tier: planes,
 * bombs, puffs (splashes, the towers, the fire's smoke; blended), flames
 * (additive), and one point light (the fire's glow, strongest at night).
 * What happens comes from her shown time and the run's events; flicker
 * and the smoke's drift from the wall clock.
 */

interface CoralSeaProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
}

/** A splash column: how tall, how long it rises, how long it stands. */
const SPLASH_HEIGHT_M = 46;
const SPLASH_RISE_S = 2;
const SPLASH_LIFE_S = 14;
/** The fire's smoke puffs' life on the wall clock (s). */
const SMOKE_LIFE_S = 26;
/** How many bombs can be falling at once. */
const MAX_BOMBS = 3;
/** Plane instances: the level passes, two torpedo planes, the bombers. */
const MAX_TORPEDO_PLANES = 2;

/** The escorts at their stations (the attack: no abandon, no Phelps). */
const NO_MOMENTS = { abandon: null, phelps: [] };

/** One splash column: when, where (earth), how big. */
interface Splash {
  t: number;
  /** Earth x, y (fixed where it rose), worked out when it shows. */
  ex: number;
  ey: number;
  big: number;
}

/** Her main body (the whole ship, else the stern, else the first). */
function mainBody(frame: SimFrame): BodyPose {
  return (
    frame.bodies.find((b) => b.part === "whole") ??
    frame.bodies.find((b) => b.part === "stern") ??
    frame.bodies[0]
  );
}

/** Her speed through the air (m/s, her real clock), from the track. */
function realSpeed(frames: readonly SimFrame[], t: number): number {
  let lo = 0;
  let hi = frames.length - 1;
  if (hi < 1 || t <= frames[0].t) return 0;
  if (t >= frames[hi].t) lo = hi - 1;
  else
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (frames[mid].t <= t) lo = mid;
      else hi = mid;
    }
  const a = frames[lo];
  const b = frames[Math.min(lo + 1, frames.length - 1)];
  const dt = b.realT - a.realT;
  if (!(dt > 0)) return 0;
  return (
    Math.hypot(b.bodies[0].x - a.bodies[0].x, b.bodies[0].y - a.bodies[0].y) /
    dt
  );
}

export default function CoralSea({ store, runtime, spec }: CoralSeaProps) {
  const quality = useStore(store, (s) => s.quality);
  const openings = useStore(store, (s) => s.openings);
  const reducedMotion = usePrefersReducedMotion();
  const counts = CORAL_COUNTS[quality];
  const bombs = useMemo(() => bombsFor(spec), [spec]);
  const bombHits = useMemo(() => bombs.filter((b) => !b.water), [bombs]);
  const guns = useMemo(() => aaGuns(spec), [spec]);
  // The planes' aerial torpedoes that struck her (the run's: none in the
  // "torpedoes miss" What if), and the Phelps's, from the openings.
  const torpedoHits = useMemo(
    () => openings.filter((o) => o.from === "torpedo"),
    [openings]
  );
  const phelpsHits = useMemo(
    () =>
      openings
        .filter((o) => o.from === "scuttle")
        .sort((a, b) => (a.t ?? 0) - (b.t ?? 0)),
    [openings]
  );

  const mats = useMemo(() => {
    const plane = new MeshStandardMaterial({
      color: new Color(0x2a2d31),
      roughness: 0.7,
      metalness: 0.2,
    });
    const bomb = new MeshStandardMaterial({
      color: new Color(0x1c1d1f),
      roughness: 0.6,
    });
    const flame = new ShaderMaterial({
      vertexShader: FIRE_GLSL.billboardVertex,
      fragmentShader: FIRE_GLSL.flameFragment,
      uniforms: { uStretch: { value: 1.25 } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const puff = new ShaderMaterial({
      vertexShader: FIRE_GLSL.billboardVertex,
      fragmentShader: FIRE_GLSL.smokeFragment,
      uniforms: { uStretch: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
    });
    return { plane, bomb, flame, puff };
  }, []);
  useEffect(
    () => () => {
      for (const m of Object.values(mats)) m.dispose();
    },
    [mats]
  );

  const nPlanes =
    LEVEL_PASSES.reduce((a, p) => a + p.n, 0) +
    MAX_TORPEDO_PLANES +
    bombs.length;
  const planes = useMemo(() => {
    const geo = planeGeometry();
    const m = new InstancedMesh(geo, mats.plane, nPlanes);
    m.name = "coral-planes";
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    return { geo, m };
  }, [mats, nPlanes]);
  const bombMesh = useMemo(() => {
    const geo = new BoxGeometry(2.2, 0.55, 0.55);
    const m = new InstancedMesh(geo, mats.bomb, MAX_BOMBS);
    m.name = "coral-bombs";
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    return { geo, m };
  }, [mats]);
  const nPuffs =
    MAX_SPLASHES * counts.splashPuffs +
    counts.fireball +
    counts.tower +
    counts.smoke +
    counts.flak;
  const puffs = useMemo(() => {
    const b = billboards(nPuffs);
    const m = new Mesh(b.geo, mats.puff);
    m.name = "coral-puffs";
    m.frustumCulled = false;
    m.renderOrder = 2;
    return { ...b, m };
  }, [nPuffs, mats]);
  const nFlames = counts.fireball + counts.flames + counts.tracers;
  const flames = useMemo(() => {
    const b = billboards(nFlames);
    const m = new Mesh(b.geo, mats.flame);
    m.name = "coral-flames";
    m.frustumCulled = false;
    m.renderOrder = 3;
    return { ...b, m };
  }, [nFlames, mats]);
  const glow = useMemo(() => {
    const l = new PointLight(0xff8a3a, 0, 1600, 1.2);
    l.name = "coral-glow";
    return l;
  }, []);
  useEffect(
    () => () => {
      planes.geo.dispose();
      planes.m.dispose();
    },
    [planes]
  );
  useEffect(
    () => () => {
      bombMesh.geo.dispose();
      bombMesh.m.dispose();
    },
    [bombMesh]
  );
  useEffect(
    () => () => {
      puffs.geo.dispose();
      puffs.quad.dispose();
    },
    [puffs]
  );
  useEffect(
    () => () => {
      flames.geo.dispose();
      flames.quad.dispose();
    },
    [flames]
  );
  // The falling bombs are too small to show in the sea's reflection.
  useEffect(() => {
    runtime.noMirror.push(bombMesh.m);
    return () => {
      const i = runtime.noMirror.indexOf(bombMesh.m);
      if (i >= 0) runtime.noMirror.splice(i, 1);
    };
  }, [runtime, bombMesh]);

  // The run's explosions, read again whenever the track grows.
  const runRef = useRef<{
    events: readonly SimEvent[] | null;
    n: number;
    explosions: { t: number; index: number }[];
    blasts: (number | undefined)[];
  }>({ events: null, n: -1, explosions: [], blasts: [] });
  // Where each splash rose (earth), kept per track once its moment is in.
  const splashRef = useRef<{
    track: SimTrack | null;
    at: Map<string, readonly number[]>;
  }>({ track: null, at: new Map() });

  const scratch = useMemo(
    () => ({
      o: new Object3D(),
      zero: new Matrix4().makeScale(0, 0, 0),
      pl: [0, 0, 0, 0, 0] as [number, number, number, number, number],
      bp: [0, 0, 0] as [number, number, number],
      p: [0, 0, 0] as V3,
      sp: [0, 0, 0] as [number, number, number],
      frame: createFrame(),
      fire: { aft: 0, fwd: 0, k: 0 } as FireSpan,
      splashes: [] as Splash[],
      // The planes in sight now (three), for the tracers' aim.
      targets: [] as number[],
      cand: [] as number[][],
      flak: [0, 0, 0] as [number, number, number],
      esc: [0, 0, 0] as [number, number, number],
      g: [0, 0, 0] as V3,
    }),
    []
  );

  /**
   * Where an opening was struck on the sea (earth x, y) and the unit way
   * out from her side there, kept once the track has reached its moment.
   */
  const hitPlace = (
    track: SimTrack,
    h: Opening,
    key: string
  ): readonly number[] | null => {
    const ht = h.t ?? 0;
    const cache = splashRef.current.at;
    const kept = cache.get(key);
    if (kept) return kept;
    const frames = track.frames;
    if (frames.length === 0 || frames[frames.length - 1].t < ht) return null;
    const b = mainBody(sampleTrackInto(track, ht, scratch.frame));
    const sgn = h.side === "port" ? 1 : -1;
    const c = Math.cos(b.yaw);
    const sn = Math.sin(b.yaw);
    const y = sgn * (spec.beam / 2 + 1);
    const out = [
      b.x + c * h.x - sn * y,
      b.y + sn * h.x + c * y,
      -sn * sgn,
      c * sgn,
    ];
    cache.set(key, out);
    return out;
  };

  /** Where a level-frame spot was on the sea at `at` (earth x, y). */
  const levelPlace = (
    track: SimTrack,
    at: number,
    x: number,
    y: number,
    key: string
  ): readonly number[] | null => {
    const cache = splashRef.current.at;
    const kept = cache.get(key);
    if (kept) return kept;
    const frames = track.frames;
    if (frames.length === 0 || frames[frames.length - 1].t < at) return null;
    const b = mainBody(sampleTrackInto(track, at, scratch.frame));
    const c = Math.cos(b.yaw);
    const sn = Math.sin(b.yaw);
    const out = [b.x + c * x - sn * y, b.y + sn * x + c * y];
    cache.set(key, out);
    return out;
  };

  useFrame((state) => {
    const s = store.getState();
    const frame = runtime.frame;
    const track = s.track;
    const { o, zero, pl, bp, p, sp, fire } = scratch;
    const wall = state.clock.elapsedTime * (reducedMotion ? 0.5 : 1);
    const hideAll = () => {
      planes.m.visible = false;
      bombMesh.m.visible = false;
      puffs.m.visible = false;
      flames.m.visible = false;
      glow.intensity = 0;
    };
    if (!frame || !track || track.frames.length === 0) {
      hideAll();
      return;
    }
    planes.m.visible = true;
    bombMesh.m.visible = true;
    const t = frame.t;
    const body = mainBody(frame);
    const cy = Math.cos(body.yaw);
    const sy = Math.sin(body.yaw);
    // Night (the days' light): smoke and spray dim, the fire's glow grows.
    const days = runtime.days;
    const white = days ? days.white : 1;
    const dark = days ? 1 - days.day : 0;

    // The run's explosions (blasts 0–4, the Phelps's 5–7, the sinking 8).
    const run = runRef.current;
    if (run.events !== track.events || run.n !== track.events.length) {
      run.events = track.events;
      run.n = track.events.length;
      run.explosions = explosionsOf(track.events);
      run.blasts = blastTimes(run.explosions);
    }
    if (splashRef.current.track !== track) {
      splashRef.current.track = track;
      splashRef.current.at.clear();
    }

    // Level frame → three (her yaw, not her list).
    const L = (x: number, y: number, z: number, out: V3) => {
      const ex = body.x + cy * x - sy * y;
      const ey = body.y + sy * x + cy * y;
      out[0] = ex;
      out[1] = z;
      out[2] = -ey;
      return out;
    };
    const targets = scratch.targets;
    targets.length = 0;
    const setPlane = (k: number, h: number, pitch: number, roll: number) => {
      targets.push(o.position.x, o.position.y, o.position.z);
      o.rotation.order = "YZX";
      o.rotation.set(roll, h, pitch);
      o.scale.setScalar(CORAL_PLANE_SCALE);
      o.updateMatrix();
      planes.m.setMatrixAt(k, o.matrix);
    };

    // --- The planes.
    let k = 0;
    for (const pass of LEVEL_PASSES)
      for (let j = 0; j < pass.n; j += 1, k += 1) {
        if (levelPassAt(pass, j, t, pl)) {
          L(pl[0], pl[1], pl[2], p);
          o.position.set(p[0], p[1], p[2]);
          setPlane(k, body.yaw + pl[3], 0, 0.08 * Math.sin(t * 0.4 + j));
        } else planes.m.setMatrixAt(k, zero);
      }
    // Torpedo planes: along each torpedo's track (earth), where it struck.
    for (let j = 0; j < MAX_TORPEDO_PLANES; j += 1, k += 1) {
      const hit = torpedoHits[j];
      const at = hit ? hitPlace(track, hit, `tp${j}`) : null;
      const tau = hit ? t - ((hit.t ?? 0) - RUN_IN_S) : 0;
      if (at && torpedoPlaneAt(at[0], at[1], at[2], at[3], tau, pl)) {
        o.position.set(pl[0], pl[2], -pl[1]);
        setPlane(k, pl[3], pl[4], 0.06 * Math.sin(t * 0.7 + j));
      } else planes.m.setMatrixAt(k, zero);
    }
    // Dive bombers, one a bomb.
    for (const b of bombs) {
      if (diveAt(b, t, pl)) {
        L(pl[0], pl[1], pl[2], p);
        o.position.set(p[0], p[1], p[2]);
        setPlane(k, body.yaw + b.dir, pl[4], 0);
      } else planes.m.setMatrixAt(k, zero);
      k += 1;
    }
    for (; k < nPlanes; k += 1) planes.m.setMatrixAt(k, zero);
    planes.m.instanceMatrix.needsUpdate = true;

    // --- The bombs falling (a hit falls onto her ship frame).
    let nb = 0;
    for (const b of bombs) {
      if (nb >= MAX_BOMBS || !bombAt(b, t, bp)) continue;
      if (b.water) L(bp[0], bp[1], bp[2], p);
      else shipToThreeInto(body, bp, p);
      o.position.set(p[0], p[1], p[2]);
      o.rotation.order = "YZX";
      o.rotation.set(0, body.yaw + b.dir, -1.2);
      o.scale.setScalar(1);
      o.updateMatrix();
      bombMesh.m.setMatrixAt(nb, o.matrix);
      nb += 1;
    }
    for (; nb < MAX_BOMBS; nb += 1) bombMesh.m.setMatrixAt(nb, zero);
    bombMesh.m.instanceMatrix.needsUpdate = true;

    // --- Puffs.
    const pPos = puffs.pos.array as Float32Array;
    const pCol = puffs.col.array as Float32Array;
    const pSize = puffs.size.array as Float32Array;
    let n = 0;
    const put = (
      x: number,
      y: number,
      z: number,
      size: number,
      r: number,
      g: number,
      bl: number,
      a: number,
      seed: number
    ) => {
      pPos[n * 3] = x;
      pPos[n * 3 + 1] = y;
      pPos[n * 3 + 2] = z;
      pSize[n * 3] = size;
      pSize[n * 3 + 1] = (seed - 0.5) * 1.5;
      pSize[n * 3 + 2] = seed;
      pCol[n * 4] = r;
      pCol[n * 4 + 1] = g;
      pCol[n * 4 + 2] = bl;
      pCol[n * 4 + 3] = a;
      n += 1;
    };
    const hide = () => {
      pSize[n * 3] = 0;
      pCol[n * 4 + 3] = 0;
      n += 1;
    };

    // The splash columns standing now: near misses, the torpedoes' hits,
    // the Phelps's, and the water thrown up as she goes.
    const live = scratch.splashes;
    live.length = 0;
    for (let i = 0; i < bombs.length; i += 1) {
      const b = bombs[i];
      if (!b.water || t < b.t || t > b.t + SPLASH_LIFE_S) continue;
      const at = levelPlace(track, b.t, b.x, b.y, `nm${i}`);
      if (at) live.push({ t: b.t, ex: at[0], ey: at[1], big: 1 });
    }
    for (let i = 0; i < torpedoHits.length; i += 1) {
      const h = torpedoHits[i];
      const ht = h.t ?? 0;
      if (t < ht || t > ht + SPLASH_LIFE_S) continue;
      const at = hitPlace(track, h, `tc${i}`);
      if (at) live.push({ t: ht, ex: at[0], ey: at[1], big: 1.15 });
    }
    for (const e of run.explosions) {
      if (t < e.t || t > e.t + SPLASH_LIFE_S) continue;
      if (isPhelpsHit(e.index)) {
        const h = phelpsHits[e.index - LEX_EXPLOSION.firstPhelps];
        const at = h ? hitPlace(track, h, `ph${e.index}`) : null;
        if (at) live.push({ t: e.t, ex: at[0], ey: at[1], big: 1.5 });
      } else if (e.index === LEX_EXPLOSION.sinking) {
        const at = levelPlace(track, e.t, 0, 0, "sink");
        if (at) live.push({ t: e.t, ex: at[0], ey: at[1], big: 1.4 });
      }
    }
    for (let c = 0; c < MAX_SPLASHES; c += 1) {
      const h = live[c];
      const age = h ? t - h.t : -1;
      for (let j = 0; j < counts.splashPuffs; j += 1) {
        if (!h) {
          hide();
          continue;
        }
        const f = j / Math.max(1, counts.splashPuffs - 1);
        const rise = smooth(0, SPLASH_RISE_S, age);
        const fall = smooth(SPLASH_RISE_S, SPLASH_LIFE_S, age);
        const height = SPLASH_HEIGHT_M * h.big * f * rise * (1 - 0.55 * fall);
        const wob = (hash(j, c + 3) - 0.5) * 7 * (0.3 + f) * h.big;
        const fade = 1 - smooth(SPLASH_LIFE_S * 0.5, SPLASH_LIFE_S, age);
        const w = 0.12 + 0.88 * white;
        put(
          h.ex + wob,
          height + 1,
          -(h.ey + (hash(j, c + 9) - 0.5) * 6 * h.big),
          (9 + 14 * f + 10 * fall) * h.big,
          0.93 * w,
          0.95 * w,
          0.97 * w,
          0.85 * fade,
          hash(j, c)
        );
      }
    }

    // The latest blast: its fireball's dark rolls and its smoke tower.
    let blast: { t: number; index: number } | null = null;
    for (const e of run.explosions)
      if (
        e.t <= t &&
        (e.index < LEX_EXPLOSION.firstPhelps ||
          e.index === LEX_EXPLOSION.sinking)
      )
        blast = e;
    const look = blast ? blastLook(blast.index) : null;
    const blastAge = blast ? t - blast.t : -1;
    const bx = look ? onHull(spec, look.x) : 0;
    const by = look ? acrossHull(spec, look.y) : 0;
    const bz = look
      ? spec.id === "lexington"
        ? look.z
        : look.side
          ? spec.sheerZ(bx) - 4
          : deckTopAt(spec, bx)
      : 0;
    // The sinking's blast is at the sea, wherever she is now.
    const sinking = blast?.index === LEX_EXPLOSION.sinking;
    const blastAt = (x: number, y: number, z: number, out: V3) => {
      if (sinking) {
        L(x, y, 0, out);
        out[1] = Math.max(0, z - bz) + 2;
        return out;
      }
      sp[0] = x;
      sp[1] = y;
      sp[2] = z;
      return shipToThreeInto(body, sp, out);
    };
    const side = look?.side ? Math.sign(by) : 0;
    for (let j = 0; j < counts.fireball; j += 1) {
      if (!look || blastAge < 0 || blastAge > FIREBALL_LIFE_S) {
        hide();
        continue;
      }
      const g = smooth(0, FIREBALL_GROW_S, blastAge);
      const darken = smooth(1, FIREBALL_LIFE_S, blastAge);
      const fade = 1 - smooth(FIREBALL_LIFE_S * 0.6, FIREBALL_LIFE_S, blastAge);
      const a = hash(j, 71) * Math.PI * 2;
      const r = look.r * g * (0.2 + 0.8 * hash(j, 72));
      blastAt(
        bx + Math.cos(a) * r * 0.8,
        by + Math.sin(a) * r * 0.5 + side * r * 0.8,
        bz + r * (0.3 + 0.9 * hash(j, 73)) + look.r * 0.5 * g,
        p
      );
      put(
        p[0],
        p[1],
        p[2],
        (12 + 0.5 * look.r * g) * (0.6 + 0.6 * hash(j, 74)),
        (0.75 - 0.68 * darken) * (0.25 + 0.75 * white),
        (0.3 - 0.26 * darken) * (0.25 + 0.75 * white),
        0.05 * (0.25 + 0.75 * white),
        0.95 * fade,
        hash(j, 75)
      );
    }
    // Her speed through the air leans the smoke aft (and the wind's 15
    // knots from the south-east, from ahead as she steamed into it).
    const drift = 7.7 + Math.min(16, realSpeed(track.frames, t));
    for (let j = 0; j < counts.tower; j += 1) {
      if (!look || blastAge < 0 || blastAge > TOWER_LIFE_S) {
        hide();
        continue;
      }
      const life = 30 * (0.8 + 0.4 * hash(j, 41));
      const born = (j / counts.tower) * life;
      if (blastAge < born * 0.2) {
        hide();
        continue;
      }
      const ph = ((((wall + born) / life) % 1) + 1) % 1;
      const h = 8 + look.tower * ph;
      // It climbs about 30 m a second: nothing above its top yet.
      if (h > 12 + 30 * blastAge) {
        hide();
        continue;
      }
      const lean = h * 0.35 * (drift / 12);
      blastAt(bx, by, bz, p);
      const swell = smooth(0, 15, blastAge);
      const fade = 1 - smooth(TOWER_LIFE_S * 0.6, TOWER_LIFE_S, blastAge);
      const grey =
        (0.035 + 0.04 * hash(j, 46) + 0.09 * ph) * (0.3 + 0.7 * white);
      put(
        p[0] - cy * lean + (hash(j, 44) - 0.5) * h * 0.15,
        p[1] + h,
        p[2] + sy * lean + (hash(j, 45) - 0.5) * h * 0.12,
        (20 + 0.28 * h) * (0.6 + 0.4 * swell),
        grey,
        grey,
        grey * 1.05,
        0.82 * (1 - smooth(0.6, 1, ph)) * fade,
        hash(j, 47)
      );
    }

    // The fire's smoke, pouring off her downwind (aft) from the span.
    fireAt(run.blasts, t, fire);
    const lex = spec.id === "lexington";
    const fAft = onHull(spec, fire.aft);
    const fFwd = onHull(spec, fire.fwd);
    const span = Math.max(1, fFwd - fAft);
    for (let j = 0; j < counts.smoke; j += 1) {
      if (fire.k <= 0.01) {
        hide();
        continue;
      }
      const life = SMOKE_LIFE_S * (0.75 + 0.5 * hash(j, 81));
      const a = (((wall / life + hash(j, 82)) % 1) + 1) % 1;
      const age = a * life;
      const x = fAft + span * hash(j, 83);
      const top = deckTopAt(spec, x);
      sp[0] = x;
      sp[1] = (hash(j, 84) - 0.5) * spec.beam * 0.7;
      sp[2] = top;
      shipToThreeInto(body, sp, p);
      if (p[1] < 0.3) {
        hide();
        continue;
      }
      const rise = 3 + 5.6 * Math.pow(age, 0.9) * (0.6 + 0.4 * fire.k);
      const back = drift * age * 0.7;
      const spread = 3 + age * 1.6;
      const grey =
        (0.05 + 0.05 * hash(j, 85) + 0.14 * a) * (0.25 + 0.75 * white);
      // Lit orange from below by the flames at night.
      const glowUp = dark * (1 - smooth(0, 0.35, a)) * 0.5;
      put(
        p[0] - cy * back + (hash(j, 86) - 0.5) * spread,
        p[1] + rise,
        p[2] + sy * back + (hash(j, 87) - 0.5) * spread,
        (10 + age * 3.2) * (0.7 + 0.5 * fire.k),
        grey + glowUp * 0.9,
        grey + glowUp * 0.35,
        grey * 1.05,
        0.85 *
          Math.pow(1 - a, 1.1) *
          Math.min(1, a * 25) *
          Math.min(1, fire.k * 2.5),
        hash(j, 88)
      );
    }
    // The anti-aircraft shells' black bursts round the high planes: each
    // where a plane was when it burst (level frame, as the planes are).
    // None with reduced motion (as the tracers): sudden bursts in the sky.
    const cand = scratch.cand;
    let nc = 0;
    const take = () => {
      if (pl[2] < FLAK_MIN_Z) return;
      if (!cand[nc]) cand[nc] = [0, 0, 0, 0];
      cand[nc][0] = pl[0];
      cand[nc][1] = pl[1];
      cand[nc][2] = pl[2];
      cand[nc][3] = pl[3];
      nc += 1;
    };
    for (let i = 0; i < counts.flak; i += 1) {
      const born = reducedMotion ? null : flakBorn(i, counts.flak, t);
      if (born === null || born < AA_FROM || born > AA_TO) {
        hide();
        continue;
      }
      nc = 0;
      for (const pass of LEVEL_PASSES)
        for (let j = 0; j < pass.n; j += 1)
          if (levelPassAt(pass, j, born, pl)) take();
      for (const b of bombs) if (diveAt(b, born, pl)) take();
      if (nc === 0) {
        hide();
        continue;
      }
      const tgt = cand[Math.floor(hash(i, born) * nc) % nc];
      flakPlace(tgt, born, i, scratch.flak);
      L(scratch.flak[0], scratch.flak[1], scratch.flak[2], p);
      const age = t - born;
      const grow = smooth(0, FLAK_GROW_S, age);
      const fade = 1 - smooth(FLAK_LIFE_S * 0.35, FLAK_LIFE_S, age);
      const grey = (0.05 + 0.05 * hash(i, 91)) * (0.4 + 0.6 * white);
      put(
        p[0] + age * 1.2,
        p[1] + age * 0.6,
        p[2],
        (5 + 9 * grow + age * 0.8) * (0.8 + 0.4 * hash(i, 92)),
        grey,
        grey,
        grey,
        0.9 * grow * fade,
        hash(i, 93)
      );
    }
    for (; n < nPuffs;) hide();
    puffs.pos.needsUpdate = true;
    puffs.col.needsUpdate = true;
    puffs.size.needsUpdate = true;
    puffs.m.visible = true;

    // --- Flames: the fireball, the bomb hits' flashes, the fire.
    const fPos = flames.pos.array as Float32Array;
    const fCol = flames.col.array as Float32Array;
    const fSize = flames.size.array as Float32Array;
    let glowK = 0;
    const flame = (
      i: number,
      q: V3,
      size: number,
      r: number,
      g: number,
      b: number,
      a: number,
      tilt: number,
      seed: number
    ) => {
      fPos[i * 3] = q[0];
      fPos[i * 3 + 1] = q[1];
      fPos[i * 3 + 2] = q[2];
      fSize[i * 3] = size;
      fSize[i * 3 + 1] = tilt;
      fSize[i * 3 + 2] = seed;
      fCol[i * 4] = r;
      fCol[i * 4 + 1] = g;
      fCol[i * 4 + 2] = b;
      fCol[i * 4 + 3] = a;
    };
    // The fireball first.
    for (let i = 0; i < counts.fireball; i += 1) {
      fSize[i * 3] = 0;
      fCol[i * 4 + 3] = 0;
      if (!look || blastAge < 0 || blastAge >= FIREBALL_LIFE_S) continue;
      const seed = hash(i, 51);
      const flick = 0.75 + 0.25 * Math.sin(wall * (6 + 4 * seed) + i);
      const g = smooth(0, FIREBALL_GROW_S, blastAge);
      const fade = 1 - smooth(FIREBALL_GROW_S, FIREBALL_LIFE_S, blastAge);
      const a = seed * Math.PI * 2;
      const r = look.r * g * (0.3 + 0.7 * hash(i, 53));
      blastAt(
        bx + Math.cos(a) * r * 0.8,
        by + Math.sin(a) * r * 0.5 + side * r * 0.8,
        bz + r * (0.4 + 0.9 * hash(i, 52)) + look.r * 0.45 * g,
        p
      );
      // The first moment: a deep orange flash, bright enough to bloom.
      const flash = 1 - smooth(0, 0.8, blastAge);
      flame(
        i,
        p,
        (14 + 0.6 * look.r * g) * (0.6 + 0.6 * hash(i, 54)),
        1.3 + 0.9 * flash,
        0.36 - 0.2 * g + 0.35 * flash,
        0.04 + 0.12 * flash,
        (0.24 + 0.4 * flash) * fade * flick,
        (seed - 0.5) * 0.6,
        seed
      );
      glowK = Math.max(glowK, (1.4 * fade + 0.6) * (look.r / 55) + 2 * flash);
    }
    // Then the fire (and the bomb hits' flashes and small fires).
    const fireN = counts.flames;
    for (let i = 0; i < fireN; i += 1) {
      const slot = counts.fireball + i;
      fSize[slot * 3] = 0;
      fCol[slot * 4 + 3] = 0;
      const seed = hash(i, 61);
      const flick = 0.75 + 0.25 * Math.sin(wall * (6 + 4 * seed) + i);
      // The first eight: each bomb hit's flash, then a small fire there
      // for a few minutes (put out by her crew).
      if (i < 8) {
        const hb = bombHits[i % 2];
        const age = hb ? t - hb.t : -1;
        if (hb && age >= 0 && age < 240) {
          const flash = 1 - smooth(0.2, 2.2, age);
          const small = (1 - smooth(150, 240, age)) * smooth(1, 6, age);
          sp[0] = hb.x + (hash(i, 55) - 0.5) * 6;
          sp[1] = hb.y + (hash(i, 56) - 0.5) * 4;
          sp[2] = hb.z + 3 * hash(i, 57) * (flash > 0.01 ? 1 : 0.4);
          shipToThreeInto(body, sp, p);
          if (flash > 0.01) {
            flame(
              i + counts.fireball,
              p,
              10 + 8 * hash(i, 58),
              2.4,
              1.6,
              0.8,
              0.7 * flash,
              0,
              seed
            );
            glowK = Math.max(glowK, flash * 1.5);
          } else if (small > 0.01) {
            const ph = (wall / (0.7 + 0.6 * seed) + hash(i, 59)) % 1;
            p[1] += ph * 4;
            flame(
              i + counts.fireball,
              p,
              (3 + 3 * hash(i, 63)) * (1 - 0.5 * ph),
              2.0,
              0.7 - 0.45 * ph,
              0.12,
              small * Math.pow(Math.sin(Math.PI * ph), 0.6) * 0.35,
              (hash(i, 64) - 0.5) * 0.4,
              seed
            );
            glowK = Math.max(glowK, 0.15 * small);
          }
          continue;
        }
      }
      if (fire.k <= 0.01) continue;
      // Along the span: on her flight deck, out of her hangar's side
      // openings (both sides), and up out of the lift wells once blown.
      const kind = hash(i, 65);
      const x = fAft + span * hash(i, 66);
      const top = deckTopAt(spec, x);
      let lift = 0;
      if (kind < 0.45) {
        sp[0] = x;
        sp[1] = (hash(i, 67) - 0.5) * spec.beam * 0.8;
        sp[2] = top;
      } else if (kind < 0.85) {
        const sideY = hash(i, 68) < 0.5 ? 1 : -1;
        sp[0] = x;
        sp[1] = sideY * (spec.beam / 2 + 0.3);
        sp[2] = lex
          ? LEX_DECK.hangar + 1 + 4.5 * hash(i, 69)
          : top - 2 - 2 * hash(i, 69);
      } else {
        // Out of the forward lift's well (blown up at the first blast).
        sp[0] = onHull(spec, 44) + (hash(i, 70) - 0.5) * 12;
        sp[1] = (hash(i, 71) - 0.5) * 12;
        sp[2] = deckTopAt(spec, sp[0]);
        lift = 1;
      }
      shipToThreeInto(body, sp, p);
      if (p[1] < 0.3) continue;
      const life = 0.7 + 0.6 * seed;
      const ph = (wall / life + hash(i, 72)) % 1;
      const kk = Math.min(1, fire.k * 1.4);
      const rise = ph * (4 + 12 * kk + 8 * lift);
      p[1] += 1 + rise;
      flame(
        slot,
        p,
        (4 + 9 * kk + 6 * lift) * (1 - 0.5 * ph) * (0.7 + 0.6 * hash(i, 73)),
        1.8 + 0.3 * dark,
        0.55 - 0.4 * ph + 0.15 * dark,
        0.06 - 0.05 * ph,
        kk *
          Math.pow(Math.sin(Math.PI * ph), 0.6) *
          (0.26 + 0.14 * dark) *
          flick,
        (hash(i, 74) - 0.5) * 0.4,
        seed
      );
      glowK = Math.max(glowK, 0.45 * fire.k);
    }
    // The tracers: streams of glowing rounds from her guns and two of her
    // escorts at the nearest plane, in bursts (not with reduced motion:
    // they flicker fast).
    let tracing = false;
    const streams = 6;
    const per = Math.floor(counts.tracers / streams);
    const base = counts.fireball + counts.flames;
    for (let sIdx = 0; sIdx < streams; sIdx += 1) {
      const g = scratch.g;
      let gunOk = true;
      if (sIdx < 4) {
        const gun = guns[sIdx];
        L(gun[0], gun[1], gun[2], g);
      } else {
        const e = scratch.esc;
        gunOk = escortAt(sIdx === 4 ? 0 : 3, t, NO_MOMENTS, spec.beam / 2, e);
        L(e[0], e[1], 8, g);
      }
      // The nearest plane.
      let best = -1;
      let bestD = Infinity;
      for (let q = 0; q < targets.length; q += 3) {
        const d = Math.hypot(
          targets[q] - g[0],
          targets[q + 1] - g[1],
          targets[q + 2] - g[2]
        );
        if (d < bestD) {
          bestD = d;
          best = q;
        }
      }
      // A burst's aim: off the plane by a few tens of metres (most miss).
      const burst = Math.floor((t + sIdx * 1.7) / 3.7);
      const ox = (hash(sIdx, burst) - 0.5) * 50;
      const oy = (hash(burst, sIdx + 5) - 0.5) * 30;
      const oz = (hash(sIdx + 9, burst) - 0.5) * 50;
      for (let j = 0; j < per; j += 1) {
        const slot = base + sIdx * per + j;
        fSize[slot * 3] = 0;
        fCol[slot * 4 + 3] = 0;
        if (reducedMotion || !gunOk || best < 0 || t < AA_FROM || t > AA_TO)
          continue;
        const u = tracerRound(sIdx, j, per, t, bestD);
        if (u < 0) continue;
        p[0] = g[0] + (targets[best] + ox - g[0]) * u;
        p[1] = g[1] + (targets[best + 1] + oy - g[1]) * u;
        p[2] = g[2] + (targets[best + 2] + oz - g[2]) * u;
        flame(slot, p, 4.5, 2.6, 0.75, 0.12, 1, 0, hash(sIdx, j));
        tracing = true;
      }
    }
    for (let slot = base + streams * per; slot < nFlames; slot += 1) {
      fSize[slot * 3] = 0;
      fCol[slot * 4 + 3] = 0;
    }
    flames.pos.needsUpdate = true;
    flames.col.needsUpdate = true;
    flames.size.needsUpdate = true;
    flames.m.visible = glowK > 0 || tracing;

    // The fire's light on her, the water and the smoke (it shows at night).
    glow.intensity =
      glowK * (120 + 520 * dark) * (0.85 + 0.15 * Math.sin(wall * 9));
    if (glowK > 0) {
      sp[0] =
        look && blastAge >= 0 && blastAge < FIREBALL_LIFE_S
          ? bx
          : (fAft + fFwd) / 2;
      sp[1] = 0;
      sp[2] = deckTopAt(spec, sp[0]) + 18;
      shipToThreeInto(body, sp, p);
      glow.position.set(p[0], Math.max(p[1], 6), p[2]);
    }
  });

  return (
    <>
      <primitive object={planes.m} />
      <primitive object={bombMesh.m} />
      <primitive object={puffs.m} />
      <primitive object={flames.m} />
      <primitive object={glow} />
    </>
  );
}
