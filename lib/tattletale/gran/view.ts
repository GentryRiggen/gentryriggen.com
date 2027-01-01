import { roomAt, roomOf } from "../house/space";
import { kidRoom } from "../kid";
import { KINDS } from "../kinds";
import type {
  Door,
  House,
  Known,
  Mind,
  Night,
  Place,
  Print,
  Round,
  RoomId,
} from "../types";

/**
 * All that Gran has to go on: the room she is in, as it looks from there, and
 * what is in her head. Everything she decides is decided from this, so she
 * can't cheat (gran/__tests__/fair.test.ts).
 */
export interface GranView {
  house: House;
  night: Night;
  /** Seconds into the round. */
  t: number;
  room: RoomId;
  at: Place;
  face: 1 | -1;
  /** Things in the room. You are among them, and nothing says which. */
  things: readonly Known[];
  openDoors: readonly Door[];
  prints: readonly Print[];
  dog: { x: number; isWagging: boolean } | null;
  mind: Mind;
}

/** What looks like a thing, you included. */
export function looksLike(r: Round): Known[] {
  const { kid } = r;
  // What is in your arms stands nowhere.
  const out: Known[] = r.things
    .filter((t) => t.key !== kid.carrying)
    .map(({ key, kind, f, x, isLit, isUp, spot }) => ({
      key,
      kind,
      f,
      x,
      isUp,
      spot,
      isLit,
    }));
  if (kid.as && !kid.at.link)
    out.push({
      key: r.things.length,
      kind: kid.as,
      f: kid.at.f,
      x: kid.at.x,
      isUp: kid.isUp,
      spot: kid.spot,
      isLit: Boolean(KINDS[kid.as].isLight),
    });
  return out;
}

export function granView(r: Round, room?: RoomId): GranView {
  const { house, gran } = r;
  const here = room ?? roomAt(house, gran.at).id;
  const isHere = (p: Place) => roomAt(house, p).id === here;
  const inHere = house.rooms.find((o) => o.id === here)!;
  return {
    house,
    night: r.night,
    t: r.tick / 30,
    room: here,
    at: { f: gran.at.f, x: gran.at.x },
    face: gran.at.face,
    things: looksLike(r).filter(isHere),
    openDoors: house.doors.filter(
      (d, i) =>
        r.doors[i].isOpen &&
        d.f === inHere.f &&
        (d.x === inHere.x0 || d.x === inHere.x1)
    ),
    prints: r.prints.filter(isHere),
    dog:
      r.dog && !r.dog.at.link && isHere(r.dog.at)
        ? { x: r.dog.at.x, isWagging: r.dog.isWagging }
        : null,
    mind: gran.mind,
  };
}

/** In front of her, in her room. Behind her back anything goes. */
function inSight(r: Round): boolean {
  const { gran, kid, house } = r;
  const room = roomOf(house, kid.at);
  if (room === null || room !== roomOf(house, gran.at)) return false;
  const gap = kid.at.x - gran.at.x;
  return Math.abs(gap) < 0.5 || Math.sign(gap) === gran.at.face;
}

/** She sees you, as you. */
export const seesKid = (r: Round): boolean =>
  (r.kid.as === null || r.kid.fold > 0) && inSight(r);

/** She sees a thing move that shouldn't. */
export const seesStir = (r: Round): boolean =>
  r.kid.as !== null && r.kid.fold === 0 && r.kid.isMoving && inSight(r);

/** How far off she is from where you hide. */
export function gapTo(r: Round): number {
  const { gran, kid, house } = r;
  if (gran.at.link || kid.at.link || gran.at.f !== kid.at.f) return 99;
  if (roomAt(house, gran.at).id !== kidRoom(r)) return 99;
  return Math.abs(gran.at.x - kid.at.x);
}
