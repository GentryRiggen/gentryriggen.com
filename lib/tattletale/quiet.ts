import { between, next, shuffled, type Rng } from "./rng";

/**
 * Keeping the giggle in: a few small games of a few seconds each, one finger,
 * while Gran is right there. Pure, and made up in full as each one starts, so
 * the same round told again has the same games in it.
 *
 * `strain` is how badly it is going. At 1 a titter gets out; kept under that
 * to the end, and the giggle goes down.
 */
export const QUIET_IDS = ["breathe", "balance", "titters", "sneeze"] as const;
export type QuietId = (typeof QUIET_IDS)[number];

interface Base {
  /** Seconds in, and how long it lasts. */
  t: number;
  secs: number;
  /** 0, kind to a small child, to 1. */
  hard: number;
  strain: number;
}

/** Hold while the ring swells, let go as it sinks. */
export interface Breathe extends Base {
  id: "breathe";
  /** When it starts to swell, and to sink, in turn. */
  turns: readonly number[];
}

/** Slide, and keep the cup level. */
export interface Balance extends Base {
  id: "balance";
  waves: readonly { size: number; speed: number; from: number }[];
  /** Where you lean, -1 to 1. */
  lean: number;
  /** How far over the cup is: level at 0. */
  tilt: number;
}

export interface Bubble {
  /** When it comes, and how long until it pops. */
  at: number;
  life: number;
  /** Where, 0 to 1 each way. */
  x: number;
  y: number;
  went: "caught" | "popped" | null;
}

/** Touch each titter before it pops. */
export interface Titters extends Base {
  id: "titters";
  all: Bubble[];
}

/** A finger under your nose just as it comes, and not too soon. */
export interface Sneeze extends Base {
  id: "sneeze";
  /** When each "ah" is at its highest, and how high: the last is the one. */
  ahs: readonly { at: number; top: number }[];
  /** How long the finger has been there. */
  held: number;
  /** Fingers off: it has to be let go of first. */
  isSpent: boolean;
}

export type Quiet = Breathe | Balance | Titters | Sneeze;

/** What your finger is doing. */
export interface Touch {
  isDown: boolean;
  /** -1 to 1. */
  lean: number;
  /** A titter touched in this step, by its place in the row. */
  caught: number | null;
  /** Seconds to find the place again, after the game was paused. */
  rest?: number;
}

/** From the easy end to the hard one. */
const mix = (a: number, b: number, hard: number): number => a + (b - a) * hard;
const clamp = (v: number, a: number, b: number): number =>
  Math.max(a, Math.min(b, v));

function breathe(rng: Rng, hard: number): Breathe {
  const turns: number[] = [];
  let t = 0.55;
  for (let i = 0; i < 2; i += 1) {
    turns.push(t);
    t += between(rng, 1, 1.5) * mix(1, 0.75, hard);
    turns.push(t);
    t += between(rng, 0.85, 1.15) * mix(1, 0.75, hard);
  }
  return { id: "breathe", t: 0, secs: t, hard, strain: 0, turns };
}

function balance(rng: Rng, hard: number): Balance {
  const way = next(rng) < 0.5 ? -1 : 1;
  const k = mix(1, 1.6, hard);
  return {
    id: "balance",
    t: 0,
    secs: mix(3.4, 4.2, hard),
    hard,
    strain: 0,
    waves: [
      { size: 0.62 * way, speed: between(rng, 1.15, 1.45) * k, from: 0 },
      { size: 0.2, speed: between(rng, 2, 2.5) * k, from: 0 },
    ],
    lean: 0,
    tilt: 0,
  };
}

function titters(rng: Rng, hard: number): Titters {
  const n = Math.round(mix(3, 6, hard));
  const apart = mix(0.85, 0.5, hard);
  const life = mix(1.7, 1, hard);
  let was = -1;
  const all = Array.from({ length: n }, (_, i): Bubble => {
    // Never two in the same place running.
    let x = next(rng);
    if (was >= 0 && Math.abs(x - was) < 0.3) x = (x + 0.45) % 1;
    was = x;
    return {
      at: 0.45 + i * apart + between(rng, 0, 0.2),
      life,
      x,
      y: next(rng),
      went: null,
    };
  });
  const secs = all[n - 1].at + life + 0.1;
  return { id: "titters", t: 0, secs, hard, strain: 0, all };
}

function sneeze(rng: Rng, hard: number): Sneeze {
  const ahs: { at: number; top: number }[] = [];
  const n = next(rng) < mix(0, 0.7, hard) ? 2 : 1;
  let t = 0;
  for (let i = 0; i < n; i += 1) {
    t += between(rng, 0.85, 1.25);
    ahs.push({ at: t, top: 0.4 + 0.18 * i });
  }
  t += between(rng, 1.15, 1.7);
  ahs.push({ at: t, top: 1 });
  return {
    id: "sneeze",
    t: 0,
    secs: t,
    hard,
    strain: 0,
    ahs,
    held: 0,
    isSpent: false,
  };
}

const MAKE = { breathe, balance, titters, sneeze };

/** That one, and no other: to show how it goes (lesson.ts). */
export const quietOf = (id: QuietId, rng: Rng, hard: number): Quiet =>
  MAKE[id](rng, clamp(hard, 0, 1));

/** The next one: any but the last. */
export function newQuiet(rng: Rng, last: QuietId | null, hard: number): Quiet {
  const [id] = shuffled(
    rng,
    QUIET_IDS.filter((o) => o !== last)
  );
  return quietOf(id, rng, hard);
}

/** It is swelling: breathe in, and hold. */
export const isSwelling = (q: Breathe, t = q.t): boolean =>
  q.turns.filter((at) => at <= t).length % 2 === 1;

/** How big the ring is, 0 to 1. */
export function swellOf(q: Breathe, t = q.t): number {
  const i = q.turns.filter((at) => at <= t).length;
  if (i === 0) return 0;
  const from = q.turns[i - 1];
  const to = q.turns[i] ?? q.secs;
  const k = clamp((t - from) / (to - from), 0, 1);
  const eased = k * k * (3 - 2 * k);
  return i % 2 === 1 ? eased : 1 - eased;
}

/** Where the wobble would take the cup if you let it. */
export const wobbleAt = (q: Balance, t = q.t): number =>
  q.waves.reduce((sum, w) => sum + w.size * Math.sin(w.speed * t + w.from), 0);

/** How near the sneeze is, 0 to 1. */
export function tickleOf(q: Sneeze, t = q.t): number {
  let from = 0;
  for (const { at, top } of q.ahs) {
    if (t <= at) {
      const k = clamp((t - from) / (at - from), 0, 1);
      // Down from the last one a little, and up, faster and faster.
      return top * k * k;
    }
    from = at;
  }
  return 1;
}

/** So near that now is the time. */
export const isComing = (q: Sneeze, t = q.t): boolean => {
  const last = q.ahs[q.ahs.length - 1].at;
  return t >= last - mix(0.85, 0.55, q.hard);
};

/** As long as a finger there is any help. */
const NOSE = 0.75;

const STEP: {
  [K in QuietId]: (
    q: Extract<Quiet, { id: K }>,
    hand: Touch,
    dt: number
  ) => void;
} = {
  breathe(q, hand, dt) {
    // A moment to see that it has turned.
    const grace = mix(0.46, 0.27, q.hard);
    const isLate = q.turns.some((at) => q.t >= at && q.t < at + grace);
    const isEarly = q.turns.some((at) => q.t < at && q.t > at - 0.14);
    if (hand.isDown === isSwelling(q))
      q.strain = Math.max(0, q.strain - 0.12 * dt);
    else if (!isLate && !isEarly && q.t > q.turns[0])
      q.strain += dt * mix(1.5, 1.7, q.hard);
  },
  balance(q, hand, dt) {
    // The cup follows your hand, and not at once.
    q.lean += (clamp(hand.lean, -1, 1) - q.lean) * Math.min(1, dt * 14);
    q.tilt = wobbleAt(q) + q.lean;
    const over = Math.abs(q.tilt) - mix(0.4, 0.3, q.hard);
    if (over > 0) q.strain += dt * (0.55 + over * 1.9);
    else q.strain = Math.max(0, q.strain - 0.15 * dt);
  },
  titters(q, hand) {
    q.all.forEach((b, i) => {
      if (b.went || q.t < b.at) return;
      if (hand.caught === i) b.went = "caught";
      else if (q.t > b.at + b.life) {
        b.went = "popped";
        // One is nothing. Two is a titter.
        q.strain += 0.52;
      }
    });
  },
  sneeze(q, hand, dt) {
    if (!hand.isDown) {
      q.held = 0;
      q.isSpent = false;
    } else if (!q.isSpent) {
      if (q.held === 0 && !isComing(q)) q.strain += 0.3;
      q.held += dt;
      if (q.held > NOSE) q.isSpent = true;
    }
    if (q.t >= q.secs && (!hand.isDown || q.isSpent)) q.strain = 1;
  },
};

/** A step of it: still on, kept in, or out. */
export function stepQuiet(
  q: Quiet,
  hand: Touch,
  dt: number
): "on" | "kept" | "slipped" {
  q.t += dt;
  (STEP[q.id] as (q: Quiet, hand: Touch, dt: number) => void)(q, hand, dt);
  if (q.strain >= 1) return "slipped";
  return q.t >= q.secs ? "kept" : "on";
}
