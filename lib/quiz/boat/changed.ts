import type { SkillId } from "../types";
import type { KidBoat, KidRoom } from "./view";

// What a child may change about their boat themselves, as it is from then on.
// Until it is fetched again, this is what they see.

export type Wish = "wake" | "ask";

/** There is none to ask for now, whatever it looked like. */
export const withoutAsking = (boat: KidBoat, id: SkillId): KidBoat => ({
  ...boat,
  rooms: { ...boat.rooms, [id]: { ...boat.rooms[id], mayAsk: false } },
});

export function changed(boat: KidBoat, wish: Wish, id: SkillId): KidBoat {
  const { rooms } = boat;
  if (wish === "wake") {
    const awake: KidRoom = { ...rooms[id], isResting: false };
    return { ...boat, rooms: { ...rooms, [id]: awake } };
  }
  // One at a time: the one before may be asked for again.
  const others = Object.fromEntries(
    Object.entries(rooms).map(([one, room]) => [
      one,
      room.isAsked ? { ...room, isAsked: false, mayAsk: true } : room,
    ])
  ) as KidBoat["rooms"];
  const asked: KidRoom = { ...rooms[id], isAsked: true, mayAsk: false };
  return { ...boat, rooms: { ...others, [id]: asked }, next: id };
}
