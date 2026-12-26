import { WRECK_IDS } from "../ships";
import type { ShipId, ShipSpec, WreckId } from "../ships/types";
import { sampleTrack, type SimTrack } from "../sim/track";
import { shipToEarth } from "../walk/slope";

/**
 * The people getting away in her lifeboats (design 2026-12-25), pure: who
 * waits by which boat and when each steps in, from the shown time and her
 * track alone, so a scrub, a replay, slow motion and the film all show the
 * same night. The scene (`components/shipwreck/scene/BoatPeople.tsx`) seats
 * them in the boats as they are drawn.
 *
 * The rules (they are the point of it): nobody is shown hurt or left behind.
 * (Those who come off her into the water, and are all picked up, are
 * `splash.ts`.) A boat's people wait by it only while her deck there is
 * near level and high over the sea, every one of them is in the boat before
 * it moves, and once the last boat has gone none of them is on her decks. Fewer
 * are shown than really sailed, so nothing on screen counts anyone.
 */

/**
 * Ships with nobody shown aboard, as the ship or as the story: war graves,
 * ships lost with people and no boats, and museums. The
 * $1 Yacht has her own five people (`leaky/people.ts`).
 */
export const NO_PEOPLE: readonly WreckId[] = [
  "arizona",
  "lexington",
  "fitzgerald",
  "vasa",
  "normandie",
  "elizabeth",
  "mary",
  "winterhaven",
];

/** Whether people are ever shown getting away from her in this story. */
export function showsPeople(ship: ShipId, story: WreckId): boolean {
  return !NO_PEOPLE.includes(ship as WreckId) && !NO_PEOPLE.includes(story);
}

/** Every story that shows them (the parent lines, the tests). */
export const PEOPLE_STORIES: readonly WreckId[] = WRECK_IDS.filter(
  (id) => !NO_PEOPLE.includes(id)
);

/** The steepest her deck may lie under anyone's feet (degrees). */
export const DECK_LIMIT_DEG = 8;
/** The lowest a deck they stand on may be over the sea (m). */
export const DECK_LIMIT_M = 2;
/** The steepest she may lie while a boat goes down with people in it. */
const LOWER_LIMIT_DEG = 50;

/** Shown seconds before its lowering: its people come, then step in. */
export const GATHER_S = 260;
export const BOARD_S = 90;
/** The last is sitting down this long before it moves. */
const READY_S = 6;
/** One person's step from the deck to a seat (s). */
export const STEP_S = 5;
/** Coming to the boat from inboard (s). */
export const ARRIVE_S = 8;
/** Swung out and lowered (the scene's: `SWING_S` + `LOWER_S`). */
const AWAY_S = 140;

/** The bits of a boat's recipe the plan reads (`BoatRecipe`). */
export interface PeopleBoat {
  index: number;
  kind: "lifeboat" | "cutter" | "collapsible";
  side: "port" | "starboard" | "centre";
  x: number;
  y: number;
  z: number;
  length: number;
  beam: number;
  depth: number;
  deckZ: number;
  hasDavits: boolean;
  gantry?: number;
  recess?: true;
}

export interface BoatPeoplePlan {
  index: number;
  /** When it starts down (shown s). */
  tb: number;
  /** When its people start to come to it; null: nobody waits on her deck. */
  gatherT: number | null;
  /** When the first steps in. */
  boardT: number;
  /**
   * Stowed under another boat (the Britannic's stacks): nobody can get in
   * where it stands, so its people are in it once it swings clear.
   */
  isUnder: boolean;
}

/**
 * A boat nobody is shown in: a raft, or a collapsible stowed up on a
 * deckhouse roof (the Titanic's A and B, washed off her, never lowered).
 */
export function isEmptyBoat(b: PeopleBoat): boolean {
  if (b.side === "centre") return true;
  return (
    b.kind === "collapsible" &&
    !b.hasDavits &&
    b.gantry === undefined &&
    b.z - b.deckZ > 1.6
  );
}

/** Her tilt at a frame: the steeper of her list and her trim (degrees). */
export function tiltDeg(pitch: number, roll: number): number {
  const lean = Math.acos(
    Math.max(-1, Math.min(1, Math.cos(pitch) * Math.cos(roll)))
  );
  return (lean * 180) / Math.PI;
}

/** The body a boat at ship-frame x rides on at `t`. */
function bodyFor(track: SimTrack, t: number, x: number) {
  const f = sampleTrack(track, t);
  if (f.bodies.length === 1 || track.breakX === null) return f.bodies[0];
  const part = x > track.breakX ? "bow" : "stern";
  return f.bodies.find((b) => b.part === part) ?? f.bodies[0];
}

/**
 * Who gets away in each boat her run lowers, or null for a ship (or story)
 * that shows nobody. `ride`: the boat the player got in goes when they did,
 * its people aboard already. A boat whose lowering the run has not reached
 * yet is left out until it has. `scene`: boats lowered with no event.
 */
export function boatPeoplePlan(
  track: SimTrack | null,
  ship: ShipId,
  story: WreckId,
  boats: readonly PeopleBoat[],
  ride: { index: number; at: number } | null = null,
  scene: ShipSpec["sceneBoats"] = undefined
): BoatPeoplePlan[] | null {
  if (!track || track.frames.length === 0 || !showsPeople(ship, story))
    return null;
  const out: BoatPeoplePlan[] = [];
  const last = track.frames[track.frames.length - 1].t;
  const first = track.frames[0].t;
  const done = new Set<number>();
  /** Boats gone by the event looked at (they come in order). */
  const gone = new Set<number>();
  for (const e of [...loweringsOf(scene), ...track.events]) {
    if (e.kind !== "boat-lowered" || e.index === undefined) continue;
    if (done.has(e.index)) continue;
    const boat = boats[e.index];
    if (!boat || isEmptyBoat(boat)) continue;
    done.add(e.index);
    const isRide = ride?.index === e.index;
    const tb = isRide ? ride!.at : e.t;
    if (last < tb) continue;
    gone.add(e.index);
    // A boat that could not get away safely is shown with nobody in it.
    if (!canLower(track, boat, tb, last)) continue;
    const boardT = tb - BOARD_S;
    const from = Math.max(first, 0, tb - GATHER_S);
    const isUnder = boats.some(
      (o) =>
        o.index !== boat.index &&
        Math.abs(o.x - boat.x) < 1 &&
        Math.abs(o.y - boat.y) < 1 &&
        o.z > boat.z + 0.5 &&
        !gone.has(o.index)
    );
    const waits =
      !isRide &&
      !isUnder &&
      from <= boardT - ARRIVE_S &&
      isDeckSafe(track, boat, from, tb - READY_S);
    out.push({
      index: e.index,
      tb,
      gatherT: waits ? from : null,
      boardT,
      isUnder,
    });
  }
  return out;
}

/** The boats the scene alone lowers (`ShipSpec.sceneBoats`), as events. */
function loweringsOf(scene: ShipSpec["sceneBoats"]) {
  return (scene ?? []).map((b) => ({
    kind: "boat-lowered" as const,
    t: b.t,
    index: b.index,
  }));
}

function canLower(
  track: SimTrack,
  boat: PeopleBoat,
  tb: number,
  last: number
): boolean {
  for (let s = 0; s <= AWAY_S; s += 20) {
    const t = Math.min(last, tb + s);
    const pose = bodyFor(track, t, boat.x);
    if (tiltDeg(pose.pitch, pose.roll) > LOWER_LIMIT_DEG) return false;
    // Still over the sea until it is well on its way down.
    if (s <= AWAY_S * 0.6 && shipToEarth(pose, [boat.x, boat.y, boat.z])[2] < 0)
      return false;
  }
  return true;
}

/** Whether her deck by the boat is safe to stand on from `a` to `b`. */
export function isDeckSafe(
  track: SimTrack,
  boat: PeopleBoat,
  a: number,
  b: number
): boolean {
  for (let t = a; ; t = Math.min(b, t + 10)) {
    const pose = bodyFor(track, t, boat.x);
    if (tiltDeg(pose.pitch, pose.roll) > DECK_LIMIT_DEG) return false;
    if (shipToEarth(pose, [boat.x, boat.y, boat.deckZ])[2] < DECK_LIMIT_M)
      return false;
    if (t >= b) return true;
  }
}

/** What one of a boat's people is doing. */
export interface BoatPersonState {
  where: "none" | "deck" | "stepping" | "boat";
  /** 0..1 through coming to the boat (deck) or stepping in (stepping). */
  u: number;
}

/** Person `k` of `n` of a boat, at the shown time `t`. */
export function boatPersonAt(
  plan: BoatPeoplePlan,
  k: number,
  n: number,
  t: number,
  out: BoatPersonState
): BoatPersonState {
  const spread = BOARD_S - READY_S - STEP_S;
  const stepT = plan.boardT + (spread * k) / Math.max(1, n - 1);
  if (t >= stepT + STEP_S) {
    out.where = "boat";
    out.u = 1;
    return out;
  }
  if (t >= stepT) {
    out.where = "stepping";
    out.u = (t - stepT) / STEP_S;
    return out;
  }
  // They come in ones and twos.
  const comes =
    plan.gatherT === null
      ? Infinity
      : plan.gatherT +
        ((plan.boardT - ARRIVE_S - plan.gatherT) * ((k * 7) % n)) / n;
  if (t < comes) {
    out.where = "none";
    out.u = 0;
    return out;
  }
  out.where = "deck";
  out.u = Math.min(1, (t - comes) / ARRIVE_S);
  return out;
}

/** A place in a boat: along (+ to her bow) and across (+ to starboard, as
 *  three's z), the way they face, and what they do. */
export interface BoatSeat {
  x: number;
  z: number;
  /** 0 facing her bow, π her stern. */
  yaw: number;
  /** +1 / −1: rows an oar out over that side; 0: sits. */
  oar: -1 | 0 | 1;
  /** Holds the tiller. */
  helm: boolean;
}

/** The rider's eyes are in the middle of the boat: nobody this near them. */
export const RIDER_CLEAR_M = 1.15;

function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * A boat's seats, first the rowers and the helm, then the rest spread along
 * it, so a boat shown with fewer people still looks right.
 */
export function boatSeats(
  boat: Pick<PeopleBoat, "index" | "length" | "beam">,
  max: number,
  { rows = true, ridden = false } = {}
): BoatSeat[] {
  const seats: BoatSeat[] = [];
  // Half her width inside at x (her shape: `boatGeometry`).
  const half = (x: number) => {
    const t = Math.abs((2 * x) / boat.length);
    return (
      (boat.beam / 2) * Math.pow(Math.max(0, 1 - Math.pow(t, 2.2)), 0.6) * 0.84
    );
  };
  const reach = boat.length * 0.37;
  const helm: BoatSeat = { x: -reach, z: 0.12, yaw: 0, oar: 0, helm: true };
  const rowers: BoatSeat[] = [];
  const others: BoatSeat[] = [];
  const pitch = rows ? 0.98 : 0.86;
  const count = Math.floor((2 * reach - 0.9) / pitch);
  const from = -reach + 1 + (2 * reach - 0.9 - count * pitch) / 2;
  for (let r = 0; r <= count; r += 1) {
    const x = from + r * pitch;
    if (x > reach) break;
    const w = half(x) - 0.27;
    const isRow = rows && r % 2 === 1;
    if (isRow) {
      const side = r % 4 === 1 ? 1 : -1;
      rowers.push({ x, z: -side * 0.18, yaw: Math.PI, oar: side, helm: false });
      continue;
    }
    const across = w > 1.05 ? 4 : w > 0.62 ? 3 : w > 0.25 ? 2 : 1;
    for (let k = 0; k < across; k += 1) {
      const z = across === 1 ? 0 : -w + (2 * w * k) / (across - 1);
      const j = hash(boat.index * 31 + r, k);
      const turnIn = Math.sign(z) * (0.12 + j * 0.45);
      others.push({
        x: x + (j - 0.5) * 0.16,
        z: z + (hash(boat.index, r * 7 + k) - 0.5) * 0.1,
        // Turned a little in, so their knees are inside the boat.
        yaw: x > 0.4 ? Math.PI - turnIn : turnIn,
        oar: 0,
        helm: false,
      });
    }
  }
  // The rest, spread out: every fifth first, and so on.
  const spread: BoatSeat[] = [];
  for (let s = 0; s < 5; s += 1)
    for (let i = s; i < others.length; i += 5) spread.push(others[i]);
  seats.push(...rowers, helm, ...spread);
  // (Further in a long boat: they are looking past them at her.)
  const clearM = Math.max(RIDER_CLEAR_M, Math.min(1.9, boat.length * 0.18));
  const clear = ridden
    ? seats.filter((s) => Math.hypot(s.x, s.z) > clearM)
    : seats;
  return clear.slice(0, max);
}

/**
 * Where person `k` waits on her deck by the boat: metres along the boat
 * from its middle, and inboard from its side (kept within `roomM`).
 */
export function waitingSpot(
  boat: Pick<PeopleBoat, "index" | "length">,
  k: number,
  n: number,
  roomM: number
): { along: number; inboard: number; turn: number } {
  const isTwoDeep = roomM > 1.35 && n > 4;
  const row = isTwoDeep ? k % 2 : 0;
  const per = isTwoDeep ? Math.ceil(n / 2) : n;
  const i = isTwoDeep ? Math.floor(k / 2) : k;
  const span = Math.min(boat.length * 0.8, per * 0.75);
  const j = hash(boat.index * 13 + 3, k);
  return {
    along:
      (per > 1 ? (i / (per - 1) - 0.5) * span : 0) +
      (row ? 0.3 : 0) +
      (j - 0.5) * 0.25,
    inboard: Math.min(roomM - 0.3, 0.5 + row * 0.75 + j * 0.12),
    turn: (hash(boat.index + 5, k) - 0.5) * 1.3,
  };
}
