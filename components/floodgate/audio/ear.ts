import type {
  BoonId,
  DareId,
  Drops,
  Gate,
  Goal,
  Mode,
  Session,
  SessionEvent,
  Tool,
  ToyId,
  ValleyId,
} from "@/lib/floodgate/types";
import { createTeller, type Memory } from "@/lib/floodgate/voice/when";
import type { FloodSound, Mood, SoundId } from "./types";

/** How many of them are at the water, and how many have it under them. */
export interface Animals {
  readonly drink: number;
  readonly float: number;
}

/**
 * Turns what happens into sounds and words, so that no screen has to know the
 * name of either: it tells the ear, in plain words, and that is all.
 */
export interface Ear {
  open(valley: ValleyId, mode: Mode, dare?: DareId): void;
  /** Leaving, or a page over the game. */
  close(): void;
  hear(e: SessionEvent, s: Session, tool: Tool): void;
  /** At every beat while the valley runs: the river's sound, and hints. */
  beat(s: Session, mood: Mood, animals?: Animals): void;
  /** Under a page, or hidden (`off`): no river, only the band. */
  rest(valley: ValleyId, mood: Mood): void;
  tap(): void;
  /** Taken in the hand. */
  tool(tool: Tool): void;
  toy(toy: ToyId): void;
  /** The depths are shown, or no more. */
  depths(isOn: boolean): void;
  /** The handle passes a stop under the finger, or springs to it. */
  stop(at: Gate): void;
  /** The gate is moved: the river follows. */
  gate(from: Gate, to: Gate): void;
  /** A pin is tapped; `isAwake`: nothing to ask for any more. */
  place(goal: Goal, isAwake: boolean): void;
  boon(id: BoonId): void;
  /** So many drops fall into the glass, each a note higher. */
  drops(n: Drops): void;
  again(): void;
  putBack(): void;
  holdOver(isBest: boolean): void;
  allDares(): void;
}

const SPLASH: Partial<Record<string, SoundId>> = {
  duck: "quack",
  piano: "piano",
  beachball: "plop",
};

const FALL = [1, 2, 3] as const;
/** From one drop to the next. */
export const DROP_MS = 320;

/** Less than this in the tank is no surge (LEAST in lib/floodgate/tank.ts). */
const SURGES = 0.04;

/** One cell in many tells enough. */
const EVERY = 97;
/** This much of the ground, and it is as green as it sounds. */
const ALL_GREEN = 0.3;

/** How much lava is about, 0 to 1. */
function lavaIn(s: Session): number {
  if (!s.valley.sources.some((one) => one.kind === "lava")) return 0;
  const { lava } = s.field;
  let wet = 0;
  for (let i = 0; i < lava.length; i += EVERY) if (lava[i] > 0.05) wet += 1;
  return Math.min(1, wet / 24);
}
function greenIn(s: Session): number {
  const { green } = s.field;
  let sum = 0;
  let count = 0;
  for (let i = 0; i < green.length; i += EVERY) {
    sum += green[i];
    count += 1;
  }
  return Math.min(1, sum / (count * ALL_GREEN));
}

export function createEar(a: FloodSound, memory: Memory): Ear {
  const teller = createTeller(a.say, memory, () => performance.now());

  /** As it was at the last beat. */
  let tank = 0;

  const sounds = (e: SessionEvent, tool: Tool): void => {
    switch (e.kind) {
      // A finer hand is quieter, and a little higher.
      case "dug":
        return a.play("dig", e.size / 2);
      case "piled":
        return a.play(tool === "stone" ? "stone" : "pile", e.size / 2);
      case "boom":
        return a.play("boom", 0.5 - 2.5 * (1 - e.size));
      case "burst":
        return a.play("burst", e.size);
      case "steam":
        return a.play("steam");
      case "afloat":
        return a.play("splash", 0.35);
      case "splash":
        return a.play(SPLASH[e.thing] ?? "splash");
      case "over-the-edge":
        return a.play("gone");
      case "no-earth":
        return a.play("no-earth");
      case "too-hard":
        return a.play("scratch");
      case "undone":
        return a.play("undo");
      case "surge":
        return a.play("surge", e.size);
      case "wave":
        return a.play("wave", e.size);
      case "goal":
        return a.play("goal");
      case "awake":
        return a.play("awake");
      case "find":
        return a.play("find");
      case "flood":
        // Hold it!: each one comes as a wave, and a bigger one.
        return a.play("surge", Math.min(1, 0.3 + 0.12 * e.n));
      case "held":
        return a.play("held");
      case "offer":
        return a.play("offer");
      case "dare-won":
        return a.play("won");
      case "dare-lost":
        return a.play("lost");
    }
  };

  return {
    open: teller.open,
    close() {
      teller.close();
      a.hush();
    },
    hear(e, s, tool) {
      sounds(e, tool);
      teller.hear(e, s);
    },
    beat(s, mood, animals) {
      tank = s.tank;
      a.world({
        rush: s.rush,
        gate: s.gate,
        mood,
        valley: s.valley.id,
        lava: lavaIn(s),
        tank: s.gate === 0 ? s.tank : 0,
        surge: s.surge,
        green: greenIn(s),
      });
      if (mood === "title" || mood === "off") return;
      teller.beat(s);
      if (animals && animals.float > 0) teller.animals("afloat");
      else if (animals && animals.drink > 1) teller.animals("back");
    },
    rest(valley, mood) {
      a.world({
        rush: 0,
        gate: 0,
        mood,
        valley,
        lava: 0,
        tank: 0,
        surge: 0,
        green: 0,
      });
    },
    tap: () => a.play("tap"),
    tool(tool) {
      a.play("tap");
      teller.tool(tool);
    },
    depths(isOn) {
      a.play("pin");
      if (isOn) teller.depths();
    },
    toy: (toy) =>
      a.play(toy === "duck" ? "quack" : toy === "piano" ? "piano" : "tap"),
    stop: (at) => a.play("stop", at / 2),
    gate(from, to) {
      if (from === to) return;
      // A tank let go brings its own gate with it: first a held breath.
      const isSurge = to === 2 && tank > SURGES;
      if (!isSurge) a.play(to > from ? "gate-up" : "gate-down", to / 2);
      teller.gate(to);
    },
    place(goal, isAwake) {
      a.play("pin");
      if (!isAwake) teller.place(goal);
    },
    boon(id) {
      a.play(`boon-${id}`);
      teller.boon(id);
    },
    drops(n) {
      for (const one of FALL.slice(0, n))
        setTimeout(() => a.play(`drop-${one}`), (one - 1) * DROP_MS);
    },
    again() {
      a.play("undo");
      teller.again();
    },
    putBack() {
      a.play("undo");
      teller.putBack();
    },
    holdOver(isBest) {
      a.play(isBest ? "best" : "over");
      teller.holdOver(isBest);
    },
    allDares: teller.allDares,
  };
}
