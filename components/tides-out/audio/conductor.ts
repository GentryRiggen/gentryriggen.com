import type { SeaId } from "@/lib/tides-out/ids";
import {
  barNotes,
  landing,
  type Note,
  pickup,
  type Song,
  swingOf,
  type Tag,
  tagBars,
  tagTempo,
  tempoOf,
} from "./score";
import type { Mood } from "./types";

/**
 * Decides when each note sounds and how one mood becomes the next. Pure: it
 * is told the time, so tests and the sample renders drive it without a
 * speaker. A mood waits for the bar line, with a roll into the bigger ones;
 * the drain's end and a tag land at once and cut what was ringing.
 */

export type Cue =
  | { type: "note"; note: Note; time: number; seconds: number }
  /** A new take: everything before it is let go over `fade` seconds. */
  | { type: "cut"; time: number; fade: number };

/** A landing comes this soon after what it answers. */
export const LAND_S = 0.03;

const barSeconds = (bpm: number) => 240 / bpm;

/** Moods the drummer rolls into. */
const BIG: readonly Mood[] = ["job", "hurry", "drain"];

interface Playing {
  sea: SeaId;
  song: Song;
}

export interface Conductor {
  music: (mood: Mood, sea: SeaId, now: number) => void;
  tag: (kind: Tag, sea: SeaId, now: number) => void;
  /** Everything due before `until`, in order. */
  take: (now: number, until: number) => Cue[];
  /** What is playing: null at rest. */
  state: () => { sea: SeaId; song: Song | Tag; bar: number } | null;
}

export function createConductor(): Conductor {
  /** The last wish, and whether a tag has ended it. */
  let wish: { mood: Mood; sea: SeaId } | null = null;
  let now_: Playing | null = null;
  let next: Playing | null = null;
  let isStopping = false;
  let bar = 0;
  /** When the next bar starts. */
  let barAt = 0;
  let barLength = 1;
  /** Bars of a tag still to come. */
  let tag: { kind: Tag; sea: SeaId; bars: Note[][]; at: number } | null = null;
  let isLanding = false;
  let queue: Cue[] = [];

  function lay(notes: readonly Note[], at: number, bpm: number, swing: number) {
    const step = 60 / bpm / 4;
    for (const note of notes) {
      const late =
        swing && Number.isInteger(note.step) && note.step % 2 === 1 ? swing : 0;
      queue.push({
        type: "note",
        note,
        time: at + (note.step + late) * step,
        seconds: note.length * step,
      });
    }
    queue.sort((a, b) => a.time - b.time);
  }

  function land(at: number, fade: number) {
    queue = [{ type: "cut", time: at, fade }];
    barAt = at;
    bar = 0;
  }

  function layBar() {
    if (tag) {
      const notes = tag.bars[tag.at];
      if (!notes) {
        tag = null;
        return;
      }
      const bpm = tagTempo(tag.sea, tag.kind);
      lay(notes, barAt, bpm, 0);
      tag.at += 1;
      barLength = barSeconds(bpm);
      barAt += barLength;
      return;
    }
    if (isStopping) {
      now_ = null;
      isStopping = false;
      return;
    }
    if (next) {
      const isSameSong =
        now_?.sea === next.sea &&
        [now_.song, next.song].every((s) => s === "job" || s === "hurry");
      if (!isSameSong) bar = 0;
      now_ = next;
      next = null;
    }
    if (!now_) return;
    const bpm = tempoOf(now_.sea, now_.song);
    const notes = barNotes(now_.sea, now_.song, bar);
    if (isLanding) notes.push(...landing(now_.sea));
    isLanding = false;
    lay(notes, barAt, bpm, swingOf(now_.song));
    barLength = barSeconds(bpm);
    barAt += barLength;
    bar += 1;
  }

  return {
    music(mood, sea, now) {
      if (wish?.mood === mood && wish.sea === sea) return;
      wish = { mood, sea };
      if (mood === "off") {
        next = null;
        if (now_) isStopping = true;
        return;
      }
      const wanted: Playing = { sea, song: mood };
      isStopping = false;
      if (tag || !now_ || now_.song === "drain") {
        isLanding = now_?.song === "drain" && !tag;
        tag = null;
        now_ = null;
        next = wanted;
        land(now + LAND_S, 0.05);
        return;
      }
      next = wanted;
      // Time for a roll? It takes the last beat of the bar.
      const beat = barLength / 4;
      const from = barAt - beat;
      if (BIG.includes(mood) && from > now + LAND_S) {
        queue = queue.filter(
          (cue) =>
            cue.type !== "note" ||
            cue.time < from - 0.01 ||
            cue.note.part !== "drums"
        );
        lay(pickup(), barAt - barLength, 240 / barLength, 0);
      }
    },
    tag(kind, sea, now) {
      wish = null;
      now_ = null;
      next = null;
      isStopping = false;
      isLanding = false;
      tag = { kind, sea, bars: tagBars(sea, kind), at: 0 };
      land(now + LAND_S, 0.06);
    },
    take(now, until) {
      // Late (a long hitch): pick up from here, never in a rush.
      if ((now_ || next || tag) && barAt < now - 0.1 && !queue.length)
        barAt = now + LAND_S;
      while ((now_ || next || tag) && barAt < until) layBar();
      let due = 0;
      while (due < queue.length && queue[due].time < until) due += 1;
      return queue
        .splice(0, due)
        .filter((cue) => cue.type === "cut" || cue.time >= now - 0.12);
    },
    state() {
      if (tag) return { sea: tag.sea, song: tag.kind, bar: tag.at };
      return now_ && { ...now_, bar };
    },
  };
}
