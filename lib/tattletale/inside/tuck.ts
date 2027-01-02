import { between, next, shuffled, type Rng } from "../rng";
import { fitOf } from "./belong";
import { othersOf, reachOf } from "./solid";
import { settle } from "./place";
import { spiesFor } from "./photo";
import type { KindId, Pose, Room } from "./types";

interface Stands {
  key: number;
  kind: KindId;
  pose: Pose;
}

/**
 * Somebody to look for, when nobody else is there: one of tonight's things,
 * put where it could well belong. Good, and not perfect.
 */
export function tuckIn(
  room: Room,
  things: readonly Stands[],
  key: number,
  hand: readonly KindId[],
  dice: Rng
): { be: KindId; stand: Pose } | null {
  let best: { be: KindId; stand: Pose } | null = null;
  let most = 0;
  const others = othersOf(room, things, key);
  for (const be of shuffled(dice, hand).slice(0, 5))
    for (const t of shuffled(dice, things).slice(0, 9)) {
      if (t.key === key) continue;
      const side = next(dice) < 0.5 ? -1 : 1;
      const gap =
        reachOf(room, be).hx +
        reachOf(room, t.kind).hx +
        between(dice, 0.02, 0.3);
      const want = {
        ...t.pose,
        x: t.pose.x + Math.cos(t.pose.turn) * gap * side,
        z: t.pose.z - Math.sin(t.pose.turn) * gap * side,
        turn: t.pose.turn + between(dice, -0.15, 0.15),
      };
      const stand = settle(room, others, be, want);
      if (!stand || Math.hypot(stand.x - want.x, stand.z - want.z) > 0.25)
        continue;
      const me = { key, kind: be, pose: stand };
      const all = [...things.filter((o) => o.key !== key), me];
      const fit = fitOf(room, all, me).all;
      const isSeen = (spiesFor(room, all, key)[0]?.shown ?? 0) > 0.25;
      const score = fit * between(dice, 0.75, 1) * (isSeen ? 1 : 0.4);
      if (score <= most) continue;
      most = score;
      best = { be, stand };
    }
  return best;
}
