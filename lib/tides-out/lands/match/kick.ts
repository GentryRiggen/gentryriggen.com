import { STEP } from "../../drive";
import { clamp, dice, smooth, turnTo, TURN } from "../../math";
import type { Level } from "../types";
import { KICK, saidIn } from "./words";
import { fling, here, place, type Kick } from "./world";

/**
 * She is the ball. The keeper has eight arms, and is very pleased with
 * himself; and when at last she is past him, the goal gets up and goes.
 */
export const PITCH = { edge: 104, goal: 62 } as const;
const KEEP_X = 42;
/** He has to celebrate, every time. */
const DANCE_S = 4.6;
/** It runs away for this long. */
const LONELY_S = 6;
/** How far off the ground a goal is on its feet. */
export const LEGS_UP = 6.5;

export const kick: Level = {
  id: "match-1",
  name: "Moving the goalposts",
  line: KICK.line,
  won: KICK.won,
  says: saidIn(KICK),
  wonk: "ball",
  quick: 15,
  world(seed) {
    const roll = dice(seed);
    const a = 1.9 + 2.5 * roll();
    const bits: Kick = {
      goal: { x: PITCH.goal, z: 0, yaw: Math.PI, up: 0, pace: 0 },
      keeper: { x: KEEP_X, z: 0, yaw: Math.PI, mood: 0, t: 0 },
    };
    return place(
      {
        start: { x: -58, z: 0, yaw: 0 },
        flat: 0,
        edge: PITCH.edge,
        flag: { x: PITCH.goal + 3, z: 0 },
        gnome: { x: Math.cos(a) * 92, z: Math.sin(a) * 92 },
      },
      { kick: bits }
    );
  },
  cam({ q, d, tall }) {
    // Over the top of her, and always towards the goal: forwards is that way.
    const a = q.n.look ?? 0;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const far = 40 + 14 * tall;
    return {
      eye: [d.x - c * far, d.y + 25 + 8 * tall, d.z - s * far],
      at: [d.x + c * 26, d.y * 0.6 + 5, d.z + s * 26],
      fov: 50 + 10 * tall,
      quick: 7,
    };
  },
  step(r) {
    const { q, d } = r;
    const { n, flag } = q;
    const w = here(r);
    const { goal, keeper } = w.kick!;
    if (!flag) return;
    const far = Math.hypot(d.x - keeper.x, d.z - keeper.z);
    keeper.t += STEP;
    n.look ??= 0;
    const gap = Math.hypot(goal.x - d.x, goal.z - d.z);
    if (gap > 22) {
      const to = turnTo(n.look, Math.atan2(goal.z - d.z, goal.x - d.x));
      n.look += clamp(to * 2.4, -1.9, 1.9) * STEP;
    }
    if (!n.upT) {
      flag.isOn = false;
      keeper.yaw += turnTo(keeper.yaw, Math.atan2(d.z, d.x - keeper.x)) * 0.12;
      if (keeper.mood === 1) {
        // Side to side, arms up, looking at nothing but his fans.
        keeper.z += (Math.sin(keeper.t * 5) * 17 - keeper.z) * 0.05;
        if (keeper.t > DANCE_S + (n.saves - 1) * 1.5) keeper.mood = 0;
      } else {
        // Side to side while he waits, so that she can see who it is.
        const idle = 13 * Math.sin(q.t * 2.1) * smooth(44, 70, far);
        const to = clamp(d.z * 0.85 + d.vz * 0.12 + idle, -17, 17);
        keeper.z += clamp(to - keeper.z, -34 * STEP, 34 * STEP);
      }
      if (keeper.mood === 0 && far < 15.5 && d.y < 26 && d.x < KEEP_X + 6) {
        keeper.mood = 1;
        keeper.t = 0;
        n.saves = (n.saves ?? 0) + 1;
        fling(d, -30, clamp(d.z * 1.6, -22, 22), 20);
        r.noise("boing", 2);
        r.noise("bonk", 0.8);
        r.puff("star", keeper.x - 7, d.y + 6, d.z, 12);
        r.say(KICK.save);
        w.cheer = 0.8;
      }
      if (d.x > KEEP_X + 3 && Math.abs(d.z) < 26) {
        // Past him. The goal has seen enough.
        n.upT = STEP;
        fling(d, -30, d.z * 0.5, 27);
        keeper.mood = 2;
        keeper.t = 0;
        r.noise("k-creak");
        r.noise("boing", 4);
        r.puff("dust", goal.x, 1, 0, 26);
        r.say(KICK.up);
        w.cheer = 1;
      }
    } else {
      n.upT += STEP;
      const t = n.upT;
      goal.up = LEGS_UP * smooth(0, 0.45, t);
      flag.isOn = t > 1.3;
      if (t > 0.7) {
        // Backwards, so as to keep an eye on her; and it does get puffed.
        // Off it goes; it stops, and has a think; and back it comes.
        const isBack = t > LONELY_S;
        const most = isBack
          ? 30 * smooth(LONELY_S + 0.7, LONELY_S + 1.6, t)
          : 46 - 24 * smooth(1.5, LONELY_S, t);
        if (isBack && q.wonT < 0) r.say(KICK.back);
        goal.pace += (most - goal.pace) * 0.06;
        const away = Math.atan2(goal.z - d.z, goal.x - d.x);
        const out = Math.hypot(goal.x, goal.z);
        const round = Math.atan2(goal.z, goal.x);
        const side = Math.sign(turnTo(round, away)) || 1;
        const want = isBack
          ? away + Math.PI
          : out > 70
            ? round + side * (1.75 + (out - 70) * 0.05)
            : away + 0.6 * Math.sin(t * 2.3);
        n.way =
          (n.way ?? 0) + clamp(turnTo(n.way ?? 0, want) * 5, -4, 4) * STEP;
        goal.x += Math.cos(n.way) * goal.pace * STEP;
        goal.z += Math.sin(n.way) * goal.pace * STEP;
        const k = Math.hypot(goal.x, goal.z);
        if (k > 90) {
          goal.x *= 90 / k;
          goal.z *= 90 / k;
        }
        const look = Math.atan2(d.z - goal.z, d.x - goal.x);
        goal.yaw += clamp(turnTo(goal.yaw, look) * 6, -5, 5) * STEP;
        if (q.wonT < 0 && Math.floor(t * 3) !== Math.floor((t - STEP) * 3)) {
          r.noise("k-boop", 0.4);
          r.puff("dust", goal.x, 0.5, goal.z, 3);
        }
      }
      if (t > 3) r.say(KICK.faint);
    }
    // Any bit of it will do.
    if (flag.isOn && Math.hypot(d.x - goal.x, d.z - goal.z) < 13) r.win();
    if (q.wonT >= 0) goal.pace *= 0.9;
    // In the net, wherever the net has got to.
    flag.x = goal.x - Math.cos(goal.yaw) * 3;
    flag.z = goal.z - Math.sin(goal.yaw) * 3;
    flag.y = goal.up * 0.6;
    flag.yaw = goal.yaw + TURN / 4;
    flag.size = 0.62;
  },
};
