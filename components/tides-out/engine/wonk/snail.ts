import {
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from "three";
import { paceOf, type Drive } from "@/lib/tides-out/drive";
import { clamp, ease, smooth, TURN } from "@/lib/tides-out/math";
import { SHUT_S } from "@/lib/tides-out/wonk/snail";
import { ball, limb, Sculpt, type At, type Tint } from "../models/kit";
import { mould } from "../toys/bits";
import { Parts } from "./limbs";
import type { MakeWonk } from "./types";

const LIFT = 40;
const sculpt = (build: (s: Sculpt) => void) => () => {
  const s = new Sculpt();
  s.within([0, LIFT, 0], [0, 0, 0], () => build(s));
  const body = s.done({ cell: 0.6, grain: 0.04, shade: [0.6, 0.55, 0.42] });
  body.translate(0, -LIFT, 0);
  return { body };
};
const [SLUG, FRILL, BELLY] = [0xb5d94c, 0xff8a3c, 0xe6f0a0];

const CREAM = new Color(0xffe2a6);
const TOFFEE = new Color(0xf5822a);
const MOUTH = -1.45;
/** Rolled up in the x-y plane, about 3.3 from middle to rim. */
const shell = sculpt((s) => {
  const far = (u: number) => Math.exp(-2.5 * u);
  const spiral: At[] = Array.from({ length: 34 }, (_, i) => {
    const u = i / 33;
    // The way in is at the bottom, and looks ahead.
    const a = MOUTH - u * 2.55 * TURN;
    return [Math.cos(a) * 2.05 * far(u), Math.sin(a) * 2.05 * far(u), 0];
  });
  const paint: Tint = (c, x, y) => {
    const a = Math.atan2(y, x);
    const r = Math.hypot(x, y);
    const k = Math.sin(a * 6 + r * 1.7);
    if (r < 0.75) c.set(0xc22f1c);
    else c.lerpColors(CREAM, TOFFEE, smooth(-0.25, 0.45, k));
  };
  s.add(
    mould(
      limb(spiral, (u) => 1.3 * far(u) + 0.05, 92, 12),
      (v) => {
        v.z *= 1.45;
      }
    ),
    paint
  );
  for (const z of [-1, 1])
    s.add(ball(10, 8), 0xc22f1c, [0.12, -0.05, z * 0.26], [0.5, 0.5, 0.4]);
  // A fat lip round the way in, and dark inside.
  const [mx, my] = [Math.cos(MOUTH) * 2.05, Math.sin(MOUTH) * 2.05];
  const lip: At[] = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * TURN;
    return [
      mx - Math.cos(MOUTH) * 0.1 + Math.cos(MOUTH) * 1.3 * Math.cos(a),
      my + Math.sin(MOUTH) * 1.3 * Math.cos(a),
      1.9 * Math.sin(a),
    ];
  });
  s.add(limb(lip, 0.24, 36, 7, true), 0xffe2a6);
  s.add(ball(14, 10), 0x6b2416, [mx - 0.05, my, 0], [0.3, 1.25, 1.85]);
});
/** One long foot, as long as 1 each way; a frill round the edge. */
const sole = sculpt((s) => {
  s.add(
    mould(ball(26, 14), (v) => {
      const x = v.x * 1.28 + 0.08;
      // A point behind, blunt in front.
      const thin = 1 - 0.62 * smooth(0.1, -1.25, x);
      v.set(x, Math.max(v.y, -0.25) * thin, v.z * (0.72 * thin));
    }),
    (c, _x, y) => c.set(y < -0.12 ? BELLY : SLUG)
  );
  const rim: At[] = Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * TURN;
    const x = Math.cos(a) * 1.3 + 0.08;
    const thin = 1 - 0.62 * smooth(0.1, -1.25, x);
    return [x, -0.13 + 0.05 * Math.sin(a * 11), Math.sin(a) * 0.76 * thin];
  });
  s.add(limb(rim, 0.075, 80, 5, true), FRILL);
});
/** Neck, chin and a big daft smile; its middle is where the stalks start. */
const head = sculpt((s) => {
  s.add(
    limb(
      [
        [-3.4, -3.1, 0],
        [-1.6, -2.8, 0],
        [-0.5, -1.5, 0],
        [0, 0, 0],
      ],
      [1.35, 1.2],
      14,
      12
    ),
    SLUG
  );
  s.add(ball(18, 14), SLUG, [0.35, 0.1, 0], [1.65, 1.45, 1.55]);
  s.add(ball(12, 8), BELLY, [0.95, -0.55, 0], [1.05, 0.75, 1.1]);
  s.add(
    limb(
      [
        [1.35, 0.15, -1.15],
        [1.85, -0.4, -0.7],
        [2.05, -0.55, 0],
        [1.85, -0.4, 0.7],
        [1.35, 0.15, 1.15],
      ],
      0.13,
      14,
      6
    ),
    0x5a3a12
  );
  s.add(ball(8, 6), 0xff5a6a, [1.95, -0.85, 0.1], [0.25, 0.42, 0.38]);
  for (const z of [-1, 1])
    s.add(ball(10, 8), FRILL, [1.05, 0.2, z * 1.22], [0.34, 0.26, 0.2]);
});
const stalk = sculpt((s) => {
  s.add(new CapsuleGeometry(0.36, 1, 5, 9), SLUG, [0, 0.5, 0]);
});
/** Looking along +x. */
const eyeball = sculpt((s) => {
  s.add(ball(18, 14), 0xffffff, [0, 0, 0], 1.18);
  s.add(ball(14, 10), 0x15131c, [0.66, 0, 0], [0.62, 0.68, 0.68]);
  s.add(ball(6, 5), 0xffffff, [1.16, 0.3, 0.22], 0.2);
  // A lid, half asleep.
  s.add(
    mould(ball(16, 12), (v) => {
      v.y = Math.max(v.y, 0.36);
    }),
    0x93b834,
    [-0.06, 0, 0],
    1.27
  );
});

const BITS = 5;
/** Where it has been: a shining strip that thins out as it dries. */
const POINTS = 110;
const DRY_S = 13;

class Slime {
  readonly mesh: Mesh;
  private readonly p = new Float32Array(POINTS * 6);
  private readonly c = new Float32Array(POINTS * 8);
  private readonly born = new Float32Array(POINTS).fill(-99);
  private readonly g = new BufferGeometry();
  private readonly last = new Vector3(1e9, 0, 0);
  private t = 0;

  constructor() {
    const normal = new Float32Array(POINTS * 6);
    for (let i = 1; i < normal.length; i += 3) normal[i] = 1;
    const ix: number[] = [];
    for (let i = 0; i < POINTS - 1; i += 1) {
      const a = i * 2;
      ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const p = new BufferAttribute(this.p, 3).setUsage(DynamicDrawUsage);
    const c = new BufferAttribute(this.c, 4).setUsage(DynamicDrawUsage);
    this.g.setAttribute("position", p);
    this.g.setAttribute("color", c);
    this.g.setAttribute("normal", new BufferAttribute(normal, 3));
    this.g.setIndex(ix);
    this.mesh = new Mesh(
      this.g,
      new MeshStandardMaterial({
        vertexColors: true,
        transparent: true,
        roughness: 0.07,
        metalness: 0.1,
        envMapIntensity: 1.8,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      })
    );
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.renderOrder = 2;
  }

  update(
    d: Drive,
    dt: number,
    wide: number,
    ground: (x: number, z: number) => number
  ): void {
    this.t += dt;
    const { p, c, born, last } = this;
    const gap = Math.hypot(d.x - last.x, d.z - last.z);
    if (gap > 1.5 && wide > 0) {
      // Everything one along; a jump leaves a hole in it.
      const isBroken = gap > 9;
      const i = POINTS - 1;
      if (isBroken) born[i] = -99;
      p.copyWithin(0, 6);
      born.copyWithin(0, 1);
      const l = Math.max(0.01, gap);
      const nx = isBroken ? -Math.sin(d.yaw) : -(d.z - last.z) / l;
      const nz = isBroken ? Math.cos(d.yaw) : (d.x - last.x) / l;
      const half = wide * (0.86 + 0.28 * Math.random());
      for (const k of [0, 1]) {
        const side = k ? half : -half;
        const x = d.x + nx * side;
        const z = d.z + nz * side;
        const y = Math.max(ground(x, z), d.isAir ? -1e3 : d.y - 1) + 0.14;
        p.set([x, y, z], i * 6 + k * 3);
      }
      // Not to be seen till the next one joins on to it.
      born[i] = isBroken ? -99 : this.t;
      last.set(d.x, d.y, d.z);
    }
    for (let i = 0; i < POINTS; i += 1) {
      const k = clamp(1 - (this.t - born[i]) / DRY_S, 0, 1);
      const a = 0.72 * Math.min(1, k * 2.5);
      for (const j of [0, 4]) {
        c[i * 8 + j] = 0.5;
        c[i * 8 + j + 1] = 0.9;
        c[i * 8 + j + 2] = 0.08;
        c[i * 8 + j + 3] = a;
      }
    }
    this.g.getAttribute("position").needsUpdate = true;
    this.g.getAttribute("color").needsUpdate = true;
  }
  dispose(): void {
    this.g.dispose();
    (this.mesh.material as MeshStandardMaterial).dispose();
  }
}

const OUT = ["wheels"] as const;
/** Only whoever is driving still looks out of the top. */
const IN = ["wheels", "body"] as const;

export const snail: MakeWonk = (stock, { car, specks }) => {
  const root = new Group();
  const m = stock.shiny;
  const part = (name: string, make: () => { body: BufferGeometry }) => {
    const mesh = new Mesh(stock.get(name, make).body, m);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };
  const house = part("wonk-shell", shell);
  const foot = part("wonk-sole", sole);
  const face = part("wonk-snailhead", head);
  const stalks = new Parts(stock.get("wonk-stalk", stalk).body, m, BITS * 2);
  const eyes = new Parts(stock.get("wonk-eye", eyeball).body, m, 2);
  root.add(stalks.mesh, eyes.mesh);
  const slime = new Slime();
  root.add(slime.mesh);
  const balls = [0, 1].map(() => ({
    at: new Vector3(),
    v: new Vector3(),
    yaw: 0,
    look: 0,
    lookIn: 0,
  }));
  let isNew = true;
  /** 0 out and about, 1 all in. */
  let shut = 0;
  let spun = 0;
  let spin = 0;
  let born = 0;
  let sinceGo = 9;

  return {
    root,
    hides: OUT,
    update(d, state, dt, t, ground, put) {
      const { n } = state;
      const { size } = put;
      born += dt;
      const isIn = n.spin === 1;
      shut += ((isIn ? 1 : 0) - shut) * ease(isIn ? 20 : 11, dt);
      this.hides = shut > 0.72 ? IN : OUT;
      const isOff = isIn && (n.shut ?? 0) > SHUT_S;
      sinceGo = isOff ? sinceGo + dt : 0;
      spin += ((isOff ? 26 : isIn ? -5 : 0) - spin) * ease(isOff ? 14 : 5, dt);
      spun += spin * dt;
      // Long, then short, then long again.
      const pulse = Math.sin((n.creep ?? 0) * TURN);
      const out = 1 - shut;
      const small = 1 - 0.55 * smooth(0, 0.72, shut);
      put.up =
        (1.75 - car.low * 0.8 + 0.12 * pulse) * size * out + shut * 1.6 * size;
      put.sx = small * (1 + 0.035 * pulse * out);
      put.sy = small * (1 - 0.04 * pulse * out);
      put.sz = small;
      if (this.hides === IN) {
        // In there, only whoever drives is left to see: a head out of the
        // top, going round.
        put.up = (3.9 - car.seat + 0.3 * Math.sin(t * 23)) * size;
        put.sx = put.sy = put.sz = 1;
      }
      if (shut > 0.3) put.yaw = spun;
      if (n.dizzy > 0 && !isIn) {
        put.yaw = 0.35 * Math.sin(t * 9) * Math.min(1, n.dizzy);
        put.roll = 0.16 * Math.sin(t * 7) * Math.min(1, n.dizzy);
      }
      slime.update(d, dt, d.isAir || shut > 0.5 ? 0 : 2.5 * size, ground);
      if (isOff && !d.isAir && Math.random() < dt * 45)
        specks.add({
          kind: Math.random() < 0.5 ? "star" : "dust",
          x: d.x - d.vx * 0.03,
          y: d.y + 0.8,
          z: d.z - d.vz * 0.03,
          vx: (Math.random() - 0.5) * 26,
          vy: 10 * Math.random(),
          vz: (Math.random() - 0.5) * 26,
          size: 3.2,
          life: 0.5,
          grow: 0.6,
          color: Math.random() < 0.5 ? SPARK : SAND,
        });
    },
    hold(body, d, state, dt, t) {
      const { n } = state;
      const { size } = car;
      const isIn = n.spin === 1;
      const c = Math.cos(d.yaw);
      const s = Math.sin(d.yaw);
      const out = 1 - shut;
      const pop = Math.min(1, born / 0.35);
      const pulse = Math.sin((n.creep ?? 0) * TURN);
      const isDizzy = (n.dizzy ?? 0) > 0 && !isIn;
      // The lie of the car, without the turning and squashing of it.
      BASE.copy(body.quaternion);
      if (shut > 0.3 || isDizzy) BASE.setFromAxisAngle(Y, -d.yaw);
      FWD.set(1, 0, 0).applyQuaternion(BASE);
      UPW.set(0, 1, 0).applyQuaternion(BASE);

      // ---- The foot
      const long = Math.max(5.2, car.front * 1.12);
      foot.visible = out > 0.05;
      foot.quaternion.copy(BASE);
      foot.position
        .set(d.x, d.y, d.z)
        .addScaledVector(UPW, 0.42 * size)
        .addScaledVector(FWD, 0.4 * size);
      foot.scale.set(
        long * (1 + 0.09 * pulse) * size * out,
        1.55 * (1 - 0.1 * pulse) * size * out,
        Math.max(3.4, car.wide * 1.12) * 1.3 * (1 - 0.06 * pulse) * size * out
      );

      // ---- The shell: up behind the driver, or all there is of her
      const k = smooth(0, 1, shut);
      HOME.copy(FWD)
        .multiplyScalar(car.back * 0.52 * size)
        .addScaledVector(UPW, (car.tall * 0.62 + 2.2) * size)
        .add(body.position);
      TO.set(d.x, d.y + 3.1 * size, d.z);
      house.position.lerpVectors(HOME, TO, k);
      const kick =
        isIn && sinceGo < 0.25
          ? 0.25 * Math.sin((sinceGo / 0.25) * Math.PI)
          : 0;
      const big = (1.2 + 0.44 * k + kick) * size * pop;
      house.scale.set(big, big, big * (1 + 0.12 * k));
      // On edge like a wheel at first; then over, to spin like a top.
      Q.setFromAxisAngle(Z, 0.12 * pulse * out);
      house.quaternion.copy(BASE).multiply(Q);
      Q.setFromAxisAngle(Y, -spun);
      Q2.setFromAxisAngle(X, -Math.PI / 2 + 0.2 + 0.1 * Math.sin(t * 11));
      house.quaternion.slerp(Q.multiply(Q2), k);
      if (isIn && (n.shut ?? 0) < SHUT_S)
        house.position.x += 0.35 * size * Math.sin(t * 90);

      // ---- The head, and eyes on springs
      face.visible = out > 0.05;
      const neck = 0.5 * Math.sin(t * 1.7) * out;
      face.position
        .set(d.x, d.y, d.z)
        .addScaledVector(FWD, (car.front + 1.1 + 0.45 * pulse) * size * out)
        .addScaledVector(UPW, (3.6 + 0.3 * neck) * size * (0.3 + 0.7 * out));
      face.quaternion.copy(BASE).multiply(Q.setFromAxisAngle(Y, 0.12 * neck));
      face.scale.setScalar(Math.max(0.001, out * pop) * size);
      face.updateMatrixWorld();
      const idle = paceOf(d) < 2;
      balls.forEach((b, i) => {
        const side = i ? -1 : 1;
        const high = Math.max(5.4, car.tall - 0.8);
        FROM.set(0.2, 1, side * 0.75).applyMatrix4(face.matrixWorld);
        TO.set(d.x, d.y, d.z)
          .addScaledVector(FWD, (car.front + 1.6 + 0.3 * side) * size * out)
          .addScaledVector(
            UPW,
            (3.6 + high * (0.72 + 0.09 * side)) * size * (0.35 + 0.65 * out)
          )
          .add(P.set(-s, 0, c).multiplyScalar(side * 2.1 * size * out));
        if (isDizzy) {
          const a = t * 11 + i * 2.6;
          TO.add(
            P.set(
              Math.cos(a) * 2 * size,
              Math.sin(a * 1.3) * size,
              Math.sin(a) * 2 * size
            )
          );
        } else TO.y += 0.35 * size * Math.sin(t * 2.3 + i * 1.8);
        if (isNew) b.at.copy(TO);
        // It moves with her, and swings about on top of that.
        b.at.x += d.vx * dt * 0.93;
        b.at.y += d.vy * dt * 0.93 * (d.isAir ? 1 : 0);
        b.at.z += d.vz * dt * 0.93;
        b.v
          .addScaledVector(P.subVectors(TO, b.at), 150 * dt)
          .multiplyScalar(Math.exp(-6.5 * dt));
        b.at.addScaledVector(b.v, dt);
        P.subVectors(b.at, TO);
        if (P.length() > 3.5 * size) b.at.copy(TO).add(P.setLength(3.5 * size));
        const thick = Math.max(0.001, out) * size;
        // The stalk bows out on its way up.
        P.copy(FROM)
          .lerp(b.at, 0.5)
          .addScaledVector(FWD, 0.9 * size * out);
        A.copy(FROM);
        for (let q = 0; q < BITS; q += 1) {
          const u = (q + 1) / BITS;
          const v = 1 - u;
          B.set(0, 0, 0)
            .addScaledVector(FROM, v * v)
            .addScaledVector(P, 2 * u * v)
            .addScaledVector(b.at, u * u);
          stalks.bone(i * BITS + q, A, B, 1, thick * (1.25 - 0.45 * u));
          A.copy(B);
        }
        // Each looks where it likes; left alone, they turn round to look at
        // whoever is holding the iPad.
        b.lookIn -= dt;
        if (b.lookIn <= 0) {
          b.lookIn = 0.6 + 1.7 * Math.random();
          b.look =
            idle && Math.random() < 0.65
              ? Math.PI
              : (Math.random() - 0.5) * 2.4;
        }
        if (isDizzy) b.yaw += 13 * dt * side;
        else b.yaw += (b.look - b.yaw) * ease(9, dt);
        const blink = (t * 0.31 + i * 0.03) % 1 < 0.035 ? 0.35 : 1;
        Q.setFromAxisAngle(Y, -d.yaw - b.yaw);
        eyes.put(
          i,
          b.at,
          Q,
          P.set(1, blink, 1).multiplyScalar(thick * (1.05 + 0.12 * side) * pop)
        );
      });
      stalks.done();
      eyes.done();
      isNew = false;
      if (isDizzy && Math.random() < dt * 14)
        specks.add({
          kind: "star",
          x: d.x + c * car.front + (Math.random() - 0.5) * 6,
          y: d.y + 9 * size,
          z: d.z + s * car.front + (Math.random() - 0.5) * 6,
          vy: 3,
          size: 3,
          life: 0.7,
          color: SPARK,
        });
    },
    dispose() {
      stalks.dispose();
      eyes.dispose();
      slime.dispose();
    },
  };
};
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const FWD = new Vector3();
const UPW = new Vector3();
const HOME = new Vector3();
const TO = new Vector3();
const FROM = new Vector3();
const P = new Vector3();
const A = new Vector3();
const B = new Vector3();
const Q = new Quaternion();
const Q2 = new Quaternion();
const BASE = new Quaternion();
const SPARK = new Color(0xffd24a);
const SAND = new Color(0xe8cf9c);
