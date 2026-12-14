"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  DynamicDrawUsage,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NormalBlending,
  Object3D,
  PlaneGeometry,
  PointLight,
  ShaderMaterial,
} from "three";
import { useStore } from "zustand";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { memorialRealT } from "@/lib/shipwreck/story";
import {
  BOMB_FALL_S,
  FIREBALL_GROW_S,
  FIREBALL_LIFE_S,
  FIREBALL_R_M,
  MEMORIAL_FADE_S,
  PLANE_HEIGHT_M,
  PLANES_PER_PASS,
  PLANE_SCALE,
  RAID_COUNTS,
  SMOKE_LIFE_S,
  SMOKE_TOP_M,
  SPLASH_HEIGHT_M,
  SPLASH_LIFE_S,
  SPLASH_RISE_S,
  blastX,
  hash,
  impacts,
  planeAt,
  smooth,
} from "./raidMath";
import { shipToThreeInto, type V3 } from "./cameraMath";
import { FIRE_GLSL } from "./FireAtPier";
import type { SceneRuntime } from "./runtime";

/**
 * The air raid over her (spec R11; README "The Arizona's morning"): dark
 * propeller planes in threes on each pass (`bomb.passes`, no markings),
 * bombs falling, the near misses' tall white splashes, the big bomb's
 * flash, the magazine's orange fireball and its tower of black smoke, fires
 * on her forward decks, and an oil sheen spreading on the water. All of it
 * fades when today's memorial comes (PearlHarbor.tsx). Six draws at every
 * tier: planes, bombs, puffs (splashes and smoke), flames, the sheen, and
 * one point light. What happens comes from her real time
 * (`SimFrame.realT`); the flicker from the wall clock.
 */

interface AirRaidProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
}

/** A plain dark propeller plane (no markings): nose +x, wings along z. */
export function planeGeometry(): BufferGeometry {
  const parts: [number, number, number, number, number, number][] = [
    // [cx, cy, cz, sx, sy, sz]
    [0, 0, 0, 10, 1.3, 1.3], // fuselage
    [0.8, -0.2, 0, 2.4, 0.22, 14.5], // wings
    [-4.4, 0.25, 0, 1.3, 0.16, 5], // tailplane
    [-4.5, 1.0, 0, 1.5, 1.8, 0.16], // fin
    [1.5, 0.85, 0, 2.6, 0.6, 0.9], // canopy
    [5.1, 0, 0, 0.25, 2.8, 0.25], // propeller blades (a blur)
    [5.1, 0, 0, 0.25, 0.25, 2.8],
  ];
  const pos: number[] = [];
  const nrm: number[] = [];
  const idx: number[] = [];
  for (const [cx, cy, cz, sx, sy, sz] of parts) {
    const g = new BoxGeometry(sx, sy, sz);
    g.translate(cx, cy, cz);
    const base = pos.length / 3;
    pos.push(...(g.getAttribute("position").array as Float32Array));
    nrm.push(...(g.getAttribute("normal").array as Float32Array));
    const gi = g.index!.array;
    for (let i = 0; i < gi.length; i += 1) idx.push(base + gi[i]);
    g.dispose();
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new Float32BufferAttribute(nrm, 3));
  geo.setIndex(idx);
  return geo;
}

/** A billboard set: one instanced quad, `n` instances (FireAtPier's). */
export function billboards(n: number) {
  const quad = new PlaneGeometry(1, 1);
  const geo = new InstancedBufferGeometry();
  geo.index = quad.index;
  geo.setAttribute("position", quad.getAttribute("position"));
  geo.setAttribute("uv", quad.getAttribute("uv"));
  const pos = new InstancedBufferAttribute(new Float32Array(n * 3), 3);
  const col = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
  const size = new InstancedBufferAttribute(new Float32Array(n * 3), 3);
  for (const a of [pos, col, size]) a.setUsage(DynamicDrawUsage);
  geo.setAttribute("iPos", pos);
  geo.setAttribute("iColor", col);
  geo.setAttribute("iSize", size);
  geo.instanceCount = n;
  return { geo, pos, col, size, quad };
}

/** How many bombs can be falling at once (near misses and the big one). */
const MAX_BOMBS = 4;

export default function AirRaid({ store, runtime, spec }: AirRaidProps) {
  const quality = useStore(store, (s) => s.quality);
  const openings = useStore(store, (s) => s.openings);
  const track = useStore(store, (s) => s.track);
  const reducedMotion = usePrefersReducedMotion();
  const bomb = spec.bomb!;
  const counts = RAID_COUNTS[quality];
  const hits = useMemo(() => impacts(spec, openings), [spec, openings]);
  const blast = useMemo(() => blastX(bomb, openings), [bomb, openings]);
  const memorialT = useMemo(() => memorialRealT(track, spec), [track, spec]);
  const splashes = useMemo(() => hits.filter((h) => h.water), [hits]);

  const mats = useMemo(() => {
    const plane = new MeshStandardMaterial({
      color: new Color(0x2a2d31),
      roughness: 0.7,
      metalness: 0.2,
    });
    const bombMat = new MeshStandardMaterial({
      color: new Color(0x1c1d1f),
      roughness: 0.6,
    });
    const flame = new ShaderMaterial({
      vertexShader: FIRE_GLSL.billboardVertex,
      fragmentShader: FIRE_GLSL.flameFragment,
      uniforms: { uStretch: { value: 1.2 } },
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
    const oil = new MeshBasicMaterial({
      color: new Color(0x15120e),
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    return { plane, bombMat, flame, puff, oil };
  }, []);
  useEffect(
    () => () => {
      for (const m of Object.values(mats)) m.dispose();
    },
    [mats]
  );

  const nPlanes = bomb.passes.length * PLANES_PER_PASS;
  const planes = useMemo(() => {
    const geo = planeGeometry();
    const m = new InstancedMesh(geo, mats.plane, nPlanes);
    m.name = "raid-planes";
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    return { geo, m };
  }, [mats, nPlanes]);
  const bombs = useMemo(() => {
    const geo = new BoxGeometry(2.2, 0.55, 0.55);
    const m = new InstancedMesh(geo, mats.bombMat, MAX_BOMBS);
    m.name = "raid-bombs";
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    return { geo, m };
  }, [mats]);
  const nPuffs =
    Math.max(1, splashes.length) * counts.splashPuffs +
    counts.smoke +
    counts.fireball;
  const puffs = useMemo(() => {
    const b = billboards(nPuffs);
    const m = new Mesh(b.geo, mats.puff);
    m.name = "raid-puffs";
    m.frustumCulled = false;
    m.renderOrder = 2;
    return { ...b, m };
  }, [nPuffs, mats]);
  const flames = useMemo(() => {
    const b = billboards(counts.flames);
    const m = new Mesh(b.geo, mats.flame);
    m.name = "raid-flames";
    m.frustumCulled = false;
    m.renderOrder = 3;
    return { ...b, m };
  }, [counts.flames, mats]);
  const oil = useMemo(() => {
    const geo = new CircleGeometry(1, 40);
    geo.rotateX(-Math.PI / 2);
    const m = new Mesh(geo, mats.oil);
    m.name = "raid-oil";
    m.renderOrder = 1;
    m.visible = false;
    return { geo, m };
  }, [mats]);
  const glow = useMemo(() => {
    const l = new PointLight(0xff8a3a, 0, 1400, 1.2);
    l.name = "raid-glow";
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
      bombs.geo.dispose();
      bombs.m.dispose();
    },
    [bombs]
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
  useEffect(() => () => oil.geo.dispose(), [oil]);

  const scratch = useMemo(
    () => ({
      o: new Object3D(),
      zero: new Matrix4().makeScale(0, 0, 0),
      pl: [0, 0, 0, 0] as [number, number, number, number],
      p: [0, 0, 0] as V3,
      sp: [0, 0, 0] as [number, number, number],
    }),
    []
  );

  useFrame((state) => {
    const frame = runtime.frame;
    const body = frame?.bodies[0];
    const rt = frame?.realT ?? store.getState().t;
    const wall = state.clock.elapsedTime * (reducedMotion ? 0.5 : 1);
    const { o, zero, pl, p, sp } = scratch;
    // Today: the raid's marks fade as the memorial comes.
    const today =
      memorialT === null
        ? 0
        : smooth(memorialT, memorialT + MEMORIAL_FADE_S, rt);
    const live = 1 - today;
    // Level frame (x fwd, y port, z up) → three (x, z, −y).
    const L = (x: number, y: number, z: number) => o.position.set(x, z, -y);

    // --- Planes: each pass's vee of three, flying straight over her.
    let k = 0;
    for (let pass = 0; pass < bomb.passes.length; pass += 1)
      for (let j = 0; j < PLANES_PER_PASS; j += 1, k += 1) {
        if (live > 0 && planeAt(bomb, pass, j, rt, pl)) {
          L(pl[0], pl[1], pl[2]);
          o.rotation.set(0, pl[3], 0.08 * Math.sin(rt * 0.4 + j));
          o.scale.setScalar(PLANE_SCALE);
          o.updateMatrix();
          planes.m.setMatrixAt(k, o.matrix);
        } else planes.m.setMatrixAt(k, zero);
      }
    planes.m.instanceMatrix.needsUpdate = true;

    // --- Bombs: each falls the last few seconds before it lands.
    let b = 0;
    for (const h of hits) {
      if (b >= MAX_BOMBS) break;
      const u = (rt - (h.t - BOMB_FALL_S)) / BOMB_FALL_S;
      if (u < 0 || u >= 1 || live <= 0) continue;
      const groundZ = h.water ? 0 : 14;
      const z = groundZ + (PLANE_HEIGHT_M - groundZ) * (1 - u * u);
      L(h.x - 40 * (1 - u), h.y, z);
      o.rotation.set(0, 0, -0.3 - 1.1 * u);
      o.scale.setScalar(1);
      o.updateMatrix();
      bombs.m.setMatrixAt(b, o.matrix);
      b += 1;
    }
    for (; b < MAX_BOMBS; b += 1) bombs.m.setMatrixAt(b, zero);
    bombs.m.instanceMatrix.needsUpdate = true;

    // --- Puffs: the splashes' white columns, then the smoke's black tower.
    const pPos = puffs.pos.array as Float32Array;
    const pCol = puffs.col.array as Float32Array;
    const pSize = puffs.size.array as Float32Array;
    let n = 0;
    const put = (
      x: number,
      y: number,
      z: number,
      s: number,
      r: number,
      g: number,
      bl: number,
      a: number,
      seed: number
    ) => {
      pPos[n * 3] = x;
      pPos[n * 3 + 1] = y;
      pPos[n * 3 + 2] = z;
      pSize[n * 3] = s;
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
    for (let c = 0; c < Math.max(1, splashes.length); c += 1) {
      const h = splashes[c];
      const age = h ? rt - h.t : -1;
      for (let j = 0; j < counts.splashPuffs; j += 1) {
        if (!h || age < 0 || age > SPLASH_LIFE_S || live <= 0) {
          hide();
          continue;
        }
        const f = j / Math.max(1, counts.splashPuffs - 1);
        const rise = smooth(0, SPLASH_RISE_S, age);
        // Up fast, then the top falls back as spray drifting down.
        const fall = smooth(SPLASH_RISE_S, SPLASH_LIFE_S, age);
        const big = h.big ? 1.3 : 1;
        const height = SPLASH_HEIGHT_M * big * f * rise * (1 - 0.55 * fall);
        const wob = (hash(j, c + 3) - 0.5) * 6 * (0.3 + f);
        L(h.x + wob, h.y + (hash(j, c + 9) - 0.5) * 5, height + 1);
        const fade = 1 - smooth(SPLASH_LIFE_S * 0.5, SPLASH_LIFE_S, age);
        put(
          o.position.x,
          o.position.y,
          o.position.z,
          (9 + 14 * f + 10 * fall) * big,
          0.93,
          0.95,
          0.97,
          0.85 * fade * live,
          hash(j, c)
        );
      }
    }
    // The magazine's fireball: orange puffs flung out and up, darkening
    // to smoke (blended, so it reads as orange against the morning sky).
    const blastAge = blast === null ? -1 : rt - bomb.blastT;
    for (let j = 0; j < counts.fireball; j += 1) {
      if (
        blast === null ||
        blastAge < 0 ||
        blastAge > FIREBALL_LIFE_S ||
        live <= 0 ||
        !body
      ) {
        hide();
        continue;
      }
      const g = smooth(0, FIREBALL_GROW_S, blastAge);
      const dark = smooth(1, FIREBALL_LIFE_S, blastAge);
      const fade = 1 - smooth(FIREBALL_LIFE_S * 0.6, FIREBALL_LIFE_S, blastAge);
      const a = hash(j, 71) * Math.PI * 2;
      const r = FIREBALL_R_M * g * (0.2 + 0.8 * hash(j, 72));
      sp[0] = blast + Math.cos(a) * r * 0.8;
      sp[1] = Math.sin(a) * r * 0.6;
      sp[2] = 14 + r * (0.3 + 0.9 * hash(j, 73)) + 30 * g;
      shipToThreeInto(body, sp, p);
      put(
        p[0],
        p[1],
        p[2],
        (14 + 26 * g) * (0.6 + 0.6 * hash(j, 74)),
        1.0 - 0.85 * dark,
        0.5 - 0.4 * dark + 0.25 * (1 - g),
        0.1,
        0.95 * fade,
        hash(j, 75)
      );
    }
    // The black smoke column from her blast, rising and leaning downwind.
    for (let j = 0; j < counts.smoke; j += 1) {
      if (blast === null || blastAge < 0 || live <= 0 || !body) {
        hide();
        continue;
      }
      const life = SMOKE_LIFE_S * (0.8 + 0.4 * hash(j, 41));
      const born = (j / counts.smoke) * life;
      // Before the column has filled, puffs appear from the bottom up.
      if (blastAge < born * 0.25) {
        hide();
        continue;
      }
      const ph = ((blastAge + born) / life) % 1;
      const h = 12 + SMOKE_TOP_M * ph;
      sp[0] = blast + (hash(j, 42) - 0.5) * 18;
      sp[1] = (hash(j, 43) - 0.5) * 10;
      sp[2] = 14;
      shipToThreeInto(body, sp, p);
      const lean = h * 0.25;
      const swell = smooth(0, 20, blastAge);
      put(
        p[0] - lean * 0.5 + (hash(j, 44) - 0.5) * h * 0.15,
        p[1] + h - 12,
        p[2] - lean + (hash(j, 45) - 0.5) * h * 0.12,
        (18 + 0.3 * h) * (0.6 + 0.4 * swell),
        0.07 + 0.05 * hash(j, 46),
        0.07 + 0.04 * hash(j, 46),
        0.08 + 0.04 * hash(j, 46),
        0.8 * (1 - smooth(0.6, 1, ph)) * live,
        hash(j, 47)
      );
    }
    for (; n < nPuffs;) hide();
    puffs.pos.needsUpdate = true;
    puffs.col.needsUpdate = true;
    puffs.size.needsUpdate = true;
    puffs.m.visible = live > 0;

    // --- Flames: the hit's flash, the fireball, then fires on her decks.
    const fPos = flames.pos.array as Float32Array;
    const fCol = flames.col.array as Float32Array;
    const fSize = flames.size.array as Float32Array;
    const big = hits.find((h) => h.big && !h.water);
    const hitAge = big ? rt - big.t : -1;
    let glowK = 0;
    for (let i = 0; i < counts.flames; i += 1) {
      fSize[i * 3] = 0;
      fCol[i * 4 + 3] = 0;
      if (!body || live <= 0) continue;
      const seed = hash(i, 51);
      const flick = 0.75 + 0.25 * Math.sin(wall * (6 + 4 * seed) + i);
      // The fireball: puffs flung out and up, growing, then fading.
      if (blast !== null && blastAge >= 0 && blastAge < FIREBALL_LIFE_S) {
        const g = smooth(0, FIREBALL_GROW_S, blastAge);
        const fade = 1 - smooth(FIREBALL_GROW_S, FIREBALL_LIFE_S, blastAge);
        const a = seed * Math.PI * 2;
        const e = hash(i, 52);
        const r = FIREBALL_R_M * g * (0.3 + 0.7 * hash(i, 53));
        sp[0] = blast + Math.cos(a) * r * 0.8;
        sp[1] = Math.sin(a) * r * 0.6;
        sp[2] = 14 + r * (0.4 + 0.9 * e) + 25 * g;
        shipToThreeInto(body, sp, p);
        fPos[i * 3] = p[0];
        fPos[i * 3 + 1] = p[1];
        fPos[i * 3 + 2] = p[2];
        fSize[i * 3] = (16 + 30 * g) * (0.6 + 0.6 * hash(i, 54));
        fSize[i * 3 + 1] = (seed - 0.5) * 0.6;
        fSize[i * 3 + 2] = seed;
        fCol[i * 4] = 1.7;
        fCol[i * 4 + 1] = 0.55 - 0.3 * g;
        fCol[i * 4 + 2] = 0.08;
        fCol[i * 4 + 3] = 0.32 * fade * flick;
        glowK = Math.max(glowK, 1.4 * fade + 0.6);
        continue;
      }
      // The big bomb's flash where it struck (before the magazine).
      if (hitAge >= 0 && hitAge < 2.5 && big && i < 8) {
        const fade = 1 - smooth(0.3, 2.5, hitAge);
        sp[0] = big.x + (hash(i, 55) - 0.5) * 6;
        sp[1] = (hash(i, 56) - 0.5) * 6;
        sp[2] = 15 + 4 * hash(i, 57);
        shipToThreeInto(body, sp, p);
        fPos[i * 3] = p[0];
        fPos[i * 3 + 1] = p[1];
        fPos[i * 3 + 2] = p[2];
        fSize[i * 3] = 10 + 6 * hash(i, 58);
        fSize[i * 3 + 2] = seed;
        fCol[i * 4] = 2.4;
        fCol[i * 4 + 1] = 1.6;
        fCol[i * 4 + 2] = 0.8;
        fCol[i * 4 + 3] = 0.6 * fade;
        glowK = Math.max(glowK, fade);
        continue;
      }
      // Fires on her forward decks after the blast (or round the hit).
      const firesFrom = blast !== null ? bomb.blastT + 4 : big ? big.t + 2 : -1;
      if (firesFrom < 0 || rt < firesFrom) continue;
      const k2 = smooth(firesFrom, firesFrom + 20, rt);
      const centre = blast ?? big!.x;
      const life = 0.7 + 0.6 * seed;
      const ph = (wall / life + hash(i, 59)) % 1;
      sp[0] = centre + (hash(i, 60) - 0.5) * 60;
      sp[1] = (hash(i, 61) - 0.5) * 22;
      sp[2] = 14 + 3 * hash(i, 62);
      shipToThreeInto(body, sp, p);
      const rise = ph * (4 + 10 * k2);
      fPos[i * 3] = p[0];
      fPos[i * 3 + 1] = Math.max(p[1], 0.5) + 1.5 + rise;
      fPos[i * 3 + 2] = p[2];
      fSize[i * 3] = (4 + 8 * k2) * (1 - 0.5 * ph) * (0.7 + 0.6 * hash(i, 63));
      fSize[i * 3 + 1] = (hash(i, 64) - 0.5) * 0.4;
      fSize[i * 3 + 2] = seed;
      fCol[i * 4] = 2.0;
      fCol[i * 4 + 1] = 0.7 - 0.45 * ph;
      fCol[i * 4 + 2] = 0.12 - 0.1 * ph;
      fCol[i * 4 + 3] =
        k2 * Math.pow(Math.sin(Math.PI * ph), 0.6) * 0.32 * live;
      glowK = Math.max(glowK, 0.35 * k2);
    }
    flames.pos.needsUpdate = true;
    flames.col.needsUpdate = true;
    flames.size.needsUpdate = true;
    flames.m.visible = glowK > 0;

    // The fire's light on her, the water and the smoke.
    glow.intensity = 260 * glowK * live * (0.85 + 0.15 * Math.sin(wall * 9));
    if (body && glowK > 0) {
      sp[0] = blast ?? big?.x ?? 0;
      sp[1] = 0;
      sp[2] = 30;
      shipToThreeInto(body, sp, p);
      glow.position.set(p[0], p[1], p[2]);
    }

    // --- The oil sheen spreading from her after the blast (or the hit),
    // thinning to today's black tears.
    const oilFrom = blast !== null ? bomb.blastT : big ? big.t : null;
    if (oilFrom !== null && rt > oilFrom) {
      const g = smooth(oilFrom, oilFrom + 300, rt);
      const r = 25 + 45 * g;
      const cx = (blast ?? big!.x) - 30 * g;
      oil.m.position.set(cx, 0.06, 0);
      oil.m.scale.set(r * 1.6, 1, r);
      mats.oil.opacity = 0.3 * g * live + 0.12 * today;
      oil.m.visible = true;
    } else oil.m.visible = false;
  });

  return (
    <>
      <primitive object={planes.m} />
      <primitive object={bombs.m} />
      <primitive object={puffs.m} />
      <primitive object={flames.m} />
      <primitive object={oil.m} />
      <primitive object={glow} />
    </>
  );
}
