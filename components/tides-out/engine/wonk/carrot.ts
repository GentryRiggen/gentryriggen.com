import {
  CircleGeometry,
  Color,
  Group,
  MeshBasicMaterial,
  MeshStandardMaterial,
  TorusGeometry,
} from "three";
import { paceOf } from "@/lib/tides-out/drive";
import { clamp, ease, smooth, turnTo } from "@/lib/tides-out/math";
import { ball, bend, lathe, limb, noise, Sculpt, type At } from "../models/kit";
import type { Specks } from "../fx";
import { follow, Many, solid } from "./shared";
import type { MakeWonk } from "./types";

/** Along x, its point ahead, lying on y = 0. */
const BIG = 1.25;
const root3 = () => {
  const s = new Sculpt();
  const line: [number, number][] = [
    [0, -5.1],
    [1.3, -5.05],
    [2.25, -4.5],
    [2.6, -3.5],
  ];
  // Fat, then thinner, with creases round it.
  for (let i = 1; i <= 22; i += 1) {
    const u = i / 22;
    const r = 2.62 * (1 - u ** 1.7) ** 0.8 + 0.1;
    line.push([r * (i % 4 === 2 ? 0.955 : 1), -3.5 + 10.2 * u]);
  }
  line.push([0, 6.85]);
  const [LIGHT, DEEP] = [new Color(0xff8412), new Color(0xd3520a)];
  s.within([0, 2.7, 0], [0, 0, -Math.PI / 2], () => {
    s.add(lathe(line, 20, 1.2), (c, x, y, z) => {
      const crease = Math.abs(((((y + 3.5) / 10.2) * 22) % 4) - 2);
      const side = noise(x * 0.8, y * 3, z * 0.8);
      c.lerpColors(DEEP, LIGHT, smooth(0.05, 0.5, crease) * (0.7 + 0.4 * side));
    });
  });
  // Startled to find itself driving.
  for (const z of [-1, 1]) {
    s.add(ball(12, 9), 0xffffff, [2.5, 4.55, z * 0.95], [0.86, 1.05, 0.86]);
    s.add(ball(9, 7), 0x17120f, [3.12, 4.72, z * 0.98], [0.34, 0.48, 0.42]);
    s.add(
      limb(
        [
          [2.7, 5.95 - z * 0.12, z * 0.45],
          [2.85, 6.2 + z * 0.1, z * 1],
          [2.65, 5.95 + z * 0.22, z * 1.6],
        ],
        0.17,
        6,
        5
      ),
      0x3d8a24
    );
  }
  // On its skin, `x` along it and `a` round from the top.
  const skin = (x: number, a: number, out: number): At => {
    const r = 2.62 * (1 - ((x + 3.5) / 10.2) ** 1.7) ** 0.8 + 0.1 + out;
    return [x, 2.7 + r * Math.cos(a), r * Math.sin(a)];
  };
  s.add(
    limb(
      [-1, -0.5, 0, 0.5, 1].map((u) =>
        skin(4.75 - 0.95 * u * u, u * 1.15, 0.06)
      ),
      0.17,
      14,
      5
    ),
    0x7a2305
  );
  for (const a of [-0.24, 0.24])
    s.add(ball(7, 5), 0xfffbef, skin(5.02, a, 0.02), [0.34, 0.2, 0.22]);
  const body = s.done({ cell: 0.5, grain: 0.08 });
  return { body: body.scale(BIG, BIG, BIG) };
};

/** Its hair, growing up from 0. */
const plume = () => {
  const s = new Sculpt();
  const greens = [0x3f9a26, 0x57b52f, 0x2f7f22, 0x6cc63a];
  for (let i = 0; i < 9; i += 1) {
    const a = i * 2.39996;
    const out = i === 0 ? 0.2 : 0.55 + 0.32 * (i % 3);
    const high = 5.6 - 0.34 * i + (i % 2) * 0.5;
    const [c, z] = [Math.cos(a) * out, Math.sin(a) * out];
    s.add(
      limb(
        [
          [c * 0.3, 0, z * 0.3],
          [c * 0.8, high * 0.45, z * 0.8],
          [c * 2.1, high * 0.85, z * 2.1],
          [c * 3.2, high, z * 3.2],
        ],
        (u) => 0.2 + 0.36 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.1)),
        8,
        5
      ),
      greens[i % 4]
    );
    // Feathery: little leaves up both sides.
    for (let k = 1; k < 6; k += 1) {
      const u = 0.25 + k * 0.13;
      for (const q of [-1, 1])
        s.add(
          ball(7, 5),
          greens[(i + k) % 4],
          [
            c * (0.4 + 2.5 * u) - Math.sin(a) * 0.45 * q,
            high * Math.min(1, u * 1.08),
            z * (0.4 + 2.5 * u) + Math.cos(a) * 0.45 * q,
          ],
          [0.42, 0.5, 0.42]
        );
    }
  }
  return { body: s.done({ cell: 0.5, grain: 0.1, shade: [0.4, 0.45, 0.35] }) };
};
const clod = () => {
  const s = new Sculpt();
  s.add(
    bend(ball(13, 9), (v) => {
      const k = 0.7 + 0.6 * noise(v.x * 1.9 + 4, v.y * 1.9, v.z * 1.9);
      v.multiplyScalar(k);
    }),
    0xffffff
  );
  return { body: s.done({ cell: 0.3, grain: 0.3, shade: [0.75, 0.7, 0.68] }) };
};

interface Lump {
  x: number;
  y: number;
  z: number;
  yaw: number;
  size: number;
  age: number;
}
const LUMPS = 64;
const SINKS = 2.4;
const HOLES = 8;
const HOLE_S = 9;

export const carrot: MakeWonk = (stock, { specks }) => {
  const root = new Group();
  const body = new Group();
  const inner = new Group();
  inner.add(solid(stock.get("wonk-carrot", root3).body, stock.satin));
  body.add(inner);
  const hair = new Group();
  hair.add(solid(stock.get("wonk-plume", plume).body, stock.satin));
  const sandM = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
  });
  const lumpG = stock.get("wonk-clod", clod).body;
  const mound = new Many(lumpG, sandM, LUMPS + 4);
  const pitG = new CircleGeometry(1, 22).rotateX(-Math.PI / 2);
  const pitM = new MeshBasicMaterial({
    color: 0x2a1a10,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const pits = new Many(pitG, pitM, HOLES, false);
  const rimG = new TorusGeometry(1, 0.26, 7, 20).rotateX(Math.PI / 2);
  const rimM = new MeshStandardMaterial({ roughness: 0.95 });
  const rims = new Many(rimG, rimM, HOLES, false);
  root.add(body, hair, mound.mesh, pits.mesh, rims.mesh);

  const lumps: Lump[] = Array.from({ length: LUMPS }, () => ({
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    size: 0,
    age: 99,
  }));
  const holes = Array.from({ length: HOLES }, () => ({
    x: 0,
    y: 0,
    z: 0,
    age: 99,
  }));
  let lump = 0;
  let hole = 0;
  let last = { x: 0, z: 0 };
  let wasUnder = false;
  let nose = 0;
  let spin = 0;
  let spinV = 0;
  let flop = 0;
  let flopV = 0;
  let bow = 0;
  let lastYaw = 0;
  let size = 1;
  let isUnder = false;
  /** Not all of it is down yet. */
  let isGoing = false;
  let sway = 0;

  return {
    root,
    hides: ["wheels", "body", "driver"],
    update(d, state, dt, t, ground, put) {
      size = put.size;
      sandM.color.copy(stock.sand).multiplyScalar(0.62);
      rimM.color.copy(sandM.color);
      isUnder = !!state.n.under;
      isGoing = isUnder && state.n.down < 0.14;
      const floor = ground(d.x, d.z);
      const pace = paceOf(d);
      if (isUnder !== wasUnder) {
        wasUnder = isUnder;
        spinV = isUnder ? 26 : 30;
        spray(specks, stock.sand, d.x, floor, d.z, isUnder ? 26 : 60);
        Object.assign(holes[hole], { x: d.x, y: floor, z: d.z, age: 0 });
        hole = (hole + 1) % HOLES;
        last = { x: d.x, z: d.z };
        flopV += isUnder ? 6 : -9;
        if (!isUnder) nose = 1.05;
      }
      if (isUnder) {
        if (Math.hypot(d.x - last.x, d.z - last.z) > 2.5 * size) {
          last.x = d.x;
          last.z = d.z;
          Object.assign(lumps[lump], {
            x: d.x + (Math.random() - 0.5) * 1.5,
            y: floor,
            z: d.z + (Math.random() - 0.5) * 1.5,
            yaw: d.yaw + (Math.random() - 0.5) * 0.5,
            size: (0.72 + 0.2 * Math.random()) * size,
            age: 0,
          });
          lump = (lump + 1) % LUMPS;
        }
        if (Math.random() < dt * 34) {
          const side = Math.random() < 0.5 ? -1 : 1;
          specks.add({
            kind: "blob",
            x: d.x - Math.sin(d.yaw) * side * 2.6,
            y: floor + 1.2,
            z: d.z + Math.cos(d.yaw) * side * 2.6,
            vx: d.vx * 0.3 - Math.sin(d.yaw) * side * 13,
            vy: 13 + 9 * Math.random(),
            vz: d.vz * 0.3 + Math.cos(d.yaw) * side * 13,
            size: 0.9 + 0.9 * Math.random(),
            life: 0.7,
            fall: 52,
            color: stock.sand,
          });
        }
      }

      mound.start();
      if (isUnder) {
        const k = size * (1 + 0.06 * Math.sin(t * 31));
        const c = Math.cos(d.yaw);
        const s = Math.sin(d.yaw);
        mound.put(d.x, floor, d.z, d.yaw, 0, 0, 5.6 * k, 3.1 * k, 4.2 * k);
        for (const [a, b, r] of [
          [3.6, 1.7, 2],
          [3.2, -2, 2.3],
          [4.6, 0, 1.7],
        ])
          mound.put(
            d.x + c * a * size - s * b * size,
            floor,
            d.z + s * a * size + c * b * size,
            t * 9 + a,
            0,
            0,
            r * k,
            r * 0.95 * k,
            r * k
          );
      }
      for (const l of lumps) {
        l.age += dt;
        if (l.age > SINKS) continue;
        const k = 1 - smooth(0.9, SINKS, l.age);
        const w = l.size * (2.9 + 0.5 * l.age);
        mound.put(
          l.x,
          l.y - 0.35,
          l.z,
          l.yaw,
          0,
          0,
          w * 1.5,
          l.size * 1.7 * k,
          w
        );
      }
      mound.done();
      pits.start();
      rims.start();
      for (const h of holes) {
        h.age += dt;
        if (h.age > HOLE_S) continue;
        const k =
          4.1 * smooth(0, 0.1, h.age) * smooth(HOLE_S, HOLE_S - 1.5, h.age);
        pits.put(h.x, h.y + 0.22, h.z, 0, 0, 0, k, 1, k);
        rims.put(h.x, h.y, h.z, 0, 0, 0, k * 1.06, 3.4, k * 1.06);
      }
      pits.done();
      rims.done();

      // ---- The carrot itself: hopping along, as carrots do
      const phase = state.n.hop ?? 0;
      const isOn = !d.isAir && !d.ride && !isUnder;
      const go = isOn ? smooth(1, 14, pace) : 0;
      sway += (go - sway) * ease(12, dt);
      const hop = Math.abs(Math.sin(phase));
      put.up = 1.9 * hop * sway * size;
      nose += ((isUnder ? -1.35 : 0) - nose) * ease(isUnder ? 22 : 2.6, dt);
      put.pitch = nose + 0.2 * Math.cos(phase * 2) * sway;
      const thin = 1 + 0.16 * (hop - 0.45) * sway;
      put.sy = thin;
      put.sx = 2 - thin;
      spinV *= Math.exp(-2.4 * dt);
      if (spinV < 4) {
        // The last of the turn, face up.
        spinV = 0;
        const to = Math.round(spin / (Math.PI * 2)) * Math.PI * 2;
        spin += (to - spin) * ease(9, dt);
      } else spin += spinV * dt;

      // Its hair does as it likes, a little late.
      const turn = turnTo(lastYaw, d.yaw) / Math.max(dt, 0.008);
      lastYaw = d.yaw;
      bow += (clamp(turn * 0.24, -0.7, 0.7) - bow) * ease(8, dt);
      const lean = isUnder
        ? 0.5 + 0.12 * Math.sin(t * 24)
        : 0.62 +
          0.3 * sway * Math.cos(phase * 2 - 0.9) -
          clamp(d.vy, -40, 40) * 0.012;
      flopV += ((lean - flop) * 150 - 9 * flopV) * dt;
      flop += flopV * dt;
      hair.position.set(d.x, floor - 0.5, d.z);
      hair.rotation.set(-bow, -d.yaw, flop, "YZX");
      hair.scale.setScalar(size * (isUnder ? 1.35 : 1.1));
      put.back = isUnder ? 9 : 3;
    },
    hold(at) {
      follow(body, at, size);
      body.scale.copy(at.scale);
      body.visible = !isUnder || isGoing;
      inner.position.set(0, 2.7 * BIG, 0);
      inner.rotation.x = spin;
      inner.children[0].position.y = -2.7 * BIG;
      if (isUnder) return;
      // On the back of its head.
      hair.position.set(-4.4 * BIG, 3.5 * BIG, 0);
      body.updateMatrixWorld(true);
      body.localToWorld(hair.position);
      hair.quaternion.setFromEuler(hair.rotation.set(-bow, 0, flop, "YZX"));
      hair.quaternion.premultiply(body.quaternion);
    },
    dispose() {
      for (const x of [sandM, pitG, pitM, rimG, rimM]) x.dispose();
      for (const m of [mound, pits, rims]) m.mesh.dispose();
    },
  };
};

function spray(
  specks: Specks,
  color: Color,
  x: number,
  y: number,
  z: number,
  n: number
): void {
  specks.burst(
    n,
    { kind: "blob", x, y: y + 1, z, size: 1.5, life: 1.1, fall: 55, color },
    26,
    34
  );
  specks.burst(
    Math.ceil(n / 4),
    { kind: "dust", x, y: y + 1, z, size: 7, life: 1.1, grow: 1.3, color },
    20,
    9
  );
}
