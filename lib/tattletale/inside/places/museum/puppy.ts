import { between, next } from "../../../rng";
import { fitOf } from "../../belong";
import type { Mind } from "../../brain";
import { wrap } from "../../place";
import { middleOf, offGaze } from "../../sight";
import type { Gaze, Input, Seen, Stop, Thing } from "../../types";
import { canStand, type Spot } from "../../way";
import type { Think } from "../types";
import { HALL } from "./hall";
import { wayOut } from "./route";
import { HIGHEST, type Told } from "./sneak";

/**
 * What Bones is up to. He is a puppy the size of a bus: he ambles about with
 * his nose down, stops to smell things, and now and then looks up. He only
 * notices what moves, in front of him and in the open. All he has to go on is
 * what `seenBy` tells him.
 */
export type Mood =
  /** Where he stands as it begins, looking the other way. */
  | "wake"
  /** Walking, nose down: he sees no further than that. */
  | "amble"
  /** His nose in something: he sees nothing. */
  | "nose"
  /** His head comes up. Not looking yet: there is still time to stop. */
  | "perk"
  /** Looking. */
  | "look"
  /** What was that? His head goes to one side. */
  | "hm"
  /** Off to see. */
  | "trot"
  /** His nose right at it. */
  | "sniff"
  /** Only a jar, then. */
  | "shrug"
  | "grab";

export interface Puppy {
  mood: Mood;
  /** Seconds of it so far, and how long it will last. */
  t: number;
  long: number;
  way: Spot[];
  stop: string;
  /** Which way he means to look. */
  turn: number;
  /** Seconds since he last looked up, and when he will again. */
  since: number;
  every: number;
  /** Where he last saw each thing stand: he knows his own hall. */
  known: Record<number, Spot>;
  /** Stands where it didn't: he may want a closer look. */
  odd: Thing | null;
  /** How much of each he has seen move. */
  stirs: Record<number, number>;
  key: number;
  at: Spot;
  /** So long has he been right by it. */
  near: number;
  /** It ran: for so long yet he thinks of nothing else. */
  ran: number;
  noise: Spot | null;
  heard: number;
  stuck: number;
  /** His nose is only down for a moment: a second look comes. */
  isTwice: boolean;
  was: Spot;
}

const mix = (level: number, easy: number, hard: number) =>
  easy + (hard - easy) * Math.min(1, level / HIGHEST);

/** What gets harder each time you win, and easier each time you don't. */
export const hard = (level: number) => ({
  /** Seconds from his head coming up to his eyes being on you. */
  perk: mix(level, 1.05, 0.42),
  look: mix(level, 1.5, 1.9),
  nose: mix(level, 3, 1.5),
  /** Seconds between one look and the next. */
  every: mix(level, 4.2, 2.6),
  /** So long may you go on moving before it counts. */
  grace: mix(level, 0.4, 0.16),
  /** You may still be on your way to a stop as his nose arrives. */
  spared: mix(level, 0.8, 0.35),
  amble: mix(level, 0.23, 0.33),
  /** How often he looks away, and then at once again. */
  twice: mix(level, 0, 0.4),
  /** How often he goes by what he saw, and not by whim. */
  wits: mix(level, 0.3, 0.9),
});

/** How far he sees with his nose down, and how wide. */
const NOSE_DOWN = { far: 3.2, wide: 0.42 };
/** Everything he can turn: radians a second. */
const SLOW = 1.9;
const QUICK = 3.6;
/** As near as he comes for a sniff. */
const CLOSE = 1.12;
const BY = 1.5;

const begun = (): Puppy => ({
  mood: "wake",
  t: 0,
  long: 1.6,
  way: [],
  stop: "",
  turn: HALL.door.turn,
  since: 0,
  every: 6,
  known: {},
  odd: null,
  stirs: {},
  key: -1,
  at: { x: 0, z: 0 },
  near: 0,
  ran: 0,
  noise: null,
  heard: 0,
  stuck: 0,
  isTwice: false,
  was: { x: 0, z: 0 },
});

/** So far has it gone since he last saw it, before he wonders. */
const ODD = 0.7;

const gapOf = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const toward = (a: Spot, b: Spot) => Math.atan2(b.x - a.x, b.z - a.z);

function go(p: Puppy, mood: Mood, long: number): void {
  p.mood = mood;
  p.t = 0;
  p.long = long;
}

/** How far down he looks at something low, there. */
const downTo = (eye: Gaze, at: Spot): number =>
  Math.max(-0.95, -Math.atan2(eye.y - 0.4, Math.max(0.5, gapOf(eye, at))));

/** Turns his head that way, no faster than that. */
const turned = (eye: Gaze, to: number, by: number): number => {
  const off = wrap(to - eye.turn);
  return wrap(eye.turn + Math.sign(off) * Math.min(Math.abs(off), by));
};

/** Off to somewhere else, and not the next place along either. */
function off(p: Puppy, mind: Mind, eye: Gaze, from?: Spot): void {
  const away = (s: Stop) =>
    from ? gapOf(s, from) * between(mind.dice, 0.8, 1.2) : next(mind.dice) * 9;
  const all = HALL.stops
    .filter((s) => s.id !== p.stop && gapOf(s, eye) > 2)
    .map((s) => ({ s, d: away(s) }))
    .sort((a, b) => b.d - a.d);
  for (const { s } of all) {
    const way = wayOut(eye, s);
    if (!way) continue;
    p.stop = s.id;
    p.way = way;
    break;
  }
  p.stuck = 0;
  go(p, "amble", 20);
}

/** Somewhere to stand with his nose at that. */
function beside(eye: Gaze, at: Spot): Spot[] | null {
  const from = toward(at, eye);
  for (const gap of [CLOSE, 1.28, 1.6, 2])
    for (const by of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) {
      const spot = {
        x: at.x + Math.sin(from + by) * gap,
        z: at.z + Math.cos(from + by) * gap,
      };
      if (!canStand(HALL, spot)) continue;
      const way = wayOut(eye, spot);
      if (way) return way;
    }
  return null;
}

/** On along his way: where to, in his own directions. */
function along(
  p: Puppy,
  eye: Gaze,
  fast: number,
  spin: number,
  dt: number
): Input {
  while (p.way.length && gapOf(p.way[0], eye) < 0.16) p.way.shift();
  const to = p.way[0];
  if (!to) return {};
  const want = toward(eye, to);
  const turn = turned(eye, want, spin * dt);
  // He goes where he faces, and slows down for a corner.
  const offBy = wrap(want - turn);
  const ahead = Math.max(0, Math.cos(offBy)) ** 2 * fast;
  p.stuck = gapOf(eye, p.was) < 0.25 * fast * dt ? p.stuck + dt : 0;
  p.was = { x: eye.x, z: eye.z };
  return { look: [turn, -0.3], walk: [ahead, 0] };
}

/** What moved, in the open and where he looks, for long enough to be sure. */
function notices(
  p: Puppy,
  lit: readonly Thing[],
  eye: Gaze,
  grace: number,
  dt: number
): Thing | null {
  const isDown = p.mood === "amble" || p.mood === "trot";
  for (const t of lit) {
    const was = p.stirs[t.key] ?? 0;
    const { across, gap } = offGaze(eye, middleOf(HALL, t));
    const isSeen =
      t.isStirring &&
      (!isDown ||
        (gap < NOSE_DOWN.far && Math.abs(across) < NOSE_DOWN.wide) ||
        t.key === p.key);
    p.stirs[t.key] = isSeen
      ? was + dt * (gap < 2.5 ? 1.5 : 1)
      : Math.max(0, was - dt * 0.7);
    if (p.stirs[t.key] > grace * (isDown ? 1.5 : 1)) {
      p.stirs[t.key] = 0;
      return t;
    }
  }
  return null;
}

export const puppyOf = (mind: Mind): Puppy => {
  mind.extra ??= begun();
  return mind.extra as Puppy;
};

export const think: Think = (seen, _glare, mind, dt): Input => {
  const p = puppyOf(mind);
  const mine = seen.seekers[0];
  const told = seen.extra as Told | undefined;
  if (!mine) return {};
  const { eye } = mine;
  const ease = hard(told?.level ?? 0);
  // Somebody has his bone, and he looks up all the more.
  const isGone = told !== undefined && !told.bone;
  p.t += dt;
  p.since += dt;
  // With you in his mouth he only has one thing on his mind: see sneak.ts.
  if (told?.isCarrying || mine.poking !== null) {
    go(p, "grab", 0.5);
    return {};
  }
  for (const h of seen.happened) {
    if (h.n <= p.heard) continue;
    p.heard = h.n;
    if (h.what === "noise") p.noise = { x: h.x, z: h.z };
  }
  const lit = seen.things.filter((t) => seen.lit?.includes(t.key));
  if (p.mood === "wake")
    for (const { key, pose } of seen.things)
      p.known[key] = { x: pose.x, z: pose.z };
  const look = (to: number, spin: number, tilt: number): Input => ({
    look: [turned(eye, to, spin * dt), tilt],
  });
  const isIdle = p.mood === "amble" || p.mood === "nose" || p.mood === "wake";
  const isLooking = p.mood === "amble" || p.mood === "look";
  if (isLooking) {
    const it = notices(p, lit, eye, ease.grace, dt);
    if (it) {
      p.key = it.key;
      p.at = { x: it.pose.x, z: it.pose.z };
      p.near = 0;
      go(p, "hm", 0.65);
    }
  }
  if (isIdle && p.noise && p.mood !== "wake") {
    p.turn = toward(eye, p.noise);
    p.noise = null;
    go(p, "perk", ease.perk * 0.6);
  }
  switch (p.mood) {
    case "wake":
    case "grab":
      if (p.t > p.long) off(p, mind, eye, p.mood === "grab" ? eye : undefined);
      return {};
    case "amble": {
      const isThere = p.way.length === 0;
      if (isThere || p.stuck > 1) {
        go(p, "nose", ease.nose * between(mind.dice, 0.8, 1.15));
        return {};
      }
      if (p.since > p.every) up(p, mind, eye, ease);
      return along(p, eye, ease.amble, SLOW, dt);
    }
    case "nose":
      if (p.t > p.long) {
        // The same way again: was anybody too quick?
        if (p.isTwice) go(p, "perk", Math.max(0.5, ease.perk * 0.7));
        else up(p, mind, eye, ease);
        p.isTwice = false;
      }
      return { look: [eye.turn, -0.75] };
    case "perk":
      // Where his head is going is there to be seen before his eyes are.
      if (p.t > p.long) {
        p.stirs = {};
        p.since = 0;
        p.every = ease.every * between(mind.dice, 1, 1.9) * (isGone ? 0.75 : 1);
        go(p, "look", ease.look * between(mind.dice, 0.85, 1.2));
      }
      return look(p.turn, p.t > p.long * 0.35 ? QUICK : 0, 0);
    case "look":
      p.noise = null;
      for (const t of lit) {
        if (gapOf(t.pose, p.known[t.key] ?? t.pose) > ODD) p.odd = t;
        p.known[t.key] = { x: t.pose.x, z: t.pose.z };
      }
      if (p.t > p.long) {
        const { odd } = p;
        p.odd = null;
        // That wasn't there before, was it?
        if (odd && next(mind.dice) < ease.wits) {
          p.key = odd.key;
          p.at = { x: odd.pose.x, z: odd.pose.z };
          p.near = 0;
          go(p, "hm", 0.65);
        } else if (next(mind.dice) < ease.twice) {
          p.isTwice = true;
          go(p, "nose", between(mind.dice, 0.7, 1.1));
        } else off(p, mind, eye);
      }
      return look(p.turn + Math.sin(p.t * 1.7) * 0.28, SLOW * 0.7, -0.14);
    case "hm":
      if (p.t > p.long) {
        p.way = beside(eye, p.at) ?? [];
        p.stuck = 0;
        go(p, "trot", 8);
      }
      return look(toward(eye, p.at), QUICK, -0.1);
    case "trot": {
      // By his eyes, or else by his ears.
      const one = seen.things.find((t) => t.key === p.key);
      const by = one ? gapOf(one.pose, eye) : 9;
      const isThere =
        one !== undefined && one.isStirring && lit.some((t) => t.key === p.key);
      p.near = by < BY ? p.near + dt : 0;
      const on = isThere ? one.pose : p.noise;
      p.noise = null;
      if (on && gapOf(on, p.at) > (isThere ? 0.2 : 0.6)) {
        p.at = { x: on.x, z: on.z };
        p.way = beside(eye, p.at) ?? p.way;
        p.ran = 1;
      }
      // Still on the move with him right there: that is no jar.
      if (
        isThere &&
        p.near > ease.spared &&
        Math.abs(wrap(toward(eye, p.at) - eye.turn)) < 0.7
      )
        return { poke: one.key };
      p.ran = Math.max(0, p.ran - dt);
      if (p.ran > 0 && gapOf(p.at, eye) < BY + 0.7) {
        // Round he goes on the spot, and a step nearer.
        const turn = turned(eye, toward(eye, p.at), QUICK * 1.5 * dt);
        const isOff = Math.abs(wrap(toward(eye, p.at) - turn)) > 0.5;
        const step = isOff || gapOf(p.at, eye) < CLOSE ? 0 : 0.9;
        return { look: [turn, downTo(eye, p.at)], walk: [step, 0] };
      }
      if (!p.way.length || p.stuck > 0.8 || p.t > p.long) {
        go(p, "sniff", sniffFor(seen, p, mind));
        return {};
      }
      const way = along(p, eye, 1, QUICK, dt);
      // His nose comes down as he gets there.
      return way.look
        ? { ...way, look: [way.look[0], downTo(eye, p.at)] }
        : way;
    }
    case "sniff": {
      const near = lit
        .map((t) => ({ t, ...offGaze(eye, middleOf(HALL, t)) }))
        .filter((n) => n.gap < BY && Math.abs(n.across) < 0.7);
      const it = near.find((n) => n.t.isStirring);
      p.near += dt;
      if (it && p.near > ease.spared) return { poke: it.t.key };
      // It went on while he wasn't looking. Where is it now?
      const seenGo = lit.find((t) => t.key === p.key && t.isStirring);
      const fled = seenGo?.pose ?? p.noise;
      p.noise = null;
      if (fled && gapOf(fled, p.at) > 0.5) {
        p.at = { x: fled.x, z: fled.z };
        p.way = beside(eye, p.at) ?? [];
        p.stuck = 0;
        p.ran = 1;
        go(p, "trot", 8);
      } else if (p.t > p.long) go(p, "shrug", 0.9);
      return look(toward(eye, p.at), QUICK, downTo(eye, p.at));
    }
    case "shrug":
      if (p.t > p.long) {
        p.since = 0;
        p.noise = null;
        // Off he goes. Or is he?
        if (next(mind.dice) < ease.twice) {
          p.turn = toward(eye, p.at);
          p.isTwice = true;
          go(p, "nose", 0.8);
        } else off(p, mind, eye, p.at);
      }
      return look(eye.turn + 0.9, 1.2, 0);
  }
};

/** Up comes his head: towards a noise, or wherever he feels like. */
function up(
  p: Puppy,
  mind: Mind,
  eye: Gaze,
  { perk, wits }: { perk: number; wits: number }
): void {
  const stop = HALL.stops
    .map((s) => ({ s, d: gapOf(s, eye) }))
    .sort((a, b) => a.d - b.d)[0].s;
  p.turn = stop.looks[Math.floor(next(mind.dice) * stop.looks.length)];
  // The last thing that puzzled him is worth another look.
  const last = p.known[p.key];
  if (last && next(mind.dice) < wits) p.turn = toward(eye, last);
  go(p, "perk", perk);
}

/** Among its own sort, in line, there is less to smell. */
function sniffFor(seen: Seen, p: Puppy, mind: Mind): number {
  const it = seen.things.find((t) => t.key === p.key);
  const fit = it ? fitOf(HALL, seen.things, it).all : 1;
  return (1.5 + 1.7 * (1 - fit)) * between(mind.dice, 0.9, 1.1);
}
