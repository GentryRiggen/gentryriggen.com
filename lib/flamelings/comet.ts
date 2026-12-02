/**
 * Comet Home: the can't-lose flight that relights an ember or brings a
 * flameling back from the Memory Grove. Pure rules, no drawing: the screen
 * (components/flamelings/CometHome.tsx) steps this every frame and draws it.
 *
 * Positions: `x` is a fraction of the screen width; heights are in screens
 * (1 = one screen tall). The camera `cam` is how high the bottom of the screen
 * is; something at height `alt` is drawn at `1 - (alt - cam)` of the screen
 * height from the top. There is no timer and no way to fail: the climb always
 * moves on, rain only shrinks the spark a little, and the dive always lands.
 */

export const COMET = {
  /** How high the spark climbs, in screens. */
  climb: 9,
  /** Climb speed in screens per second (about 30 s to the moon). */
  riseSpeed: 0.29,
  /** The spark pops out of the ember before it starts to rise. */
  introS: 1.6,
  /** The moon wakes, smiles and boops; the comet is born at `boopS`. */
  moonS: 4.2,
  wakeS: 0.5,
  boopS: 2.5,
  /** The dive to the campfire. */
  diveS: 6,
  /** After the KABOOM, the "welcome home" button shows. */
  readyS: 2.6,
  /** A cloud bounce adds this much climb speed (it fades out). */
  bounce: 1.1,
  /** Each star grows the spark; rain shrinks it. Never below `minSize`. */
  starGrow: 0.05,
  rainShrink: 0.2,
  minSize: 0.7,
  maxSize: 2.2,
  /** Fireflies that can join the trail. */
  maxFlies: 6,
} as const;

export type CometPhase = "intro" | "rise" | "moon" | "dive" | "boom";
export type CometThingKind = "star" | "cloud" | "rain" | "fly";

export interface CometThing {
  kind: CometThingKind;
  x: number;
  alt: number;
  /** Collected, bounced off, rained out or joined. */
  used: boolean;
}

export interface CometState {
  phase: CometPhase;
  /** Seconds in the current phase. */
  t: number;
  /** Seconds since the game began (for wobbles and wandering). */
  clock: number;
  cam: number;
  /** The spark on screen: x and y as fractions of the screen. */
  x: number;
  y: number;
  /** Where the player steers in the dive before the campfire's pull. */
  freeX: number;
  /** Extra climb speed from bouncy clouds. */
  boost: number;
  size: number;
  stars: number;
  flies: number;
  /** Where the campfire is, as screen fractions with the camera at 0. */
  hearth: { x: number; y: number };
  things: CometThing[];
}

export type CometEvent =
  | { type: "phase"; phase: CometPhase }
  | { type: "star"; index: number }
  | { type: "bounce"; index: number }
  | { type: "rain"; index: number }
  | { type: "fly"; index: number }
  | { type: "wake" }
  | { type: "boop" }
  | { type: "ready" };

/** Where the player's finger is (screen fractions), or null when not touching yet. */
export interface CometInput {
  x: number | null;
  y: number | null;
}

/** The screen size in px, for fair round hit circles on any shape of screen. */
export interface CometView {
  w: number;
  h: number;
}

/** A small seeded random so a test (or a replay) gets the same sky. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ARC_GAP = 0.88;
const FIRST_ARC = 1.3;

/**
 * The sky to climb through: arcs of five stars to follow, a puffy cloud
 * between each pair of arcs, a rain cloud off to the side of every other one,
 * and a few fireflies.
 */
export function makeSky(random: () => number = Math.random): CometThing[] {
  const things: CometThing[] = [];
  const top = COMET.climb - 0.7;
  let arc = 0;
  for (let alt = FIRST_ARC; alt < top; alt += ARC_GAP, arc++) {
    const centre = 0.28 + random() * 0.44;
    const wave = random() * Math.PI * 2;
    for (let k = 0; k < 5; k++) {
      things.push({
        kind: "star",
        x: centre + 0.13 * Math.sin(wave + k * 0.75),
        alt: alt + k * 0.1,
        used: false,
      });
    }
    const gap = alt + 0.66;
    if (gap >= top) continue;
    const cloudX = 0.2 + random() * 0.6;
    things.push({ kind: "cloud", x: cloudX, alt: gap, used: false });
    if (arc % 2 === 1) {
      const rainX = cloudX > 0.5 ? cloudX - 0.42 : cloudX + 0.42;
      things.push({ kind: "rain", x: rainX, alt: gap + 0.1, used: false });
    }
    if (arc % 2 === 0 || arc === 1) {
      things.push({
        kind: "fly",
        x: cloudX > 0.5 ? 0.15 + random() * 0.2 : 0.65 + random() * 0.2,
        alt: gap - 0.18,
        used: false,
      });
    }
  }
  return things;
}

export function createComet(
  hearth: { x: number; y: number } = { x: 0.5, y: 0.82 },
  random: () => number = Math.random,
  /** The sky already drawn on screen (copied: the game marks things used). */
  sky?: readonly CometThing[]
): CometState {
  return {
    phase: "intro",
    t: 0,
    clock: 0,
    cam: 0,
    x: hearth.x,
    y: hearth.y,
    freeX: hearth.x,
    boost: 0,
    size: 0.15,
    stars: 0,
    flies: 0,
    hearth,
    things: (sky ?? makeSky(random)).map((thing) => ({ ...thing })),
  };
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export function smoothstep(a: number, b: number, n: number): number {
  const t = clamp01((n - a) / (b - a));
  return t * t * (3 - 2 * t);
}
/** Eases `from` toward `to` at `rate` per second, frame-rate independent. */
function ease(from: number, to: number, rate: number, dt: number): number {
  return from + (to - from) * (1 - Math.exp(-rate * dt));
}

/** Where a thing at `alt` sits on screen (fraction from the top). */
export function screenY(alt: number, cam: number): number {
  return 1 - (alt - cam);
}

/** One px unit for sizes, so an iPad and a phone feel the same. */
export function unitOf(view: CometView): number {
  return Math.max(0.45, Math.min(view.w, view.h) / 768);
}

/** The moon sits this far above the top of the climb (its centre, in screens). */
export const MOON_ABOVE = 0.76;
/** The moon's radius in px at unit 1 (MoonArt), and how far its boop dips. */
export const MOON_RADIUS = 96;
export const MOON_BOOP_DIP = 46;

/** Where the moon's centre is on screen (fraction from the top). */
export function moonY(cam: number): number {
  return screenY(COMET.climb + MOON_ABOVE, cam);
}

/**
 * Where the spark waits under the moon: a little gap below its chin, less
 * than the boop's dip, so the moon bumps right into it.
 */
export function sparkRestY(view: CometView, size: number): number {
  const unit = unitOf(view);
  const gap = MOON_RADIUS + 24 * size + MOON_BOOP_DIP * 0.6;
  return moonY(COMET.climb) + (gap * unit) / view.h;
}

/** Where the moon's boop meets the spark, in px (for the flash). */
export function boopPoint(view: CometView): { x: number; y: number } {
  const unit = unitOf(view);
  return {
    x: view.w / 2,
    y: moonY(COMET.climb) * view.h + (MOON_RADIUS + MOON_BOOP_DIP) * unit,
  };
}

/** Hit radius in px for each kind of thing (generous: little fingers). */
const REACH: Record<CometThingKind, number> = {
  star: 44,
  cloud: 74,
  rain: 62,
  fly: 48,
};

function go(state: CometState, phase: CometPhase, events: CometEvent[]) {
  state.phase = phase;
  state.t = 0;
  events.push({ type: "phase", phase });
}

function touch(
  state: CometState,
  view: CometView,
  events: CometEvent[],
  diving: boolean
): void {
  const unit = unitOf(view);
  const sx = state.x * view.w;
  const sy = state.y * view.h;
  const sparkR = 18 * state.size * unit;
  state.things.forEach((thing, index) => {
    if (thing.used) return;
    const ty = screenY(thing.alt, state.cam);
    if (ty < -0.2 || ty > 1.2) return;
    if (diving && thing.kind !== "star") return;
    const dx = thing.x * view.w - sx;
    const dy = ty * view.h - sy;
    const reach = REACH[thing.kind] * unit + sparkR;
    if (dx * dx + dy * dy > reach * reach) return;
    switch (thing.kind) {
      case "star":
        thing.used = true;
        state.stars += 1;
        state.size = Math.min(COMET.maxSize, state.size + COMET.starGrow);
        events.push({ type: "star", index });
        break;
      case "cloud":
        thing.used = true;
        state.boost += COMET.bounce;
        events.push({ type: "bounce", index });
        break;
      case "rain":
        thing.used = true;
        state.size = Math.max(COMET.minSize, state.size - COMET.rainShrink);
        events.push({ type: "rain", index });
        break;
      case "fly":
        if (state.flies >= COMET.maxFlies) return;
        thing.used = true;
        state.flies += 1;
        events.push({ type: "fly", index });
        break;
    }
  });
}

/**
 * Moves the game on by `dt` seconds (the caller caps it, so a stalled frame
 * never jumps far). Changes `state` in place and says what happened.
 */
export function stepComet(
  state: CometState,
  input: CometInput,
  dt: number,
  view: CometView
): CometEvent[] {
  const events: CometEvent[] = [];
  state.t += dt;
  state.clock += dt;
  const { hearth } = state;
  // With no finger yet, the spark wanders gently up the middle.
  const wanderX = 0.5 + 0.16 * Math.sin(state.clock * 0.7);

  switch (state.phase) {
    case "intro": {
      const p = clamp01(state.t / COMET.introS);
      state.size = 0.15 + 0.85 * smoothstep(0, 0.6, p);
      state.y = hearth.y - 0.12 * smoothstep(0.3, 1, p);
      if (state.t >= COMET.introS) go(state, "rise", events);
      break;
    }
    case "rise": {
      state.boost *= Math.exp(-1.5 * dt);
      state.cam += (COMET.riseSpeed + state.boost) * dt;
      const targetY = Math.min(0.8, Math.max(0.3, input.y ?? 0.6));
      state.x = ease(state.x, clamp01(input.x ?? wanderX), 6, dt);
      state.y = ease(state.y, targetY, 4, dt);
      touch(state, view, events, false);
      if (state.cam >= COMET.climb) {
        state.cam = COMET.climb;
        state.boost = 0;
        go(state, "moon", events);
      }
      break;
    }
    case "moon": {
      const before = state.t - dt;
      // Up to just under the moon, so its boop really touches the spark;
      // once booped, the new comet springs back down a little.
      // The moon's dip peaks about a quarter second after the boop starts.
      const booped = state.t >= COMET.boopS + 0.25;
      const restY = booped ? 0.55 : sparkRestY(view, state.size);
      state.x = ease(state.x, 0.5, 3, dt);
      state.y = ease(state.y, restY, booped ? 5 : 3, dt);
      if (before < COMET.wakeS && state.t >= COMET.wakeS) {
        events.push({ type: "wake" });
      }
      if (before < COMET.boopS && state.t >= COMET.boopS) {
        events.push({ type: "boop" });
        state.size = Math.min(COMET.maxSize + 0.4, state.size + 0.5);
      }
      if (state.t >= COMET.moonS) {
        state.freeX = state.x;
        go(state, "dive", events);
      }
      break;
    }
    case "dive": {
      const p = clamp01(state.t / COMET.diveS);
      state.cam = COMET.climb * (1 - smoothstep(0, 1, p));
      state.freeX = ease(state.freeX, clamp01(input.x ?? 0.5), 5, dt);
      // The campfire pulls harder and harder: it always lands.
      const pull = smoothstep(0.45, 0.95, p);
      state.x = state.freeX + (hearth.x - state.freeX) * pull;
      state.y = 0.4 + (hearth.y - 0.4) * smoothstep(0.75, 1, p);
      touch(state, view, events, true);
      if (p >= 1) {
        state.cam = 0;
        state.x = hearth.x;
        state.y = hearth.y;
        go(state, "boom", events);
      }
      break;
    }
    case "boom": {
      const before = state.t - dt;
      if (before < COMET.readyS && state.t >= COMET.readyS) {
        events.push({ type: "ready" });
      }
      break;
    }
  }
  return events;
}

/** Skips straight to the KABOOM (the test hook), keeping the stars so far. */
export function skipToBoom(state: CometState): CometEvent[] {
  if (state.phase === "boom") return [];
  const events: CometEvent[] = [];
  state.cam = 0;
  state.x = state.hearth.x;
  state.y = state.hearth.y;
  state.boost = 0;
  go(state, "boom", events);
  return events;
}

/** How many firework bursts the finale gets: more stars, more fireworks. */
export function fireworksFor(stars: number, reduced: boolean): number {
  if (reduced) return 1;
  return Math.min(8, 2 + Math.floor(stars / 5));
}
