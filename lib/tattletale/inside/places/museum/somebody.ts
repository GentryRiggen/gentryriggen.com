import { between, next, type Rng } from "../../../rng";
import { settle } from "../../place";
import { type Hid, LEVELS } from "../../seeking";
import { othersOf, reachOf } from "../../solid";
import type { KindId, Pose, State } from "../../types";
import type { Act } from "../types";
import { creep, newCreeper } from "./creeper";
import { HALL } from "./hall";
import { QUIET } from "./sneak";

/**
 * Who is after your bone when you are Bones: one thing more in a row at the
 * far end from it. It goes only while you look somewhere else, and the better
 * you are at it, the quicker it is to stop and the less there is to hear.
 */
const WEST = 7;

export function prowl(dice: Rng, level: number): Act {
  const k = (level - 1) / (LEVELS - 1);
  const c = newCreeper({
    stops: 1.8 - 1.55 * k,
    starts: 0.9 - 0.5 * k,
    pace: 0.78 - (0.78 - QUIET * 0.95) * Math.min(1, k * 1.3),
    shy: 1.1,
    lane: next(dice) < 0.5 ? 0 : 1,
  });
  const calm = 8 - 5.4 * k;
  let isBold = false;
  let turn = between(dice, 2, 3.5);
  return (seen, dt) => {
    if (seen.phase !== "seek") return {};
    // It loses its nerve now and then, and stands a while.
    turn -= dt;
    if (turn < 0) {
      isBold = !isBold;
      turn = isBold ? between(dice, 2.2, 4.2) : between(dice, 1.5, calm);
    }
    const input = creep(seen, c, dt);
    return isBold ? input : { walk: [0, 0] };
  };
}

/** Beside one of its own sort, on the floor, and not what it was last time. */
export function among(
  { things, hand }: State,
  key: number,
  dice: Rng,
  last: Hid | null
): { be: KindId; stand: Pose } {
  const others = othersOf(HALL, things, key);
  const all: { be: KindId; stand: Pose }[] = [];
  for (const t of things) {
    const { kind: be, pose } = t;
    if (t.key === key || pose.on !== "floor" || pose.x > WEST) continue;
    if (!hand.includes(be) || be === "post") continue;
    const gap = reachOf(HALL, be).hx * 2 + between(dice, 0.1, 0.25);
    for (const side of [-1, 1]) {
      const stand = settle(HALL, others, be, {
        ...pose,
        x: pose.x + Math.cos(pose.turn) * gap * side,
        z: pose.z - Math.sin(pose.turn) * gap * side,
      });
      if (stand?.on === "floor") all.push({ be, stand });
    }
  }
  const fresh = all.filter((a) => a.be !== last?.be);
  const from = fresh.length ? fresh : all;
  return (
    from[Math.floor(next(dice) * from.length)] ?? {
      be: hand[0],
      stand: HALL.start,
    }
  );
}
