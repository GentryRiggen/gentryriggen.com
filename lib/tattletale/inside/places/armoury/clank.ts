import { think as look, type Mind } from "../../brain";
import { wrap } from "../../place";
import type { Input, Seeker, Seen, Thing } from "../../types";
import type { Sense } from "../types";
import { usual } from "../usual";
import { offOf, rowFit, rowOf } from "./fit";
import { BEATS, beatOf, type Beat } from "./beats";
import { rowAt } from "./ranks";
import { ARMOURY } from "./room";

/**
 * How Sir Clank looks for you. He goes from row to row, lays his sword along
 * it, and whatever is most out of line gets a tap. A row with nothing out in
 * it gets a salute. Like anybody who seeks he knows only what he has seen.
 */

/** What is out by this much gets a tap: less, the better you have hidden. */
const SHARP = [0.3, 0.22, 0.16, 0.11] as const;
export const MOST_SHARP = SHARP.length - 1;
/** Every time round he looks a little closer. */
const AGAIN = 0.75;
/** He hurries more, too: how fast he goes along a row, beside his walk. */
const PACE = [0.5, 0.58, 0.66, 0.74] as const;

/** How he holds his head: eyes along the sword, and chin up to salute. */
export const MEASURES = -0.62;
export const SALUTES = 0.34;
const AHEAD = -0.2;
const HEEL = 3.4;
const NEW = { odd: 0.5, of: "", fit: null };

interface Check {
  stop: string;
  leg: "halt" | "along" | "end" | "back" | "salute";
  t: number;
  /** How loud each was as he came by. */
  loud: Record<number, number>;
}
interface Clank {
  check: Check | null;
  /** The row he has just done. */
  did: string;
  rows: number;
}
const clankOf = (mind: Mind): Clank =>
  (mind.extra ??= { check: null, did: "", rows: 0 }) as Clank;
/** The place tells him how sharp he is tonight. */
export const sharpOf = (extra: unknown): number =>
  Math.max(
    0,
    Math.min(MOST_SHARP, (extra as { sharp?: number } | undefined)?.sharp ?? 0)
  );

/** A row is for the sword. What stands anywhere else just looks wrong. */
export const senseOfRows: Sense = (about) => {
  const { thing, shown, noise } = about;
  const r = rowAt(thing.pose);
  if (!r || r.kind !== thing.kind) return usual(about) * 1.25;
  if (thing.isStirring) return 1.7 * shown;
  const isHeard =
    noise && Math.hypot(noise.x - thing.pose.x, noise.z - thing.pose.z) < 0.9;
  return isHeard ? (1 - about.fit.all) * 2 * shown : 0;
};

/**
 * What a hair's breadth counts for. At first a finger's width off is as good as
 * straight; whoever keeps getting away meets a finer ruler, and even a steady
 * hand is caught now and then.
 */
const HAIR = [0, 0, 0.32, 0.27] as const;

/** Off by so little that the photo lets it pass: 0 is not at all, 1 a thumb. */
function hairOf(things: readonly Thing[], t: Thing): number {
  const r = rowAt(t.pose);
  const others = r ? rowOf(r, things).filter((o) => o.key !== t.key) : [];
  if (!r || others.length < 2) return 1;
  const { line, gap, turn } = offOf(r, others, t);
  return Math.min(1, Math.max(line / 0.04, gap / 0.04, turn / 0.16));
}

/** How far out of its row that is, as the sword says: 0 is not at all. */
export function outBy(
  things: readonly Thing[],
  t: Thing,
  loud: number,
  sharp = 0
) {
  const base = {
    ground: 1,
    company: 1,
    turned: 1,
    line: 1,
    all: 1,
    why: "none",
  } as const;
  const fit = rowFit({ ...base }, { room: ARMOURY, things, me: t });
  return 1 - fit.all + loud * 0.08 + HAIR[sharp] * hairOf(things, t);
}

/** What of a beat's rows he has seen: whatever stands there, of any kind. */
const inBeat = (b: Beat, things: readonly Thing[]) =>
  things.filter((t) => {
    const r = rowAt(t.pose);
    return r !== null && b.ranks.includes(r);
  });

export function think(
  all: Seen,
  glare: Readonly<Record<number, number>>,
  mind: Mind,
  dt: number
): Input {
  // He never guesses, not even at the very end: that would not be tidy.
  const seen = { ...all, left: null };
  const me = seen.player as Seeker;
  const { eye } = me;
  const x = clankOf(mind);
  const sharp = sharpOf(seen.extra);
  const isHeard = seen.happened.some(
    (h) => h.what === "noise" && h.n >= mind.heard
  );
  const { doing } = mind;
  if (isHeard) x.check = null;
  else if (doing.do === "walk") x.did = "";
  else if (!x.check && doing.do === "scan" && x.did !== doing.stop)
    if (beatOf(doing.stop))
      x.check = { stop: doing.stop, leg: "halt", t: 0, loud: {} };
  const { check } = x;
  const beat = check && beatOf(check.stop);
  if (!check || !beat) return look(seen, glare, mind, dt);

  for (const key of me.lit) check.loud[key] ??= glare[key] ?? 0.3;
  const input: Input = {};
  let { turn, tilt } = eye;
  const face = (up: number): boolean => {
    const off = wrap(beat.turn - turn);
    turn = wrap(turn + Math.sign(off) * Math.min(Math.abs(off), HEEL * dt));
    const rise = up - tilt;
    tilt += Math.sign(rise) * Math.min(Math.abs(rise), 2.2 * dt);
    return Math.abs(off) < 0.03 && Math.abs(rise) < 0.03;
  };
  /** Sideways, and still facing it. */
  const shuffle = (to: { x: number; z: number }, fast: number): boolean => {
    const [dx, dz] = [to.x - eye.x, to.z - eye.z];
    const far = Math.hypot(dx, dz);
    mind.stuck = Math.hypot(eye.x - mind.was.x, eye.z - mind.was.z);
    mind.was = { x: eye.x, z: eye.z };
    if (far < 0.06 || (check.t > 0.5 && mind.stuck < 0.002)) return true;
    const k = Math.min(fast, far * 4) / far;
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    input.walk = [(dx * sin + dz * cos) * k, (dz * sin - dx * cos) * k];
    return false;
  };
  const go = (leg: Check["leg"]) => {
    check.leg = leg;
    check.t = 0;
  };
  const isDone = () => {
    x.did = check.stop;
    x.rows += 1;
    x.check = null;
  };
  check.t += dt;
  switch (check.leg) {
    case "halt":
      if (face(MEASURES) && check.t > 0.55) go("along");
      break;
    case "along":
      face(MEASURES);
      if (shuffle(beat.to, PACE[sharp])) go("end");
      break;
    case "end": {
      face(MEASURES);
      if (check.t < 0.5) break;
      const again = Math.pow(AGAIN, Math.floor(x.rows / BEATS.length));
      const worst = inBeat(beat, seen.things)
        .filter((t) => !t.isCleared)
        .map((t) => ({
          t,
          out: outBy(seen.things, t, check.loud[t.key] ?? 0.3, sharp),
        }))
        .sort((a, b) => b.out - a.out)[0];
      if (!worst || worst.out < SHARP[sharp] * again) {
        go("back");
        break;
      }
      // That one. What he does next is what anybody does who has seen
      // something: nearer, a good look, and then a tap.
      const { key } = worst.t;
      const { odd, of, fit } = mind.eyed[key] ?? NEW;
      mind.eyed[key] = { odd, of, fit, much: 99, enough: 1, feel: 1 };
      mind.done = mind.done.filter((k) => k !== key);
      mind.doing = { do: "scan", stop: check.stop, n: 0, t: 0.35 };
      mind.wait = 0;
      isDone();
      break;
    }
    case "back": {
      face(AHEAD);
      const half = {
        x: (beat.from.x + beat.to.x) / 2,
        z: (beat.from.z + beat.to.z) / 2,
      };
      if (shuffle(half, 0.9)) go("salute");
      break;
    }
    case "salute":
      face(check.t < 1 ? SALUTES : AHEAD);
      if (check.t > 1.35) {
        mind.doing = { do: "hm", t: 0.1 };
        isDone();
      }
      break;
  }
  input.look = [turn, tilt];
  return input;
}
