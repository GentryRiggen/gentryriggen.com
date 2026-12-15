import {
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import type { BattleSound } from "./sound";

interface VoiceShape {
  /** 1 to 3: how hard it lands. */
  weight: number;
  /** A chain's length, from 1. */
  step: number;
}

type Voice = (engine: VoiceEngine, t: number, shape: VoiceShape) => void;

/** The chain's scale: a minor pentatonic, so any two steps sound right. */
const SCALE = [0, 3, 5, 7, 10, 12, 15, 17];
const semitone = (base: number, n: number) => base * Math.pow(2, n / 12);

/** A struck metal plate: two clashing partials that die fast. */
function clang(
  engine: VoiceEngine,
  t: number,
  freq: number,
  gain: number,
  duration: number
): void {
  for (const [ratio, level] of [
    [1, 1],
    [1.51, 0.7],
    [2.76, 0.4],
  ] as const) {
    tone(engine, {
      type: "triangle",
      start: t,
      duration: duration / ratio,
      freq: freq * ratio,
      gain: gain * level,
      attack: 0.002,
    });
  }
}

/** A short crack of noise: the front edge of anything that hits. */
function crack(
  engine: VoiceEngine,
  t: number,
  freq: number,
  gain: number,
  duration = 0.06
): void {
  noise(engine, {
    buffer: engine.white,
    start: t,
    duration,
    filter: "bandpass",
    freq,
    freqEnd: freq * 0.5,
    q: 0.9,
    gain,
    attack: 0.001,
  });
}

/** Weight you can hear on a phone: a falling thump kept above 150 Hz. */
function thump(
  engine: VoiceEngine,
  t: number,
  freq: number,
  gain: number,
  duration: number
): void {
  tone(engine, {
    type: "triangle",
    start: t,
    duration,
    freq,
    freqEnd: Math.max(60, freq * 0.4),
    gain,
    attack: 0.002,
  });
}

/**
 * The battle's sounds (0.26.0), made for a phone's small speaker: the body
 * of each one sits between 200 Hz and 3 kHz, with bass only as a bonus for
 * headphones. All short, so a fast turn never turns to mud.
 */
export const BATTLE_VOICES: Record<BattleSound, Voice> = {
  /** A mech lands: a heavy foot, then the plates settling. */
  deploy(engine, t, { weight }) {
    thump(engine, t, 230 - weight * 25, 0.2, 0.16 + weight * 0.04);
    crack(engine, t, 1400, 0.12);
    clang(engine, t + 0.07, 520 - weight * 60, 0.035, 0.16);
  },
  /** A card turns face-up. */
  flip(engine, t) {
    noise(engine, {
      buffer: engine.white,
      start: t,
      duration: 0.11,
      filter: "bandpass",
      freq: 1500,
      freqEnd: 4200,
      q: 1.6,
      gain: 0.1,
      attack: 0.02,
    });
    tone(engine, {
      type: "triangle",
      start: t + 0.08,
      duration: 0.07,
      freq: 880,
      gain: 0.06,
    });
  },
  /** The Quiet slipping away. */
  fade(engine, t) {
    noise(engine, {
      buffer: engine.white,
      start: t,
      duration: 0.28,
      filter: "bandpass",
      freq: 3200,
      freqEnd: 700,
      q: 2.5,
      gain: 0.06,
      attack: 0.05,
    });
  },
  /** A Strider's two steps. */
  step(engine, t) {
    thump(engine, t, 260, 0.12, 0.08);
    thump(engine, t + 0.12, 220, 0.14, 0.09);
  },
  /** Brass: one cannon, deep and round. */
  fireBrass(engine, t) {
    thump(engine, t, 320, 0.26, 0.26);
    crack(engine, t, 900, 0.22, 0.12);
    noise(engine, {
      buffer: engine.brown,
      start: t,
      duration: 0.34,
      filter: "lowpass",
      freq: 1300,
      freqEnd: 240,
      gain: 0.26,
      attack: 0.002,
    });
  },
  /** The Rattlers: three rounds, as fast as they go. */
  fireRattlers(engine, t) {
    for (let i = 0; i < 3; i += 1) {
      const at = t + i * 0.045;
      crack(engine, at, 1900 - i * 150, 0.18, 0.05);
      thump(engine, at, 420, 0.12, 0.05);
    }
  },
  /** The Quiet: a breath through a suppressor. */
  fireQuiet(engine, t) {
    noise(engine, {
      buffer: engine.white,
      start: t,
      duration: 0.13,
      filter: "bandpass",
      freq: 2600,
      freqEnd: 800,
      q: 1.2,
      gain: 0.085,
      attack: 0.004,
    });
    tone(engine, {
      type: "sine",
      start: t,
      duration: 0.1,
      freq: 1250,
      freqEnd: 480,
      gain: 0.05,
    });
  },
  /** Overwatch: a rail gun charging, then letting go. */
  fireOverwatch(engine, t) {
    tone(engine, {
      type: "sawtooth",
      start: t,
      duration: 0.12,
      freq: 480,
      freqEnd: 1900,
      gain: 0.045,
      filter: { type: "lowpass", freq: 3200, q: 2 },
    });
    tone(engine, {
      type: "square",
      start: t + 0.11,
      duration: 0.2,
      freq: 1700,
      freqEnd: 260,
      gain: 0.07,
      attack: 0.002,
      filter: { type: "lowpass", freq: 3600, freqEnd: 700, q: 1.5 },
    });
    crack(engine, t + 0.11, 2600, 0.11, 0.05);
  },
  fireNeutral(engine, t) {
    crack(engine, t, 1500, 0.17, 0.06);
    thump(engine, t, 340, 0.15, 0.09);
  },
  /** The Walker's gun: two flat cracks. */
  fireGun(engine, t) {
    crack(engine, t, 2200, 0.14, 0.05);
    crack(engine, t + 0.06, 1800, 0.14, 0.06);
    thump(engine, t, 380, 0.12, 0.08);
  },
  /** A swarm crossing the board. */
  fireDrones(engine, t) {
    for (const [at, freq] of [
      [0, 520],
      [0.03, 610],
      [0.07, 560],
    ] as const) {
      tone(engine, {
        type: "sawtooth",
        start: t + at,
        duration: 0.34,
        freq,
        freqEnd: freq * 1.7,
        gain: 0.035,
        attack: 0.08,
        filter: { type: "bandpass", freq: 1200, freqEnd: 2600, q: 3 },
      });
    }
  },
  /** Armour struck. Heavier hits are lower, longer and dirtier. */
  hit(engine, t, { weight }) {
    crack(engine, t, 2300 - weight * 350, 0.16 + weight * 0.05, 0.07);
    thump(engine, t, 330 - weight * 45, 0.16 + weight * 0.05, 0.1 * weight);
    clang(engine, t, 700 - weight * 130, 0.035 + weight * 0.012, 0.22);
    if (weight >= 3) {
      noise(engine, {
        buffer: engine.brown,
        start: t,
        duration: 0.4,
        filter: "lowpass",
        freq: 1500,
        freqEnd: 200,
        gain: 0.26,
        attack: 0.002,
      });
    }
  },
  /** A shield took it: a ring, nothing broken. */
  shield(engine, t) {
    clang(engine, t, 1180, 0.07, 0.45);
  },
  /** A mech comes apart. */
  wreck(engine, t, { weight }) {
    thump(engine, t, 260, 0.24, 0.3);
    noise(engine, {
      buffer: engine.white,
      start: t,
      duration: 0.32 + weight * 0.06,
      filter: "bandpass",
      freq: 1500,
      freqEnd: 300,
      q: 0.7,
      gain: 0.28,
      attack: 0.002,
    });
    // Bits of it, landing.
    noise(engine, {
      buffer: engine.white,
      start: t + 0.12,
      duration: 0.5,
      filter: "highpass",
      freq: 2600,
      gain: 0.055,
      chop: 0.035,
    });
    clang(engine, t + 0.2, 410, 0.03, 0.2);
  },
  /** A Walker's hull: bigger, emptier, and it rings. */
  walkerHit(engine, t, { weight }) {
    thump(engine, t, 240, 0.24, 0.24 + weight * 0.06);
    crack(engine, t, 1100, 0.2, 0.1);
    clang(engine, t, 300 - weight * 25, 0.06, 0.6);
  },
  /** A sweep down a lane, and the ping that comes back. */
  scan(engine, t) {
    tone(engine, {
      type: "sine",
      start: t,
      duration: 0.26,
      freq: 700,
      freqEnd: 1500,
      gain: 0.06,
      attack: 0.03,
    });
    tone(engine, {
      type: "sine",
      start: t + 0.22,
      duration: 0.3,
      freq: 1760,
      gain: 0.08,
      attack: 0.004,
    });
  },
  /** Power going out of something. */
  emp(engine, t) {
    tone(engine, {
      type: "sawtooth",
      start: t,
      duration: 0.5,
      freq: 1300,
      freqEnd: 90,
      gain: 0.08,
      filter: { type: "lowpass", freq: 3000, freqEnd: 400, q: 5 },
    });
    noise(engine, {
      buffer: engine.white,
      start: t,
      duration: 0.36,
      filter: "highpass",
      freq: 3000,
      gain: 0.07,
      chop: 0.022,
    });
  },
  /** A shell on its way down. */
  shell(engine, t) {
    tone(engine, {
      type: "sine",
      start: t,
      duration: 0.3,
      freq: 1500,
      freqEnd: 520,
      gain: 0.06,
      attack: 0.04,
    });
  },
  /** Orbital Lance: the sky opening. */
  lance(engine, t) {
    tone(engine, {
      type: "sawtooth",
      start: t,
      duration: 0.8,
      freq: 2200,
      freqEnd: 160,
      gain: 0.09,
      attack: 0.01,
      filter: { type: "lowpass", freq: 5000, freqEnd: 500, q: 3 },
    });
    noise(engine, {
      buffer: engine.white,
      start: t,
      duration: 0.7,
      filter: "bandpass",
      freq: 1900,
      freqEnd: 350,
      q: 0.6,
      gain: 0.24,
    });
  },
  /** Overcharge, All-In, Hold the Line: something winding up. */
  charge(engine, t) {
    tone(engine, {
      type: "sawtooth",
      start: t,
      duration: 0.34,
      freq: 260,
      freqEnd: 1040,
      gain: 0.06,
      attack: 0.04,
      filter: { type: "lowpass", freq: 1200, freqEnd: 4200, q: 4 },
    });
    clang(engine, t + 0.3, 1040, 0.035, 0.25);
  },
  repair(engine, t) {
    for (const [i, n] of [0, 4, 7].entries()) {
      tone(engine, {
        type: "triangle",
        start: t + i * 0.07,
        duration: 0.2,
        freq: semitone(523, n),
        gain: 0.075,
      });
    }
  },
  /** The shot ran into something that shouldn't be there. */
  blocked(engine, t) {
    thump(engine, t, 300, 0.18, 0.12);
    for (const at of [0.08, 0.2]) {
      tone(engine, {
        type: "square",
        start: t + at,
        duration: 0.09,
        freq: 330,
        gain: 0.045,
        filter: { type: "lowpass", freq: 1600, q: 1 },
      });
    }
  },
  turnYours(engine, t) {
    for (const [i, n] of [0, 7].entries()) {
      tone(engine, {
        type: "triangle",
        start: t + i * 0.09,
        duration: 0.22,
        freq: semitone(440, n),
        gain: 0.075,
      });
    }
  },
  turnTheirs(engine, t) {
    for (const [i, n] of [0, -5].entries()) {
      tone(engine, {
        type: "triangle",
        start: t + i * 0.09,
        duration: 0.2,
        freq: semitone(330, n),
        gain: 0.065,
      });
    }
  },
  /** An Overdrive (0.30.0): a breath in, the slam, and a long way down. */
  overdrive(engine, t) {
    const slam = t + 0.25;
    noise(engine, {
      buffer: engine.white,
      start: t,
      duration: 0.25,
      filter: "bandpass",
      freq: 500,
      freqEnd: 4200,
      q: 1.4,
      gain: 0.14,
      attack: 0.2,
    });
    thump(engine, slam, 300, 0.34, 0.5);
    crack(engine, slam, 1600, 0.3, 0.12);
    clang(engine, slam, 262, 0.09, 1);
    tone(engine, {
      type: "sawtooth",
      start: slam,
      duration: 0.85,
      freq: 392,
      freqEnd: 196,
      gain: 0.09,
      attack: 0.004,
      filter: { type: "lowpass", freq: 3800, freqEnd: 380, q: 3 },
    });
    noise(engine, {
      buffer: engine.brown,
      start: slam,
      duration: 0.7,
      filter: "lowpass",
      freq: 1700,
      freqEnd: 220,
      gain: 0.3,
      attack: 0.002,
    });
  },
  /** A Walker at half hull, and its Overdrive coming up. */
  overdriveReady(engine, t) {
    for (const [i, n] of [0, 7, 12].entries()) {
      tone(engine, {
        type: "sawtooth",
        start: t + i * 0.08,
        duration: 0.34,
        freq: semitone(294, n),
        gain: 0.05,
        attack: 0.01,
        filter: { type: "lowpass", freq: 900, freqEnd: 3200, q: 3 },
      });
    }
  },
  /** A card lifted. */
  pick(engine, t) {
    crack(engine, t, 3200, 0.05, 0.03);
  },
  /** A chain's link: each one rings a step higher, and fuller. */
  link(engine, t, { step }) {
    const n = Math.min(step, SCALE.length) - 1;
    const freq = semitone(440, SCALE[n]);
    tone(engine, {
      type: "triangle",
      start: t,
      duration: 0.42,
      freq,
      gain: 0.11,
      attack: 0.003,
    });
    tone(engine, {
      type: "square",
      start: t,
      duration: 0.3,
      freq: freq * 2,
      gain: 0.022,
      filter: { type: "lowpass", freq: 4200, freqEnd: 900, q: 2 },
    });
    if (step >= 2) {
      tone(engine, {
        type: "triangle",
        start: t + 0.06,
        duration: 0.4,
        freq: freq * 1.5,
        gain: 0.06,
      });
    }
    if (step >= 3) {
      tone(engine, {
        type: "sawtooth",
        start: t,
        duration: 0.5,
        freq: freq / 2,
        gain: 0.05,
        filter: { type: "lowpass", freq: 900, freqEnd: 3000, q: 3 },
      });
    }
  },
  /** The hatch going, then the rockets. */
  eject(engine, t) {
    crack(engine, t, 1700, 0.24, 0.09);
    clang(engine, t, 620, 0.06, 0.3);
    noise(engine, {
      buffer: engine.white,
      start: t + 0.08,
      duration: 1,
      filter: "bandpass",
      freq: 500,
      freqEnd: 3600,
      q: 0.8,
      gain: 0.24,
      attack: 0.05,
    });
    noise(engine, {
      buffer: engine.brown,
      start: t + 0.08,
      duration: 0.9,
      filter: "lowpass",
      freq: 1500,
      freqEnd: 500,
      gain: 0.28,
      attack: 0.03,
    });
  },
  /** Silk catching the air. */
  chute(engine, t) {
    thump(engine, t, 300, 0.2, 0.12);
    noise(engine, {
      buffer: engine.white,
      start: t,
      duration: 0.4,
      filter: "bandpass",
      freq: 2400,
      freqEnd: 600,
      q: 0.9,
      gain: 0.2,
      attack: 0.006,
      chop: 0.03,
    });
  },
  /** The last blow: everything drops away under it. */
  finish(engine, t) {
    tone(engine, {
      type: "sawtooth",
      start: t,
      duration: 0.9,
      freq: 660,
      freqEnd: 82,
      gain: 0.09,
      filter: { type: "lowpass", freq: 2600, freqEnd: 300, q: 3 },
    });
    thump(engine, t, 300, 0.26, 0.5);
    crack(engine, t, 1300, 0.26, 0.16);
  },
};
