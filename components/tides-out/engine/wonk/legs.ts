import { CapsuleGeometry, Color, Group, Quaternion, Vector3 } from "three";
import { paceOf } from "@/lib/tides-out/drive";
import { clamp, ease, lerp, smooth } from "@/lib/tides-out/math";
import { cadence, squatAt } from "@/lib/tides-out/wonk/legs";
import { ball, limb, Sculpt, type Model, type Tint } from "../models/kit";
import { mould, soft } from "../toys/bits";
import { joint, Parts } from "./limbs";
import type { MakeWonk } from "./types";

/** Two long gangly legs in big trainers, and arms to wave about with. */
const BONE = 4.7;
const ARM = 2.5;
/** How high her underside is held, standing. */
const HIGH = 8.3;
const ANKLE = 1.05;
const SKIN = 0xf2a27c;

const done = (s: Sculpt): Model => ({
  body: s.done({ cell: 0.5, grain: 0.04, shade: [0.72, 0.5, 0.48] }),
});
/** Drawn up from y = 0, `BONE` long. A knobbly knee at the top end. */
const thigh = () => {
  const s = new Sculpt();
  s.within([0, 40, 0], [0, 0, 0], () => {
    s.add(new CapsuleGeometry(0.44, BONE, 5, 10), SKIN, [0, BONE / 2, 0]);
    s.add(ball(10, 8), 0xe98a66, [0.06, BONE, 0], [0.68, 0.62, 0.66]);
  });
  const m = done(s);
  m.body.translate(0, -40, 0);
  return m;
};
/** From the ankle up: a sock with stripes, and a shin. */
const shin = () => {
  const s = new Sculpt();
  const sock: Tint = (c, _x, y) => {
    const up = y + BONE / 2 + 0.44;
    const isStripe = (up > 1.9 && up < 2.25) || (up > 2.5 && up < 2.85);
    c.set(up > 3.15 ? SKIN : isStripe ? 0xe8321f : 0xfffaf0);
  };
  s.within([0, 40, 0], [0, 0, 0], () => {
    s.add(new CapsuleGeometry(0.42, BONE, 5, 10, 32), sock, [0, BONE / 2, 0]);
    s.add(ball(12, 6), 0xfffaf0, [0, 2.75, 0], [0.56, 0.2, 0.56]);
  });
  const m = done(s);
  m.body.translate(0, -40, 0);
  return m;
};
/** Far too big. The ankle is at 0, and the ground at -ANKLE. */
const trainer = () => {
  const s = new Sculpt();
  const [RED, WHITE, LIME, INK] = [0xf2421a, 0xfffaf0, 0xb6ee2c, 0x20303a];
  s.within([0, 40, 0], [0, 0, 0], () => {
    s.add(
      soft(5.1, 0.55, 2, 0.24, (v) => {
        // The toe turns up.
        v.y += 0.5 * smooth(0.9, 2.6, v.x) ** 2;
        v.z *= 1 + 0.16 * smooth(-0.5, 1.6, v.x);
      }),
      LIME,
      [0.85, -0.78, 0]
    );
    s.add(
      mould(ball(16, 12), (v) =>
        v.set(v.x * 2.35, Math.max(v.y, -0.35) * 0.98, v.z * 0.96)
      ),
      (c, x, y) => c.set(x > 1.25 && y < 0.62 ? WHITE : RED),
      [0.75, -0.3, 0]
    );
    s.add(ball(12, 10), RED, [-0.35, 0.15, 0], [0.98, 0.95, 0.86]);
    s.add(ball(12, 6), WHITE, [-0.2, 0.78, 0], [0.74, 0.24, 0.72]);
    for (const [x, y] of [
      [0.75, 0.62],
      [1.25, 0.5],
      [1.72, 0.34],
    ])
      s.add(
        limb(
          [
            [x, y - 0.28, -0.72],
            [x + 0.06, y + 0.08, 0],
            [x, y - 0.28, 0.72],
          ],
          0.11,
          6,
          5
        ),
        WHITE
      );
    // A bow, very neat.
    for (const z of [-1, 1])
      s.add(
        ball(8, 6),
        WHITE,
        [0.62, 1, z * 0.42],
        [0.16, 0.24, 0.42],
        [z * 0.5, 0, 0]
      );
    for (const z of [-1, 1])
      s.add(
        limb(
          [
            [-0.5, -0.35, z * 0.9],
            [0.4, -0.12, z * 1],
            [1.5, 0.28, z * 0.8],
          ],
          0.15,
          6,
          5
        ),
        INK
      );
  });
  const m = done(s);
  m.body.translate(0, -40, 0);
  return m;
};
/** A white mitt, fingers up. */
const glove = () => {
  const s = new Sculpt();
  const WHITE = 0xfffaf0;
  s.within([0, 40, 0], [0, 0, 0], () => {
    s.add(ball(12, 10), WHITE, [0, 0.5, 0], [0.42, 0.66, 0.62]);
    s.add(ball(12, 6), WHITE, [0, -0.1, 0], [0.44, 0.2, 0.44]);
    for (const [z, y, a] of [
      [-0.42, 1.25, -0.25],
      [0, 1.42, 0],
      [0.42, 1.25, 0.25],
    ])
      s.add(new CapsuleGeometry(0.2, 0.55, 4, 8), WHITE, [0, y, z], 1, [
        a,
        0,
        0,
      ]);
    s.add(
      new CapsuleGeometry(0.2, 0.4, 4, 8),
      WHITE,
      [0.3, 0.62, 0.55],
      1,
      [0.95, 0, -0.3]
    );
  });
  const m = done(s);
  m.body.translate(0, -40, 0);
  return m;
};

interface Foot {
  /** Its ankle, in the world. */
  at: Vector3;
  /** Where it left the ground, or stands. */
  was: Vector3;
  isDown: boolean;
  pitch: number;
}

export const legs: MakeWonk = (stock, { car, specks }) => {
  const root = new Group();
  const m = stock.satin;
  const thighs = new Parts(stock.get("wonk-thigh", thigh).body, m, 6);
  const shins = new Parts(stock.get("wonk-shin", shin).body, m, 2);
  const shoes = new Parts(stock.get("wonk-trainer", trainer).body, m, 2);
  const gloves = new Parts(stock.get("wonk-glove", glove).body, m, 2);
  const all = [thighs, shins, shoes, gloves];
  for (const p of all) root.add(p.mesh);
  const feet: Foot[] = [0, 1].map(() => ({
    at: new Vector3(),
    was: new Vector3(),
    isDown: false,
    pitch: 0,
  }));
  const hands = [new Vector3(0, 1, 5), new Vector3(0, 1, -5)];
  let isNew = true;
  /** The body rides on a spring, and is always a little late. */
  let up = 1;
  let upV = 0;
  let lean = 0;
  let hill = 0;
  let born = 0;
  let twirl = 0;

  return {
    root,
    hides: ["wheels"],
    update(d, state, dt, _t, ground, put) {
      const { n } = state;
      const { size } = put;
      const pace = paceOf(d);
      born += dt;
      const phase = (n.phase ?? 0) * Math.PI * 2;
      const run = Math.min(1, pace / 50);
      const isUp = d.isAir || d.ride !== null;
      const squat = squatAt(n.idle ?? 0);
      const land = n.land ?? 9;
      let want = HIGH - car.low;
      if (!isUp)
        want += Math.min(1, pace / 8) * (0.6 + 0.9 * run) * Math.cos(phase * 2);
      want -= 5 * squat;
      if ((n.crouch ?? 0) > 0) want -= 5.2;
      if (land < 0.16 && !isUp) want -= n.big ? 5.6 : 2.6;
      if (d.isAir && n.leapt && d.vy > 0) want += 0.4;
      upV += (260 * (want - up) - 17 * upV) * dt;
      up = clamp(up + upV * dt, 1.4, HIGH + 2.4);
      put.up = up * size;
      // Out they come, one push.
      put.up *=
        smooth(0, 0.3, born) *
        (1 + 0.25 * Math.sin(Math.min(1, born / 0.5) * Math.PI));
      const wantLean = isUp
        ? n.leapt
          ? clamp(d.vy * 0.004, -0.12, 0.25)
          : 0
        : -0.05 - 0.13 * run - 0.35 * squat * 0.4;
      lean += (wantLean - lean) * ease(9, dt);
      if (d.turn === 0)
        put.pitch = lean + (isUp ? 0 : 0.045 * run * Math.sin(phase * 2 + 0.8));
      if (!isUp) {
        // Whatever the hill does, she stays nearly level.
        const c = Math.cos(d.yaw) * 4 * size;
        const q = Math.sin(d.yaw) * 4 * size;
        const rise = ground(d.x + c, d.z + q) - ground(d.x - c, d.z - q);
        hill += (Math.atan2(rise, 8 * size) - hill) * ease(12, dt);
        put.pitch -= 0.8 * hill;
      } else hill = 0;
      if (!isUp) {
        const waddle = Math.min(1, pace / 6);
        put.roll = waddle * lerp(0.16, 0.09, run) * Math.sin(phase);
        put.yaw = waddle * 0.1 * Math.sin(phase + 0.6);
      }
    },
    hold(body, d, state, dt, t, ground) {
      const { n } = state;
      const { size } = car;
      const pace = paceOf(d);
      const c = Math.cos(d.yaw);
      const s = Math.sin(d.yaw);
      FWD.set(1, 0, 0).transformDirection(body.matrixWorld);
      UPW.set(0, 1, 0).transformDirection(body.matrixWorld);
      const phase = n.phase ?? 0;
      const isUp = d.isAir || d.ride !== null;
      const hop = cadence(pace);
      const stride = hop > 0 ? pace / hop : 0;
      const run = Math.min(1, pace / 60);
      const duty = lerp(0.62, 0.37, run);
      const reach = Math.min(4.6 * size, (stride * duty) / 2);
      const vx = pace > 1 ? d.vx / pace : c;
      const vz = pace > 1 ? d.vz / pace : s;
      const floor = isUp ? ground(d.x, d.z) : d.y;

      feet.forEach((f, i) => {
        const side = i ? -1 : 1;
        HIP.set(-0.1, car.low + 0.25, side * 1.35).applyMatrix4(
          body.matrixWorld
        );
        const p = (phase + i * 0.5) % 1;
        let pitch = 0;
        if (isUp) {
          f.isDown = false;
          if (d.isAir && n.leapt && d.turn === 0) {
            const isComing = d.vy < 0 && d.y - floor < 15 * size;
            if (isComing) TO.set(2.2 + side * 0.3, -HIGH + 0.6, side * 0.9);
            // Knees right up to her chin.
            else TO.set(1.9, -1.9, side * 0.9);
            pitch = isComing ? 0.45 : -0.35;
          } else if (d.turn !== 0) {
            TO.set(1.5, -1.7, side * 0.5);
            pitch = -0.5;
          } else {
            // Running on nothing.
            const a = p * Math.PI * 2;
            TO.set(
              3.9 * Math.cos(a),
              -6.6 + 2.9 * Math.max(-0.35, Math.sin(-a)),
              0
            );
            pitch = -0.7 * Math.max(0, Math.sin(-a + 0.8));
          }
          // In her own measure, from the hip.
          TO.add(LOCAL.set(-0.1, car.low + 0.25, side * 1.35)).applyMatrix4(
            body.matrixWorld
          );
          LAG.set(d.vx, d.vy, d.vz).multiplyScalar(dt);
          if (isNew) f.at.copy(TO);
          else
            f.at
              .add(d.ride ? LAG : LAG.setY(d.vy * dt))
              .lerp(TO, ease(d.ride ? 60 : 15, dt));
          f.was.copy(f.at);
        } else if (pace < 2.5) {
          // Standing: a step to get under her, if she has moved on.
          TO.set(
            d.x + (c * 0.4 - s * side * 1.9) * size,
            0,
            d.z + (s * 0.4 + c * side * 1.9) * size
          );
          TO.y = ground(TO.x, TO.z) + ANKLE * size;
          f.at.lerp(TO, ease(12, dt));
          f.was.copy(f.at);
          f.isDown = true;
          // One of them can't keep still.
          const idle = n.idle ?? 0;
          pitch =
            i === 0 && idle > 0.7 && idle < 2.1
              ? 0.35 * Math.max(0, Math.sin(t * 13))
              : 0;
        } else {
          const cx = HIP.x;
          const cz = HIP.z;
          if (p < duty) {
            if (!f.isDown) {
              f.isDown = true;
              f.was.set(
                cx + vx * reach * (1 - (2 * p) / duty),
                0,
                cz + vz * reach * (1 - (2 * p) / duty)
              );
              f.was.y = ground(f.was.x, f.was.z) + ANKLE * size;
              if (pace > 26)
                specks.add({
                  kind: "dust",
                  x: f.was.x,
                  y: f.was.y - 0.6,
                  z: f.was.z,
                  vy: 3,
                  size: 3.2 * size,
                  life: 0.55,
                  grow: 1.2,
                  color: SANDY,
                });
            }
            f.at.copy(f.was);
            // Heel, sole, toe.
            const q = p / duty;
            pitch = 0.32 * (1 - smooth(0, 0.25, q)) - 0.75 * smooth(0.65, 1, q);
            f.at.y += 1.1 * size * smooth(0.65, 1, q);
          } else {
            if (f.isDown) {
              f.isDown = false;
              f.was.copy(f.at);
            }
            const q = (p - duty) / (1 - duty);
            const left = ((1 - q) * (1 - duty)) / Math.max(0.5, hop);
            TO.set(
              cx + d.vx * left + vx * reach,
              0,
              cz + d.vz * left + vz * reach
            );
            TO.y = ground(TO.x, TO.z) + ANKLE * size;
            const k = smooth(0, 1, q);
            f.at.lerpVectors(f.was, TO, k);
            // Kicked right up behind, then a high knee.
            f.at.y += size * (1.4 + 3.4 * run) * Math.sin(Math.PI * q ** 0.8);
            pitch = lerp(-1.35, 0.32, smooth(0.1, 0.95, q)) * (0.5 + 0.5 * run);
          }
        }
        f.pitch += (pitch - f.pitch) * ease(28, dt);
        // Never further than a leg can go, near enough.
        TO.subVectors(f.at, HIP);
        const most = BONE * 2.12 * size;
        if (TO.length() > most) f.at.copy(HIP).add(TO.setLength(most));
        POLE.copy(FWD).multiplyScalar(1).addScaledVector(UPW, 0.35);
        SIDE.set(0, 0, 1).transformDirection(body.matrixWorld);
        POLE.addScaledVector(SIDE, side * (0.18 + 0.9 * squatAt(n.idle ?? 0)));
        joint(KNEE, HIP, f.at, BONE * size, POLE);
        thighs.bone(i, HIP, KNEE, BONE, size);
        shins.bone(i, f.at, KNEE, BONE, size);
        Q.copy(body.quaternion);
        if (!isUp) Q.setFromAxisAngle(Y, -d.yaw - side * 0.16);
        Q.multiply(Q2.setFromAxisAngle(Z, f.pitch));
        shoes.put(i, f.at, Q, size);
      });

      // ---- The arms: pumping, wheeling, or up in the air for the judges.
      const land = n.land ?? 9;
      const isTada = n.big && land < 1.1 && !isUp;
      twirl += dt * 11;
      const squat = squatAt(n.idle ?? 0);
      hands.forEach((h, i) => {
        const side = i ? -1 : 1;
        const out = car.wide * 0.86;
        const y = Math.min(car.low + 2.6, car.tall * 0.62);
        const swing = Math.sin((phase + (i ? 0 : 0.5)) * Math.PI * 2);
        if (isTada) TO.set(0.4, 3.9, side * 3);
        else if (d.isAir && n.leapt && d.vy > 8)
          // One fist first.
          TO.set(i ? 3 : -2.6, i ? 3.4 : -2, side * (i ? 0.2 : 1.6));
        else if (isUp)
          TO.set(
            3 * Math.cos(twirl + i * 2.4),
            1.4 + 3 * Math.sin(twirl + i * 2.4),
            side * 2.6
          );
        else if (pace < 2.5)
          TO.set(
            0.3 + 3.8 * squat,
            -2.9 + 3 * squat + 0.15 * Math.sin(t * 2.4),
            side * (1.5 - 0.7 * squat)
          );
        else
          TO.set(
            0.9 + 2.7 * swing,
            -0.9 + 1.5 * swing,
            side * (1.7 - 0.5 * swing)
          );
        h.lerp(TO, ease(16, dt));
        HIP.set(0.3, y, side * out).applyMatrix4(body.matrixWorld);
        TO.copy(h)
          .add(LOCAL.set(0.3, y, side * out))
          .applyMatrix4(body.matrixWorld);
        SIDE.set(0, 0, side).transformDirection(body.matrixWorld);
        POLE.copy(FWD)
          .multiplyScalar(-1)
          .addScaledVector(UPW, -0.8)
          .addScaledVector(SIDE, 0.6);
        joint(KNEE, HIP, TO, ARM * size, POLE);
        thighs.bone(2 + i, HIP, KNEE, BONE, 0.72 * size);
        thighs.bone(4 + i, TO, KNEE, BONE, 0.66 * size);
        // The mitt goes on from the arm.
        POLE.subVectors(TO, KNEE).normalize();
        Q.setFromUnitVectors(Y, POLE);
        gloves.put(i, TO, Q, size * (isTada ? 1.3 : 1.08));
      });
      for (const p of all) p.done();
      isNew = false;
    },
    dispose() {
      for (const p of all) p.dispose();
    },
  };
};
const FWD = new Vector3();
const UPW = new Vector3();
const SIDE = new Vector3();
const HIP = new Vector3();
const KNEE = new Vector3();
const POLE = new Vector3();
const TO = new Vector3();
const LOCAL = new Vector3();
const LAG = new Vector3();
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const Q = new Quaternion();
const Q2 = new Quaternion();
const SANDY = new Color(0xe8cf9c);
