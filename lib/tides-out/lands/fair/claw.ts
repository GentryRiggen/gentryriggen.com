import { STEP } from "../../drive";
import { clamp, dice, ease, smooth } from "../../math";
import type { LandRun, Level, Put, Thing } from "../types";
import { makeFair, showOf } from "./kit";
import type { ClawShow } from "./shows";
import { CLAW as WORDS, saidIn } from "./words";

/** Claw and order: she is a prize. The only way out is to be won. */
export const BOX = { x: 36, z: 22 } as const;
/** Up here it runs along. */
export const CLAW_TOP = 36;
/** The hole prizes go down, with a rim to keep prizes from strolling in. */
export const CHUTE = { x: 27, z: 13, r: 8.5 } as const;
/** The floor out in front, where the flag is. */
export const OUTSIDE = -16;
const FRONT = 28;
const FLAG = { x: -24, z: 58 } as const;
const TOYS = ["duck", "cow", "ball", "bear", "duck", "bear", "ball", "cow"];
const REACH = 8.5;

export const claw: Level = {
  id: "fair-5",
  name: "Claw and order",
  line: WORDS.line,
  won: WORDS.won,
  says: saidIn(WORDS),
  wonk: null,
  quick: 21,
  cam({ d, world, tall }) {
    const { isOut } = showOf(world, "claw");
    const x = d.x * (0.1 + 0.6 * tall);
    return {
      eye: [x, 40 + tall * 16, 100 + tall * 28 + (isOut ? 8 : 0)],
      at: [x * 0.9, isOut ? 0 : 6, 0],
      quick: isOut ? 3 : 5,
    };
  },
  world(seed) {
    const roll = dice(seed);
    const movers: Put[] = TOYS.map((id, i) => ({
      id,
      x: -30 + (i % 4) * 14 + 5 * roll(),
      z: (i < 4 ? -17 : 12) + 6 * roll(),
      yaw: Math.PI / 2 + (roll() - 0.5) * 2,
      size: id === "ball" ? 0.8 : 1,
    }));
    const show: ClawShow = {
      kind: "claw",
      x: 0,
      y: CLAW_TOP,
      z: 0,
      open: 1,
      swing: 0,
      doing: "look",
      t: 0,
      has: "none",
      tries: 0,
      mark: { x: 0, y: 0, z: 0 },
      isMarked: false,
      glee: 0,
      isOut: false,
    };
    const w = makeFair({
      show,
      start: { x: -7, z: -2, yaw: 0 },
      flat: 0,
      movers,
      flag: { x: FLAG.x, z: FLAG.z },
      gnome: {
        x: -32 + 58 * roll(),
        z: roll() < 0.5 ? -18 : 18 - 2 * roll(),
      },
      solids: [{ x: CHUTE.x, z: CHUTE.z, r: CHUTE.r, h: 5 }],
      tune: "wrecks",
    });
    // Not under the hole.
    if (w.gnome && w.gnome.z > 0) w.gnome.x = Math.min(w.gnome.x, 8);
    w.ground = (_, z) => (z > FRONT ? OUTSIDE : 0);
    w.slope = () => 0;
    w.edge = (x, z) => {
      const at = show.isOut
        ? { x: clamp(x, -56, 56), z: clamp(z, FRONT + 5, 70) }
        : {
            x: clamp(x, 4 - BOX.x, BOX.x - 4),
            z: clamp(z, 4 - BOX.z, BOX.z - 4),
          };
      return at.x === x && at.z === z ? null : at;
    };
    return w;
  },
  step(r) {
    const { q, d, world } = r;
    const s = showOf(world, "claw");
    const toys = world.movers;
    if (q.flag) q.flag.yaw = 0.2;
    s.glee *= 1 - ease(0.7, STEP);
    s.swing *= 1 - ease(1.6, STEP);
    toys.forEach((o, i) => nudge(r, s, o, i));
    if (!q.hasMoved) return;
    s.t += STEP;
    DOES[s.doing](r, s);
    if (s.has === "her") {
      Object.assign(d, { x: s.x, z: s.z, y: s.y - 9.5 });
      Object.assign(d, { vx: 0, vz: 0, vy: 0, isAir: true, turn: 0, turnV: 0 });
      d.yaw += STEP * 0.7;
    } else if (s.has !== "none")
      Object.assign(toys[s.has], { x: s.x, z: s.z, y: s.y - 11 });
  },
  bot({ q, d, world }) {
    const s = showOf(world, "claw");
    if (s.isOut) return { x: q.flag!.x, z: q.flag!.z };
    // Sits about, looking cuddly.
    return { x: d.x + 1, z: d.z, gas: q.hasMoved ? 0 : 1 };
  },
};

const go = (s: ClawShow, doing: ClawShow["doing"]) => {
  s.doing = doing;
  s.t = 0;
};
/** Along its rails. */
const slide = (s: ClawShow, x: number, z: number, rate: number) => {
  const k = ease(rate, STEP);
  const was = s.x;
  s.x += (x - s.x) * k;
  s.z += (z - s.z) * k;
  s.swing = clamp(s.swing + (s.x - was) * 0.05, -0.5, 0.5);
};

const DOES: Record<ClawShow["doing"], (r: LandRun, s: ClawShow) => void> = {
  look(r, s) {
    const { d, q } = r;
    if (q.wonT >= 0 || s.isOut) return;
    // After her; and where the ring on the floor is, it will come down.
    const lead = 0.25;
    const x = clamp(d.x + d.vx * lead, 6 - BOX.x, BOX.x - 6);
    const z = clamp(d.z + d.vz * lead, 6 - BOX.z, BOX.z - 6);
    slide(s, x, z, 2.6 + 0.5 * s.tries);
    s.open += (1 - s.open) * ease(8, STEP);
    s.isMarked = true;
    s.mark = { x: s.x, y: 0, z: s.z };
    if (s.t < 1.9) return;
    r.noise("hydraulics");
    go(s, "down");
  },
  down(r, s) {
    const { d, world } = r;
    s.y = CLAW_TOP - (CLAW_TOP - 9.5) * smooth(0, 0.62, s.t);
    if (s.t < 0.66) return;
    s.isMarked = false;
    r.noise("k-click");
    const toys = world.movers;
    if (Math.hypot(d.x - s.x, d.z - s.z) < REACH && d.y < 12) {
      s.has = "her";
      s.glee = 1;
      r.yell("Got you!");
      r.noise("boing", 2);
    } else {
      // Whatever else was under it, or the nearest thing.
      let best = 11;
      toys.forEach((o, i) => {
        const far = Math.hypot(o.x - s.x, o.z - s.z);
        if (far >= best || o.isHidden) return;
        best = far;
        s.has = i;
      });
      if (s.has === "none") r.noise("nope");
      else {
        const what = toys[s.has as number].id;
        r.noise(what === "cow" ? "moo" : "honk");
        if (what === "cow") r.say(WORDS.cow);
      }
    }
    go(s, "up");
  },
  up(r, s) {
    s.open += ((s.has === "none" ? 0.1 : 0.3) - s.open) * ease(14, STEP);
    s.y = 9.5 + (CLAW_TOP - 9.5) * smooth(0.12, 1, s.t);
    if (s.t < 1.05) return;
    if (s.has === "her") s.tries += 1;
    go(s, s.has === "none" ? "look" : "carry");
  },
  carry(r, s) {
    const { d, q } = r;
    // Wobbling all the way over to the hole.
    slide(s, CHUTE.x, CHUTE.z, 2.4);
    s.swing += 0.02 * Math.sin(s.t * 11);
    const off = Math.hypot(CHUTE.x - s.x, CHUTE.z - s.z);
    const isHer = s.has === "her";
    // The first time, hardly there; the next, on the very edge of it.
    if (
      isHer && s.tries === 1
        ? s.t < 0.55
        : isHer && s.tries === 2
          ? off > 13.5
          : off > 1.2
    )
      return;
    s.open = 1;
    r.noise("pop");
    if (!isHer) {
      const o = r.world.movers[s.has as number];
      o.v = 0;
      o.n = 1;
      s.glee = 0.5;
    } else {
      Object.assign(d, { isAir: true, vy: 0, air: 0 });
      if (s.tries === 1) r.say(WORDS.first);
      else if (s.tries === 2) {
        d.vx = -26;
        d.vz = -14;
        r.say(WORDS.second);
        r.noise("nope");
      } else {
        r.say(WORDS.third);
        r.noise("k-tada");
        s.glee = 1;
        q.n.chute = STEP;
      }
    }
    s.has = "none";
    go(s, isHer && s.tries >= 3 ? "rest" : "back");
  },
  back(_r, s) {
    slide(s, 0, 0, 2);
    if (s.t > (s.tries ? 0.9 : 0.7)) go(s, "look");
  },
  rest(r, s) {
    const { q, d } = r;
    const { n } = q;
    if (s.isOut) {
      // Home. And not back into the front of it.
      if (q.wonT >= 0) {
        d.vx *= 1 - ease(5, STEP);
        d.vz *= 1 - ease(5, STEP);
      }
      s.glee = Math.max(s.glee, 0.7);
      return;
    }
    // Down the hole, round the bend, and out of the flap in the front.
    n.chute += STEP;
    d.x = CHUTE.x;
    d.z = CHUTE.z;
    d.vx = d.vz = 0;
    d.isAir = true;
    d.turnV = 0;
    const t = n.chute;
    d.y = CLAW_TOP - 9.5 - 40 * t * t * 1.6;
    if (t < 1.05) return;
    s.isOut = true;
    r.put(CHUTE.x, OUTSIDE + 4, FRONT + 6, Math.PI / 2);
    d.vz = 34;
    d.vx = -10;
    d.vy = 16;
    r.noise("k-boing");
    r.puff("party", CHUTE.x, OUTSIDE + 6, FRONT + 4, 40);
  },
};

/** Soft toys: out of her way, and down with a bounce. `v`: falling. */
function nudge(r: LandRun, s: ClawShow, o: Thing, i: number): void {
  if (s.has === i || o.isHidden) return;
  const { d } = r;
  const dx = o.x - d.x;
  const dz = o.z - d.z;
  const far = Math.max(0.1, Math.hypot(dx, dz));
  if (far < 7.5 && d.y < 6 && !s.isOut) {
    o.x += (dx / far) * (7.5 - far) * 0.6;
    o.z += (dz / far) * (7.5 - far) * 0.6;
    o.yaw = (o.yaw ?? 0) + STEP * 2.4;
  }
  const lost = Math.hypot(o.x - CHUTE.x, o.z - CHUTE.z) < 6;
  if (o.y > 0.01 || lost) {
    o.v = (o.v ?? 0) - 70 * STEP;
    o.y += o.v * STEP;
    if (lost && o.y < -20) o.isHidden = true;
    else if (!lost && o.y < 0) {
      o.y = 0;
      o.v = o.v < -14 ? -0.4 * o.v : 0;
    }
  }
  if (lost) return;
  o.x = clamp(o.x, 4 - BOX.x, BOX.x - 4);
  o.z = clamp(o.z, 4 - BOX.z, BOX.z - 4);
  const cx = o.x - CHUTE.x;
  const cz = o.z - CHUTE.z;
  const c = Math.max(0.1, Math.hypot(cx, cz));
  if (c < 12 && o.y < 8) {
    o.x += (cx / c) * (12 - c) * 0.2;
    o.z += (cz / c) * (12 - c) * 0.2;
  }
}
