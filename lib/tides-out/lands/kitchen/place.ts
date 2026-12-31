import { STEP, type Drive } from "../../drive";
import { clamp, ease, fbm, smooth, turnTo } from "../../math";
import {
  flick,
  toss,
  type Giant,
  type Milk,
  type Paw,
  type Spoon,
} from "./bits";
import { letGo, newToaster, stepToaster, throwSlice, TOASTER } from "./cook";
import {
  deckParts,
  heap,
  isOnDeck,
  lay,
  line,
  pyramid,
  ring,
  stack,
  type Deck,
  type KitchenWorld,
} from "./table";
import { PLACE } from "./words";
import type { Slice } from "./bits";

/** The breakfast table itself, all of it, to drive about on. */
export const TABLE = 156;
export const MUESLI = { x: 78, z: -78, r: 38, high: 12, milk: 6.5 } as const;
export const BUTTER = { x: -92, z: 52, r: 27 } as const;
export const JAM = { x: 12, z: 84, r: 25 } as const;
export const SALT = { x: 98, z: 78, r: 46 } as const;
/** He is asleep with his chin on the table. */
export const GIANT = { x: 178, z: 0, r: 44 } as const;
export const SPOON: Omit<Spoon, "t"> = { x: -8, z: -112, yaw: 2.6 };
export const MUG = { x: -122, z: 116, r: 17, high: 34 } as const;

export const BOX = { x: -130, z: -130 } as const;
export const SHAKER = { x: 104, z: 130 } as const;
export const JAR = { x: 36, z: 104 } as const;

const PLATES = { x: -20, z: 40 } as const;
const toast: Deck = { ...TOASTER, x: -92, z: -84, yaw: -2.2 };
/** Up to the rim of the bowl: a wooden spoon leaning on it. */
const intoBowl = {
  x: MUESLI.x - 47,
  z: MUESLI.z + 21,
  yaw: -0.42,
  long: 34,
  wide: 11,
  high: MUESLI.high + 1.5,
} as const;
/** A fork, on the edge of a jam jar lid. */
const fork = { x: 40, z: 40, yaw: 2.5, long: 30, wide: 12, high: 9 } as const;
export const KITCHEN_RAMPS = { intoBowl, fork } as const;

/** Its inside, its rim and its outside, from the middle. */
export function muesliY(r: number): number {
  const { r: rim, high } = MUESLI;
  if (r > rim + 3) return 0;
  if (r > rim - 1) return high;
  return 1 + (high - 1) * (r / (rim - 1)) ** 3;
}

const raised = (x: number, z: number) => {
  const deep = Math.hypot(x - MUESLI.x, z - MUESLI.z);
  if (deep < MUESLI.r + 3) return Math.max(muesliY(deep), MUESLI.milk);
  return isOnDeck(toast, x, z) ? toast.high : null;
};
const bumps = (x: number, z: number) => {
  // The cloth is rucked up over here: hills.
  const ruck =
    smooth(-140, -110, x) * smooth(48, 20, x) * smooth(34, 14, Math.abs(z - 2));
  let y =
    ruck *
    (5.5 * smooth(0.25, 1, Math.sin(x / 7.6 + z * 0.045)) +
      1.5 * fbm(x / 20, z / 20));
  const salt = Math.hypot(x - SALT.x, z - SALT.z);
  if (salt < SALT.r + 6)
    y +=
      smooth(SALT.r + 6, SALT.r - 18, salt) *
      (2 + 13 * fbm(x / 17 + 3, z / 17) ** 1.4);
  // A slab of butter, gone soft.
  y += 5 * smooth(17, 9, Math.hypot((x - BUTTER.x) * 0.8, z - BUTTER.z));
  const jam = Math.hypot(x - JAM.x, z - JAM.z);
  return y - 1.4 * smooth(JAM.r, JAM.r - 8, jam);
};

export const inJam = (d: Drive) =>
  !d.isAir && Math.hypot(d.x - JAM.x, d.z - JAM.z) < JAM.r - 2;

/** In and out he breathes: this long. */
export const SNORE = 9;

export function tableWorld(seed: number): KitchenWorld {
  const toaster = newToaster(toast.x, toast.z, toast.yaw);
  const parts = deckParts(toast, 34);
  const paw: Paw = { x: 0, z: 0, yaw: 0, y: 90, t: -1, wait: 9 };
  const giant: Giant = { x: GIANT.x, z: GIANT.z, breath: 0, t: 0 };
  const spoon: Spoon = { ...SPOON, t: -1 };
  const milk: Milk = {
    y: MUESLI.milk,
    full: MUESLI.milk,
    t: -1,
    strawY: 500,
  };
  const slices: Slice[] = Array.from({ length: 2 }, () => ({
    x: 0,
    y: -200,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    turn: 0,
    turnV: 0,
    yaw: 0,
    isDown: true,
  }));
  const bits = { toasters: [toaster], paw, giant, spoon, milk, slices, jam: 0 };
  let wasMilky = false;
  let wasJam = false;
  const arch = (n: 1 | 2 | 3 | 4 | 5 | 6, x: number, z: number) => ({
    n,
    x,
    z,
    // Facing the middle, a little: she drives in from there.
    yaw: Math.atan2(z * 0.8, x),
  });
  const T = TABLE;
  return lay(
    {
      boards: [{ x0: -T, x1: T, z0: -T, z1: T, look: "cloth" }],
      bumps,
      raised,
      ice(x, z) {
        const butter = Math.hypot((x - BUTTER.x) * 0.9, z - BUTTER.z);
        if (butter < BUTTER.r) return 0.95;
        if (Math.hypot(x - SALT.x, z - SALT.z) < SALT.r) return 0.35;
        return Math.hypot(x - MUESLI.x, z - MUESLI.z) < MUESLI.r ? 0.4 : 0;
      },
      ramps: [intoBowl, fork, parts.ramp],
      solids: [
        ...parts.solids,
        { x: GIANT.x, z: GIANT.z, r: GIANT.r, h: 80 },
        // His hands, one each side.
        { x: 142, z: 52, r: 13, h: 16 },
        { x: 142, z: -44, r: 13, h: 16 },
        { x: MUG.x, z: MUG.z, r: MUG.r, h: MUG.high },
        { ...SHAKER, r: 9, h: 30 },
        { ...JAR, r: 9, h: 22 },
        // The cereal box, across its corner.
        ...[-12, 0, 12].map((k) => ({
          x: BOX.x + k * 0.7,
          z: BOX.z - k * 0.7,
          r: 7,
          h: 52,
        })),
      ],
      sets: [
        { x: PLATES.x, z: PLATES.z, toys: stack("pizza", 13, 1.4) },
        { x: -52, z: 112, toys: pyramid("crate", 4, 5) },
        { x: -14, z: -56, toys: line("domino", 9, 7.2, 0.5) },
        { x: -128, z: 10, toys: pyramid("barrel", 4, 5.6) },
        { x: 62, z: 14, toys: ring("melon", 7, 8) },
        { x: -40, z: -130, toys: line("tyre", 7, 8) },
        { x: -58, z: 66, toys: ring("gnome", 6, 8) },
        { x: 126, z: -112, toys: ring("gnome", 4, 6) },
      ],
      start: { x: 0, z: 0, yaw: 0 },
      flag: null,
      hides: [[0, 0]],
      arches: [
        arch(1, 24, 128),
        arch(2, -132, 82),
        arch(3, -128, -42),
        arch(4, -60, -118),
        arch(5, 22, -136),
        arch(6, 100, -138),
      ],
      doors: [
        { to: "home", x: -20, z: -84, yaw: -1.5708 },
        { to: "next", x: 60, z: 134, yaw: 1.5708 },
      ],
      plinth: { x: 0, z: 22 },
      bits,
      live(s) {
        const { d } = s;
        // ---- The toaster: up, over the table, and down in the middle.
        if (stepToaster(toaster, s) && toaster.heldT > 1.2) {
          letGo(toaster, s);
          const to = { x: -44 + 18 * s.roll(), y: 0, z: 14 * s.roll() - 34 };
          toss(d, to, 96);
          slices.forEach((b, i) => {
            const side = i ? 14 : -14;
            throwSlice(
              b,
              { x: toaster.x, y: toaster.high, z: toaster.z },
              { x: to.x + side, y: 0, z: to.z - side },
              94 + 8 * i,
              2 + i
            );
          });
        }
        for (const b of slices) {
          if (b.isDown) continue;
          b.vy -= 52 * STEP;
          b.x += b.vx * STEP;
          b.y += b.vy * STEP;
          b.z += b.vz * STEP;
          b.turn += b.turnV * STEP;
          const y = s.r.world.ground(b.x, b.z) + 0.4;
          if (b.y > y || b.vy > 0) continue;
          b.y = y;
          b.turn = 0;
          b.isDown = true;
          s.tell("flop", b, 0.5);
        }

        // ---- The spoon: on its bowl, and off she goes.
        if (spoon.t >= 0) spoon.t = spoon.t > 3 ? -1 : spoon.t + STEP;
        else if (!d.isAir && Math.hypot(d.x - spoon.x, d.z - spoon.z) < 6.5) {
          spoon.t = 0;
          s.tell("spoon", spoon, 1);
          toss(d, { x: BUTTER.x + 8, y: 5, z: BUTTER.z }, 88);
        }

        // ---- Milk and jam.
        const isMilky =
          !d.isAir && Math.hypot(d.x - MUESLI.x, d.z - MUESLI.z) < MUESLI.r - 8;
        if (isMilky && !wasMilky) s.tell("splash", d, 0.6);
        wasMilky = isMilky;
        const isJam = inJam(d);
        if (isJam) {
          bits.jam = 1;
          const k = Math.exp(-1.1 * STEP);
          d.vx *= k;
          d.vz *= k;
          if (!wasJam) {
            s.tell("squelch", d, 0.8);
            s.say(PLACE.jam);
          }
        } else if (!d.isAir) bits.jam = Math.max(0, bits.jam - STEP / 7);
        wasJam = isJam;

        // ---- He breathes in, and everything goes that way; and out.
        const was = giant.t;
        giant.t = (giant.t + STEP) % SNORE;
        const g = giant.t;
        giant.breath =
          g < 3.4
            ? -smooth(0, 0.5, g) * smooth(3.4, 2.9, g)
            : g > 4 && g < 6.6
              ? smooth(4, 4.2, g) * smooth(6.6, 5.6, g)
              : 0;
        const dx = GIANT.x - d.x;
        const dz = GIANT.z - d.z;
        const far = Math.hypot(dx, dz);
        const way = Math.abs(turnTo(Math.atan2(dz, dx), 0));
        const feels = smooth(150, 70, far) * smooth(0.75, 0.3, way);
        if (was < 0.1 && g >= 0.1 && far < 210)
          s.tell("snore", { x: 128, y: 16, z: 0 }, 0.3 + 0.7 * feels);
        if (was < 4 && g >= 4 && far < 210) {
          s.tell("blow", { x: 124, y: 12, z: 0 }, 0.3 + 0.7 * feels);
          if (feels > 0.3) s.say(PLACE.snore);
        }
        if (feels > 0.02 && !d.ride) {
          const push =
            giant.breath < 0 ? 15 * -giant.breath : -72 * giant.breath;
          d.vx += (dx / far) * push * feels * STEP;
          d.vz += (dz / far) * push * feels * STEP;
          if (giant.breath > 0.8 && feels > 0.5 && !d.isAir)
            flick(d, d.vx - 26, 20, d.vz);
        }

        // ---- The cat thinks she is a mouse.
        if (paw.t < 0) {
          paw.y += (90 - paw.y) * ease(3, STEP);
          paw.wait -= STEP;
          const pace = Math.hypot(d.vx, d.vz);
          if (paw.wait > 0 || pace < 12 || d.isAir || far < 90) return;
          paw.t = 0;
          // Just ahead of her: it never lands on anybody.
          paw.x = clamp(d.x + d.vx * 1.05, -T + 8, T - 8);
          paw.z = clamp(d.z + d.vz * 1.05, -T + 8, T - 8);
          const isX = Math.abs(paw.x) > Math.abs(paw.z);
          paw.yaw = isX
            ? paw.x > 0
              ? 0
              : Math.PI
            : paw.z > 0
              ? Math.PI / 2
              : -Math.PI / 2;
          return;
        }
        const p = paw.t;
        paw.t += STEP;
        const foot = s.r.world.ground(paw.x, paw.z);
        paw.y =
          p < 0.75
            ? foot + 60 - 22 * smooth(0, 0.5, p)
            : p < 0.95
              ? foot + 38 * (1 - (p - 0.75) / 0.2)
              : p < 2.1
                ? foot
                : foot + 90 * smooth(2.1, 3, p);
        if (p < 0.95 && paw.t >= 0.95) {
          s.tell("paw", { x: paw.x, y: foot, z: paw.z }, 1);
          s.say(PLACE.paw);
          const off = Math.hypot(d.x - paw.x, d.z - paw.z);
          if (off < 34) {
            const a = Math.atan2(d.z - paw.z, d.x - paw.x);
            flick(d, Math.cos(a) * 34, 34, Math.sin(a) * 34);
          }
        }
        if (paw.t < 3) return;
        paw.t = -1;
        paw.wait = 13 + 8 * s.roll();
      },
    },
    seed
  );
}
