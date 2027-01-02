import { between, next } from "../../../rng";
import { settle } from "../../place";
import { LEVELS } from "../../seeking";
import { othersOf, reachOf } from "../../solid";
import type { KindId, Pose } from "../../types";
import type { Hides, HidesAbout } from "../types";
import { creep, newCreeper } from "./creeper";
import { HALL } from "./hall";
import { QUIET } from "./sneak";

/**
 * Who is after your bone when you are Bones: one thing more in a row at the
 * far end from it. It goes only while you look somewhere else, and the better
 * you are at it, the quicker it is to stop and the less there is to hear.
 */
const WEST = 7;

export function somebody({
  things,
  key,
  hand,
  dice,
  seeking: { level, last },
}: HidesAbout): Hides {
  const k = (level - 1) / (LEVELS - 1);
  const c = newCreeper({
    stops: 0.75 - 0.55 * k,
    starts: 0.9 - 0.5 * k,
    pace: 1 - (1 - QUIET * 0.95) * Math.min(1, k * 1.3),
    shy: 1.1,
    lane: next(dice) < 0.5 ? 0 : 1,
  });
  const calm = 4.5 - 2.7 * k;
  const nerves = { s: Math.floor(next(dice) * 2 ** 31) };
  let isBold = false;
  let turn = between(nerves, 2, 2 + calm);
  return {
    ...among(things, key, hand, dice, last?.be),
    act: (seen, dt) => {
      if (seen.phase !== "seek") return {};
      // It loses its nerve now and then, and stands a while.
      turn -= dt;
      if (turn < 0) {
        isBold = !isBold;
        turn = isBold ? between(nerves, 2.2, 4.2) : between(nerves, 1, calm);
      }
      const input = creep(seen, c, dt);
      return isBold ? input : { walk: [0, 0] };
    },
  };
}

/** Beside one of its own sort, on the floor, and not what it was last time. */
function among(
  things: HidesAbout["things"],
  key: number,
  hand: readonly KindId[],
  dice: HidesAbout["dice"],
  last: KindId | undefined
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
  const fresh = all.filter((a) => a.be !== last);
  const from = fresh.length ? fresh : all;
  return (
    from[Math.floor(next(dice) * from.length)] ?? {
      be: hand[0],
      stand: HALL.start,
    }
  );
}
