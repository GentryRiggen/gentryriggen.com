import { paceOf, STEP } from "../../drive";
import { clamp, smooth, turnTo } from "../../math";
import { flick, toss, type Egg, type Pea } from "./bits";
import {
  heap,
  lay,
  line,
  pyramid,
  ring,
  row,
  type KitchenWorld,
} from "./table";
import { EGG, PEA } from "./words";

/** Something is after you, and something is on your head. */

/** The gap, and the pea that is exactly as big. */
export const GAP = { from: 650, to: 688, wide: 22 } as const;
const GAP_X = (GAP.from + GAP.to) / 2;
/** Folds in the cloth, to drive over: x, how wide and how high. */
const fold = (x: number, at: number, wide: number, high: number) =>
  high * smooth(wide, 0, Math.abs(x - at));

export function peaWorld(seed: number): KitchenWorld {
  const pea: Pea = {
    // Just ahead of her and to one side, where it can be seen.
    x: 46,
    y: 17,
    z: -22,
    vy: 0,
    r: 17,
    roll: 0,
    mode: "wait",
    t: 0,
  };
  let slow = 0;
  let isWarned = false;
  return lay(
    {
      boards: [
        { x0: -70, x1: GAP.from, z0: -42, z1: 42, look: "cloth" },
        { x0: GAP.to, x1: 830, z0: -42, z1: 42, look: "cloth" },
      ],
      bumps: (x, z) =>
        x < 40 || x > 600
          ? 0
          : fold(x + z * 0.25, 85, 15, 5) +
            fold(x - z * 0.3, 165, 17, 6) +
            fold(x + z * 0.2, 262, 16, 6.5) +
            fold(x - z * 0.15, 340, 15, 5) +
            fold(x + z * 0.3, 430, 17, 7) +
            fold(x - z * 0.2, 535, 16, 6),
      extra(x, z) {
        if (pea.mode !== "plug" || x < GAP.from || x > GAP.to) return null;
        const off = Math.abs(z - pea.z);
        if (off > GAP.wide) return null;
        const u = (x - GAP_X) / ((GAP.to - GAP.from) / 2);
        return 2.6 * (1 - u * u) * smooth(GAP.wide, GAP.wide - 9, off);
      },
      sets: [
        { x: 125, z: 18, toys: pyramid("crate", 3, 5) },
        { x: 215, z: -16, toys: row("tyre", 4, 7) },
        { x: 300, z: 14, toys: pyramid("barrel", 3, 5.6) },
        { x: 390, z: -16, toys: pyramid("crate", 3, 5) },
        { x: 480, z: 12, toys: line("melon", 5, 9) },
        { x: 785, z: 0, toys: row("gnome", 7, 9) },
      ],
      start: { x: 0, z: 0, yaw: 0 },
      flag: { x: 750, z: 0 },
      hides: [
        [118, -34],
        [205, 34],
        [290, -34],
        [465, -34],
        [570, 34],
        [720, -34],
      ],
      bits: { pea },
      live(s) {
        const { d } = s;
        pea.t += STEP;
        const gap = d.x - pea.x;
        if (pea.mode === "wait") {
          // Off it goes as she drives by, or when it has had enough of waiting.
          const isNear = Math.hypot(gap, d.z - pea.z) < pea.r + 5;
          if (pea.t > 1.1 && (gap > 14 || isNear || pea.t > 5)) {
            pea.mode = "chase";
            if (gap < 14 && isNear) {
              // Right into it? It gives her a start.
              slow = 1.2;
              toss(d, { x: pea.x + pea.r + 12, y: 0, z: 14 }, 26);
              s.tell("boop", d, 0.8);
            }
            s.tell("rumble", pea, 1);
          }
          return;
        }
        if (pea.mode === "chase") {
          slow = Math.max(0, slow - STEP);
          // Close enough to feel it, and never quite here.
          const v =
            gap < 4 || slow > 0 ? 8 : clamp(40 + (gap - 38) * 1.3, 16, 105);
          pea.x += v * STEP;
          pea.z += clamp(d.z - pea.z, -24, 24) * 0.9 * STEP;
          pea.z = clamp(pea.z, -20, 20);
          pea.roll += (v * STEP) / pea.r;
          const far = Math.hypot(d.x - pea.x, d.z - pea.z);
          if (far < pea.r + 3.5 && gap > 0 && d.y < 20 && slow <= 0) {
            slow = 0.9;
            flick(d, 58, 15, d.vz * 0.4);
            s.tell("boop", d, 0.8);
          }
          if (d.x > 535 && !isWarned) {
            isWarned = true;
            s.say(PEA.over);
          }
          if (d.x > 592) {
            // Over her head it goes, and into the gap.
            pea.mode = "over";
            pea.t = 0;
            s.tell("rumble", pea, 1);
            pea.vy = 62;
          }
          return;
        }
        if (pea.mode === "over") {
          const most = (2 * 62) / 78;
          const left = Math.max(STEP, most - pea.t);
          pea.x += ((GAP_X - pea.x) / left) * STEP;
          pea.z += ((0 - pea.z) / left) * STEP;
          pea.vy -= 78 * STEP;
          pea.y = Math.max(0, pea.y + pea.vy * STEP);
          pea.roll += 6 * STEP;
          if (pea.t < most) return;
          pea.mode = "plug";
          pea.t = 0;
          pea.x = GAP_X;
          s.tell("plug", { x: GAP_X, y: 2, z: pea.z }, 1);
          s.say(PEA.plug);
          // Already falling in? Up again.
          if (d.x > GAP.from - 4 && d.x < GAP.to + 4)
            toss(d, { x: GAP.to + 14, y: 0, z: 0 }, 34);
        }
      },
    },
    seed
  );
}

/** Where the chick runs about with the flag. */
const YARD = { x: 700, z: 0, r: 46 } as const;

export function eggWorld(seed: number): KitchenWorld {
  const chick: Egg["chick"] = { x: YARD.x, y: 0, z: 0, yaw: 0, pace: 0 };
  const egg: Egg = {
    mode: "roof",
    cracks: 0,
    up: 0,
    v: 0,
    tilt: 0,
    tiltV: 0,
    t: 0,
    chick,
  };
  let wasAir = false;
  let fell = 0;
  let lastYaw = 0;
  let isHopSaid = false;
  let from = { x: 0, y: 0, z: 0 };
  return lay(
    {
      boards: [
        { x0: -60, x1: 625, z0: -40, z1: 40, look: "cloth" },
        { x0: 625, x1: 780, z0: -78, z1: 78, look: "board" },
      ],
      bumps: (x, z) =>
        x < 40 || x > 600
          ? 0
          : 3.2 *
              smooth(40, 70, x) *
              smooth(600, 570, x) *
              (0.5 - 0.5 * Math.cos((x + 0.3 * z) / 9)) +
            heap(x, z, { x: 215, z: 0 }, 50, 9) +
            heap(x, z, { x: 480, z: 0 }, 52, 10),
      ramps: [
        { x: 130, z: 12, yaw: 0, long: 22, wide: 14, high: 6.5 },
        { x: 310, z: -10, yaw: 0, long: 22, wide: 14, high: 7 },
        { x: 400, z: 12, yaw: 0, long: 22, wide: 14, high: 7 },
      ],
      sets: [
        { x: 180, z: -24, toys: line("cone", 6, 8) },
        { x: 262, z: 26, toys: line("melon", 5, 8) },
        { x: 440, z: -26, toys: ring("gnome", 5, 7) },
        { x: 545, z: 10, toys: line("domino", 8, 7.2, 0.6) },
      ],
      start: { x: 0, z: 0, yaw: 0 },
      flag: {
        x: YARD.x,
        z: YARD.z,
        at: () =>
          egg.mode === "open" && egg.t > 0.7
            ? { x: chick.x, y: chick.y, z: chick.z }
            : { x: YARD.x, y: 0, z: YARD.z },
      },
      hides: [
        [95, -32],
        [170, 33],
        [240, -33],
        [445, 32],
        [560, -32],
        [760, -66],
        [760, 66],
      ],
      bits: { egg },
      live(s) {
        const { d } = s;
        egg.t += STEP;
        if (egg.mode === "open") {
          if (egg.t < 0.7) {
            // One hop, right onto the flag.
            const u = egg.t / 0.7;
            chick.x = from.x + (YARD.x - from.x) * u;
            chick.z = from.z * (1 - u);
            chick.y = from.y * (1 - u) + 40 * u * (1 - u);
            chick.yaw = 0;
            return;
          }
          chick.y = 0;
          // Off it runs, round and round, and gets puffed.
          const v = 50 - 34 * smooth(1, 9, egg.t);
          chick.pace = v;
          const away = Math.atan2(chick.z - d.z, chick.x - d.x);
          const out = Math.hypot(chick.x - YARD.x, chick.z - YARD.z);
          const round = Math.atan2(chick.z - YARD.z, chick.x - YARD.x);
          const side = Math.sign(turnTo(round, away)) || 1;
          const want =
            out > YARD.r ? round + side * 1.9 : away + 0.5 * Math.sin(egg.t);
          chick.yaw += clamp(turnTo(chick.yaw, want) * 6, -5, 5) * STEP;
          chick.x += Math.cos(chick.yaw) * v * STEP;
          chick.z += Math.sin(chick.yaw) * v * STEP;
          chick.x = clamp(chick.x, YARD.x - 66, YARD.x + 70);
          chick.z = clamp(chick.z, -68, 68);
          return;
        }
        // It rocks as she turns, and jumps when she lands.
        const rate = turnTo(lastYaw, d.yaw) / STEP;
        lastYaw = d.yaw;
        egg.tiltV +=
          (rate * Math.min(1, paceOf(d) / 40) * 9 -
            egg.tilt * 46 -
            egg.tiltV * 3.2) *
          STEP;
        egg.tilt = clamp(egg.tilt + egg.tiltV * STEP, -0.75, 0.75);
        const crack = () => {
          if (egg.cracks > 1) return;
          s.say(EGG.crack[egg.cracks]);
          egg.cracks += 1;
          s.tell("crack", d, 0.5 * egg.cracks);
        };
        if (d.isAir) fell = Math.min(fell, d.vy);
        else {
          if (wasAir && fell < -13 && egg.mode === "roof") {
            egg.mode = "hop";
            egg.v = clamp(-fell * 0.9, 20, 34);
            s.tell("hop", d, 0.6);
            if (!isHopSaid && egg.cracks > 0) s.say(EGG.hop);
            isHopSaid ||= egg.cracks > 0;
          }
          fell = 0;
        }
        wasAir = d.isAir;
        if (egg.mode === "hop") {
          egg.v -= 60 * STEP;
          egg.up += egg.v * STEP;
          if (egg.up <= 0) {
            egg.up = 0;
            egg.v = 0;
            egg.mode = "roof";
            egg.tiltV += 3;
            s.tell("boop", d, 0.3);
          }
        }
        if ((d.x > 120 && egg.cracks < 1) || (d.x > 400 && egg.cracks < 2))
          crack();
        if (d.x < 636) return;
        egg.mode = "open";
        egg.t = 0;
        egg.up = 0;
        from = { x: d.x, y: d.y + 8, z: d.z };
        s.tell("hatch", from, 1);
        s.say(EGG.hatch);
      },
    },
    seed
  );
}
