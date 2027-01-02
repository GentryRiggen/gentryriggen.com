import { newState, type Rules, rulesFor, seenBy, step, STEP } from "../inside";
import { wrap } from "../inside/place";
import { isKindIn, isPlace, placeOf } from "../inside/places";
import type {
  Gaze,
  Happened,
  Input,
  Mark,
  Player,
  Pose,
  Seen,
  State,
  Thing,
} from "../inside/types";
import { type Json, type Netted, PLAYER_IDS, type PlayerId } from "./types";

/**
 * The real rooms, as the wire plays them (lib/tattletale/inside has the rules,
 * and decides in `seenBy` what each device is told). In there players are
 * counted from nought without a gap; at the table a seat can be empty, so
 * every player's number is the table's here, and is changed on the way in and
 * out.
 */

export interface InsideState {
  /** Whose seat each of its players is in. */
  who: PlayerId[];
  s: State;
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && Math.abs(v) < 1e6;
const isText = (v: unknown): v is string =>
  typeof v === "string" && v.length <= 40;
const isOrNull = (v: unknown, is: (v: unknown) => boolean) =>
  v === null || is(v);

const isPose = (v: unknown): v is Pose =>
  isObject(v) && [v.x, v.y, v.z, v.turn].every(isNumber) && isText(v.on);
const isGaze = (v: unknown): v is Gaze =>
  isObject(v) && [v.x, v.y, v.z, v.turn, v.tilt].every(isNumber);
const isShare = (v: unknown) => isNumber(v) && v >= 0 && v <= 1;
const WHYS = [
  "color",
  "showing",
  "ground",
  "alone",
  "turned",
  "line",
  "gap",
  "none",
];
const isMark = (v: unknown): v is Mark =>
  isObject(v) &&
  [v.seen, v.out, v.belongs].every(isShare) &&
  isNumber(v.total) &&
  v.total >= 0 &&
  v.total <= 100 &&
  [1, 2, 3, 4, 5].includes(v.name as number) &&
  WHYS.includes(v.why as string);
const isThing = (v: unknown, where: string): v is Thing =>
  isObject(v) && isNumber(v.key) && isKindIn(where, v.kind) && isPose(v.pose);
/** What the place has of its own, as that place says it should be. */
const isExtra = (v: unknown, where: string) =>
  v === undefined || placeOf(where).isExtra?.(v) === true;
const isPlayer = (v: unknown): v is Player =>
  isObject(v) &&
  (v.role === "hide"
    ? isNumber(v.key) && isOrNull(v.mark, isMark) && isNumber(v.noises)
    : v.role === "seek" && isGaze(v.eye) && isNumber(v.pokes));
const isSeat = (v: unknown): v is PlayerId => PLAYER_IDS.includes(v as never);
const isSome = (v: unknown, most: number, is: (v: unknown) => boolean) =>
  Array.isArray(v) && v.length <= most && v.every(is);

const two = (v: unknown, least: number, most: number) =>
  Array.isArray(v) && v.length === 2 && v.every(isNumber)
    ? (v.map((n: number) => Math.max(least, Math.min(most, n))) as [
        number,
        number,
      ])
    : null;

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const swing = (a: number, b: number, k: number) => wrap(a + wrap(b - a) * k);
const mixGaze = (a: Gaze, b: Gaze, k: number): Gaze => ({
  x: mix(a.x, b.x, k),
  y: mix(a.y, b.y, k),
  z: mix(a.z, b.z, k),
  turn: swing(a.turn, b.turn, k),
  tilt: mix(a.tilt, b.tilt, k),
});
/** From one shelf to another it goes at once, and not through the board. */
const mixThing = (a: Thing | undefined, b: Thing, k: number): Thing =>
  !a || a.kind !== b.kind || a.pose.on !== b.pose.on
    ? b
    : {
        ...b,
        pose: {
          ...b.pose,
          x: mix(a.pose.x, b.pose.x, k),
          z: mix(a.pose.z, b.pose.z, k),
          turn: swing(a.pose.turn, b.pose.turn, k),
        },
      };

/** What somebody else may have done to us is only the maker's to say. */
function asTold(now: Player, before: Player): Player {
  if (now.role !== "hide" || before.role !== "hide") return now;
  const { isFound, looks, gazed, close, cheek } = before;
  return { ...now, isFound, looks, gazed, close, cheek };
}

export function insideGame(
  rules: Partial<Rules> = {},
  room = "real"
): Netted<InsideState, Input, Seen> {
  // For guessing where we'll be: a round with nobody else in it.
  const all = (id: string) => ({ ...rulesFor(id, "together"), ...rules });
  const alone = new Map<string, State>();
  const aloneIn = (id: string, role: Player["role"]) => {
    const name = `${id} ${role}`;
    const kept = alone.get(name);
    if (kept) return kept;
    const s = newState({ room: id, seed: 1, roles: [role], rules: all(id) });
    alone.set(name, s);
    return s;
  };

  return {
    ticks: Math.round(1 / STEP),
    idle: {},
    still: () => ({}),
    merge: (old, next) => {
      const { be, stand, mark, isReady, poke, isNoisy, look, turn } = old;
      const isDone = [be, stand, mark, isReady, poke].some(
        (v) => v !== undefined
      );
      if (isDone || isNoisy) return null;
      // A squeak is heard as it begins, so the quiet before it counts; and a
      // poke is in reach or not from where the walking before it ended.
      if (next.isNoisy || next.poke !== undefined) return null;
      // Where they look is said once; walking is said for as long as it lasts.
      return {
        ...(look && { look }),
        ...(turn !== undefined && { turn }),
        ...next,
      };
    },

    newState: (players, seeker, seed) => ({
      who: [...players],
      s: newState({
        room,
        seed,
        rules,
        roles: players.map((p) => (p === seeker ? "seek" : "hide")),
      }),
    }),

    step({ who, s }, inputs, dt) {
      const theirs: Partial<Record<PlayerId, Input>> = {};
      who.forEach((p, i) => (theirs[i as PlayerId] = inputs[p]));
      step(s, theirs, dt);
    },

    seenBy({ who, s }, player) {
      const seen = seenBy(s, who.indexOf(player) as PlayerId);
      const seat = <T extends { id: PlayerId }>(v: T) => ({
        ...v,
        id: who[v.id],
      });
      return {
        ...seen,
        me: player,
        hiders: seen.hiders.map(seat),
        seekers: seen.seekers.map(seat),
        happened: seen.happened.map((h): Happened =>
          "by" in h ? { ...h, by: who[h.by] } : h
        ),
      };
    },

    readInput(raw) {
      if (!isObject(raw)) return null;
      const { be, stand, mark, isReady, turn, isNoisy, poke } = raw;
      const out: Input = {};
      if (isKindIn(room, be)) out.be = be;
      if (isPose(stand)) {
        const { x, y, z, on } = stand;
        out.stand = { x, y, z, on, turn: stand.turn };
      }
      if (isMark(mark)) {
        const { seen, out: stands, belongs, total, name, why } = mark;
        out.mark = { seen, out: stands, belongs, total, name, why };
      }
      if (isReady === true) out.isReady = true;
      if (isNumber(turn)) out.turn = turn;
      if (typeof isNoisy === "boolean") out.isNoisy = isNoisy;
      if (isNumber(poke)) out.poke = poke;
      const walk = two(raw.walk, -1, 1);
      if (walk) out.walk = walk;
      const look = two(raw.look, -1e3, 1e3);
      if (look) out.look = look;
      return out;
    },

    isView: (raw): raw is Json & Seen =>
      isObject(raw) &&
      raw.v === 1 &&
      isText(raw.room) &&
      isPlace(raw.room) &&
      isExtra(raw.extra, raw.room) &&
      ["hide", "count", "seek", "over"].includes(raw.phase as string) &&
      isOrNull(raw.left, isNumber) &&
      isSeat(raw.me) &&
      isPlayer(raw.player) &&
      isSome(raw.things, 120, (t) => isThing(t, raw.room as string)) &&
      isSome(
        raw.hiders,
        4,
        (h) => isObject(h) && isSeat(h.id) && isNumber(h.key)
      ) &&
      isSome(
        raw.seekers,
        4,
        (s) => isObject(s) && isSeat(s.id) && isGaze(s.eye)
      ) &&
      isSome(raw.hand, 40, (k) => isKindIn(raw.room as string, k)) &&
      isOrNull(
        raw.hunch,
        (h) => isObject(h) && [h.x, h.z, h.far].every(isNumber)
      ) &&
      isSome(raw.happened, 60, (h) => isObject(h) && isNumber(h.n)),

    predict(view, _me, input, dt) {
      const before = view.player;
      // While a poke is made nobody moves; and what comes of one isn't ours to
      // guess, or a wrong one would look for a moment like somebody.
      if (before.role === "seek" && before.poking) return;
      const s: State = {
        ...aloneIn(view.room, before.role),
        phase: view.phase,
        // Not as it begins: what there is to see is only the maker's to work
        // out, and it is most of the work.
        since: 0.01,
        things: view.things,
        hand: view.hand,
        players: [before],
        happened: [],
        dice: { s: 1 },
      };
      const mine = { ...input };
      delete mine.poke;
      const told = { ...before };
      step(s, { 0: mine }, dt);
      view.player = asTold(s.players[0], told);
      if (view.player.role !== "seek") return;
      const { eye } = view.player;
      view.seekers = view.seekers.map((k) =>
        k.id === view.me ? { ...k, eye: { ...eye } } : k
      );
    },

    blend(a, b, k) {
      const was = new Map(a.things.map((t) => [t.key, t]));
      const eyes = new Map(a.seekers.map((s) => [s.id, s.eye]));
      const { player } = b;
      return {
        ...b,
        player:
          player.role === "seek" && a.player.role === "seek"
            ? { ...player, eye: mixGaze(a.player.eye, player.eye, k) }
            : player,
        things: b.things.map((t) => mixThing(was.get(t.key), t, k)),
        seekers: b.seekers.map((s) => {
          const from = eyes.get(s.id);
          return from ? { ...s, eye: mixGaze(from, s.eye, k) } : s;
        }),
      };
    },

    carry(from, into, me) {
      const { player } = from;
      const old = into.player;
      if (player.role !== old.role) return 0;
      // What was done to us is newest from the maker.
      into.player = asTold(player, old);
      if (player.role === "seek" && old.role === "seek") {
        into.seekers = into.seekers.map((s) =>
          s.id === me ? { ...s, eye: player.eye } : s
        );
        return Math.hypot(player.eye.x - old.eye.x, player.eye.z - old.eye.z);
      }
      if (player.role !== "hide") return 0;
      const mine = from.things.find((t) => t.key === player.key);
      const there = into.things.find((t) => t.key === player.key);
      if (!mine || !there) return 0;
      into.things = into.things.map((t) => (t === there ? mine : t));
      return mine.kind !== there.kind || mine.pose.on !== there.pose.on
        ? Infinity
        : Math.hypot(mine.pose.x - there.pose.x, mine.pose.z - there.pose.z);
    },

    isOver: (view) => view.phase === "over",
  };
}
