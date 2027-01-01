import type { VoiceEngine } from "@/components/game-audio/primitives";
import { isKept, keyOfSound, panned, sound } from "./ensemble";
import type { Drum, Voice } from "./instruments";
import {
  barNotes,
  barsOf,
  type Force,
  type Note,
  type Part,
  PART_AT,
  PARTS,
  rollFrom,
  secondsOfBar,
} from "./score";
import { type PieceId, PIECES } from "./tunes";

/**
 * The band and its mixing desk. It always plays the same piece; the river
 * decides how many of them join in. A flood is rolled into and starts on a bar
 * line; when it is over the drums stop at once, and for a while there is only
 * the tune.
 */
const AHEAD_S = 0.4;
const LAND_S = 0.06;
/** It begins once this many of its samples have been worked out. */
export const FIRST_TONES = 12;
/** A flood that comes and goes isn't rolled into every time. */
const ROLL_AGAIN_S = 9;
/** Whole band beside the river and the voice. */
const TRIM = 0.2;
const UNDER_VOICE = 0.42;
const UNDER_STING = 0.45;
/** Hardly there while a tank is let go: that is the river's moment. */
const UNDER_SURGE = 0.16;

interface Place {
  level: number;
  pan: number;
  hall: number;
  /** Nothing under this: a tablet can't play it, and it eats the room. */
  low: number;
}
const DESK: Record<Part, Place> = {
  pad: { level: 0.5, pan: 0, hall: 0.35, low: 160 },
  lead: { level: 0.8, pan: 0.06, hall: 0.3, low: 170 },
  arp: { level: 0.4, pan: -0.28, hall: 0.4, low: 200 },
  bass: { level: 0.7, pan: 0, hall: 0.05, low: 55 },
  perc: { level: 0.75, pan: 0.24, hall: 0.18, low: 150 },
  drums: { level: 0.85, pan: 0, hall: 0.2, low: 60 },
  drive: { level: 0.42, pan: 0.22, hall: 0.28, low: 180 },
  horn: { level: 0.5, pan: -0.14, hall: 0.4, low: 140 },
};
/** Everybody but the drummer keeps still while a flood dies down. */
const QUIET: ReadonlySet<Part> = new Set(["pad", "lead"]);

interface Due {
  note: Note;
  time: number;
  seconds: number;
  /** Heard whatever the river does. */
  isRoll?: boolean;
}

/** What the band steps back for. */
export type Dip = "voice" | "sting" | "surge";

export interface Band {
  /** Null: stop. */
  play: (piece: PieceId | null, force: Force, rush: number) => void;
  tick: (now: number) => void;
  /** What it needs first, and what it needs after that. */
  wants: (piece: PieceId) => (readonly [Voice | Drum, number])[];
  dip: (why: Dip, isIt: boolean) => void;
  fade: (level: number, tau: number) => void;
  close: () => void;
}

/** Every bar a piece has, once: which samples it is made of, first ones first. */
function soundsOf(piece: PieceId): (readonly [Voice | Drum, number])[] {
  const seen = new Map<string, readonly [Voice | Drum, number]>();
  for (let bar = 0; bar < barsOf(piece); bar += 1)
    for (const { voice, midi } of barNotes(piece, bar)) {
      const key = keyOfSound(voice, midi);
      if (!seen.has(key)) seen.set(key, [voice, midi]);
    }
  return [...seen.values()];
}
const wanted = new Map<PieceId, (readonly [Voice | Drum, number])[]>();

export function createBand(engine: VoiceEngine, hall: AudioNode): Band {
  const { ctx } = engine;
  const made: AudioNode[] = [];
  const gain = (value: number) => {
    const node = ctx.createGain();
    node.gain.value = value;
    made.push(node);
    return node;
  };

  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -18;
  glue.ratio.value = 2.2;
  glue.attack.value = 0.012;
  glue.release.value = 0.22;
  made.push(glue);
  const trim = gain(TRIM);
  const fader = gain(0);
  const underVoice = gain(1);
  const underSting = gain(1);
  const underSurge = gain(1);
  glue.connect(trim).connect(fader).connect(underVoice).connect(underSting);
  underSting.connect(underSurge).connect(engine.bus);
  const toHall = gain(TRIM);
  const hallFader = gain(0);
  toHall.connect(hallFader).connect(hall);

  const inputs = {} as Record<Part, GainNode>;
  for (const part of PARTS) {
    const { level, pan, hall: wet, low } = DESK[part];
    const input = gain(1);
    const thin = ctx.createBiquadFilter();
    thin.type = "highpass";
    thin.frequency.value = low;
    thin.Q.value = 0.6;
    const out = gain(level);
    made.push(thin);
    input.connect(thin).connect(out);
    if (pan) {
      const place = panned(ctx, pan);
      made.push(place);
      out.connect(place).connect(glue);
    } else out.connect(glue);
    out.connect(gain(wet)).connect(toHall);
    inputs[part] = input;
  }

  /** The faders the river moves; new ones when the piece changes. */
  type Take = Record<Part, GainNode>;
  const open = (): Take => {
    const take = {} as Take;
    for (const part of PARTS) {
      const node = ctx.createGain();
      node.gain.value = 0;
      node.connect(inputs[part]);
      take[part] = node;
    }
    return take;
  };
  let take = open();

  const barOf: Partial<Record<PieceId, number>> = {};
  let piece: PieceId | null = null;
  let isWaiting = false;
  let force: Force = 0;
  let isFlooding = false;
  let floodAt = 0;
  let rolledAt = -Infinity;
  let quietUntil = 0;
  let barAt = 0;
  let queue: Due[] = [];

  const lay = (notes: readonly Note[], at: number, isRoll = false) => {
    if (!piece) return;
    const { pace, swing } = PIECES[piece];
    const eighth = 60 / pace;
    for (const note of notes) {
      const late = swing && note.at % 2 === 1 ? swing : 0;
      queue.push({
        note,
        time: at + (note.at + late) * eighth,
        seconds: note.long * eighth,
        isRoll,
      });
    }
    queue.sort((a, b) => a.time - b.time);
  };

  let told = "";
  const levels = (now: number, rush: number, tau: number) => {
    const same = `${force} ${rush.toFixed(1)}`;
    if (same === told) return;
    told = same;
    for (const part of PARTS) {
      const more = part === "arp" ? 0.75 + 0.4 * rush : 1;
      take[part].gain.setTargetAtTime(PART_AT[part][force] * more, now, tau);
    }
  };

  const cut = (fade: number) => {
    const old = take;
    const now = ctx.currentTime;
    take = open();
    told = "";
    queue = [];
    for (const part of PARTS) old[part].gain.setTargetAtTime(0, now, fade / 4);
    setTimeout(
      () => PARTS.forEach((part) => old[part].disconnect()),
      (fade + 1) * 1000
    );
  };

  const isHeard = (due: Due): boolean => {
    const { part } = due.note;
    if (due.isRoll) return true;
    if (due.time < quietUntil && !QUIET.has(part)) return false;
    if (PART_AT[part][force] === 0) return false;
    // The flood's own players come in on the bar line.
    return PART_AT[part][1] > 0 || (isFlooding && due.time >= floodAt - 0.01);
  };

  return {
    play(next, how, rush) {
      const now = ctx.currentTime;
      if (next !== piece) {
        cut(piece ? 0.9 : 0.05);
        piece = next;
        isWaiting = next !== null;
        isFlooding = false;
        quietUntil = 0;
        force = how === 2 ? 1 : how;
        if (!next) return;
      }
      if (!piece) return;
      if (how !== force || (how === 2) !== isFlooding) {
        const wasFlood = isFlooding;
        force = how;
        isFlooding = how === 2;
        if (isWaiting) floodAt = 0;
        else if (isFlooding) {
          quietUntil = 0;
          floodAt = barAt;
          const { bar, pace } = PIECES[piece];
          const eighth = 60 / pace;
          const start = barAt - bar * eighth;
          const from = Math.max(0, (now + 0.05 - start) / eighth);
          if (now - rolledAt > ROLL_AGAIN_S && bar - from > 1.5) {
            rolledAt = now;
            lay(rollFrom(bar, from), start, true);
          }
        } else if (wasFlood) {
          queue = queue.filter((due) => !due.isRoll);
          quietUntil = barAt + secondsOfBar(piece);
        }
      }
      levels(now, rush, isFlooding ? 0.06 : 0.3);
    },
    tick(now) {
      if (!piece) return;
      if (isWaiting) {
        // The first bars' samples are worked out before it begins.
        const first = this.wants(piece).slice(0, FIRST_TONES);
        if (!first.every(([voice, midi]) => isKept(keyOfSound(voice, midi))))
          return;
        isWaiting = false;
        barAt = now + LAND_S;
      }
      // Late (a long hitch): pick up from here, never in a rush.
      if (barAt < now - 0.1 && !queue.length) barAt = now + LAND_S;
      while (barAt < now + AHEAD_S) {
        const bar = barOf[piece] ?? 0;
        lay(barNotes(piece, bar), barAt);
        barOf[piece] = bar + 1;
        barAt += secondsOfBar(piece);
      }
      let due = 0;
      while (due < queue.length && queue[due].time < now + AHEAD_S) due += 1;
      for (const one of queue.splice(0, due)) {
        if (one.time < now - 0.12 || !isHeard(one)) continue;
        sound(
          ctx,
          take[one.note.part],
          one.note,
          Math.max(now, one.time),
          one.seconds
        );
      }
    },
    wants(id) {
      let list = wanted.get(id);
      if (!list) {
        list = soundsOf(id);
        wanted.set(id, list);
      }
      return list;
    },
    dip(why, isIt) {
      const [node, low, back] = {
        voice: [underVoice, UNDER_VOICE, 0.45] as const,
        sting: [underSting, UNDER_STING, 0.45] as const,
        surge: [underSurge, UNDER_SURGE, 1.3] as const,
      }[why];
      node.gain.setTargetAtTime(
        isIt ? low : 1,
        ctx.currentTime,
        isIt ? 0.07 : back
      );
    },
    fade(level, tau) {
      for (const node of [fader, hallFader])
        node.gain.setTargetAtTime(level, ctx.currentTime, tau);
    },
    close() {
      for (const node of made) node.disconnect();
      for (const part of PARTS) take[part].disconnect();
    },
  };
}
