import { STEP } from "../drive";
import { clamp, dice, fbm, smooth, TURN } from "../math";
import { makePlace } from "./place";
import { about, standing, times, turned, type Quat, type V3 } from "./spin";
import type { LandRun, Level, Put } from "./types";

/**
 * Six jokes on the Moon. Each breaks another rule of what a driving game is:
 * the road ends, the flag runs, the road is food, do not honk, first is last,
 * and it was on your head all along.
 */
/** The flag is behind her from the start; the way to it is off the end. */
const step1: Level = {
  id: "moon-1",
  name: "One small step",
  line: "The flag is just past the end of the road. Off you go!",
  won: [
    "It was right behind you the whole time!",
    "One small step for car. One giant splat for gnome kind.",
  ],
  oops: ["Not that side! The end. Go off the end!"],
  says: ["Wheee! You fell all the way round the Moon!"],
  wonk: "legs",
  weight: 0.7,
  quick: 12,
  world(seed) {
    const roll = dice(seed);
    const side = roll() < 0.5 ? -1 : 1;
    const end = 178;
    const gnome = 26 + 32 * roll();
    return makePlace({
      start: { x: 0, z: 0, yaw: 0 },
      floor: -26,
      decks: [
        { x: -26, z: 0, long: 74, wide: 34, y: 0 },
        { x: 40, z: 0, long: 66, wide: 22, y: 0 },
        { x: 92, z: side * 4, long: 42, wide: 22, y: 2.5, rise: 5 },
        { x: 148, z: side * 8, long: 60, wide: 24, y: 0 },
        { x: gnome, z: side * -17, long: 15, wide: 16, y: -0.6 },
      ],
      things: [
        { id: "endsign", x: end - 7, z: side * 8 - 9, yaw: Math.PI, r: 1 },
        { id: "endsign", x: end - 7, z: side * 8 + 9, yaw: Math.PI, r: 1 },
        ...[-1, 0, 1, 2].map((i) => ({
          id: "mooner",
          x: 60 + i * 26,
          z: (i % 2 ? 1 : -1) * 9 + (i > 0 ? side * 6 : 0),
          yaw: 0,
          size: 1.2,
        })),
      ],
      flag: { x: -44, z: 0 },
      gnome: { x: gnome, z: side * -19 },
    });
  },
  fell(r) {
    // Off the end, and round: out of the sky, over where she began.
    if (r.d.x < 150) return false;
    r.q.n.round = 1;
    r.say("Wheee! You fell all the way round the Moon!");
    r.noise("whoosh");
    r.put(-60, 76, 0, 0);
    r.d.vy = -16;
    return true;
  },
  step({ q, d }) {
    // Straight down on top of it.
    if (!q.n.round || q.wonT >= 0 || !q.flag) return;
    d.vx = (q.flag.x - 3 - d.x) * 1.6;
    d.vz = (q.flag.z - d.z) * 1.6;
  },
};

/** The flag flies off in an arc, and stands where it lands. */
function throwFlag(r: LandRun, x: number, z: number, high: number): void {
  const { flag, n } = r.q;
  if (!flag || n.flyT) return;
  Object.assign(n, { flyT: STEP, fx: flag.x, fy: flag.y, fz: flag.z });
  Object.assign(n, { tx: x, tz: z, high });
}
const FLY_S = 1.1;
/** True once it is standing. */
function flying(r: LandRun): boolean {
  const { flag, n } = r.q;
  if (!flag || !n.flyT) return false;
  if (n.flyT >= FLY_S) return true;
  n.flyT += STEP;
  const u = Math.min(1, n.flyT / FLY_S);
  const to = r.world.ground(n.tx, n.tz);
  flag.x = n.fx + (n.tx - n.fx) * u;
  flag.z = n.fz + (n.tz - n.fz) * u;
  flag.y = n.fy + (to - n.fy) * u + n.high * 4 * u * (1 - u);
  flag.yaw = 0.9;
  flag.q = u < 1 ? about(0, 0, 1, -TURN * 2 * u) : undefined;
  if (u < 1) return false;
  flag.isOn = true;
  r.noise("boing", 1);
  r.puff("dust", flag.x, flag.y, flag.z, 14);
  return true;
}
/** Somewhere ahead of her, on the ground, and not off the edge. */
function ahead(r: LandRun, far: number, edge: number): [number, number] {
  let x = r.d.x + Math.cos(r.d.yaw) * far;
  let z = r.d.z + Math.sin(r.d.yaw) * far;
  const out = Math.hypot(x, z);
  if (out > edge) {
    x *= edge / out;
    z *= edge / out;
    // Pushed back on top of her: the other side, then.
    if (Math.hypot(x - r.d.x, z - r.d.z) < far * 0.6) {
      x = r.d.x * (1 - far / Math.max(far, out));
      z = r.d.z * (1 - far / Math.max(far, out));
    }
  }
  return [x, z];
}

/**
 * A moon so small that the flag, running away from her with its eyes behind
 * it, comes all the way round. Turn about, and it runs into her.
 */
export const PLANET_R = 58;
const UNDER = { x: 0, y: -PLANET_R, z: 0 };
/** The planet rolls the other way: she stays on top of it. */
function rollUnder(q: Quat, dx: number, dz: number): Quat {
  const far = Math.hypot(dx, dz);
  return far < 1e-6 ? q : times(about(-dz, 0, dx, far / PLANET_R), q);
}
const LOOK_BACK = "It is looking behind it. It never looks where it is going!";
const PUFFED = "The flag has a stitch. It needs a little sit down.";
const bend: Level = {
  id: "moon-2",
  name: "Round the bend",
  line: "Catch that flag! It does not want to be caught.",
  won: [
    "The flag ran right round the Moon and bumped into you!",
    "Caught! It was running away from you, straight at you.",
  ],
  says: [LOOK_BACK, PUFFED],
  wonk: null,
  weight: 0.6,
  quick: 14,
  world(seed) {
    const roll = dice(seed);
    const on = (id: string, size: number): Put => ({
      id,
      x: 0,
      y: 0,
      z: 0,
      size,
      yaw: roll() * TURN,
      // Where on the ball: how far round, and how far down.
      n: roll() * TURN,
      v: 0.5 + 2.4 * roll(),
    });
    return makePlace({
      start: { x: 0, z: 0, yaw: 0 },
      half: 4000,
      flat: 0,
      movers: [
        // Drawn by the look itself, wherever this one says.
        { ...{ id: "rock", isHidden: true, size: PLANET_R }, ...UNDER },
        ...[1.3, 1.2, 1.4, 1.2, 1.3, 1.5].map((k) => on("mooner", k)),
        ...[1, 0.7, 1.3, 0.8].map((k) => on("rock", k)),
      ],
      flag: { x: 24, z: 0 },
      gnome: { x: 30, y: -8, z: 26 },
    });
  },
  step(r) {
    const { q, world, d } = r;
    const { n, flag, gnome } = q;
    const [ball, ...others] = world.movers;
    if (!flag) return;
    if (!n.isOn) {
      const roll = dice((others[2].n ?? 0) / TURN);
      Object.assign(n, { isOn: 1, bare: 1, x: d.x, z: d.z, back: 0 });
      Object.assign(n, { tired: 0 });
      Object.assign(n, { fx: Math.sin(0.55), fy: Math.cos(0.55), fz: 0 });
      Object.assign(n, { hx: Math.cos(0.55), hy: -Math.sin(0.55), hz: 0 });
      // The gnome is off to one side, a good way round.
      const a = (others[0].n ?? 0) + roll();
      const far = 1.1 + 0.7 * ((others[1].v ?? 1) / 2.9);
      n.gx = Math.cos(a) * Math.sin(far);
      n.gy = Math.cos(far);
      n.gz = Math.sin(a) * Math.sin(far);
      ball.q = [0, 0, 0, 1];
    }
    const [dx, dz] = [d.x - n.x, d.z - n.z];
    n.x = d.x;
    n.z = d.z;
    const under = rollUnder([0, 0, 0, 1], dx, dz);
    ball.q = rollUnder(ball.q as Quat, dx, dz);
    ball.x = d.x;
    ball.z = d.z;
    const at = (v: V3, up = 0): V3 => ({
      x: d.x + v.x * (PLANET_R + up),
      y: -PLANET_R + v.y * (PLANET_R + up),
      z: d.z + v.z * (PLANET_R + up),
    });
    for (const o of others) {
      const [a, far] = [o.n ?? 0, o.v ?? 0];
      const up = turned(ball.q as Quat, {
        x: Math.cos(a) * Math.sin(far),
        y: Math.cos(far),
        z: Math.sin(a) * Math.sin(far),
      });
      Object.assign(o, at(up, o.id === "mooner" ? hop(q.t, a) : -0.4));
      // The gnomes keep looking at her; a rock does not care.
      o.q = standing(
        up,
        o.id === "mooner"
          ? { x: 0, y: 1, z: 0 }
          : turned(ball.q as Quat, { x: 0.6, y: 0.1, z: 0.79 })
      );
    }
    if (gnome) {
      const g = turned(ball.q as Quat, { x: n.gx, y: n.gy, z: n.gz });
      Object.assign(gnome, at(g));
    }

    // The flag: its place, and the way it is running.
    let f = turned(under, { x: n.fx, y: n.fy, z: n.fz });
    let h = turned(under, { x: n.hx, y: n.hy, z: n.hz });
    const pace = Math.hypot(d.vx, d.vz);
    const flat = Math.hypot(f.x, f.z) || 1;
    const facing = (Math.cos(d.yaw) * f.x + Math.sin(d.yaw) * f.z) / flat;
    if (n.back === 0) {
      n.turnT = facing < -0.35 ? (n.turnT ?? 0) + STEP : 0;
      if (n.turnT > 0.35) {
        n.back = 1;
        n.wasY = 2;
        r.say(LOOK_BACK);
      }
    }
    let run: number;
    if (n.back) {
      // Eyes behind it: on round, and straight into her.
      run = 46;
      // Under the bottom, and coming up the other side.
      const isPast = n.past === 1 || (f.y > n.wasY && f.y < 0.2);
      n.wasY = f.y;
      if (isPast) {
        n.past = 1;
        // Steered at her: up, and whichever way that is.
        h = { x: 0, y: 1, z: 0 };
      }
    } else {
      const near = Math.acos(clamp(f.y, -1, 1));
      if (q.hasMoved) n.tired += STEP;
      const isTired = n.tired > 26;
      if (isTired) r.say(PUFFED);
      run = isTired
        ? 0
        : near < 0.62
          ? Math.max(12, pace * 1.12)
          : near > 0.9
            ? pace * 0.5
            : pace * 0.96;
      if (!q.hasMoved) run = 0;
      // Away from her, whatever side she comes from.
      h = { x: f.x, y: f.y - 1, z: f.z };
    }
    const one = Math.hypot(f.x, f.y, f.z) || 1;
    f = { x: f.x / one, y: f.y / one, z: f.z / one };
    const k = h.x * f.x + h.y * f.y + h.z * f.z;
    h = { x: h.x - f.x * k, y: h.y - f.y * k, z: h.z - f.z * k };
    const long = Math.hypot(h.x, h.y, h.z);
    if (long > 0.001) {
      h = { x: h.x / long, y: h.y / long, z: h.z / long };
      const u = (run * STEP) / PLANET_R;
      const c = Math.cos(u);
      const s = Math.sin(u);
      const g = { x: f.x * c + h.x * s, y: f.y * c + h.y * s, z: 0 };
      g.z = f.z * c + h.z * s;
      h = {
        x: h.x * c - f.x * s,
        y: h.y * c - f.y * s,
        z: h.z * c - f.z * s,
      };
      f = g;
    }
    Object.assign(n, { fx: f.x, fy: f.y, fz: f.z, hx: h.x, hy: h.y, hz: h.z });
    // On its toes; or flat out on the ground, puffing.
    const isUp = n.tired <= 26 || n.back === 1;
    Object.assign(flag, at(f, isUp && run > 1 ? hop(q.t * 1.6, 1) : 0));
    // Its cloth streams out behind it as it runs.
    // Behind it, and across, or it would be seen edge on.
    const lean = standing(f, {
      x: -0.5 * h.x + h.y * f.z - h.z * f.y,
      y: -0.5 * h.y + h.z * f.x - h.x * f.z,
      z: -0.5 * h.z + h.x * f.y - h.y * f.x,
    });
    flag.q = times(
      lean,
      about(0, 0, 1, isUp ? 0.16 * Math.sin(q.t * 13) + 0.12 : 1.1)
    );
  },
  bot({ q, d }) {
    // Turn round, once it has seen her coming.
    const { flag } = q;
    if (!flag) return d;
    const isBack = q.t > 1.5;
    return isBack && q.n.back !== 1
      ? { x: d.x - 40, z: d.z + 4 }
      : { x: d.x + Math.cos(d.yaw) * 30, z: d.z + Math.sin(d.yaw) * 30 };
  },
};
const hop = (t: number, k: number) => 1.6 * Math.abs(Math.sin(t * 5 + k * 9));

/** The road is walled up with cheese. The way through is to eat it. */
const FAT = "You are getting rather round. Never mind. More cheese!";
const cheesy: Level = {
  id: "moon-3",
  name: "Cheesy does it",
  line: "Somebody has blocked the road with cheese. Are you hungry?",
  won: [
    "You ate the flag. We needed that flag!",
    "Burp! That was the last cheese. And the only flag.",
  ],
  says: [FAT],
  wonk: null,
  quick: 15,
  world(seed) {
    const roll = dice(seed);
    const movers: Put[] = [];
    const rows = [34, 60, 84, 106, 127, 147, 166, 184, 201, 217, 232];
    rows.forEach((x, i) => {
      const n = i % 2 ? 4 : 3;
      for (let k = 0; k < n; k += 1)
        for (let up = 0; up < (i % 3 === 2 ? 2 : 1); up += 1)
          movers.push({
            id: roll() < 0.5 ? "cheeseblock" : "cheesewedge",
            x: x + (roll() - 0.5) * 3,
            z: (k - (n - 1) / 2) * 8.6,
            y: up * 6.6,
            yaw: (roll() - 0.5) * 0.7 + (roll() < 0.5 ? 0 : Math.PI),
          });
    });
    // And a whole one, on its edge, across the lot.
    movers.push({
      id: "cheeseround",
      x: 262,
      z: 0,
      y: 13,
      pitch: Math.PI / 2,
      size: 1.4,
      n: 1,
    });
    const side = roll() < 0.5 ? -1 : 1;
    const at = 40 + 170 * roll();
    return makePlace({
      start: { x: 0, z: 0, yaw: 0 },
      floor: -26,
      decks: [
        { x: 130, z: 0, long: 288, wide: 32, y: 0 },
        { x: 290, z: 0, long: 60, wide: 60, y: 0, isRound: true },
        { x: at, z: side * 22, long: 16, wide: 18, y: 0 },
      ],
      movers,
      things: [
        { id: "mooner", x: 20, z: -13, yaw: 0.4, size: 1.2 },
        { id: "mooner", x: 116, z: 14, yaw: -2.2, size: 1.2 },
        { id: "mooner", x: 276, z: -17, yaw: 2.2, size: 1.4 },
        { id: "mooner", x: 280, z: 17, yaw: -2.2, size: 1.2 },
      ],
      flag: { x: 294, z: 0 },
      gnome: { x: at, z: side * 25 },
    });
  },
  step(r) {
    const { q, world, d } = r;
    const { n, flag } = q;
    const size = q.stats.size ?? 1;
    for (const o of world.movers) {
      const isWhole = o.n === 1;
      if (o.isHidden) continue;
      if (!isWhole && Math.abs(o.y - d.y) > 8 + 5 * size) continue;
      const far = Math.hypot(o.x - d.x, o.z - d.z);
      if (far > 4.6 + 4 * size) continue;
      o.isHidden = true;
      n.eaten = (n.eaten ?? 0) + 1;
      n.fat = Math.min(1.5, (n.fat ?? 0) + 0.06);
      r.noise("pop");
      r.noise("pearl", Math.min(12, n.eaten));
      r.puff("crumb", o.x, o.y + 3, o.z, 14);
      // A mouthful slows her down, but not to a stop.
      const pace = Math.hypot(d.vx, d.vz);
      if (pace > 16) {
        d.vx *= 0.86;
        d.vz *= 0.86;
      }
      if (n.eaten === 7) r.say(FAT);
      if (isWhole) {
        r.yell("The lot!");
        r.noise("strike");
        r.puff("crumb", o.x, o.y, o.z, 60);
        n.fat = 1.9;
      } else if (n.eaten % 5 === 0)
        r.yell(["Yum!", "Nom!", "Gulp!"][(n.eaten / 5) % 3]);
    }
    // She swells, with a wobble.
    q.stats.size = size + (1 + (n.fat ?? 0) - size) * 0.12;
    if (q.wonT >= 0 && flag?.isShown) {
      flag.isShown = false;
      r.noise("gulp");
      r.puff("crumb", flag.x, flag.y + 8, flag.z, 20);
    }
    if (q.wonT > 0.9 && !n.burp) {
      n.burp = 1;
      r.noise("burp");
      r.yell("Buuurp!");
      const [x, z] = [d.x + Math.cos(d.yaw) * 7, d.z + Math.sin(d.yaw) * 7];
      r.puff("star", x, d.y + 5, z, 18);
    }
  },
};

/** The flag is on somebody's nose. He is asleep. Do not honk. */
const HUSH_1 = "Shhh! He nearly woke up!";
const HUSH_2 = "What did we say about honking?";
const HONKED = "Well, now you have done it.";
const ITCH = "Oh dear. The flag is tickling his nose.";
const SLEEPER = { x: 62, z: 0 } as const;
/** Where the flag stands on him: the end of his nose. */
export const NOSE = { x: SLEEPER.x - 15.5, y: 13.6 } as const;
const asleep: Level = {
  id: "moon-4",
  name: "Fast asleep",
  line: "Whatever you do, do not honk.",
  won: [
    "Bless you! And thank you for the flag.",
    "We said do not honk. We are so glad you honked.",
  ],
  says: [HUSH_1, HUSH_2, HONKED, ITCH],
  wonk: null,
  quick: 11,
  world(seed) {
    const roll = dice(seed);
    const a = 2 + 2.3 * roll();
    const from = 52 + 14 * roll();
    return makePlace({
      start: { x: -34, z: 0, yaw: 0 },
      shape: small(seed, 88),
      half: 128,
      edge: 92,
      movers: [
        { id: "sleeper", ...SLEEPER, r: 17, h: 26 },
        { id: "lids", ...SLEEPER },
        { id: "eyes", ...SLEEPER, isHidden: true },
        // Tiptoeing about with a finger up, all of them.
        ...[-1, 1, -1, 1, 1].map((k, i) => ({
          id: "mooner",
          x: 6 + i * 11,
          z: k * (22 + i * 4),
          yaw: 0,
          size: 1.2,
        })),
      ],
      flag: { x: NOSE.x, z: 0, up: NOSE.y },
      gnome: { x: Math.cos(a) * from, z: Math.sin(a) * from },
      things: ringOfRocks(roll, 90),
    });
  },
  step(r) {
    const { q, world, d } = r;
    const { n, flag } = q;
    const [him, lids, eyes, ...gnomes] = world.movers;
    if (!flag) return;
    if (!n.isOn) {
      n.isOn = 1;
      flag.isOn = false;
      flag.yaw = -0.9;
      flag.size = 0.55;
    }
    const foot = world.ground(him.x, him.z);
    const isAwake = (n.wake ?? 0) > 0;
    const breath = Math.sin(q.t * 1.9);
    n.shake = Math.max(0, (n.shake ?? 0) - STEP * 1.6);
    const puffed = isAwake ? smooth(0, 1, Math.min(1, n.wake)) : 0;
    const blown = isAwake ? smooth(1.1, 1.22, n.wake) : 0;
    him.up = 1 + 0.045 * breath + 0.16 * puffed * (1 - blown);
    him.wide = 1 - 0.02 * breath + 0.05 * puffed * (1 - blown);
    him.roll = 0.05 * n.shake * Math.sin(q.t * 34);
    for (const o of [lids, eyes])
      Object.assign(o, { y: foot, up: him.up, wide: him.wide, roll: him.roll });
    lids.isHidden = isAwake || (n.peep ?? 0) > 0;
    eyes.isHidden = !lids.isHidden;
    n.peep = Math.max(0, (n.peep ?? 0) - STEP);
    for (const o of gnomes) {
      o.yaw = Math.atan2(d.z - o.z, d.x - o.x);
      o.y = world.ground(o.x, o.z) + (r.isHonk || n.shake > 0 ? 1.4 : 0);
    }
    if (!isAwake) {
      flag.y = foot + NOSE.y * him.up;
      if (Math.floor(q.t / 1.65) > (n.snores ?? 0)) {
        n.snores = Math.floor(q.t / 1.65);
        r.puff("zed", him.x - 6, foot + 20, 0, 3);
      }
      if (r.isHonk) {
        n.honks = (n.honks ?? 0) + 1;
        n.shake = 1;
        if (n.honks < 3) {
          n.peep = 0.9;
          r.say(n.honks === 1 ? HUSH_1 : HUSH_2);
        } else r.say(HONKED);
      }
      const isItch = q.t > 24;
      if (isItch) r.say(ITCH);
      if ((n.honks ?? 0) >= 3 || q.t > 27) n.wake = STEP;
      return;
    }
    const was = n.wake;
    n.wake += STEP;
    if (n.wake < 1.1) {
      flag.y = foot + NOSE.y * him.up;
      if (was < 0.15 && n.wake >= 0.15) r.yell("Aaah...", "Aaaaah...");
      return;
    }
    flag.size = Math.min(1, flag.size + STEP * 0.5);
    if (was < 1.1) {
      // Everything in front of him goes that way.
      r.yell("CHOOOO!");
      r.noise("cannon");
      r.noise("bigsplash");
      r.puff("splash", NOSE.x - 6, foot + 9, 0, 40);
      r.puff("dust", NOSE.x - 14, foot + 2, 0, 30);
      const back = Math.hypot(d.x - him.x, d.z - him.z) < 95 ? 1 : 0.4;
      const a = Math.atan2(d.z - him.z, d.x - him.x);
      d.vx = Math.cos(a) * 46 * back;
      d.vz = Math.sin(a) * 46 * back;
      d.vy = 20 * back;
      d.y += 0.4;
      d.isAir = true;
      d.air = 0;
      const to = Math.min(72, Math.hypot(d.x, d.z) + 8);
      const b = Math.atan2(d.z, d.x);
      const near = Math.cos(b) > 0.4 ? [-30, Math.sin(b) * 40] : null;
      throwFlag(
        r,
        near ? near[0] : Math.cos(b) * to * 0.8,
        near ? near[1] : Math.sin(b) * to * 0.8,
        34
      );
    }
    flying(r);
  },
  bot({ q, d }) {
    const { flag, t } = q;
    const isFree = flag?.isOn === true;
    return isFree
      ? { x: flag.x, z: flag.z }
      : { x: d.x + 1, z: d.z, gas: 0, isHonk: t % 1 < 0.02 };
  },
};

/** Little saucers, waiting. Pushing in only gets you put at the back. */
const PUSHED_1 = "No pushing in! To the back with you.";
const PUSHED_2 = "Again? Back you go. We can do this all day.";
const POLITE = "Such lovely manners!";
const NEW_TILL = "New till opening! Back of the queue goes first!";
export const QUEUE = { x: 16, gap: 17, n: 7 } as const;
const queue: Level = {
  id: "moon-5",
  name: "U.F. Queue",
  line: "There is a queue for the flag. Please wait your turn.",
  won: [
    "The last shall be first. That is just how tills work.",
    "First in the queue! The saucers are furious.",
  ],
  says: [PUSHED_1, PUSHED_2, POLITE, NEW_TILL],
  wonk: null,
  quick: 14,
  world(seed) {
    const roll = dice(seed);
    const end = QUEUE.x + QUEUE.gap * QUEUE.n;
    const side = roll() < 0.5 ? -1 : 1;
    const at = -80 + 40 * roll();
    return makePlace({
      start: { x: -34, z: 0, yaw: 0 },
      floor: -26,
      decks: [
        { x: 34, z: 0, long: 236, wide: 46, y: 0 },
        { x: at, z: side * 30, long: 18, wide: 20, y: 0 },
      ],
      movers: [
        ...Array.from({ length: QUEUE.n }, (_, i) => ({
          id: "saucer",
          x: QUEUE.x + i * QUEUE.gap,
          z: 0,
          yaw: roll() * TURN,
          r: 7,
          h: 9,
          n: i,
        })),
        { id: "till", x: -66, z: 0, yaw: 0, isHidden: true },
        { id: "ufo", x: 0, z: 0, y: 60, size: 0.8, isHidden: true },
      ],
      things: [
        { id: "till", x: end + 8, z: 0, yaw: Math.PI, r: 5, h: 12 },
        { id: "queuesign", x: 3, z: 12, yaw: Math.PI },
        ...[0, 1, 2, 3].flatMap((i) =>
          [-1, 1].map((k) => ({
            id: "rail",
            x: QUEUE.x + 13 + i * 26,
            z: k * 11.5,
          }))
        ),
      ],
      flag: { x: end + 3, z: 12 },
      gnome: { x: at, z: side * 33 },
    });
  },
  step(r) {
    const { q, world, d } = r;
    const { n, flag } = q;
    const line = world.movers.slice(0, QUEUE.n);
    const till = world.movers[QUEUE.n];
    const ship = world.movers[QUEUE.n + 1];
    if (!flag) return;
    if (!n.isOn) {
      n.isOn = 1;
      flag.isOn = false;
    }
    // They hum up and down; the whole queue shuffles on, now and then.
    n.go = Math.max(0, (n.go ?? 0) - STEP);
    for (const o of line) {
      o.y = 0.5 * Math.abs(Math.sin(q.t * 2 + (o.n ?? 0) * 0.8));
      o.yaw = (o.yaw ?? 0) + STEP * 0.4;
      if (n.open) {
        // All of them, for the new till: too late.
        o.x = Math.max(-34 + (o.n ?? 0) * 3, o.x - STEP * 14);
        o.z = Math.sin(q.t * 5 + (o.n ?? 0)) * 4;
        o.r = undefined;
      }
    }
    const last = QUEUE.x;
    if (!n.open && !n.beamT && q.hasMoved) {
      const isIn = d.x > last + 6;
      if (isIn) {
        n.pushed = (n.pushed ?? 0) + 1;
        n.beamT = STEP;
        Object.assign(n, { bx: d.x, by: d.y, bz: d.z });
        r.noise("tractor");
        r.say(n.pushed === 1 ? PUSHED_1 : PUSHED_2);
      }
      const isWaiting = d.x > last - 34 && Math.hypot(d.vx, d.vz) < 9;
      n.wait = isWaiting ? (n.wait ?? 0) + STEP : (n.wait ?? 0);
      if (n.wait > 5) {
        r.say(POLITE);
        n.open = STEP;
      } else if (q.t > 26) n.open = STEP;
    }
    if (n.beamT) {
      n.beamT += STEP;
      const u = n.beamT / 1.9;
      const up = smooth(0, 0.3, u) * (1 - smooth(0.72, 1, u));
      const over = smooth(0.24, 0.76, u);
      d.x = n.bx + (-38 - n.bx) * over;
      d.z = n.bz * (1 - over);
      d.y = n.by * (1 - over) + 24 * up;
      d.vx = d.vy = d.vz = 0;
      d.isAir = up > 0.02;
      d.yaw += STEP * 7 * up;
      Object.assign(ship, { x: d.x, y: d.y + 9, z: d.z, isHidden: false });
      ship.yaw = q.t * 2;
      if (u >= 1) {
        n.beamT = 0;
        d.yaw = 0;
        if (n.pushed >= 2) n.open = STEP;
      }
    } else if (!ship.isHidden) {
      ship.y += STEP * 60;
      if (ship.y > 110) ship.isHidden = true;
    }
    if (n.open) {
      const was = n.open;
      n.open += STEP;
      if (was < 0.7 && n.open >= 0.7) {
        r.say(NEW_TILL);
        r.yell("New till!", "Behind you!");
        r.noise("goal");
        till.isHidden = false;
        till.r = 5;
        r.puff("party", till.x, 8, 0, 40);
        Object.assign(flag, { x: -60, z: 10, y: 0 });
        flag.isOn = true;
      }
      till.up = 1 + 0.4 * Math.max(0, 1 - n.open) * Math.sin(n.open * 20);
    }
  },
  bot({ q }) {
    return q.n.open && q.flag
      ? { x: q.flag.x, z: q.flag.z }
      : { x: 200, z: 16 };
  },
};

/** Everybody can see it but her. */
const HERE = "The flag is here somewhere. Everybody is looking at you.";
const ROOF = "Have you looked on your roof?";
const LOOSE = "It wobbled! Do that again!";
const hat: Level = {
  id: "moon-6",
  name: "Over your head",
  line: "Where is that flag? We have looked everywhere.",
  won: [
    "It was on your head all along. Like Grandad's glasses.",
    "Next time, check the roof first.",
  ],
  says: [HERE, ROOF, LOOSE],
  wonk: null,
  quick: 12,
  world(seed) {
    const roll = dice(seed);
    const a = roll() * TURN;
    const from = 50 + 18 * roll();
    return makePlace({
      start: { x: -40, z: 0, yaw: 0 },
      shape: small(1 - seed, 88),
      half: 128,
      edge: 92,
      ramps: [
        { x: 10, z: 0, yaw: 0, long: 20, wide: 14, high: 7.5 },
        { x: 34, z: 46, yaw: 2.6, long: 20, wide: 14, high: 7.5 },
        { x: 34, z: -46, yaw: -2.6, long: 20, wide: 14, high: 7.5 },
        { x: -30, z: 50, yaw: -0.9, long: 20, wide: 14, high: 7.5 },
      ],
      movers: Array.from({ length: 9 }, (_, i) => {
        const b = (i / 9) * TURN + 0.4;
        const k = 30 + 34 * ((i * 0.37) % 1);
        return {
          id: "mooner",
          x: Math.cos(b) * k,
          z: Math.sin(b) * k,
          size: 1.3,
          n: i,
        };
      }),
      things: ringOfRocks(roll, 90),
      flag: { x: -40, z: 0, up: 5 },
      gnome: { x: Math.cos(a) * from, z: Math.sin(a) * from },
    });
  },
  step(r) {
    const { q, world, d, driven } = r;
    const { n, flag } = q;
    if (!flag) return;
    if (!n.isOn) {
      n.isOn = 1;
      flag.isOn = false;
      flag.size = 0.62;
    }
    for (const o of world.movers) {
      o.yaw = Math.atan2(d.z - o.z, d.x - o.x);
      // The nearer she is the higher they jump, pointing.
      const near = 1 - smooth(14, 50, Math.hypot(d.x - o.x, d.z - o.z));
      o.y = world.ground(o.x, o.z) + near * hop(q.t, o.n ?? 0) * 1.5;
      o.pitch = 0.22 * near;
    }
    if (n.flyT) {
      flag.size = Math.min(1, flag.size + STEP);
      flying(r);
      return;
    }
    n.wob = (n.wob ?? 0) * 0.965;
    for (const e of driven) {
      if (e.kind === "trick" || e.kind === "botch") n.loose = 3;
      const isJolt =
        (e.kind === "land" && e.air > 0.45) ||
        (e.kind === "bump" && e.hard > 0.25);
      if (!isJolt || q.t - (n.last ?? -9) < 0.7) continue;
      n.last = q.t;
      n.loose = (n.loose ?? 0) + 1;
      n.wob = 1;
      r.noise("boing", n.loose);
      if (n.loose === 1) r.say(LOOSE);
    }
    if (q.t > 7) r.say(HERE);
    if (q.t > 15) r.say(ROOF);
    if (q.t > 25) n.loose = 3;
    const w = n.wob * Math.sin(q.t * 22) * 0.6;
    flag.x = d.x - Math.cos(d.yaw) * 1.2;
    flag.z = d.z - Math.sin(d.yaw) * 1.2;
    flag.y = d.y + 4.6 * (d.turn ? Math.cos(d.turn) : 1);
    // Across, so that whoever is behind her sees it.
    flag.yaw = d.yaw + 2;
    const tip = about(-Math.sin(d.yaw), 0, Math.cos(d.yaw), w + (d.turn ?? 0));
    flag.q = times(tip, about(0, 1, 0, -flag.yaw));
    if ((n.loose ?? 0) < 3) return;
    r.yell("There it is!");
    r.noise("found");
    const [x, z] = ahead(r, 34, 78);
    throwFlag(r, x, z, 26);
  },
  bot({ q, d }) {
    return q.flag?.isOn
      ? { x: q.flag.x, z: q.flag.z }
      : { x: d.x < 4 && Math.abs(d.z) < 30 ? 30 : -40, z: 0 };
  },
};

/** A little round moon: rolling dust, and a wall of rock about it. */
const small = (seed: number, edge: number) => (x: number, z: number) => {
  const r = Math.hypot(x, z);
  const k = seed * 90 + 3;
  return (
    3.6 * (fbm(x / 34 + k, z / 34) - 0.5) +
    smooth(edge - 6, edge + 30, r) * (22 + 24 * fbm(x / 22, z / 22 + k))
  );
};
function ringOfRocks(roll: () => number, r: number): Put[] {
  return Array.from({ length: 16 }, (_, i) => {
    const a = ((i + 0.6 * roll()) / 16) * TURN;
    const size = 1.2 + 1.5 * roll();
    const far = r + 4 + 7 * roll();
    return {
      id: i % 2 ? "rock" : "rock2",
      x: Math.cos(a) * far,
      z: Math.sin(a) * far,
      yaw: roll() * TURN,
      size,
      r: size * 2.5,
      h: size * 3,
    };
  });
}

export const MOON_LEVELS: readonly Level[] = [
  step1,
  bend,
  cheesy,
  asleep,
  queue,
  hat,
];
