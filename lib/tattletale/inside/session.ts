import { between, next, shuffled } from "../rng";
import type { KindId } from "../types";
import { settle, wrap } from "./place";
import { roomOf } from "./rooms";
import { asTurned, partsOf, wayOut } from "./solid";
import { middleOf, offGaze, shownFrom } from "./sight";
import { INDOORS } from "./sizes";
import type {
  Happened,
  Hider,
  Input,
  Player,
  PlayerId,
  Room,
  Rules,
  Seeker,
  Seen,
  State,
  Thing,
} from "./types";

/**
 * A round. `step` is the only thing that changes one, and it never looks at a
 * clock or rolls any dice but the round's own: the same inputs are the same
 * round, on whichever iPad.
 */

/** Seconds in a step. */
export const STEP = 1 / 30;
export const HAND = 10;

export const SOLO: Rules = {
  // Alone there is no hurry: getting it just so is what is fun.
  hide: null,
  count: 4,
  seek: 90,
  pokes: 5,
  noises: 1,
  hasHunch: true,
  walk: 1.05,
  eye: 1.45,
};
export const TOGETHER: Rules = {
  ...SOLO,
  hide: 45,
  hasHunch: false,
  walk: 1.5,
  eye: 1.1,
};

/** How near you have to be to poke it. */
export const ARM = 1.35;
const POKE = 1.15;
/** How fast you can turn while they look, in radians a second. */
const SWIVEL = 0.7;
const GIRTH = 0.2;
const KEEP = 24;
/** Right at you: as near the middle of what they see as that. */
const AT = 0.2;
const GAZE = 0.45;

export interface Setup {
  room: string;
  seed: number;
  /** Who does what, in the order of their ids. */
  roles: readonly Player["role"][];
  rules?: Partial<Rules>;
  /** What to be tonight, or it is dealt. */
  hand?: readonly KindId[];
}

export function newState({ room: id, seed, roles, rules, hand }: Setup): State {
  const room = roomOf(id);
  const dice = { s: seed };
  const all = { ...(roles.length > 1 ? TOGETHER : SOLO), ...rules };
  const hiders = roles.filter((r) => r === "hide").length;
  // Keys are shuffled, so that no number ever says which one is somebody.
  const keys = shuffled(
    dice,
    Array.from({ length: room.things.length + hiders }, (_, i) => i + 1)
  );
  const things: Thing[] = room.things.map((t, i) => ({
    key: keys[i],
    kind: t.kind,
    pose: { ...t.pose },
    isStirring: false,
    out: 0.3,
    isCleared: false,
  }));
  const dealt = hand ? [...hand] : shuffled(dice, INDOORS).slice(0, HAND);
  let n = room.things.length;
  const players = roles.map((role): Player => {
    if (role === "seek")
      return {
        role,
        eye: {
          x: room.door.x,
          y: all.eye,
          z: room.door.z,
          turn: room.door.turn,
          tilt: 0,
        },
        pokes: all.pokes,
        poking: null,
        found: 0,
      };
    const key = keys[n];
    n += 1;
    const kind = dealt[(n - room.things.length - 1) % dealt.length];
    const beside = hiders > 1 ? (n - room.things.length - 1) * 0.5 : 0;
    const start = { ...room.start, x: room.start.x + beside };
    things.push({
      key,
      kind,
      pose: settle(room, [], kind, start) ?? start,
      isStirring: false,
      out: 0.3,
      isCleared: false,
    });
    return {
      role,
      key,
      mark: null,
      isReady: false,
      isFound: false,
      noises: all.noises,
      wasNoisy: false,
      looks: 0,
      gazed: 0,
      close: null,
      cheek: 0,
    };
  });
  things.sort((a, b) => a.key - b.key);
  return {
    v: 1,
    room: room.id,
    rules: all,
    dice,
    t: 0,
    since: 0,
    phase: "hide",
    things,
    hand: dealt,
    players,
    hunch: null,
    happened: [],
    n: 0,
  };
}

type Without<T> = T extends unknown ? Omit<T, "n" | "t"> : never;

function tell(s: State, what: Without<Happened>): void {
  s.n += 1;
  s.happened.push({ ...what, n: s.n, t: s.t } as Happened);
  if (s.happened.length > KEEP) s.happened.shift();
}

const isHider = (p: Player): p is Hider => p.role === "hide";
const isSeeker = (p: Player): p is Seeker => p.role === "seek";
export const thingOf = (s: { things: Thing[] }, key: number): Thing =>
  s.things.find((t) => t.key === key)!;

/** The boxes of everything but that. */
export const othersOf = (things: readonly Thing[], key: number) =>
  things.flatMap((t) => (t.key === key ? [] : partsOf(t.kind, t.pose)));

/** The better the photo, the less she has to go on. */
const VAGUE: Readonly<Record<number, number>> = {
  1: 0.9,
  2: 1.5,
  3: 2.4,
  4: 3.6,
  5: 0,
};

function begin(s: State, phase: State["phase"]): void {
  s.phase = phase;
  s.since = 0;
  if (phase === "count") {
    // The first one's photo, and somewhere near it: never the place itself.
    const first = s.players.find(isHider);
    const far = first && s.rules.hasHunch ? VAGUE[first.mark?.name ?? 3] : 0;
    if (first && far > 0) {
      const { pose } = thingOf(s, first.key);
      const way = next(s.dice) * Math.PI * 2;
      const off = Math.sqrt(between(s.dice, 0.04, 0.8)) * far;
      s.hunch = {
        x: pose.x + Math.sin(way) * off,
        z: pose.z + Math.cos(way) * off,
        far,
      };
    }
  }
  if (phase === "seek")
    for (const p of s.players)
      if (isHider(p) && !s.rules.hasHunch && (p.mark?.name ?? 0) >= 4)
        p.noises += 1;
}

function hide(s: State, room: Room, me: Hider, input: Input): void {
  const thing = thingOf(s, me.key);
  if (s.phase === "hide") {
    const others = () => othersOf(s.things, me.key);
    if (input.be && input.be !== thing.kind && s.hand.includes(input.be)) {
      const at = settle(room, others(), input.be, thing.pose);
      thing.kind = input.be;
      thing.pose = at ?? settle(room, others(), input.be, room.start)!;
      me.mark = null;
    }
    if (input.stand) {
      const at = settle(room, others(), thing.kind, input.stand);
      if (at) {
        const was = thing.pose;
        const isMoved =
          Math.hypot(at.x - was.x, at.y - was.y, at.z - was.z) > 0.002 ||
          Math.abs(wrap(at.turn - was.turn)) > 0.01;
        thing.pose = at;
        // A photo is of where you were.
        if (isMoved) me.mark = null;
      }
    }
    if (input.isReady) me.isReady = true;
  }
  if (input.mark && (s.phase === "hide" || s.phase === "count")) {
    me.mark = input.mark;
    thing.out = input.mark.out;
  }
  if (s.phase !== "seek" || me.isFound) return;
  thing.isStirring = false;
  if (input.turn !== undefined) {
    const off = wrap(input.turn - thing.pose.turn);
    if (Math.abs(off) > 0.01) {
      const by = Math.sign(off) * Math.min(Math.abs(off), SWIVEL * STEP);
      const at = settle(room, othersOf(s.things, me.key), thing.kind, {
        ...thing.pose,
        turn: thing.pose.turn + by,
      });
      if (at) {
        thing.pose = { ...at, x: thing.pose.x, z: thing.pose.z };
        thing.isStirring = true;
      }
    }
  }
  if (input.isNoisy && !me.wasNoisy && me.noises > 0) {
    me.noises -= 1;
    // Near enough to come looking, and not near enough to know.
    tell(s, {
      what: "noise",
      x: thing.pose.x + between(s.dice, -0.7, 0.7),
      z: thing.pose.z + between(s.dice, -0.7, 0.7),
    });
    for (const p of s.players)
      if (
        isSeeker(p) &&
        Math.hypot(p.eye.x - thing.pose.x, p.eye.z - thing.pose.z) < 2.4
      )
        me.cheek += 1;
  }
  me.wasNoisy = input.isNoisy ?? false;
}

function seek(
  s: State,
  room: Room,
  id: PlayerId,
  me: Seeker,
  input: Input,
  dt: number
): void {
  const { eye } = me;
  if (me.poking) {
    me.poking.t += dt;
    if (me.poking.t < POKE) return;
    const thing = thingOf(s, me.poking.key);
    const who = s.players.find((p) => isHider(p) && p.key === thing.key);
    me.poking = null;
    if (who && isHider(who) && !who.isFound) {
      who.isFound = true;
      me.found += 1;
      tell(s, { what: "found", key: thing.key, by: id });
    } else {
      thing.isCleared = true;
      me.pokes -= 1;
      tell(s, { what: "wrong", key: thing.key, by: id });
    }
    return;
  }
  if (input.look) {
    eye.turn = wrap(input.look[0]);
    eye.tilt = Math.max(-1.3, Math.min(1, input.look[1]));
  }
  if (input.walk) {
    let [ahead, side] = input.walk;
    const much = Math.hypot(ahead, side);
    if (much > 1) [ahead, side] = [ahead / much, side / much];
    const sin = Math.sin(eye.turn);
    const cos = Math.cos(eye.turn);
    const far = s.rules.walk * dt;
    // To the right of +z is -x.
    eye.x += (ahead * sin - side * cos) * far;
    eye.z += (ahead * cos + side * sin) * far;
    const { bounds: b } = room;
    for (let i = 0; i < 4; i += 1) {
      eye.x = Math.max(b.x0 + GIRTH, Math.min(b.x1 - GIRTH, eye.x));
      eye.z = Math.max(b.z0 + GIRTH, Math.min(b.z1 - GIRTH, eye.z));
      const you = {
        x: eye.x,
        z: eye.z,
        hx: GIRTH,
        hz: GIRTH,
        cos: 1,
        sin: 0,
        y0: 0,
        y1: s.rules.eye + 0.15,
      };
      for (const o of room.solids) {
        const w = wayOut(you, asTurned(o));
        if (!w) continue;
        eye.x += w.x;
        eye.z += w.z;
        you.x = eye.x;
        you.z = eye.z;
      }
    }
  }
  if (input.poke !== undefined && me.pokes > 0) {
    const thing = s.things.find((t) => t.key === input.poke);
    if (!thing || thing.isCleared) return;
    const off = offGaze(eye, middleOf(thing));
    if (off.gap > ARM || (Math.abs(off.across) > 0.7 && off.gap > 0.4)) return;
    me.poking = { key: thing.key, t: 0 };
    tell(s, { what: "poke", key: thing.key, by: id });
  }
}

/** How near they came, and how often they looked right at you. */
function watch(s: State, room: Room, dt: number): void {
  for (const me of s.players) {
    if (!isHider(me) || me.isFound) continue;
    const thing = thingOf(s, me.key);
    let isLookedAt = false;
    for (const p of s.players) {
      if (!isSeeker(p)) continue;
      const off = offGaze(p.eye, middleOf(thing));
      if (
        Math.abs(off.across) > 0.6 ||
        Math.abs(off.up) > 0.75 ||
        off.gap > 4.5
      )
        continue;
      const shown = shownFrom(room, p.eye, thing.kind, thing.pose);
      if (shown < 0.3) continue;
      if (Math.abs(off.across) < AT) isLookedAt = true;
      if (!me.close || off.gap < me.close.gap)
        me.close = { gap: off.gap, eye: { ...p.eye } };
    }
    if (isLookedAt) {
      const was = me.gazed;
      me.gazed = Math.max(0, me.gazed) + dt;
      if (was < GAZE && me.gazed >= GAZE) me.looks += 1;
    } else if (me.gazed >= GAZE)
      // Only once she has looked away for a while is it another time.
      me.gazed = -0.5;
    else me.gazed = me.gazed < 0 ? Math.min(0, me.gazed + dt) : 0;
  }
}

const NOTHING: Input = {};

export function step(
  s: State,
  inputs: Readonly<Partial<Record<PlayerId, Input>>>,
  dt = STEP
): void {
  if (s.phase === "over") return;
  const room = roomOf(s.room);
  s.t += dt;
  s.since += dt;
  s.players.forEach((p, i) => {
    const id = i as PlayerId;
    const input = inputs[id] ?? NOTHING;
    if (isHider(p)) hide(s, room, p, input);
    else if (s.phase === "seek") seek(s, room, id, p, input, dt);
  });
  const hiders = s.players.filter(isHider);
  if (s.phase === "hide") {
    const isLate = s.rules.hide !== null && s.since >= s.rules.hide;
    if (isLate || hiders.every((h) => h.isReady)) begin(s, "count");
  } else if (s.phase === "count") {
    if (s.since >= s.rules.count) begin(s, "seek");
  } else {
    watch(s, room, dt);
    const seekers = s.players.filter(isSeeker);
    if (
      s.since >= s.rules.seek ||
      hiders.every((h) => h.isFound) ||
      seekers.every((k) => k.pokes <= 0 && !k.poking)
    )
      begin(s, "over");
  }
}

const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/**
 * What that player's device may be told. Whoever seeks gets things among
 * things: who is who isn't in it, nor anything that differs for somebody, and
 * while they hide it gets only the room as it was.
 */
export function seenBy(s: State, me: PlayerId): Seen {
  const player = s.players[me];
  const isSeeking = player.role === "seek";
  const isOpen = !isSeeking || s.phase === "over";
  const keys = new Set(s.players.filter(isHider).map((h) => h.key));
  const isShut = isSeeking && (s.phase === "hide" || s.phase === "count");
  const long =
    s.phase === "hide"
      ? s.rules.hide
      : s.phase === "count"
        ? s.rules.count
        : s.phase === "seek"
          ? s.rules.seek
          : null;
  return copy({
    v: 1,
    room: s.room,
    phase: s.phase,
    left: long === null ? null : Math.max(0, long - s.since),
    me,
    player,
    things: isShut ? s.things.filter((t) => !keys.has(t.key)) : s.things,
    hiders: isOpen
      ? s.players.flatMap((p, i) =>
          isHider(p)
            ? [{ id: i as PlayerId, key: p.key, isFound: p.isFound }]
            : []
        )
      : [],
    seekers: s.players.flatMap((p, i) =>
      isSeeker(p)
        ? [
            {
              id: i as PlayerId,
              eye: p.eye,
              pokes: p.pokes,
              poking: p.poking?.key ?? null,
            },
          ]
        : []
    ),
    hand: s.hand,
    hunch: isSeeking || isOpen ? s.hunch : null,
    happened: s.happened,
  });
}
