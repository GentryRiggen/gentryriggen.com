import type { Climber } from "@/lib/quiz/games/ledges/climber";
import type { Random } from "@/lib/quiz/games/ledges/facts";
import {
  hop,
  runDry,
  startRun,
  type Asked,
  type Run,
  type Slot,
} from "@/lib/quiz/games/ledges/run";
import type { Sound } from "./sounds";

// Plays one climb in time: who is where, and what is still running out. It
// knows no pixels: places are 0 to 2 across, and ledges up. The screen calls
// `tick` for every frame and draws what it says.

export type Moment =
  | "asking"
  /** On his way to the right one. The next sum is up already. */
  | "hopping"
  /** It was another one: it crumbles, he drops, and the whole sum is there. */
  | "missing"
  /** The ink has gone. */
  | "falling"
  /** That is enough: he sits down where he is. */
  | "resting";

export interface StageState {
  run: Run;
  is: Moment;
  /** What was tapped last, and where. */
  was: {
    asked: Asked;
    height: number;
    /** Where he stood, and where he was sent. */
    from: Slot;
    tapped: Slot;
    isRight: boolean;
  } | null;
  /** The newest splash of ink. */
  splash: { height: number; slot: Slot; n: number } | null;
  isPaused: boolean;
}

export interface Frame {
  x: number;
  y: number;
  /** Where the middle of the screen is, in ledges. */
  camera: number;
  /** 1 as he is. */
  wide: number;
  tall: number;
  /** In degrees. */
  tilt: number;
  isSeen: number;
  /** How much is left under him, 1 to 0. */
  ink: number;
}

const HOP = 350;
const CROUCH = 0.17;
const DROP = 480;
/** A tap may go on from here, and it goes on by itself in the end. */
const SEEN_MISS = 1_000;
const MISS = 3_000;
/** Too late by a hair is not too late. */
const GRACE = 160;
const FALL = 950;
const REST = 1_300;
/** With less than this left it begins to drip. */
export const LOW = 0.35;
const LONGEST_FRAME = 100;

/** Whoever puts it on the screen. */
export interface Audience {
  isCalm: boolean;
  onSound: (sound: Sound, height?: number) => void;
  /** After every answer, so that nothing is lost however it ends. */
  onLearned: (climber: Climber) => void;
  onOver: (run: Run) => void;
}

export type Stage = ReturnType<typeof createStage>;

export function createStage(climber: Climber, random: Random = Math.random) {
  const ignore = () => undefined;
  let audience: Audience = {
    isCalm: false,
    onSound: ignore,
    onLearned: ignore,
    onOver: ignore,
  };
  let state: StageState = {
    run: startRun(climber, random),
    is: "asking",
    was: null,
    splash: null,
    isPaused: false,
  };
  /** Since this moment began. */
  let since = 0;
  /** Since he landed. */
  let settled = 1_000;
  let think = 0;
  let nextDrip = 0;
  let camera = 0;
  let isOver = false;
  const listeners = new Set<() => void>();

  function set(change: Partial<StageState>) {
    state = { ...state, ...change };
    for (const listener of listeners) listener();
  }
  function begin(is: Moment, change: Partial<StageState> = {}) {
    since = 0;
    set({ is, ...change });
  }
  function land(height: number, slot: Slot) {
    settled = 0;
    return { splash: { height, slot, n: (state.splash?.n ?? 0) + 1 } };
  }
  function ready(change: Partial<StageState> = {}) {
    think = 0;
    nextDrip = 0;
    begin("asking", change);
  }

  function pick(slot: Slot) {
    if (state.is !== "asking" || state.isPaused || isOver) return;
    const { run } = state;
    const isRight = slot === run.asked.slot;
    const next = hop(run, slot, think, random);
    audience.onLearned(next.climber);
    audience.onSound("hop");
    begin(isRight ? "hopping" : "missing", {
      run: next,
      was: {
        asked: run.asked,
        height: run.height,
        from: run.path[run.height],
        tapped: slot,
        isRight,
      },
    });
  }

  /** They have seen what it was. */
  function goOn() {
    if (state.is === "missing" && since >= SEEN_MISS) ready();
  }

  /** What there is time for in this frame, one thing after the other. */
  function pass(ms: number) {
    const before = since;
    since += ms;
    settled += ms;
    const { run, is, was } = state;
    const crossed = (at: number) => before < at && since >= at;
    switch (is) {
      case "asking": {
        think += ms;
        const { inkMs } = run.asked;
        if (inkMs === null) return;
        const left = 1 - think / inkMs;
        if (left < LOW && left > 0 && think >= nextDrip) {
          nextDrip = think + (left < LOW / 2 ? 260 : 430);
          audience.onSound("drip");
        }
        if (think < inkMs + GRACE) return;
        const over = runDry(run);
        audience.onLearned(over.climber);
        audience.onSound("fall");
        return begin("falling", { run: over });
      }
      case "hopping": {
        if (since < HOP) return;
        audience.onSound("land", run.height);
        if (
          run.line > 0 &&
          run.top === run.line + 1 &&
          run.height === run.top
        ) {
          audience.onSound("best");
        }
        const change = land(run.height, was!.tapped);
        return run.over ? begin("resting", change) : ready(change);
      }
      case "missing":
        if (crossed(HOP)) audience.onSound("crumble");
        if (crossed(HOP + DROP)) {
          audience.onSound("splat");
          set(land(run.height, run.path[run.height]));
        }
        if (since >= MISS) ready();
        return;
      case "falling":
      case "resting":
        if (isOver || since < (is === "falling" ? FALL : REST)) return;
        isOver = true;
        audience.onOver(run);
    }
  }

  /** Where he is, and how he looks, right now. */
  function frame(): Frame {
    const { run, is, was } = state;
    const calm = audience.isCalm;
    const still: Frame = {
      x: run.path[run.height],
      y: run.height,
      camera,
      wide: 1,
      tall: 1,
      tilt: 0,
      isSeen: 1,
      ink:
        is === "asking" && run.asked.inkMs !== null
          ? Math.max(0, 1 - think / run.asked.inkMs)
          : is === "falling"
            ? 0
            : 1,
    };
    const flight = (from: number, to: number, part: number) =>
      from + (to - from) * part;
    if ((is === "hopping" || is === "missing") && was && since < HOP + DROP) {
      const { from: fromX, height: y } = was;
      if (since < HOP) {
        const all = since / HOP;
        if (calm) {
          const isThere = all >= 0.5;
          return {
            ...still,
            x: isThere ? was.tapped : fromX,
            y: isThere ? y + 1 : y,
            isSeen: Math.abs(all * 2 - 1),
          };
        }
        if (all < CROUCH) {
          const down = Math.sin((all / CROUCH) * Math.PI * 0.5);
          return {
            ...still,
            x: fromX,
            y,
            wide: 1 + 0.16 * down,
            tall: 1 - 0.24 * down,
          };
        }
        const part = (all - CROUCH) / (1 - CROUCH);
        const long = 0.24 * (1 - part) ** 1.5;
        return {
          ...still,
          x: flight(fromX, was.tapped, part),
          y: y + part + 1.7 * part * (1 - part),
          wide: 1 - long * 0.6,
          tall: 1 + long,
          tilt: (was.tapped - fromX) * 9 * Math.sin(part * Math.PI),
        };
      }
      if (is === "missing") {
        const part = (since - HOP) / DROP;
        const to = run.path[run.height];
        if (calm) {
          const isDown = part >= 0.5;
          return {
            ...still,
            x: isDown ? to : was.tapped,
            y: isDown ? run.height : y + 1,
            isSeen: Math.abs(part * 2 - 1),
          };
        }
        return {
          ...still,
          x: flight(was.tapped, to, part),
          y: flight(y + 1, run.height, part * part),
          tall: 1 + 0.12 * part,
          wide: 1 - 0.08 * part,
          tilt: Math.sin(part * Math.PI) * (to < was.tapped ? -26 : 26),
        };
      }
    }
    if (is === "falling") {
      if (calm) return { ...still, isSeen: Math.max(0, 1 - since / 500) };
      // He hangs there for a moment, as they do.
      const part = Math.max(0, since - 170) / (FALL - 170);
      return {
        ...still,
        y: run.height - 3.4 * part * part,
        tall: 1 + 0.14 * part,
        wide: 1 - 0.1 * part,
        tilt: 34 * part,
      };
    }
    if (calm) return still;
    // Down he comes, and wobbles until he is himself again.
    const give = 0.3 * Math.exp(-settled / 85) * Math.cos(settled / 48);
    const worry = still.ink < LOW ? 1 - still.ink / LOW : 0;
    return {
      ...still,
      wide: 1 + give * 0.7,
      tall: 1 - give,
      tilt: Math.sin(think / 55) * 3.5 * worry,
    };
  }

  function follow(ms: number) {
    const { run, is, was } = state;
    const isStillUp = is === "missing" && was && since < HOP + 130;
    const target = isStillUp
      ? was.height
      : run.height - (is === "falling" ? 0.5 : 0);
    if (audience.isCalm) {
      if (is === "falling") return;
      if (is !== "hopping" || since >= HOP / 2) camera = target;
      return;
    }
    camera += (target - camera) * (1 - Math.exp(-ms / 130));
  }

  return {
    get: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** Who hears of it from now on. */
    playTo(who: Audience) {
      audience = who;
    },
    pick,
    goOn,
    /** One frame on, and what it looks like. */
    tick(ms: number): Frame {
      if (!state.isPaused && !isOver) {
        const some = Math.min(LONGEST_FRAME, Math.max(0, ms));
        pass(some);
        follow(some);
      }
      return frame();
    },
    pause: () => {
      if (!isOver && !state.isPaused) set({ isPaused: true });
    },
    carryOn: () => set({ isPaused: false }),
  };
}
