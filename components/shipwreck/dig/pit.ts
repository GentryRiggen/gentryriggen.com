import {
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhongMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { Painter } from "@/components/shipwreck/bath/paint";
import { PUMPS } from "@/lib/shipwreck/dig/dig";
import {
  createEarth,
  dugShare,
  heightAt,
  scoop,
  settleEarth,
  type Earth,
} from "@/lib/shipwreck/dig/earth";
import { BURIED_M } from "@/lib/shipwreck/dig/years";
import {
  ARABIA_WHEEL,
  ARABIA_STEM_X,
  ARABIA_STERN_X,
} from "@/lib/shipwreck/ships/arabia";
import { hash, noise, smooth } from "../scene/arabia/noise";
import { createEarthMesh } from "./earthMesh";
import { FIELD_GLSL } from "./farm";
import { wreckGeometry } from "./wreck";

/**
 * The big hole (README, "The dig"): the field over her, dug down 14 m with
 * a crane's clamshell bucket; the river's water coming in at the bottom,
 * and the pumps on the rim that keep it out. Metres, her keel 14 m down.
 */
const HALF = { x: 45, z: 25 } as const;
export const PIT_FARM_Z = -27;
const KEEL_Y = -BURIED_M;
/** The biggest scoop: how wide and how deep. */
const BITE = { r: 5.4, deep: 2.6 } as const;
/** The water with no pump on, and what each takes away. */
const WET_Y = KEEL_Y + 5.4;
const DRY_Y = KEEL_Y - 1.2;

/** The hole's shape: her outline with sloping sides up to the field. */
export function pitFloor(x: number, z: number): number {
  const dx = Math.max(0, x - ARABIA_STEM_X - 1, ARABIA_STERN_X - 2 - x);
  const wheel = Math.abs(x - ARABIA_WHEEL.x) < ARABIA_WHEEL.r + 2;
  const taper = Math.max(0, (x - 14) / 13);
  const half = wheel ? 9 : 7.6 - 3.4 * taper;
  const dz = Math.max(0, Math.abs(z) - half);
  const d = Math.hypot(dx, dz);
  // In steps, as the bulldozers cut it.
  const slope = d * 1.02;
  const step = Math.floor(slope / 4) * 4 + 4 * smooth((slope % 4) / 2.4);
  return Math.min(0, KEEL_Y + 1.15 + step + 0.5 * noise(x * 0.4, z * 0.4));
}

export function pitEarth(): Earth {
  return createEarth({
    halfX: HALF.x,
    halfZ: HALF.z,
    step: 0.75,
    top: (x, z) =>
      0.22 *
      (noise(x * 0.35 + 9, z * 0.35) - 0.5) *
      smooth((Math.min(HALF.x - Math.abs(x), HALF.z - Math.abs(z)) - 1) / 4),
    floor: pitFloor,
  });
}

const overHer = (x: number, z: number) =>
  x > ARABIA_STERN_X + 1 && x < ARABIA_STEM_X - 2 && Math.abs(z) < 6.5;
export const pitShare = (e: Earth) => dugShare(e, overHer, 0.86);

export type PitHit = "wheel" | "deck" | null;

export interface Pit {
  group: Group;
  earth: Earth;
  /** One bite at a point; how much came out and what it struck. */
  dig(x: number, z: number, k?: number): { out: number; hit: PitHit };
  /** Everything loose cleared, by this share (called each frame). */
  clear(k: number): void;
  water(): number;
  setPumps(on: readonly boolean[]): void;
  startWater(): void;
  pumpAt(i: number): Vector3;
  update(dt: number, t: number, bucket: Vector3 | null, isStill: boolean): void;
  dispose(): void;
}

const CRANE_Z = -23.5;
const BOOM_M = 44;

export function createPit(): Pit {
  const group = new Group();
  const earth = pitEarth();
  const dirt = createEarthMesh(earth, 1, 0.55, 1);
  group.add(dirt.mesh);
  const paint = new MeshLambertMaterial({ vertexColors: true });
  const wreckM = new MeshLambertMaterial({ vertexColors: true });
  const wreck = new Mesh(wreckGeometry(), wreckM);
  wreck.position.y = KEEL_Y;
  wreck.castShadow = true;
  wreck.receiveShadow = true;
  group.add(wreck);

  // The field round the hole.
  const around = new Painter();
  for (const [x, z, w, d] of [
    [0, 62, 400, 74],
    [0, -28, 400, 6],
    [-122.5, 0, 155, 50],
    [122.5, 0, 155, 50],
  ])
    around.add(new BoxGeometry(w, 0.5, d), 0xffffff, [x, -0.26, z]);
  const roundM = new MeshLambertMaterial({ color: 0x9a8a52 });
  roundM.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\n${FIELD_GLSL.vertexPars}`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\n${FIELD_GLSL.vertex}`
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\n${FIELD_GLSL.fragmentPars}`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>\n${FIELD_GLSL.color}\n${FIELD_GLSL.rows}`
      );
  };
  roundM.customProgramCacheKey = () => "arabia-stubble";
  const ground = new Mesh(around.geometry(), roundM);
  ground.receiveShadow = true;
  group.add(ground);

  // The river's water, down in the hole.
  const waterM = new ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: FIELD_GLSL.waterVertex,
    fragmentShader: FIELD_GLSL.waterFragment.replace(
      "vec4(c, 1.0)",
      "vec4(c * 0.72, 0.88)"
    ),
    transparent: true,
    depthWrite: false,
  });
  const water = new Mesh(
    new PlaneGeometry(HALF.x * 2 - 2, HALF.z * 2 - 2).rotateX(-Math.PI / 2),
    waterM
  );
  water.position.y = DRY_Y;
  water.visible = false;
  group.add(water);
  let level: number = DRY_Y;
  let isWet = false;
  let on: readonly boolean[] = [];

  // The pumps: yellow engines on the near rim, a pipe down, a pipe out.
  const pumpX = [-20, 0, 20];
  const PUMP_Z = 21.6;
  const jets: Mesh[] = [];
  const jetM = new MeshPhongMaterial({
    color: 0xb08a5a,
    transparent: true,
    opacity: 0.85,
    side: DoubleSide,
  });
  const pumps = pumpX.map((x) => {
    const p = new Painter();
    p.add(new BoxGeometry(3.4, 1.5, 1.9), 0xe8a817, [0, 1.15, 0]);
    p.add(new BoxGeometry(3.6, 0.2, 2.1), 0x34373b, [0, 0.35, 0]);
    p.add(new BoxGeometry(1.2, 0.7, 1.5), 0x34373b, [-0.8, 2.1, 0]);
    p.add(new CylinderGeometry(0.12, 0.12, 1.2, 8), 0x2a2c30, [-1, 2.9, 0]);
    for (const s of [-1, 1])
      for (const wx of [-1.1, 1.1])
        p.add(
          new CylinderGeometry(0.42, 0.42, 0.3, 14),
          0x1f2124,
          [wx, 0.42, s * 1.0],
          [1, 1, 1],
          [Math.PI / 2, 0, 0]
        );
    p.add(
      new CylinderGeometry(0.72, 0.72, 0.7, 18),
      0xb3b8bd,
      [1.4, 1.2, 0.2],
      [1, 1, 1],
      [Math.PI / 2, 0, 0]
    );
    // Down the side into the hole, and out over the field.
    p.add(
      new CylinderGeometry(0.3, 0.3, 17, 12),
      0x2c5b8c,
      [1.4, -5.4, -7.2],
      [1, 1, 1],
      [0.82, 0, 0]
    );
    p.add(
      new CylinderGeometry(0.3, 0.3, 3, 12),
      0x2c5b8c,
      [2.9, 1.5, 0.2],
      [1, 1, 1],
      [0, 0, Math.PI / 2]
    );
    const mesh = new Mesh(p.geometry(), paint);
    mesh.position.set(x, 0, PUMP_Z);
    mesh.castShadow = true;
    // What it throws out: a bent tongue of brown water.
    const jet = new CylinderGeometry(0.3, 0.75, 4.2, 12, 8, true);
    jet.translate(0, -2.1, 0);
    jet.rotateZ(Math.PI / 2);
    const at = jet.getAttribute("position");
    for (let i = 0; i < at.count; i += 1)
      at.setY(i, at.getY(i) - 0.085 * Math.abs(at.getX(i)) ** 2);
    jet.computeVertexNormals();
    const j = new Mesh(jet, jetM);
    j.position.set(x + 4.3, 1.5, PUMP_Z + 0.2);
    j.rotation.y = Math.PI;
    j.visible = false;
    jets.push(j);
    group.add(mesh, j);
    return mesh;
  });

  // The crane: tracks and cab, a lattice boom, the cable and its bucket.
  const crane = new Group();
  const cab = new Painter();
  for (const s of [-1, 1]) {
    cab.add(new BoxGeometry(1.2, 1.5, 8), 0x26282b, [s * 2.5, 0.8, 0]);
    for (let i = 0; i < 7; i += 1)
      cab.add(
        new CylinderGeometry(0.48, 0.48, 1.3, 12),
        0x4a4e53,
        [s * 2.5, 0.55, -3 + i],
        [1, 1, 1],
        [0, 0, Math.PI / 2]
      );
  }
  cab.add(new CylinderGeometry(1.6, 1.8, 0.7, 20), 0x303338, [0, 1.8, 0]);
  const top = new Painter();
  top.add(new BoxGeometry(4.4, 2.7, 6), 0xd23c22, [0, 3.5, -1.6]);
  top.add(new BoxGeometry(4.5, 0.25, 6.1), 0xece6d8, [0, 4.3, -1.6]);
  top.add(new BoxGeometry(1.5, 2.4, 2.4), 0xd23c22, [-1.6, 3.6, 2.3]);
  top.add(new BoxGeometry(1.3, 1.2, 0.1), 0x27424f, [-1.6, 4.0, 3.53]);
  top.add(new BoxGeometry(0.1, 1.2, 1.7), 0x27424f, [-2.38, 4.0, 2.4]);
  top.add(new BoxGeometry(4.2, 1.7, 1.4), 0x3a3d42, [0, 3.2, -5]);
  const cabMesh = new Mesh(cab.geometry(), paint);
  const turret = new Mesh(top.geometry(), paint);
  cabMesh.castShadow = true;
  turret.castShadow = true;
  // The boom along +y, from its foot.
  const lattice = new Painter();
  const wide = (u: number) =>
    0.35 + 1.0 * Math.min(1, u * 7) * Math.min(1, (1 - u) * 8 + 0.15);
  const BAYS = 17;
  for (let i = 0; i < BAYS; i += 1) {
    const u0 = i / BAYS;
    const u1 = (i + 1) / BAYS;
    const [w0, w1] = [wide(u0) / 1.4, wide(u1) / 1.4];
    const l = BOOM_M / BAYS;
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      lattice.add(new CylinderGeometry(0.09, 0.09, l * 1.02, 5), 0xf0b323, [
        (sx * (w0 + w1)) / 2,
        (u0 + u1) * 0.5 * BOOM_M,
        (sz * (w0 + w1)) / 2,
      ]);
    }
    const w = (w0 + w1) / 2;
    const a = Math.atan2(2 * w, l) * (i % 2 ? 1 : -1);
    const d = Math.hypot(2 * w, l);
    for (const s of [-1, 1]) {
      lattice.add(
        new CylinderGeometry(0.05, 0.05, d, 4),
        0xd99a14,
        [0, (u0 + u1) * 0.5 * BOOM_M, s * w],
        [1, 1, 1],
        [0, 0, a]
      );
      lattice.add(
        new CylinderGeometry(0.05, 0.05, d, 4),
        0xd99a14,
        [s * w, (u0 + u1) * 0.5 * BOOM_M, 0],
        [1, 1, 1],
        [a, 0, 0]
      );
    }
  }
  lattice.add(
    new CylinderGeometry(0.6, 0.6, 0.5, 16),
    0x303338,
    [0, BOOM_M, 0],
    [1, 1, 1],
    [0, 0, Math.PI / 2]
  );
  const boom = new Mesh(lattice.geometry(), paint);
  boom.castShadow = true;
  const cableM = new MeshBasicMaterial({ color: 0x1c1d1f });
  const cable = new Mesh(new CylinderGeometry(0.07, 0.07, 1, 6), cableM);
  const stay = new Mesh(new CylinderGeometry(0.05, 0.05, 1, 5), cableM);
  // The bucket: two jaws on a head block.
  const jaw = (s: number) => {
    const p = new Painter();
    p.add(
      new SphereGeometry(1.75, 16, 8, 0, Math.PI, Math.PI / 2, Math.PI / 2),
      0xe3a21a,
      [0, 0, 0],
      [1, 1.15, 1],
      [0, s > 0 ? 0 : Math.PI, 0]
    );
    p.add(new BoxGeometry(3.4, 0.3, 0.3), 0x3a3d42, [0, -0.05, s * 0.2]);
    for (let i = 0; i < 4; i += 1)
      p.add(
        new CylinderGeometry(0.03, 0.17, 0.75, 5),
        0xc9ced2,
        [-1.05 + i * 0.7, -1.75, s * 0.42],
        [1, 1, 1],
        [Math.PI + s * 0.2, 0, 0]
      );
    return new Mesh(p.geometry(), jawM);
  };
  const jawM = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
  });
  const bucket = new Group();
  const jaws = [jaw(1), jaw(-1)];
  const head = new Painter();
  head.add(new BoxGeometry(1.5, 0.9, 1.1), 0x3a3d42, [0, 2.3, 0]);
  for (const s of [-1, 1])
    for (const x of [-0.6, 0.6])
      head.add(
        new CylinderGeometry(0.09, 0.09, 2.5, 6),
        0xe3a21a,
        [x, 1.1, s * 0.75],
        [1, 1, 1],
        [s * -0.45, 0, 0]
      );
  const headMesh = new Mesh(head.geometry(), jawM);
  for (const m of [...jaws, headMesh]) {
    m.castShadow = true;
    bucket.add(m);
  }
  crane.add(cabMesh, turret);
  group.add(crane, boom, cable, stay, bucket);

  // The earth that came out, beside the hole.
  const heapG = new SphereGeometry(1, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  {
    const at = heapG.getAttribute("position");
    for (let i = 0; i < at.count; i += 1) {
      const k = 0.86 + 0.3 * noise(at.getX(i) * 4 + 8, at.getZ(i) * 4 + 3);
      at.setXYZ(i, at.getX(i) * k, at.getY(i) * k, at.getZ(i) * k);
    }
    heapG.computeVertexNormals();
  }
  const heapM = new MeshLambertMaterial({ color: 0x7c5a38 });
  const heaps = [
    [-56, -12, 15],
    [57, -9, 13],
    [-60, 9, 9],
  ].map(([x, z]) => {
    const m = new Mesh(heapG, heapM);
    m.position.set(x, -0.3, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  });
  let dug = 0;

  const pos = new Vector3(-24, 7, -6);
  const vel = new Vector3();
  const want = new Vector3();
  const tip = new Vector3();
  const foot = new Vector3();
  const dir = new Vector3();
  const up = new Vector3(0, 1, 0);
  const q = new Quaternion();
  let craneX = -26;
  const strut = (m: Mesh, a: Vector3, b: Vector3) => {
    dir.copy(b).sub(a);
    const l = Math.max(0.01, dir.length());
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.scale.set(1, l, 1);
    m.quaternion.setFromUnitVectors(up, dir.multiplyScalar(1 / l));
  };

  return {
    group,
    earth,
    dig: (x, z, k = 1) => {
      const before = heightAt(earth, x, z);
      const out = scoop(earth, x, z, BITE.r * k, BITE.deep);
      dug += out;
      const now = heightAt(earth, x, z);
      const W = ARABIA_WHEEL;
      const isWheel =
        Math.abs(x - W.x) < W.r &&
        Math.abs(Math.abs(z) - (W.y0 + W.y1) / 2) < 3;
      if (isWheel && before > KEEL_Y + W.z && now < KEEL_Y + W.z + W.r)
        return { out, hit: "wheel" };
      return {
        out,
        hit: overHer(x, z) && now < KEEL_Y + 2.6 ? "deck" : null,
      };
    },
    clear: (k) => settleEarth(earth, k),
    water: () => level,
    setPumps: (list) => {
      on = list;
    },
    startWater: () => {
      isWet = true;
    },
    pumpAt: (i) => new Vector3(pumpX[i], 1.6, PUMP_Z),
    update: (dt, t, to, isStill) => {
      dirt.update();
      waterM.uniforms.uTime.value = t;
      if (isWet) {
        const n = on.filter(Boolean).length;
        const goal = WET_Y + ((DRY_Y - WET_Y) * n) / PUMPS;
        const k = goal > level ? 0.16 : 0.5;
        level += (goal - level) * (1 - Math.exp(-dt * k));
        if (goal < level) level = Math.max(goal, level - dt * 0.4);
      }
      water.visible = isWet && level > DRY_Y + 0.15;
      water.position.y = level;
      dirt.uniforms.uWaterY.value = isWet ? level : -999;
      pumps.forEach((m, i) => {
        const runs = on[i] === true;
        jets[i].visible = runs;
        jets[i].scale.set(
          1,
          1 + (isStill ? 0 : 0.12 * Math.sin(t * 23 + i)),
          1 + (isStill ? 0 : 0.12 * Math.sin(t * 19 + i * 2))
        );
        m.position.y = runs && !isStill ? 0.05 * Math.sin(t * 47 + i * 2) : 0;
      });
      const full = smooth(dug / 6500);
      heaps.forEach((m, i) => {
        const k = [15, 13, 9][i] * smooth(full * 1.6 - i * 0.3);
        m.visible = k > 0.3;
        m.scale.set(k, k * 0.55, k * 0.8);
      });
      // The bucket goes to the finger; idle, it hangs over the hole.
      if (to) want.set(to.x, heightAt(earth, to.x, to.z) + 1.5, to.z);
      else want.set(pos.x, 6, pos.z);
      const stiff = to ? 90 : 14;
      vel.addScaledVector(want.sub(pos), stiff * dt);
      vel.multiplyScalar(Math.exp(-dt * (to ? 15 : 5)));
      pos.addScaledVector(vel, dt);
      const bite = to ? 0.5 + 0.5 * Math.sin(t * 17) : 0.15;
      bucket.position.set(pos.x, pos.y + (to ? bite * 1.1 : 0), pos.z);
      jaws[0].rotation.x = -0.1 - 0.5 * bite;
      jaws[1].rotation.x = 0.1 + 0.5 * bite;
      // The crane creeps along the rim to keep her in reach.
      craneX += (pos.x * 0.72 - craneX) * (1 - Math.exp(-dt * 1.6));
      crane.position.set(craneX, 0, CRANE_Z);
      const ax = pos.x - craneX;
      const az = pos.z - CRANE_Z;
      const yaw = Math.atan2(ax, az);
      turret.rotation.y = yaw;
      const reach = Math.min(BOOM_M * 0.97, Math.hypot(ax, az));
      foot.set(craneX + Math.sin(yaw) * 1.4, 3, CRANE_Z + Math.cos(yaw) * 1.4);
      tip.set(
        craneX + Math.sin(yaw) * reach,
        3 + Math.sqrt(Math.max(1, BOOM_M ** 2 - (reach - 1.4) ** 2)),
        CRANE_Z + Math.cos(yaw) * reach
      );
      dir.copy(tip).sub(foot).normalize();
      boom.position.copy(foot);
      boom.quaternion.copy(q.setFromUnitVectors(up, dir));
      foot.set(craneX - Math.sin(yaw) * 4, 6, CRANE_Z - Math.cos(yaw) * 4);
      strut(stay, foot, tip);
      foot.set(bucket.position.x, bucket.position.y + 2.7, bucket.position.z);
      strut(cable, foot, tip);
    },
    dispose: () => {
      dirt.dispose();
      for (const m of [
        wreck,
        ground,
        water,
        cabMesh,
        turret,
        boom,
        cable,
        stay,
        headMesh,
        ...jaws,
        ...pumps,
        ...jets,
      ])
        m.geometry.dispose();
      heapG.dispose();
      for (const m of [
        paint,
        wreckM,
        roundM,
        waterM,
        jetM,
        cableM,
        jawM,
        heapM,
      ])
        m.dispose();
    },
  };
}

/** A clod's colour, by how deep it came from. */
export function clodColour(y: number): number {
  const d = -y + (hash(y, 3) - 0.5);
  if (d < 0.9) return 0x3b2817;
  if (d < 3.6) return 0x7a5230;
  if (d < 6.4) return 0xb08a56;
  return d < 11 ? 0x7d5c3a : 0x4b3a28;
}
