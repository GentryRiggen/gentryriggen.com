import { roomAt, roomOf } from "../house/space";
import { isHid, kidRoom } from "../kid";
import { KINDS } from "../kinds";
import { driftSince, isSliding } from "../swell";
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
  SpotId,
  SpotKind,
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
  /** How far the sea may have taken things since she last saw this room. */
  drift: readonly [number, number];
  /** Under a curtain that swung out just now: somebody's feet. */
  feet: SpotId | null;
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
    drift: driftSince(r.sea?.rolls ?? [], gran.mind.looked[here] ?? -1),
    feet: feetIn(r),
    mind: gran.mind,
  };
}

/** These hang, and swing out from the wall in a roll. */
const HANGS: ReadonlySet<SpotKind> = new Set([
  "curtain",
  "coats",
  "sail",
  "flags",
  "bath",
]);
const FEET = 3.4;

/** As yourself behind a curtain, in a roll, and she is looking that way. */
function feetIn(r: Round): SpotId | null {
  const { kid, gran, house, night } = r;
  if (!night.hasFeet || kid.as || !kid.spot || !isSliding(r)) return null;
  const spot = house.spots.find((s) => s.id === kid.spot)!;
  return HANGS.has(spot.kind) &&
    Math.abs(kid.at.x - gran.at.x) < FEET &&
    inSight(r)
    ? spot.id
    : null;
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
  (!isHid(r) || r.kid.fold > 0) && inSight(r);

/** She sees a thing move that shouldn't. */
export const seesStir = (r: Round): boolean =>
  r.kid.as !== null &&
  r.kid.fold === 0 &&
  r.kid.isMoving &&
  inSight(r) &&
  !isBySea(r);

/** You shuffle the way that everything slides: who could tell? */
const isBySea = (r: Round): boolean =>
  isSliding(r) && r.sea!.roll!.way === r.kid.at.face;

/** She is looking at you, and blames the sea. */
export const blamesSea = (r: Round): boolean =>
  r.kid.as !== null &&
  r.kid.fold === 0 &&
  r.kid.isMoving &&
  isBySea(r) &&
  inSight(r);

/** How far off she is from where you hide. */
export function gapTo(r: Round): number {
  const { gran, kid, house } = r;
  if (gran.at.link || kid.at.link || gran.at.f !== kid.at.f) return 99;
  if (roomAt(house, gran.at).id !== kidRoom(r)) return 99;
  return Math.abs(gran.at.x - kid.at.x);
}
