import type { ShipId, WreckId } from "../ships/types";
import { sampleTrack, type SimTrack } from "../sim/track";
import { showsPeople, tiltDeg } from "./boatPeople";
import type { PeopleMode } from "./mode";

/**
 * When people come off her into the water (design 2026-12-25, "People in
 * the water"), from her track alone: the minute she tips over or goes
 * under. The planner (`splash.ts`) puts the falls in it, and the playback
 * plays it at real speed (`slowMoWindows`), since at ×30 a fall is over
 * between two frames.
 */

export interface SplashBurst {
  /** Shown seconds of its first and last jump. */
  from: number;
  to: number;
  /** Its share of all the people who come off her. */
  share: number;
  /** Off her rails, or down the side of a hull that has rolled right over. */
  off: "decks" | "hull";
}

/** The longest a burst goes on (shown s, played at real speed). */
export const BURST_S = 46;
const FIRST_S = 18;
const HULL_S = 26;
/** The last jump is this long before the run ends: everyone is picked up. */
export const RESCUE_S = 40;
/** ... and this long before she is gone. */
const BEFORE_UNDER_S = 12;
/** Past this tilt nobody can be on her decks (degrees). */
const STEEP_DEG = 46;
/** Afloat or aground, she leans at least this far, or nobody falls. */
export const LEAN_DEG = 22;
/** Nobody jumps off a ship making way faster than this (m/s). */
export const WAY_MS = 3;

/** Her tilt and her speed over the sea at a time. */
function lieAt(track: SimTrack, t: number): { tilt: number; way: number } {
  const f = sampleTrack(track, t);
  // Once she is in two, the part still up: her stern.
  const b = f.bodies.find((q) => q.part === "stern") ?? f.bodies[0];
  const g = sampleTrack(track, t + 4);
  const c = g.bodies.find((q) => q.part === b.part);
  return {
    tilt: tiltDeg(b.pitch, b.roll),
    way: c ? Math.hypot(c.x - b.x, c.y - b.y) / 4 : 0,
  };
}

const CACHE = new WeakMap<SimTrack, readonly SplashBurst[]>();
const NONE: readonly SplashBurst[] = [];

/**
 * The bursts of a finished run, in order; none for a ship that stays up.
 * (The track of a run still being computed: ask again when it is done.)
 */
export function splashBursts(track: SimTrack): readonly SplashBurst[] {
  const known = CACHE.get(track);
  if (known) return known;
  const out = workOut(track);
  CACHE.set(track, out);
  return out;
}

function workOut(track: SimTrack): readonly SplashBurst[] {
  const n = track.frames.length;
  if (n < 2) return NONE;
  const last = track.frames[n - 1].t;
  const under = track.sankAtT ?? Infinity;
  const latest = Math.min(under - BEFORE_UNDER_S, last - RESCUE_S);
  if (latest < 30) return NONE;
  // Her worst tilt, and when she is first past each mark.
  let worst = 0;
  let steepT = Infinity;
  let firstT = Infinity;
  const step = Math.max(1, last / 3000);
  const at: { t: number; tilt: number; way: number }[] = [];
  for (let t = 0; t <= latest; t += step) {
    const l = lieAt(track, t);
    at.push({ t, ...l });
    if (l.tilt > worst) worst = l.tilt;
    if (l.tilt >= STEEP_DEG && steepT === Infinity) steepT = t;
    if (l.tilt >= 14 && l.way < WAY_MS && t >= 30 && firstT === Infinity)
      firstT = t;
  }
  const sinks = track.sankAtT !== null;
  if (!sinks && worst < LEAN_DEG) return NONE;
  let end = Math.min(latest, steepT);
  if (!sinks) {
    const most = at.find((a) => a.tilt >= Math.min(worst - 1.5, STEEP_DEG));
    end = Math.min(end, Math.max(most?.t ?? end, 30 + BURST_S));
  }
  const out: SplashBurst[] = [];
  const slowAt = (t: number) => lieAt(track, t).way < WAY_MS;
  if (end >= 30) {
    const from = Math.max(20, end - BURST_S);
    // An early one, when she leans long before she goes.
    if (from - firstT > 260 && firstT + FIRST_S < steepT)
      out.push({
        from: firstT,
        to: firstT + FIRST_S,
        share: 0.24,
        off: "decks",
      });
    if (slowAt(from)) out.push({ from, to: end, share: 1, off: "decks" });
  }
  // Rolled right over and still afloat: people sitting on her hull slide
  // down it.
  if (steepT < latest - 45) {
    const to = latest;
    if (slowAt(to - HULL_S))
      out.push({ from: to - HULL_S, to, share: 0.5, off: "hull" });
  }
  const sum = out.reduce((a, b) => a + b.share, 0) || 1;
  return out.map((b) => ({ ...b, share: b.share / sum }));
}

/** Jumping off a ship that stays up: not before this, all in this long, and
 *  she must lie nearly still until they are fetched (s, s, s, m/s). */
const AFLOAT_FROM_S = 60;
const AFLOAT_S = 46;
const AFLOAT_STILL_S = 120;
const STILL_MS = 0.5;

const AFLOAT = new WeakMap<SimTrack, readonly SplashBurst[]>();

/**
 * Everybody jumps (1.81) off a ship that stays up too, just for fun: once she
 * lies still, or when she is slowest. None for one that has `splashBursts`.
 */
export function afloatBursts(track: SimTrack): readonly SplashBurst[] {
  const known = AFLOAT.get(track);
  if (known) return known;
  const out = whenStill(track);
  AFLOAT.set(track, out);
  return out;
}

function whenStill(track: SimTrack): readonly SplashBurst[] {
  const n = track.frames.length;
  if (n < 2 || track.sankAtT !== null || splashBursts(track).length > 0)
    return NONE;
  const latest = track.frames[n - 1].t - AFLOAT_S - RESCUE_S;
  let at = -1;
  let least = WAY_MS;
  for (let t = AFLOAT_FROM_S; t <= latest; t += 10) {
    let most = 0;
    for (let u = 0; u <= AFLOAT_STILL_S && most < least; u += 10) {
      const l = lieAt(track, t + u);
      most = Math.max(most, l.tilt < STEEP_DEG ? l.way : Infinity);
    }
    if (most >= least) continue;
    least = most;
    at = t;
    if (most < STILL_MS) break;
  }
  if (at < 0) return NONE;
  return [{ from: at, to: at + AFLOAT_S, share: 1, off: "decks" }];
}

/**
 * Never anybody in the water, as the ship or as the story: war graves and
 * the Fitzgerald, whose crew's families are living; and the $1 Yacht, who
 * has her own people. (The liners with nobody at her boats, and the Vasa,
 * have jumpers since 1.84: just for fun, and all picked up.)
 */
export const NO_SPLASHES: readonly WreckId[] = [
  "arizona",
  "lexington",
  "fitzgerald",
  "winterhaven",
];

/** Nor in these stories: the Endurance's crew are safe on the ice, and
 *  nobody is shown aboard a ship on fire at her pier or in harbour. */
const NO_SPLASH_STORIES: readonly WreckId[] = [
  "endurance",
  "normandie",
  "elizabeth",
];

/** Whether people come off her into the water. */
export function showsSplashes(ship: ShipId, story: WreckId): boolean {
  return (
    !NO_SPLASHES.includes(ship as WreckId) &&
    !NO_SPLASHES.includes(story) &&
    !NO_SPLASH_STORIES.includes(story)
  );
}

/** Whether there is anybody to choose about: in her boats or in the water. */
export function offersPeople(ship: ShipId, story: WreckId): boolean {
  return showsPeople(ship, story) || showsSplashes(ship, story);
}

/** ... and the grown-ups' choice lets them ("splash" and "everyone" do). */
export function showsInWater(
  mode: PeopleMode,
  ship: ShipId,
  story: WreckId
): boolean {
  return (
    (mode === "splash" || mode === "everyone") && showsSplashes(ship, story)
  );
}
