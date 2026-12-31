import { CapsuleGeometry, Color, Group, Quaternion, Vector3 } from "three";
import { paceOf } from "@/lib/tides-out/drive";
import { clamp, ease, lerp, smooth, TURN } from "@/lib/tides-out/math";
import { FLAT_S, GNOMES, TOSS_V, WIND_S } from "@/lib/tides-out/wonk/gnomes";
import { ball, lathe, limb, Sculpt, type Tint } from "../models/kit";
import { mould, soft } from "../toys/bits";
import { Parts } from "./limbs";
import type { MakeWonk } from "./types";

/** Six gnomes with their arms up, and far too many boots. */
const LIFT = 40;
/** From the sand to the palms of their hands. */
const REACH = 4.7;
const HIP = 1.05;
const SKIN = 0xe9a27a;

const gnome = (shirt: number, beard: number, hat: number) => () => {
  const s = new Sculpt();
  s.within([0, LIFT, 0], [0, 0, 0], () => {
    const dress: Tint = (c, _x, y) =>
      c.set(y > 0.62 && y < 0.86 ? 0x2b1a10 : shirt);
    s.add(
      lathe(
        [
          [0, -0.1],
          [0.8, -0.05],
          [0.98, 0.55],
          [0.96, 0.9],
          [0.78, 1.45],
          [0.45, 1.8],
        ],
        14,
        0.9
      ),
      dress
    );
    s.add(soft(0.2, 0.36, 0.42, 0.06), 0xffc93a, [0.94, 0.74, 0]);
    s.add(ball(12, 10), SKIN, [0.06, 2.12, 0], [0.7, 0.68, 0.7]);
    s.add(
      mould(ball(12, 10), (v) => {
        const down = Math.max(0, -v.y);
        v.set(
          v.x * (0.52 - 0.2 * down),
          v.y * (0.4 + 0.75 * down),
          v.z * (0.74 - 0.5 * down * down)
        );
      }),
      beard,
      [0.5, 1.78, 0]
    );
    s.add(ball(10, 8), 0xf27a5c, [0.84, 2.1, 0], [0.26, 0.23, 0.26]);
    for (const z of [-1, 1]) {
      s.add(ball(8, 6), 0xffffff, [0.62, 2.34, z * 0.25], [0.14, 0.2, 0.18]);
      s.add(ball(6, 5), 0x15131c, [0.75, 2.36, z * 0.23], [0.06, 0.1, 0.09]);
      // Straight up, and holding.
      s.add(
        limb(
          [
            [0, 1.45, z * 0.6],
            [0.04, 1.75, z * 1.08],
            [0, 2.6, z * 1.12],
            [0, REACH - HIP - 0.25, z * 0.86],
          ],
          [0.3, 0.2],
          12,
          8
        ),
        shirt
      );
      s.add(
        ball(9, 7),
        SKIN,
        [0, REACH - HIP - 0.12, z * 0.84],
        [0.36, 0.24, 0.34]
      );
    }
    // No room for a tall hat under there: it has gone out behind.
    s.add(
      mould(
        lathe(
          [
            [0.66, 2.42],
            [0.9, 2.4],
            [0.9, 2.58],
            [0.68, 2.76],
            [0.5, 3.3],
            [0.26, 4],
            [0, 4.6],
          ],
          14,
          0.9
        ),
        (v) => {
          const k = smooth(2.6, 4.6, v.y);
          v.x -= 1.9 * k;
          v.y -= 1.75 * k;
        }
      ),
      hat
    );
    s.add(ball(8, 6), 0xfffaf0, [-1.95, 2.8, 0], 0.26);
  });
  const body = s.done({ cell: 0.4, grain: 0.05, shade: [0.6, 0.5, 0.5] });
  body.translate(0, -LIFT, 0);
  return { body };
};
/** Down from the hip. */
const boot = () => {
  const s = new Sculpt();
  s.within([0, LIFT, 0], [0, 0, 0], () => {
    s.add(new CapsuleGeometry(0.24, 0.5, 4, 8), 0x3c4a8a, [0, -0.36, 0]);
    s.add(
      mould(ball(12, 8), (v) =>
        v.set(v.x * 0.56, Math.max(v.y, -0.5) * 0.36, v.z * 0.36)
      ),
      0x5b3319,
      [0.2, -0.84, 0]
    );
    s.add(ball(9, 6), 0x7a4a26, [0, -0.62, 0], [0.32, 0.13, 0.32]);
  });
  const body = s.done({ cell: 0.3, grain: 0.05 });
  body.translate(0, -LIFT, 0);
  return { body };
};
const KINDS = [
  gnome(0x2c66c0, 0xf8f4e8, 0xd2261c),
  gnome(0x3c9a4a, 0xe07a2c, 0xf0a818),
  gnome(0xe85a9a, 0x6a4028, 0x2ab0c0),
];
/** This one has hold of the car, and that's all. His legs don't reach. */
const LAZY = 4;
const SIZES = [1.04, 0.98, 1.08, 1, 0.7, 1.02];
const FEET = 4;

interface Fellow {
  at: Vector3;
  v: Vector3;
  /** 0 with his boots on the sand, 1 hanging on. */
  hang: number;
  swing: number;
  tall: number;
  tallV: number;
  dx: number;
  dz: number;
  dashIn: number;
}

export const gnomes: MakeWonk = (stock, { car, specks }) => {
  const root = new Group();
  const m = stock.satin;
  const bodies = KINDS.map(
    (make, i) => new Parts(stock.get(`wonk-gnome-${i}`, make).body, m, 2)
  );
  const boots = new Parts(stock.get("wonk-boot", boot).body, m, GNOMES * FEET);
  const all = [...bodies, boots];
  for (const p of all) root.add(p.mesh);
  const crew: Fellow[] = Array.from({ length: GNOMES }, () => ({
    at: new Vector3(),
    v: new Vector3(),
    hang: 0,
    swing: 0,
    tall: 1,
    tallV: 0,
    dx: 0,
    dz: 0,
    dashIn: 0,
  }));
  let isNew = true;
  let up = 0;
  let upV = 0;
  let turn = 0;
  let born = 0;
  let hill = 0;

  return {
    root,
    hides: ["wheels"],
    update(d, state, dt, t, ground, put) {
      const { n } = state;
      const { size } = put;
      born += dt;
      const run = Math.min(1, paceOf(d) / 55);
      const phase = (n.phase ?? 0) * TURN;
      let want = REACH - car.low + 0.1;
      const isUp = d.isAir || d.ride !== null;
      if (!isUp) {
        want += 0.32 * run * Math.sin(phase * 0.5);
        if ((n.wind ?? 0) > 0) want -= 2.3;
        if ((n.caught ?? 9) < 0.2) want -= 2.6;
        // It gets no lighter.
        const tired = smooth(0.8, 5, n.idle ?? 0);
        want -= 1.1 * tired;
        want += 0.09 * tired * Math.sin(t * 41);
      }
      upV += (300 * (want - up) - 18 * upV) * dt;
      up = clamp(up + upV * dt, 0.6, REACH + 1);
      put.up = up * size * smooth(0, 0.25, born);
      if (n.tossed && d.isAir) {
        // Twice over and once round, and the right way up to be caught.
        const u = clamp((TOSS_V - d.vy) / (2 * TOSS_V), 0, 1);
        turn += (smooth(0, 1, u) - turn) * ease(20, dt);
        put.pitch = turn * TURN * 2;
        put.yaw = turn * TURN;
        put.below = clamp(d.y - ground(d.x, d.z), 0, 46);
      } else {
        turn = 0;
        if (!isUp) {
          const c = Math.cos(d.yaw) * 4 * size;
          const q = Math.sin(d.yaw) * 4 * size;
          const rise = ground(d.x + c, d.z + q) - ground(d.x - c, d.z - q);
          hill += (Math.atan2(rise, 8 * size) - hill) * ease(12, dt);
          // Nobody is keeping quite the same time.
          put.pitch = -0.6 * hill + 0.05 * Math.sin(phase * 0.5 + 1);
          put.roll =
            (0.05 + 0.05 * run) * Math.sin(phase * 0.31) +
            0.1 * smooth(2, 5, n.idle ?? 0) * Math.sin(t * 1.3);
        }
      }
    },
    hold(body, d, state, dt, t, ground) {
      const { n } = state;
      const { size } = car;
      const pace = paceOf(d);
      const run = Math.min(1, pace / 55);
      const c = Math.cos(d.yaw);
      const s = Math.sin(d.yaw);
      const isToss = !!n.tossed && d.isAir;
      const isUp = (d.isAir && !isToss) || d.ride !== null;
      const floor = ground(d.x, d.z);
      const high = d.y - floor;
      FWD.set(1, 0, 0).transformDirection(body.matrixWorld);
      UPW.set(0, 1, 0).transformDirection(body.matrixWorld);
      const pop = Math.min(1, born / 0.3);
      crew.forEach((g, i) => {
        const side = i % 2 ? -1 : 1;
        const row = Math.floor(i / 2) - 1;
        const own = SIZES[i] * size;
        const x = -row * Math.min(4.4, car.front * 0.66);
        const z = side * Math.max(2.3, car.wide * 0.74);
        const isFlat = (n.flatT ?? 0) > FLAT_S * 0.35 && n.flat === i;
        const isLate = (n.flatT ?? 0) > 0 && n.flat === i;
        const isLazy = i === LAZY && !isToss;
        const wantHang = isUp || isLazy ? 1 : 0;
        g.hang += (wantHang - g.hang) * ease(isUp ? 18 : 9, dt);

        // ---- With his boots on the ground
        g.dashIn -= dt;
        if (g.dashIn <= 0) {
          // Up it goes: this way! No, that way!
          g.dashIn = 0.14 + 0.3 * Math.random();
          const wild = isToss ? 4.6 * smooth(9, 26, high) : 0;
          g.dx = (Math.random() - 0.5) * 2 * wild;
          g.dz = (Math.random() - 0.5) * 2 * wild;
        }
        TO.set(
          d.x + (c * (x + g.dx) - s * (z + g.dz)) * size,
          0,
          d.z + (s * (x + g.dx) + c * (z + g.dz)) * size
        );
        TO.y = ground(TO.x, TO.z);
        if (isNew) g.at.copy(TO);
        if (!isFlat) {
          g.at.x += d.vx * dt * (isLate ? 0.7 : 1);
          g.at.z += d.vz * dt * (isLate ? 0.7 : 1);
          const k = ease(isToss ? 9 : isLate ? 8 : 24, dt);
          g.at.x += (TO.x - g.at.x) * k;
          g.at.z += (TO.z - g.at.z) * k;
          g.at.y = ground(g.at.x, g.at.z);
        }
        const beat = ((n.phase ?? 0) + i * 0.37) * TURN;
        const hop = isFlat ? 0 : 0.26 * run * Math.abs(Math.sin(beat));
        let tall = isFlat ? 0.13 : 1;
        if (!isFlat && !isToss && !isUp) {
          if ((n.wind ?? 0) > 0) tall = 1 - 0.42 * smooth(WIND_S, 0, n.wind);
          else if ((n.caught ?? 9) < 0.2) tall = 0.52;
          else tall = 1 - 0.2 * smooth(0.8, 5, n.idle ?? 0);
        }
        g.tallV += (340 * (tall - g.tall) - (isFlat ? 40 : 15) * g.tallV) * dt;
        g.tall = clamp(g.tall + g.tallV * dt, 0.12, 1.5);
        Q.setFromAxisAngle(
          Y,
          -d.yaw + (isToss ? 0.8 * Math.sin(t * 6 + i * 2) : 0)
        );
        // Leaning into it; or right back, to see where it has got to.
        Q.multiply(Q2.setFromAxisAngle(Z, isToss ? 0.3 : -0.2 * run));

        // ---- Holding on
        LOCAL.set(x, car.low - 0.1, z).applyMatrix4(body.matrixWorld);
        const wantSwing = isUp
          ? clamp(-0.5 * run - d.vy * 0.012, -1.1, 0.9)
          : -0.7 * run + 0.25 * Math.sin(t * 5);
        g.swing += (wantSwing - g.swing) * ease(5, dt);
        Q3.setFromAxisAngle(Y, -d.yaw);
        if (d.ride) Q3.copy(body.quaternion);
        Q3.multiply(
          Q2.setFromAxisAngle(Z, g.swing + 0.14 * Math.sin(t * 13 + i * 2.1))
        );
        Q.slerp(Q3, g.hang);
        P.set(0, -(REACH - HIP) * own, 0)
          .applyQuaternion(Q3)
          .add(LOCAL);
        BASE.copy(g.at);
        BASE.y += (HIP * g.tall + hop) * own;
        BASE.lerp(P, g.hang);
        const wide = 1 / Math.sqrt(Math.max(0.25, g.tall));
        S.set(wide, lerp(g.tall, 1, g.hang), wide).multiplyScalar(own * pop);
        bodies[i % 3].put(Math.floor(i / 3), BASE, Q, S);

        // ---- Boots: two, or so many that nobody could count them
        const isFast = run > 0.45 || isUp || isToss || i === LAZY;
        for (let f = 0; f < FEET; f += 1) {
          const id = i * FEET + f;
          if ((f > 1 && !isFast) || isFlat) {
            boots.hide(id);
            continue;
          }
          const a =
            beat * (isFast ? 1.4 : 1) + (f * TURN) / (isFast ? FEET : 2);
          const z2 = (f % 2 ? -0.42 : 0.42) * own;
          const wild = Math.max(run, isUp || isToss || i === LAZY ? 0.8 : 0);
          const kick =
            pace < 2 && !isUp && !isToss && i !== LAZY ? 0 : 0.35 + 0.95 * wild;
          P.set(
            0.16 * kick * Math.cos(a) * own,
            0.3 * kick * Math.max(0, Math.sin(-a)) * own,
            z2
          )
            .applyQuaternion(Q)
            .add(BASE);
          Q2.setFromAxisAngle(Z, kick * Math.cos(a));
          Q3.copy(Q).multiply(Q2);
          boots.put(id, P, Q3, own * pop * (0.6 + 0.4 * Math.min(1, g.tall)));
        }
        // Hard work.
        if (!isFlat && Math.random() < dt * (n.idle > 1 ? 1.6 : 0.5))
          specks.add({
            kind: "drop",
            x: BASE.x,
            y: BASE.y + 2.4 * own,
            z: BASE.z,
            vx: d.vx * 0.6 + (Math.random() - 0.5) * 12,
            vy: 10,
            vz: d.vz * 0.6 + (Math.random() - 0.5) * 12,
            size: 0.9 * size,
            life: 0.6,
            fall: 34,
            color: SWEAT,
          });
        if (run > 0.4 && !d.isAir && Math.random() < dt * 5)
          specks.add({
            kind: "dust",
            x: g.at.x,
            y: g.at.y + 0.5,
            z: g.at.z,
            vy: 3,
            size: 2 * size,
            life: 0.5,
            grow: 1.2,
            color: SAND,
          });
      });
      for (const p of all) p.done();
      isNew = false;
    },
    dispose() {
      for (const p of all) p.dispose();
    },
  };
};
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const FWD = new Vector3();
const UPW = new Vector3();
const TO = new Vector3();
const LOCAL = new Vector3();
const BASE = new Vector3();
const P = new Vector3();
const S = new Vector3();
const Q = new Quaternion();
const Q2 = new Quaternion();
const Q3 = new Quaternion();
const SWEAT = new Color(0xbfeaff);
const SAND = new Color(0xe8cf9c);
