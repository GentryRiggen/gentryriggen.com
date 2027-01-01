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
  ValleyId,
  Wish,
} from "../types";
import type { Cue } from "./lines";
import { SCRIPT } from "./script";

/**
 * When the narrator says what. The screens only tell a `Teller` what is
 * happening; nothing else decides what is said.
 *
 * She mustn't talk all the time:
 * - `must`: what the player asked for or won. Always said.
 * - `news`: a first time, a dam gone, a flood let go. Only if she has been
 *   quiet for some seconds.
 * - `chat`: a remark. Only after a good long silence, and each kind of remark
 *   rests a while after it was made.
 * After something big nobody speaks for a moment: the river has the floor.
 * Two lines wait at most, and only for so long.
 */
type Weight = "must" | "news" | "chat";
const RANK: Record<Weight, number> = { chat: 0, news: 1, must: 2 };
/** Silence wanted since the last line ended, in ms. */
const AFTER: Record<Weight, number> = { must: 0, news: 5_000, chat: 16_000 };

/** A remark of one kind isn't made again for this long. */
const REST = {
  burst: 30_000,
  edge: 40_000,
  tank: 70_000,
  full: 60_000,
  surge: 45_000,
  rock: 40_000,
  undo: 90_000,
  peek: 60_000,
  wants: 50_000,
  animals: 60_000,
  again: 60_000,
  wet: 30_000,
  come: 50_000,
  gate: 40_000,
  rebuilt: 90_000,
  folk: 60_000,
} as const;
type Remark = keyof typeof REST;

/** What the river gets to itself, after something this big. */
const HUSH = { surge: 5_000, burst: 1_800, boom: 1_200 } as const;
/** A tune first, then the words for it. */
const SOON = {
  goal: 1_000,
  find: 1_700,
  awake: 2_900,
  seen: 1_500,
  year: 3_400,
} as const;
/** A milestone has its word after the word for what brought it. */
const RANK_AFTER = { goal: 3_700, find: 4_400, awake: 5_800 } as const;
/** A wish waits for a quiet moment, this long at most. */
const WISH_KEEPS = 30_000;

const BIG_BURST = 0.55;
/** A tank let go with less than this in it is only a small one. */
const BIG_SURGE = 0.45;
/** Seconds with the gate still shut before the handle is pointed out. */
const STILL_SHUT = 14;
/** Seconds without a place waking before she says what one of them wants. */
const STUCK = 40;
const PEEKS_AT = 0.22;
/** A hand this fine has found out by itself that coming closer does it. */
const IS_FINE = 0.8;
/** So many swipes from the same old place, and she says so. */
const ROUGH_SWIPES = 5;

/** Told once on a device and never again. */
export type Once =
  Tool | "gate" | "flood" | "lava" | "tank" | "rock" | "close" | "depths";
export interface Memory {
  has(what: Once): boolean;
  add(what: Once): void;
}

export interface Teller {
  /** On the way into a valley, as the curtain goes up. */
  open(valley: ValleyId, mode: Mode, dare?: DareId): void;
  hear(e: SessionEvent, s: Session): void;
  /** A few times a second: waiting lines are said here, and hints. */
  beat(s: Session): void;
  /** Taken in the hand. */
  tool(tool: Tool): void;
  /** The valley is shown in its depths. */
  depths(): void;
  /** The handle was moved, by the player. */
  gate(to: Gate): void;
  /** A place's pin was tapped. */
  place(goal: Goal): void;
  /** The town's wish was tapped. */
  wish(wish: Wish): void;
  /** Folk float by in their rings. */
  folkAfloat(): void;
  /** One of the three helps was picked. */
  boon(id: BoonId): void;
  /** A dare once more. */
  again(): void;
  putBack(): void;
  /** All six dares of a valley are done. */
  allDares(): void;
  /** Animals drink, or float by. Told as long as they do. */
  animals(what: "back" | "afloat"): void;
  /** Leaving: what was waiting is let go. */
  close(): void;
}

const has = (cue: string): cue is Cue =>
  Object.prototype.hasOwnProperty.call(SCRIPT, cue);
const WON: Record<Drops, Cue> = { 1: "one", 2: "two", 3: "three" };
/** About how long a line takes to say. */
const LINE_MS = 2_600;
/** A line that can't be said by then makes no sense any more. */
const STALE_MS = 3_500;
const MOST_WAITING = 2;

interface Waiting {
  readonly cue: Cue;
  readonly weight: Weight;
  readonly at: number;
  /** How long it is worth saying after that. */
  readonly keeps: number;
}

export function createTeller(
  say: (cue: Cue, isBig: boolean) => void,
  memory: Memory,
  now: () => number
): Teller {
  const madeAt = new Map<Remark, number>();
  const woken = new Set<string>();
  const peeked = new Set<string>();
  /** What was said of the animals on this visit. */
  const told = new Set<string>();
  let quietSince = -Infinity;
  let hushUntil = -Infinity;
  let waiting: Waiting[] = [];
  /** The session's own clock when something last woke. */
  let wokeAt = 0;
  let where: ValleyId = "creek";
  let gate: Gate = 0;
  let runs = 0;

  const isFirst = (what: Once): boolean => {
    if (memory.has(what)) return false;
    memory.add(what);
    return true;
  };
  const maySpeak = (weight: Weight): boolean =>
    weight === "must" ||
    (now() >= hushUntil && now() - quietSince >= AFTER[weight]);
  const speak = (cue: Cue, weight: Weight) => {
    if (!maySpeak(weight)) return;
    quietSince = now() + LINE_MS;
    say(cue, weight === "must");
  };
  const after = (
    ms: number,
    cue: Cue,
    weight: Weight,
    keeps: number = STALE_MS
  ) => {
    waiting.push({ cue, weight, at: now() + ms, keeps });
    // A wish has time, and takes nobody's place.
    const inLine = waiting.filter((w) => w.keeps === STALE_MS);
    if (inLine.length > MOST_WAITING) {
      const least = Math.min(...inLine.map((w) => RANK[w.weight]));
      const drop = inLine.find((w) => RANK[w.weight] === least);
      waiting = waiting.filter((w) => w !== drop);
    }
    waiting.sort((a, b) => a.at - b.at);
  };
  /** A milestone comes with what brought it: its word may have to wait more. */
  const rankAfter = (ms: number) => {
    waiting = waiting.map((w) =>
      w.cue.startsWith("rank-") ? { ...w, at: Math.max(w.at, now() + ms) } : w
    );
  };
  const forgetWish = (id?: string) => {
    waiting = waiting.filter((w) =>
      id ? w.cue !== `wish-${id}` : !w.cue.startsWith("wish-")
    );
  };
  /** Says the first one whose time has come, if she may. */
  const sayWaiting = () => {
    waiting = waiting.filter((w) => now() < w.at + w.keeps);
    // A wish lets all the others go first.
    const isLater = (w: Waiting) => w.keeps > STALE_MS && waiting.length > 1;
    const due = waiting.find(
      (w) => now() >= w.at && !isLater(w) && maySpeak(w.weight)
    );
    if (!due) return;
    waiting = waiting.filter((w) => w !== due);
    speak(due.cue, due.weight);
  };
  const hush = (ms: number) => {
    hushUntil = Math.max(hushUntil, now() + ms);
  };
  /** True if this kind of remark has rested; it is taken as made. */
  const mayRemark = (kind: Remark): boolean => {
    const t = now();
    if (t - (madeAt.get(kind) ?? -Infinity) < REST[kind]) return false;
    // Not used up by a time when she can't speak anyway.
    if (waiting.length > 0 || !maySpeak("chat")) return false;
    madeAt.set(kind, t);
    return true;
  };
  const remark = (kind: Remark, cue: Cue) => {
    if (mayRemark(kind)) speak(cue, "chat");
  };

  const goal = (s: Session, { id }: Goal) => {
    // In the flood years there are several every year: the signs say it.
    if (s.mode === "years") return;
    wokeAt = s.t;
    const left = s.goals.filter((g) => !g.isDone).length;
    // The last one is told by the whole valley waking.
    if (left === 0) return;
    const own = `woke-${s.valley.id}-${id}`;
    const isNew = has(own) && !woken.has(own);
    woken.add(own);
    after(SOON.goal, isNew ? own : left === 1 ? "last" : "done", "must");
  };

  /** The river first, and then a word about it, if it isn't the usual. */
  const afterwards = (kind: "surge" | "burst", cue: Cue) => {
    // Many little dams may go, one after the other: she needn't wait for all.
    if (now() - (madeAt.get(kind) ?? -Infinity) < REST[kind]) return;
    hush(HUSH[kind]);
    madeAt.set(kind, now());
    after(HUSH[kind], cue, "news");
  };

  return {
    open(valley, mode, dare) {
      where = valley;
      waiting = [];
      hushUntil = -Infinity;
      wokeAt = 0;
      gate = 0;
      runs = 0;
      peeked.clear();
      told.clear();
      if (mode === "dare" && dare) speak(`dare-${dare}`, "must");
      else speak(mode === "years" ? "years-start" : `hello-${valley}`, "must");
      if (mode === "play" && !memory.has("gate"))
        after(LINE_MS + 600, "first-gate", "must");
    },
    hear(e, s) {
      switch (e.kind) {
        case "goal":
          goal(s, e.goal);
          break;
        case "awake":
          hush(SOON.awake);
          after(SOON.awake, `awake-${s.valley.id}`, "must");
          rankAfter(RANK_AFTER.awake);
          break;
        case "rank": {
          if (e.rank === 0) break;
          const isSlow = waiting.some((w) => w.cue.startsWith("awake-"));
          const isFind = waiting.some((w) => w.cue.startsWith("find-"));
          after(
            RANK_AFTER[isSlow ? "awake" : isFind ? "find" : "goal"],
            `rank-${e.rank}`,
            "must"
          );
          break;
        }
        case "granted":
          forgetWish(e.wish.id);
          after(SOON.goal, "granted", "must");
          break;
        case "wish":
          forgetWish();
          after(1_500, `wish-${e.wish.id}`, "news", WISH_KEEPS);
          break;
        case "built":
          if (e.isAgain) remark("rebuilt", "rebuilt");
          break;
        case "find":
          after(SOON.find, `find-${e.find.id}`, "must");
          break;
        case "burst":
          // In a dare it is often what was wanted.
          if (e.size >= BIG_BURST && s.mode !== "dare")
            afterwards("burst", "burst");
          break;
        case "dug":
        case "piled":
          if (e.size < IS_FINE && !memory.has("close")) memory.add("close");
          break;
        case "boom":
          hush(HUSH.boom);
          break;
        case "steam":
          if (isFirst("lava")) after(1_200, "lava-water", "news");
          break;
        case "over-the-edge": {
          const own = `edge-${e.thing}`;
          remark("edge", has(own) && !woken.has(own) ? own : "edge");
          woken.add(own);
          break;
        }
        case "no-earth":
          speak("no-earth", "news");
          break;
        case "too-hard":
          if (isFirst("rock")) speak("first-rock", "must");
          else remark("rock", "rock");
          break;
        case "tank-full":
          remark("full", "full");
          break;
        case "surge":
          afterwards("surge", e.size >= BIG_SURGE ? "surge" : "small");
          break;
        case "undone":
          // It came out wrong: now is when it helps to know.
          if (!memory.has("close") && maySpeak("must")) {
            memory.add("close");
            speak("first-close", "must");
          } else remark("undo", "undo");
          break;
        case "flood":
          if (isFirst("flood")) speak("first-flood", "must");
          else remark("come", "come");
          break;
        case "home-wet":
          // The first one of a flood; she doesn't count them.
          if (e.n === 1) remark("wet", "wet");
          break;
        case "seen":
          waiting = [];
          after(
            SOON.seen,
            e.drops === 0 ? "over" : e.drops === 3 ? "best" : "held",
            "must"
          );
          break;
        case "rewound":
          waiting = [];
          remark("undo", "undo");
          break;
        case "offer":
          waiting = [];
          after(500, "grow", "must");
          break;
        case "year":
          waiting = [];
          after(SOON.year, "year", "news");
          break;
        case "years-over":
          waiting = [];
          after(SOON.awake, "years-over", "must");
          break;
        case "dare-won":
          after(SOON.goal, WON[e.drops], "must");
          break;
        case "dare-lost":
          after(700, "lost", "must");
          break;
      }
    },
    beat(s) {
      sayWaiting();
      if (waiting.length > 0) return;
      if (s.mode === "play" && s.t > STILL_SHUT && !memory.has("gate"))
        remark("gate", "still-gate");
      if (s.undos >= ROUGH_SWIPES && !memory.has("close") && maySpeak("chat")) {
        memory.add("close");
        speak("first-close", "chat");
      }
      if (s.mode === "years") return;
      if (s.gate === 0 && s.tank > 0.5 && s.tank < 0.85) remark("tank", "tank");
      if (s.mode !== "play") return;
      const find = s.finds.find(
        (f) => !f.isFound && f.shown > PEEKS_AT && !peeked.has(f.find.id)
      );
      if (find && mayRemark("peek")) {
        peeked.add(find.find.id);
        speak("peek", "chat");
      }
      const next = s.goals.find((g) => !g.isDone);
      if (next && s.gate > 0 && s.t - wokeAt > STUCK && mayRemark("wants")) {
        wokeAt = s.t;
        speak(`wants-${s.valley.id}-${next.goal.id}`, "chat");
      }
    },
    tool(tool) {
      if (isFirst(tool)) speak(`how-${tool}`, "must");
    },
    depths() {
      if (isFirst("depths")) speak("how-depths", "must");
    },
    gate(to) {
      const was = gate;
      gate = to;
      if (to > was && isFirst("gate")) {
        waiting = [];
        after(1_600, "first-dig", "news");
      } else if (to === 0 && isFirst("tank")) {
        after(2_500, "first-tank", "news");
      }
      if (to === 2 && isFirst("flood")) speak("first-flood", "must");
    },
    place(to) {
      speak(`wants-${where}-${to.id}`, "must");
    },
    wish(wish) {
      forgetWish();
      speak(`wish-${wish.id}`, "must");
    },
    folkAfloat() {
      if (told.has("folk") || !mayRemark("folk")) return;
      told.add("folk");
      speak("folk-afloat", "chat");
    },
    boon(id) {
      waiting = [];
      speak(`boon-${id}`, "must");
    },
    again() {
      waiting = [];
      runs += 1;
      if (runs > 1) remark("again", "again");
    },
    putBack() {
      waiting = [];
      wokeAt = 0;
      gate = 0;
      speak("put-back", "must");
    },
    allDares() {
      after(LINE_MS + 1_800, "all-dares", "must");
    },
    animals(what) {
      if (told.has(what) || !mayRemark("animals")) return;
      told.add(what);
      speak(`${what}-${where}`, "chat");
    },
    close() {
      waiting = [];
    },
  };
}
