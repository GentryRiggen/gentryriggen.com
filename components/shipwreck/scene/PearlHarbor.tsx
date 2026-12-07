"use client";
/* eslint-disable react-hooks/immutability -- three.js objects and the scene runtime are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  BufferAttribute,
  Color,
  CylinderGeometry,
  BufferGeometry,
  DataTexture,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RGBAFormat,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
} from "three";
import { useStore } from "zustand";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { ARIZONA_MASTS, ARIZONA_TURRETS } from "@/lib/shipwreck/ships/arizona";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { memorialRealT } from "@/lib/shipwreck/story";
import { MEMORIAL_FADE_S, smooth } from "./raidMath";
import type { SceneRuntime } from "./runtime";

/**
 * Pearl Harbor (spec R11; README "The Arizona's morning"): Ford Island off
 * her starboard side (a low green island, its quay and a row of hangars),
 * her mooring quays, and the repair ship Vestal alongside to port (a plain
 * grey hull, ours). In her own story, once she rests on the bottom, the
 * scene fades to today: her ship gives way to her outline under clear
 * water, the white USS Arizona Memorial across her middle, and the flag on
 * its pole by her mainmast. Four draws: the island, the Vestal, the
 * memorial and outline, the flag.
 */

interface PearlHarborProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
}

type RGB = readonly [number, number, number];

interface Lists {
  pos: number[];
  col: number[];
  idx: number[];
}

/** Level frame (x along her, y + port, z up) to three.js (x, z, −y). */
function put(out: number[], x: number, y: number, z: number): void {
  out.push(x, z, -y);
}

/** A box of one colour (level frame), five faces wound to face out. */
function pushBox(
  l: Lists,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  c: RGB
): void {
  const faces: [number, number, number][][] = [
    [
      [x0, y1, z0],
      [x1, y1, z0],
      [x1, y1, z1],
      [x0, y1, z1],
    ],
    [
      [x1, y0, z0],
      [x0, y0, z0],
      [x0, y0, z1],
      [x1, y0, z1],
    ],
    [
      [x1, y1, z0],
      [x1, y0, z0],
      [x1, y0, z1],
      [x1, y1, z1],
    ],
    [
      [x0, y0, z0],
      [x0, y1, z0],
      [x0, y1, z1],
      [x0, y0, z1],
    ],
    [
      [x0, y1, z1],
      [x1, y1, z1],
      [x1, y0, z1],
      [x0, y0, z1],
    ],
  ];
  for (const f of faces) {
    const base = l.pos.length / 3;
    for (const [x, y, z] of f) {
      put(l.pos, x, y, z);
      l.col.push(c[0], c[1], c[2]);
    }
    l.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
}

function geometryOf(l: Lists): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(l.pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(l.col), 3));
  g.setIndex(l.idx);
  g.computeVertexNormals();
  return g;
}

/** A hex colour as the vertex colours want it (linear, like `Color`). */
const rgb = (hex: number): RGB => {
  const c = new Color(hex);
  return [c.r, c.g, c.b];
};

/** Her starboard side is Ford Island's (spec R7); its shore this far off. */
const SHORE_Y = -58;

/** Ford Island, its quay and hangars, and her mooring quays (level frame). */
export function harbourGeometry(beam: number): BufferGeometry {
  const l: Lists = { pos: [], col: [], idx: [] };
  const GRASS = rgb(0x6b7a45);
  const QUAY = rgb(0xa9a69c);
  const HANGAR = rgb(0x8b9196);
  const ROOF = rgb(0x6d7276);
  const TREE = rgb(0x3f5a2e);
  pushBox(l, -900, 900, SHORE_Y - 14, SHORE_Y, -2, 2.4, QUAY);
  pushBox(l, -900, 900, -1100, SHORE_Y - 14, -2, 2.0, GRASS);
  for (let i = 0; i < 5; i += 1) {
    const x = -420 + i * 190;
    pushBox(l, x - 40, x + 40, -330, -270, 2, 16, HANGAR);
    pushBox(l, x - 41, x + 41, -331, -269, 16, 17.2, ROOF);
  }
  // A few clumps of trees along the shore road (ours).
  for (let i = 0; i < 14; i += 1) {
    const x = -760 + i * 115 + ((i * 37) % 23);
    const y = SHORE_Y - 40 - ((i * 53) % 60);
    pushBox(l, x - 5, x + 5, y - 5, y + 5, 2, 9 + (i % 3) * 2, TREE);
  }
  // Her mooring quays: concrete blocks in the water off her starboard side.
  for (const x of [-60, 55])
    pushBox(l, x - 5, x + 5, -beam / 2 - 18, -beam / 2 - 8, -3, 2.6, QUAY);
  return geometryOf(l);
}

/** The Vestal (ours: a plain repair ship, 141 m, alongside to port). */
export const VESTAL = { x0: -100, x1: 30, gap: 5, beam: 17 } as const;
export function vestalGeometry(beam: number): BufferGeometry {
  const l: Lists = { pos: [], col: [], idx: [] };
  const GREY = rgb(0x6c727a);
  const HULL = rgb(0x3d4248);
  const DARK = rgb(0x24272b);
  const DECK = rgb(0x6f6656);
  const y0 = beam / 2 + VESTAL.gap;
  const y1 = y0 + VESTAL.beam;
  pushBox(l, VESTAL.x0 + 4, VESTAL.x1 - 12, y0, y1, -3, 4.5, HULL);
  pushBox(l, VESTAL.x0, VESTAL.x0 + 4, y0 + 2, y1 - 2, -3, 4.5, HULL);
  pushBox(l, VESTAL.x1 - 12, VESTAL.x1 - 5, y0 + 2, y1 - 2, -3, 5.2, HULL);
  pushBox(l, VESTAL.x1 - 5, VESTAL.x1, y0 + 6, y1 - 6, -3, 5.6, HULL);
  pushBox(l, VESTAL.x0, VESTAL.x1, y0 + 0.5, y1 - 0.5, 4.5, 4.7, DECK);
  pushBox(l, -40, -5, y0 + 4, y1 - 4, 4.5, 10, GREY);
  pushBox(l, -10, -2, y0 + 5, y1 - 5, 10, 13.5, GREY);
  pushBox(l, -28, -22, y0 + 6, y1 - 6, 10, 18, GREY);
  pushBox(l, -28, -22, y0 + 6, y1 - 6, 18, 19.5, DARK);
  for (const x of [25, -70])
    pushBox(
      l,
      x - 0.4,
      x + 0.4,
      (y0 + y1) / 2 - 0.4,
      (y0 + y1) / 2 + 0.4,
      6,
      24,
      DARK
    );
  return geometryOf(l);
}

/**
 * The USS Arizona Memorial (level frame, across her middle): 56 m long
 * [WP-M] and about 11 m wide, white, its roof sagging in the middle and
 * rising at the ends; dark openings along its sides; two piers into the
 * water. It does not touch her [WP-M].
 */
export const MEMORIAL = { x: -8, halfLen: 28, halfW: 5.5 } as const;
export function memorialGeometry(): BufferGeometry {
  const l: Lists = { pos: [], col: [], idx: [] };
  const WHITE = rgb(0xf2f2ee);
  const SHADE = rgb(0xd6d8d6);
  const OPEN = rgb(0x39424a);
  const { x, halfLen, halfW } = MEMORIAL;
  const N = 14;
  for (let i = 0; i < N; i += 1) {
    const y0 = -halfLen + (2 * halfLen * i) / N;
    const y1 = -halfLen + (2 * halfLen * (i + 1)) / N;
    const u = ((y0 + y1) / 2 / halfLen) ** 2;
    const bottom = 2.2 + 1.4 * u;
    const top = 6.4 + 2.2 * u;
    pushBox(l, x - halfW, x + halfW, y0, y1, bottom, top, WHITE);
    // The openings along its sides, in the middle part.
    if (Math.abs((y0 + y1) / 2) < halfLen * 0.75) {
      const m = 0.4;
      for (const s of [-1, 1])
        pushBox(
          l,
          s > 0 ? x + halfW : x - halfW - 0.05,
          s > 0 ? x + halfW + 0.05 : x - halfW,
          y0 + m,
          y1 - m,
          bottom + 1.4,
          top - 1.1,
          OPEN
        );
    }
  }
  // Its two piers, standing clear of her sides.
  for (const s of [-1, 1]) {
    const y = s * (halfLen - 4);
    pushBox(l, x - 3, x + 3, y - 3, y + 3, -6, 2.4, SHADE);
  }
  return geometryOf(l);
}

/** Her outline under the water as she lies today (level frame, flat). */
export function outlineGeometry(spec: ShipSpec): BufferGeometry {
  const half = spec.stations.map((s) => ({
    x: s.x,
    y: Math.max(0, ...s.offsets.map((o) => o[1])) * 0.92,
  }));
  const shape = new Shape();
  half.forEach((p, i) =>
    i === 0 ? shape.moveTo(p.x, p.y) : shape.lineTo(p.x, p.y)
  );
  for (let i = half.length - 1; i >= 0; i -= 1)
    shape.lineTo(half[i].x, -half[i].y);
  const g = new ShapeGeometry(shape, 1);
  // Shape (x, y) → three (x, 0, −y).
  g.rotateX(-Math.PI / 2);
  return g;
}

/** A small flag texture: thirteen stripes and a blue corner with stars. */
function flagTexture(): DataTexture {
  const W = 38;
  const H = 26;
  const data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y += 1)
    for (let x = 0; x < W; x += 1) {
      const i = (y * W + x) * 4;
      const stripe = Math.floor(((H - 1 - y) * 13) / H);
      let c = stripe % 2 === 0 ? [178, 34, 52] : [245, 245, 245];
      if (x < 15 && H - 1 - y < 14) {
        const star = x % 3 === 1 && (H - 1 - y) % 3 === 1;
        c = star ? [245, 245, 245] : [60, 59, 110];
      }
      data[i] = c[0];
      data[i + 1] = c[1];
      data[i + 2] = c[2];
      data[i + 3] = 255;
    }
  const tex = new DataTexture(data, W, H, RGBAFormat);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export default function PearlHarbor({
  store,
  runtime,
  spec,
}: PearlHarborProps) {
  const track = useStore(store, (s) => s.track);
  const reducedMotion = usePrefersReducedMotion();
  const memorialT = useMemo(() => memorialRealT(track, spec), [track, spec]);
  const own = spec.id === "arizona";

  const harbour = useMemo(() => {
    const geo = harbourGeometry(spec.beam);
    const mat = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.95,
    });
    const m = new Mesh(geo, mat);
    m.name = "ford-island";
    m.frustumCulled = false;
    return { geo, mat, m };
  }, [spec.beam]);
  const vestal = useMemo(() => {
    const geo = vestalGeometry(spec.beam);
    const mat = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.8,
    });
    const m = new Mesh(geo, mat);
    m.name = "vestal";
    return { geo, mat, m };
  }, [spec.beam]);
  const today = useMemo(() => {
    if (!own) return null;
    const memGeo = memorialGeometry();
    const memMat = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.6,
      transparent: true,
      opacity: 0,
    });
    const memorial = new Mesh(memGeo, memMat);
    memorial.name = "arizona-memorial";
    const outGeo = outlineGeometry(spec);
    const outMat = new MeshBasicMaterial({
      color: 0x4b5d4f,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const outline = new Mesh(outGeo, outMat);
    outline.name = "arizona-outline";
    outline.position.y = 0.05;
    outline.renderOrder = 1;
    // Turret 3's round barbette still shows above the water.
    const t3 = ARIZONA_TURRETS[2];
    const barGeo = new PlaneGeometry(1, 1);
    barGeo.rotateX(-Math.PI / 2);
    const barMat = new MeshBasicMaterial({
      color: 0x5a4636,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const barbette = new Mesh(barGeo, barMat);
    barbette.scale.set(8.6, 1, 8.6);
    barbette.position.set(t3.x, 0.08, 0);
    barbette.renderOrder = 1;
    const flagTex = flagTexture();
    const poleGeo = new PlaneGeometry(1, 1);
    const flagMat = new MeshBasicMaterial({
      map: flagTex,
      side: DoubleSide,
      transparent: true,
      opacity: 0,
    });
    const flag = new Mesh(poleGeo, flagMat);
    flag.name = "memorial-flag";
    flag.scale.set(5.4, 3.6, 1);
    const poleMat = new MeshBasicMaterial({
      color: 0xf4f4f0,
      transparent: true,
      opacity: 0,
    });
    const pole = new Mesh(new CylinderGeometry(0.4, 0.4, 1, 6), poleMat);
    pole.name = "memorial-flagpole";
    return {
      memorial,
      memGeo,
      memMat,
      outline,
      outGeo,
      outMat,
      barbette,
      barGeo,
      barMat,
      flag,
      flagTex,
      flagMat,
      poleGeo,
      pole,
      poleMat,
    };
  }, [own, spec]);
  useEffect(
    () => () => {
      harbour.geo.dispose();
      harbour.mat.dispose();
    },
    [harbour]
  );
  useEffect(
    () => () => {
      vestal.geo.dispose();
      vestal.mat.dispose();
    },
    [vestal]
  );
  useEffect(
    () => () => {
      if (!today) return;
      today.memGeo.dispose();
      today.memMat.dispose();
      today.outGeo.dispose();
      today.outMat.dispose();
      today.barGeo.dispose();
      today.barMat.dispose();
      today.flagTex.dispose();
      today.flagMat.dispose();
      today.poleGeo.dispose();
      today.pole.geometry.dispose();
      today.poleMat.dispose();
    },
    [today]
  );

  // Another ship on the stage: hers is never gone.
  useEffect(
    () => () => {
      runtime.shipGone = false;
    },
    [runtime]
  );

  useFrame((state) => {
    const s = store.getState();
    const rt = runtime.frame?.realT ?? s.t;
    const k =
      memorialT === null || !today
        ? 0
        : smooth(memorialT, memorialT + MEMORIAL_FADE_S, rt);
    // Today the Vestal is long gone.
    vestal.m.visible = k < 0.5;
    if (!today) {
      runtime.shipGone = false;
      return;
    }
    const shown = k > 0;
    today.memorial.visible = shown;
    today.outline.visible = shown;
    today.barbette.visible = shown;
    today.flag.visible = shown;
    today.pole.visible = shown;
    if (!shown) return;
    today.memMat.opacity = k;
    today.memMat.transparent = k < 1;
    today.memMat.depthWrite = k >= 1;
    today.outMat.opacity = 0.55 * k;
    today.barMat.opacity = 0.8 * k;
    today.flagMat.opacity = k;
    today.poleMat.opacity = k;
    // The flag on its pole by her mainmast, waving a little.
    const wall = state.clock.elapsedTime * (reducedMotion ? 0.3 : 1);
    const px = ARIZONA_MASTS.main.x;
    const poleTop = 21;
    today.pole.position.set(px, poleTop / 2, 0);
    today.pole.scale.set(1, poleTop, 1);
    today.flag.position.set(px - 2.9, poleTop - 2, 0);
    today.flag.rotation.set(
      0,
      0.25 * Math.sin(wall * 1.3),
      0.03 * Math.sin(wall * 2.1)
    );
    // Fade to today: her ship gives way to her outline (never while
    // walking or diving, where she is the stage).
    runtime.shipGone =
      s.walk.phase === "off" && s.dive.phase === "off" && k > 0.5;
    if (runtime.shipGone) {
      if (runtime.whole) runtime.whole.root.visible = false;
      if (runtime.split) runtime.split.root.visible = false;
    }
  });

  return (
    <>
      <primitive object={harbour.m} />
      <primitive object={vestal.m} />
      {today && (
        <>
          <primitive object={today.outline} />
          <primitive object={today.barbette} />
          <primitive object={today.memorial} />
          <primitive object={today.pole} />
          <primitive object={today.flag} />
        </>
      )}
    </>
  );
}
