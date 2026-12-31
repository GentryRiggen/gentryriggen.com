import {
  BufferAttribute,
  CanvasTexture,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector3,
  type Texture,
} from "three";
import { paceOf } from "@/lib/tides-out/drive";
import { clamp, ease, smooth } from "@/lib/tides-out/math";
import { ball, lathe, Sculpt } from "../models/kit";
import type { MakeWonk } from "./types";

/** A Persian rug with ideas of its own: it ripples, waves its corners, and
 *  runs on ahead when she would rather not. */
const LONG = 15.5;
const WIDE = 11.5;
const NX = 26;
const NZ = 16;
const TASSELS = 11;
const GOLD = new Color(0xffe08a);

export const carpet: MakeWonk = (stock, { specks, car }) => {
  const root = new Group();
  const map = weave();
  const cloth = new MeshStandardMaterial({
    map,
    roughness: 0.85,
    side: DoubleSide,
  });
  const g = new PlaneGeometry(LONG, WIDE, NX, NZ).rotateX(-Math.PI / 2);
  const at = g.getAttribute("position") as BufferAttribute;
  at.setUsage(DynamicDrawUsage);
  const rug = new Mesh(g, cloth);
  rug.castShadow = rug.receiveShadow = true;
  rug.frustumCulled = false;
  const tufts = new InstancedMesh(
    stock.get("wonk-tassel", tassel).body,
    stock.satin,
    TASSELS * 2
  );
  tufts.castShadow = true;
  tufts.frustumCulled = false;
  root.add(rug, tufts);

  let slip = 0;
  let slipV = 0;
  let was = 0;
  let whip = 0;
  let wave = 0;
  let spark = 0;
  /** How high the cloth is at a place on it. */
  const lie = (x: number, z: number) => {
    const u = x / (LONG / 2);
    const v = z / (WIDE / 2);
    const out = Math.max(Math.abs(u), Math.abs(v));
    const free = 0.12 + 0.88 * smooth(0.45, 1, out);
    const big = (0.62 + 0.75 * whip) * free;
    let y =
      big * Math.sin(x * 0.72 - wave) +
      0.35 * big * Math.sin(x * 0.35 - wave * 0.8 + z * 0.8);
    // The corners curl up; the front two wave.
    const corner = Math.max(0, Math.abs(u) + Math.abs(v) - 1.35);
    y +=
      corner *
      corner *
      (5.2 + (u > 0 ? 2.4 * Math.sin(wave * 0.9 + (v > 0 ? 0 : 2)) : 0));
    return y - 0.3;
  };

  return {
    root,
    hides: [],
    update(d, { n }, dt, t, _ground, put) {
      const pace = paceOf(d);
      // She slides back when it is off, and forward when it stops.
      const push = clamp((pace - was) / Math.max(dt, 0.008), -90, 90);
      was = pace;
      slipV += (-60 * slip - 7 * slipV + push * 0.75) * dt;
      slip = clamp(slip + slipV * dt, -2.3, 2.3);
      whip += (clamp(Math.abs(d.vy) / 55, 0, 1) - whip) * ease(5, dt);
      wave += dt * (6 + pace * 0.09 + 5 * whip);
      put.up = 0.25 * Math.sin(t * 2.6);
      put.roll = -(n.bank ?? 0) * 0.17;
      put.pitch =
        clamp(d.vy * 0.004, -0.42, 0.3) + slip * 0.05 + 0.03 * Math.sin(t * 3);
      spark -= dt;
      if (spark <= 0 && pace > 8) {
        spark = 0.05 + 0.05 * Math.random();
        const c = Math.cos(d.yaw);
        const s = Math.sin(d.yaw);
        const side = (Math.random() - 0.5) * WIDE * put.size;
        specks.add({
          kind: "star",
          x: d.x - c * LONG * 0.5 * put.size - s * side,
          y: d.y,
          z: d.z - s * LONG * 0.5 * put.size + c * side,
          vx: d.vx * 0.2,
          vy: -4,
          vz: d.vz * 0.2,
          size: 2.6,
          life: 0.8,
          color: GOLD,
        });
      }
    },
    hold(body) {
      root.position.copy(body.position);
      root.quaternion.copy(body.quaternion);
      // Big enough for a bus.
      const k = car.size * clamp(car.reach / 6.4, 0.95, 1.45);
      root.scale.setScalar(k);
      root.position.add(P.set(slip * k, 0, 0).applyQuaternion(body.quaternion));
      for (let i = 0; i < at.count; i += 1)
        at.setY(i, lie(at.getX(i), at.getZ(i)));
      at.needsUpdate = true;
      g.computeVertexNormals();
      for (let i = 0; i < TASSELS * 2; i += 1) {
        const end = i < TASSELS ? 1 : -1;
        const z = ((i % TASSELS) / (TASSELS - 1) - 0.5) * (WIDE - 0.6);
        const x = (end * LONG) / 2;
        const y = lie(x, z);
        const lift = y - lie(x - end * 0.8, z);
        E.set(
          0.25 * Math.sin(wave * 1.3 + i),
          0,
          // Hanging, streaming out behind, and flung about by the ripple.
          end * (0.75 + 0.5 * whip) + lift * 0.4 * end
        );
        tufts.setMatrixAt(
          i,
          M.compose(P.set(x, y, z), Q.setFromEuler(E), S.setScalar(1))
        );
      }
      tufts.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      g.dispose();
      cloth.dispose();
      map.dispose();
      tufts.dispose();
    },
  };
};
const M = new Matrix4();
const P = new Vector3();
const S = new Vector3();
const Q = new Quaternion();
const E = new Euler();

/** Hanging down from where it is tied. */
const tassel = () => {
  const s = new Sculpt();
  s.within([0, 40, 0], [0, 0, 0], () => {
    s.add(ball(8, 6), 0xf3b52e, [0, -0.2, 0], [0.3, 0.3, 0.3]);
    s.add(
      lathe(
        [
          [0, -1.75],
          [0.42, -1.7],
          [0.2, -0.42],
          [0, -0.3],
        ],
        8
      ),
      0xf8dfa0
    );
  });
  const body = s.done({ cell: 1, grain: 0.05 });
  body.translate(0, -40, 0);
  body.computeBoundingSphere();
  return { body };
};

/** Woven by gnomes, going by the pictures in it. */
function weave(): Texture {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 480;
  const g = c.getContext("2d")!;
  const box = (by: number, fill: string) => {
    g.fillStyle = fill;
    g.fillRect(by, by, 640 - 2 * by, 480 - 2 * by);
  };
  box(0, "#f4d79a");
  box(8, "#12325c");
  box(60, "#f3b52e");
  box(67, "#b3182c");
  const gem = (x: number, y: number, w: number, h: number, fill: string) => {
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(x, y - h);
    g.lineTo(x + w, y);
    g.lineTo(x, y + h);
    g.lineTo(x - w, y);
    g.fill();
  };
  // A row of gnomes all the way round.
  const gnome = (x: number, y: number, turn: number, coat: string) => {
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.fillStyle = coat;
    g.fillRect(-9, 4, 18, 13);
    g.fillStyle = "#fff3dc";
    g.beginPath();
    g.arc(0, 2, 9, 0, 7);
    g.fill();
    g.fillStyle = "#e39b74";
    g.fillRect(-6, -5, 12, 6);
    g.fillStyle = "#ef4a35";
    g.beginPath();
    g.moveTo(-10, -4);
    g.lineTo(0, -21);
    g.lineTo(10, -4);
    g.fill();
    g.restore();
  };
  for (let i = 0; i < 13; i += 1) {
    const x = 38 + i * 47;
    const coat = i % 2 ? "#2fb6a8" : "#f3b52e";
    gnome(x, 454 - 18, 0, coat);
    gnome(x, 44, Math.PI, coat);
  }
  for (let i = 1; i < 9; i += 1) {
    const y = 34 + i * 45.5;
    gnome(604, y, -Math.PI / 2, i % 2 ? "#f3b52e" : "#2fb6a8");
    gnome(36, y, Math.PI / 2, i % 2 ? "#f3b52e" : "#2fb6a8");
  }
  for (let i = 0; i < 17; i += 1)
    for (const y of [84, 396]) gem(96 + i * 28, y, 9, 11, "#f3b52e");
  gem(320, 240, 224, 142, "#f3b52e");
  gem(320, 240, 210, 131, "#12325c");
  gem(320, 240, 158, 98, "#f4d79a");
  gem(320, 240, 146, 89, "#0f7d78");
  gem(320, 240, 84, 52, "#f3b52e");
  gem(320, 240, 70, 42, "#b3182c");
  for (const [x, y] of [
    [118, 128],
    [522, 128],
    [118, 352],
    [522, 352],
  ]) {
    gem(x, y, 34, 30, "#f4d79a");
    gem(x, y, 24, 20, "#0f7d78");
  }
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
