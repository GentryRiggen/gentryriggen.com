/** Every sound, made live: soft, short, and true to the real bug's song. */
import {
  noise,
  tone,
  type VoiceEngine,
} from "@/components/game-audio/primitives";
import type { BugId } from "@/lib/bug-safari/bugs";

export type SoundId =
  | "tap"
  | "grab"
  | "swoop"
  | "new"
  | "again"
  | "boing"
  | "lift"
  | "empty"
  | "help"
  | "trouble"
  | "star"
  | "cheer"
  | "free"
  | "munch"
  | "night"
  | "hatch"
  | "poke"
  | "locked"
  | "splash"
  | "plip"
  | "squeak"
  | "suck"
  | "fwoop"
  | "pop"
  | "click"
  | "hoot"
  | "flutter"
  | "croak"
  | "giggle"
  | "sniff"
  | "blink"
  | "blinklong"
  | "note1"
  | "note2"
  | "note3"
  | "note4";

const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];

/** A little wooden xylophone. */
function bar(e: VoiceEngine, freq: number, at: number, gain = 0.09) {
  tone(e, {
    type: "sine",
    start: at,
    duration: 0.55,
    freq,
    gain,
    attack: 0.004,
  });
  tone(e, {
    type: "sine",
    start: at,
    duration: 0.16,
    freq: freq * 3.93,
    gain: gain * 0.28,
    attack: 0.002,
  });
}

const run = (e: VoiceEngine, notes: number[], step: number, gain?: number) => {
  const t = e.ctx.currentTime;
  notes.forEach((n, i) => bar(e, NOTES[n], t + i * step, gain));
};

const SOUNDS: Record<SoundId, (e: VoiceEngine) => void> = {
  tap: (e) => bar(e, 659, e.ctx.currentTime, 0.06),
  locked: (e) => run(e, [1, 0], 0.12, 0.05),
  grab: (e) => bar(e, 440, e.ctx.currentTime, 0.05),
  swoop: (e) =>
    noise(e, {
      buffer: e.white,
      start: e.ctx.currentTime,
      duration: 0.4,
      filter: "bandpass",
      freq: 500,
      freqEnd: 2200,
      q: 1.2,
      gain: 0.11,
      attack: 0.12,
    }),
  new: (e) => run(e, [0, 2, 3, 5, 7], 0.1),
  again: (e) => run(e, [2, 3, 5], 0.1, 0.075),
  star: (e) => run(e, [5, 7], 0.09, 0.07),
  cheer: (e) => run(e, [0, 2, 3, 5, 3, 5, 7], 0.12),
  boing: (e) => {
    const t = e.ctx.currentTime;
    tone(e, {
      type: "triangle",
      start: t,
      duration: 0.34,
      freq: 190,
      freqEnd: 620,
      gain: 0.12,
    });
  },
  lift: (e) => {
    const t = e.ctx.currentTime;
    noise(e, {
      buffer: e.brown,
      start: t,
      duration: 0.35,
      filter: "lowpass",
      freq: 700,
      gain: 0.16,
      attack: 0.04,
    });
  },
  empty: (e) => run(e, [3, 1], 0.14, 0.05),
  trouble: (e) => run(e, [4, 2, 4, 2], 0.16, 0.06),
  help: (e) => run(e, [0, 3, 2, 5, 7], 0.11),
  free: (e) => {
    const t = e.ctx.currentTime;
    [0, 1, 2, 3, 4, 5, 6, 7].forEach((n, i) =>
      bar(e, NOTES[n], t + i * 0.075, 0.05)
    );
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 0.8,
      filter: "bandpass",
      freq: 900,
      freqEnd: 3200,
      q: 0.9,
      gain: 0.05,
      attack: 0.2,
    });
  },
  munch: (e) => {
    const t = e.ctx.currentTime;
    for (let i = 0; i < 5; i += 1)
      noise(e, {
        buffer: e.white,
        start: t + i * 0.19,
        duration: 0.09,
        filter: "bandpass",
        freq: 1700 - (i % 2) * 500,
        q: 2,
        gain: 0.12,
      });
  },
  night: (e) => {
    const t = e.ctx.currentTime;
    tone(e, {
      type: "sine",
      start: t,
      duration: 1.2,
      freq: 330,
      freqEnd: 247,
      gain: 0.06,
      attack: 0.3,
    });
    chirp(e, t + 0.35, 4300, 3, 0.03);
  },
  hatch: (e) => {
    const t = e.ctx.currentTime;
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 0.05,
      filter: "highpass",
      freq: 2500,
      gain: 0.12,
    });
    noise(e, {
      buffer: e.white,
      start: t + 0.12,
      duration: 0.06,
      filter: "highpass",
      freq: 2100,
      gain: 0.12,
    });
    run(e, [2, 5], 0.16, 0.06);
  },
  poke: (e) => {
    const t = e.ctx.currentTime;
    tone(e, {
      type: "sine",
      start: t,
      duration: 0.12,
      freq: 700,
      freqEnd: 980,
      gain: 0.07,
    });
    tone(e, {
      type: "sine",
      start: t + 0.13,
      duration: 0.14,
      freq: 820,
      freqEnd: 1180,
      gain: 0.07,
    });
  },
  splash: (e) => {
    const t = e.ctx.currentTime;
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 0.42,
      filter: "bandpass",
      freq: 1500,
      freqEnd: 420,
      q: 0.8,
      gain: 0.12,
      attack: 0.02,
    });
    [620, 840, 730].forEach((freq, i) =>
      tone(e, {
        type: "sine",
        start: t + 0.16 + i * 0.09,
        duration: 0.08,
        freq,
        freqEnd: freq * 1.6,
        gain: 0.035,
      })
    );
  },
  plip: (e) =>
    tone(e, {
      type: "sine",
      start: e.ctx.currentTime,
      duration: 0.11,
      freq: 480 + Math.random() * 200,
      freqEnd: 1250,
      gain: 0.07,
      attack: 0.005,
    }),
  squeak: (e) => {
    const t = e.ctx.currentTime;
    for (const [at, from, to] of [
      [0, 620, 1150],
      [0.17, 1050, 560],
    ])
      tone(e, {
        type: "triangle",
        start: t + at,
        duration: 0.17,
        freq: from,
        freqEnd: to,
        gain: 0.09,
        attack: 0.02,
      });
  },
  suck: (e) =>
    noise(e, {
      buffer: e.white,
      start: e.ctx.currentTime,
      duration: 0.5,
      filter: "bandpass",
      freq: 700,
      freqEnd: 980,
      q: 1.6,
      gain: 0.05,
      attack: 0.16,
    }),
  fwoop: (e) => {
    // Up the tube, round the bend, and in with a pop.
    const t = e.ctx.currentTime;
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 0.5,
      filter: "bandpass",
      freq: 350,
      freqEnd: 3400,
      q: 2.4,
      gain: 0.17,
      attack: 0.1,
    });
    tone(e, {
      type: "sine",
      start: t,
      duration: 0.46,
      freq: 170,
      freqEnd: 1050,
      gain: 0.12,
      attack: 0.05,
    });
    tone(e, {
      type: "sine",
      start: t + 0.48,
      duration: 0.13,
      freq: 900,
      freqEnd: 300,
      gain: 0.13,
      attack: 0.004,
    });
  },
  pop: (e) =>
    tone(e, {
      type: "sine",
      start: e.ctx.currentTime,
      duration: 0.12,
      freq: 320,
      freqEnd: 920,
      gain: 0.15,
      attack: 0.004,
    }),
  hoot: (e) => {
    const t = e.ctx.currentTime;
    for (const [at, seconds] of [
      [0, 0.22],
      [0.36, 0.5],
    ])
      tone(e, {
        type: "sine",
        start: t + at,
        duration: seconds,
        freq: 395,
        freqEnd: 345,
        gain: 0.11,
        attack: 0.06,
      });
  },
  flutter: (e) => {
    const t = e.ctx.currentTime;
    for (let i = 0; i < 7; i += 1)
      noise(e, {
        buffer: e.white,
        start: t + i * 0.055,
        duration: 0.045,
        filter: "bandpass",
        freq: 900 + i * 90,
        q: 0.9,
        gain: 0.055,
        attack: 0.012,
      });
  },
  click: (e) => {
    const t = e.ctx.currentTime;
    for (const at of [0, 0.05])
      noise(e, {
        buffer: e.white,
        start: t + at,
        duration: 0.03,
        filter: "bandpass",
        freq: 2200 - at * 14000,
        q: 1.5,
        gain: 0.12,
      });
    bar(e, 523, t + 0.08, 0.035);
  },
  croak: (e) => {
    const t = e.ctx.currentTime;
    for (const [at, from, to] of [
      [0, 150, 210],
      [0.2, 170, 300],
    ])
      tone(e, {
        type: "sawtooth",
        start: t + at,
        duration: 0.2,
        freq: from,
        freqEnd: to,
        gain: 0.07,
        attack: 0.03,
        filter: { type: "lowpass", freq: 900, q: 3 },
      });
  },
  giggle: (e) => {
    const t = e.ctx.currentTime;
    [880, 1046, 932, 1108, 988].forEach((freq, i) =>
      tone(e, {
        type: "sine",
        start: t + i * 0.09,
        duration: 0.08,
        freq,
        freqEnd: freq * 1.18,
        gain: 0.06,
        attack: 0.01,
      })
    );
  },
  sniff: (e) => {
    const t = e.ctx.currentTime;
    for (let i = 0; i < 3; i += 1)
      noise(e, {
        buffer: e.white,
        start: t + i * 0.24,
        duration: 0.16,
        filter: "bandpass",
        freq: 900,
        freqEnd: 1900,
        q: 1.6,
        gain: 0.09,
        attack: 0.08,
      });
  },
  blink: (e) => bar(e, 784, e.ctx.currentTime, 0.055),
  blinklong: (e) => {
    const t = e.ctx.currentTime;
    bar(e, 523, t, 0.05);
    tone(e, {
      type: "sine",
      start: t,
      duration: 0.8,
      freq: 523,
      gain: 0.05,
      attack: 0.05,
    });
  },
  note1: (e) => bar(e, 392, e.ctx.currentTime, 0.1),
  note2: (e) => bar(e, 523.25, e.ctx.currentTime, 0.1),
  note3: (e) => bar(e, 659.25, e.ctx.currentTime, 0.1),
  note4: (e) => bar(e, 880, e.ctx.currentTime, 0.1),
};

export function playSound(e: VoiceEngine, id: SoundId) {
  SOUNDS[id](e);
}

/** Quick pulses of one high note: a cricket's song. */
function chirp(
  e: VoiceEngine,
  at: number,
  freq: number,
  pulses: number,
  gain: number
) {
  for (let i = 0; i < pulses; i += 1)
    tone(e, {
      type: "sine",
      start: at + i * 0.042,
      duration: 0.034,
      freq,
      gain,
      attack: 0.008,
    });
}

function buzz(e: VoiceEngine, freq: number, seconds: number, gain: number) {
  const t = e.ctx.currentTime;
  for (const [detune, k] of [
    [0, 1],
    [14, 0.6],
  ])
    tone(e, {
      type: "sawtooth",
      start: t,
      duration: seconds,
      freq: freq * 0.94,
      freqEnd: freq * 1.05,
      detune,
      gain: gain * k,
      attack: seconds * 0.3,
      filter: { type: "lowpass", freq: 1500, q: 0.8 },
    });
}

/** The bugs that really do make a sound, and the sound they make. */
export const SONGS: Partial<Record<BugId, (e: VoiceEngine) => void>> = {
  cricket: (e) => {
    for (let i = 0; i < 4; i += 1)
      chirp(e, e.ctx.currentTime + i * 0.42, 4400, 4, 0.06);
  },
  grasshopper: (e) => {
    const t = e.ctx.currentTime;
    for (let i = 0; i < 16; i += 1)
      noise(e, {
        buffer: e.white,
        start: t + i * 0.09,
        duration: 0.05,
        filter: "bandpass",
        freq: 6200,
        q: 3,
        gain: 0.09,
      });
  },
  cicada: (e) => {
    const t = e.ctx.currentTime;
    noise(e, {
      buffer: e.white,
      start: t,
      duration: 2.2,
      filter: "bandpass",
      freq: 4600,
      freqEnd: 5200,
      q: 9,
      gain: 0.17,
      attack: 0.7,
      chop: 0.011,
    });
  },
  bumblebee: (e) => buzz(e, 200, 1.5, 0.05),
  dragonfly: (e) => buzz(e, 62, 1.1, 0.06),
  stagbeetle: (e) => buzz(e, 92, 1.3, 0.055),
  hercules: (e) => {
    // A rubbing hiss: it squeaks its belly on its wing covers.
    const t = e.ctx.currentTime;
    for (let i = 0; i < 4; i += 1)
      noise(e, {
        buffer: e.white,
        start: t + i * 0.32,
        duration: 0.24,
        filter: "bandpass",
        freq: 2100,
        freqEnd: 1500,
        q: 1.5,
        gain: 0.11,
        attack: 0.08,
      });
  },
};

/** One breath of a place's air: birds by day, crickets by night. */
export function playAir(e: VoiceEngine, isNight: boolean) {
  const t = e.ctx.currentTime;
  if (isNight) {
    const freq = 3900 + Math.random() * 500;
    for (let i = 0; i < 3; i += 1) chirp(e, t + i * 0.5, freq, 3, 0.012);
    return;
  }
  const base = 2300 + Math.random() * 1300;
  const count = 2 + Math.floor(Math.random() * 4);
  for (let i = 0; i < count; i += 1)
    tone(e, {
      type: "sine",
      start: t + i * 0.15,
      duration: 0.11,
      freq: base * (1 + Math.random() * 0.25),
      freqEnd: base * (0.8 + Math.random() * 0.4),
      gain: 0.014,
      attack: 0.02,
    });
}

/** A few slow notes that never quite repeat: the game's quiet music. */
export function playPhrase(e: VoiceEngine, isNight: boolean) {
  const scale = isNight
    ? [220, 261.6, 293.7, 329.6, 392, 440]
    : [261.6, 293.7, 329.6, 392, 440, 523.3];
  const t = e.ctx.currentTime + 0.05;
  let n = Math.floor(Math.random() * 4);
  const beats = 5 + Math.floor(Math.random() * 3);
  for (let i = 0; i < beats; i += 1) {
    if (Math.random() < 0.82) {
      tone(e, {
        type: "sine",
        start: t + i * 0.46,
        duration: 1.4,
        freq: scale[n],
        gain: 0.026,
        attack: 0.012,
      });
      tone(e, {
        type: "triangle",
        start: t + i * 0.46,
        duration: 0.5,
        freq: scale[n] * 2,
        gain: 0.007,
        attack: 0.006,
      });
    }
    n = Math.min(
      5,
      Math.max(0, n + [-2, -1, 1, 1, 2][Math.floor(Math.random() * 5)])
    );
  }
  tone(e, {
    type: "sine",
    start: t,
    duration: 3.4,
    freq: scale[0] / 2,
    gain: 0.024,
    attack: 0.5,
  });
}
