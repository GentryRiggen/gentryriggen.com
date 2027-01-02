import { middleOf, shownFrom } from "./sight";
import { partsOf } from "./solid";
import type { KindId, Pose, Room, Spy } from "./types";

/** Which of a seeker's places a photo of that is taken from. */

const NEAR = 0.75;

/** In the same room, not right on top of it, and the best view first. */
export function spiesFor(
  room: Room,
  things: readonly { key: number; kind: KindId; pose: Pose }[],
  key: number
): { spy: Spy; shown: number }[] {
  const me = things.find((t) => t.key === key)!;
  const mid = middleOf(room, me);
  const others = things.flatMap((t) =>
    t.key === key ? [] : partsOf(room, t.kind, t.pose)
  );
  const side = Math.sign(mid.x);
  return room.spies
    .filter(
      (s) =>
        (!room.isSplit || Math.sign(s.x) === side) &&
        Math.hypot(s.x - mid.x, s.z - mid.z) > NEAR
    )
    .map((spy) => ({
      spy,
      shown: shownFrom(room, spy, me.kind, me.pose, others),
    }))
    .sort((a, b) => b.shown - a.shown);
}
