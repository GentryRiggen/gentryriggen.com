import { between } from "../../../rng";
import { settle, wrap } from "../../place";
import { MOST_LEVEL } from "../../hiding";
import { asTurned, othersOf, reachOf, tallOf, type Turned } from "../../solid";
import type {
  Hider,
  Input,
  PlayerId,
  Pose,
  Seeker,
  State,
  Thing,
} from "../../types";
import type { Spot } from "../../way";
import { CUSHION, DEEP, HALL, STAND, START, WIDE } from "./hall";
import { wayOut } from "./route";

/**
 * The museum's own rule. You may creep while he looks for you: fetch his lost
 * bone from the far end, and bring it to his stand. Seen moving, he comes for
 * a sniff; move then and he carries you back to where you began, and the third
 * time it is over. Pure: all it keeps is `State.extra`.
 */
export interface Sneak {
  /** 0 is for somebody who has never won. */
  level: number;
  bone: {
    x: number;
    z: number;
    /** Who has it: nobody, or a player. */
    by: PlayerId | null;
    /** On his stand, where it belongs. */
    isHome: boolean;
  };
  /** Times he has carried somebody back. */
  caught: number;
  /** Who he carries now, for how long so far, and what way is left. */
  carry: { who: PlayerId; t: number; way: Spot[] } | null;
  /** How loud each has been, and how lately: a patter adds up. */
  loud: Partial<Record<PlayerId, number>>;
}

/** That often does he carry you back; a child as Bones finds you at once. */
export const LIVES = 3;
/** From there on he is as sharp as he gets. */
export const HIGHEST = 5;
/** As fast as that, it is Bones himself. */
export const HIS_WALK = 3.3;
/** Metres a second, as fast as you can go, and with the bone. */
export const FAST = 1.15;
const LADEN = 0.86;
/** Up to that share of it nobody hears you. */
export const QUIET = 0.62;
/** A patter that long is heard, from so far off. */
const PATTER = 0.45;
const EARSHOT = 14;
/** Near enough to take it, and to give it back. */
const REACH = 0.62;
const GIVE = 0.62;
/** Bending down for you, and how fast he trots with you in his mouth. */
export const LIFT = 0.9;
const TROT = 2.3;
/** How high his mouth is, with you in it. */
const MOUTH = 1.66;
/** And how far before his eyes. */
const HOLD = 0.9;
const DOWN = 0.7;
/**
 * The last time he takes you to his own stand, in the moonlight, and turns
 * round to show everybody; then it is over.
 */
const LAIR = { x: STAND.x1 + 0.75, z: STAND.z0 - 0.35, turn: 0.5 };
const KEPT = LIFT + 1.3;

export const sneakOf = (s: { extra?: unknown }): Sneak => s.extra as Sneak;
const isHider = (p: { role: string }): p is Hider => p.role === "hide";
const isSeeker = (p: { role: string }): p is Seeker => p.role === "seek";

/** `of` is 0 to 3: what he makes of it is in puppy.ts. */
export function begin(s: State, of: number): void {
  s.extra = {
    level: Math.round((of * HIGHEST) / MOST_LEVEL),
    bone: { x: CUSHION.x, z: CUSHION.z, by: null, isHome: false },
    caught: 0,
    carry: null,
    loud: {},
  } satisfies Sneak;
}

/** How much of the way along it is, without a jump at either end. */
const soft = (t: number) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};

const thingOf = (s: State, key: number): Thing =>
  s.things.find((t) => t.key === key)!;

/** How far that is from the nearest edge of his stand. */
export const offStand = (at: Spot): number =>
  Math.hypot(
    Math.max(STAND.x0 - at.x, 0, at.x - STAND.x1),
    Math.max(STAND.z0 - at.z, 0, at.z - STAND.z1)
  );

let fixed: Turned[] | null = null;
/** All that is in the way of somebody on the floor. */
function blocksFor(s: State, key: number): Turned[] {
  fixed ??= HALL.solids.map(asTurned);
  return [...fixed, ...othersOf(HALL, s.things, key)].filter((b) => b.y0 < 0.3);
}

/** As near to there as something round will go: out of all that. */
function clear(blocks: readonly Turned[], r: number, to: Spot): Spot {
  let { x, z } = to;
  for (let i = 0; i < 3; i += 1) {
    for (const b of blocks) {
      const [ox, oz] = [x - b.x, z - b.z];
      if (Math.abs(ox) + Math.abs(oz) > b.hx + b.hz + r * 2) continue;
      // In its own directions, as it is turned.
      const u = ox * b.cos - oz * b.sin;
      const w = ox * b.sin + oz * b.cos;
      const nu = Math.max(-b.hx, Math.min(b.hx, u));
      const nw = Math.max(-b.hz, Math.min(b.hz, w));
      let [du, dw] = [u - nu, w - nw];
      const gap = Math.hypot(du, dw);
      if (gap >= r) continue;
      if (gap > 1e-6) {
        du *= (r - gap) / gap;
        dw *= (r - gap) / gap;
      } else {
        // Inside of it: out by the nearest side.
        const [eu, ew] = [b.hx - Math.abs(u), b.hz - Math.abs(w)];
        du = eu < ew ? Math.sign(u || 1) * (eu + r) : 0;
        dw = eu < ew ? 0 : Math.sign(w || 1) * (ew + r);
      }
      x += du * b.cos + dw * b.sin;
      z += -du * b.sin + dw * b.cos;
    }
    x = Math.max(r, Math.min(WIDE - r, x));
    z = Math.max(r, Math.min(DEEP - r, z));
  }
  return { x, z };
}

function creep(
  s: State,
  k: Sneak,
  who: PlayerId,
  me: Hider,
  input: Input | undefined,
  dt: number
): void {
  const thing = thingOf(s, me.key);
  let [x, z] = input?.walk ?? [0, 0];
  const much = Math.hypot(x, z);
  const was = k.loud[who] ?? 0;
  if (much < 0.06) {
    k.loud[who] = Math.max(0, was - dt);
    return;
  }
  if (much > 1) [x, z] = [x / much, z / much];
  const far = FAST * (k.bone.by === who ? LADEN : 1) * dt;
  const from = thing.pose;
  const blocks = blocksFor(s, me.key);
  const r = Math.min(...Object.values(reachOf(HALL, thing.kind)));
  const go = (by: number) => {
    const [sin, cos] = [Math.sin(by), Math.cos(by)];
    const to = clear(blocks, Math.max(0.12, r), {
      x: from.x + (x * cos + z * sin) * far,
      z: from.z + (z * cos - x * sin) * far,
    });
    // How much nearer that is to where you wanted to go.
    const on = (to.x - from.x) * x + (to.z - from.z) * z;
    return { ...to, on };
  };
  let at = go(0);
  const whole = Math.min(1, much) ** 2 * far;
  // Right up against something, you slip round it: nobody steers that finely.
  if (at.on < whole * 0.4)
    for (const by of [1.15, -1.15]) {
      const other = go(by);
      if (other.on > at.on + whole * 0.02) at = other;
    }
  const gone = Math.hypot(at.x - from.x, at.z - from.z);
  if (gone < far * 0.04) return;
  thing.pose = { ...from, x: at.x, z: at.z, y: 0, on: "floor" };
  thing.isStirring = true;
  k.loud[who] =
    Math.min(1, much) > QUIET && gone > far * 0.3
      ? was + dt
      : Math.max(0, was - dt);
  if (k.loud[who]! < PATTER) return;
  k.loud[who] = 0;
  const isHeard = s.players.some(
    (p) => isSeeker(p) && Math.hypot(p.eye.x - at.x, p.eye.z - at.z) < EARSHOT
  );
  if (!isHeard) return;
  s.n += 1;
  s.happened.push({
    n: s.n,
    t: s.t,
    what: "noise",
    x: at.x + between(s.dice, -0.6, 0.6),
    z: at.z + between(s.dice, -0.6, 0.6),
  });
  if (s.happened.length > 24) s.happened.shift();
}

/** What is there to be picked up, and where it goes. */
function fetch(k: Sneak, who: PlayerId, { x, z }: Pose): void {
  const { bone } = k;
  if (bone.isHome) return;
  if (bone.by === null && Math.hypot(bone.x - x, bone.z - z) < REACH)
    bone.by = who;
  if (bone.by !== who) return;
  bone.x = x;
  bone.z = z;
  if (offStand({ x, z }) < GIVE) {
    bone.by = null;
    bone.isHome = true;
    bone.x = (STAND.x0 + STAND.x1) / 2;
    bone.z = (STAND.z0 + STAND.z1) / 2;
  }
}

/** Somewhere free near the start, for whoever is put down. */
function home(s: State, me: Hider): Pose {
  const thing = thingOf(s, me.key);
  const others = othersOf(HALL, s.things, me.key);
  for (const [dx, dz] of [
    [0, 0],
    [0, -0.6],
    [0, 0.6],
    [0, -1.1],
    [0, 1.1],
  ]) {
    const at = settle(HALL, others, thing.kind, {
      ...HALL.start,
      x: START.x + dx,
      z: START.z + dz,
    });
    if (at) return at;
  }
  return HALL.start;
}

/** He has you, and off you go together. */
function carried(s: State, k: Sneak, dt: number): void {
  const { carry } = k;
  if (!carry) return;
  const me = s.players[carry.who];
  const him = s.players.find(isSeeker);
  if (!isHider(me) || !him) return;
  const thing = thingOf(s, me.key);
  const { eye } = him;
  carry.t += dt;
  const ahead = (far: number): Spot => ({
    x: eye.x + Math.sin(eye.turn) * far,
    z: eye.z + Math.cos(eye.turn) * far,
  });
  if (carry.way.length && carry.t > LIFT) {
    let left = TROT * soft((carry.t - LIFT) / 0.5) * dt;
    while (left > 0 && carry.way.length) {
      const [next] = carry.way;
      const gap = Math.hypot(next.x - eye.x, next.z - eye.z);
      const turn = Math.atan2(next.x - eye.x, next.z - eye.z);
      if (gap > 0.05) {
        const off = Math.atan2(
          Math.sin(turn - eye.turn),
          Math.cos(turn - eye.turn)
        );
        eye.turn += off * Math.min(1, dt * 5);
      }
      const by = Math.min(left, gap);
      if (gap > 0) {
        eye.x += ((next.x - eye.x) / gap) * by;
        eye.z += ((next.z - eye.z) / gap) * by;
      }
      left -= by;
      if (gap <= by + 1e-6) carry.way.shift();
    }
    // From here on it is how long ago he got there.
    if (!carry.way.length) carry.t = LIFT;
  }
  eye.tilt = -0.25;
  // The last time he keeps you, and his tail goes.
  const isKept = k.caught >= LIVES;
  if (isKept && !carry.way.length && carry.t >= LIFT)
    eye.turn += wrap(LAIR.turn - eye.turn) * Math.min(1, dt * 4);
  const isThere = !isKept && !carry.way.length;
  const end = isThere ? (carry.t - LIFT) / DOWN : 0;
  const up = soft(carry.t / LIFT) * (1 - soft(end));
  const mouth = ahead(HOLD);
  const to = isThere ? home(s, me) : mouth;
  const on = soft(isThere ? end : carry.t / LIFT);
  const from = isThere ? mouth : thing.pose;
  thing.pose = {
    ...thing.pose,
    x: from.x + (to.x - from.x) * on,
    z: from.z + (to.z - from.z) * on,
    // By the top of it, as a puppy has a toy.
    y: Math.max(0, MOUTH - tallOf(HALL, thing.kind)) * up,
  };
  thing.isStirring = false;
  if (isThere && end >= 1) {
    thing.pose = { ...home(s, me) };
    k.carry = null;
  }
}

/** True: it is over. */
export function turn(
  s: State,
  inputs: Readonly<Partial<Record<PlayerId, Input>>>,
  dt: number
): boolean {
  const k = s.extra as Sneak | undefined;
  // On somebody else's iPad a step is only guessed at.
  if (s.phase !== "seek" || !k) return false;
  s.players.forEach((p, i) => {
    const who = i as PlayerId;
    if (!isHider(p) || p.isFound || k.carry?.who === who) return;
    creep(s, k, who, p, inputs[who], dt);
    fetch(k, who, thingOf(s, p.key).pose);
  });
  carried(s, k, dt);
  if (k.bone.isHome) return true;
  // Nobody has it and it is morning: a little easier for you the next time.
  if (s.rules.walk >= HIS_WALK && s.since > s.rules.seek - 0.1) {
    for (const p of s.players) if (isHider(p)) p.isFound = true;
    return true;
  }
  const { carry } = k;
  if (k.caught < LIVES || (carry && (carry.way.length || carry.t < KEPT)))
    return false;
  for (const p of s.players) if (isHider(p)) p.isFound = true;
  return true;
}

/** He has somebody: what they had falls where it is, and they go back. */
export function caught(s: State, who: PlayerId): boolean {
  const k = sneakOf(s);
  if (s.rules.walk < HIS_WALK) return false;
  const him = s.players.find(isSeeker)!;
  const me = s.players[who] as Hider;
  k.caught += 1;
  if (k.bone.by === who) {
    const { x, z } = thingOf(s, me.key).pose;
    Object.assign(k.bone, { x, z, by: null });
  }
  const to = k.caught >= LIVES ? LAIR : { x: START.x + 1.9, z: START.z - 1.2 };
  const way = wayOut(him.eye, to) ?? [];
  k.carry = { who, t: 0, way };
  return true;
}

/** What a device may know of all that. */
export interface Told {
  level: number;
  caught: number;
  isHome: boolean;
  isCarrying: boolean;
  /** Where the bone is; to whoever seeks, never while somebody has it. */
  bone: Spot | null;
  /** You have it. */
  isMine: boolean;
}

const cm = (v: number) => Math.round(v * 100) / 100;

export function tell(s: State, to: PlayerId): Told | undefined {
  const k = s.extra as Sneak | undefined;
  if (!k) return undefined;
  const isSeeking = s.players[to].role === "seek" && s.phase !== "over";
  const { bone } = k;
  return {
    level: k.level,
    caught: k.caught,
    isHome: bone.isHome,
    isCarrying: k.carry !== null,
    bone:
      isSeeking && bone.by !== null ? null : { x: cm(bone.x), z: cm(bone.z) },
    isMine: bone.by === to,
  };
}

const isIn = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === "number" && v >= lo && v <= hi;

/** All of it, and nothing else: it may come from a stranger's iPad. */
export function isTold(v: unknown): v is Told {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return false;
  const { level, caught, isHome, isCarrying, bone, isMine, ...more } =
    v as Record<string, unknown>;
  const at = bone as Spot | null | undefined;
  return (
    Object.keys(more).length === 0 &&
    isIn(level, 0, 99) &&
    isIn(caught, 0, 99) &&
    [isHome, isCarrying, isMine].every((b) => typeof b === "boolean") &&
    (at === null ||
      (typeof at === "object" &&
        Object.keys(at).length === 2 &&
        isIn(at.x, -1, WIDE + 1) &&
        isIn(at.z, -1, DEEP + 1)))
  );
}
