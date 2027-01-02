import { between, next, type Rng } from "../rng";
import { fitOf, type Fit } from "./belong";
import { oddOf } from "./mark";
import { placeOf } from "./places";
import type { Sense } from "./places/types";
import { middleOf, offGaze, shownFrom } from "./sight";
import { partsOf } from "./solid";
import type { Input, Room, Seeker, Seen, Stop, Thing } from "./types";
import { wrap } from "./place";
import { canStand, nearestTo, wayTo, type Spot } from "./way";

/**
 * How Gran looks for you. She is a player like any other: all she has to go
 * on is what `seenBy` tells her (things as she last saw them, a noise, a first
 * idea) and what she keeps in mind herself. She never cheats: fair.test.ts.
 */
export interface Mind {
  dice: Rng;
  /** Stops still to go to, the next one first. */
  plan: string[];
  /** The corners of the way she is on. */
  way: Spot[];
  doing:
    | { do: "walk"; stop: string }
    | { do: "scan"; stop: string; n: number; t: number }
    | { do: "near"; key: number }
    | { do: "stare"; key: number; t: number; long: number }
    | { do: "poke"; key: number; t: number }
    | { do: "listen"; x: number; z: number; t: number }
    | { do: "hm"; t: number };
  /**
   * How much each has caught her eye, and how odd she finds it: a little more
   * or less than it is (`feel`), or every round would go the same way.
   */
  eyed: Record<
    number,
    {
      much: number;
      enough: number;
      odd: number;
      of: string;
      fit: Fit | null;
      feel: number;
    }
  >;
  /** Looked at properly, and let go. */
  done: number[];
  heard: number;
  /** Where the last noise was. */
  noise: Spot | null;
  /** Seconds to the next good look round, and of not getting anywhere. */
  wait: number;
  stuck: number;
  was: Spot;
  /** For a place whose seeker has a `think` of their own. */
  extra?: unknown;
}

const LOOKS = 0.1;
/** How fast she turns: looking round, and when she has somewhere to go. */
const SLOW = 1.5;
const QUICK = 2.9;
const DOWN = -0.24;
/** As near as she likes to be to look at something. */
const CLOSE = 1;
const ENOUGH = 1.25;
/** How far off what she makes of a thing may be, twice over. */
const FEEL = 0.12;
/** What a first idea is worth, in oddness. */
const IDEA = 0.3;

export const newMind = (seed: number): Mind => ({
  dice: { s: seed },
  plan: [],
  way: [],
  doing: { do: "hm", t: 2.2 },
  eyed: {},
  done: [],
  heard: 0,
  noise: null,
  wait: 0,
  stuck: 0,
  was: { x: 0, z: 0 },
});

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ramp = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const gapOf = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const stopOf = (room: Room, id: string): Stop =>
  room.stops.find((s) => s.id === id)!;

/** Every stop, from wherever seems likeliest, and then the next one near. */
function planFrom(room: Room, mind: Mind, at: Spot, isNear: boolean): string[] {
  const left = [...room.stops];
  const out: string[] = [];
  let here = at;
  while (left.length) {
    const far = (s: Stop) =>
      gapOf(s, here) *
      (isNear && !out.length ? 1 : between(mind.dice, 0.6, 1.5));
    const near = left
      .map((s) => ({ s, d: far(s) }))
      .sort((a, b) => a.d - b.d)[0].s;
    left.splice(left.indexOf(near), 1);
    out.push(near.id);
    here = near;
  }
  return out;
}

function go(room: Room, mind: Mind, eye: Spot, to: Spot): boolean {
  const way = wayTo(room, eye, to);
  mind.way = way ?? [];
  mind.stuck = 0;
  return way !== null;
}

function onwards(room: Room, mind: Mind, eye: Spot): void {
  if (!mind.plan.length) {
    mind.plan = planFrom(room, mind, eye, false);
    // Once round, and nothing: she looks again at what she let go.
    mind.done = [];
  }
  const stop = mind.plan.shift()!;
  mind.doing = { do: "walk", stop };
  if (!go(room, mind, eye, stopOf(room, stop)))
    mind.doing = { do: "hm", t: 0.3 };
}

/** Somewhere to stand, near enough to poke it, with a clear look at it. */
function besides(room: Room, eye: Spot, tall: number, t: Thing): Spot | null {
  const mid = middleOf(room, t);
  let best: Spot | null = null;
  let least = Infinity;
  for (let i = 0; i < 16; i += 1)
    for (const far of [CLOSE * 0.72, CLOSE, CLOSE * 1.2]) {
      const a = (i / 16) * Math.PI * 2;
      const at = { x: mid.x + Math.sin(a) * far, z: mid.z + Math.cos(a) * far };
      if (!canStand(room, at)) continue;
      if (shownFrom(room, { ...at, y: tall }, t.kind, t.pose) < 0.3) continue;
      const d = gapOf(at, eye) + Math.abs(far - CLOSE);
      if (d < least) {
        least = d;
        best = at;
      }
    }
  // In behind the furniture: she leans over from the nearest she can get.
  return best ?? nearestTo(room, t.pose);
}

/** How much odder the first idea she was given makes it: nearby, and a sure one. */
function ideaOf({ hunch }: Seen, t: Thing): number {
  if (!hunch) return 0;
  const far = gapOf(hunch, t.pose) / hunch.far;
  return IDEA * Math.pow(hunch.far, -0.3) * clamp(1.5 - far);
}

/** How much odder the first idea she was given makes it: nearby, and a sure one. */
function ideaOf({ hunch }: Seen, t: Thing): number {
  if (!hunch) return 0;
  const far = gapOf(hunch, t.pose) / hunch.far;
  return IDEA * Math.pow(hunch.far, -0.3) * clamp(1.5 - far);
}

/** A tenth of a second of looking at what is in front of her. */
function look(
  room: Room,
  sense: Sense,
  seen: Seen,
  glare: Readonly<Record<number, number>>,
  mind: Mind,
  me: Seeker
): void {
  const lit = seen.things.filter((t) => seen.lit?.includes(t.key));
  for (const t of lit) {
    if (t.isCleared) continue;
    const off = offGaze(me.eye, middleOf(room, t));
    const others = seen.things.flatMap((o) =>
      o.key === t.key || gapOf(o.pose, t.pose) > 1.2
        ? []
        : partsOf(room, o.kind, o.pose)
    );
    const shown = shownFrom(room, me.eye, t.kind, t.pose, others);
    const e = (mind.eyed[t.key] ??= {
      much: 0,
      enough: ENOUGH * between(mind.dice, 0.75, 1.3),
      odd: 0,
      of: "",
      fit: null,
      feel: between(mind.dice, -FEEL, FEEL) + between(mind.dice, -FEEL, FEEL),
    });
    // Worked out again once it has turned, or she knows more of what is near.
    const of = `${seen.things.length} ${t.kind} ${t.pose.turn}`;
    const fit = e.of === of && e.fit ? e.fit : fitOf(room, seen.things, t);
    e.of = of;
    e.fit = fit;
    const odd = clamp(
      oddOf(glare[t.key] ?? 0.3, fit.all) + e.feel + ideaOf(seen, t)
    );
    e.odd = odd;
    const much = sense({
      thing: t,
      odd,
      fit,
      shown,
      gap: off.gap,
      across: off.across,
      seen,
      noise: mind.noise,
    });
    if (t.isStirring) {
      mind.done = mind.done.filter((k) => k !== t.key);
      e.odd = Math.max(e.odd, 0.75);
      e.enough = Math.min(e.enough, 0.6);
    }
    e.much += much * LOOKS;
  }
}

/** Whatever has caught her eye most, if it is enough to go and see. */
function worth(seen: Seen, mind: Mind): number | null {
  let best: number | null = null;
  let most = 1;
  for (const key of seen.lit ?? []) {
    const t = seen.things.find((o) => o.key === key);
    const e = mind.eyed[key];
    if (!t || !e || t.isCleared || mind.done.includes(key)) continue;
    const much = e.much / e.enough;
    if (much > most) {
      most = much;
      best = key;
    }
  }
  return best;
}

/** As long as she has to look, mostly. */
const LONG = 90;
/** With this many seconds left she takes a guess, if she has any pokes. */
const LAST = 16;
/** And how much of that is only a feeling. */
const FEELING = 0.45;

/** One of what she can see: odd or not, and never the same one twice. */
function guess(seen: Seen, mind: Mind): number | null {
  let best: number | null = null;
  let most = -1;
  for (const key of seen.lit ?? []) {
    const e = mind.eyed[key];
    const isOut = seen.things.find((t) => t.key === key)?.isCleared !== false;
    if (!e || isOut) continue;
    const much = e.odd + next(mind.dice) * FEELING;
    if (much > most) {
      most = much;
      best = key;
    }
  }
  return best;
}

/**
 * Will she poke it? Only what is really odd, to begin with: she hasn't many
 * pokes. The less time there is, the less it takes.
 */
const sure = (odd: number, left: number): number => {
  const bar = 0.2 + 0.3 * clamp(left / LONG);
  return ramp(odd, bar - 0.06, bar + 0.06);
};

/** `glare` is what is before her eyes and how loud it is: see `glaring`. */
export function think(
  seen: Seen,
  glare: Readonly<Record<number, number>>,
  mind: Mind,
  dt: number
): Input {
  const me = seen.player as Seeker;
  const { room, seeker } = placeOf(seen.room);
  const { eye } = me;
  if (!mind.plan.length && mind.doing.do === "hm" && !mind.heard) {
    mind.heard = 1;
    mind.plan = planFrom(room, mind, seen.hunch ?? eye, seen.hunch !== null);
  }
  for (const h of seen.happened) {
    if (h.what !== "noise" || h.n < mind.heard) continue;
    mind.heard = h.n + 1;
    mind.noise = { x: h.x, z: h.z };
    mind.done = [];
    mind.doing = { do: "listen", x: h.x, z: h.z, t: 0.7 };
    mind.way = [];
  }
  mind.wait -= dt;
  if (mind.wait <= 0) {
    mind.wait += LOOKS;
    look(room, seeker.sense, seen, glare, mind, me);
    const d = mind.doing.do;
    if (d === "walk" || d === "scan") {
      const isLast = me.pokes > 0 && seen.left !== null && seen.left < LAST;
      const key = isLast ? guess(seen, mind) : worth(seen, mind);
      const t = key === null ? null : seen.things.find((o) => o.key === key)!;
      const at = t && besides(room, eye, eye.y, t);
      if (t && at && go(room, mind, eye, at)) {
        if (mind.doing.do === "walk") mind.plan.unshift(mind.doing.stop);
        mind.doing = { do: "near", key: t.key };
      } else if (key !== null) mind.done.push(key);
    }
  }

  /** Turns that way; true once she faces it. */
  let turn = eye.turn;
  let tilt = eye.tilt;
  const face = (to: number, up: number, fast: number): boolean => {
    const off = wrap(to - eye.turn);
    turn = wrap(eye.turn + Math.sign(off) * Math.min(Math.abs(off), fast * dt));
    const rise = up - eye.tilt;
    tilt =
      eye.tilt + Math.sign(rise) * Math.min(Math.abs(rise), fast * 0.6 * dt);
    return Math.abs(off) < 0.06;
  };
  const faceTo = (at: { x: number; y?: number; z: number }, fast: number) =>
    face(
      Math.atan2(at.x - eye.x, at.z - eye.z),
      at.y === undefined
        ? DOWN
        : Math.max(
            -1.1,
            Math.atan2(at.y - eye.y, Math.max(0.3, gapOf(at, eye)))
          ),
      fast
    );
  /** On along her way: true once she is there. */
  const walk = (input: Input): boolean => {
    while (mind.way.length && gapOf(mind.way[0], eye) < 0.13) mind.way.shift();
    if (!mind.way.length) return true;
    mind.stuck = gapOf(mind.was, eye) > 0.004 ? 0 : mind.stuck + dt;
    mind.was = { x: eye.x, z: eye.z };
    if (mind.stuck > 2.5) {
      mind.way = [];
      return true;
    }
    const to = mind.way[0];
    faceTo(to, QUICK);
    const off = wrap(Math.atan2(to.x - eye.x, to.z - eye.z) - turn);
    if (Math.abs(off) < 0.5) input.walk = [Math.cos(off), Math.sin(-off)];
    return false;
  };

  const input: Input = {};
  const { doing } = mind;
  const the = (key: number) => seen.things.find((t) => t.key === key);
  switch (doing.do) {
    case "hm":
      doing.t -= dt;
      if (doing.t <= 0) onwards(room, mind, eye);
      break;
    case "listen":
      faceTo({ x: doing.x, z: doing.z }, QUICK);
      doing.t -= dt;
      if (doing.t <= 0) {
        // To whichever stop has the best look at it, and then on from there.
        mind.plan = planFrom(room, mind, doing, true);
        onwards(room, mind, eye);
      }
      break;
    case "walk":
      if (walk(input))
        mind.doing = { do: "scan", stop: doing.stop, n: 0, t: 0.45 };
      break;
    case "scan": {
      const { looks } = stopOf(room, doing.stop);
      if (doing.n >= looks.length) {
        onwards(room, mind, eye);
        break;
      }
      if (face(looks[doing.n], DOWN, SLOW)) {
        doing.t -= dt;
        if (doing.t <= 0) {
          doing.n += 1;
          doing.t = between(mind.dice, 0.3, 0.7);
        }
      }
      break;
    }
    case "near":
      if (walk(input))
        mind.doing = {
          do: "stare",
          key: doing.key,
          t: 0,
          long: between(mind.dice, 1.4, 2.4),
        };
      break;
    case "stare": {
      const t = the(doing.key);
      if (!t) {
        mind.doing = { do: "hm", t: 0.2 };
        break;
      }
      if (faceTo(middleOf(room, t), QUICK)) doing.t += dt;
      if (doing.t < doing.long) break;
      const odd = mind.eyed[t.key]?.odd ?? 0;
      const isLast = seen.left !== null && seen.left < LAST;
      if (
        me.pokes > 0 &&
        (next(mind.dice) < sure(odd, seen.left ?? 0) || isLast)
      ) {
        input.poke = t.key;
        mind.doing = { do: "poke", key: t.key, t: 0 };
      } else {
        mind.done.push(t.key);
        mind.doing = { do: "hm", t: 0.35 };
      }
      break;
    }
    case "poke": {
      const t = the(doing.key);
      if (t) faceTo(middleOf(room, t), QUICK);
      doing.t += dt;
      if (me.poking === null && doing.t > 0.2) {
        mind.done.push(doing.key);
        mind.doing = { do: "hm", t: 0.9 };
      }
      break;
    }
  }
  input.look = [turn, tilt];
  return input;
}
