import { between, next, shuffled, type Rng } from "../rng";
import { settle, wrap } from "./place";
import { placeOf } from "./places";
import { asTurned, othersOf, wayOut, type Turned } from "./solid";
import { inSight, middleOf, offGaze, shownFrom } from "./sight";
import { tuckIn } from "./tuck";
import { armTo } from "./way";
import type {
  Happened,
  Hider,
  Input,
  KindId,
  Player,
  PlayerId,
  Pose,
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
  canTurn: true,
  extra: 5,
  walk: 0.9,
  eye: 1.45,
};
export const TOGETHER: Rules = {
  ...SOLO,
  hide: 45,
  hasHunch: false,
  // One that had turned behind a friend's back would be drawn as it was, and
  // then swing round: nothing that isn't somebody ever does.
  canTurn: false,
  walk: 1.5,
  eye: 1.1,
};

/** Somebody who seeks, and isn't Gran: a child's eyes and legs. */
const CHILD = { eye: 1.1, walk: 1.5 };
/**
 * Who seeks: "solo" it is the one whose place it is, "seek" it is you and the
 * game hides, "together" it is one of you.
 */
export type How = "solo" | "seek" | "together";

/** The rules there, for that. */
export function rulesFor(room: string, how: How): Rules {
  const { seeker, rules } = placeOf(room);
  const { eye, walk, pokes } = seeker;
  const you = seeker.asYou ?? CHILD;
  const own =
    how === "solo"
      ? { ...SOLO, eye, walk }
      : how === "seek"
        ? { ...SOLO, ...you, hasHunch: false }
        : { ...TOGETHER, ...you };
  const all = { ...own, pokes, ...rules };
  // Whatever the place says: a friend would see it swing round.
  return how === "together" ? { ...all, canTurn: false } : all;
}

const POKE = 1.15;
/** How fast you can turn while they look, in radians a second. */
const SWIVEL = 0.7;
const GIRTH = 0.2;
const KEEP = 24;
const PLAIN = 0.3;
/** Seconds between one look and the next: ten a second. */
const SIGHT = 0.1;
/** Right at you: as near the middle of what they see as that. */
const AT = 0.2;
const GAZE = 0.45;

export interface Setup {
  room: string;
  seed: number;
  /** Who does what, in the order of their ids. */
  roles: readonly Player["role"][];
  how?: How;
  rules?: Partial<Rules>;
  /** What to be tonight, or it is dealt. */
  hand?: readonly KindId[];
  /** How good you are at it by now: see `Place.begin`. */
  level?: number;
}

export function newState(setup: Setup): State {
  const { room: id, seed, roles, rules, hand } = setup;
  const place = placeOf(id);
  const { room } = place;
  const kinds = Object.keys(place.kinds);
  const dice = { s: seed };
  const how = setup.how ?? (roles.length > 1 ? "together" : "solo");
  const all = { ...rulesFor(id, how), ...rules };
  const hiders = roles.filter((r) => r === "hide").length;
  const stood = arranged(room, kinds, dice, all.extra);
  // Keys are shuffled, so that no number ever says which one is somebody.
  const keys = shuffled(
    dice,
    Array.from({ length: stood.length + hiders }, (_, i) => i + 1)
  );
  const things: Thing[] = stood.map((t, i) => ({
    key: keys[i],
    kind: t.kind,
    pose: t.pose,
    isStirring: false,
    // Some things catch the eye more than others, whoever they are.
    out: between(dice, 0.1, 0.42),
    isCleared: false,
  }));
  const dealt = hand ? [...hand] : shuffled(dice, kinds).slice(0, HAND);
  let n = stood.length;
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
        known: [],
        lit: [],
      };
    const key = keys[n];
    n += 1;
    const kind = dealt[(n - stood.length - 1) % dealt.length];
    const beside = hiders > 1 ? (n - stood.length - 1) * 0.5 : 0;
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
  const s: State = {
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
  place.begin?.(s, setup.level ?? 0);
  return s;
}

const mm = (n: number) => Math.round(n * 1000) / 1000;

/**
 * A hair off, as anything put down by hand is: for the room's own things and
 * for whoever hides, so that no number is ever rounder than another.
 */
function hair(
  room: Room,
  dice: Rng,
  others: readonly Turned[],
  kind: KindId,
  pose: Pose
): Pose {
  const at = settle(room, others, kind, {
    ...pose,
    x: pose.x + between(dice, -0.0025, 0.0025),
    z: pose.z + between(dice, -0.0025, 0.0025),
    turn: pose.turn + between(dice, -0.015, 0.015),
  });
  const to = at ?? pose;
  return { ...to, x: mm(to.x), z: mm(to.z), turn: mm(wrap(to.turn)) };
}

/**
 * The room as it is tonight: a few of its things are somewhere else, or
 * others. So nobody who knows it by heart can count them and point.
 */
function arranged(
  room: Room,
  kinds: readonly KindId[],
  dice: Rng,
  extra: number
): { kind: KindId; pose: Pose }[] {
  const all = room.things.map((t, key) => ({ ...t, key }));
  const left = extra
    ? shuffled(dice, all).slice(Math.min(extra - 1, all.length >> 2))
    : all;
  for (let i = 0; i < extra; i += 1) {
    const key = all.length + i;
    const to = tuckIn(room, left, key, shuffled(dice, kinds), dice);
    if (to) left.push({ key, kind: to.be, pose: to.stand });
  }
  return left.map((t) => ({
    kind: t.kind,
    pose: hair(room, dice, othersOf(room, left, t.key), t.kind, t.pose),
  }));
}

type Without<T> = T extends unknown ? Omit<T, "n" | "t"> : never;

function tell(s: State, what: Without<Happened>): void {
  s.n += 1;
  s.happened.push({ ...what, n: s.n, t: s.t } as Happened);
  if (s.happened.length > KEEP) s.happened.shift();
}

/**
 * How much each thing before those eyes catches them, 0 to 1: what a player
 * sees on the screen, for one who has no screen. Only ever for Gran, where the
 * round is kept; it is never sent.
 */
export function glaring(s: State, id: PlayerId): Record<number, number> {
  const me = s.players[id];
  if (!isSeeker(me)) return {};
  return Object.fromEntries(me.lit.map((k) => [k, thingOf(s, k).out]));
}

const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
/**
 * The same, and much quicker: there are many of them, thirty times a second.
 * Every name is written out, always in this order: a thing that somebody put
 * down has been made another way than the room's own, and sent as it was made
 * the order alone would say so.
 */
const copyOf = ({ key, kind, pose, isStirring, out, isCleared }: Thing) => ({
  key,
  kind,
  pose: { x: pose.x, y: pose.y, z: pose.z, turn: pose.turn, on: pose.on },
  isStirring,
  out,
  isCleared,
});
/**
 * As a seeker is told of it: how loud it is, is for their own eyes to say, and
 * no number is finer than any other.
 */
const plainOf = (t: Thing): Thing => {
  const it = copyOf(t);
  const { pose } = it;
  pose.x = mm(pose.x);
  pose.y = mm(pose.y);
  pose.z = mm(pose.z);
  pose.turn = mm(pose.turn);
  it.out = PLAIN;
  return it;
};
const isHider = (p: Player): p is Hider => p.role === "hide";
const isSeeker = (p: Player): p is Seeker => p.role === "seek";
export const thingOf = (s: { things: Thing[] }, key: number): Thing =>
  s.things.find((t) => t.key === key)!;

/**
 * The better the photo, the wider the first idea it gives of where that was:
 * metres, for so many out of a hundred.
 */
const vague = (total: number) => 0.55 + 0.02 * total;

function begin(s: State, room: Room, phase: State["phase"]): void {
  s.phase = phase;
  s.since = 0;
  if (phase === "count")
    for (const p of s.players) {
      if (!isHider(p)) continue;
      const t = thingOf(s, p.key);
      const others = othersOf(room, s.things, p.key);
      t.pose = hair(room, s.dice, others, t.kind, t.pose);
    }
  if (phase === "count") {
    // The first one's photo, and somewhere near it: never the place itself.
    const first = s.players.find(isHider);
    if (first && s.rules.hasHunch) {
      const far = vague(first.mark?.total ?? 50);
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
    const others = () => othersOf(room, s.things, me.key);
    if (input.be && input.be !== thing.kind && s.hand.includes(input.be)) {
      // Here, or where they say it fits, or where they began. Another may be
      // standing there by now: then it isn't to be.
      const at =
        settle(room, others(), input.be, thing.pose) ??
        (input.stand && settle(room, others(), input.be, input.stand)) ??
        settle(room, others(), input.be, room.start);
      if (at) {
        thing.kind = input.be;
        thing.pose = at;
        me.mark = null;
      }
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
  thing.isStirring = false;
  if (s.phase !== "seek" || me.isFound) return;
  if (input.turn !== undefined && s.rules.canTurn) {
    const off = wrap(input.turn - thing.pose.turn);
    if (Math.abs(off) > 0.01) {
      const by = Math.sign(off) * Math.min(Math.abs(off), SWIVEL * STEP);
      const at = settle(room, othersOf(room, s.things, me.key), thing.kind, {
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
    const isIt = who && isHider(who) && !who.isFound;
    const at = s.players.indexOf(who!) as PlayerId;
    if (isIt && placeOf(s.room).caught?.(s, at))
      tell(s, { what: "caught", key: thing.key, by: id });
    else if (isIt) {
      who.isFound = true;
      me.found += 1;
      // With others still to find, nobody pokes this one again.
      thing.isCleared = true;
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
    const off = offGaze(eye, middleOf(room, thing));
    if (
      off.gap > armTo(room, thing.pose) ||
      (Math.abs(off.across) > 0.7 && off.gap > 0.4)
    )
      return;
    me.poking = { key: thing.key, t: 0 };
    tell(s, { what: "poke", key: thing.key, by: id });
  }
}

/** What is in front of their eyes, and so what they know of it from now on. */
function notice(s: State, room: Room): void {
  for (const me of s.players) {
    if (!isSeeker(me)) continue;
    const now = inSight(room, s.things, me.eye).map((n) => n.thing);
    me.lit = now.map((t) => t.key);
    me.known = [
      ...me.known
        .filter((t) => !me.lit.includes(t.key))
        .map((t) => ({ ...t, isStirring: false })),
      ...now.map(copyOf),
    ].sort((a, b) => a.key - b.key);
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
      const off = offGaze(p.eye, middleOf(room, thing));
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
  const place = placeOf(s.room);
  const { room } = place;
  const was = s.since;
  s.t += dt;
  s.since += dt;
  s.players.forEach((p, i) => {
    const id = i as PlayerId;
    const input = inputs[id] ?? NOTHING;
    if (isHider(p)) hide(s, room, p, input);
    else if (s.phase === "seek") seek(s, room, id, p, input, dt);
  });
  const isOver = place.turn?.(s, inputs, dt) === true;
  const hiders = s.players.filter(isHider);
  if (s.phase === "hide") {
    const isLate = s.rules.hide !== null && s.since >= s.rules.hide;
    if (isLate || hiders.every((h) => h.isReady)) begin(s, room, "count");
  } else if (s.phase === "count") {
    if (s.since >= s.rules.count) begin(s, room, "seek");
  } else {
    if (Math.floor(was / SIGHT) !== Math.floor(s.since / SIGHT) || was === 0)
      notice(s, room);
    watch(s, room, dt);
    const seekers = s.players.filter(isSeeker);
    // A poke that has begun is seen to its end, whatever the clock says.
    const isPoking = seekers.some((k) => k.poking);
    if (
      isOver ||
      (s.since >= s.rules.seek && !isPoking) ||
      hiders.every((h) => h.isFound) ||
      seekers.every((k) => k.pokes <= 0 && !k.poking)
    )
      begin(s, room, "over");
  }
}

/**
 * What that player's device may be told. Whoever seeks gets things among
 * things: who is who isn't in it, nor anything that differs for somebody.
 * While they hide it gets nothing. Once it looks for them it
 * gets what it has seen and no more, each as it was when last seen: so the
 * house seen from outside never shows what those eyes haven't, and something
 * new in a dark room doesn't show, or show that it is new.
 */
export function seenBy(s: State, me: PlayerId): Seen {
  const player = s.players[me];
  const isSeeking = player.role === "seek";
  const isOpen = !isSeeking || s.phase === "over";
  const isLooking = isSeeking && s.phase === "seek";
  const long =
    s.phase === "hide"
      ? s.rules.hide
      : s.phase === "count"
        ? s.rules.count
        : s.phase === "seek"
          ? s.rules.seek
          : null;
  // With their eyes shut, nothing at all: not even the room as it was.
  const things = isOpen ? s.things : isLooking ? player.known : [];
  const rest = copy<Omit<Seen, "things">>({
    v: 1,
    room: s.room,
    phase: s.phase,
    left: long === null ? null : Math.max(0, long - s.since),
    me,
    player: player.role === "seek" ? { ...player, known: [], lit: [] } : player,
    lit: player.role === "seek" && s.phase === "seek" ? player.lit : null,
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
    hand: isOpen ? s.hand : [],
    hunch: isSeeking || isOpen ? s.hunch : null,
    happened: s.happened,
  });
  const extra = placeOf(s.room).tell?.(s, me);
  return {
    ...rest,
    things: things.map(isOpen ? copyOf : plainOf),
    ...(extra !== undefined && { extra: copy(extra) }),
  };
}
