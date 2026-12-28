import type { ShipId, WreckId } from "../ships/types";
import { sampleTrack, type BodyPose, type SimTrack } from "../sim/track";
import { hullHalfBreadth, sectionAt } from "../sim/geometry";
import { shipToEarth, earthToShip, type V3 } from "../walk/slope";
import { tiltDeg } from "./boatPeople";
import {
  berthFor,
  boardAll,
  STEP_OVER_S,
  type NetWay,
  type Rescue,
  type Rescuer,
} from "./rescue";
import { isInShip, type SplashShape, type SplashSpot } from "./splashShape";
import {
  afloatBursts,
  anywayBursts,
  splashBursts,
  WAY_MS,
  type SplashBurst,
} from "./splashWindow";

/**
 * People in the water (design 2026-12-25, "People in the water"), pure: as
 * she tips, some of her people slide down her deck, hop off the rail, tumble
 * or cannonball in, pop up in their lifejackets, swim to a small boat that
 * has come for them, and climb in. Who, where and when come from her track
 * alone, so a scrub, a replay, slow motion and the film all show the same.
 *
 * The rules: a fall is kept only if its whole way down is clear of her, the
 * swim is clear of her, her propellers, the ship that struck her and the
 * land, and they are in the boat before the run ends. One that can't be is
 * never shown at all. Nobody is hurt, and nobody is left in the water.
 *
 * Earth frame: x, y level, z up, the sea at z = 0 (three's x, −z, y).
 */

export type JumpKind =
  "hop" | "star" | "cannonball" | "tumble" | "dive" | "twirl";
/** How they come to the rail. */
export type LeadKind = "stand" | "run" | "slide";

const G = 9.81;
/** Their hips over their feet, standing (m; the drawn figure's). */
const HIP_M = 0.87;
/** How deep they float: the water at their chest (feet under it, m). */
const FLOAT_M = 1.24;
/** Splash to bobbing up again (s). */
export const DUNK_S = 1.5;
export const SWIM_MS = 1.55;
export const CLIMB_S = 1.5;
/** The highest anybody drops from (m). */
export const DROP_MAX_M = 34;
/** ... and with everybody jumping: the biggest cruise ships' rails (m). */
const CROWD_DROP_M = 62;
const DROP_MIN_M = 1.2;
/** Kept clear of her on the way down, and in the water (m). */
export const FALL_CLEAR_M = 0.45;
export const SWIM_CLEAR_M = 0.8;
/** ... and a boat's middle. */
const CRAFT_CLEAR_M = 7;
/** Everyone is aboard this long before the run's end (s). */
const SAFE_BY_S = 2;
/** The queue at a boat's side: one climbs in after another. */
const QUEUE_S = 1.1;
/** A boat's way in from this far out, and how fast (m, m/s). */
const COMES_M = 85;
const COMES_MS = 3.4;
const LEAVES_MS = 1.3;
const LEAVES_M = 60;

/** Real speed from this long before the first jump to this long after the
 *  last splash (s): long enough to see them bob up and be fetched. */
const WATCH_BEFORE_S = 3;
const WATCH_AFTER_S = 14;
/** ... and with everybody in the water, long enough to see them all bob. */
const WATCH_CROWD_S = 32;
/** Everybody (1.80): the boats come this long after the last jump, or this
 *  long before the run ends if that is sooner. */
const CROWD_BOBS_S = 36;
const CROWD_FETCH_S = 27;
/** How far out from her they gather, and how far apart (m). */
const CROWD_OUT_M = [5, 34] as const;
/** ... with a big ship coming, a bigger crowd further out. */
const BIG_OUT_M = [5, 48] as const;
const CROWD_APART_M = 2.1;
/** Kept clear of a boat's way in (m), and tries at one place at a rail. */
const LANE_M = 3;
const SPOT_TRIES = 3;
/** A crowd's boats are gone this long after they came, if the run goes on. */
const CROWD_GONE_S = 200;
/** ... and the most a crowd's plan looks at the water, so it never stalls the
 *  game: whoever has a place by then is the crowd. */
const CROWD_LOOKS = 320_000;
/** Everybody who jumps this long before the story ends, or less, waits in the
 *  water for the big ship (s); small boats fetch the others. */
const WAITS_S = 450;
/** Fewer than this is no crowd: another time is tried (1.86). */
const CROWD_LEAST = 40;
/** Off a ship that stays up, she comes this long after the last jump (s). */
const COMES_AFTER_S = 34;

export type CraftKind = "row" | "motor" | "raft";
export const CRAFT_SIZE: Record<
  CraftKind,
  { length: number; beam: number; depth: number; seats: number }
> = {
  row: { length: 7.8, beam: 2.35, depth: 0.95, seats: 8 },
  motor: { length: 8, beam: 2.7, depth: 1, seats: 9 },
  raft: { length: 4.6, beam: 3, depth: 0.3, seats: 4 },
};

/** A small boat (or a raft of planks) that picks people up. */
export interface SplashCraft {
  kind: CraftKind;
  /** Where it waits (earth), and the way out from her (unit). */
  x: number;
  y: number;
  ux: number;
  uy: number;
  /** Its heading while it waits (rad, +x toward +y). */
  yaw: number;
  /** Drawn from here. */
  showT: number;
  arriveT: number;
  leaveT: number;
  /** Everybody (1.81): it has taken them ashore by here, in a long run. */
  goneT?: number;
  seats: number;
}

export interface SplashPerson {
  who: number;
  kind: JumpKind;
  lead: LeadKind;
  /**
   * Which part of her they are on, and their way over her to where they
   * jump (ship frame; one point for somebody standing there).
   */
  part: BodyPose["part"];
  path: readonly V3[];
  /** They are at the rail from here (shown s). */
  showT: number;
  leadT: number;
  jumpT: number;
  hitT: number;
  /** The jump (earth): from, and its speed. */
  p0: V3;
  v0: V3;
  /** Where they splash in, and where they bob up. */
  hit: V3;
  up: V3;
  /** Everybody (1.80): where they swim to and bob about, and from when. */
  hold?: V3;
  holdT?: number;
  /** ... and when they set off for it (`swimT` is off for the boat). */
  offT?: number;
  yaw: number;
  /** Turns of a tumble or a twirl. */
  turns: number;
  /** Off for the boat, there, climbing, and in it. */
  swimT: number;
  reachT: number;
  climbT: number;
  safeT: number;
  craft: number;
  seat: number;
  /** The big ship's (1.84): no boat (`craft` −1), up a net of hers. */
  net?: NetWay;
  /** How big the splash is (1 a hop). */
  splash: number;
}

export interface SplashPlan {
  people: SplashPerson[];
  crafts: SplashCraft[];
  bursts: readonly SplashBurst[];
  /** Played at real speed: from the first jump to the last one's splash. */
  windows: readonly { from: number; to: number }[];
  /** Where the movie camera watches each burst from. */
  shots: SplashShot[];
  /** The big ship that comes for them (1.84). */
  rescue?: Rescue;
}

/** A camera beside the splashes (earth, sim axes), sliding along with them. */
export interface SplashShot {
  from: number;
  to: number;
  a: { at: V3; look: V3 };
  b: { at: V3; look: V3 };
}

export interface SplashOptions {
  /** The most people and boats (the quality tier's). */
  people: number;
  crafts: number;
  /** Modern boats (orange, with an engine). */
  modern: boolean;
  /**
   * Everybody jumps (1.80): a crowd, who swim clear of her and bob about
   * together until the boats come for them, late.
   */
  isEveryone?: boolean;
  /**
   * The big ships that could come for a crowd of this many (1.84), best
   * first; and when the run's story ends (its last frame if missing).
   */
  rescue?: { by: readonly Rescuer[]; people: number; endT?: number };
  /**
   * Whether something else is within `margin` of an earth point then: the
   * ship that struck her, the land, a wharf.
   */
  isBlocked?: (x: number, y: number, t: number, margin: number) => boolean;
}

function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1)
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Her poses by the half second, and what is solid of her there. */
class Lies {
  private readonly known = new Map<number, BodyPose[]>();
  private readonly q: V3 = [0, 0, 0];
  /** The highest anybody drops from (m). */
  drop = DROP_MAX_M;
  /** Places on the water looked at so far (`CROWD_LOOKS`). */
  looks = 0;
  constructor(
    readonly track: SimTrack,
    readonly shape: SplashShape,
    readonly isBlocked: SplashOptions["isBlocked"]
  ) {}

  lie(t: number): BodyPose[] {
    const key = Math.round(t * 2);
    let b = this.known.get(key);
    if (!b) {
      b = sampleTrack(this.track, key / 2).bodies;
      this.known.set(key, b);
    }
    return b;
  }

  partOf(x: number, t: number): BodyPose["part"] {
    const b = this.lie(t);
    if (b.length === 1 || this.track.breakX === null) return b[0].part;
    return x > this.track.breakX ? "bow" : "stern";
  }

  pose(part: BodyPose["part"], t: number): BodyPose | undefined {
    return this.lie(t).find((b) => b.part === part);
  }

  /** Whether an earth point is within `margin` of her then. */
  hits(x: number, y: number, z: number, t: number, margin: number): boolean {
    const { breakX } = this.track;
    for (const b of this.lie(t)) {
      const q = earthToShip(b, [x, y, z], this.q);
      const from = b.part === "bow" && breakX !== null ? breakX : -Infinity;
      const to = b.part === "stern" && breakX !== null ? breakX : Infinity;
      if (isInShip(this.shape, q[0], q[1], q[2], margin, from, to)) return true;
    }
    return false;
  }

  /** Whether a place on the water is within `margin` of anything then. */
  sea(x: number, y: number, t: number, margin: number): boolean {
    this.looks += 1;
    return (
      this.hits(x, y, 0.5, t, margin) ||
      this.hits(x, y, -1.5, t, margin) ||
      (this.isBlocked?.(x, y, t, margin) ?? false)
    );
  }
}

const LEAD_S = { run: 1.5, slide: 1 } as const;

/** Seconds a lead of `m` metres takes on a slope (rad). */
function leadS(lead: LeadKind, m: number, slope: number): number {
  if (lead === "stand") return 0;
  if (lead === "run") return Math.max(LEAD_S.run, m / 3.2);
  return Math.min(
    4,
    Math.max(LEAD_S.slide, Math.sqrt((2 * m) / (3 * Math.sin(slope) + 0.6)))
  );
}

/**
 * Everyone who comes off her in a finished run, or null for one that stays
 * up (unless everybody jumps).
 */
export function splashPlan(
  track: SimTrack | null,
  ship: ShipId,
  story: WreckId,
  shape: SplashShape,
  opts: SplashOptions
): SplashPlan | null {
  const steps = splashPlanSteps(track, ship, story, shape, opts);
  for (;;) {
    const s = steps.next();
    if (s.done) return s.value;
  }
}

/** `splashPlan` a person at a time: a big crowd is worked out over many
 *  frames, so the game never stops for it. */
export function* splashPlanSteps(
  track: SimTrack | null,
  ship: ShipId,
  story: WreckId,
  shape: SplashShape,
  opts: SplashOptions
): Generator<void, SplashPlan | null> {
  if (!track || track.frames.length < 2) return null;
  const own = splashBursts(track);
  if (!opts.isEveryone)
    return yield* planSteps(track, ship, story, shape, opts, own, null);
  const usual = own.length > 0 ? own : afloatBursts(track);
  // Her own best times first; then any time at all (1.86).
  let best: SplashPlan | null = null;
  const anyway = anywayBursts(track).map((b) => [b]);
  for (const bursts of [usual, ...anyway]) {
    if (bursts.length === 0) continue;
    if (opts.rescue && opts.rescue.by.length > 0) {
      const plan = yield* withRescue(track, ship, story, shape, opts, bursts);
      if (plan) return plan;
    }
    const plan = yield* planSteps(
      track,
      ship,
      story,
      shape,
      opts,
      bursts,
      null
    );
    if (plan && plan.people.length > (best?.people.length ?? 0)) best = plan;
    if (best && best.people.length >= Math.min(CROWD_LEAST, opts.people))
      return best;
  }
  return best;
}

/** Who waits for the big ship, and which way she must lie. */
interface Waits {
  /** She comes at (shown s). */
  fromT: number;
  /** Only off this side of a hull still in the way (unit, earth). */
  way: readonly [number, number] | null;
}

function* withRescue(
  track: SimTrack,
  ship: ShipId,
  story: WreckId,
  shape: SplashShape,
  opts: SplashOptions,
  bursts: readonly SplashBurst[]
): Generator<void, SplashPlan | null> {
  const { by, people, endT } = opts.rescue!;
  const last = track.frames[track.frames.length - 1].t;
  const isAfloat = track.sankAtT === null && splashBursts(track).length === 0;
  const after = bursts[bursts.length - 1].to + COMES_AFTER_S;
  const fromT = isAfloat ? after : Math.max(after, endT ?? last);
  const lies = new Lies(track, shape, opts.isBlocked);
  const pose = lies.lie(fromT)[0];
  const out: [number, number] = [-Math.sin(pose.yaw), Math.cos(pose.yaw)];
  const back: [number, number] = [-out[0], -out[1]];
  // (Her low side first.)
  const ways = pose.roll > 0 ? [back, out] : [out, back];
  const isGone = track.sankAtT !== null;
  for (const way of isGone ? [null] : ways) {
    const plan = yield* planSteps(
      track,
      ship,
      story,
      shape,
      { ...opts, people },
      bursts,
      { fromT, way }
    );
    if (!plan) continue;
    const waiting = plan.people.filter((p) => p.craft < 0);
    if (waiting.length < 25) continue;
    const crowd = waiting.map((p) => ({
      at: waitsAt(p),
      swimT: 0,
      reachT: 0,
      climbT: 0,
      safeT: 0,
      net: undefined as NetWay | undefined,
    }));
    const isClear = (x: number, y: number, z: number, m: number) =>
      !lies.hits(x, y, z, fromT, m) &&
      !(opts.isBlocked?.(x, y, fromT, m) ?? false);
    for (const who of by) {
      const rescue = berthFor(who, crowd, way ? [way] : ways, isClear, fromT);
      yield;
      if (!rescue) continue;
      const ok = boardAll(
        rescue,
        crowd,
        (i) => waiting[i].holdT ?? waiting[i].swimT,
        (a, b) => {
          const m = Math.hypot(b[0] - a[0], b[1] - a[1]);
          for (let d = 0; d < m; d += 5)
            if (
              lies.sea(
                a[0] + ((b[0] - a[0]) * d) / m,
                a[1] + ((b[1] - a[1]) * d) / m,
                fromT,
                SWIM_CLEAR_M
              )
            )
              return false;
          return true;
        }
      );
      if (ok.filter(Boolean).length < waiting.length * 0.6) continue;
      waiting.forEach((p, i) => {
        if (p.hold) p.offT = p.swimT;
        const c = crowd[i];
        p.swimT = c.swimT;
        p.reachT = c.reachT;
        p.climbT = c.climbT;
        p.safeT = c.safeT;
        p.net = c.net;
      });
      // Anybody with no way to her is never shown at all.
      const lost = new Set(waiting.filter((_, i) => !ok[i]));
      plan.people = plan.people.filter((p) => !lost.has(p));
      plan.people.forEach((p, i) => (p.who = i));
      plan.rescue = rescue;
      plan.windows = [
        ...plan.windows.map((w) => ({
          from: w.from,
          to: isAfloat ? rescue.to : w.to,
        })),
        ...(isAfloat ? [] : [{ from: rescue.from - 0.5, to: rescue.to }]),
      ];
      return plan;
    }
  }
  return null;
}

function* planSteps(
  track: SimTrack,
  ship: ShipId,
  story: WreckId,
  shape: SplashShape,
  opts: SplashOptions,
  bursts: readonly SplashBurst[],
  waits: Waits | null
): Generator<void, SplashPlan | null> {
  if (bursts.length === 0 || shape.spots.length === 0) return null;
  const lies = new Lies(track, shape, opts.isBlocked);
  // (The game's own crowd, a big ship coming or not.)
  if (waits || opts.rescue) lies.drop = CROWD_DROP_M;
  const rnd = mulberry(seedOf(`${ship}/${story}`));
  let plan: SplashPlan = {
    people: [],
    crafts: [],
    bursts: [],
    windows: [],
    shots: [],
  };
  const endT = track.frames[track.frames.length - 1].t;
  let before = Math.min(20, bursts[0].from);
  for (const b of bursts) {
    const isWaiting = waits !== null && waits.fromT - b.to < WAITS_S;
    // Tried where it is, then (her rails are under already) a bit earlier.
    const want = Math.round(opts.people * b.share);
    let best: SplashPlan | null = null;
    for (const early of [0, 45, 120, 240, 480]) {
      const from = b.from - early;
      if (from < before) break;
      const burst = { ...b, from, to: b.to - early };
      const one: SplashPlan = {
        people: [...plan.people],
        crafts: [...plan.crafts],
        bursts: [...plan.bursts, burst],
        windows: [],
        shots: [],
      };
      yield* fill(
        one,
        burst,
        lies,
        rnd,
        opts,
        endT,
        isWaiting ? waits : null,
        waits?.way ?? null
      );
      if (!best || one.people.length > best.people.length) best = one;
      if (
        best.people.length - plan.people.length >=
        Math.min(want * 0.6, isWaiting ? 90 : Infinity)
      )
        break;
    }
    if (!best || best.people.length - plan.people.length < 3) continue;
    plan = best;
    before = plan.bursts[plan.bursts.length - 1].to + 30;
  }
  if (plan.people.length === 0) return null;
  // Boats leave with everybody in.
  plan.crafts.forEach((c, i) => {
    const safe = plan.people.filter((p) => p.craft === i).map((p) => p.safeT);
    c.leaveT = Math.max(...safe) + 2.5;
  });
  plan.windows = plan.bursts.map((b) => {
    const mine = plan.people.filter(
      (p) => p.jumpT >= b.from - 1 && p.jumpT <= b.to + 1
    );
    return {
      from: Math.min(...mine.map((p) => p.leadT)) - WATCH_BEFORE_S,
      to:
        Math.max(...mine.map((p) => p.hitT)) +
        (opts.isEveryone ? WATCH_CROWD_S : WATCH_AFTER_S),
    };
  });
  plan.shots = plan.bursts.flatMap((b, i) => {
    const s = shotOf(plan, b, plan.windows[i], lies);
    return s ? [s] : [];
  });
  return plan;
}

/** How far off the movie camera stands, how high, and how far round from
 *  square on (m, m, rad). */
const SHOT_M = [62, 105] as const;
const SHOT_UP_M = 0.2;
const SHOT_TURN = 0.5;

/** The camera for a burst: off the side most of them jump from. */
function shotOf(
  plan: SplashPlan,
  b: SplashBurst,
  window: { from: number; to: number },
  lies: Lies
): SplashShot | null {
  const mine = plan.people.filter(
    (p) => p.jumpT >= b.from - 1 && p.jumpT <= b.to + 1
  );
  // The way out most of them go.
  let ux = 0;
  let uy = 0;
  let most = -Infinity;
  for (const p of mine) {
    const c = Math.cos(p.yaw);
    const s = Math.sin(p.yaw);
    const with_ = mine.filter(
      (q) => c * Math.cos(q.yaw) + s * Math.sin(q.yaw) > 0.7
    ).length;
    if (with_ > most) {
      most = with_;
      ux = c;
      uy = s;
    }
  }
  const side = mine.filter(
    (q) => ux * Math.cos(q.yaw) + uy * Math.sin(q.yaw) > 0.3
  );
  side.sort((p, q) => p.jumpT - q.jumpT);
  const middle = (list: SplashPerson[]): { look: V3; wide: number } => {
    const look: V3 = [0, 0, 0];
    for (const p of list) {
      look[0] += (p.p0[0] * 0.4 + p.up[0] * 0.6) / list.length;
      look[1] += (p.p0[1] * 0.4 + p.up[1] * 0.6) / list.length;
      look[2] += (p.p0[2] * 0.42) / list.length;
    }
    // (Most of them, not the odd one at the far end.)
    const off = list
      .map((p) =>
        Math.abs(-uy * (p.up[0] - look[0]) + ux * (p.up[1] - look[1]))
      )
      .sort((p, q) => p - q);
    return { look, wide: off[Math.floor(off.length * 0.8)] ?? 0 };
  };
  const half = Math.ceil(side.length / 2);
  const first = middle(side.slice(0, half));
  const second = middle(side.slice(half - 1));
  const far = Math.max(
    SHOT_M[0],
    Math.min(SHOT_M[1], 40 + 1.5 * Math.max(first.wide, second.wide))
  );
  for (const m of [far, far * 1.25, far * 1.5])
    for (const turned of [SHOT_TURN, -SHOT_TURN, 0, 0.9, -0.9]) {
      const c = Math.cos(turned);
      const s = Math.sin(turned);
      const x = ux * c - uy * s;
      const y = ux * s + uy * c;
      const stand = (look: V3): V3 => [
        look[0] + x * m,
        look[1] + y * m,
        Math.max(7, m * SHOT_UP_M),
      ];
      const a = { look: first.look, at: stand(first.look) };
      const z = { look: second.look, at: stand(second.look) };
      let clear = true;
      for (let t = window.from - 2; clear && t <= window.to + 2; t += 4)
        for (const p of [a, z])
          for (const u of [1, 0.75])
            clear =
              clear &&
              !lies.sea(
                p.look[0] + (p.at[0] - p.look[0]) * u,
                p.look[1] + (p.at[1] - p.look[1]) * u,
                t,
                u === 1 ? 12 : 2
              );
      if (clear) return { from: window.from + 0.5, to: window.to - 4, a, b: z };
    }
  return null;
}

/** The movie camera's place at `t` (earth), or null outside the splashes. */
export function splashShotAt(
  plan: SplashPlan | null,
  t: number,
  out: { at: V3; look: V3 }
): boolean {
  for (const s of plan?.shots ?? []) {
    if (t < s.from || t > s.to) continue;
    const u = smooth((t - s.from) / (s.to - s.from));
    for (let i = 0; i < 3; i += 1) {
      out.at[i] = s.a.at[i] + (s.b.at[i] - s.a.at[i]) * u;
      out.look[i] = s.a.look[i] + (s.b.look[i] - s.a.look[i]) * u;
    }
    return true;
  }
  return false;
}

function* fill(
  plan: SplashPlan,
  burst: SplashBurst,
  lies: Lies,
  rnd: () => number,
  opts: SplashOptions,
  endT: number,
  /** The big ship they wait for; null: small boats fetch them. */
  waits: Waits | null,
  way: Waits["way"]
): Generator<void, void> {
  const { shape } = lies;
  const boats = Math.max(2, Math.round(opts.crafts * burst.share));
  const all = Math.round(opts.people * burst.share);
  // (No more than their boats hold.)
  const want = waits ? all : Math.min(all, boats * 8);
  const first = plan.crafts.length;
  const spots = placesAt(shape, lies, burst.from, burst.to);
  const isHull = burst.off === "hull";
  if (!isHull && spots.length === 0) return;
  let made = 0;
  const steps = want;
  // A crowd tries many more places: one that never works is dropped.
  const failed = new Map<SplashSpot, number>();
  let open = spots;
  for (let i = 0; i < steps && made < want; i += 1) {
    yield;
    const jumpT =
      burst.from + ((burst.to - burst.from) * (i + 0.15 + 0.7 * rnd())) / steps;
    for (let tries = 0; tries < 40; tries += 1) {
      if (opts.isEveryone && lies.looks > CROWD_LOOKS) return;
      const spot = open[Math.floor(rnd() * open.length)];
      if (!isHull && !spot) return;
      const over = isHull
        ? hullWay(jumpT, lies, rnd)
        : deckWay(spot, jumpT, lies, rnd, tries > 20);
      const p = over && tryJump(over, jumpT, burst, lies, rnd);
      if (!p) {
        if (!opts.isEveryone || isHull) continue;
        const n = (failed.get(spot) ?? 0) + 1;
        failed.set(spot, n);
        if (n >= SPOT_TRIES) open = open.filter((s) => s !== spot);
        continue;
      }
      if (
        opts.isEveryone ? !takesTurn(plan.people, p) : isCrowded(plan.people, p)
      )
        continue;
      // Off the side she can come to, while the hull is in the way.
      if (way && Math.cos(p.yaw) * way[0] + Math.sin(p.yaw) * way[1] < 0.3)
        continue;
      if (opts.isEveryone && !gather(plan, p, burst, lies, rnd, endT, waits))
        continue;
      if (
        !waits &&
        !pickUp(plan, p, first, boats, burst, lies, rnd, opts, endT)
      )
        continue;
      p.who = plan.people.length;
      plan.people.push(p);
      made += 1;
      break;
    }
  }
}

/** The places still well over the water near the end of a burst, the ones
 *  on her low side (or lower end) most. */
function placesAt(
  shape: SplashShape,
  lies: Lies,
  from: number,
  to: number
): SplashSpot[] {
  const out: SplashSpot[] = [];
  const v: V3 = [0, 0, 0];
  // Most of them off one side: the low one, where the camera watches.
  const lean = lies.lie((from + to) / 2)[0].roll;
  const low = lean > 0 ? -1 : 1;
  for (const s of shape.spots) {
    for (const u of [0.1, 0.5, 0.9]) {
      const t = from + (to - from) * u;
      const pose = lies.pose(lies.partOf(s.x, t), t);
      if (!pose) continue;
      const z = shipToEarth(pose, [s.x, s.y, s.z], v)[2];
      if (z < DROP_MIN_M || z > lies.drop) continue;
      out.push(s);
      if (s.y * low > 0) out.push(s, s, s);
    }
  }
  return out;
}

/** Two people never on the same spot, or splashing in on each other. */
function isCrowded(people: readonly SplashPerson[], p: SplashPerson): boolean {
  const end = p.path[p.path.length - 1];
  for (const q of people) {
    if (dist(q.path[q.path.length - 1], end) < 1.3) return true;
    if (dist(q.path[0], p.path[0]) < 1) return true;
    if (
      Math.abs(q.hitT - p.hitT) < 4 &&
      Math.hypot(q.hit[0] - p.hit[0], q.hit[1] - p.hit[1]) < 2.4
    )
      return true;
  }
  return false;
}

/**
 * Everybody (1.80): shoulder to shoulder, and a place at the rail is used
 * again once whoever stood there has jumped: the next one comes out on deck
 * then. False if there is no turn for `p` there.
 */
function takesTurn(people: readonly SplashPerson[], p: SplashPerson): boolean {
  const start = p.path[0];
  const end = p.path[p.path.length - 1];
  let showT = p.showT;
  for (const q of people) {
    if (
      Math.abs(q.hitT - p.hitT) < 3 &&
      Math.hypot(q.hit[0] - p.hit[0], q.hit[1] - p.hit[1]) < 1.8
    )
      return false;
    if (q.jumpT < p.showT) continue;
    const from = q.path[0];
    if (
      Math.abs(q.jumpT - p.jumpT) < 1.4 &&
      dist(q.path[q.path.length - 1], end) < 0.9
    )
      return false;
    // Somebody still standing where they jump from.
    if (q.leadT > p.jumpT && dist(from, end) < 0.8) return false;
    if (dist(from, start) < 0.75) showT = Math.max(showT, q.jumpT + 0.4);
  }
  if (showT > p.leadT - (showT > p.showT ? 2.5 : 0)) return false;
  p.showT = showT;
  return true;
}

const v1: V3 = [0, 0, 0];
const v2: V3 = [0, 0, 0];

/** A way over her to a jump: the points, and out from the last (unit). */
interface Way {
  path: V3[];
  nx: number;
  ny: number;
  nz: number;
}

/** To a rail: standing there, or from further up her deck. */
function deckWay(
  s: SplashSpot,
  t: number,
  lies: Lies,
  rnd: () => number,
  isPlain: boolean
): Way | null {
  const pose = lies.pose(lies.partOf(s.x, t), t);
  if (!pose) return null;
  const inM = 0.55;
  const b: V3 = [s.x - s.nx * inM, s.y - s.ny * inM, s.z];
  const a =
    !isPlain && rnd() < 0.75 ? findLead(s, lies.shape, pose, rnd) : null;
  return { path: a ? [a, b] : [b], nx: s.nx, ny: s.ny, nz: 0 };
}

/** Down the outside of a hull lying on her side or keel up. */
function hullWay(t: number, lies: Lies, rnd: () => number): Way | null {
  const { hull } = lies.shape;
  const x = hull.xMin + (hull.xMax - hull.xMin) * (0.14 + 0.72 * rnd());
  const pose = lies.pose(lies.partOf(x, t), t);
  if (!pose) return null;
  const sec = sectionAt(hull, x);
  // Her outline there: one deck edge, round under the keel, to the other.
  const ring: V3[] = [];
  const N = 16;
  for (let i = 0; i <= N; i += 1) {
    const z = sec.zt + ((sec.zb - sec.zt) * i) / N;
    ring.push([x, hullHalfBreadth(hull, x, z), z]);
  }
  ring.push([x, 0, sec.zb]);
  for (let i = N; i >= 0; i -= 1) ring.push([x, -ring[i][1], ring[i][2]]);
  const at = ring.map((p) => shipToEarth(pose, p)[2]);
  let top = 0;
  for (let i = 1; i < at.length; i += 1) if (at[i] > at[top]) top = i;
  if (at[top] < DROP_MIN_M + 0.4) return null;
  const dir = rnd() < 0.5 ? 1 : -1;
  // Down that way until it is too steep to stay on.
  const path: V3[] = [ring[top]];
  let i = top;
  for (;;) {
    const j = i + dir;
    // Over her deck's edge is no way down.
    if (j <= 0 || j >= ring.length - 1) return null;
    const m = Math.hypot(ring[j][1] - ring[i][1], ring[j][2] - ring[i][2]);
    if (m > 0.05) {
      if ((at[i] - at[j]) / m > 0.8 || at[j] < DROP_MIN_M) break;
      path.push(ring[j]);
    }
    i = j;
  }
  if (path.length < 2) return null;
  // Not all from the very top.
  let long = 0;
  for (let k = 1; k < path.length; k += 1) long += dist(path[k - 1], path[k]);
  const want = Math.min(long, 3 + rnd() * 7);
  while (path.length > 2 && long - dist(path[0], path[1]) >= want)
    long -= dist(path.shift()!, path[0]);
  const b = path[path.length - 1];
  const a = path[path.length - 2];
  const m = dist(a, b) || 1;
  return {
    path,
    nx: 0,
    ny: (b[1] - a[1]) / m,
    nz: (b[2] - a[2]) / m,
  };
}

function dist(a: V3, b: V3): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function tryJump(
  way: Way,
  jumpT: number,
  burst: SplashBurst,
  lies: Lies,
  rnd: () => number
): SplashPerson | null {
  let { path } = way;
  const b = path[path.length - 1];
  const part = lies.partOf(b[0], jumpT);
  const pose = lies.pose(part, jumpT);
  if (!pose) return null;
  let lead: LeadKind = "stand";
  shipToEarth(pose, path[0], v1);
  shipToEarth(pose, b, v2);
  const flat = Math.hypot(v2[0] - v1[0], v2[1] - v1[1]);
  const run = path.length < 2 ? 0 : dist(path[0], b);
  const slope = Math.atan2(v1[2] - v2[2], Math.max(0.01, flat));
  if (run > 1) lead = slope > 0.2 ? "slide" : "run";
  if (lead === "stand" || (lead === "run" && slope < -0.12)) {
    // Nobody runs uphill.
    path = [b];
    lead = "stand";
  }
  const takes = leadS(lead, run, slope);
  const p0: V3 = [v2[0], v2[1], v2[2]];
  if (p0[2] < DROP_MIN_M || p0[2] > lies.drop) return null;
  // Out over the side, level.
  shipToEarth(pose, [b[0] + way.nx, b[1] + way.ny, b[2] + way.nz], v1);
  let ox = v1[0] - p0[0];
  let oy = v1[1] - p0[1];
  const o = Math.hypot(ox, oy);
  if (o < 0.25) return null;
  ox /= o;
  oy /= o;
  // Uphill of the rail is over her own side: not from there.
  if (v1[2] - p0[2] > 0.42) return null;
  const later = lies.pose(part, jumpT + 0.5);
  if (!later) return null;
  shipToEarth(later, b, v1);
  const railX = (v1[0] - p0[0]) / 0.5;
  const railY = (v1[1] - p0[1]) / 0.5;
  const railMs = Math.hypot(railX, railY);
  const sway = Math.min(1.5, railMs);
  // Off a ship under way they go on with her through the air (1.86).
  const carry = railMs > WAY_MS ? 1 : 0;
  // (No rail to clear off her hull.)
  const hop = burst.off === "hull" ? 1.6 + rnd() : 4 + rnd() * 0.9;
  const pace = 1.9 + rnd() * 1.6 + (lead === "stand" ? 0 : 1);
  for (const push of [pace, pace + 1.6, pace + 3]) {
    const v0: V3 = [
      ox * (push + sway) + railX * carry,
      oy * (push + sway) + railY * carry,
      hop,
    ];
    const flight = (hop + Math.sqrt(hop * hop + 2 * G * p0[2])) / G;
    if (!isFallClear(p0, v0, jumpT, flight, lies)) continue;
    const hitT = jumpT + flight;
    const hit: V3 = [p0[0] + v0[0] * flight, p0[1] + v0[1] * flight, 0];
    const up: V3 = [hit[0] + v0[0] * 0.28, hit[1] + v0[1] * 0.28, 0];
    if (lies.sea(hit[0], hit[1], hitT, SWIM_CLEAR_M)) continue;
    if (lies.sea(up[0], up[1], hitT + DUNK_S, SWIM_CLEAR_M)) continue;
    const kind = kindFor(rnd, lead, flight);
    const spin =
      kind === "tumble"
        ? Math.max(1, Math.round(flight * 0.62))
        : kind === "twirl"
          ? Math.max(1, Math.round(flight * 0.7))
          : 0;
    return {
      who: 0,
      kind,
      lead,
      part,
      path,
      showT: burst.from - 34 + rnd() * 20,
      leadT: jumpT - takes,
      jumpT,
      hitT,
      p0,
      v0,
      hit,
      up,
      yaw: Math.atan2(oy, ox),
      turns: rnd() < 0.25 && kind === "tumble" ? -spin : spin,
      swimT: hitT + DUNK_S + 0.6 + rnd() * 2.2,
      reachT: 0,
      climbT: 0,
      safeT: 0,
      craft: -1,
      seat: 0,
      splash:
        (kind === "cannonball" ? 1.45 : kind === "dive" ? 0.75 : 1) *
        (0.8 + 0.4 * Math.min(1, flight / 2)),
    };
  }
  return null;
}

/** Further along or across her deck, uphill of the rail, the way clear. */
function findLead(
  s: SplashSpot,
  shape: SplashShape,
  pose: BodyPose,
  rnd: () => number
): V3 | null {
  if (s.room < 2.2) return null;
  const far = Math.min(s.room - 0.4, 2 + rnd() * 10);
  // A little to one side too, up her slope if she is down by an end.
  const dx = Math.max(-1, Math.min(1, Math.sin(pose.pitch) * -4)) * far * 0.5;
  const a: V3 = [s.x - s.nx * far + dx, s.y - s.ny * far, s.z];
  for (const u of [0.25, 0.5, 0.75, 1])
    if (
      isInShip(
        shape,
        s.x + (a[0] - s.x) * u,
        s.y + (a[1] - s.y) * u,
        s.z + 0.95,
        0.3
      )
    )
      return null;
  return a;
}

function kindFor(rnd: () => number, lead: LeadKind, flight: number): JumpKind {
  const r = rnd();
  if (lead === "slide")
    return r < 0.4 ? "cannonball" : r < 0.75 ? "tumble" : "hop";
  if (flight < 1.25) return r < 0.4 ? "cannonball" : r < 0.8 ? "hop" : "star";
  if (r < 0.2) return "cannonball";
  if (r < 0.38) return "star";
  if (r < 0.56) return "tumble";
  if (r < 0.7) return "dive";
  if (r < 0.82) return "twirl";
  return "hop";
}

/** Whether the whole way down is clear of her, head to foot. */
export function isFallClear(
  p0: V3,
  v0: V3,
  t0: number,
  flight: number,
  lies: Pick<Lies, "hits">
): boolean {
  for (let s = 0.28; s < flight; s += 0.12) {
    const margin = FALL_CLEAR_M * Math.min(1, (s - 0.2) / 0.5);
    const x = p0[0] + v0[0] * s;
    const y = p0[1] + v0[1] * s;
    const z = p0[2] + v0[2] * s - (G / 2) * s * s;
    for (const h of [0.1, 0.9, 1.7])
      if (lies.hits(x, y, z + h, t0 + s, margin)) return false;
  }
  return true;
}

/** Where they wait in the water: their gathering place, or where they rose. */
function waitsAt(p: SplashPerson): V3 {
  return p.hold ?? p.up;
}

/** Whether a place is in a boat, or on its way in and out. */
function isInLane(
  c: Pick<SplashCraft, "x" | "y" | "ux" | "uy">,
  at: V3
): boolean {
  const dx = at[0] - c.x;
  const dy = at[1] - c.y;
  if (Math.hypot(dx, dy) < CRAFT_CLEAR_M) return true;
  return dx * c.ux + dy * c.uy > 0 && Math.abs(dx * c.uy - dy * c.ux) < LANE_M;
}

/** Everybody (1.80): out from her to a place of their own among the rest. */
function gather(
  plan: SplashPlan,
  p: SplashPerson,
  burst: SplashBurst,
  lies: Lies,
  rnd: () => number,
  endT: number,
  waits: Waits | null
): boolean {
  const [least, most] = waits ? BIG_OUT_M : CROWD_OUT_M;
  for (let k = 0; k < 9; k += 1) {
    const m = least + (most - least) * rnd();
    const a = p.yaw + (rnd() - 0.5) * 2.2;
    const x = p.up[0] + Math.cos(a) * m;
    const y = p.up[1] + Math.sin(a) * m;
    if (
      plan.people.some(
        (q) =>
          q.hold && Math.hypot(q.hold[0] - x, q.hold[1] - y) < CROWD_APART_M
      ) ||
      plan.crafts.some((c) => isInLane(c, [x, y, 0]))
    )
      continue;
    const holdT = p.swimT + m / SWIM_MS;
    let clear = true;
    for (let t = p.hitT + DUNK_S; clear && t < holdT + 1.5; t += 1.5) {
      const u = clamp01((t - p.swimT) / (holdT - p.swimT));
      clear = !lies.sea(
        p.up[0] + (x - p.up[0]) * u,
        p.up[1] + (y - p.up[1]) * u,
        t,
        SWIM_CLEAR_M
      );
    }
    const fetched = waits
      ? waits.fromT + 40
      : Math.min(endT, burst.to + CROWD_BOBS_S + 30);
    for (let t = holdT; clear && t < fetched; t += t < holdT + 60 ? 5 : 15)
      clear = !lies.sea(x, y, t, SWIM_CLEAR_M);
    if (!clear) continue;
    p.hold = [x, y, 0];
    p.holdT = holdT;
    return true;
  }
  return false;
}

/** Finds them a boat they can swim to in time, or a new one. */
function pickUp(
  plan: SplashPlan,
  p: SplashPerson,
  first: number,
  most: number,
  burst: SplashBurst,
  lies: Lies,
  rnd: () => number,
  opts: SplashOptions,
  endT: number
): boolean {
  let best = -1;
  let near = Infinity;
  const at = waitsAt(p);
  for (let i = first; i < plan.crafts.length; i += 1) {
    const c = plan.crafts[i];
    const taken = plan.people.reduce((n, q) => n + (q.craft === i ? 1 : 0), 0);
    if (taken >= c.seats) continue;
    const d = Math.hypot(c.x - at[0], c.y - at[1]);
    if (d < near && d < 42) {
      near = d;
      best = i;
    }
  }
  if (best >= 0 && swimTo(plan, p, best, lies, endT)) return true;
  if (plan.crafts.length - first >= most) return false;
  const c = newCraft(plan, p, burst, lies, rnd, opts, endT);
  if (!c) return false;
  plan.crafts.push(c);
  if (swimTo(plan, p, plan.crafts.length - 1, lies, endT)) return true;
  plan.crafts.pop();
  return false;
}

/** How far out a boat waits: the first of these that is clear (m). */
const BOATS_M = Array.from({ length: 15 }, (_, i) => 11 + i * 3.5);
/** Outside the crowd if it can, then closer in, then further. */
const CROWD_BOATS_M = [26, 30, 34, 38, 22, 18, 14, 10, 42, 46, 50, 54];

function newCraft(
  plan: SplashPlan,
  p: SplashPerson,
  burst: SplashBurst,
  lies: Lies,
  rnd: () => number,
  opts: SplashOptions,
  endT: number
): SplashCraft | null {
  const ux = Math.cos(p.yaw);
  const uy = Math.sin(p.yaw);
  // Now and then a raft of her own planks instead.
  const n = plan.crafts.length;
  const usual: CraftKind =
    n % 4 === 2 && !opts.isEveryone ? "raft" : opts.modern ? "motor" : "row";
  // Everybody's boats come late, and lie outside the crowd.
  const arriveT = opts.isEveryone
    ? Math.min(burst.to + CROWD_BOBS_S, endT - CROWD_FETCH_S) + rnd() * 5
    : burst.from - 4 + rnd() * 9;
  const goneT =
    opts.isEveryone && endT > arriveT + CROWD_GONE_S
      ? arriveT + CROWD_GONE_S
      : undefined;
  const lastT = goneT ?? endT;
  const { at: from, tries } = opts.isEveryone
    ? { at: waitsAt(p), tries: CROWD_BOATS_M }
    : { at: p.up, tries: BOATS_M };
  for (const r of tries) {
    const x = from[0] + ux * r;
    const y = from[1] + uy * r;
    if (plan.crafts.some((c) => Math.hypot(c.x - x, c.y - y) < 17)) continue;
    if (
      [...plan.people, p].some(
        (q) => q.hold && isInLane({ x, y, ux, uy }, q.hold)
      )
    )
      continue;
    let clear = true;
    // (Every little while once it has long gone.)
    for (
      let t = arriveT - 8;
      clear && t <= lastT;
      t += opts.isEveryone && t > arriveT + 60 ? 12 : 2
    )
      clear = !lies.sea(x, y, Math.min(lastT, t), CRAFT_CLEAR_M);
    if (!clear) continue;
    // Its way in and out again.
    for (let d = 10; clear && d <= COMES_M; d += 10) {
      const t = arriveT - d / COMES_MS;
      clear =
        !lies.sea(x + ux * d, y + uy * d, t, 4) &&
        !lies.sea(x + ux * d, y + uy * d, lastT, 4);
    }
    // No way in (a berth between a quay and another ship): a raft already
    // lying there will do for a crowd (1.86).
    if (!clear && !opts.isEveryone) continue;
    const kind: CraftKind = clear ? usual : "raft";
    return {
      kind,
      x,
      y,
      ux,
      uy,
      yaw: Math.atan2(uy, ux) + (rnd() < 0.5 ? 1 : -1) * (1.2 + rnd() * 0.5),
      showT: burst.from - 38,
      arriveT: kind === "raft" ? -Infinity : arriveT,
      leaveT: Infinity,
      ...(goneT === undefined ? {} : { goneT }),
      seats: CRAFT_SIZE[kind].seats,
    };
  }
  return null;
}

function swimTo(
  plan: SplashPlan,
  p: SplashPerson,
  i: number,
  lies: Lies,
  endT: number
): boolean {
  const c = plan.crafts[i];
  const mates = plan.people.filter((q) => q.craft === i);
  const at = waitsAt(p);
  const dx = c.x - at[0];
  const dy = c.y - at[1];
  const d = Math.max(0.5, Math.hypot(dx, dy) - CRAFT_SIZE[c.kind].beam);
  const swimT = Math.max(p.holdT ?? p.swimT, c.arriveT - (d / SWIM_MS) * 0.7);
  const reachT = Math.max(swimT + d / SWIM_MS, c.arriveT + 1);
  // One after another over the side.
  let climbT = reachT + 0.3;
  for (let k = 0; k < 20; k += 1) {
    const q = mates.find((m) => Math.abs(m.climbT - climbT) < QUEUE_S);
    if (!q) break;
    climbT = q.climbT + QUEUE_S + 0.01;
  }
  const safeT = climbT + CLIMB_S;
  if (safeT > endT - SAFE_BY_S) return false;
  // Clear of her all the way, and as long as they are in the water.
  for (let t = p.holdT ?? p.hitT + DUNK_S; t < safeT; t += 1.5) {
    const u = Math.max(0, Math.min(1, (t - swimT) / (reachT - swimT)));
    const m = (u * d) / Math.hypot(dx, dy);
    if (lies.sea(at[0] + dx * m, at[1] + dy * m, t, SWIM_CLEAR_M)) return false;
  }
  if (p.hold) p.offT = p.swimT;
  p.swimT = swimT;
  p.reachT = reachT;
  p.climbT = climbT;
  p.safeT = safeT;
  p.craft = i;
  p.seat = mates.length;
  return true;
}

// ---------------------------------------------------------------- playing

function clamp01(u: number): number {
  return u < 0 ? 0 : u > 1 ? 1 : u;
}
function smooth(u: number): number {
  const c = clamp01(u);
  return c * c * (3 - 2 * c);
}

/** Where a boat is and how it lies at `t`. */
export interface CraftState {
  shown: number;
  x: number;
  y: number;
  yaw: number;
  /** Under way 0..1 (rowing, its engine). */
  way: number;
}

export function craftAt(
  c: SplashCraft,
  t: number,
  out: CraftState
): CraftState {
  let d = 0;
  let way = 0;
  let yaw = c.yaw;
  const inward = Math.atan2(-c.uy, -c.ux);
  out.shown = smooth((t - c.showT) / 4);
  if (c.goneT !== undefined) out.shown *= smooth((c.goneT - t) / 15);
  if (c.kind !== "raft") {
    const togo = c.arriveT - t;
    if (togo > 0) {
      // In at a steady pace, slowing over the last of it.
      const slow = 7;
      d =
        togo > slow
          ? COMES_MS * (togo - slow / 2)
          : (COMES_MS * togo * togo) / (2 * slow);
      way = clamp01(togo / 3);
      yaw = turn(inward, c.yaw, smooth(1 - togo / 8));
      out.shown *= smooth((COMES_M + 25 - d) / 22);
    } else if (t > c.leaveT) {
      const gone = t - c.leaveT;
      d = Math.min(
        LEAVES_M,
        gone < 6 ? (LEAVES_MS * gone * gone) / 12 : LEAVES_MS * (gone - 3)
      );
      way = d >= LEAVES_M ? 0 : clamp01(gone / 3);
      yaw = turn(c.yaw, inward + Math.PI, smooth(gone / 9));
    }
  }
  out.x = c.x + c.ux * d;
  out.y = c.y + c.uy * d;
  out.yaw = yaw;
  out.way = way;
  return out;
}

/** From one heading to another, the short way. */
function turn(a: number, b: number, u: number): number {
  const d = b - a - Math.PI * 2 * Math.round((b - a) / (Math.PI * 2));
  return a + d * u;
}

export type SplashWhere =
  | "none"
  | "deck"
  | "lead"
  | "air"
  | "dunk"
  | "float"
  | "paddle"
  | "swim"
  | "climb"
  | "boat"
  // Up the big ship's net, and on her deck.
  | "net"
  | "rail";

/** One of them now: what the scene draws. */
export interface SplashState {
  where: SplashWhere;
  /** Their feet (earth; in the water z is the sea's own height). */
  x: number;
  y: number;
  z: number;
  /** Drawn this much lower than that, in body lengths of their own. */
  sink: number;
  yaw: number;
  /** Head over heels forward, and over to one side (rad), at the hips. */
  pitch: number;
  bank: number;
  /** Arms and legs out wide (0..1). */
  spread: number;
  arms: number;
  sit: number;
  lean: number;
  stride: number;
  wave: number;
  /** 0..1: growing in as they come out on deck. */
  grow: number;
  /** Through the climb, or 1 in the boat. */
  u: number;
}

export function createSplashState(): SplashState {
  return {
    where: "none",
    x: 0,
    y: 0,
    z: 0,
    sink: 0,
    yaw: 0,
    pitch: 0,
    bank: 0,
    spread: 0,
    arms: 0.12,
    sit: 0,
    lean: 0,
    stride: 0,
    wave: 0,
    grow: 1,
    u: 0,
  };
}

const e1: V3 = [0, 0, 0];
const e2: V3 = [0, 0, 0];

/** What person `p` is doing at the shown time `t`; `bodies`: her pose then. */
export function splashPersonAt(
  p: SplashPerson,
  t: number,
  bodies: readonly BodyPose[],
  out: SplashState
): SplashState {
  out.sink = 0;
  out.pitch = 0;
  out.bank = 0;
  out.spread = 0;
  out.arms = 0.12;
  out.sit = 0;
  out.lean = 0;
  out.stride = 0;
  out.wave = 0;
  out.grow = 1;
  out.u = 0;
  out.yaw = p.yaw;
  if (t < p.showT) {
    out.where = "none";
    return out;
  }
  if (t < p.jumpT) return onDeck(p, t, bodies, out);
  const age = t - p.jumpT;
  if (t < p.hitT) return inAir(p, age, out);
  if (t < p.climbT) return inWater(p, t, out);
  if (p.net) return onNet(p, p.net, t, out);
  const at = waitsAt(p);
  out.x = at[0];
  out.y = at[1];
  out.z = 0;
  out.where = t < p.safeT ? "climb" : "boat";
  out.u = clamp01((t - p.climbT) / CLIMB_S);
  return out;
}

/** Up the net hand over hand, over the rail, and waving from her deck. */
function onNet(
  p: SplashPerson,
  n: NetWay,
  t: number,
  out: SplashState
): SplashState {
  const upT = p.safeT - STEP_OVER_S;
  const inward = Math.atan2(n.stand[1] - n.foot[1], n.stand[0] - n.foot[0]);
  const face = Math.atan2(n.top[1] - n.stand[1], n.top[0] - n.stand[0]);
  if (t < upT) {
    const u = clamp01((t - p.climbT) / Math.max(0.1, upT - p.climbT));
    out.where = "net";
    // (Their feet: from under the water to the rail.)
    const z = -FLOAT_M + (n.top[2] + FLOAT_M) * u;
    out.x = n.foot[0] + (n.top[0] - n.foot[0]) * u;
    out.y = n.foot[1] + (n.top[1] - n.foot[1]) * u;
    out.z = z;
    out.yaw = inward;
    out.arms = 2.1 + 0.5 * Math.sin(z * 4.2 + p.who);
    out.stride = 0.8;
    out.lean = 0.08;
    return out;
  }
  const u = clamp01((t - upT) / STEP_OVER_S);
  out.where = "rail";
  out.x = n.top[0] + (n.stand[0] - n.top[0]) * u;
  out.y = n.top[1] + (n.stand[1] - n.top[1]) * u;
  out.z = n.top[2] + 0.75 * Math.sin(Math.PI * Math.min(1, u * 1.3));
  if (u < 1) {
    out.yaw = inward;
    out.stride = 0.8;
    return out;
  }
  const since = t - p.safeT;
  if (n.goesIn) {
    // The rail is full: on in for something hot to drink.
    out.x += Math.cos(inward) * since * 1.1;
    out.y += Math.sin(inward) * since * 1.1;
    out.yaw = inward;
    out.stride = 0.8;
    out.grow = smooth(1 - since / 1.6);
    if (out.grow <= 0.01) out.where = "none";
    return out;
  }
  // Round to the water, and waving to the rest.
  out.yaw = turn(inward, face, smooth(since / 0.8));
  const waves = Math.sin(t * 0.7 + p.who * 1.9);
  out.wave = smooth(since) * smooth((waves + 0.35) * 2);
  out.arms = 0.3 + (p.who % 4 === 0 ? 1.9 * smooth(since) : 0);
  return out;
}

function onDeck(
  p: SplashPerson,
  t: number,
  bodies: readonly BodyPose[],
  out: SplashState
): SplashState {
  let pose = bodies[0];
  for (const b of bodies) if (b.part === p.part) pose = b;
  out.grow = smooth((t - p.showT) / 3);
  const tilt = tiltDeg(pose.pitch, pose.roll);
  if (t < p.leadT || p.lead === "stand") {
    out.where = "deck";
    shipToEarth(pose, p.path[0], e1);
    out.x = e1[0];
    out.y = e1[1];
    out.z = e1[2];
    const steep = smooth((tilt - 16) / 18);
    // Steadying themselves as she leans; a bob down before the jump.
    const ready = smooth(1 - (p.leadT - t) / 0.5);
    out.arms = 0.25 + 0.7 * steep + ready * 0.8;
    out.lean = 0.05 + 0.12 * steep + ready * 0.28;
    out.spread = 0.35 * steep;
    // Up on a steep deck they sit and hold on.
    if (p.lead === "slide") {
      out.sit = steep;
      out.sink = steep * (HIP_M - 0.14);
    }
    return out;
  }
  out.where = "lead";
  const u = clamp01((t - p.leadT) / Math.max(0.1, p.jumpT - p.leadT));
  const m =
    p.lead === "slide" ? u * u * (0.75 + 0.25 * u) : u * (0.6 + 0.4 * u);
  // Along their way: which leg of it, and how far down that.
  let long = 0;
  for (let k = 1; k < p.path.length; k += 1)
    long += dist(p.path[k - 1], p.path[k]);
  let left = long * m;
  let k = 1;
  while (k < p.path.length - 1 && left > dist(p.path[k - 1], p.path[k])) {
    left -= dist(p.path[k - 1], p.path[k]);
    k += 1;
  }
  shipToEarth(pose, p.path[k - 1], e1);
  shipToEarth(pose, p.path[k], e2);
  const leg = clamp01(left / (dist(p.path[k - 1], p.path[k]) || 1));
  const dx = e2[0] - e1[0];
  const dy = e2[1] - e1[1];
  const dz = e2[2] - e1[2];
  out.x = e1[0] + dx * leg;
  out.y = e1[1] + dy * leg;
  out.z = e1[2] + dz * leg;
  if (Math.hypot(dx, dy) > 0.1) out.yaw = Math.atan2(dy, dx);
  if (p.lead === "slide") {
    // On their seat, feet first, arms up.
    const down = Math.atan2(-dz, Math.max(0.1, Math.hypot(dx, dy)));
    const s = smooth(u * 4);
    out.sit = 0.35 + 0.4 * (1 - s);
    out.sink = HIP_M - 0.14;
    out.pitch = -0.35 * s + down * 0.55 * s;
    out.arms = 0.9 + 1.8 * s;
    out.spread = 0.25 * s;
  } else {
    out.stride = 1;
    out.lean = 0.18;
    out.arms = 0.5;
  }
  // Round to the way they jump at the last of it.
  out.yaw = turn(out.yaw, p.yaw, smooth((u - 0.7) / 0.3));
  return out;
}

function inAir(p: SplashPerson, age: number, out: SplashState): SplashState {
  const flight = p.hitT - p.jumpT;
  const u = clamp01(age / flight);
  out.where = "air";
  out.x = p.p0[0] + p.v0[0] * age;
  out.y = p.p0[1] + p.v0[1] * age;
  out.z = p.p0[2] + p.v0[2] * age - (G / 2) * age * age;
  const on = smooth(age / 0.35);
  if (p.lead === "slide") {
    // Off the end of the slide, still sitting.
    out.sit = 0.35 * (1 - on);
    out.sink = (HIP_M - 0.14) * (1 - smooth(age / 0.25));
  }
  const flail = Math.sin(age * 11 + p.who);
  switch (p.kind) {
    case "cannonball":
      out.sit = Math.max(out.sit, on);
      out.lean = 0.75 * on;
      out.arms = 1.15 * on;
      out.pitch =
        -0.35 + (p.who % 3 === 0 ? Math.PI * 2 * smooth(u) : 0) + 0.2 * u;
      break;
    case "tumble":
      out.sit = Math.max(out.sit, 0.55 * on);
      out.arms = 1 + 0.9 * on + 0.35 * flail;
      out.spread = 0.3 * on;
      out.pitch = Math.PI * 2 * p.turns * (0.12 * u + 0.88 * smooth(u));
      break;
    case "dive":
      out.arms = 0.3 + 2.6 * on;
      out.pitch = 2.55 * smooth((u - 0.08) / 0.8);
      break;
    case "twirl":
      out.arms = 1.6 * on;
      out.spread = on;
      out.yaw = p.yaw + Math.PI * 2 * p.turns * u;
      break;
    case "star":
      out.arms = 1.4 * on + 0.5 * on * Math.sin(age * 9);
      out.spread = on;
      out.pitch = 0.16 * Math.sin(age * 4);
      break;
    default:
      // Arms up, legs running.
      out.arms = 0.4 + 2.2 * on;
      out.stride = 0.9;
      out.pitch = 0.12 * flail;
      out.spread = 0.2;
  }
  return out;
}

function inWater(p: SplashPerson, t: number, out: SplashState): SplashState {
  const age = t - p.hitT;
  out.z = 0;
  // Down, up again a little too far, and settling.
  const deep = p.kind === "dive" ? 2.5 : 2.2 + 0.25 * p.splash;
  if (age < DUNK_S) {
    out.where = "dunk";
    const u = age / DUNK_S;
    const w = smooth(u);
    out.x = p.hit[0] + (p.up[0] - p.hit[0]) * w;
    out.y = p.hit[1] + (p.up[1] - p.hit[1]) * w;
    // (Straight on from the fall for the first of it.)
    const down = 1 - Math.pow(1 - clamp01(age / 0.42), 2);
    const rise = smooth((age - 0.55) / (DUNK_S - 0.55));
    out.sink = deep * down * (1 - rise) + (FLOAT_M - 0.34) * rise;
    out.sit = p.kind === "cannonball" ? 1 - smooth(age / 0.6) : 0;
    out.arms = 1.2 + 1.5 * rise;
    out.spread = 0.3;
    if (p.kind === "dive")
      out.pitch = 2.55 + (Math.PI * 2 - 2.55) * smooth(age / 0.9);
    else if (p.kind === "cannonball")
      out.pitch = -0.15 * (1 - smooth(age / 0.5));
    return out;
  }
  const since = age - DUNK_S;
  const settle = Math.exp(-since * 1.4);
  const bob =
    -0.34 * settle * Math.cos(since * 5) + 0.06 * Math.sin(t * 2.1 + p.who);
  out.sink = FLOAT_M + bob;
  const c = clamp01((t - p.swimT) / Math.max(0.1, p.reachT - p.swimT));
  // (The scene brings the last of it to the boat's own side.)
  out.x = p.up[0];
  out.y = p.up[1];
  if (p.hold && p.holdT !== undefined && p.offT !== undefined && t >= p.offT) {
    const m = clamp01((t - p.offT) / (p.holdT - p.offT));
    out.x += (p.hold[0] - p.up[0]) * m;
    out.y += (p.hold[1] - p.up[1]) * m;
    const over = smooth((t - p.offT) / 0.8) * smooth((p.holdT - t) / 0.8);
    const out_ = Math.atan2(p.hold[1] - p.up[1], p.hold[0] - p.up[0]);
    if (t < p.holdT) {
      // Out to where everybody is, clear of her.
      out.where = "paddle";
      out.yaw = turn(p.yaw, out_, smooth((t - p.offT) / 0.8));
      out.pitch = 0.95 * over;
      out.sink = FLOAT_M + bob * 0.6 - 0.1 * over;
      out.arms = 1.9;
      out.stride = 1;
      out.spread = 0.25;
      return out;
    }
    if (t < p.swimT) {
      // Bobbing about: round to look at her, and a wave now and then.
      out.where = "float";
      const here = smooth(Math.min(t - p.holdT, p.swimT - t) / 1.2);
      out.yaw = turn(out_, out_ + Math.PI, smooth((t - p.holdT) / 2));
      out.yaw += 0.35 * here * Math.sin(t * 0.31 + p.who * 1.7);
      out.x += 0.45 * here * Math.sin(t * 0.37 + p.who);
      out.y += 0.45 * here * Math.cos(t * 0.29 + p.who * 2.3);
      out.wave = here * smooth((Math.sin(t * 0.5 + p.who * 2.1) - 0.6) * 5);
      out.arms = 1.3;
      out.spread = 0.6;
      out.stride = 0.25;
      return out;
    }
  }
  if (t < p.swimT) {
    out.where = "float";
    // Up with a wave, some of them, then paddling.
    const waves = p.who % 3 === 0 ? smooth(since / 0.4) : 0;
    out.wave = waves * smooth((p.swimT - t) / 0.4);
    out.arms = 1.3;
    out.spread = 0.6;
    out.stride = 0.25;
    return out;
  }
  out.where = "swim";
  out.u = c;
  if (p.net) {
    // To the foot of a net, and their turn at it.
    const at = p.hold ?? p.up;
    const { foot, stand } = p.net;
    const m = Math.hypot(foot[0] - stand[0], foot[1] - stand[1]) || 1;
    const wait =
      (0.9 + 2.4 * ((p.who * 0.618) % 1)) * smooth((p.climbT - t) / 1.2);
    const x = foot[0] + ((foot[0] - stand[0]) / m) * wait;
    const y = foot[1] + ((foot[1] - stand[1]) / m) * wait;
    out.x = at[0] + (x - at[0]) * c;
    out.y = at[1] + (y - at[1]) * c;
    out.yaw = Math.atan2(y - at[1], x - at[0]);
  }
  const going = smooth((t - p.swimT) / 0.8) * (t < p.reachT ? 1 : 0.3);
  out.pitch = 0.95 * going;
  out.sink = FLOAT_M + bob * 0.6 - 0.1 * going;
  out.arms = 1.9;
  out.stride = 1;
  out.spread = 0.25;
  return out;
}

/** A splash still to be seen: how old (s), how big. */
export const SPLASH_SEEN_S = 4.2;
