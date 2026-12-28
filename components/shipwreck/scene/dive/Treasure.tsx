"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Euler,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Sprite,
  SpriteMaterial,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { TREASURE_ID } from "@/lib/shipwreck/dive";
import type { DiveRuntime, SceneRuntime } from "../runtime";
import { useWarmProgram } from "./useWarmProgram";

/**
 * Our pretend treasure (the Queen Anne's Revenge's dive): a big sea chest on
 * the sand, its gold shining out through the crack of its lid, that swings
 * open when the sub's lamp has been on it for half a second. Made up, and its
 * card says so (`treasureFor`): no real chest was ever found. Hidden outside
 * a dive, and on every ship without one. With reduced motion the lid is
 * simply open, and nothing flies or twinkles.
 */

const W = 1.5;
const D = 0.92;
const H = 0.66;
/** Slats round the lid's curve. */
const SLATS = 9;
const LID_OPEN = 1.95;
const OPEN_S = 1.3;
const COINS = 96;
const FLYING = 26;

type P3 = readonly [number, number, number];

function tinted(g: BufferGeometry, hex: number): BufferGeometry {
  const flat = g.index ? g.toNonIndexed() : g;
  if (flat !== g) g.dispose();
  flat.deleteAttribute("uv");
  const c = new Color(hex);
  const n = flat.getAttribute("position").count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) c.toArray(col, i * 3);
  flat.setAttribute("color", new BufferAttribute(col, 3));
  return flat;
}

function box(size: P3, at: P3, hex: number, turnX = 0): BufferGeometry {
  const g = new BoxGeometry(...size);
  if (turnX) g.rotateX(turnX);
  g.translate(...at);
  return tinted(g, hex);
}

function joined(parts: BufferGeometry[]): BufferGeometry {
  const out = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  if (!out) throw new Error("Could not build the treasure chest");
  return out;
}

const WOOD = [0x6d3f1e, 0x5d3418, 0x774823];
const IRON = 0x2c2f33;
const GOLD = 0xd9a62e;
const BANDS = [-0.56, 0, 0.56];

function chestBody(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const t = 0.07;
  for (let row = 0; row < 3; row += 1) {
    const h = H / 3;
    const y = h * (row + 0.5);
    const wood = WOOD[row % 3];
    for (const s of [-1, 1]) {
      parts.push(
        box([W, h - 0.012, t], [0, y, s * (D / 2 - t / 2)], wood),
        box([t, h - 0.012, D], [s * (W / 2 - t / 2), y, 0], wood)
      );
    }
  }
  parts.push(box([W, 0.06, D], [0, 0.03, 0], WOOD[1]));
  for (const x of BANDS)
    for (const s of [-1, 1])
      parts.push(box([0.1, H, 0.03], [x, H / 2, s * (D / 2 + 0.012)], IRON));
  for (const s of [-1, 1]) {
    parts.push(
      box([W + 0.05, 0.07, 0.04], [0, H - 0.035, s * (D / 2 + 0.01)], GOLD),
      box([0.04, 0.07, D + 0.05], [s * (W / 2 + 0.01), H - 0.035, 0], GOLD),
      box([0.05, 0.05, 0.4], [s * (W / 2 + 0.05), H * 0.55, 0], IRON)
    );
  }
  parts.push(box([0.24, 0.26, 0.06], [0, H - 0.13, D / 2 + 0.05], GOLD));
  parts.push(box([0.05, 0.1, 0.02], [0, H - 0.14, D / 2 + 0.085], 0x1a1208));
  return joined(parts);
}

/** The lid, a barrel's curve, its hinge along x at the origin (its back). */
function chestLid(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const r = D / 2;
  const rise = 0.72;
  const arc = (a: number, off = 0): [number, number] => [
    Math.sin(a) * (r + off) * rise,
    r - Math.cos(a) * (r + off),
  ];
  const step = Math.PI / SLATS;
  for (let i = 0; i < SLATS; i += 1) {
    const a = step * (i + 0.5);
    const [y, z] = arc(a, -0.035);
    const [y0, z0] = arc(step * i);
    const [y1, z1] = arc(step * (i + 1));
    const turn = Math.atan2(-(y1 - y0), z1 - z0);
    const long = Math.hypot(y1 - y0, z1 - z0) * 1.04;
    parts.push(box([W, 0.07, long], [0, y, z], WOOD[i % 3], turn));
    const [by, bz] = arc(a, 0.012);
    for (const x of BANDS)
      parts.push(box([0.1, 0.03, long], [x, by, bz], IRON, turn));
    // Its two ends, filled in slat by slat.
    for (const s of [-1, 1])
      if (y > 0.03)
        parts.push(
          box([0.05, y, D / SLATS], [s * (W / 2 - 0.03), y / 2, z], WOOD[1])
        );
  }
  for (const z of [0, D])
    parts.push(box([W + 0.04, 0.06, 0.05], [0, 0.03, z], GOLD));
  return joined(parts);
}

function spot(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const g = c.getContext("2d");
  if (!g) return null;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,232,170,1)");
  r.addColorStop(0.35, "rgba(255,196,84,0.42)");
  r.addColorStop(1, "rgba(255,170,40,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

/** 0..1 repeatable numbers, so the heap is the same on every dive. */
function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

interface TreasureProps {
  runtime: SceneRuntime;
  reducedMotion: boolean;
}

export default function Treasure({ runtime, reducedMotion }: TreasureProps) {
  const kit = useMemo(() => {
    const wood = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.62,
      metalness: 0.15,
      emissive: 0x2a1605,
      emissiveIntensity: 0.6,
    });
    const gold = new MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.32,
      metalness: 0.55,
      emissive: 0xffa21f,
      emissiveIntensity: 0.55,
    });
    const group = new Group();
    group.name = "dive-treasure";
    group.visible = false;
    const body = new Mesh(chestBody(), wood);
    const lid = new Mesh(chestLid(), wood);
    lid.position.set(0, H, -D / 2);
    const coinGeo = new CylinderGeometry(0.065, 0.065, 0.018, 12);
    const coins = new InstancedMesh(coinGeo, gold, COINS + FLYING);
    const gemGeo = new IcosahedronGeometry(0.075, 0);
    const gems = new InstancedMesh(gemGeo, gold, 9);
    const rnd = seeded(77);
    const m = new Matrix4();
    const q = new Quaternion();
    const e = new Euler();
    const one = new Vector3(1, 1, 1);
    const p = new Vector3();
    const tint = new Color();
    for (let i = 0; i < COINS; i += 1) {
      // A heap: highest in the middle, a few spilled on the sand in front.
      const spilled = i >= COINS - 14;
      const x = (rnd() - 0.5) * (spilled ? 1.7 : W - 0.25);
      const z = spilled ? D / 2 + 0.15 + rnd() * 0.6 : (rnd() - 0.5) * 0.66;
      const heap = H * 0.78 + 0.16 * (1 - (x / 0.75) ** 2) + rnd() * 0.05;
      p.set(x, spilled ? 0.02 + rnd() * 0.02 : heap, z);
      q.setFromEuler(
        e.set((rnd() - 0.5) * (spilled ? 0.3 : 1.3), rnd() * 6, rnd() - 0.5)
      );
      coins.setMatrixAt(i, m.compose(p, q, one));
    }
    for (let i = 0; i < COINS + FLYING; i += 1)
      coins.setColorAt(i, tint.setHex(i % 3 ? 0xffc93c : 0xf0a820));
    const jewels = [0xe0264f, 0x23b26a, 0x2c7be5, 0xb44be0];
    for (let i = 0; i < 9; i += 1) {
      const x = (i / 8 - 0.5) * 1.05;
      p.set(x, H * 0.84 + 0.17 * (1 - (x / 0.75) ** 2), (rnd() - 0.5) * 0.5);
      q.setFromEuler(e.set(rnd() * 3, rnd() * 3, 0));
      gems.setMatrixAt(i, m.compose(p, q, one));
      gems.setColorAt(i, tint.setHex(jewels[i % 4]));
    }
    coins.frustumCulled = false;
    gems.frustumCulled = false;
    const map = spot();
    const shine = new SpriteMaterial({
      map,
      color: 0xffffff,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const glow = new Sprite(shine);
    glow.position.set(0, H + 0.42, 0.1);
    group.add(body, lid, coins, gems, glow);
    const flights = Array.from({ length: FLYING }, () => ({
      x: (rnd() - 0.5) * 0.9,
      vx: (rnd() - 0.5) * 1.1,
      vz: 0.1 + rnd() * 0.9,
      vy: 1.1 + rnd() * 1.1,
      spin: 2 + rnd() * 5,
    }));
    return {
      group,
      body,
      lid,
      coins,
      gems,
      glow,
      wood,
      gold,
      shine,
      map,
      flights,
      m,
      q,
      e,
      p,
      one,
    };
  }, []);
  useEffect(
    () => () => {
      kit.body.geometry.dispose();
      kit.lid.geometry.dispose();
      kit.coins.geometry.dispose();
      kit.gems.geometry.dispose();
      kit.coins.dispose();
      kit.gems.dispose();
      kit.wood.dispose();
      kit.gold.dispose();
      kit.shine.dispose();
      kit.map?.dispose();
    },
    [kit]
  );
  useWarmProgram(kit.body);
  useWarmProgram(kit.coins);

  const st = useRef({ dive: null as DiveRuntime | null, openS: -1, t: 0 });
  useFrame((_, rawDt) => {
    const dive = runtime.dive;
    const s = st.current;
    if (dive !== s.dive) {
      s.dive = dive;
      s.openS = -1;
      s.t = 0;
      const at = dive?.targets.find((t) => t.id === TREASURE_ID) ?? null;
      kit.group.visible = at !== null;
      if (at && dive) {
        // Earth (x, y port, z up) to three.js, its front away from her.
        kit.group.position.set(at.pos[0], at.pos[2] - 0.04, -at.pos[1]);
        const c = dive.lie.centre;
        kit.group.rotation.set(
          0.05,
          Math.atan2(at.pos[0] - c[0], -(at.pos[1] - c[1])),
          0.07
        );
      }
    }
    if (!dive || !kit.group.visible) return;
    const dt = Number.isFinite(rawDt) ? Math.min(0.1, Math.max(0, rawDt)) : 0;
    s.t += dt;
    if (dive.found.has(TREASURE_ID)) s.openS = Math.max(0, s.openS) + dt;
    const isOpen = s.openS >= 0;
    const u = !isOpen
      ? 0
      : reducedMotion
        ? 1
        : Math.min(1, (s.openS / OPEN_S) * 1.02);
    const ease = 1 - (1 - u) ** 3;
    const twinkle = reducedMotion ? 0 : Math.sin(s.t * 1.7);
    kit.lid.rotation.x = -(0.13 + ease * (LID_OPEN - 0.13));
    kit.gold.emissiveIntensity = 0.55 + 0.35 * ease;
    kit.shine.opacity = 0.4 + 0.06 * twinkle + 0.12 * ease;
    kit.glow.scale.setScalar(1.7 + 0.5 * ease);
    // The burst as it opens: coins tumble up and sink slowly to the sand.
    for (let i = 0; i < FLYING; i += 1) {
      const f = kit.flights[i];
      const t = isOpen && !reducedMotion ? s.openS - 0.25 : -1;
      if (t <= 0) kit.m.makeScale(0, 0, 0);
      else {
        // Water slows them: they rise, stop, and drift down.
        const drag = 1 - Math.exp(-1.6 * t);
        const y = Math.max(
          0.02,
          H + (f.vy * drag) / 1.6 - 0.42 * Math.max(0, t - 0.5)
        );
        const down = y <= 0.021;
        kit.p.set(
          f.x + (f.vx * drag) / 1.6,
          y,
          Math.max(down ? D / 2 + 0.1 : -1, 0.2 + f.vz * drag * 0.9)
        );
        kit.q.setFromEuler(
          kit.e.set(down ? 0 : f.spin * t, f.spin, down ? 0 : f.spin * 0.6 * t)
        );
        kit.m.compose(kit.p, kit.q, kit.one);
      }
      kit.coins.setMatrixAt(COINS + i, kit.m);
    }
    if (isOpen || s.t < 0.2) kit.coins.instanceMatrix.needsUpdate = true;
  }, -0.55);

  return <primitive object={kit.group} />;
}
