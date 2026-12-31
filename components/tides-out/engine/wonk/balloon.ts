import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import { clamp } from "@/lib/tides-out/math";
import { DROP, FLAT, PUFF, WHIZZ } from "@/lib/tides-out/wonk/balloon";
import { join } from "../paint";
import type { MakeWonk } from "./types";

/** She has swallowed a balloon, and it is the same colour as she is. */
const WHITE = new Color(0xffffff);

export const balloon: MakeWonk = (_stock, { specks, car }) => {
  const root = new Group();
  const g = skin();
  const belly = new Mesh(g, car.coat);
  belly.castShadow = belly.receiveShadow = true;
  belly.frustumCulled = false;
  root.add(belly);

  // How fat she is, how flat, and how that wobbles.
  let fat = 0;
  let fatV = 0;
  let tall = 1;
  let tallV = 0;
  let flap = 0;
  let air = 0;
  return {
    root,
    hides: [],
    update(d, { n }, dt, t, _ground, put) {
      const { mode = PUFF, m = 0, spin = 0, pulse = 0 } = n;
      const fill = n.air ?? 0;
      const want = fill * (1 + 0.32 * pulse);
      fatV += ((want - fat) * 260 - fatV * 11) * dt;
      fat = clamp(fat + fatV * dt, 0, 1.6);
      const high = mode === FLAT ? 0.1 : mode === DROP ? 0.34 : 1 + 0.1 * fill;
      tallV += ((high - tall) * 420 - tallV * 17) * dt;
      tall = clamp(tall + tallV * dt, 0.07, 1.7);
      if (mode === FLAT && m < 0.05) {
        tall = 0.1;
        tallV = 0;
      }
      flap += dt * (mode === WHIZZ ? 46 : 17);
      put.sy = tall;
      // What goes down has to go somewhere.
      const wide = tall < 1 ? 1 + (1 - tall) * 0.5 : 1;
      put.sx = wide * (tall < 1 ? 0.94 : 1);
      put.sz = wide * (1 + 0.12 * fat);
      if (mode === PUFF) {
        // Bobbing about on a string that isn't there.
        put.roll = 0.13 * Math.sin(t * 1.3) * fill;
        put.pitch = 0.1 * Math.sin(t * 1.7 + 1) * fill + 0.25 * pulse;
        put.up = 2 * fill;
      } else if (mode === WHIZZ) {
        put.roll = spin * 1.15;
        put.pitch = 0.5 * Math.sin(spin * 0.8);
        put.yaw = 0.6 * Math.sin(spin);
        const shake = 0.13 * Math.sin(flap);
        put.sy *= 1 + shake;
        put.sz *= 1 - shake;
      } else if (mode === DROP) {
        put.roll = 0.55 * Math.sin(m * 5);
        put.sz *= 1 + 0.12 * Math.sin(flap);
      }
      air -= dt;
      if (mode === WHIZZ && air <= 0) {
        // Pffffrrrrt.
        air = 0.022;
        car.tail(AT);
        specks.add({
          kind: "blob",
          x: AT.x,
          y: AT.y,
          z: AT.z,
          vx: -d.vx * 0.35 + 10 * (Math.random() - 0.5),
          vy: -d.vy * 0.3 + 10 * (Math.random() - 0.5),
          vz: -d.vz * 0.35 + 10 * (Math.random() - 0.5),
          size: 1.6 + 2 * Math.random(),
          life: 0.55,
          grow: 1.8,
          color: WHITE,
        });
      }
    },
    hold(body) {
      root.position.copy(body.position);
      root.quaternion.copy(body.quaternion);
      root.scale.copy(body.scale);
      belly.visible = fat > 0.03;
      const long = car.reach;
      // All belly: it hangs low, and whoever drives looks out over the top.
      const high = car.tall * (0.14 + 0.44 * fat);
      belly.position.set(0, car.tall * 0.56 - high * 0.94, 0);
      belly.scale.set(
        (long * (0.4 + 0.3 * fat)) / R,
        high / R,
        (long * (0.3 + 0.5 * fat)) / R
      );
    },
    dispose: () => g.dispose(),
  };
};
const AT = new Vector3();
/** Drawn about as big as it will be, so that patterns fit it as they do her. */
const R = 4.4;

/** A round belly with a seam of the trim's colour, and the end you tie. */
function skin(): BufferGeometry {
  const mark = (g: BufferGeometry, paint: (x: number, z: number) => number) => {
    const at = g.getAttribute("position");
    const n = at.count;
    g.setAttribute("color", new BufferAttribute(new Float32Array(n * 3), 3));
    const p = new Float32Array(n);
    for (let i = 0; i < n; i += 1) p[i] = paint(at.getX(i), at.getZ(i));
    return p;
  };
  const parts = [
    { g: new SphereGeometry(1, 36, 24), paint: () => 1 },
    { g: new TorusGeometry(1.002, 0.03, 8, 40), paint: () => 2 },
    {
      g: new TorusGeometry(1.002, 0.03, 8, 40).rotateX(Math.PI / 2),
      paint: () => 2,
    },
    {
      g: new CylinderGeometry(0.05, 0.14, 0.2, 10)
        .rotateZ(Math.PI / 2)
        .translate(-1.07, 0, 0),
      paint: () => 2,
    },
    {
      g: new TorusGeometry(0.09, 0.05, 6, 12)
        .rotateY(Math.PI / 2)
        .translate(-1.18, 0, 0),
      paint: () => 2,
    },
  ];
  const paints = parts.map((q) => mark(q.g, q.paint));
  const g = join(parts.map((q) => ({ g: q.g })));
  g.scale(R, R, R);
  const all = new Float32Array(g.getAttribute("position").count);
  let k = 0;
  for (const p of paints) {
    all.set(p, k);
    k += p.length;
  }
  g.setAttribute("paint", new BufferAttribute(all, 1));
  for (const q of parts) q.g.dispose();
  return g;
}
