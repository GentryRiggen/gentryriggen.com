import {
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import { BATTLE_VOICES } from "./battleVoices";
import type { CommanderSound, SoundName, SoundOptions } from "./sound";

type Voice = (engine: VoiceEngine, t: number) => void;

/** One short synth voice per cue; all well under 0.25 gain. */
const COMMANDER_VOICES: Record<CommanderSound, Voice> = {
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
      gain: 0.045,
    });
    tone(engine, {
      type: "square",
      start: t + 0.06,
      duration: 0.06,
      freq: 990,
      gain: 0.04,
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
  /** Their radio dies in the middle of a word (0.62.1). */
  dropout(engine, t) {
    noise(engine, {
      buffer: engine.white,
      start: t,
      duration: 0.34,
      filter: "bandpass",
      freq: 2600,
      q: 1.2,
      gain: 0.11,
    });
    tone(engine, {
      type: "square",
      start: t + 0.05,
      duration: 0.16,
      freq: 1450,
      freqEnd: 180,
      gain: 0.035,
    });
    noise(engine, {
      buffer: engine.white,
      start: t + 0.4,
      duration: 0.05,
      filter: "bandpass",
      freq: 3200,
      q: 2,
      gain: 0.05,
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
    // A phone's speaker has nothing below about 200 Hz: this is the part
    // of the blast it can play.
    noise(engine, {
      buffer: engine.white,
      start: t,
      duration: 0.7,
      filter: "bandpass",
      freq: 900,
      freqEnd: 260,
      q: 0.8,
      gain: 0.24,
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
  /**
   * A Walker wakes (0.51.0), timed to matchup/wakePoses.ts: the hatch
   * shuts, the reactor winds up and steam goes, and the eyes come on.
   */
  powerUp(engine, t) {
    tone(engine, {
      type: "triangle",
      start: t,
      duration: 0.16,
      freq: 300,
      freqEnd: 110,
      gain: 0.14,
    });
    noise(engine, {
      buffer: engine.white,
      start: t,
      duration: 0.06,
      filter: "bandpass",
      freq: 1800,
      q: 1,
      gain: 0.1,
    });
    for (const [freq, detune] of [
      [70, -6],
      [140, 7],
    ] as const)
      tone(engine, {
        type: "sawtooth",
        start: t + 0.12,
        duration: 1.25,
        freq,
        freqEnd: freq * 3.2,
        detune,
        gain: 0.055,
        attack: 0.5,
        filter: { type: "lowpass", freq: 300, freqEnd: 2400, q: 4 },
      });
    noise(engine, {
      buffer: engine.white,
      start: t + 0.35,
      duration: 0.8,
      filter: "highpass",
      freq: 3200,
      freqEnd: 5200,
      gain: 0.03,
      attack: 0.1,
    });
    // Eyes: on, off, on.
    for (const [at, gain] of [
      [1.2, 0.03],
      [1.32, 0.05],
    ] as const)
      tone(engine, {
        type: "square",
        start: t + at,
        duration: at > 1.3 ? 0.22 : 0.05,
        freq: 740,
        freqEnd: 1110,
        gain,
        filter: { type: "lowpass", freq: 3000, q: 1 },
      });
  },
  /** It makes its move, and the ground feels it. */
  stomp(engine, t) {
    tone(engine, {
      type: "sine",
      start: t,
      duration: 0.4,
      freq: 130,
      freqEnd: 42,
      gain: 0.22,
      attack: 0.004,
    });
    noise(engine, {
      buffer: engine.white,
      start: t,
      duration: 0.26,
      filter: "bandpass",
      freq: 620,
      freqEnd: 240,
      q: 0.8,
      gain: 0.2,
    });
    noise(engine, {
      buffer: engine.brown,
      start: t + 0.03,
      duration: 0.6,
      filter: "lowpass",
      freq: 1200,
      freqEnd: 200,
      gain: 0.12,
    });
  },
};

export function playVoice(
  name: SoundName,
  engine: VoiceEngine,
  options: SoundOptions = {}
): void {
  const t = engine.ctx.currentTime + 0.01;
  if (name in COMMANDER_VOICES) {
    COMMANDER_VOICES[name as CommanderSound](engine, t);
    return;
  }
  BATTLE_VOICES[name as keyof typeof BATTLE_VOICES](engine, t, {
    weight: options.weight ?? 1,
    step: options.step ?? 1,
  });
}
