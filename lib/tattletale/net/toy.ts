import { between, next, shuffled, type Rng } from "../rng";
import type { KindId } from "../types";
import { type Json, type Netted, PLAYER_IDS, type PlayerId } from "./types";

/**
 * A small game to try the wire with, until the real rooms are there: two
 * rooms, twelve things, hide as one of them, and be looked for. Metres; the
 * rooms are the ones in the design.
 */

export type Phase = "hide" | "seek" | "over";

export interface Body {
  x: number;
  z: number;
  /** 0 looks along -z; to the left is more. */
  yaw: number;
  pitch: number;
  /** The thing they are, by its id; null: themselves. */
  as: number | null;
  isFound: boolean;
}

export interface Thing {
  id: number;
  k: Kind;
  x: number;
  z: number;
  r: number;
}

/** What was poked last, and how long ago in seconds. */
export interface Poke {
  id: number | null;
  age: number;
  who: PlayerId | null;
}

interface Common {
  phase: Phase;
  /** Seconds left of it. */
  left: number;
  seeker: PlayerId;
  pokes: number;
  poke: Poke | null;
  /** How many there are still to find. */
  hidden: number;
}

export interface ToyState extends Common {
  bodies: Partial<Record<PlayerId, Body>>;
  things: Thing[];
  /** What each of them is when it is a thing. */
  guise: Partial<Record<PlayerId, { id: number; k: Kind; r: number }>>;
}

/** All that one device is told. */
export interface ToyView extends Common {
  bodies: Partial<Record<PlayerId, Body>>;
  /** Everything that stands about. To the seeker, hiders are in here too. */
  things: Thing[];
}

export interface ToyInput {
  /** Forward and to the right, -1 to 1. */
  f: number;
  s: number;
  yaw: number;
  pitch: number;
  /** A poke, or on and off being a thing. */
  act: boolean;
}

export const ROOM = { x0: -3, x1: 6, z0: 0, z1: 5, wall: 0, d0: 2, d1: 3.1 };
export const HIDE_S = 20;
export const SEEK_S = 60;
export const POKES = 5;
export const REACH = 2;
const SPEED = 2.2;
const HOW_MANY = 12;
const BODY = 0.2;

/** What may stand about. */
export const THINGS = [
  "teapot",
  "boots",
  "duck",
  "globe",
  "pumpkin",
  "teddy",
  "plant",
  "horse",
  "books",
  "can",
  "chair",
  "gramophone",
  "vase",
  "umbrellas",
  "stool",
] as const satisfies readonly KindId[];
export type Kind = (typeof THINGS)[number];

/** Half as wide as it is, and it can't be walked through. */
const SIZE: Partial<Record<Kind, number>> = {
  horse: 0.42,
  pumpkin: 0.3,
  chair: 0.3,
  gramophone: 0.3,
  teddy: 0.3,
};
export const sizeOf = (k: Kind): number => SIZE[k] ?? 0.24;

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));

/** One step on foot, round whatever is in the way. */
function walk(
  b: Body,
  input: ToyInput,
  things: readonly Thing[],
  dt: number
): void {
  b.yaw = input.yaw;
  b.pitch = input.pitch;
  const long = Math.hypot(input.f, input.s);
  if (long < 0.01) return;
  const v = (SPEED * dt * Math.min(1, long)) / long;
  const [sin, cos] = [Math.sin(b.yaw), Math.cos(b.yaw)];
  const was = b.x;
  let x = b.x + (-sin * input.f + cos * input.s) * v;
  let z = b.z + (-cos * input.f - sin * input.s) * v;
  for (const t of things) {
    if (t.id === b.as) continue;
    const far = Math.hypot(x - t.x, z - t.z);
    const least = sizeOf(t.k) + BODY;
    if (far >= least || far < 1e-4) continue;
    x = t.x + ((x - t.x) / far) * least;
    z = t.z + ((z - t.z) / far) * least;
  }
  x = clamp(x, ROOM.x0 + BODY, ROOM.x1 - BODY);
  z = clamp(z, ROOM.z0 + BODY, ROOM.z1 - BODY);
  // The wall between, but for the doorway in it.
  const isAtDoor = b.z > ROOM.d0 + BODY && b.z < ROOM.d1 - BODY;
  const isInWall = Math.abs(x - ROOM.wall) < BODY;
  if (!isAtDoor && (isInWall || Math.sign(was) !== Math.sign(x)))
    x = was >= ROOM.wall ? Math.max(x, BODY) : Math.min(x, -BODY);
  else if (isAtDoor && isInWall)
    z = clamp(z, ROOM.d0 + BODY + 1e-3, ROOM.d1 - BODY - 1e-3);
  b.x = x;
  b.z = z;
}

const mayWalk = (
  v: Pick<ToyView, "phase" | "seeker">,
  who: PlayerId,
  b: Body
) =>
  who === v.seeker
    ? v.phase === "seek"
    : v.phase === "hide" || (v.phase === "seek" && !b.isFound);

/** The thing that somebody looking that way from there would poke. */
export function pokedFrom(b: Body, things: readonly Thing[]): Thing | null {
  let best: Thing | null = null;
  let least = REACH;
  for (const t of things) {
    const [dx, dz] = [t.x - b.x, t.z - b.z];
    const along = -Math.sin(b.yaw) * dx - Math.cos(b.yaw) * dz;
    const aside = Math.abs(Math.cos(b.yaw) * dx - Math.sin(b.yaw) * dz);
    if (along <= 0 || along >= least || aside > sizeOf(t.k) + 0.08) continue;
    best = t;
    least = along;
  }
  return best;
}

/** Everything that stands about, whoever it is, in no telling order. */
function standing(s: ToyState): Thing[] {
  const out = [...s.things];
  for (const p of PLAYER_IDS) {
    const b = s.bodies[p];
    const g = s.guise[p];
    if (b && g && b.as !== null)
      out.push({ id: g.id, k: g.k, x: b.x, z: b.z, r: b.yaw });
  }
  return out.sort((a, b) => a.id - b.id);
}

function begin(r: Rng, n: number): Thing[] {
  const out: Thing[] = [];
  const kinds = shuffled(r, THINGS);
  // Two of a kind, often: what is one more?
  for (let tries = 0; out.length < n && tries < 400; tries += 1) {
    const isHall = next(r) < 0.3;
    const t: Thing = {
      id: 0,
      k: kinds[out.length % 8],
      x: isHall ? between(r, -2.6, -0.6) : between(r, 0.7, 5.6),
      z: between(r, 0.5, 4.5),
      r: between(r, -0.6, 0.6),
    };
    const isInWay =
      (Math.abs(t.x) < 1 && t.z > 1.4 && t.z < 3.7) ||
      out.some((o) => Math.hypot(o.x - t.x, o.z - t.z) < 0.95);
    if (!isInWay) out.push(t);
  }
  return out;
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && Math.abs(v) < 1e6;

const turn = (a: number, b: number, k: number) => {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * k;
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export const TOY: Netted<ToyState, ToyInput, ToyView> = {
  ticks: 60,
  idle: { f: 0, s: 0, yaw: 0, pitch: 0, act: false },
  still: (i) => ({ ...i, f: 0, s: 0, act: false }),
  merge: (old, next) => (old.act ? null : next),

  newState(players, seeker, seed) {
    const r: Rng = { s: seed };
    // Every thing's number is drawn from one hat, hiders' as well.
    const ids = shuffled(
      r,
      Array.from({ length: 60 }, (_, i) => i + 1)
    );
    const things = begin(r, HOW_MANY);
    for (const t of things) t.id = ids.pop()!;
    const bodies: ToyState["bodies"] = {};
    const guise: ToyState["guise"] = {};
    players.forEach((p, i) => {
      const isSeeker = p === seeker;
      bodies[p] = {
        x: isSeeker ? -2.4 : 2 + i * 0.7,
        z: 2.55,
        yaw: isSeeker ? -Math.PI / 2 : 0,
        pitch: 0,
        as: null,
        isFound: false,
      };
      if (!isSeeker)
        guise[p] = {
          id: ids.pop()!,
          k: things[Math.floor(next(r) * things.length)].k,
          r: 0,
        };
    });
    return {
      phase: "hide",
      left: HIDE_S,
      seeker,
      pokes: POKES,
      poke: null,
      hidden: players.length - 1,
      bodies,
      things,
      guise,
    };
  },

  step(s, inputs, dt) {
    if (s.phase === "over") return;
    const all = standing(s);
    for (const p of PLAYER_IDS) {
      const b = s.bodies[p];
      if (!b || !mayWalk(s, p, b)) continue;
      walk(b, inputs[p], all, dt);
      if (!inputs[p].act) continue;
      if (p !== s.seeker) {
        if (s.phase === "hide") b.as = b.as === null ? s.guise[p]!.id : null;
        continue;
      }
      if (s.pokes === 0) continue;
      const t = pokedFrom(b, all);
      const who = PLAYER_IDS.find((o) => t && s.bodies[o]?.as === t.id) ?? null;
      s.poke = { id: t?.id ?? null, age: 0, who };
      if (who !== null) {
        s.bodies[who]!.isFound = true;
        s.bodies[who]!.as = null;
        s.hidden -= 1;
      } else if (t) s.pokes -= 1;
    }
    if (s.poke) s.poke.age += dt;
    s.left -= dt;
    if (s.phase === "hide" && s.left <= 0) {
      s.phase = "seek";
      s.left = SEEK_S;
      // Time's up: whoever isn't anything yet is something now.
      for (const p of PLAYER_IDS)
        if (s.guise[p] && s.bodies[p]) s.bodies[p]!.as = s.guise[p]!.id;
    } else if (
      s.phase === "seek" &&
      (s.left <= 0 || s.hidden === 0 || s.pokes === 0)
    ) {
      s.phase = "over";
      s.left = 0;
    }
  },

  seenBy(s, player) {
    const { phase, left, seeker, pokes, poke, hidden } = s;
    const common = { phase, left, seeker, pokes, hidden };
    const all = standing(s);
    if (player !== seeker || phase === "over")
      return { ...common, poke, bodies: s.bodies, things: all };
    const me = s.bodies[seeker];
    // Eyes shut: not even told that there are things.
    if (phase === "hide")
      return { ...common, poke: null, bodies: { [seeker]: me }, things: [] };
    const bodies: ToyView["bodies"] = { [seeker]: me };
    for (const p of PLAYER_IDS)
      if (s.bodies[p]?.isFound) bodies[p] = s.bodies[p];
    return { ...common, poke, bodies, things: all };
  },

  readInput(raw) {
    if (!isObject(raw)) return null;
    const { f, s, yaw, pitch, act } = raw;
    if (![f, s, yaw, pitch].every(isNumber) || typeof act !== "boolean")
      return null;
    return {
      f: clamp(f as number, -1, 1),
      s: clamp(s as number, -1, 1),
      yaw: yaw as number,
      pitch: clamp(pitch as number, -1.4, 1.4),
      act,
    };
  },

  isView(raw): raw is Json & ToyView {
    if (!isObject(raw)) return false;
    const { phase, left, seeker, pokes, poke, hidden, bodies, things } = raw;
    return (
      (phase === "hide" || phase === "seek" || phase === "over") &&
      [left, seeker, pokes, hidden].every(isNumber) &&
      PLAYER_IDS.includes(seeker as PlayerId) &&
      (poke === null || (isObject(poke) && isNumber(poke.age))) &&
      isObject(bodies) &&
      Object.keys(bodies).every((k) => {
        const b = bodies[k];
        return (
          /^[0-3]$/.test(k) &&
          isObject(b) &&
          [b.x, b.z, b.yaw, b.pitch].every(isNumber) &&
          typeof b.isFound === "boolean" &&
          (b.as === null || isNumber(b.as))
        );
      }) &&
      Array.isArray(things) &&
      things.length <= 40 &&
      things.every(
        (t) =>
          isObject(t) &&
          [t.id, t.x, t.z, t.r].every(isNumber) &&
          THINGS.includes(t.k as Kind)
      )
    );
  },

  predict(view, me, input, dt) {
    const b = view.bodies[me];
    if (b && mayWalk(view, me, b)) walk(b, input, view.things, dt);
  },

  blend(a, b, k) {
    const was = new Map(a.things.map((t) => [t.id, t]));
    const bodies: ToyView["bodies"] = {};
    for (const p of PLAYER_IDS) {
      const to = b.bodies[p];
      const from = a.bodies[p];
      if (!to) continue;
      bodies[p] = from
        ? {
            ...to,
            x: mix(from.x, to.x, k),
            z: mix(from.z, to.z, k),
            yaw: turn(from.yaw, to.yaw, k),
            pitch: mix(from.pitch, to.pitch, k),
          }
        : { ...to };
    }
    return {
      ...b,
      bodies,
      things: b.things.map((t) => {
        const from = was.get(t.id);
        return from
          ? {
              ...t,
              x: mix(from.x, t.x, k),
              z: mix(from.z, t.z, k),
              r: turn(from.r, t.r, k),
            }
          : t;
      }),
    };
  },

  carry(from, into, me) {
    const mine = from.bodies[me];
    const old = into.bodies[me];
    if (!mine) return 0;
    into.bodies[me] = { ...mine };
    // And what we are is where we are.
    if (mine.as !== null)
      into.things = into.things.map((t) =>
        t.id === mine.as ? { ...t, x: mine.x, z: mine.z, r: mine.yaw } : t
      );
    return old ? Math.hypot(mine.x - old.x, mine.z - old.z) : 0;
  },

  isOver: (v) => v.phase === "over",
};
