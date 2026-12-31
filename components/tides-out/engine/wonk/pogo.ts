import {
  Group,
  Mesh,
  Quaternion,
  TubeGeometry,
  Vector3,
  CatmullRomCurve3,
} from "three";
import { clamp } from "@/lib/tides-out/math";
import { ball, drum, lathe, metal, Sculpt } from "../models/kit";
import type { MakeWonk } from "./types";

/** One giant spring, with a rubber foot on the end of it. */
const REST = 6.4;
const TURNS = 5;

export const pogo: MakeWonk = (stock, { car }) => {
  const root = new Group();
  const coil = new Mesh(stock.get("wonk-coil", spring).body, stock.shiny);
  const foot = new Mesh(stock.get("wonk-foot", rubber).body, stock.satin);
  const cup = new Mesh(stock.get("wonk-cup", plate).body, stock.shiny);
  for (const m of [coil, foot, cup]) {
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    root.add(m);
  }

  // How long the spring is, and how that rings.
  let long = 1.5;
  let longV = 0;
  let squash = 1;
  let squashV = 0;
  let wasOn = false;
  return {
    root,
    hides: [],
    update(d, { n }, dt, t, _ground, put) {
      const isOn = (n.on ?? -1) >= 0;
      const wind = n.wind ?? 0;
      if (isOn && !wasOn) {
        longV = -46;
        squashV = -5;
      }
      if (!isOn && wasOn) {
        longV = 44 + 60 * (n.hop ?? 0.3);
        squashV = 6;
      }
      wasOn = isOn;
      const want = isOn
        ? wind > 0
          ? 4.4 - 3.1 * wind
          : 3.4
        : REST + 1.2 * clamp(d.vy / 60, -0.4, 1);
      const hard = isOn ? 520 : 240;
      longV += ((want - long) * hard - longV * (isOn ? 30 : 9)) * dt;
      long = clamp(long + longV * dt, 1.15, 10.5);
      squashV += ((1 - 0.2 * wind - squash) * 330 - squashV * 11) * dt;
      squash = clamp(squash + squashV * dt, 0.62, 1.32);
      put.up = long * put.size;
      put.sy = squash;
      put.sx = put.sz = 1 + (1 - squash) * 0.5;
      const pace = Math.hypot(d.vx, d.vz);
      if (wind > 0) {
        // Any moment now...
        const k = 0.05 * wind * wind;
        put.roll = k * Math.sin(t * 61);
        put.yaw = k * Math.sin(t * 47);
        put.pitch = 0.07 * wind;
      } else if (d.turn === 0) {
        put.pitch = -0.004 * pace;
        put.roll = 0.06 * Math.sin(t * 5);
      }
    },
    hold(body, d) {
      const { size } = car;
      if (d.turn === 0) {
        // Its foot stays where it is put, however she leans.
        FOOT.set(d.x, d.y, d.z);
        UP.subVectors(body.position, FOOT);
      } else {
        // Over she goes, and it goes round with her.
        UP.set(0, long * size, 0).applyQuaternion(body.quaternion);
        FOOT.copy(body.position).sub(UP);
      }
      const high = UP.length() / size;
      root.position.copy(FOOT);
      root.quaternion.copy(Q.setFromUnitVectors(Y, UP.normalize()));
      root.scale.setScalar(size);
      coil.position.y = 0.55;
      coil.scale.y = Math.max(0.1, high - 0.75);
      cup.position.y = high - 0.35;
    },
    dispose() {},
  };
};
const FOOT = new Vector3();
const UP = new Vector3();
const Y = new Vector3(0, 1, 0);
const Q = new Quaternion();

/** One high, to be stretched. */
const spring = () => {
  const n = 90;
  const points = Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n;
    const a = u * TURNS * Math.PI * 2;
    // Drawn in at both ends.
    const r = 1.75 - 0.5 * Math.max(0, Math.abs(u - 0.5) * 2 - 0.75) * 4;
    return new Vector3(Math.cos(a) * r, u * REST, Math.sin(a) * r);
  });
  const s = new Sculpt();
  s.within([0, 40, 0], [0, 0, 0], () =>
    s.add(
      new TubeGeometry(new CatmullRomCurve3(points), 150, 0.36, 7),
      metal(0xffc21f, 0.35)
    )
  );
  const body = s.done({ cell: 0.6, grain: 0, shade: [1, 1, 1] });
  body.translate(0, -40, 0).scale(1, 1 / REST, 1);
  body.computeBoundingSphere();
  return { body };
};
const rubber = () => {
  const s = new Sculpt();
  s.within([0, 40, 0], [0, 0, 0], () => {
    s.add(
      lathe(
        [
          [0, 0],
          [2.1, 0],
          [2.55, 0.3],
          [2.35, 0.75],
          [1.2, 1.05],
          [0, 1.1],
        ],
        22
      ),
      0xd7263d
    );
    s.add(ball(12, 6), 0xffffff, [0, 0.95, 0], [1, 0.35, 1]);
  });
  const body = s.done({ cell: 0.7, grain: 0.05 });
  body.translate(0, -40, 0);
  return { body };
};
const plate = () => {
  const s = new Sculpt();
  s.within([0, 40, 0], [0, 0, 0], () => {
    s.add(drum(1.9, 2.3, 0.5, 20), 0xd7263d);
    s.add(drum(1.2, 1.2, 0.8, 14), metal(0x8b9aa5), [0, -0.3, 0]);
  });
  const body = s.done({ cell: 0.7, grain: 0.05 });
  body.translate(0, -40, 0);
  return { body };
};
