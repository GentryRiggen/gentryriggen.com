import {
  AdditiveBlending,
  Group,
  MeshBasicMaterial,
  Shape,
  TorusGeometry,
} from "three";
import { clamp, ease, smooth } from "@/lib/tides-out/math";
import { STUCK } from "@/lib/tides-out/wonk/magnet";
import { drum, limb, metal, Sculpt, type At } from "../models/kit";
import { slab, soft } from "../toys/bits";
import { follow, Many, solid } from "./shared";
import type { MakeWonk } from "./types";

const RED = 0xd8231d;
const STEEL = metal(0xc3ccd2);

/** A horseshoe, poles up, seen flat on from behind her. Its foot at 0. */
const horseshoe = () => {
  const s = new Sculpt();
  const [R, r, leg, foot] = [4.3, 2.05, 3.4, 5.1];
  const u = new Shape();
  u.moveTo(-R, leg);
  u.lineTo(-R, 0);
  u.absarc(0, 0, R, Math.PI, Math.PI * 2, false);
  u.lineTo(R, leg);
  u.lineTo(r, leg);
  u.lineTo(r, 0);
  u.absarc(0, 0, r, 0, -Math.PI, true);
  u.lineTo(-r, leg);
  s.add(slab(u, 2.9, 0.28, 12), RED, [0, foot, 0]);
  for (const z of [-1, 1])
    s.add(soft(3.05, 2, R - r + 0.12, 0.26), STEEL, [
      0,
      foot + leg + 0.9,
      (z * (R + r)) / 2,
    ]);
  // Bolted on, more or less.
  s.add(drum(2, 1.5, 1.5, 14), STEEL, [0, 0.5, 0]);
  for (const z of [-1, 1]) s.add(soft(3.3, 0.7, 0.8, 0.18), STEEL, [0, 1.3, z]);
  return { body: s.done({ cell: 0.5, grain: 0.06 }) };
};
/** From pole to pole, crackling. */
const bolt = (seed: number) => {
  const s = new Sculpt();
  const at: At[] = [];
  for (let i = 0; i <= 8; i += 1) {
    const u = i / 8;
    const jag = i % 8 ? Math.sin(i * 5.3 + seed * 2.7) : 0;
    at.push([
      jag * 0.5,
      10.6 + 1.2 * Math.sin(Math.PI * u) + jag * 0.8,
      (u - 0.5) * 6.3,
    ]);
  }
  for (let i = 0; i < 8; i += 1)
    s.add(limb([at[i], at[i + 1]], 0.17, 1, 4), 0xbff4ff);
  return { body: s.bare() };
};

export const magnet: MakeWonk = (stock, { car }) => {
  const root = new Group();
  const top = new Group();
  root.add(top);
  top.add(solid(stock.get("wonk-magnet", horseshoe).body, stock.track));
  const bolts = [0, 1, 2].map((i) => {
    const mesh = solid(
      stock.get(`wonk-bolt-${i}`, () => bolt(i)).body,
      stock.glow,
      false
    );
    top.add(mesh);
    return mesh;
  });
  // Its pull, seen: rings that close in on her.
  const ringG = new TorusGeometry(1, 0.006, 4, 56).rotateX(Math.PI / 2);
  const ringM = new MeshBasicMaterial({
    color: 0x4fc4ff,
    transparent: true,
    opacity: 0.5,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const rings = new Many(ringG, ringM, 3, false);
  const outer = new Group();
  outer.add(root, rings.mesh);
  let was = 0;
  let nudge = 0;
  let nudgeV = 0;
  let sway = 0;
  let size = 1;
  return {
    root: outer,
    hides: [],
    update(d, state, dt, t, _ground, put) {
      size = put.size;
      const { many = 0, fling = 9 } = state.n;
      if (many > was) nudgeV -= 1.7;
      if (many < was) nudgeV += 9;
      was = many;
      nudgeV += (-260 * nudge - 11 * nudgeV) * dt;
      nudge = clamp(nudge + nudgeV * dt, -0.4, 0.5);
      const load = many / STUCK;
      // Under all that, she waddles.
      sway += (load - sway) * ease(4, dt);
      const pace = Math.min(1, Math.hypot(d.vx, d.vz) / 40);
      put.roll = 0.09 * sway * pace * Math.sin(t * 7);
      put.sy = 1 - 0.12 * sway + 0.3 * nudge;
      put.sx = put.sz = 1 - 0.15 * nudge;
      const isOn = fling > 1.1;
      bolts.forEach((b, i) => {
        b.visible = isOn && Math.floor(t * 17) % 4 === i;
      });
      rings.start();
      if (isOn)
        for (let i = 0; i < 3; i += 1) {
          const u = 1 - ((t * 0.85 + i / 3) % 1);
          const r = (8 + 34 * u) * size;
          rings.put(d.x, d.y + 3 + 2 * u, d.z, 0, 0, 0, r, r, r);
        }
      rings.done();
      ringM.opacity = 0.3;
      put.back = 7 * smooth(3, 26, many) * size;
    },
    hold(at) {
      follow(root, at, size);
      top.position.y = car.tall * 0.86;
      top.rotation.set(nudge * 0.9, 0, nudge * 0.5);
      top.scale.setScalar(0.92 * (1 + 0.5 * nudge));
    },
    dispose() {
      ringG.dispose();
      ringM.dispose();
      rings.mesh.dispose();
    },
  };
};
