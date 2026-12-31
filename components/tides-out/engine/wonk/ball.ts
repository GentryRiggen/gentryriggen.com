import {
  BackSide,
  Color,
  Float32BufferAttribute,
  FrontSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";
import { clamp, ease, TURN } from "@/lib/tides-out/math";
import { BALL_R } from "@/lib/tides-out/wonk/ball";
import type { MakeWonk } from "./types";

const STRIPES = [0xf0432f, 0xffffff, 0xffc61a, 0xffffff, 0x1e8fe0, 0xffffff];
/** Six stripes, thin enough to see a car through. */
const skin = () => {
  const g = new SphereGeometry(1, 48, 28).toNonIndexed();
  const at = g.getAttribute("position");
  const n = at.count;
  const color = new Float32Array(n * 4);
  const c = new Color();
  for (let i = 0; i < n; i += 3) {
    const [x, y, z] = [0, 1, 2].map(
      (k) =>
        (at.array[i * 3 + k] +
          at.array[i * 3 + 3 + k] +
          at.array[i * 3 + 6 + k]) /
        3
    );
    const isCap = Math.abs(y) > 0.95;
    const k = Math.floor(((Math.atan2(z, x) + TURN) / TURN) * 6 + 0.001) % 6;
    c.set(isCap ? 0xffffff : STRIPES[k]);
    const a = isCap ? 0.9 : k % 2 ? 0.26 : 0.66;
    for (let v = 0; v < 3; v += 1) color.set([c.r, c.g, c.b, a], (i + v) * 4);
  }
  g.setAttribute("color", new Float32BufferAttribute(color, 4));
  return { body: g };
};

const AXIS = new Vector3();
const Q = new Quaternion();
const UP = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const V = new Vector3();

export const ball: MakeWonk = (stock, { car }) => {
  const root = new Group();
  const round = new Group();
  root.add(round);
  const g = stock.get("wonk-ball", skin).body;
  const looks = [BackSide, FrontSide].map(
    (side) =>
      new MeshStandardMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        roughness: 0.12,
        envMapIntensity: 1.4,
        side,
      })
  );
  looks.forEach((m, i) => {
    const mesh = new Mesh(g, m);
    mesh.renderOrder = 3 + i;
    mesh.castShadow = i === 1;
    round.add(mesh);
  });
  let size = 1;
  let squash = 0;
  let squashV = 0;
  let lastVy = 0;
  /** How far round the inside she has been carried, and how fast. */
  let round_ = 0;
  let roundV = 0;
  let tip = 0;
  return {
    root,
    hides: [],
    update(d, _state, dt, t, _ground, put) {
      size = put.size;
      const r = BALL_R * size;
      put.back = 4 * size;
      // It rolls as far as it goes.
      const pace = Math.hypot(d.vx, d.vz);
      if (pace > 0.1) {
        AXIS.set(d.vz / pace, 0, -d.vx / pace);
        Q.setFromAxisAngle(AXIS, ((d.isAir ? 0.8 : 1) * pace * dt) / r);
        round.quaternion.premultiply(Q).normalize();
      }
      if (d.vy > 9 && lastVy < 2) squashV -= 5 + 0.13 * d.vy;
      lastVy = d.vy;
      squashV += (-230 * squash - 9 * squashV) * dt;
      squash = clamp(squash + squashV * dt, -0.34, 0.3);
      root.position.set(d.x, d.y + r * (1 + squash), d.z);
      root.scale.set(
        r * (1 - 0.5 * squash),
        r * (1 + squash),
        r * (1 - 0.5 * squash)
      );
      // Inside: a hamster to begin with, then a sock in the wash.
      const k = Math.min(0.92, (BALL_R * 0.84) / car.reach);
      put.sx = put.sy = put.sz = k;
      const ahead = d.vx * Math.cos(d.yaw) + d.vz * Math.sin(d.yaw);
      const w = ahead / r;
      const pull = d.isAir ? 1.5 : 8;
      roundV += ((w - roundV) * 1.25 - pull * Math.sin(round_)) * dt;
      round_ += roundV * dt;
      if (Math.abs(round_) > Math.PI) round_ -= Math.sign(round_) * Math.PI * 2;
      tip +=
        (0.16 * Math.sin(t * 5) * Math.min(1, pace / 30) - tip) * ease(6, dt);
    },
    hold(at, d) {
      // Round the inside of it, wheels outwards.
      const r = BALL_R * size;
      at.quaternion
        .setFromAxisAngle(UP, -d.yaw)
        .multiply(Q.setFromAxisAngle(Z, -round_ + d.turn))
        .multiply(Q.setFromAxisAngle(V.set(1, 0, 0), tip));
      V.set(0, -(r - 1.75 * size), 0).applyQuaternion(at.quaternion);
      at.position.copy(root.position).add(V);
      at.updateMatrixWorld(true);
    },
    dispose() {
      for (const m of looks) m.dispose();
    },
  };
};
