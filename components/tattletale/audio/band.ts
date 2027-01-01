import {
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import { bell, pluck } from "./noises";

/**
 * A small sly band in the next room: a plucked bass, brushes, a clarinet and
 * a celesta. It knows one tune and says less of it the closer she is.
 */

export type Mood =
  | "off"
  | "title"
  | "count"
  | "hunt"
  | "near"
  | "chase"
  | "tell"
  | "won"
  | "lost";

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

/** Eight bars of four, in D minor: what the bass walks. */
const BASS: readonly (readonly number[])[] = [
  [38, 45, 41, 45],
  [38, 41, 43, 44],
  [43, 46, 50, 46],
  [45, 49, 52, 49],
  [38, 45, 41, 38],
  [46, 50, 53, 50],
  [43, 46, 45, 49],
  [38, 45, 38, 37],
];
/** [eighth, note, eighths long], over sixteen bars: asked twice, answered twice. */
const TUNE: readonly (readonly [number, number, number])[] = [
  [1, 69, 1],
  [2, 74, 1],
  [3, 77, 2],
  [6, 76, 1],
  [7, 74, 1],
  [8, 73, 2],
  [11, 74, 3],
  [17, 70, 1],
  [18, 74, 1],
  [19, 79, 2],
  [22, 77, 1],
  [23, 74, 1],
  [24, 76, 3],
  [28, 73, 2],
  [33, 69, 1],
  [34, 74, 1],
  [35, 77, 2],
  [38, 81, 2],
  [40, 80, 1],
  [41, 77, 1],
  [42, 74, 3],
  [48, 74, 1],
  [49, 70, 1],
  [50, 67, 2],
  [52, 69, 1],
  [53, 73, 1],
  [54, 76, 2],
  [56, 74, 4],
];
const BAR = 8;
const LONG = BASS.length * BAR;

interface Way {
  bpm: number;
  level: number;
  bass: "walk" | "two" | "one" | "eights" | null;
  brush: number;
  tune: "clarinet" | "celesta" | null;
}
const WAYS: Record<Mood, Way> = {
  off: { bpm: 100, level: 0, bass: null, brush: 0, tune: null },
  title: { bpm: 106, level: 1, bass: "walk", brush: 1, tune: "clarinet" },
  count: { bpm: 112, level: 0.85, bass: "two", brush: 1, tune: null },
  hunt: { bpm: 100, level: 0.6, bass: "one", brush: 0.4, tune: null },
  near: { bpm: 100, level: 0.14, bass: "one", brush: 0, tune: null },
  chase: { bpm: 176, level: 1.05, bass: "eights", brush: 1.3, tune: null },
  tell: { bpm: 92, level: 0.55, bass: null, brush: 0, tune: "celesta" },
  won: { bpm: 112, level: 0.9, bass: "walk", brush: 1, tune: "clarinet" },
  lost: { bpm: 92, level: 0.6, bass: "two", brush: 0.5, tune: "celesta" },
};

const AHEAD = 0.28;
const SWING = 0.62;

export class Band {
  private mood: Mood = "off";
  private step = 0;
  private at = 0;
  private readonly out: GainNode;
  private readonly tone: BiquadFilterNode;
  private readonly e: VoiceEngine;

  constructor(engine: VoiceEngine, to: AudioNode) {
    const { ctx } = engine;
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.tone = ctx.createBiquadFilter();
    this.tone.type = "lowpass";
    this.tone.frequency.value = 5200;
    this.out.connect(this.tone).connect(to);
    this.e = { ...engine, bus: this.out };
  }

  play(mood: Mood): void {
    if (mood === this.mood) return;
    const was = this.mood;
    this.mood = mood;
    const { ctx } = this.e;
    const isNew =
      was === "off" ||
      mood === "title" ||
      mood === "tell" ||
      mood === "won" ||
      mood === "lost" ||
      mood === "count";
    if (isNew) {
      this.step = 0;
      this.at = Math.max(this.at, ctx.currentTime + 0.12);
    }
    const quick = mood === "near" || mood === "chase" || mood === "off";
    this.out.gain.setTargetAtTime(
      WAYS[mood].level,
      ctx.currentTime,
      quick ? 0.22 : 0.6
    );
    this.tone.frequency.setTargetAtTime(
      mood === "tell" ? 2400 : 5200,
      ctx.currentTime,
      0.2
    );
  }

  /** Every 60 ms or so: what comes next, a little ahead of the clock. */
  tick(): void {
    const { ctx } = this.e;
    if (this.mood === "off") return;
    if (this.at < ctx.currentTime - 0.4) this.at = ctx.currentTime + 0.05;
    while (this.at < ctx.currentTime + AHEAD) {
      this.beat(this.step, this.at);
      const beat = 60 / WAYS[this.mood].bpm;
      this.at += this.step % 2 === 0 ? beat * SWING : beat * (1 - SWING);
      this.step += 1;
    }
  }

  private beat(step: number, t: number): void {
    const { e } = this;
    const way = WAYS[this.mood];
    const i = step % LONG;
    const bar = BASS[Math.floor(i / BAR)];
    const in8 = i % BAR;
    const beat = in8 / 2;
    const isOn = in8 % 2 === 0;
    const late = Math.random() * 0.008;
    const plays =
      way.bass === "walk"
        ? isOn
        : way.bass === "two"
          ? in8 === 0 || in8 === 4
          : way.bass === "one"
            ? in8 === 0 || (in8 === 5 && i % 16 > 8)
            : way.bass === "eights";
    if (plays) {
      const n =
        bar[Math.floor(beat)] + (way.bass === "eights" && !isOn ? 12 : 0);
      pluck(e, t + late, midi(n + 12), 0.26, 0.55);
      tone(e, {
        type: "sine",
        start: t + late,
        duration: 0.32,
        freq: midi(n),
        gain: 0.3,
        attack: 0.006,
      });
    }
    if (way.brush > 0) {
      const isBack = in8 === 2 || in8 === 6;
      if (isOn || in8 === 3 || in8 === 7)
        noise(e, {
          buffer: e.white,
          start: t,
          duration: isBack ? 0.16 : 0.05,
          filter: "bandpass",
          freq: isBack ? 3400 : 6500,
          q: 0.7,
          gain: (isBack ? 0.05 : 0.026) * way.brush,
          attack: isBack ? 0.03 : 0.004,
        });
    }
    if (!way.tune) return;
    for (const [at, note, long] of TUNE) {
      if (at !== i) continue;
      const s = (60 / way.bpm) * (long / 2);
      if (way.tune === "celesta") bell(e, t, midi(note + 12), 0.075, 1.2);
      else this.clarinet(t + late, midi(note), s * 0.92);
    }
  }

  private clarinet(t: number, freq: number, long: number): void {
    const { e } = this;
    tone(e, {
      type: "square",
      start: t,
      duration: long + 0.06,
      freq: freq * 0.985,
      freqEnd: freq,
      gain: 0.075,
      attack: 0.035,
      filter: {
        type: "lowpass",
        freq: freq * 3.2,
        freqEnd: freq * 2.2,
        q: 1.2,
      },
    });
    tone(e, {
      type: "sine",
      start: t,
      duration: long + 0.06,
      freq,
      gain: 0.07,
      attack: 0.04,
    });
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 0.05,
      filter: "bandpass",
      freq: freq * 3,
      gain: 0.008,
    });
  }
}
