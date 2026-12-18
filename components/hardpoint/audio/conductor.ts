import type { FactionId } from "@/lib/hardpoint/battle/types";
import {
  ARRIVAL_INTRO,
  type BarContext,
  chordOf,
  type Edge,
  fanfarePhrase,
  overdrivePhrase,
  type Piece,
  pieceBar,
  RESULT_BARS,
  type ScoreMood,
  type ScoreNote,
  STEPS,
  stepSeconds,
  tempoOf,
  wreckPhrase,
} from "./score";

/**
 * The conductor (0.64.0): decides when everything in `score.ts` sounds,
 * and how one thing turns into the next. Pure: it is told the time, so
 * tests (and the sample renders) can drive it without a speaker.
 *
 * - A harder mood waits for the bar line and lands with a boom; a new
 *   screen (an arrival, Fight, a result) lands at once, on its own
 *   downbeat, and lets go of what was ringing.
 * - Cues wait for the next beat (a wreck, the next eighth), so they are
 *   always in time with the music, and in its key.
 * - A decided battle holds its breath; the last blow cuts it dead; the
 *   result comes in when the end screen does.
 */

/** What the game wants to hear now. */
export interface ScoreSetting {
  mood: ScoreMood;
  /** Whose key: the opponent's in a fight, yours off it. */
  faction: FactionId;
  /** Your faction: your theme. Falls back to `faction`. */
  own?: FactionId;
  /** The matchup before Fight: the commander is arriving. */
  isArrival?: boolean;
  /** The battle is over (the music holds until its end screen). */
  outcome?: "won" | "lost" | null;
  edge?: Edge;
}

/** Whether two settings ask for the same music. */
export const sameSetting = (a: ScoreSetting, b: ScoreSetting): boolean =>
  a.mood === b.mood &&
  a.faction === b.faction &&
  a.own === b.own &&
  !!a.isArrival === !!b.isArrival &&
  (a.outcome ?? null) === (b.outcome ?? null) &&
  (a.edge ?? null) === (b.edge ?? null);

export type ScoreCue =
  /** The last blow landed: silence, so the boom is alone. */
  | { kind: "finish" }
  /** The end screen is up. */
  | { kind: "result"; isWin: boolean }
  | { kind: "overdrive"; faction: FactionId }
  | { kind: "wreck"; weight: number }
  | { kind: "turn"; isTheirs: boolean }
  | { kind: "promotion"; isCrown: boolean };

/** The loop (bed) or a cue's phrase over it: each with its own fader. */
export type Layer = "bed" | "cue";

export type Performance =
  | {
      type: "note";
      note: ScoreNote;
      layer: Layer;
      /** Audio time it starts. */
      time: number;
      /** A sixteenth then, in seconds: what `note.length` counts. */
      step: number;
    }
  /** Moves a layer's fader toward `value`, starting at `time`. */
  | { type: "level"; layer: Layer; value: number; time: number; tau: number }
  /** Lets go of every note still ringing, over `fade` seconds. */
  | { type: "release"; time: number; fade: number }
  /** Their turn: the music closes up (and opens again on yours). */
  | { type: "dark"; isDark: boolean; time: number };

/**
 * The score's loudness under the battle's own sounds: in the background,
 * and up a little as a battle turns ugly.
 */
export const LEVEL: Record<ScoreMood, number> = {
  menu: 0.36,
  battle: 0.2,
  burning: 0.24,
  desperate: 0.25,
};
const ARRIVAL_LEVEL = 0.3;
const RESULT_LEVEL = 0.34;
/** The cues' fader: over whatever the bed is doing. */
export const CUE_LEVEL = 0.3;
/** A decided battle, holding its breath. */
const HELD = 0.45;
/** Their turn, a little further back. */
const DARK = 0.85;
/** How far the loop steps back under a cue's phrase. */
const UNDER_CUE = 0.5;

/** Odd sixteenths come a touch late: the swing. */
const SWING = 0.06;
export function lateness(step: number): number {
  return step % 2 === 1 ? SWING : 0;
}

/** A landing's downbeat comes this soon after the moment it answers. */
export const LAND_S = 0.03;
/** A cue never lands sooner than this: time to hand it to the clock. */
const CUE_MIN_S = 0.04;
/** Silence after the last blow, before a quiet chord comes back. */
export const SILENCE_S = 7;

const HEAT: Record<ScoreMood, number> = {
  menu: 0,
  battle: 1,
  burning: 2,
  desperate: 3,
};

/** What plays while a decided battle holds its breath. */
const HELD_VOICES = new Set(["organ", "cello", "bell"]);

type Hush = "none" | "held" | "silent";

export interface Conductor {
  /** The game's wish, now. */
  set(setting: ScoreSetting, now: number): void;
  cue(cue: ScoreCue, now: number): void;
  /** Everything due before `until`, in order. */
  play(now: number, until: number): Performance[];
  /**
   * Back after a pause, or on a new engine: from the top of the phrase,
   * faded in, never mid-note.
   */
  restart(now: number): void;
  /** For tests and the sample renders. */
  state(): { piece: Piece; bar: number; step: number; hush: Hush };
}

function pieceFor(setting: ScoreSetting): Piece {
  if (setting.isArrival) return "arrival";
  if (setting.mood === "menu" || setting.outcome) return "menu";
  return "battle";
}

export function createConductor(first: ScoreSetting): Conductor {
  let setting = first;
  /** A fight reloaded once it was decided holds, as it would have. */
  const isDecided =
    !!first.outcome && !first.isArrival && first.mood !== "menu";
  let piece: Piece = isDecided ? "battle" : pieceFor(first);
  /** The mood the bar now playing was written at. */
  let mood: ScoreMood = first.mood;
  let bar = 0;
  /** The next sixteenth to schedule, within `bar`, and when it sounds. */
  let step = 0;
  let nextAt = 0;
  let stepS = stepSeconds(tempoOf(piece, mood));
  let notes: ScoreNote[] = [];
  let isDrop = false;
  /** The bar's notes are due to be written (at step 0). */
  let isFresh = true;
  /** A change that waits for the bar line. */
  let pending: Piece | null = null;
  let hush: Hush = isDecided ? "held" : "none";
  let hushedAt = 0;
  let isDark = false;
  let lastWreck = -Infinity;
  let out: Performance[] = [];
  /** A cue's phrase is playing over the loop until then. */
  let underUntil = -Infinity;

  const context = (): BarContext => ({
    key: setting.faction,
    own: setting.own ?? setting.faction,
    isDrop,
    edge: setting.edge ?? null,
  });

  const bedLevel = (): number => {
    const base =
      piece === "menu"
        ? LEVEL.menu
        : piece === "arrival"
          ? ARRIVAL_LEVEL
          : piece === "battle"
            ? LEVEL[mood === "menu" ? "battle" : mood]
            : RESULT_LEVEL;
    if (hush === "silent") return 0.0001;
    return base * (hush === "held" ? HELD : 1) * (isDark ? DARK : 1);
  };
  const level = (time: number, tau: number) =>
    out.push({ type: "level", layer: "bed", value: bedLevel(), time, tau });

  /** A new piece, starting at once on its own downbeat. */
  const land = (next: Piece, now: number, fade: number, drop = false) => {
    out.push({ type: "release", time: now, fade });
    piece = next;
    pending = null;
    hush = "none";
    bar = 0;
    step = 0;
    nextAt = now + LAND_S;
    mood = setting.mood;
    stepS = stepSeconds(tempoOf(piece, mood));
    isDrop = drop;
    isFresh = true;
    underUntil = -Infinity;
    if (piece !== "battle" && isDark) {
      isDark = false;
      out.push({ type: "dark", isDark: false, time: now });
    }
    level(now, 0.05);
  };

  /** Where the grid of sixteenths puts the next `every`th step after `t`. */
  /**
   * Where the grid of sixteenths puts the next `every`th step after `t`,
   * and the bar it falls in (a cue is tuned to that bar's chord).
   */
  const nextOnGrid = (t: number, every: number) => {
    const barStart = nextAt - step * stepS;
    const n = Math.max(0, Math.ceil((t - barStart) / stepS / every) * every);
    return { time: barStart + n * stepS, bar: bar + Math.floor(n / STEPS) };
  };

  const beginBar = () => {
    const was = mood;
    mood = setting.mood;
    let tau = 0;
    if (pending) {
      const next = pending;
      out.push({ type: "release", time: nextAt, fade: 0.35 });
      isDrop = next === "battle";
      piece = next;
      pending = null;
      bar = 0;
      tau = 1.2;
    } else if (
      (piece === "victory" || piece === "defeat") &&
      bar >= RESULT_BARS
    ) {
      // The result has had its say: the hangar comes back in, gently.
      piece = "menu";
      bar = 0;
      tau = 2.5;
    } else if (piece === "battle" && mood !== was) {
      // A new mood lands on the bar line, and swells in: never a jump.
      isDrop = isDrop || HEAT[mood] > HEAT[was];
      tau = 1.6;
    }
    if (piece !== "battle" && isDark) {
      isDark = false;
      out.push({ type: "dark", isDark: false, time: nextAt });
    }
    if (tau && nextAt < underUntil) {
      // Under a cue's phrase: stay under it, and come back to the new level.
      out.push({
        type: "level",
        layer: "bed",
        value: bedLevel() * UNDER_CUE,
        time: nextAt,
        tau: 0.3,
      });
      level(underUntil, 0.8);
    } else if (tau) level(nextAt, tau);
    // The tempo leans toward the mood's over two bars.
    stepS += (stepSeconds(tempoOf(piece, mood)) - stepS) / 2;
    notes = pieceBar(piece, bar, mood, context());
    isDrop = false;
  };

  const isAllowed = (note: ScoreNote) => {
    if (hush === "silent") return false;
    if (hush === "held" && !HELD_VOICES.has(note.instrument)) return false;
    return !(isDark && note.instrument === "hat");
  };

  const phrase = (notes: ScoreNote[], time: number) => {
    for (const note of notes)
      out.push({
        type: "note",
        note,
        layer: "cue",
        time: time + note.at * stepS,
        step: stepS,
      });
  };

  /** The loop steps back for a phrase, and comes forward after it. */
  const underPhrase = (time: number, bars: number) => {
    const until = time + bars * STEPS * stepS;
    out.push({
      type: "level",
      layer: "bed",
      value: bedLevel() * UNDER_CUE,
      time,
      tau: 0.08,
    });
    underUntil = Math.max(underUntil, until);
    level(until, 0.8);
  };

  return {
    set(next, now) {
      setting = next;
      const wanted = pieceFor(next);
      if (piece === "battle" && next.outcome && !next.isArrival) {
        // Decided: the fight holds its breath until its end screen.
        if (hush === "none") {
          hush = "held";
          hushedAt = now;
          level(now, 0.4);
        }
        return;
      }
      if (piece === "victory" || piece === "defeat") {
        // A result plays out, unless a new fight starts.
        if (wanted === "arrival") land("arrival", now, 0.4);
        else if (wanted === "battle") land("battle", now, 0.4, true);
        return;
      }
      if (wanted === piece) {
        pending = null;
        if (hush !== "none") {
          // Back in a fight that was decided (a retried turn).
          hush = "none";
          level(now, 0.3);
        }
        return;
      }
      if (wanted === "arrival") land("arrival", now, 0.4);
      else if (piece === "arrival" && wanted === "battle")
        // Fight: the battle's first downbeat is the tap.
        land("battle", now, 0.12, true);
      else if (wanted === "battle")
        // A fight with no arrival (training, a reload) starts at once too.
        land("battle", now, 0.4, true);
      else if (hush !== "none") land(wanted, now, 0.6);
      else pending = wanted;
    },

    cue(cue, now) {
      switch (cue.kind) {
        case "finish":
          if (piece !== "battle") return;
          if (hush === "none") hushedAt = now;
          hush = "silent";
          out.push({ type: "release", time: now, fade: 0.04 });
          out.push({
            type: "level",
            layer: "bed",
            value: 0.0001,
            time: now,
            tau: 0.02,
          });
          return;
        case "result":
          land(cue.isWin ? "victory" : "defeat", now, 0.1);
          return;
        case "overdrive": {
          if (piece !== "battle" || hush !== "none") return;
          const { time, bar: at } = nextOnGrid(now + CUE_MIN_S, 4);
          phrase(
            overdrivePhrase(
              cue.faction,
              setting.faction,
              chordOf("battle", at)
            ),
            time
          );
          underPhrase(time, 1);
          return;
        }
        case "wreck": {
          if (piece !== "battle" || hush !== "none") return;
          const { time, bar: at } = nextOnGrid(now + CUE_MIN_S, 2);
          // One at a time: a chain of wrecks is one roll, not a mess.
          if (time - lastWreck < stepS * 2) return;
          lastWreck = time;
          phrase(
            wreckPhrase(setting.faction, chordOf("battle", at), cue.weight),
            time
          );
          return;
        }
        case "turn":
          if (piece !== "battle" || cue.isTheirs === isDark) return;
          isDark = cue.isTheirs;
          out.push({ type: "dark", isDark, time: now });
          if (now >= underUntil) level(now, 0.4);
          return;
        case "promotion": {
          const { time } = nextOnGrid(now + CUE_MIN_S, 4);
          phrase(
            fanfarePhrase(setting.own ?? setting.faction, cue.isCrown),
            time
          );
          underPhrase(time, cue.isCrown ? 2.5 : 1.5);
          return;
        }
      }
    },

    play(now, until) {
      // Late (the page was busy): carry on from here.
      if (nextAt < now) nextAt = now + 0.05;
      if (hush === "silent" && now - hushedAt > SILENCE_S) {
        // Nobody has moved on: a quiet chord, so it is not dead air.
        hush = "held";
        level(now, 1.5);
      }
      while (nextAt < until) {
        if (step === 0 && isFresh) {
          beginBar();
          isFresh = false;
        }
        for (const note of notes)
          if (Math.floor(note.at) === step && isAllowed(note))
            out.push({
              type: "note",
              note,
              layer: "bed",
              time: nextAt + (note.at - step + lateness(step)) * stepS,
              step: stepS,
            });
        nextAt += stepS;
        step += 1;
        if (step === STEPS) {
          step = 0;
          bar += 1;
          isFresh = true;
        }
      }
      const done = out;
      out = [];
      return done;
    },

    restart(now) {
      // Whose turn it is and a decided battle's hush carry on: they are
      // still true.
      out.push({ type: "release", time: now, fade: 0.3 });
      if (piece === "victory" || piece === "defeat") {
        piece = "menu";
        bar = 0;
      } else if (piece === "arrival") {
        bar = bar < ARRIVAL_INTRO ? 0 : ARRIVAL_INTRO;
      } else bar -= bar % 4;
      step = 0;
      isFresh = true;
      nextAt = now + 0.1;
      stepS = stepSeconds(tempoOf(piece, setting.mood));
      out.push({
        type: "level",
        layer: "bed",
        value: 0.0001,
        time: now,
        tau: 0.01,
      });
      level(now + 0.1, 1.2);
      out.push({
        type: "level",
        layer: "cue",
        value: CUE_LEVEL,
        time: now,
        tau: 0.01,
      });
    },

    state: () => ({ piece, bar, step, hush }),
  };
}
