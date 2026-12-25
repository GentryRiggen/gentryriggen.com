"use client";
/* eslint-disable react-hooks/immutability -- three.js objects and the scene runtime are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  BufferAttribute,
  CircleGeometry,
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
  Vector2,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useStore } from "zustand";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { ARIZONA_MASTS, ARIZONA_TURRETS } from "@/lib/shipwreck/ships/arizona";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { memorialRealT } from "@/lib/shipwreck/story";
import { harbourGeometry, memorialGeometry, vestalGeometry } from "./pearlMesh";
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

/** The same geometry in one colour. */
function tinted(g: BufferGeometry, hex: number): BufferGeometry {
  const c = new Color(hex);
  const n = g.getAttribute("position").count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new BufferAttribute(col, 3));
  return g;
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
  // Her deck a little paler inside her side, and her four round barbettes,
  // drawn one over the other in one mesh.
  const deck = new Shape(
    shape.getPoints().map((p) => new Vector2(p.x * 0.985, p.y * 0.84))
  );
  const parts = [
    tinted(new ShapeGeometry(shape, 1), 0x3d5146),
    tinted(new ShapeGeometry(deck, 1), 0x6d7a5c),
  ];
  if (spec.id === "arizona")
    for (const t of ARIZONA_TURRETS)
      parts.push(
        tinted(new CircleGeometry(5.6, 20).translate(t.x, 0, 0), 0x34443b)
      );
  const g = mergeGeometries(parts);
  for (const p of parts) p.dispose();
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
      vertexColors: true,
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
    const barGeo = new CircleGeometry(0.5, 24);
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
    today.outMat.opacity = 0.34 * k;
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
