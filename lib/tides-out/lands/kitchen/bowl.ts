import { paceOf, STEP } from "../../drive";
import { clamp, dice, ease, smooth, TURN, turnTo } from "../../math";
import type { Solid } from "../../shapes";
import { toss, type Cat, type Flake, type Kitten, type Milk } from "./bits";
import { heap, lay, line, ring, type KitchenWorld } from "./table";
import { CAT, CEREAL } from "./words";

/** Breakfast, and somebody asleep on the table. */

export const BOWL = { r: 112, rim: 118, deep: -30, high: 18 } as const;
export const bowlY = (r: number) =>
  r > BOWL.r
    ? BOWL.high
    : BOWL.deep + (BOWL.high - BOWL.deep) * (r / BOWL.r) ** 2.6;
const MILK_TOP = 1;
/** When somebody gets thirsty. */
export const STRAW_AT = 11;

export function cerealWorld(seed: number): KitchenWorld {
  const roll = dice(seed * 0.7 + 0.1);
  const milk: Milk = { y: MILK_TOP, full: MILK_TOP, t: -1, strawY: 120 };
  const flakes: Flake[] = Array.from({ length: 15 }, (_, i) => {
    const a = (i / 15) * TURN * 2.4;
    const r = 22 + 60 * ((i * 0.618) % 1);
    return {
      x: Math.cos(a) * r,
      y: MILK_TOP,
      z: Math.sin(a) * r,
      vx: 0,
      vz: 0,
      yaw: roll() * TURN,
      r: 6 + 3 * roll(),
    };
  });
  const boat = flakes[0];
  Object.assign(boat, { x: 38, z: 0, r: 9.5 });
  let missed = 0;
  let wasIn = false;
  const at = (x: number, z: number) => {
    const r = Math.hypot(x, z);
    return r > BOWL.rim ? null : Math.max(bowlY(r), milk.y);
  };
  return lay(
    {
      boards: [{ x0: -118, x1: 118, z0: -118, z1: 118, look: "wood" }],
      extra: (x, z) => at(x, z) ?? -120,
      ice: (x, z) => (bowlY(Math.hypot(x, z)) < milk.y ? 0.4 : 0.15),
      start: { x: -104, z: 0, yaw: 0 },
      flag: {
        x: boat.x,
        z: boat.z,
        at: () => ({ x: boat.x, y: boat.y + 0.6, z: boat.z }),
      },
      hides: [
        [0, 100],
        [0, -100],
        [72, 72],
        [72, -72],
        [102, 0],
      ],
      bits: { milk, flakes, boat },
      floor: -60,
      live(s) {
        const { d } = s;
        const pace = paceOf(d);
        const isIn = !d.isAir && bowlY(Math.hypot(d.x, d.z)) < milk.y;
        if (isIn && !wasIn) s.tell("splash", d, Math.min(1, pace / 50));
        wasIn = isIn || (d.isAir && wasIn && d.air < 0.2);
        const isDry = milk.t > 6;
        for (const f of flakes) {
          const dx = f.x - d.x;
          const dz = f.z - d.z;
          const far = Math.max(0.1, Math.hypot(dx, dz));
          const isBoat = f === boat;
          const floor = bowlY(Math.hypot(f.x, f.z));
          const isAfloat = milk.y > floor + 0.3;
          // Her own wave pushes them away, and one of them does it on purpose.
          const reach = isBoat ? 46 : f.r + 7;
          if (isAfloat && far < reach && d.y < f.y + 12) {
            const by = isBoat
              ? Math.max(20, pace * 1.12) * smooth(reach, 16, far)
              : pace * 0.8;
            const k = ease(isBoat ? 7 : 5, STEP);
            f.vx += ((dx / far) * by - f.vx) * k;
            f.vz += ((dz / far) * by - f.vz) * k;
            f.yaw += STEP * (isBoat ? 1.5 : 3);
          }
          const r = Math.hypot(f.x, f.z);
          const most = isBoat ? 70 : 80;
          if (isAfloat && r > most) {
            // Round the side it goes, never into it.
            const nx = f.x / r;
            const nz = f.z / r;
            const out = f.vx * nx + f.vz * nz;
            if (out > 0) {
              const side = Math.sign(-f.vx * nz + f.vz * nx) || 1;
              f.vx += -nx * out + -nz * side * out;
              f.vz += -nz * out + nx * side * out;
            }
            f.vx -= nx * 9 * STEP;
            f.vz -= nz * 9 * STEP;
          }
          if (!isAfloat) {
            // Down the side to the bottom, and there it sticks.
            const k = isBoat ? 1.6 : 0.5;
            f.vx = -f.x * k;
            f.vz = -f.z * k;
          }
          const drag = Math.exp(-(isAfloat ? 0.9 : 3) * STEP);
          f.vx *= drag;
          f.vz *= drag;
          f.x += f.vx * STEP;
          f.z += f.vz * STEP;
          f.y = Math.max(milk.y, bowlY(Math.hypot(f.x, f.z)));
          if (isBoat && far < 20 && isAfloat && s.t - missed > 3.5) {
            if (missed === 0) s.say(CEREAL.miss);
            missed = s.t;
          }
        }
        if (milk.t < 0) {
          if (s.t < STRAW_AT) return;
          milk.t = 0;
          s.say(CEREAL.straw);
          return;
        }
        const was = milk.t;
        milk.t += STEP;
        milk.strawY =
          120 * smooth(1.3, 0, milk.t) + 90 * smooth(6.6, 7.6, milk.t);
        if (was < 1.8 && milk.t >= 1.8) {
          s.tell("slurp", { x: STRAW.x, y: milk.y, z: STRAW.z }, 1);
          s.say(CEREAL.slurp);
        }
        milk.y = MILK_TOP - (MILK_TOP - BOWL.deep + 3) * smooth(1.8, 6, milk.t);
        if (!isDry && milk.t > 6)
          s.tell("sink", { x: 0, y: BOWL.deep, z: 0 }, 1);
      },
    },
    seed
  );
}
export const STRAW = { x: 24, z: -52 } as const;

// ---- What lovely soft hills

export const CAT_AT = {
  /** Her head on her paws, looking back the way you came. */
  head: { x: 500, z: 0, r: 46, high: 30 },
  back: { x: 572, z: 14, r: 72, high: 42 },
  nose: { x: 452, z: 0 },
} as const;

export function catWorld(seed: number): KitchenWorld {
  const kittens: Kitten[] = [
    { x: 62, z: 6, r: 27, high: 11, t: -1 },
    { x: 118, z: -12, r: 25, high: 10, t: -1 },
    { x: 178, z: 12, r: 28, high: 12, t: -1 },
    { x: 244, z: -14, r: 26, high: 11, t: -1 },
    { x: 312, z: 4, r: 30, high: 13, t: -1 },
  ];
  const cat: Cat = { mode: "asleep", t: 0, lids: 0, look: 0 };
  const { head, back, nose } = CAT_AT;
  const face: (Solid & { foot: number })[] = [
    { x: 462, z: 0, r: 9, h: 13, foot: 0 },
    { x: 469, z: 13, r: 9, h: 18, foot: 0 },
    { x: 469, z: -13, r: 9, h: 18, foot: 0 },
    { x: 480, z: 27, r: 9, h: 18, foot: 0 },
    { x: 480, z: -27, r: 9, h: 18, foot: 0 },
  ];
  let isMewSaid = false;
  return lay(
    {
      boards: [{ x0: -60, x1: 670, z0: -72, z1: 72, look: "cloth" }],
      bumps(x, z) {
        let y = 0;
        for (const k of kittens) y = Math.max(y, heap(x, z, k, k.r, k.high));
        y = Math.max(y, heap(x, z, head, head.r, head.high));
        return Math.max(y, heap(x, z, back, back.r, back.high));
      },
      loose: face,
      sets: [
        { x: 25, z: -34, toys: ring("gnome", 5, 7) },
        { x: 210, z: 34, toys: line("melon", 4, 9) },
        { x: 370, z: -40, toys: line("ball", 1, 9) },
      ],
      start: { x: -30, z: 0, yaw: 0 },
      flag: {
        x: head.x + 4,
        z: 0,
        at: () => ({ x: head.x + 4, y: head.high, z: 0 }),
      },
      hides: [
        [62, 56],
        [118, -58],
        [178, 60],
        [312, -58],
        [430, 58],
        [430, -58],
      ],
      bits: { cat, kittens },
      live(s) {
        const { d } = s;
        for (const k of kittens) {
          if (k.t >= 0) k.t += STEP;
          if (k.t > 5) k.t = -1;
          if (k.t >= 0 || d.isAir) continue;
          if (Math.hypot(d.x - k.x, d.z - k.z) > k.r * 0.75) continue;
          k.t = 0;
          s.tell("mew", { x: k.x, y: k.high, z: k.z }, 0.7);
          if (!isMewSaid) s.say(CAT.mew);
          isMewSaid = true;
        }
        cat.t += STEP;
        const want =
          cat.mode === "asleep" ? 0 : cat.mode === "sniff" ? 0.35 : 1;
        cat.lids += (want - cat.lids) * ease(7, STEP);
        const to = Math.atan2(d.z - nose.z, nose.x + 20 - d.x);
        cat.look += turnTo(cat.look, clamp(to, -0.9, 0.9)) * ease(8, STEP);
        const go = (mode: Cat["mode"]) => {
          cat.mode = mode;
          cat.t = 0;
        };
        const far = Math.hypot(d.x - nose.x, d.z - nose.z);
        if (cat.mode === "asleep") {
          if (d.x < 386) return;
          go("eye");
          s.tell("eye", { x: 462, y: 22, z: 0 }, 1);
          s.say(CAT.eye);
        } else if (cat.mode === "eye") {
          if (cat.t < 0.9 || (far > 26 && cat.t < 4 && d.x < 500)) return;
          go("sniff");
          s.tell("sniff", { x: nose.x, y: 8, z: 0 }, 1);
          s.say(CAT.sniff);
        } else if (cat.mode === "sniff") {
          // Everything goes towards the nose, and up it a bit.
          const k = ease(3.5, STEP);
          d.vx += ((nose.x - 8 - d.x) * 2 - d.vx) * k;
          d.vz += ((nose.z - d.z) * 2 - d.vz) * k;
          if (cat.t < 1.9) return;
          go("sneeze");
          s.tell("sneeze", { x: nose.x, y: 8, z: 0 }, 1);
          s.say(CAT.sneeze);
          face.length = 0;
          toss(d, { x: head.x + 4, y: head.high, z: 0 }, 92);
        } else if (cat.mode === "sneeze" && cat.t > 1.2) {
          go("done");
          s.tell("purr", { x: head.x, y: head.high, z: 0 }, 1);
        }
      },
    },
    seed
  );
}
