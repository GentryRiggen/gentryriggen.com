import {
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import type { SoundName } from "./sound";

type Voice = (engine: VoiceEngine, t: number) => void;

/** One short synth voice per cue; all well under 0.25 gain. */
const VOICES: Record<SoundName, Voice> = {
  /** A commander arrives: a low brass stab and a rising whine. */
  sting(engine, t) {
    for (const [freq, detune] of [
      [110, -8],
      [165, 6],
    ] as const) {
      tone(engine, {
        type: "sawtooth",
        start: t,
        duration: 0.55,
        freq,
        detune,
        gain: 0.09,
        attack: 0.02,
        filter: { type: "lowpass", freq: 1800, freqEnd: 400, q: 2 },
      });
    }
    tone(engine, {
      type: "square",
      start: t + 0.05,
      duration: 0.35,
      freq: 440,
      freqEnd: 880,
      gain: 0.03,
    });
  },
  /** The Warlord: a klaxon, twice, over a deep drone. */
  warlord(engine, t) {
    for (const at of [0, 0.32]) {
      tone(engine, {
        type: "square",
        start: t + at,
        duration: 0.26,
        freq: 620,
        freqEnd: 420,
        gain: 0.05,
        filter: { type: "lowpass", freq: 2200, q: 1 },
      });
    }
    tone(engine, {
      type: "sawtooth",
      start: t,
      duration: 1.1,
      freq: 55,
      gain: 0.12,
      attack: 0.05,
      filter: { type: "lowpass", freq: 600, freqEnd: 200, q: 3 },
    });
  },
  /** A radio chirp as a line comes in. */
  blip(engine, t) {
    tone(engine, {
      type: "square",
      start: t,
      duration: 0.05,
      freq: 1320,
      gain: 0.025,
    });
    tone(engine, {
      type: "square",
      start: t + 0.06,
      duration: 0.06,
      freq: 990,
      gain: 0.02,
    });
    noise(engine, {
      buffer: engine.white,
      start: t,
      duration: 0.12,
      filter: "bandpass",
      freq: 2400,
      q: 2,
      gain: 0.02,
    });
  },
  /** Their Walker goes up: a deep thump and a long crackle of debris. */
  boom(engine, t) {
    tone(engine, {
      type: "sine",
      start: t,
      duration: 0.7,
      freq: 120,
      freqEnd: 32,
      gain: 0.24,
      attack: 0.005,
    });
    noise(engine, {
      buffer: engine.brown,
      start: t,
      duration: 1.4,
      filter: "lowpass",
      freq: 1600,
      freqEnd: 120,
      gain: 0.22,
    });
    noise(engine, {
      buffer: engine.white,
      start: t + 0.1,
      duration: 0.9,
      filter: "highpass",
      freq: 2500,
      gain: 0.05,
      chop: 0.04,
    });
  },
  /** The DEFEATED stamp lands. */
  stamp(engine, t) {
    tone(engine, {
      type: "triangle",
      start: t,
      duration: 0.18,
      freq: 160,
      freqEnd: 60,
      gain: 0.2,
    });
    noise(engine, {
      buffer: engine.white,
      start: t,
      duration: 0.08,
      filter: "lowpass",
      freq: 3000,
      gain: 0.08,
    });
  },
};

export function playVoice(name: SoundName, engine: VoiceEngine): void {
  VOICES[name](engine, engine.ctx.currentTime + 0.01);
}
